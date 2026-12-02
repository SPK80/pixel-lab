/* CL-обёртка сборки: bun scripts/build.js [--minify] */
import { buildApp } from './build-app.js';

const started = performance.now();
const ok = await buildApp({ minify: process.argv.includes('--minify') });

if (!ok) process.exit(1);
console.log(`Сборка завершена за ${Math.round(performance.now() - started)} мс`);
