/**
 * A small fake DOM for component tests that need effects (React's client renderer) in node, where
 * no DOM library is installed. It holds only what React DOM and the tour's caption components
 * touch; anything else throws or is undefined. Install it before importing `react-dom/client`.
 */

const HTML_NS = "http://www.w3.org/1999/xhtml";

type Listener = (event: unknown) => void;

class FakeNode {
  parentNode: FakeNode | null = null;
  childNodes: FakeNode[] = [];
  constructor(
    readonly nodeType: number,
    readonly nodeName: string,
    readonly ownerDocument: FakeDocument | null,
  ) {}
  get firstChild() {
    return this.childNodes[0] ?? null;
  }
  get lastChild() {
    return this.childNodes[this.childNodes.length - 1] ?? null;
  }
  get nextSibling(): FakeNode | null {
    const siblings = this.parentNode?.childNodes ?? [];
    return siblings[siblings.indexOf(this) + 1] ?? null;
  }
  appendChild<T extends FakeNode>(child: T): T {
    child.parentNode?.removeChild(child);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }
  insertBefore<T extends FakeNode>(child: T, before: FakeNode | null): T {
    if (!before) return this.appendChild(child);
    child.parentNode?.removeChild(child);
    child.parentNode = this;
    this.childNodes.splice(this.childNodes.indexOf(before), 0, child);
    return child;
  }
  removeChild<T extends FakeNode>(child: T): T {
    this.childNodes = this.childNodes.filter((c) => c !== child);
    child.parentNode = null;
    return child;
  }
  contains(other: FakeNode | null): boolean {
    for (let n = other; n; n = n.parentNode) if (n === this) return true;
    return false;
  }
  get textContent(): string {
    return this.childNodes.map((c) => c.textContent).join("");
  }
  set textContent(text: string) {
    for (const c of this.childNodes) c.parentNode = null;
    this.childNodes = [];
    if (text) this.appendChild(new FakeText(text, this.ownerDocument));
  }
}

class FakeText extends FakeNode {
  constructor(
    public nodeValue: string,
    doc: FakeDocument | null,
  ) {
    super(3, "#text", doc);
  }
  get data() {
    return this.nodeValue;
  }
  set data(v: string) {
    this.nodeValue = v;
  }
  override get textContent() {
    return this.nodeValue;
  }
  override set textContent(v: string) {
    this.nodeValue = v;
  }
}

/** Sizes the fake layout gives elements, by `data-testid` (offsetWidth, offsetHeight). */
export const fakeSizes = new Map<string, { width: number; height: number }>();

