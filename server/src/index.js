import { config } from 'dotenv';
import { mkdirSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { createApp } from './app.js';
import { createStore } from './store.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
config({ path: join(root, '.env'), quiet: true });

const dataDir = process.env.DATA_DIR || join(root, 'server/data');
mkdirSync(dataDir, { recursive: true });
const store = createStore(join(dataDir, 'routes.db'));
setInterval(store.prune, 3600000).unref();

const port = Number(process.env.PORT) || 3001;
const host = process.env.HOST || '127.0.0.1'; // set HOST=0.0.0.0 only on a server, with ADMIN_PASSWORD
if (host !== '127.0.0.1' && !process.env.ADMIN_PASSWORD) {
  console.error('Set ADMIN_PASSWORD before opening this to the network.');
  process.exit(1);
}
createApp({ env: process.env, store }).listen(port, host, () => {
  console.log(`Delivery router on http://localhost:${port}${process.env.SHOPIFY_ACCESS_TOKEN ? '' : ' (demo orders)'}`);
});
