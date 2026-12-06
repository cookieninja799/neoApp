#!/usr/bin/env node
// PreToolUse hook on the Agent tool. Refuses a subagent call that names no model, with the
// message from subagentModel. A fork or a call with a model prints nothing. Any error exits 0
// so a hook failure does not block an ordinary call.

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
  const { subagentModel } = await import('./subagent-model.ts');
  const raw = await readStdin();
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0);
  }
  const result = subagentModel(input?.tool_input);
  if (result.ok) process.exit(0);
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: result.message,
      },
    }),
  );
} catch {
  process.exit(0);
}
