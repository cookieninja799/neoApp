// Whether a shell command is one call. The PreToolUse hook (command-shape-hook.mjs)
// refuses the rest with this message. Pure: it does not read files or start a process.

export type CommandShape = { ok: true } | { ok: false; message: string };

const PLACEHOLDER = '<one -m per paragraph>';

type Span = { start: number; end: number };
type Heredoc = Span & { body: string };
type Inner = Span & { inner: string };
type Sep = Span;
type Parsed = { seps: Sep[]; heredocs: Heredoc[]; flags: Span[]; inners: Inner[] };
type Part = { text: string; base: number };

export function commandShape(command: string): CommandShape {
  const calls = callsFor(command);
  if (calls == null) return { ok: true };
  const lines = calls.map((call, i) => `${i + 1}. ${call}`);
  return { ok: false, message: `One command per call. Split this into separate calls:\n${lines.join('\n')}` };
}

function callsFor(command: string): string[] | null {
  const parsed = parse(command);
  const seps = withoutTrailingPager(command, parsed.seps);
  const parts = splitParts(command, seps).filter((part) => part.text.trim().length > 0);
  if (parts.length === 0) return null;
  if (parts.length === 1 && !partBad(parts[0], parsed)) {
    const inner = innerCalls(parts[0], parsed);
    return inner.length > 0 ? inner : null;
  }
  const calls: string[] = [];
  for (const part of parts) {
    const inner = innerCalls(part, parsed);
    if (partBad(part, parsed)) calls.push(rewrite(part, parsed));
    if (inner.length > 0) calls.push(...inner);
    else if (!partBad(part, parsed)) calls.push(part.text.trim());
  }
  return calls.length > 0 ? calls : null;
}

function withoutTrailingPager(command: string, seps: Sep[]): Sep[] {
  if (seps.length === 0) return seps;
  const last = seps[seps.length - 1];
  if (command.slice(last.start, last.end) !== '|') return seps;
  const right = command.slice(last.end);
  if (!/^\s*(tail|head)(\s|$)/.test(right)) return seps;
  return seps.slice(0, -1);
}

function splitParts(command: string, seps: Sep[]): Part[] {
  const parts: Part[] = [];
  let start = 0;
  for (const sep of seps) {
    parts.push({ text: command.slice(start, sep.start), base: start });
    start = sep.end;
  }
  parts.push({ text: command.slice(start), base: start });
  return parts;
}

function partBad(part: Part, parsed: Parsed): boolean {
  const end = part.base + part.text.length;
  const hits = (span: Span) => span.start >= part.base && span.start < end;
  if (parsed.heredocs.some(hits)) return true;
  return isGitCommit(part.text) && parsed.flags.some(hits);
}

function innerCalls(part: Part, parsed: Parsed): string[] {
  const end = part.base + part.text.length;
  const calls: string[] = [];
  for (const inner of parsed.inners) {
    if (inner.start < part.base || inner.start >= end) continue;
    const nested = callsFor(inner.inner);
    if (nested) calls.push(...nested);
  }
  return calls;
}

function rewrite(part: Part, parsed: Parsed): string {
  const end = part.base + part.text.length;
  const heredocs = parsed.heredocs.filter((span) => span.start >= part.base && span.start < end);
  const flags = isGitCommit(part.text)
    ? parsed.flags.filter((span) => span.start >= part.base && span.start < end)
    : [];
  const removals = [...heredocs, ...flags].sort((a, b) => b.start - a.start);
  let text = part.text;
  for (const span of removals) {
    text = cut(text, span.start - part.base, span.end - part.base);
  }
  const messages: string[] = [];
  for (const heredoc of heredocs) {
    for (const paragraph of paragraphs(heredoc.body)) messages.push(`-m ${quote(paragraph)}`);
  }
  if (flags.length > 0) messages.push(`-m ${quote(PLACEHOLDER)}`);
  if (messages.length === 0) return text;
  if (isGitCommit(text) || isGitCommit(part.text)) return `${text} ${messages.join(' ')}`.trim();
  if (heredocs.length > 0 && flags.length === 0) {
    const preview = heredocs.flatMap((heredoc) => paragraphs(heredoc.body)).join(' / ');
    return `Write with the Edit or Write tool, no heredoc: ${preview}`;
  }
  return `Drop -F/--file and pass the text in the call: ${text}`;
}

