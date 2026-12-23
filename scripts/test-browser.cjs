// Behaviour test in a real browser. node scripts/test-browser.cjs [base]   (default: starts scripts/serve.mjs on :8772)
const { spawn } = require('child_process'), puppeteer = require('/home/kenny/ai/node_modules/puppeteer-core');
const base = process.argv[2] || 'http://localhost:8772', srv = process.argv[2] ? null : spawn('node', ['scripts/serve.mjs', '8772'], { stdio: 'ignore' });
let bad = 0; const T = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : x); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
	await wait(srv ? 1200 : 0);
	const b = await puppeteer.launch({ protocolTimeout: 60000, executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] }), errs = [], H = 'https://spiny.sk';
	// pages use absolute https://spiny.sk URLs: serve them from the tested base
	const fresh = async (path, w = 390) => {
		const c = await b.createBrowserContext(), t = await c.newPage(); await t.setViewport({ width: w, height: 900 }); t.on('pageerror', (e) => errs.push(path + ' ' + e.message)); await t.setRequestInterception(true);
		t.on('request', async (q) => { const u = q.url(); if (/googletagmanager|google-analytics|slotslaunch/.test(u)) return q.abort(); if (!u.startsWith(H) || base === H) return q.continue(); try { const r = await fetch(base + u.slice(H.length), { redirect: 'manual' }); await q.respond({ status: r.status, headers: Object.fromEntries([...r.headers].filter(([k]) => !/encoding|length/.test(k))), body: Buffer.from(await r.arrayBuffer()) }); } catch { q.abort().catch(() => 0); } });
		await t.goto(H + path, { waitUntil: 'load', timeout: 40000 }); await wait(300); return t;
	};
	const seen = (t, s) => t.$eval(s, (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden'; }).catch(() => false), click = (t, s) => t.$eval(s, (e) => e.click());
	let t = await fresh('/'); T('cookie bar on first visit', await seen(t, '#sp-cookie')); T('consent default denied', await t.evaluate(() => dataLayer.some((a) => a[0] === 'consent' && a[1] === 'default' && a[2].analytics_storage === 'denied')));
	await click(t, '[data-cookie=ano]'); T('consent granted and stored', await t.evaluate(() => localStorage.sp_cookie === 'ano' && dataLayer.some((a) => a[1] === 'update' && a[2].analytics_storage === 'granted')) && !(await seen(t, '#sp-cookie')));
	await t.evaluate(() => window.scrollTo(0, 2500)); await wait(500); T('sticky bar', await seen(t, '#sp-lepiaca'));
	const all = await t.$$eval('.sp-tiket', (l) => l.length); T('offers on homepage', all >= 5, all);
	await click(t, '.sp-zetony button[data-f^="partner:"]'); const some = await t.$$eval('.sp-zetony + * .sp-tiket', (l) => l.filter((x) => !x.hidden).length); T('partner filter', some > 0 && some < all, some);
	await t.evaluate(() => window.scrollTo(0, 0)); await click(t, '.sp-burger'); await wait(400); T('mobile menu', await seen(t, '#sp-nav .sp-menu')); await click(t, '.sp-sub-tlac'); await wait(200); T('submenu', await seen(t, '.has-sub.is-open .sp-sub a'));
	T('affiliate click event', await t.evaluate(() => { const a = document.querySelector('a.sp-tiket__cta'); a.addEventListener('click', (e) => e.preventDefault()); a.click(); return dataLayer.some((x) => x[1] === 'affiliate_klik' && x[2].partner); }));
	t = await fresh('/'); await click(t, '[data-cookie=nie]'); T('deny stored', await t.evaluate(() => localStorage.sp_cookie === 'nie'));
	t = await fresh('/automaty-zdarma/hot-fruits/'); await click(t, '.sp-demo__hraj'); T('demo iframe', /slotslaunch\.com\/iframe\/\d+\?token=\w+/.test(await t.$eval('.sp-demo iframe', (f) => f.src).catch(() => '')));
	t = await fresh('/eurojackpot-overenie-tipu/'); T('ticket check', await t.evaluate(() => { const z = JSON.parse(document.querySelector('.sp-overenie').dataset.ziebr)[0].tahy[0], f = (s, l) => document.querySelectorAll(s + ' input').forEach((i, n) => { i.value = l[n]; }); f('.je-hlavne', z.cisla); f('.je-dod', z.dod); document.querySelector('.sp-overenie form').requestSubmit(); return document.querySelector('.sp-overenie__zoznam li')?.className === 'je-trafa'; }));
	t = await fresh('/loto/'); T('analytics starts after load', await t.evaluate(() => new Promise((ok) => setTimeout(() => ok(!!document.querySelector('script[src*="gtag/js"]') && dataLayer.length > 2), 1800))));
	T('subset fonts used', await t.evaluate(() => document.fonts.ready.then(() => performance.getEntriesByType('resource').filter((r) => /woff2/.test(r.name)).every((r) => /-sk/.test(r.name)))));
	{ // links Chrome may prerender: the site's own pages, never an affiliate redirect
		const c = await t.createCDPSession(), pre = new Set(), aff = Object.keys(require('../src/data/affiliate.json'));
		c.on('Preload.preloadingAttemptSourcesUpdated', (x) => x.preloadingAttemptSources.forEach((s) => s.key.action === 'Prerender' && pre.add(new URL(s.key.url).pathname.replace(/\/$/, '').slice(1))));
		await c.send('Preload.enable'); await new Promise((r) => setTimeout(r, 1200));
		T('prerender: own pages only', pre.has('free-spiny-dnes') && !aff.some((k) => pre.has(k)), [...pre].slice(0, 5).join());
	}
	t = await fresh('/free-spiny-dnes/'); T('hero lead opens', await t.evaluate(() => { const l = document.querySelector('.sp-hero__lead'), a = l.offsetHeight; document.querySelector('.sp-lead-viac').click(); return l.offsetHeight > a && !document.querySelector('.sp-lead-viac'); }));
	t = await fresh('/vsetko-alebo-nic/'); T('ticket check shows the win', await t.evaluate(() => { const b = document.querySelector('.sp-overenie'), c = JSON.parse(b.dataset.ziebr)[0].tahy[0].cisla, m = [...Array(22)].map((_, i) => i + 1).filter((n) => !c.includes(n)), v = [...c.slice(0, 3), ...m].slice(0, 11); b.querySelectorAll('input').forEach((i, n) => { i.value = v[n]; }); b.querySelector('form').requestSubmit(); return /zhoda 3 z 11 čísel\. 5\. trieda, výhra 3 €/.test(b.querySelector('.sp-overenie__zoznam li')?.textContent); }));
	t = await fresh('/free-spiny-dnes/', 1440); T('no horizontal overflow (desktop)', await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); t = await fresh('/keno-10/'); T('no horizontal overflow (mobile)', await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
	T('expired offers are hidden', await t.evaluate(() => [...document.querySelectorAll('[data-do]')].every((x) => x.dataset.do * 1000 >= Date.now())));
	const go = async (u) => { const r = await fetch(base + u, { redirect: 'manual' }); return [r.status, r.headers.get('location'), r]; }, aff = require('../src/data/affiliate.json'); let g = 0;
	for (const [k, u] of Object.entries(aff)) for (const s of ['', '/']) { const [st, to] = await go('/' + k + s); if (st !== 307 || to !== u) { g++; console.log('  ', k + s, st, to); } } T(`${Object.keys(aff).length} affiliate links`, !g);
	const path = (u) => u && new URL(u, H).pathname;
	for (const [a, c, d] of [['/keno-10-vysledky/01-10-2026/', 301, '/keno-10-vysledky-archiv/'], ['/bonusy/eurogold-30-eur-bez-vkladu/', 301, '/eurogold-free-spiny/'], ['/category/blog/', 301, '/blog/'], ['/keno-10-vysledky-vcera/', 301, '/keno-10/'], ['/bonusy/', 200], ['/feed/', 200], ['/neexistuje-xyz/', 404], ['/sitemap_index.xml', 200], ['/wp-content/uploads/loterie-data/loto.csv', 200], ['/f95b2dfe2dc69a52dbc7b8b7cf54be32.txt', 200]]) { const [st, to] = await go(a); T(`${a} ${c}`, st === c && (!d || path(to) === d), `${st} ${to}`); }
	if (!srv) { const [, , r] = await go('/embed/loto/'); T('embed headers', /noindex/.test(r.headers.get('x-robots-tag') || '') && /frame-ancestors \*/.test(r.headers.get('content-security-policy') || ''), [...r.headers].join()); }
	T('no JS errors', !errs.length, errs.join(' | ')); await b.close(); srv?.kill(); console.log(bad ? `${bad} FAILED` : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv?.kill(); process.exit(1); });
