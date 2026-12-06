import { describe, it, expect } from './_jest.mjs';
import { gitIdentityLine, type GitConfigReader } from '../preflight-git-identity.ts';

const unset: GitConfigReader = () => '';
const blank: GitConfigReader = () => '  ';

const SET_COMMANDS =
  'git config --global user.name "Your Name"; git config --global user.email "you@example.com"';

const onlyName: GitConfigReader = (key) => (key === 'user.name' ? 'Test User' : '');
const onlyEmail: GitConfigReader = (key) => (key === 'user.email' ? 'user@example.com' : '   ');
const both: GitConfigReader = (key) => (key === 'user.name' ? 'Test User' : 'user@example.com');

describe('the git identity line', () => {
  it('FAILs on a local session when user.name and user.email are unset, and names both git config --global commands', () => {
    expect(gitIdentityLine(unset, 'local')).toEqual({
      level: 'FAIL',
      detail: `user.name and user.email are unset: ${SET_COMMANDS}`,
    });
    expect(gitIdentityLine(blank, 'local')).toEqual({
      level: 'FAIL',
      detail: `user.name and user.email are unset: ${SET_COMMANDS}`,
    });
  });

  it('FAILs naming only the missing key when the other is set, and still gives both commands', () => {
    expect(gitIdentityLine(onlyName, 'local')).toEqual({
      level: 'FAIL',
      detail: `user.email is unset: ${SET_COMMANDS}`,
    });
    expect(gitIdentityLine(onlyEmail, 'local')).toEqual({
      level: 'FAIL',
      detail: `user.name is unset: ${SET_COMMANDS}`,
    });
  });

  it('is OK with the name and no email when both are set', () => {
    const line = gitIdentityLine(both, 'local');
    expect(line).toEqual({ level: 'OK', detail: 'Test User' });
    expect(line.detail).not.toContain('user@example.com');
  });

  it('WARNs (does not FAIL, so preflight still exits 0) when a cloud session has no identity', () => {
    expect(gitIdentityLine(unset, 'cloud')).toEqual({
      level: 'WARN',
      detail: 'user.name and user.email are unset: pass the author on each commit with -c user.name and -c user.email',
    });
    expect(gitIdentityLine(onlyEmail, 'cloud').level).toBe('WARN');
    expect(gitIdentityLine(both, 'cloud')).toEqual({ level: 'OK', detail: 'Test User' });
  });
});
