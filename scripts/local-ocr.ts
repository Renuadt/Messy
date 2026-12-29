import { execFile } from 'node:child_process';
import { mkdtemp, unlink, rmdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import type { Plugin } from 'vite';

const run = promisify(execFile);
const script = fileURLToPath(new URL('./windows-ocr.ps1', import.meta.url));

export function localOcr(): Plugin {
  let busy = false;
  function attach(server: {
    middlewares: { use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void };
  }) {
    server.middlewares.use((req, res, next) => {
      if (req.url?.split('?')[0] !== '/__local-ocr' || req.method !== 'POST') return next();
      const loopback = req.socket.remoteAddress === '127.0.0.1' || req.socket.remoteAddress === '::1';
      const origin = req.headers.origin;
      const host = req.headers.host ?? '';
      if (
        !loopback ||
        !/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(host) ||
        origin !== 'http://' + host ||
        req.headers['content-type'] !== 'image/jpeg'
      ) {
        res.writeHead(403).end('Photo OCR is available through the local admin only.');
        return;
      }
      if (busy) {
        res.writeHead(429).end('Wait for the current photo to finish.');
        return;
      }
      busy = true;
      void processPhoto(req)
        .then(
          (text) => res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end(text),
          () =>
            res
              .writeHead(422)
              .end('Windows OCR could not read this photo. Use a clear JPEG or import reviewed OCR text.'),
        )
        .finally(() => {
          busy = false;
        });
    });
  }
  return { name: 'messy-local-ocr', configureServer: attach, configurePreviewServer: attach };
}

async function processPhoto(req: IncomingMessage) {
  if (process.platform !== 'win32') throw new Error('Windows OCR unavailable');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const part of req) {
    const chunk = Buffer.from(part);
    size += chunk.length;
    if (size > 3_000_000) throw new Error('Photo exceeds OCR size limit');
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) throw new Error('Photo must be JPEG');
  const folder = await mkdtemp(join(tmpdir(), 'messy-ocr-'));
  const path = join(folder, 'menu.jpg');
  try {
    await writeFile(path, bytes, { flag: 'wx' });
    const { stdout } = await run(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'RemoteSigned', '-File', script, path],
      {
        timeout: 45_000,
        windowsHide: true,
        encoding: 'utf8',
        maxBuffer: 200_000,
      },
    );
    return stdout;
  } finally {
    await unlink(path).catch(() => {});
    await rmdir(folder).catch(() => {});
  }
}
