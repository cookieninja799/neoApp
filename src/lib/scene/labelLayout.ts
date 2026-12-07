/**
 * Where the names in the Scene go (ticket 14). Pure: no DOM, no `three`.
 *
 * - The reveal rule: when a NEO's label, Earth's and the Moon's show, from the
 *   camera's distance to Earth's center in Earth radii (the prototype's
 *   numbers, as named constants).
 * - The layout: given each label's anchor (its NEO on screen) and box in CSS
 *   pixels, put every label on one side of its anchor (right, left, above or
 *   below; a little farther out with a leader line when the near places are
 *   taken) or hide it, so that no two shown labels overlap each other or the
 *   Earth and Moon labels, and every shown label stays inside the viewport.
 *   Labels are placed in priority order (the selected NEO, the closest,
 *   Potentially hazardous ones, then by Miss distance, ties by id); the
 *   selected and the closest are always shown. A hidden label is counted on
 *   the nearest label placed before it ("+N nearby"), which grows to fit the
 *   count. Given the previous layout, a label keeps its side while it still
 *   fits, so labels do not flicker while the camera moves.
 */

/**
 * No NEO label while Earth is drawn wider than this share of the view's
 * shorter side. The prototype's rule was 12 Earth radii out, which is Earth at
 * a fifth of the height at 1280 by 800; on a phone the Earth stop itself is
 * past 12 Earth radii (Earth is framed by the narrow width), so the rule is
 * said in screen terms and holds on both.
 */
export const NEO_LABEL_MAX_EARTH_SHARE = 0.2;
/** A NEO's label shows once the camera is out at least this fraction of the NEO's distance. */
export const NEO_LABEL_REVEAL_FRACTION = 0.45;
/** "Earth" shows once Earth no longer fills the view (about 40 px across at 1280 by 800). */
export const EARTH_LABEL_MIN_CAMERA_DISTANCE = 45;
/** The Moon's label shows while the camera is between these distances. */
export const MOON_LABEL_MIN_CAMERA_DISTANCE = 18;
export const MOON_LABEL_MAX_CAMERA_DISTANCE = 1800;

/** Gap between a label and its anchor, in CSS pixels. */
const NEAR_GAP_PX = 10;
/** Gap for a label pushed out from its anchor; it carries a leader line. */
const FAR_GAP_PX = 32;
/** Labels keep this far inside the viewport's edges. */
const EDGE_MARGIN_PX = 4;
/** A label hidden last time shows again only with this much room to spare. */
const REVEAL_SLACK_PX = 4;

/**
 * Earth's drawn diameter over the view's shorter side, for Earth (radius 1)
 * seen from `cameraDistance` Earth radii with a vertical field of view of
 * `fovDeg`.
 */
export function earthShareOfView(
  cameraDistance: number,
  fovDeg: number,
  viewport: { readonly width: number; readonly height: number },
): number {
  const shorter = Math.min(viewport.width, viewport.height);
  if (!(cameraDistance > 0) || !(shorter > 0)) return Infinity;
  const diameterPx =
    viewport.height / (cameraDistance * Math.tan((fovDeg * Math.PI) / 360));
  return diameterPx / shorter;
}

export function showNeoLabel(input: {
  readonly cameraDistance: number;
  readonly neoDistance: number;
  /** `earthShareOfView` at the camera's distance. */
  readonly earthShare: number;
}): boolean {
  return (
    input.earthShare < NEO_LABEL_MAX_EARTH_SHARE &&
    input.cameraDistance >= input.neoDistance * NEO_LABEL_REVEAL_FRACTION
  );
}

export function showEarthLabel(cameraDistance: number): boolean {
  return cameraDistance > EARTH_LABEL_MIN_CAMERA_DISTANCE;
}

export function showMoonLabel(cameraDistance: number): boolean {
  return (
    cameraDistance > MOON_LABEL_MIN_CAMERA_DISTANCE &&
    cameraDistance < MOON_LABEL_MAX_CAMERA_DISTANCE
  );
}

