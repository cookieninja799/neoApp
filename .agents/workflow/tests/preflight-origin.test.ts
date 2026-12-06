import { describe, expect, it } from './_jest.mjs';
import { fetchRemoteResult } from '../fetch-remote-result.mjs';
import { fetchOriginDetail } from '../preflight-origin.ts';

type RemoteFetch = {
  ok: boolean;
  timedOut?: boolean;
  stderr?: string;
  via: string;
  ms?: number;
};

const VIA = 'Windows Credential Manager';
const START = 5_000_000;

// The clause the fetch line gains on the borrowed-helper path, as the module words it.
const NOTE = fetchOriginDetail('x', VIA).slice('x; '.length);

/** The text preflight prints: the fetch result, plus the WSL note when `via` is the borrowed helper. */
function printedFetchLine(result: { detail: string; via: string }): string {
  return fetchOriginDetail(result.detail, result.via);
}

function resultFor(fetched: RemoteFetch, ctx: { timeoutMs?: number; fetchHeadMtime?: number; fetchStart?: number } = {}) {
  return fetchRemoteResult(fetched, {
    timeoutMs: ctx.timeoutMs ?? 20000,
    fetchHeadMtime: ctx.fetchHeadMtime ?? START,
    fetchStart: ctx.fetchStart ?? START,
  });
}

describe('the fetch line', () => {
  it('says only pull and push reach the remote when the fetch borrowed Windows Credential Manager', () => {
    expect(NOTE).toMatch(/\.\/wf pull/);
    expect(NOTE).toMatch(/\.\/wf push/);
    expect(fetchOriginDetail('1.2s via Windows Credential Manager', 'Windows Credential Manager')).toBe(
      `1.2s via Windows Credential Manager; ${NOTE}`,
    );
  });

  it('adds the same clause when that borrowed fetch failed', () => {
    expect(
      fetchOriginDetail(
        "could not read Username for 'https://example.com'; origin/* refs are stale",
        'Windows Credential Manager',
      ),
    ).toBe(`could not read Username for 'https://example.com'; origin/* refs are stale; ${NOTE}`);
  });

  it('leaves the line alone where git already has credentials', () => {
    expect(fetchOriginDetail('0.4s via git credentials', 'git credentials')).toBe('0.4s via git credentials');
  });
});

describe('fetchRemote and the printed fetch line', () => {
  it('returns via on success, and the printed line carries the note', () => {
    const result = resultFor({ ok: true, timedOut: false, stderr: '', via: VIA, ms: 1100 });
    expect(result).toEqual({ ok: true, via: VIA, detail: '1.1s via Windows Credential Manager' });
    expect(printedFetchLine(result)).toBe(`1.1s via Windows Credential Manager; ${NOTE}`);
  });

  it('returns via on a timeout, and the printed line still carries the note', () => {
    const result = resultFor({ ok: false, timedOut: true, stderr: '', via: VIA });
    expect(result.via).toBe(VIA);
    expect(result.detail).toBe('no answer after 20s (probably a hidden login prompt); origin/* refs are stale');
    expect(printedFetchLine(result)).toBe(`${result.detail}; ${NOTE}`);
  });

  it('returns via when git fetch exits with an error', () => {
    const result = resultFor(
      { ok: false, timedOut: false, stderr: "could not read Username for 'https://example.com'\n", via: VIA },
      { timeoutMs: 5000 },
    );
    expect(result.via).toBe(VIA);
    expect(result.detail).toBe("could not read Username for 'https://example.com'; origin/* refs are stale");
    expect(printedFetchLine(result)).toBe(`${result.detail}; ${NOTE}`);
  });

  it('returns via when FETCH_HEAD was not updated', () => {
    const result = resultFor(
      { ok: true, timedOut: false, stderr: '', via: VIA, ms: 400 },
      { fetchHeadMtime: START - 3000 },
    );
    expect(result).toEqual({
      ok: false,
      via: VIA,
      detail: 'git reported success but FETCH_HEAD was not updated; treat origin/* as stale',
    });
    expect(printedFetchLine(result)).toBe(`${result.detail}; ${NOTE}`);
  });

  it('prints no note when git already has credentials', () => {
    const result = resultFor({ ok: true, timedOut: false, stderr: '', via: 'git credentials', ms: 400 });
    expect(result.via).toBe('git credentials');
    expect(printedFetchLine(result)).toBe('0.4s via git credentials');
  });
});
