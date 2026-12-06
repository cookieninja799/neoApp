// The peer lines of `./wf preflight` (preflight.mjs): one per `PREFLIGHT.peers` entry, another machine heavy jobs
// can go to. Tells a session whether the peer is up. An off peer is normal (machines are not on 24/7), so this
// line is never FAIL: WARN when it cannot be reached. Probes, in order, each with its own timeout:
// `tailscale ping` to the peer's address (only when tailscale is installed), then a TCP connect to port 22.
// The probes are injected so the tests never shell out or open sockets. Read-only: nothing here starts or changes
// anything. Written in erasable TypeScript only, so node runs it without a build step.

export type ProbeResult = {
  status: number | null;
  stdout: string;
  stderr: string;
  /** The binary isn't installed (spawn ENOENT). */
  missing?: boolean;
  /** Killed at its timeout. */
  timedOut?: boolean;
};

export type TimedRunner = (argv: readonly string[], timeoutMs: number) => ProbeResult;

/** True when a TCP connect to host:port succeeds within timeoutMs. */
export type PortProbe = (host: string, port: number, timeoutMs: number) => Promise<boolean>;

export type Peer = { name: string; address: string };

export type PeerLine = { level: 'OK' | 'WARN'; name: string; detail: string };

// Budget: 2.5 s + 1 s, so the line takes at most about 3.5 s with the peer off.
export const PING_TIMEOUT_MS = 2500;
export const PORT_TIMEOUT_MS = 1000;

const WAIT = 'heavy jobs wait for it or run one at a time here';

/** One peer's line. */
export async function peerLine(run: TimedRunner, portOpen: PortProbe, peer: Peer): Promise<PeerLine> {
  const { name, address } = peer;
  const warn = (detail: string): PeerLine => ({ level: 'WARN', name, detail });

  const ping = run(['tailscale', 'ping', '-c', '1', '--timeout', '2s', address], PING_TIMEOUT_MS);
  if (!ping.missing && (ping.timedOut || ping.status !== 0)) {
    return warn(`off or asleep (tailscale ping to ${address} fails): ${WAIT}`);
  }

  if (!(await portOpen(address, 22, PORT_TIMEOUT_MS))) {
    return warn(`off or asleep (${ping.missing ? 'port 22 closed' : 'ping works, port 22 closed'}): ${WAIT}`);
  }
  return { level: 'OK', name, detail: `reachable (${address}): heavy jobs can go to ${name}` };
}
