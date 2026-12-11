// The summary of `./wf check` (check.mjs): each step's result in, text out. Pure, so tests cover it; the command
// only runs the steps, saves their output and prints this. Written in erasable TypeScript only, so node runs it
// without a build step.

export type StepResult = {
  name: string;
  ok: boolean;
  detail?: string;
  /** Seconds the step took, when measured. */
  seconds?: number;
  /** The last non-empty lines of a failed repo step's output, for the failure report. */
  tail?: string[];
};

/** How many lines of a failed repo step's output the report shows. */
export const TAIL_LINES = 15;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * What `check-plans`' last line says after `Plans OK, ` or `Plans: ` (e.g. `1 new finding, 2 already on origin/main`);
 * nothing for a plain `Plans OK` or output with no such line.
 */
export function plansDetail(output: string): string | undefined {
  const last = output.trimEnd().split(/\r?\n/).pop() ?? '';
  return last.match(/^Plans(?: OK,|:) (.+)$/)?.[1];
}

/** What the agent files check's last line counts (`Agent files: 2 findings` → `2 findings`); nothing when it passed. */
export function agentsDetail(output: string): string | undefined {
  const last = output.trimEnd().split(/\r?\n/).pop() ?? '';
  return last.match(/^Agent files: (.+)$/)?.[1];
}

/** The last `limit` non-empty lines of some output, trailing whitespace trimmed. */
export function lastLines(output: string, limit = TAIL_LINES): string[] {
  return output
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== '')
    .slice(-limit);
}

/** `0.4s`, `12s`, `2m05s`. */
export function formatSeconds(seconds: number): string {
  if (seconds < 10) return `${seconds.toFixed(1)}s`;
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}m${String(whole % 60).padStart(2, '0')}s`;
}

export type StepRun = {
  /** The step's exit code (any non-zero value, or 1 for a signal, when it did not exit on its own). */
  code: number;
  output: string;
  /** The step was killed for running past its time limit. */
  timedOut?: boolean;
  /** The limit it ran past, in minutes. */
  timeoutMinutes?: number;
  seconds?: number;
  /** The step's `proof`: a pattern (multiline) its output must match for an exit 0 to count as a pass. */
  proof?: string;
};

/**
 * A repo step's result: it passes when it exits 0 and, if it has a `proof`, its output matches it (so a stub that
 * exits 0 and prints nothing fails); a failure names the exit code (or the time limit) and keeps the output's tail.
 */
export function stepResult(name: string, run: StepRun): StepResult {
  const base = { name, ...(run.seconds === undefined ? {} : { seconds: run.seconds }) };
  if (run.timedOut) {
    return { ...base, ok: false, detail: `timed out after ${run.timeoutMinutes} min`, tail: lastLines(run.output) };
  }
  if (run.code === 0 && run.proof !== undefined && !new RegExp(run.proof, 'm').test(run.output)) {
    return { ...base, ok: false, detail: `exit 0 but no output matched /${run.proof}/`, tail: lastLines(run.output) };
  }
  if (run.code === 0) return { ...base, ok: true };
  return { ...base, ok: false, detail: `exit ${run.code}`, tail: lastLines(run.output) };
}

/** For each failed repo step: its name, exit code and the last lines of its output. Empty when none has a tail. */
export function failureReport(steps: StepResult[]): string {
  return steps
    .filter((s) => !s.ok && s.tail && s.tail.length > 0)
    .map((s) => `--- ${s.name} failed${s.detail ? ` (${s.detail})` : ''}; last ${plural(s.tail!.length, 'line')} of its output:\n${s.tail!.map((l) => `    ${l}`).join('\n')}`)
    .join('\n');
}

const describeStep = (s: StepResult) => {
  const parts = [s.detail, s.seconds === undefined ? undefined : formatSeconds(s.seconds)].filter(Boolean);
  return parts.length ? `${s.name} (${parts.join(', ')})` : s.name;
};

/** One line: what failed (or OK), what passed, and the file the full output was saved to. */
export function summaryLine(steps: StepResult[], outputFile: string): string {
  const failed = steps.filter((s) => !s.ok);
  const passed = steps.filter((s) => s.ok);
  if (failed.length === 0) return `Check OK: ${passed.map(describeStep).join(', ')}. Output: ${outputFile}`;
  const passedPart = passed.length > 0 ? ` Passed: ${passed.map(describeStep).join(', ')}.` : '';
  return `Check FAILED: ${failed.map(describeStep).join(', ')}.${passedPart} Output: ${outputFile}`;
}
