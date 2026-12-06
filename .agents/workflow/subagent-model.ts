// Whether an Agent tool call names a model. The PreToolUse hook (subagent-model-hook.mjs)
// refuses one that does not, with this message. Pure: it does not read files or start a process.
// A fork is exempt: it always inherits the session's model and ignores an override. The hook
// does not choose the model, it only requires that one is named.

export type SubagentModel = { ok: true } | { ok: false; message: string };

const MESSAGE =
  'Name a model: set `model: "sonnet"` on this Agent call ' +
  '(general-purpose subagents run on the cheaper model; a fork is exempt).';

export function subagentModel(toolInput: unknown): SubagentModel {
  if (toolInput == null || typeof toolInput !== 'object') return { ok: true };
  const input = toolInput as { model?: unknown; subagent_type?: unknown };
  if (input.subagent_type === 'fork') return { ok: true };
  if (typeof input.model === 'string' && input.model.length > 0) return { ok: true };
  return { ok: false, message: MESSAGE };
}