function cut(text: string, start: number, end: number): string {
  const left = text.slice(0, start).trimEnd();
  const right = text.slice(end).trimStart();
  if (!left) return right;
  if (!right) return left;
  return `${left} ${right}`;
}

function isGitCommit(text: string): boolean {
  const tokens = commandTokens(text);
  let i = 0;
  while (i < tokens.length && tokens[i].includes('=')) i++;
  const command = tokens[i];
  if (command !== 'git' && !command?.endsWith('/git')) return false;
  i++;
  while (i < tokens.length) {
    const token = tokens[i];
    if (token === 'commit') return true;
    if (token === '--' || !token.startsWith('-')) return false;
    i += optionTakesValue(token) ? 2 : 1;
  }
  return false;
}

function commandTokens(text: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < text.length) {
    while (text[i] === ' ' || text[i] === '\t' || text[i] === '\n') i++;
    if (i >= text.length) break;
    const start = i;
    const quote = text[i];
    if (quote === '"' || quote === "'") {
      i++;
      while (i < text.length && text[i] !== quote) i++;
      if (i < text.length) i++;
    } else {
      while (i < text.length && text[i] !== ' ' && text[i] !== '\t' && text[i] !== '\n') {
        if (text[i] === '"' || text[i] === "'") {
          const mark = text[i];
          i++;
          while (i < text.length && text[i] !== mark) i++;
          if (i < text.length) i++;
        } else i++;
      }
    }
    tokens.push(text.slice(start, i));
  }
  return tokens;
}

function optionTakesValue(flag: string): boolean {
  if (flag === '-C' || flag === '-c') return true;
  const name = flag.startsWith('--') ? flag.slice(2) : '';
  if (name.includes('=')) return false;
  return name === 'git-dir' || name === 'work-tree' || name === 'namespace';
}

function paragraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, ' ').trim())
    .filter((paragraph) => paragraph.length > 0);
}

function quote(text: string): string {
  return `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function parse(command: string): Parsed {
  const seps: Sep[] = [];
  const heredocs: Heredoc[] = [];
  const flags: Span[] = [];
  const inners: Inner[] = [];
  let i = 0;
  while (i < command.length) {
    const c = command[i];
    if (c === ' ' || c === '\t') {
      i++;
      continue;
    }
    if (c === '\\' && command[i + 1] === '\n') {
      i += 2;
      continue;
    }
    if (c === '\n') {
      seps.push({ start: i, end: i + 1 });
      i++;
      continue;
    }
    if (c === '#') {
      while (i < command.length && command[i] !== '\n') i++;
      continue;
    }
    if (c === "'") {
      i++;
      while (i < command.length && command[i] !== "'") i++;
      i++;
      continue;
    }
    if (c === '"') {
      i = scanDouble(command, i, inners);
      continue;
    }
    if (c === '`') {
      i = scanBacktick(command, i, inners);
      continue;
    }
    if (c === '$' && command[i + 1] === '(') {
      i = scanSubstitution(command, i, inners);
      continue;
    }
    if (c === '(' || c === ')') {
      i++;
      continue;
    }
    if (c === '&') {
      if (command[i + 1] === '&') {
        seps.push({ start: i, end: i + 2 });
        i += 2;
        continue;
      }
      if (command[i + 1] === '>') {
        i += 2;
        continue;
      }
      seps.push({ start: i, end: i + 1 });
      i++;
      continue;
    }
    if (c === '|') {
      const len = command[i + 1] === '|' || command[i + 1] === '&' ? 2 : 1;
      seps.push({ start: i, end: i + len });
      i += len;
      continue;
    }
    if (c === ';') {
      seps.push({ start: i, end: i + 1 });
      i++;
      continue;
    }
    if (c === '<' && command[i + 1] === '<' && command[i + 2] !== '<') {
      const heredoc = readHeredoc(command, i);
      heredocs.push(heredoc);
      i = heredoc.end;
      continue;
    }
    if (c === '<' || c === '>') {
      i++;
      if (command[i] === '&') i++;
      continue;
    }
    const wordStart = i;
    i = readWord(command, i);
    if (i === wordStart) i++;
    const flagged = fileFlag(command.slice(wordStart, i));
    if (flagged) {
      let end = i;
      if (flagged.needsOperand) end = operandEnd(command, i);
      flags.push({ start: wordStart, end });
    }
  }
  return { seps, heredocs, flags, inners };
}

