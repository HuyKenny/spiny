// Gate before every deploy: known URLs answer as on WordPress, SEO basics, links, images, sitemaps, live data.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from './serve.mjs';
const err = [], E = (t, m) => err.push([t, m]), rd = (f) => readFileSync(f, 'utf8'), H = 'https://spiny.sk';
const all = readdirSync('dist', { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => `${d.parentPath}/${d.name}`);
const html = all.filter((f) => f.endsWith('.html') && !f.startsWith('dist/embed/'));
if (all.length > 19000) E('limit', `${all.length} files (Cloudflare Pages allows 20 000)`);
const known = JSON.parse(rd('seed/live-urls.json')), draw = /^\/[a-z0-9-]+-vysledky\//;
for (const [p, [s, to]] of Object.entries(known)) {
	const r = resolve(p);
	if (draw.test(p)) { if (r.status !== 200 && !(r.status === 301 && existsSync('dist' + r.to + 'index.html'))) E('status', `${p} -> ${r.status}`); }
	else if (r.status !== s) E('status', `${p} ${s} -> ${r.status}`);
	else if (to && r.to !== to) E('target', `${p} ${to} -> ${r.to}`);
}
const smap = new Set(), ok = new Map(), titles = new Map();
for (const f of all.filter((f) => /sitemap[^/]*\.xml$/.test(f))) for (const m of rd(f).matchAll(/<loc>([^<]+)</g)) smap.add(new URL(m[1]).pathname);
for (const f of html) {
	const h = rd(f), p = '/' + f.slice(5).replace(/index\.html$/, ''), is404 = f === 'dist/404.html', text = h.replace(/<script[\s\S]*?<\/script>/g, '');
	const t = /<title>([^<]+)<\/title>/.exec(h)?.[1], index = !/name="robots" content="[^"]*noindex/.test(h), can = /rel="canonical" href="([^"]+)"/.exec(h)?.[1];
	if (/rel="stylesheet"/.test(h) || !/<style>@font-face/.test(h)) E('css not inlined', p);
	if (/<script[^>]+src="https?:\/\/(?!spiny\.sk)/.test(h)) E('third-party script before the page is drawn', p);
	if (!t) E('title', p); if ((h.match(/<h1\b/g) || []).length !== 1) E('h1', p);
	if (index) { if (can !== H + p) E('canonical', p); if (!smap.has(p)) E('not in sitemap', p); if (titles.has(t)) E('duplicate title', `${p} = ${titles.get(t)}`); titles.set(t, p); if (!/name="description" content="[^"]{40,}"/.test(h)) E('description', p); }
	else if (smap.has(p)) E('noindex in sitemap', p);
	for (const m of h.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)) try { const j = JSON.parse(m[1]); if (j['@type'] === 'FAQPage' && j.mainEntity.some((q) => /počet žrebovaní/.test(q.name))) E('archive table in FAQ json-ld', p); } catch { E('json-ld', p); }
	if (/undefined|\[object Object\]|\bNaN\b|\{\{[a-z_]+/.test(text)) E('text', p);
	if (/%%[A-Z]+%%/.test(h)) E('SPINY_PREVADZKOVATEL missing', p);
	if (/token=(undefined|"|&)/.test(h)) E('SLOTSLAUNCH_TOKEN missing', p);
	if (is404) continue;
	for (const m of text.matchAll(/(?:href|src)="([^"]+)"|srcset="([^"]+)"/g)) for (let u of m[2] ? m[2].split(', ').map((x) => x.trim().split(' ')[0]) : [m[1]]) {
		if (u.startsWith(H)) u = u.slice(H.length) || '/'; if (!u.startsWith('/') || u.startsWith('//')) continue;
		u = decodeURI(u.split(/[?#]/)[0]); if (!ok.has(u)) ok.set(u, resolve(u).status);
		if (![200, 307].includes(ok.get(u))) E('link ' + ok.get(u), `${p} -> ${u}`);
	}
}
for (const p of smap) if (!p.endsWith('.xml') && resolve(p).status !== 200) E('sitemap', p);
for (const f of ['robots.txt', 'sitemap_index.xml', 'feed/index.xml', '404.html', '_headers', '_routes.json', 'favicon.ico', 'f95b2dfe2dc69a52dbc7b8b7cf54be32.txt', 'embed/loto/index.html', 'wp-content/uploads/loterie-data/loto.csv']) if (!existsSync('dist/' + f)) E('missing', f);
if (!(rd('dist/index.html').match(/class="sp-tiket[ "]/g) || []).length) E('live data', 'no offer on the homepage');
if ((rd('dist/vysledky-loterii/index.html').match(/sp-lothub__hra/g) || []).length < 7) E('live data', 'fewer than 7 lotteries on the hub');
const by = {}; for (const [t, m] of err) (by[t] ||= []).push(m);
console.log(`check-dist: ${html.length} pages, ${all.length} files, ${smap.size} sitemap URLs, ${Object.keys(known).length} known URLs, ${err.length} errors`);
for (const [t, l] of Object.entries(by)) console.log(` ${t} (${l.length}): ${l.slice(0, 8).join(' | ')}`);
if (err.length) process.exit(1);
