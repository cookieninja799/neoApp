import { describe, it, expect } from './_jest.mjs';
import { depsLine, type Lockfile } from '../preflight-deps.ts';

/** A lockfile's `packages` map from [key, entry] pairs, with the root entry npm writes at "". */
const lockfile = (entries: [string, { version: string; optional?: boolean }][]): Lockfile => ({
  packages: { '': { version: '1.0.0' }, ...Object.fromEntries(entries) },
});

/** npm's hidden lockfile has no root entry. */
const installed = (entries: [string, { version: string; optional?: boolean }][]): Lockfile => ({
  packages: Object.fromEntries(entries),
});

describe('the deps line', () => {
  it('is OK and counts the packages when node_modules matches the lockfile', () => {
    const lock = lockfile([
      ['node_modules/alpha', { version: '54.0.3' }],
      ['node_modules/alpha-extra', { version: '14.0.7' }],
      ['node_modules/alpha/node_modules/semver', { version: '7.6.3' }],
    ]);
    const hidden = installed([
      ['node_modules/alpha', { version: '54.0.3' }],
      ['node_modules/alpha-extra', { version: '14.0.7' }],
      ['node_modules/alpha/node_modules/semver', { version: '7.6.3' }],
    ]);
    expect(depsLine(lock, hidden)).toEqual({ level: 'OK', detail: 'node_modules matches package-lock.json (3 packages)' });
  });

  it('warns and names the fix when a lockfile package is not installed', () => {
    const lock = lockfile([
      ['node_modules/alpha', { version: '54.0.3' }],
      ['node_modules/alpha-extra', { version: '14.0.7' }],
    ]);
    const hidden = installed([['node_modules/alpha', { version: '54.0.3' }]]);
    expect(depsLine(lock, hidden)).toEqual({
      level: 'WARN',
      detail: 'node_modules is behind package-lock.json: 1 missing (alpha-extra): run npm install',
    });
  });

  it('warns with both versions when an installed package is at another version than the lockfile', () => {
    const lock = lockfile([
      ['node_modules/alpha', { version: '54.0.3' }],
      ['node_modules/react', { version: '19.1.0' }],
    ]);
    const hidden = installed([
      ['node_modules/alpha', { version: '54.0.1' }],
      ['node_modules/react', { version: '19.1.0' }],
    ]);
    expect(depsLine(lock, hidden)).toEqual({
      level: 'WARN',
      detail: 'node_modules is behind package-lock.json: 1 at another version (alpha 54.0.1, lockfile 54.0.3): run npm install',
    });
  });

  it('stays OK when an optional platform package (another OS or CPU) is not installed, and does not count it', () => {
    const lock = lockfile([
      ['node_modules/alpha', { version: '54.0.3' }],
      ['node_modules/lightningcss', { version: '1.30.1' }],
      ['node_modules/lightningcss-darwin-arm64', { version: '1.30.1', optional: true }],
      ['node_modules/lightningcss-linux-x64-gnu', { version: '1.30.1', optional: true }],
    ]);
    const hidden = installed([
      ['node_modules/alpha', { version: '54.0.3' }],
      ['node_modules/lightningcss', { version: '1.30.1' }],
      ['node_modules/lightningcss-linux-x64-gnu', { version: '1.30.1', optional: true }],
    ]);
    expect(depsLine(lock, hidden)).toEqual({ level: 'OK', detail: 'node_modules matches package-lock.json (2 packages)' });
  });

  it('warns that there is no install when there is no hidden lockfile (a fresh clone)', () => {
    const lock = lockfile([['node_modules/alpha', { version: '54.0.3' }]]);
    expect(depsLine(lock, undefined)).toEqual({ level: 'WARN', detail: 'no node_modules: run npm install' });
  });
});