function scanDouble(command: string, i: number, inners: Inner[]): number {
  i++;
  while (i < command.length) {
    if (command[i] === '\\') {
      i += 2;
      continue;
    }
    if (command[i] === '"') return i + 1;
    if (command[i] === '`') {
      i = scanBacktick(command, i, inners);
      continue;
    }
    if (command[i] === '$' && command[i + 1] === '(') {
      i = scanSubstitution(command, i, inners);
      continue;
    }
    i++;
  }
  return i;
}

function scanBacktick(command: string, i: number, inners: Inner[]): number {
  const innerStart = i + 1;
  i++;
  while (i < command.length && command[i] !== '`') {
    if (command[i] === '\\') i += 2;
    else i++;
  }
  inners.push({ start: innerStart - 1, end: i + 1, inner: command.slice(innerStart, i) });
  return i < command.length ? i + 1 : i;
}

function scanSubstitution(command: string, i: number, inners: Inner[]): number {
  const innerStart = i + 2;
  const end = skipBalanced(command, innerStart);
  inners.push({ start: i, end, inner: command.slice(innerStart, end - 1) });
  return end;
}

function skipBalanced(command: string, i: number): number {
  let depth = 1;
  while (i < command.length && depth > 0) {
    const c = command[i];
    if (c === '\\') {
      i += 2;
      continue;
    }
    if (c === "'") {
      i++;
      while (i < command.length && command[i] !== "'") i++;
      i++;
      continue;
    }
    if (c === '"') {
      i = scanDouble(command, i, []);
      continue;
    }
    if (c === '(') depth++;
    if (c === ')') depth--;
    i++;
  }
  return i;
}

function readWord(command: string, i: number): number {
  while (i < command.length && !isWordEnd(command[i])) {
    if (command[i] === '$' && command[i + 1] === '(') break;
    if (command[i] === '\\') i += 2;
    else i++;
  }
  return i;
}

function isWordEnd(c: string): boolean {
  return (
    c === ' ' ||
    c === '\t' ||
    c === '\n' ||
    c === '&' ||
    c === '|' ||
    c === ';' ||
    c === '<' ||
    c === '>' ||
    c === '`' ||
    c === '#' ||
    c === '"' ||
    c === "'"
  );
}

function fileFlag(word: string): { needsOperand: boolean } | null {
  if (word === '--file') return { needsOperand: true };
  if (word.startsWith('--file=')) return { needsOperand: false };
  if (word.startsWith('--')) return null;
  if (!word.startsWith('-') || word === '-') return null;
  const cluster = word.slice(1);
  const at = cluster.indexOf('F');
  if (at === -1) return null;
  return { needsOperand: cluster.slice(at + 1).length === 0 };
}

function operandEnd(command: string, i: number): number {
  let j = i;
  while (j < command.length && (command[j] === ' ' || command[j] === '\t')) j++;
  if (j >= command.length || command[j] === '-' || command[j] === '\n') return i;
  return readWord(command, j);
}

function readHeredoc(command: string, at: number): Heredoc {
  let i = at + 2;
  let stripTabs = false;
  if (command[i] === '-') {
    stripTabs = true;
    i++;
  }
  let delim = '';
  const quote = command[i];
  if (quote === "'" || quote === '"') {
    i++;
    const start = i;
    while (i < command.length && command[i] !== quote) i++;
    delim = command.slice(start, i);
    if (i < command.length) i++;
  } else {
    if (command[i] === '\\') i++;
    const start = i;
    while (i < command.length && command[i] !== '\n' && command[i] !== ' ' && command[i] !== '\t') i++;
    delim = command.slice(start, i);
  }
  const nl = command.indexOf('\n', i);
  if (nl === -1) return { start: at, end: i, body: '' };
  const bodyStart = nl + 1;
  const lines = command.slice(bodyStart).split('\n');
  const body: string[] = [];
  let consumed = 0;
  let closed = false;
  for (const line of lines) {
    const shown = stripTabs ? line.replace(/^\t+/, '') : line;
    if (shown === delim) {
      closed = true;
      break;
    }
    body.push(shown);
    consumed += line.length + 1;
  }
  const end = closed ? bodyStart + consumed + lines[body.length].length : command.length;
  const after = command[end] === '\n' ? end + 1 : end;
  return { start: at, end: closed ? after : command.length, body: body.join('\n') };
}
