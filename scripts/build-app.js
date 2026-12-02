/* Сборка приложения: src/main.js → dist/app.js (IIFE, работает и по file://). */
import { rm } from 'node:fs/promises';
import { relative, resolve } from 'node:path';

const root = resolve(import.meta.dir, '..');
const dist = resolve(root, 'dist');

export async function buildApp({ minify = false } = {}) {
  await rm(dist, { recursive: true, force: true });

  const result = await Bun.build({
    entrypoints: [resolve(root, 'src/main.js')],
    outdir: dist,
    naming: 'app.[ext]',
    target: 'browser',
    format: 'iife',
    minify,
    sourcemap: 'linked'
  });

  for (const log of result.logs) console.log(log.level ?? 'info', log.message ?? log);

  if (!result.success) return false;

  for (const out of result.outputs) console.log('  dist/' + relative(dist, out.path).replaceAll('\\', '/'));
  return true;
}
