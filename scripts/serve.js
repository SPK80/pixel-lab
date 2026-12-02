/* Раздача собранного приложения: bun scripts/serve.js (нужен bun run build). */
import { createServer } from './static-server.js';

const port = Number(process.env.PORT) || 8137;
const hostname = process.env.HOST || '127.0.0.1';

const { url } = createServer({ dev: false, port, hostname });
console.log(`PIXEL LAB: ${url}`);
