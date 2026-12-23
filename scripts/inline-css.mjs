// Runs at the end of `astro build`: replaces the main.css link by an inline <style> with only the rules a page can use.
// A rule stays when every class/id/tag in its selector is in the page HTML or anywhere in main.js (menu, ticket check, bars
// are switched on by script), so states added later are always covered. Pseudo-classes and :not()/:has() arguments never drop a rule.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import postcss from 'postcss';

const T = '/wp-content/themes/spiny-child/assets/', LINK = /<link rel="stylesheet" href="[^"]*\/main\.css\?ver=[^"]*">/;
const words = (s) => new Set(s.match(/[A-Za-z_][\w-]*/g));
const tokens = (sel) => {
	let s = sel.replace(/\\./g, '_').replace(/\[[^\]]*\]/g, ''), p;
	do { p = s; s = s.replace(/::?[a-z-]+(\([^()]*\))?/gi, ' '); } while (s !== p);
	return s.match(/[A-Za-z_][\w-]*/g) || [];
};

// Long hero lead: two lines + "Viac" on phones. Done here, not in main.js, so the page does not jump after it is drawn.
const lead = (h) => h.replace(/<(p|div) class="sp-hero__lead">([\s\S]*?)<\/\1>/g, (m, t, x) => (x.replace(/<[^>]+>/g, '').replace(/&#?\w+;/g, '_').length < 170 ? m
	: `<${t} class="sp-hero__lead is-kratky">${x}</${t}><button type="button" class="sp-lead-viac">Viac</button>`));

export function inlineCss(dist = 'dist') {
	const root = postcss.parse(readFileSync(dist + T + 'main.css', 'utf8').replaceAll('url(fonts/', `url(${T}fonts/`));
	const js = words(readFileSync(dist + T + 'main.js', 'utf8')), need = new Map();
	root.walkRules((r) => { if (!/keyframes$/.test(r.parent.name || '')) need.set(r.toString(), r.selectors.map((s) => [s, tokens(s)])); });
	let pages = 0, bytes = 0;
	for (const d of readdirSync(dist, { recursive: true, withFileTypes: true })) {
		if (!d.isFile() || !d.name.endsWith('.html')) continue;
		const f = `${d.parentPath}/${d.name}`, h = lead(readFileSync(f, 'utf8'));
		if (!LINK.test(h)) continue;
		const w = words(h), has = (t) => w.has(t) || js.has(t);
		const pick = (node) => {
			if (node.type === 'rule') { const l = need.get(node.toString()); if (!l) return node.toString(); const k = l.filter(([, t]) => t.every(has)).map(([s]) => s); return k.length ? `${k.join(',')}{${node.nodes.map(String).join(';')}}` : ''; }
			if (node.type === 'atrule' && node.nodes && !/keyframes$|^font-face$/.test(node.name)) { const c = node.nodes.map(pick).join(''); return c && `@${node.name} ${node.params}{${c}}`; }
			return node.toString() + (node.type === 'atrule' && !node.nodes ? ';' : '');
		};
		const css = root.nodes.map(pick).join('');
		if (css.includes('</')) throw new Error('inline-css: "</" in CSS');
		writeFileSync(f, h.replace(LINK, () => `<style>${css}</style>`)); pages++; bytes += css.length;
	}
	if (!pages) throw new Error('inline-css: no page links main.css');
	return `inline-css: ${pages} pages, ${Math.round(bytes / pages / 1024)} kB on average (whole file ${Math.round(root.toString().length / 1024)} kB)`;
}
