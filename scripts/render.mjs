// Optional headless render: npm i -D puppeteer && npm run render
// Serves the repo, opens index.html at 1080x1920, saves out/town-still.png
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const url = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  const file = path.join(root, url);
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, r));
const port = server.address().port;

let puppeteer;
try { puppeteer = (await import('puppeteer')).default; }
catch { console.error('Install puppeteer first: npm i -D puppeteer'); server.close(); process.exit(1); }

const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920 });
await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle0', timeout: 120000 });
await page.waitForFunction(() => window.__done === true, { timeout: 120000 });
fs.mkdirSync(path.join(root, 'out'), { recursive: true });
await page.screenshot({ path: path.join(root, 'out', 'town-still.png') });
console.log('Saved out/town-still.png');
await browser.close();
server.close();