export class FakeElement extends FakeNode {
  readonly namespaceURI = HTML_NS;
  readonly attributes = new Map<string, string>();
  readonly style: Record<string, string> & { setProperty(k: string, v: string): void; removeProperty(k: string): void };
  readonly dataset: Record<string, string | undefined>;
  private listeners = new Map<string, Set<Listener>>();
  constructor(readonly tagName: string, doc: FakeDocument | null) {
    super(1, tagName.toUpperCase(), doc);
    const style: Record<string, string> = {};
    this.style = Object.assign(style, {
      setProperty: (k: string, v: string) => {
        style[k] = v;
      },
      removeProperty: (k: string) => {
        delete style[k];
      },
    });
    const attrs = this.attributes;
    const toAttr = (key: string) => `data-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
    this.dataset = new Proxy({} as Record<string, string | undefined>, {
      get: (_t, key) => (typeof key === "string" ? attrs.get(toAttr(key)) : undefined),
      set: (_t, key, value) => {
        if (typeof key === "string") attrs.set(toAttr(key), String(value));
        return true;
      },
    });
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, String(value));
  }
  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
  get className() {
    return this.attributes.get("class") ?? "";
  }
  set className(v: string) {
    this.attributes.set("class", v);
  }
  get id() {
    return this.attributes.get("id") ?? "";
  }
  get offsetWidth() {
    return fakeSizes.get(this.attributes.get("data-testid") ?? "")?.width ?? 0;
  }
  get offsetHeight() {
    return fakeSizes.get(this.attributes.get("data-testid") ?? "")?.height ?? 0;
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, right: this.offsetWidth, bottom: this.offsetHeight, width: this.offsetWidth, height: this.offsetHeight };
  }
  addEventListener(type: string, fn: Listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(fn);
  }
  removeEventListener(type: string, fn: Listener) {
    this.listeners.get(type)?.delete(fn);
  }
  /** Every descendant element, depth first. */
  *descendants(): Generator<FakeElement> {
    for (const c of this.childNodes) {
      if (c instanceof FakeElement) {
        yield c;
        yield* c.descendants();
      }
    }
  }
  /** Only `[attr="value"]` and `[attr]` selectors. */
  querySelector(selector: string): FakeElement | null {
    const m = selector.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/);
    if (!m) return null;
    for (const el of this.descendants()) {
      if (m[2] === undefined ? el.hasAttribute(m[1]) : el.getAttribute(m[1]) === m[2]) return el;
    }
    return null;
  }
}

class FakeDocument extends FakeNode {
  readonly documentElement: FakeElement;
  readonly body: FakeElement;
  readonly head: FakeElement;
  defaultView: unknown = null;
  private listeners = new Map<string, Set<Listener>>();
  constructor() {
    super(9, "#document", null);
    this.documentElement = new FakeElement("html", this);
    this.head = new FakeElement("head", this);
    this.body = new FakeElement("body", this);
    this.appendChild(this.documentElement);
    this.documentElement.appendChild(this.head);
    this.documentElement.appendChild(this.body);
  }
  get activeElement() {
    return this.body;
  }
  createElement(tag: string) {
    return new FakeElement(tag, this);
  }
  createElementNS(_ns: string, tag: string) {
    return new FakeElement(tag, this);
  }
  createTextNode(text: string) {
    return new FakeText(text, this);
  }
  createComment(text: string) {
    const c = new FakeText(text, this);
    return Object.assign(c, { nodeType: 8 });
  }
  addEventListener(type: string, fn: Listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(fn);
  }
  removeEventListener(type: string, fn: Listener) {
    this.listeners.get(type)?.delete(fn);
  }
  querySelector(selector: string) {
    return this.documentElement.querySelector(selector);
  }
}

/** The fake window: animation frames run when the test says; listeners are counted. */
export interface FakeWindow {
  readonly document: FakeDocument;
  innerWidth: number;
  innerHeight: number;
  /** Run the queued animation frames, `ms` later. */
  frame(ms?: number): void;
  /** How many listeners of `type` are on the window. */
  listening(type: string): number;
  fire(type: string): void;
  now(): number;
}

/** Puts a fake `window` and `document` on globalThis; returns the window and an uninstall. */
export function installFakeDom(viewport: { width: number; height: number }): { win: FakeWindow; uninstall: () => void } {
  const g = globalThis as Record<string, unknown>;
  const saved = { window: g.window, document: g.document, HTMLIFrameElement: g.HTMLIFrameElement, requestAnimationFrame: g.requestAnimationFrame, cancelAnimationFrame: g.cancelAnimationFrame };
  const document = new FakeDocument();
  let queue = new Map<number, () => void>();
  let next = 1;
  let clock = 1000;
  const listeners = new Map<string, Set<Listener>>();
  class HTMLIFrameElement {}
  const win = {
    document,
    innerWidth: viewport.width,
    innerHeight: viewport.height,
    HTMLIFrameElement,
    event: undefined,
    requestAnimationFrame(cb: () => void) {
      const h = next++;
      queue.set(h, cb);
      return h;
    },
    cancelAnimationFrame(h: number) {
      queue.delete(h);
    },
    addEventListener(type: string, fn: Listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: Listener) {
      listeners.get(type)?.delete(fn);
    },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    getComputedStyle: () => ({}),
    frame(ms = 16) {
      clock += ms;
      const run = queue;
      queue = new Map();
      for (const cb of run.values()) cb();
    },
    listening: (type: string) => listeners.get(type)?.size ?? 0,
    fire(type: string) {
      for (const fn of [...(listeners.get(type) ?? [])]) fn({ type });
    },
    now: () => clock,
  };
  document.defaultView = win;
  g.window = win;
  g.document = document;
  g.HTMLIFrameElement = HTMLIFrameElement;
  g.requestAnimationFrame = win.requestAnimationFrame;
  g.cancelAnimationFrame = win.cancelAnimationFrame;
  const realNow = performance.now.bind(performance);
  performance.now = () => clock;
  return {
    win,
    uninstall() {
      Object.assign(g, saved);
      performance.now = realNow;
    },
  };
}
