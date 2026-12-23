// Local server for tests: dist/ + _redirects (301/307/200, *) + draw-page function + 404.html.   node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.csv': 'text/csv; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
export const rules = readFileSync('dist/_redirects', 'utf8').split('\n').filter(Boolean).map((l) => { const [from, to, code] = l.split(' '); return { re: new RegExp('^' + from.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'), to, code: +code }; });
export function resolve(path) {
	const r = rules.find((r) => r.re.test(path));
	if (r && r.code !== 200) return { status: r.code, to: r.to };
	const p = r ? r.to : path; let f = normalize(join('dist', p));
	if (existsSync(f) && statSync(f).isDirectory()) { if (!p.endsWith('/') && existsSync(join(f, 'index.html'))) return { status: 308, to: p + '/' }; f = join(f, 'index.html'); }
	if (existsSync(f)) return { status: 200, file: f };
	const m = path.match(/^\/([a-z0-9-]+)-vysledky\//); // functions/[[path]].js
	return m ? { status: 301, to: `/${m[1]}-vysledky-archiv/` } : { status: 404, file: 'dist/404.html' };
}
if (process.argv[1].endsWith('serve.mjs')) { const port = +(process.argv[2] || 8765); createServer((q, s) => {
	const r = resolve(decodeURIComponent(new URL(q.url, 'http://x').pathname));
	if (r.to) { s.writeHead(r.status, { Location: r.to }); return s.end(); }
	s.writeHead(r.status, { 'Content-Type': MIME[extname(r.file)] || 'application/octet-stream' }); s.end(readFileSync(r.file));
}).listen(port, () => console.log('serving dist on ' + port)); }
