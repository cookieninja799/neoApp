import { describe, expect, it } from './_jest.mjs';
import { commandShape } from '../command-shape.ts';

// Seam: commandShape(command) → allow, or one refusal that says "one command per call"
// and how to split this command.

const SPLIT = 'One command per call. Split this into separate calls:\n';

function refused(command: string, calls: string[]) {
  expect(commandShape(command)).toEqual({
    ok: false,
    message: SPLIT + calls.map((call, i) => `${i + 1}. ${call}`).join('\n'),
  });
}

describe('commandShape', () => {
  it('allows a single command, including a quoted pipe, --file or -F and a trailing tail or head', () => {
    expect(commandShape('git status')).toEqual({ ok: true });
    expect(commandShape('./wf check')).toEqual({ ok: true });
    expect(commandShape('git commit -m "a | b"')).toEqual({ ok: true });
    expect(commandShape('git commit -m "a && b"')).toEqual({ ok: true });
    expect(commandShape('git commit -m "Docs: --file option"')).toEqual({ ok: true });
    expect(commandShape('git commit -m "support -n flag"')).toEqual({ ok: true });
    expect(commandShape('git commit -m "use -F for the message"')).toEqual({ ok: true });
    expect(commandShape('git log --oneline 2>&1 | tail -40')).toEqual({ ok: true });
    expect(commandShape('git diff --stat | tail')).toEqual({ ok: true });
    expect(commandShape('git diff --stat | head')).toEqual({ ok: true });
    expect(commandShape('git diff | head -n 20')).toEqual({ ok: true });
    expect(commandShape("echo '$(git status && git diff)'")).toEqual({ ok: true });
    expect(commandShape('echo $HOME')).toEqual({ ok: true });
    expect(commandShape('echo $?')).toEqual({ ok: true });
    expect(commandShape('echo (a)')).toEqual({ ok: true });
    expect(commandShape('grep -F pattern file.txt')).toEqual({ ok: true });
    expect(commandShape('git grep -F commit')).toEqual({ ok: true });
    expect(commandShape('git log -F --grep=commit')).toEqual({ ok: true });
    expect(commandShape('grep -F git docs/commit.md')).toEqual({ ok: true });
    expect(commandShape('echo git commit -F x')).toEqual({ ok: true });
    expect(commandShape('echo x$(date)')).toEqual({ ok: true });
    expect(commandShape('ls -lF')).toEqual({ ok: true });
    expect(commandShape('make test --file cases.txt')).toEqual({ ok: true });
  });

  it('refuses a chain and names each call', () => {
    refused('git status && git diff', ['git status', 'git diff']);
    refused('git status || git diff', ['git status', 'git diff']);
    refused('git status; git diff', ['git status', 'git diff']);
    refused('git diff | wc -l', ['git diff', 'wc -l']);
    refused('git status\ngit diff', ['git status', 'git diff']);
    refused('echo $HOME && git status', ['echo $HOME', 'git status']);
    refused('git status && git diff | tail -5', ['git status', 'git diff | tail -5']);
  });

  it('refuses a heredoc and turns a commit body into one -m per paragraph', () => {
    refused("git commit <<'EOF'\nsubject\n\nbody line\nEOF", [
      'git commit -m "subject" -m "body line"',
    ]);
    refused('git commit -m "subject" <<EOF\nmore\nEOF', ['git commit -m "subject" -m "more"']);
    refused("cat > notes.txt <<'EOF'\nhello\nEOF", [
      'Write with the Edit or Write tool, no heredoc: hello',
    ]);
  });

  it('refuses -F and --file and names the -m split', () => {
    refused('git commit -F msg.txt', ['git commit -m "<one -m per paragraph>"']);
    refused('git commit --file msg.txt', ['git commit -m "<one -m per paragraph>"']);
    refused('git commit --file=msg.txt', ['git commit -m "<one -m per paragraph>"']);
    refused('git -C dir commit -F msg.txt', ['git -C dir commit -m "<one -m per paragraph>"']);
    refused('git --no-pager commit -F msg.txt', ['git --no-pager commit -m "<one -m per paragraph>"']);
    refused('git -C "my dir" commit -F msg.txt', ['git -C "my dir" commit -m "<one -m per paragraph>"']);
    refused('git -c user.name="A B" commit -F msg.txt', [
      'git -c user.name="A B" commit -m "<one -m per paragraph>"',
    ]);
    refused('echo a$(git status && git diff)', ['git status', 'git diff']);
    refused('git commit -m "keep" -F msg.txt', [
      'git commit -m "keep" -m "<one -m per paragraph>"',
    ]);
  });

  it('refuses a chain hidden in a substitution and names the inner calls', () => {
    refused('echo $(git status && git diff)', ['git status', 'git diff']);
    refused('echo "$(git status && git diff)"', ['git status', 'git diff']);
  });
});
