// Whether an Assignment row may run now: paused (`pausedUntil`) or out of usage (`outOfUsageUntil`) until a local date
// or an instant. A date holds the row through the day before it; a date-time with an offset holds it until that
// instant. Once it has come, the row runs again. Also a model's provider. No imports but types, so assignment.ts,
// balance-core.ts and dispatch-core.ts can all use it (dispatch-core only type-imports the loader). Written in erasable
// TypeScript only, so Node runs it directly without a build step.

import type { Provider } from './assignment.ts';

/** The clock a row is read against: the moment now, or a local day written `YYYY-MM-DD` (read from its midnight). */
export type Clock = Date | string;

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-](\d{2}):(\d{2}))$/;

/** True for an ISO date-time with an offset (`2026-12-15T11:41:00-05:00`, `…Z`) whose parts are in range. */
export function isDateTimeWithOffset(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const m = DATE_TIME.exec(value);
  if (!m || !isCalendarDate(m[1])) return false;
  const [hour, minute, second] = [Number(m[2]), Number(m[3]), Number(m[4] ?? 0)];
  if (hour > 23 || minute > 59 || second > 59) return false;
  if (m[6] !== undefined && (Number(m[6]) > 14 || Number(m[7]) > 59)) return false;
  return !Number.isNaN(Date.parse(value));
}

/** A value `pausedUntil` or `outOfUsageUntil` may hold: a `YYYY-MM-DD` date, or a date-time with an offset. */
export function isUntil(value: unknown): value is string {
  return isCalendarDate(value) || isDateTimeWithOffset(value);
}

function instantOf(clock: Clock): number {
  if (clock instanceof Date) return clock.getTime();
  const [y, mo, d] = clock.split('-').map(Number);
  return new Date(y, mo - 1, d).getTime();
}

/** The day a clock falls on, as `YYYY-MM-DD` in local time. */
export function clockDay(clock: Clock): string {
  return clock instanceof Date ? localDate(clock) : clock;
}

/** True while `until` (a date or a date-time with an offset) has not come yet on `now`. */
export function isHeldAt(until: string | undefined, now: Clock): boolean {
  if (until === undefined) return false;
  if (isCalendarDate(until)) return clockDay(now) < until;
  return instantOf(now) < Date.parse(until);
}

/** True for a real calendar date written `YYYY-MM-DD` (`2026-12-32` is not one). */
export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const m = CALENDAR_DATE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

/** Today's date as `YYYY-MM-DD` in the machine's local time zone. */
export function localDate(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * A row with `pausedUntil` is paused while `now` is before it: a date holds it through the end of the day before it
 * (live again on the date itself), a date-time with an offset holds it until that instant.
 */
export function isPausedOn(pausedUntil: string | undefined, now: Clock): boolean {
  return isHeldAt(pausedUntil, now);
}

/** A row with `outOfUsageUntil` is out of usage while `now` is before it, as `isPausedOn`. */
export function isOutOfUsageOn(outOfUsageUntil: string | undefined, now: Clock): boolean {
  return isHeldAt(outOfUsageUntil, now);
}
// `opus` / `sonnet` / `haiku` are the Claude family names the Assignment already uses; the prefixed slugs are the other families.
export function modelProvider(model: string): Provider | undefined {
  if (model === 'opus' || model === 'sonnet' || model === 'haiku' || model.startsWith('claude-')) return 'anthropic';
  if (model.startsWith('gemini-')) return 'google';
  if (model.startsWith('grok-')) return 'xai';
  if (model.startsWith('gpt-') || /^o[134](?:-.*)?$/.test(model) || /^codex(?:-.*)?$/.test(model)) return 'openai';
  return undefined;
}
