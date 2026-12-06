#!/usr/bin/env node
// PreToolUse hook. Refuses a chained, heredoc, -F or --file command with the
// split message from commandShape. A single command prints nothing. Any error
// exits 0 so a hook failure does not block an ordinary command.

function readStdin() {
  return new Promise((resolve, reject) => {
    let raw = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      raw += chunk;
    });
    process.stdin.on('end', () => resolve(raw));
    process.stdin.on('error', reject);
  });
}

try {
  const { commandShape } = await import('./command-shape.ts');
  const raw = await readStdin();
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0);
  }
  const command = input?.tool_input?.command;
  if (typeof command !== 'string') process.exit(0);
  const shape = commandShape(command);
  if (shape.ok) process.exit(0);
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: shape.message,
      },
    }),
  );
} catch {
  process.exit(0);
}
