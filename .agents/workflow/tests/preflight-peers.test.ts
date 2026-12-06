import { describe, it, expect } from './_jest.mjs';
import { PING_TIMEOUT_MS, PORT_TIMEOUT_MS, peerLine, type PortProbe, type ProbeResult, type TimedRunner } from '../preflight-peers.ts';

const ok = (stdout = ''): ProbeResult => ({ status: 0, stdout, stderr: '' });
const fail = (stderr = ''): ProbeResult => ({ status: 1, stdout: '', stderr });
const missing: ProbeResult = { status: null, stdout: '', stderr: 'spawnSync tailscale ENOENT', missing: true };
const timedOut: ProbeResult = { status: null, stdout: '', stderr: '', timedOut: true };

const peer = { name: 'desktop', address: 'desktop.example.test' };

function fakes(opts: { ping: ProbeResult; port?: boolean }) {
  const calls: { argv: string[]; timeoutMs: number }[] = [];
  const ports: number[] = [];
  const run: TimedRunner = (argv, timeoutMs) => {
    calls.push({ argv: [...argv], timeoutMs });
    if (argv[0] === 'tailscale') return opts.ping;
    throw new Error(`unexpected command: ${argv.join(' ')}`);
  };
  const portOpen: PortProbe = async (_host, port, timeoutMs) => {
    if (opts.port === undefined) throw new Error('port probe was not expected');
    ports.push(port);
    expect(timeoutMs).toBe(PORT_TIMEOUT_MS);
    return opts.port;
  };
  return { run, portOpen, calls, ports };
}

const WAIT = 'heavy jobs wait for it or run one at a time here';

describe('peerLine', () => {
  it('is never FAIL in any case', async () => {
    const cases = [
      fakes({ ping: ok(), port: true }),
      fakes({ ping: fail() }),
      fakes({ ping: ok(), port: false }),
      fakes({ ping: timedOut }),
      fakes({ ping: missing, port: false }),
    ];
    for (const f of cases) expect(['OK', 'WARN']).toContain((await peerLine(f.run, f.portOpen, peer)).level);
  });

  it('is OK, named after the peer, when the ping works and port 22 is open', async () => {
    const f = fakes({ ping: ok('pong'), port: true });
    const line = await peerLine(f.run, f.portOpen, peer);
    expect(line.level).toBe('OK');
    expect(line.name).toBe('desktop');
    expect(line.detail).toContain('desktop.example.test');
    expect(f.calls.map((c) => c.argv)).toEqual([['tailscale', 'ping', '-c', '1', '--timeout', '2s', 'desktop.example.test']]);
    expect(f.ports).toEqual([22]);
  });

  it('reads the peer off or asleep when the tailscale ping fails, and does not try the port', async () => {
    const f = fakes({ ping: fail('no reply') });
    const line = await peerLine(f.run, f.portOpen, peer);
    expect(line.level).toBe('WARN');
    expect(line.detail).toContain('off or asleep');
    expect(line.detail).toContain('desktop.example.test');
    expect(line.detail).toContain(WAIT);
    expect(f.ports).toEqual([]);
  });

  it('reads the peer off or asleep when the ping works and port 22 is closed', async () => {
    const f = fakes({ ping: ok('pong'), port: false });
    const line = await peerLine(f.run, f.portOpen, peer);
    expect(line.level).toBe('WARN');
    expect(line.detail).toContain('off or asleep');
    expect(line.detail).toContain('port 22 closed');
    expect(line.detail).toContain(WAIT);
    expect(f.ports).toEqual([22]);
  });

  it('treats a ping timeout as not reachable, never a failure', async () => {
    const f = fakes({ ping: timedOut });
    const line = await peerLine(f.run, f.portOpen, peer);
    expect(line.level).toBe('WARN');
    expect(line.detail).toContain('off or asleep');
  });

  it('goes straight to port 22 when tailscale is not installed', async () => {
    const open = fakes({ ping: missing, port: true });
    expect((await peerLine(open.run, open.portOpen, peer)).level).toBe('OK');
    expect(open.ports).toEqual([22]);
    const closed = fakes({ ping: missing, port: false });
    const line = await peerLine(closed.run, closed.portOpen, peer);
    expect(line.level).toBe('WARN');
    expect(line.detail).toContain(WAIT);
  });

  it('bounds every probe so an off peer keeps the preflight fast', async () => {
    const f = fakes({ ping: ok(), port: false });
    await peerLine(f.run, f.portOpen, peer);
    const total = f.calls.reduce((sum, c) => sum + c.timeoutMs, 0) + PORT_TIMEOUT_MS;
    expect(f.calls.every((c) => c.timeoutMs === PING_TIMEOUT_MS)).toBe(true);
    expect(total).toBeLessThanOrEqual(4000);
  });
});
