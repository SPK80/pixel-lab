/* Dev-режим: сборка, статический сервер и пересборка с перезагрузкой браузера. */
import { watch } from 'node:fs';
import { resolve } from 'node:path';
import { buildApp } from './build-app.js';
import { createServer } from './static-server.js';

const root = resolve(import.meta.dir, '..');
const port = Number(process.env.PORT) || 8137;
const hostname = process.env.HOST || '127.0.0.1';

const { reload, url } = createServer({ dev: true, port, hostname });

let building = false;
let pending = false;

async function rebuild(reason = 'изменения') {
  if (building) { pending = true; return; }
  building = true;
  try {
    console.log(`\nПересборка (${reason})…`);
    const ok = await buildApp();
    if (ok) reload();
    else console.error('Сборка не удалась — исправьте ошибки выше');
  } finally {
    building = false;
    if (pending) { pending = false; rebuild('изменения во время сборки'); }
  }
}

function debounce(fn) {
  let timer = 0;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(fn, 100);
  };
}

const rebuildSoon = debounce(() => rebuild());
const reloadSoon = debounce(() => reload());

watch(resolve(root, 'src'), { recursive: true }, rebuildSoon);
watch(resolve(root, 'css'), { recursive: true }, reloadSoon);
watch(resolve(root, 'index.html'), reloadSoon);

const started = performance.now();
const ok = await buildApp();
if (!ok) console.error('Первая сборка не удалась — исправьте ошибки выше');
else console.log(`Сборка за ${Math.round(performance.now() - started)} мс`);

console.log(`\nPIXEL LAB: ${url}`);
console.log('Ctrl+C — остановить. Изменения в src/ пересобираются автоматически.\n');
