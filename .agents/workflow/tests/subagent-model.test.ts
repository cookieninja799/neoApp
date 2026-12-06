import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from './_jest.mjs';
import { subagentModel } from '../subagent-model.ts';

// Seam: subagentModel(toolInput) → allow, or one refusal that names the fix
// (set `model` on the Agent call; a fork is exempt).

const HOOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'subagent-model-hook.mjs');

function runHook(input: string) {
  return spawnSync(process.execPath, [HOOK], { input, encoding: 'utf8' });
}

describe('subagentModel', () => {
  it('refuses an Agent call with no model, and the message names the fix', () => {
    const result = subagentModel({ description: 'x', prompt: 'y' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain('model');
      expect(result.message).toContain('"sonnet"');
      expect(result.message).toContain('fork');
    }
  });

  it('allows a call that names a model, any value', () => {
    expect(subagentModel({ prompt: 'y', model: 'sonnet' })).toEqual({ ok: true });
    expect(subagentModel({ prompt: 'y', model: 'opus' })).toEqual({ ok: true });
    expect(subagentModel({ prompt: 'y', model: 'anything-else' })).toEqual({ ok: true });
  });

  it('allows a fork with no model', () => {
    expect(subagentModel({ prompt: 'y', subagent_type: 'fork' })).toEqual({ ok: true });
  });

  it('refuses a named subagent type, or none, with no model', () => {
    expect(subagentModel({ prompt: 'y', subagent_type: 'general-purpose' }).ok).toBe(false);
    expect(subagentModel({ prompt: 'y', subagent_type: 'Explore' }).ok).toBe(false);
    expect(subagentModel({ prompt: 'y', subagent_type: '' }).ok).toBe(false);
  });

  it('treats an empty or non-string model as no model', () => {
    expect(subagentModel({ prompt: 'y', model: '' }).ok).toBe(false);
    expect(subagentModel({ prompt: 'y', model: null }).ok).toBe(false);
  });

  it('allows input it cannot read, as the Bash hook does', () => {
    expect(subagentModel(undefined)).toEqual({ ok: true });
    expect(subagentModel(null)).toEqual({ ok: true });
    expect(subagentModel('text')).toEqual({ ok: true });
  });
});

describe('subagent-model-hook.mjs', () => {
  it('denies an Agent call with no model, with the reason on stdout and exit 0', () => {
    const result = runHook(JSON.stringify({ tool_name: 'Agent', tool_input: { prompt: 'y' } }));
    expect(result.status).toBe(0);
    const out = JSON.parse(result.stdout);
    expect(out.hookSpecificOutput.hookEventName).toBe('PreToolUse');
    expect(out.hookSpecificOutput.permissionDecision).toBe('deny');
    expect(out.hookSpecificOutput.permissionDecisionReason).toContain('model');
  });

  it('prints nothing for a named model, a fork, and input it cannot read', () => {
    const inputs = [
      JSON.stringify({ tool_name: 'Agent', tool_input: { prompt: 'y', model: 'sonnet' } }),
      JSON.stringify({ tool_name: 'Agent', tool_input: { prompt: 'y', subagent_type: 'fork' } }),
      '',
      'not json',
      JSON.stringify({ tool_name: 'Agent' }),
    ];
    for (const input of inputs) {
      const result = runHook(input);
      expect(result.status).toBe(0);
      expect(result.stdout).toBe('');
    }
  });
});
