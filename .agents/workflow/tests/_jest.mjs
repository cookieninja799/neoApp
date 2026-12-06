// A small jest-shaped layer over node:test and node:assert, so these tests need no dependency.
// Covers what the tests here use: describe/it/test (+ .each, .skip), the lifecycle hooks, expect with the
// common matchers and asymmetric matchers, and jest.fn / jest.spyOn. Add a matcher here when a test needs one.
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import * as nt from 'node:test';

export const beforeAll = nt.before;
export const afterAll = nt.after;
export const beforeEach = nt.beforeEach;
export const afterEach = nt.afterEach;

function fmt(name, args) {
  let i = 0;
  const flat = Array.isArray(args) ? args : [args];
  return String(name).replace(/%[sdioj#p]/g, (m) => (m === '%#' ? String(i) : typeof flat[i] === 'string' ? flat[i++] : JSON.stringify(flat[i++])));
}
function withEach(fn) {
  fn.each = (rows) => (name, body) => {
    rows.forEach((row, index) => {
      const args = Array.isArray(row) ? row : [row];
      fn(fmt(name, args).replace(/\$#/g, String(index)), () => body(...args));
    });
  };
  return fn;
}
export const describe = withEach((name, body) => nt.describe(name, body));
describe.skip = (name, body) => nt.describe(name, { skip: true }, body);
describe.only = describe;
export const it = withEach((name, body, timeout) => nt.it(name, typeof timeout === 'number' ? { timeout } : {}, body));
it.skip = (name, body) => nt.it(name, { skip: true }, body);
it.todo = (name) => nt.it(name, { todo: true }, () => {});
it.only = it;
export const test = it;

// ---- asymmetric matchers -------------------------------------------------------------------------------
const ASYM = Symbol('asymmetric');
const asym = (label, match) => ({ [ASYM]: true, match, toString: () => label });
const isAsym = (x) => x != null && x[ASYM] === true;

function equals(actual, expected, strict = false) {
  if (isAsym(expected)) return expected.match(actual);
  if (expected === null || typeof expected !== 'object' || actual === null || typeof actual !== 'object') {
    return Object.is(actual, expected) || (!strict && actual === expected);
  }
  if (expected instanceof Date || expected instanceof RegExp || expected instanceof Error) {
    return expected instanceof Error ? actual instanceof Error && actual.message === expected.message : isDeepStrictEqual(actual, expected);
  }
  if (expected instanceof Map || expected instanceof Set) return isDeepStrictEqual(actual, expected);
  if (Array.isArray(expected) !== Array.isArray(actual)) return false;
  if (Array.isArray(expected)) return expected.length === actual.length && expected.every((e, i) => equals(actual[i], e, strict));
  const defined = (o) => Object.keys(o).filter((k) => strict || o[k] !== undefined);
  const ek = defined(expected);
  const ak = defined(actual);
  return ek.length === ak.length && ek.every((k) => Object.prototype.hasOwnProperty.call(actual, k) && equals(actual[k], expected[k], strict));
}
function subset(actual, expected) {
  if (isAsym(expected)) return expected.match(actual);
  if (expected === null || typeof expected !== 'object') return Object.is(actual, expected);
  if (actual === null || typeof actual !== 'object') return false;
  if (Array.isArray(expected)) return Array.isArray(actual) && expected.length === actual.length && expected.every((e, i) => subset(actual[i], e));
  return Object.keys(expected).every((k) => k in actual && subset(actual[k], expected[k]));
}
const show = (v) => {
  if (isAsym(v)) return v.toString();
  if (typeof v === 'function') return `[Function ${v.name || 'anonymous'}]`;
  try {
    const s = JSON.stringify(v, (k, x) => (isAsym(x) ? x.toString() : x === undefined ? '[undefined]' : typeof x === 'bigint' ? `${x}n` : x), 2);
    return s === undefined ? String(v) : s;
  } catch {
    return String(v);
  }
};

function thrown(fn) {
  try {
    fn();
  } catch (e) {
    return { threw: true, error: e };
  }
  return { threw: false };
}
function errorMatches(error, expected) {
  if (expected === undefined) return true;
  const message = error?.message ?? String(error);
  if (typeof expected === 'string') return message.includes(expected);
  if (expected instanceof RegExp) return expected.test(message);
  if (typeof expected === 'function') return error instanceof expected;
  if (expected instanceof Error) return message === expected.message;
  if (isAsym(expected)) return expected.match(error);
  return subset(error, expected);
}

function matchers(actual, negate, wrap) {
  const check = (pass, message) => {
    if (negate ? pass : !pass) assert.fail(`${negate ? 'expected not: ' : ''}${message()}`);
  };
  const calls = () => {
    if (!actual?.mock) assert.fail('expected a jest.fn() mock');
    return actual.mock.calls;
  };
  const m = {
    toBe: (e) => check(Object.is(actual, e), () => `${show(actual)} to be ${show(e)}`),
    toEqual: (e) => check(equals(actual, e), () => `${show(actual)}\nto equal\n${show(e)}`),
    toStrictEqual: (e) => check(equals(actual, e, true), () => `${show(actual)}\nto strictly equal\n${show(e)}`),
    toMatchObject: (e) => check(subset(actual, e), () => `${show(actual)}\nto match object\n${show(e)}`),
    toBeTruthy: () => check(!!actual, () => `${show(actual)} to be truthy`),
    toBeFalsy: () => check(!actual, () => `${show(actual)} to be falsy`),
    toBeNull: () => check(actual === null, () => `${show(actual)} to be null`),
    toBeUndefined: () => check(actual === undefined, () => `${show(actual)} to be undefined`),
    toBeDefined: () => check(actual !== undefined, () => 'value to be defined'),
    toBeNaN: () => check(Number.isNaN(actual), () => `${show(actual)} to be NaN`),
    toBeInstanceOf: (c) => check(actual instanceof c, () => `${show(actual)} to be an instance of ${c.name}`),
    toBeGreaterThan: (n) => check(actual > n, () => `${actual} > ${n}`),
    toBeGreaterThanOrEqual: (n) => check(actual >= n, () => `${actual} >= ${n}`),
    toBeLessThan: (n) => check(actual < n, () => `${actual} < ${n}`),
    toBeLessThanOrEqual: (n) => check(actual <= n, () => `${actual} <= ${n}`),
    toBeCloseTo: (n, digits = 2) => check(Math.abs(actual - n) < 10 ** -digits / 2, () => `${actual} to be close to ${n}`),
    toHaveLength: (n) => check(actual != null && actual.length === n, () => `length ${actual?.length} to be ${n} (${show(actual)})`),
    toContain: (item) => check(typeof actual === 'string' ? actual.includes(item) : Array.from(actual ?? []).some((x) => Object.is(x, item)), () => `${show(actual)}\nto contain ${show(item)}`),
    toContainEqual: (item) => check(Array.from(actual ?? []).some((x) => equals(x, item)), () => `${show(actual)}\nto contain equal ${show(item)}`),
    toMatch: (e) => check(typeof e === 'string' ? String(actual).includes(e) : e.test(String(actual)), () => `${show(actual)}\nto match ${e}`),
    toHaveProperty: (path, ...rest) => {
      const keys = Array.isArray(path) ? path : String(path).split('.');
      let cur = actual;
      let has = true;
      for (const k of keys) {
        if (cur != null && k in Object(cur)) cur = cur[k];
        else {
          has = false;
          break;
        }
      }
      check(has && (rest.length === 0 || equals(cur, rest[0])), () => `${show(actual)} to have property ${keys.join('.')}${rest.length ? ` = ${show(rest[0])}` : ''}`);
    },
    toThrow: (e) => {
      const r = thrown(actual);
      check(r.threw && errorMatches(r.error, e), () => (r.threw ? `thrown "${r.error?.message ?? r.error}" to match ${show(e) ?? e}` : 'function to throw'));
    },
    toHaveBeenCalled: () => check(calls().length > 0, () => 'mock to have been called'),
    toHaveBeenCalledTimes: (n) => check(calls().length === n, () => `mock called ${calls().length} times, expected ${n}`),
    toHaveBeenCalledWith: (...args) => check(calls().some((c) => equals(c, args)), () => `mock calls ${show(calls())}\nto include ${show(args)}`),
    toHaveBeenLastCalledWith: (...args) => check(calls().length > 0 && equals(calls().at(-1), args), () => `last call ${show(calls().at(-1))}\nto be ${show(args)}`),
    toHaveBeenNthCalledWith: (n, ...args) => check(equals(calls()[n - 1], args), () => `call ${n} ${show(calls()[n - 1])}\nto be ${show(args)}`),
  };
  m.toThrowError = m.toThrow;
  return wrap ? Object.fromEntries(Object.entries(m).map(([k, f]) => [k, wrap(f)])) : m;
}

export function expect(actual) {
  const base = matchers(actual, false);
  base.not = matchers(actual, true);
  const settle = (negate, rejected) => new Proxy({}, {
    get: (_t, name) => async (...args) => {
      let value;
      let error;
      let didReject = false;
      try {
        value = await actual;
      } catch (e) {
        didReject = true;
        error = e;
      }
      if (rejected) {
        if (!didReject) assert.fail('expected promise to reject');
        if (name === 'toThrow' || name === 'toThrowError') {
          const ok = errorMatches(error, args[0]);
          if (negate ? ok : !ok) assert.fail(`rejection "${error?.message ?? error}" ${negate ? 'not ' : ''}to match ${args[0]}`);
          return;
        }
        return matchers(error, negate)[name](...args);
      }
      if (didReject) throw error;
      return matchers(value, negate)[name](...args);
    },
  });
  base.resolves = settle(false, false);
  base.resolves.not = settle(true, false);
  base.rejects = settle(false, true);
  base.rejects.not = settle(true, true);
  return base;
}
expect.anything = () => asym('anything', (x) => x !== null && x !== undefined);
expect.any = (ctor) => asym(`any(${ctor.name})`, (x) => (ctor === String ? typeof x === 'string' : ctor === Number ? typeof x === 'number' : ctor === Boolean ? typeof x === 'boolean' : ctor === Function ? typeof x === 'function' : ctor === Object ? typeof x === 'object' && x !== null : x instanceof ctor));
expect.stringContaining = (s) => asym(`stringContaining(${s})`, (x) => typeof x === 'string' && x.includes(s));
expect.stringMatching = (re) => asym(`stringMatching(${re})`, (x) => typeof x === 'string' && (typeof re === 'string' ? x.includes(re) : re.test(x)));
expect.objectContaining = (o) => asym(`objectContaining(${show(o)})`, (x) => subset(x, o));
expect.arrayContaining = (a) => asym(`arrayContaining(${show(a)})`, (x) => Array.isArray(x) && a.every((e) => x.some((y) => equals(y, e))));
expect.not = {
  stringContaining: (s) => asym(`not.stringContaining(${s})`, (x) => !(typeof x === 'string' && x.includes(s))),
  stringMatching: (re) => asym(`not.stringMatching(${re})`, (x) => !(typeof x === 'string' && (typeof re === 'string' ? x.includes(re) : re.test(x)))),
  objectContaining: (o) => asym(`not.objectContaining(${show(o)})`, (x) => !subset(x, o)),
  arrayContaining: (a) => asym(`not.arrayContaining(${show(a)})`, (x) => !(Array.isArray(x) && a.every((e) => x.some((y) => equals(y, e))))),
};

// ---- mocks -------------------------------------------------------------------------------------------
const allMocks = new Set();
function fn(impl) {
  let current = impl;
  const once = [];
  const mock = function (...args) {
    mock.mock.calls.push(args);
    const run = once.length ? once.shift() : current;
    try {
      const value = run ? run.apply(this, args) : undefined;
      mock.mock.results.push({ type: 'return', value });
      return value;
    } catch (error) {
      mock.mock.results.push({ type: 'throw', value: error });
      throw error;
    }
  };
  mock.mock = { calls: [], results: [] };
  mock.mockImplementation = (f) => ((current = f), mock);
  mock.mockImplementationOnce = (f) => (once.push(f), mock);
  mock.mockReturnValue = (v) => ((current = () => v), mock);
  mock.mockReturnValueOnce = (v) => (once.push(() => v), mock);
  mock.mockResolvedValue = (v) => ((current = () => Promise.resolve(v)), mock);
  mock.mockResolvedValueOnce = (v) => (once.push(() => Promise.resolve(v)), mock);
  mock.mockRejectedValue = (v) => ((current = () => Promise.reject(v)), mock);
  mock.mockClear = () => ((mock.mock.calls = []), (mock.mock.results = []), mock);
  mock.mockReset = () => ((current = undefined), (once.length = 0), mock.mockClear());
  mock.mockRestore = () => mock.mockReset();
  allMocks.add(mock);
  return mock;
}
export const jest = {
  fn,
  spyOn(object, key) {
    const original = object[key];
    const spy = fn(function (...args) {
      return original.apply(this, args);
    });
    spy.mockRestore = () => {
      object[key] = original;
      return spy;
    };
    object[key] = spy;
    return spy;
  },
  clearAllMocks: () => allMocks.forEach((m) => m.mockClear()),
  resetAllMocks: () => allMocks.forEach((m) => m.mockReset()),
  restoreAllMocks: () => allMocks.forEach((m) => m.mockRestore()),
  setTimeout: () => {},
};