export interface LabelRect {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

export type LabelSide = "right" | "left" | "above" | "below";

export interface LabelInput {
  readonly id: string;
  /** The NEO's projected position in CSS pixels. */
  readonly anchor: { readonly x: number; readonly y: number };
  /** The label's box (its whole stack), in CSS pixels. */
  readonly width: number;
  readonly height: number;
  readonly selected: boolean;
  readonly closest: boolean;
  readonly hazardous: boolean;
  readonly missDistanceLunar: number;
}

export interface ShownLabel {
  readonly id: string;
  readonly shown: true;
  readonly side: LabelSide;
  /** Pushed out from its anchor: draw a short line from the anchor to the box. */
  readonly leader: boolean;
  /** The box, including room for the "+N nearby" text when `nearby` > 0. */
  readonly rect: LabelRect;
  /** How many hidden labels near this one it stands for. */
  readonly nearby: number;
}

export interface HiddenLabel {
  readonly id: string;
  readonly shown: false;
  /** The shown label that counts this one in its "+N nearby", or null (off screen). */
  readonly countedBy: string | null;
}

export type LabelPlacement = ShownLabel | HiddenLabel;

/** Per label id, in priority order. */
export type LabelLayout = ReadonlyMap<string, LabelPlacement>;

export interface LayoutInput {
  readonly labels: readonly LabelInput[];
  readonly viewport: { readonly width: number; readonly height: number };
  /** Boxes no label may cover: the Earth and Moon labels. */
  readonly obstacles?: readonly LabelRect[];
  /**
   * The page's panels over the Scene. Labels keep off them too, but the
   * closest and the selected label give them up before they give up the
   * Earth and Moon labels.
   */
  readonly panels?: readonly LabelRect[];
  /** The last layout, so a label keeps its side while it still fits. */
  readonly previous?: LabelLayout;
  /** Extra width a label needs for its "+N nearby" text. */
  readonly nearbyWidth?: number;
}

/** The selected NEO, the closest, Potentially hazardous ones, then by Miss distance, ties by id. */
export function compareLabelPriority(
  a: Pick<LabelInput, "id" | "selected" | "closest" | "hazardous" | "missDistanceLunar">,
  b: Pick<LabelInput, "id" | "selected" | "closest" | "hazardous" | "missDistanceLunar">,
): number {
  if (a.selected !== b.selected) return a.selected ? -1 : 1;
  if (a.closest !== b.closest) return a.closest ? -1 : 1;
  if (a.hazardous !== b.hazardous) return a.hazardous ? -1 : 1;
  const da = Number.isFinite(a.missDistanceLunar) ? a.missDistanceLunar : Infinity;
  const db = Number.isFinite(b.missDistanceLunar) ? b.missDistanceLunar : Infinity;
  if (da !== db) return da < db ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export interface Candidate {
  readonly side: LabelSide;
  readonly leader: boolean;
}

const SIDES: readonly LabelSide[] = ["right", "left", "above", "below"];
const CANDIDATES: readonly Candidate[] = [
  ...SIDES.map((side) => ({ side, leader: false })),
  ...SIDES.map((side) => ({ side, leader: true })),
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** The box for a label on one side of its anchor, slid along that side to stay in the viewport. */
export function labelBoxAt(
  anchor: { x: number; y: number },
  width: number,
  height: number,
  candidate: Candidate,
  viewport: { width: number; height: number },
): LabelRect {
  const gap = candidate.leader ? FAR_GAP_PX : NEAR_GAP_PX;
  let x0: number;
  let y0: number;
  switch (candidate.side) {
    case "right":
      x0 = anchor.x + gap;
      y0 = anchor.y - height / 2;
      break;
    case "left":
      x0 = anchor.x - gap - width;
      y0 = anchor.y - height / 2;
      break;
    case "above":
      x0 = anchor.x - width / 2;
      y0 = anchor.y - gap - height;
      break;
    case "below":
      x0 = anchor.x - width / 2;
      y0 = anchor.y + gap;
      break;
  }
  if (candidate.side === "right" || candidate.side === "left") {
    y0 = clamp(y0, EDGE_MARGIN_PX, viewport.height - EDGE_MARGIN_PX - height);
  } else {
    x0 = clamp(x0, EDGE_MARGIN_PX, viewport.width - EDGE_MARGIN_PX - width);
  }
  return { x0, y0, x1: x0 + width, y1: y0 + height };
}

function insideViewport(rect: LabelRect, viewport: { width: number; height: number }): boolean {
  return (
    rect.x0 >= EDGE_MARGIN_PX &&
    rect.y0 >= EDGE_MARGIN_PX &&
    rect.x1 <= viewport.width - EDGE_MARGIN_PX &&
    rect.y1 <= viewport.height - EDGE_MARGIN_PX
  );
}

/**
 * Whether one of the ruler's ring captions (ticket 06) gives way: it does
 * where it would cover a NEO's name stack or Earth's or the Moon's label.
 */
export function ringCaptionGivesWay(
  caption: LabelRect,
  named: readonly LabelRect[],
): boolean {
  return named.some((rect) => overlaps(caption, rect));
}

function overlaps(a: LabelRect, b: LabelRect, slack = 0): boolean {
  return (
    a.x0 - slack < b.x1 &&
    a.x1 + slack > b.x0 &&
    a.y0 - slack < b.y1 &&
    a.y1 + slack > b.y0
  );
}

interface Placed {
  readonly input: LabelInput;
  side: LabelSide;
  leader: boolean;
  rect: LabelRect;
  nearby: number;
}

/** Candidates in the order to try them: the previous side first, when there was one. */
function candidatesFor(previous: LabelPlacement | undefined): readonly Candidate[] {
  if (!previous || !previous.shown) return CANDIDATES;
  const first = CANDIDATES.find(
    (c) => c.side === previous.side && c.leader === previous.leader,
  );
  return first ? [first, ...CANDIDATES.filter((c) => c !== first)] : CANDIDATES;
}

export function layoutLabels(input: LayoutInput): Map<string, LabelPlacement> {
  const { viewport } = input;
  const obstacles = input.obstacles ?? [];
  const nearbyWidth = Math.max(0, input.nearbyWidth ?? 0);
  const sorted = [...input.labels].sort(compareLabelPriority);
  const placed: Placed[] = [];
  const hiddenBy = new Map<string, string | null>();

  const panels = input.panels ?? [];
  /** In the viewport and clear of every placed label and Earth's and the Moon's; of the panels too unless `overPanels`. */
  const isFree: IsFree = (rect, skip, slack, overPanels = false) =>
    insideViewport(rect, viewport) &&
    !obstacles.some((o) => overlaps(rect, o, slack)) &&
    (overPanels || !panels.some((o) => overlaps(rect, o, slack))) &&
    !placed.some((p) => p !== skip && overlaps(rect, p.rect, slack));

  for (const label of sorted) {
    const { anchor } = label;
    const onScreen =
      Number.isFinite(anchor.x) &&
      Number.isFinite(anchor.y) &&
      anchor.x >= 0 &&
      anchor.y >= 0 &&
      anchor.x <= viewport.width &&
      anchor.y <= viewport.height &&
      // A NEO under one of the page's panels cannot be seen there either.
      !panels.some((p) => anchor.x >= p.x0 && anchor.x <= p.x1 && anchor.y >= p.y0 && anchor.y <= p.y1);
    if (!onScreen) {
      hiddenBy.set(label.id, null);
      continue;
    }

    const previous = input.previous?.get(label.id);
    const mustShow = label.selected || label.closest;
    // A label hidden last time comes back only with room to spare (no flicker).
    const slack = previous && !previous.shown && !mustShow ? REVEAL_SLACK_PX : 0;
    let chosen: Placed | null = null;
    for (const candidate of candidatesFor(previous)) {
      const rect = labelBoxAt(anchor, label.width, label.height, candidate, viewport);
      if (isFree(rect, null, slack)) {
        chosen = { input: label, ...candidate, rect, nearby: 0 };
        break;
      }
    }
    if (!chosen && mustShow) {
      // Always shown: the first place clear of the other labels and Earth's
      // and the Moon's, even under a panel; then clear of the other labels;
      // failing that, the first place in the viewport.
      const tries = CANDIDATES.map((candidate) => ({
        candidate,
        rect: labelBoxAt(anchor, label.width, label.height, candidate, viewport),
      }));
      const pick =
        tries.find((t) => isFree(t.rect, null, 0, true)) ??
        tries.find(
          (t) =>
            insideViewport(t.rect, viewport) &&
            !placed.some((p) => overlaps(t.rect, p.rect)),
        ) ??
        tries.find((t) => insideViewport(t.rect, viewport)) ??
        tries[0];
      chosen = { input: label, ...pick.candidate, rect: pick.rect, nearby: 0 };
    }
    if (chosen) {
      placed.push(chosen);
      continue;
    }

    hiddenBy.set(label.id, countOnNearest(label, placed, isFree, nearbyWidth, viewport));
  }

  const result = new Map<string, LabelPlacement>();
  const placedById = new Map(placed.map((p) => [p.input.id, p]));
  for (const label of sorted) {
    const p = placedById.get(label.id);
    if (p) {
      result.set(label.id, {
        id: label.id,
        shown: true,
        side: p.side,
        leader: p.leader,
        rect: p.rect,
        nearby: p.nearby,
      });
    } else {
      result.set(label.id, {
        id: label.id,
        shown: false,
        countedBy: hiddenBy.get(label.id) ?? null,
      });
    }
  }
  return result;
}

/**
 * Count a hidden label on the nearest shown one that has, or can make, room
 * for its "+N nearby" text. Returns that label's id, or null.
 */
function countOnNearest(
  hidden: LabelInput,
  placed: Placed[],
  isFree: IsFree,
  nearbyWidth: number,
  viewport: { width: number; height: number },
): string | null {
  // First a label with room clear of the panels; then one that may grow under a panel.
  return (
    countOn(hidden, placed, isFree, nearbyWidth, viewport, false) ??
    countOn(hidden, placed, isFree, nearbyWidth, viewport, true)
  );
}

type IsFree = (rect: LabelRect, skip: Placed | null, slack: number, overPanels?: boolean) => boolean;

function countOn(
  hidden: LabelInput,
  placed: Placed[],
  isFree: IsFree,
  nearbyWidth: number,
  viewport: { width: number; height: number },
  overPanels: boolean,
): string | null {
  const byDistance = [...placed].sort((a, b) => {
    const da = Math.hypot(a.input.anchor.x - hidden.anchor.x, a.input.anchor.y - hidden.anchor.y);
    const db = Math.hypot(b.input.anchor.x - hidden.anchor.x, b.input.anchor.y - hidden.anchor.y);
    if (da !== db) return da - db;
    return a.input.id < b.input.id ? -1 : 1;
  });
  for (const target of byDistance) {
    if (target.nearby > 0 || nearbyWidth === 0) {
      target.nearby += 1;
      return target.input.id;
    }
    // Grow to fit the count: its own side first, then the others.
    const width = target.input.width + nearbyWidth;
    const own = { side: target.side, leader: target.leader };
    for (const candidate of [own, ...CANDIDATES]) {
      const rect = labelBoxAt(target.input.anchor, width, target.input.height, candidate, viewport);
      if (isFree(rect, target, 0, overPanels)) {
        target.rect = rect;
        target.side = candidate.side;
        target.leader = candidate.leader;
        target.nearby = 1;
        return target.input.id;
      }
    }
  }
  return null;
}
