/* Статический сервер на Bun.serve: раздача репозитория и SSE-перезагрузка в dev-режиме. */
import { extname, resolve, sep } from 'node:path';

const root = resolve(import.meta.dir, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

const RELOAD_CLIENT = '<script>(()=>{const es=new EventSource("/__reload");es.onmessage=()=>location.reload();})();</script>';

export function createServer({ dev = false, port = 8137, hostname = '127.0.0.1' } = {}) {
  const clients = new Set();

  const server = Bun.serve({
    hostname,
    port,
    development: dev,
    /* SSE-соединение не должно обрываться по таймауту простоя */
    idleTimeout: 0,
    async fetch(req) {
      const url = new URL(req.url);

      if (url.pathname === '/__reload') {
        let ctrl;
        const stream = new ReadableStream({
          start(c) {
            ctrl = c;
            clients.add(c);
            c.enqueue('retry: 1000\n\n');
          },
          cancel() {
            clients.delete(ctrl);
          }
        });
        return new Response(stream, {
          headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive'
          }
        });
      }

      const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
      const filePath = resolve(root, '.' + pathname);

      /* не отдавать файлы за пределами каталога проекта */
      if (filePath !== root && !filePath.startsWith(root + sep)) {
        return new Response('Forbidden', { status: 403 });
      }

      const file = Bun.file(filePath);
      if (!(await file.exists())) return new Response('Not found', { status: 404 });

      const ext = extname(filePath).toLowerCase();
      if (ext === '.html') {
        let text = await file.text();
        if (dev) text = text.replace('</body>', RELOAD_CLIENT + '\n</body>');
        return new Response(text, {
          headers: { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' }
        });
      }

      return new Response(file, {
        headers: {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        }
      });
    }
  });

  /* держим SSE-соединения живыми */
  setInterval(() => {
    for (const c of clients) c.enqueue(': ping\n\n');
  }, 25000);

  function reload() {
    for (const c of clients) c.enqueue('data: reload\n\n');
  }

  return {
    server,
    reload,
    url: `http://${hostname}:${server.port}/index.html`
  };
}
