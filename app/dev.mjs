import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { parseArgs } from 'node:util';
import { handle } from './dist/server/index.js';

const { values } = parseArgs({ options: {
  host: { type: 'string' },
  port: { type: 'string' },
  strictPort: { type: 'boolean' }
} });
const host = values.host || process.env.HOST || '127.0.0.1';
const port = Number(values.port || process.env.PORT) || 3000;
createServer(async (incoming, outgoing) => {
  try {
    const headers = new Headers();
    for (const [name, value] of Object.entries(incoming.headers)) {
      if (value !== undefined && !name.startsWith('oai-authenticated-')) headers.set(name, String(value));
    }
    const method = incoming.method || 'GET';
    const options = { method, headers };
    if (method !== 'GET' && method !== 'HEAD') {
      options.body = Readable.toWeb(incoming);
      options.duplex = 'half';
    }
    const response = await handle(new Request('http://' + (incoming.headers.host || host + ':' + port) + incoming.url, options), {}, fetch, { localPreview: true });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    outgoing.writeHead(500);
    outgoing.end();
  }
}).listen(port, host, () => console.log('http://' + host + ':' + port));
