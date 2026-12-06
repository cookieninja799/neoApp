// Is something listening on localhost:<port>? Used by preflight (a WARN line).
import net from 'node:net';

export function portInUse(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: 'localhost', port });
    const done = (inUse) => { socket.destroy(); resolve(inUse); };
    socket.setTimeout(800, () => done(false));
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
  });
}
