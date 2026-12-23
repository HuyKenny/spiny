// Runs before `astro build`: main.css from src/styles, asset versions, public/_redirects.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const R = new URL('../', import.meta.url), rd = (f) => readFileSync(new URL(f, R), 'utf8'), wr = (f, s) => writeFileSync(new URL(f, R), s);
const T = 'public/wp-content/themes/spiny-child/assets/';
const css = [rd('src/styles/fonts.css').replaceAll('../fonts/', 'fonts/'), ...['wp', 'base', 'komponenty', 'povodne'].map((f) => rd(`src/styles/${f}.css`))].join('\n')
	.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,>])\s*/g, '$1').replaceAll(';}', '}').trim();
wr(T + 'main.css', css);
const js = rd('src/client/main.js');
wr(T + 'main.js', js);
const h = (b) => createHash('sha1').update(b).digest('hex').slice(0, 10);
wr('src/data/versions.json', JSON.stringify({ css: h(css), js: h(js), icon: h(rd(T + 'ikony/favicon.svg')) }) + '\n');
// Affiliate links first. Cloudflare Pages follows the first match, before static files.
const aff = JSON.parse(rd('src/data/affiliate.json')), red = JSON.parse(rd('src/data/redirects.json'));
const both = (from, to, s) => (/\.\w+$/.test(from) ? [`${from} ${to} ${s}`] : [`${from} ${to} ${s}`, `${from}/ ${to} ${s}`]);
wr('public/_redirects', [
	...Object.entries(aff).flatMap(([k, u]) => { if (!/^https:\/\/\S+$/.test(u)) throw new Error('Bad affiliate URL for ' + k); return both('/' + k, u, 307); }),
	...Object.entries(red).flatMap(([k, u]) => both(k, u, 301)),
	'/category/free-spiny-dnes/* /free-spiny-dnes/ 301', '/bonus/* /bonusy/ 301', '/feed /feed/ 301', '/feed/ /feed/index.xml 200',
].join('\n') + '\n');
// Open data for /vysledky-loterii/data/: one CSV per game from data/historia/<game>-<year>.json.
const CSV = 'public/wp-content/uploads/loterie-data/', games = {};
mkdirSync(new URL(CSV, R), { recursive: true });
for (const f of readdirSync(new URL('data/historia/', R))) Object.assign(games[f.slice(0, -10)] ??= {}, JSON.parse(rd('data/historia/' + f)));
const cell = (v) => { v = String(v ?? ''); return /[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v; };
for (const [g, d] of Object.entries(games)) wr(`${CSV}${g}.csv`, 'datum,tah,cisla,doplnkove,joker,jackpot,najvyssia_vyhra\n' + Object.keys(d).sort().reverse().flatMap((day) => d[day].tahy.map((t) =>
	[day, t.nazov, t.cisla.join(' '), t.doplnkove.join(' '), d[day].joker, d[day].jackpot, g === 'keno-10' ? '' : d[day].top].map(cell).join(',') + '\n')).join(''));
