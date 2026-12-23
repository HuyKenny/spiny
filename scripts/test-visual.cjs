// Pixel comparison: WordPress snapshot vs dist/, both opened as https://spiny.sk with the same local images.
// node scripts/test-visual.cjs OUTDIR SHARD/SHARDS [path ...]
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const puppeteer = require('/home/kenny/ai/node_modules/puppeteer-core'), sharp = require('sharp');
const [out, shard, ...only] = process.argv.slice(2), [k, n] = shard.split('/').map(Number), SNAP = '/home/kenny/ai/backups/spiny-wp-2026-12-23/html/';
const slug = (d) => fs.readdirSync('src/data/' + d).map((f) => JSON.parse(fs.readFileSync(`src/data/${d}/${f}`)).path);
const pages = slug('pages').sort(), posts = slug('posts').sort(), games = ['loto', 'eurojackpot', 'keno-10'];
const all = only.length ? only : ['/', '/free-spiny-dnes/', '/blog/', '/vysledky-loterii/', '/vysledky-loterii/widget/', '/vysledky-loterii/data/', '/kontakt/', '/o-nas/', '/automaty-zdarma/', ...games.map((g) => `/${g}/`), ...games.map((g) => `/${g}-vysledky-vcera/`), ...slug('casino'), ...slug('hry').slice(0, 3), ...pages.filter((_, i) => i % 6 === 0), ...posts.filter((_, i) => i % 9 === 0)];
const todo = [...new Set(all)].filter((_, i) => i % n === k), W = (process.env.W || '390,1440').split(',').map(Number);
const MIME = { '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const live = {}; // files not in dist/, still served by WordPress
const dec = (x) => { const k = parseInt(x.slice(0, 2), 16); let o = ''; for (let i = 2; i < x.length; i += 2) o += String.fromCharCode(parseInt(x.slice(i, i + 2), 16) ^ k); return o; };
const calm = (h) => h.replace(/<(a|span) [^>]*__cf_email__"[^>]*data-cfemail="([0-9a-f]+)"[^>]*>.*?<\/\1>/gs, (_, t, x) => dec(x)).replace(/<script[^>]*email-decode[^>]*><\/script>/g, '').replace('</head>', '<style>*,*::before,*::after{animation:none!important;transition:none!important}</style></head>');
(async () => {
	fs.mkdirSync(out, { recursive: true });
	const start = () => puppeteer.launch({ protocolTimeout: 60000, executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--hide-scrollbars', '--disable-dev-shm-usage'] }); let b = await start();
	const open = async (html, p, wp) => {
		const t = await b.newPage(); await t.setRequestInterception(true);
		await t.evaluateOnNewDocument(() => localStorage.setItem('sp_cookie', 'nie'));
		t.on('request', (q) => {
			const u = new URL(q.url()), f = 'dist' + decodeURIComponent(u.pathname);
			if (q.isNavigationRequest()) return q.respond({ status: 200, contentType: 'text/html; charset=utf-8', body: calm(html).replace(/loading="lazy"/g, 'loading="eager"').replace(/sizes="auto, /g, 'sizes="').replace(/decoding="async"/g, 'decoding="sync"') });
			if (wp && u.pathname.endsWith('/main.css')) return q.respond({ status: 200, contentType: 'text/css', body: fs.readFileSync(SNAP + '../main.css') });
			if (u.hostname === 'spiny.sk' && fs.existsSync(f) && fs.statSync(f).isFile()) return q.respond({ status: 200, contentType: MIME[path.extname(f)] || 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) });
			if (u.hostname !== 'spiny.sk' || /wp-json|admin-ajax|cdn-cgi/.test(u.pathname)) return q.abort();
			const get = live[u.pathname] ??= fetch(u.href).then(async (r) => ({ status: r.status, contentType: r.headers.get('content-type') || 'text/plain', body: Buffer.from(await r.arrayBuffer()) })); get.then((r) => q.respond(r)).catch(() => q.abort());
		});
		await t.setViewport({ width: W[0], height: 900 }); await t.goto('https://spiny.sk' + p, { waitUntil: 'networkidle0', timeout: 60000 }); await t.evaluate(() => document.fonts.ready); return t;
	};
	const shot = async (t, w) => { await t.bringToFront(); await t.setViewport({ width: w, height: 900 }); await t.evaluate(async () => { await Promise.all([...document.images].map((i) => i.complete || new Promise((r) => { i.onload = i.onerror = r; }))); await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); window.scrollTo(0, 0); }); await new Promise((r) => setTimeout(r, 350)); return Buffer.from(await t.screenshot({ fullPage: true, type: 'jpeg', quality: 92 })); };
	const raw = async (p) => sharp(p, { limitInputPixels: false }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
	for (const p of todo) for (let tries = 0; tries < 3; tries++) {
		try {
			if (!b.connected) b = await start();
			const [a, c] = await Promise.all([open(zlib.gunzipSync(fs.readFileSync(SNAP + p.replaceAll('/', '%2F') + '.html.gz')).toString(), p, true), open(fs.readFileSync(`dist${p}index.html`, 'utf8'), p)]);
			for (const w of W) {
				const A = await shot(a, w), C = await shot(c, w); if (A.equals(C)) { console.log(`OK   ${w} ${p}`); continue; }
				const x = await raw(A), y = await raw(C); let d = 0, first = -1;
				const m = Math.min(x.data.length, y.data.length), row = x.info.width * 3;
				for (let i = 0; i < m; i += 3) if (Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2]) > 60) { d++; if (first < 0) first = Math.floor(i / row); }
				const same = x.info.height === y.info.height && !d;
				console.log(`${same ? 'OK  ' : 'DIFF'} ${w} ${p} ${same ? '' : `height ${x.info.height}/${y.info.height} px ${d} first row ${first}`}`);
				if (!same) { const f = `${out}/${p.replaceAll('/', '_')}${w}`; fs.writeFileSync(f + '-wp.jpg', A); fs.writeFileSync(f + '-astro.jpg', C); }
			}
			await a.close(); await c.close(); break;
		} catch (e) { if (tries === 2) console.log('FAIL', p, e.message); await b.close().catch(() => 0); }
	}
	await b.close(); console.log('END');
})();
