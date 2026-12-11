// Whether an Assignment row may run today: paused until a date (`pausedUntil`), or out of usage until a date
// (`outOfUsageUntil`). A date that has come or passed means the row runs again. Also a model's provider. No imports but
// types, so assignment.ts, balance-core.ts and dispatch-core.ts can all use it (dispatch-core only type-imports the
// loader). Written in erasable TypeScript only, so Node runs it directly without a build step.

import type { Provider } from './assignment.ts';

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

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
 * A row with `pausedUntil` is paused while `today` is before that date: through the end of the day before it,
 * live again on the date itself. Both are local `YYYY-MM-DD` strings, which compare in date order.
 */
export function isPausedOn(pausedUntil: string | undefined, today: string): boolean {
  return pausedUntil !== undefined && today < pausedUntil;
}

/** A row with `outOfUsageUntil` is out of usage while `today` is before that date, as `isPausedOn`. */
export function isOutOfUsageOn(outOfUsageUntil: string | undefined, today: string): boolean {
  return outOfUsageUntil !== undefined && today < outOfUsageUntil;
}

// `opus` / `sonnet` / `haiku` are the Claude family names the Assignment already uses; the prefixed slugs are the other families.
export function modelProvider(model: string): Provider | undefined {
  if (model === 'opus' || model === 'sonnet' || model === 'haiku' || model.startsWith('claude-')) return 'anthropic';
  if (model.startsWith('gemini-')) return 'google';
  if (model.startsWith('grok-')) return 'xai';
  if (model.startsWith('gpt-') || /^o[134](?:-.*)?$/.test(model) || /^codex(?:-.*)?$/.test(model)) return 'openai';
  return undefined;
}
