// Turns stored HTML into the final page body: shortcodes, live blocks, FAQ schema, related links.
import clusters from '../data/zhluky.json';
import { blog, bySlug, type Doc } from './data';
import { dm, dmy, esc, json, strip, url } from './wp';
import { partneri, partnerOfPage } from './partneri';
import { buduce, platne, suhrn } from './akcie';
import { mriezka, ostatneHtml, partneriHtml, rychlyStart, tyzdenHtml, zive } from './render';
import { HRY, archivHtml, hubHtml, loteriaHtml, overenieHtml, overenieHub, posledneVeta } from './loterie';
import { hryMriezka, podlaTagu } from './hry';

const S = clusters as { labels: Record<string, string>; clusters: string[][] };

export const blogKarty = (list: Doc[]) => (list.length ? '<div class="sp-clanky">' + list.map((p, i) =>
	`<a class="sp-clanok-karta" href="${url(p.path)}">${p.thumb ? p.thumb.card.replace('LOADING', i ? 'lazy' : 'eager').replace('PRIORITY', i ? 'auto' : 'high').replace('sizes="', i ? 'sizes="auto, ' : 'sizes="') : ''}<span class="sp-clanok-karta__datum">${dmy(Date.parse(p.date) / 1000)}</span><strong>${esc(p.title)}</strong><span class="sp-clanok-karta__perex">${esc(p.perex)}</span><span class="sp-clanok-karta__viac">Čítať →</span></a>`).join('') + '</div>' : '');

type At = Record<string, string>;
const SC: Record<string, (a: At) => string> = {
	spiny_akcie: (a) => mriezka(platne(a.partner, a.druh), { filtre: (a.filtre ?? '1') === '1', limit: Number(a.limit) || 0, miesto: a.miesto ?? 'shortcode' }),
	spiny_partneri: () => partneriHtml(),
	spiny_tyzden: () => tyzdenHtml(),
	spiny_suhrn: (a) => String(suhrn[(a.co ?? 'akcii') as keyof typeof suhrn] ?? ''),
	spiny_coskoro: (a) => { const b = buduce(a.partner, Number(a.dni) || 8); return b.length ? zive('Čoskoro začne', mriezka(b, { filtre: false, miesto: 'coskoro' }), { mini: true, pulz: false }) : ''; },
	spiny_start: () => rychlyStart('shortcode-start'),
	spiny_ostatne: (a) => ostatneHtml(a.casino),
	spiny_loteria: (a) => (HRY[a.hra] ? loteriaHtml(a.hra) : ''),
	spiny_vysledky_loterii: () => hubHtml(),
	spiny_archiv: (a) => archivHtml(a.hra),
	spiny_overenie: (a) => overenieHtml(a.hra),
	spiny_overenie_hub: () => overenieHub(),
	spiny_dnes_mini: (a) => zive('Kým čakáš na ďalšie žrebovanie: free spiny platné dnes', mriezka(platne(), { filtre: false, limit: 3, miesto: 'overenie-' + a.hra }), { viac: 'sipka' }),
	spiny_posledne: (a) => posledneVeta(a.hra),
	spiny_hry: (a) => { const h = podlaTagu(a.tag); return hryMriezka(a.limit ? h.slice(0, Number(a.limit)) : h, (a.filtre ?? '1') === '1'); },
	spiny_blog: (a) => blogKarty(blog.slice(0, Number(a.limit) || 30)),
	'aces-casinos-4': () => partneriHtml('casina'),
	'aces-organization-2': () => '',
};
export const expand = (html: string) => html.replace(/\{\{([a-z0-9_-]+) (\{.*?\})\}\}/g, (_, n, a) => {
	if (!SC[n]) throw new Error('Unknown shortcode ' + n);
	return SC[n](JSON.parse(a));
});

/** FAQPage JSON-LD from <details><summary> in the text (year tables of the lottery archive are not questions). */
export function faqSchema(html: string) {
	const q = [...html.matchAll(/<details(?! data-archiv)[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*([\s\S]*?)<\/details>/gi)]
		.map((m) => [strip(m[1]), strip(m[2]).replace(/\s+/g, ' ').trim()]).filter(([a, b]) => a && b);
	return q.length ? `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: q.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) })}</script>` : '';
}

/** Related pages: the next ones in every cluster the page belongs to (cyclic), max 10. */
export function suvisiace(slug: string) {
	const v = new Map<string, string>();
	for (const z of S.clusters) {
		const i = z.indexOf(slug);
		if (i < 0) continue;
		for (let k = 1; k < z.length && v.size < 10; k++) {
			const s = z[(i + k) % z.length], n = S.labels[s] ?? strip(bySlug.get(s)?.title ?? '');
			if (n && !v.has(s)) v.set(s, n);
		}
	}
	return v.size ? `<nav class="sp-suvisiace" aria-label="Súvisiace stránky"><h2>Súvisiace stránky</h2><ul>${[...v].map(([s, n]) => `<li><a href="${url(`/${s}/`)}">${esc(n)}</a></li>`).join('')}</ul></nav>` : '';
}

/** Live offers for a page: its partner's, or today's top. */
export function blokStranky(slug: string) {
	if (/-(archiv|overenie-tipu)$/.test(slug) || ['overenie-tipu', 'blog', 'kontakt', 'ochrana-osobnych-udajov', 'zodpovedne-hranie', 'vysledky-loterii'].includes(slug)) return '';
	if (HRY[slug]) return loteriaHtml(slug) + zive('Kým čakáš na ďalšie žrebovanie: free spiny platné dnes', mriezka(platne(), { filtre: false, limit: 3, miesto: 'loteria-' + slug }), { mini: true, viac: 'sipka' });
	const k = partnerOfPage(slug), miesto = 'stranka-' + slug;
	if (!k) return zive(`Free spiny, ktoré platia dnes (${dm()})`, mriezka(platne(), { filtre: false, limit: 6, miesto }), { viac: 'sipka' });
	const a = platne(k), n = partneri[k].nazov;
	return zive(`${n}: akcie platné dnes, ${dmy()}`, mriezka(a, { filtre: false, miesto, prazdne: `${esc(n)} dnes nemá žiadnu promo akciu. Pozri, čo dávajú ostatní partneri — zoznam je hneď nižšie.` })
		+ (a.length ? '' : mriezka(platne(), { filtre: false, limit: 3, miesto })));
}

// Pages that open with the sign-up quick start right under the hero.
const PENAZNE = ['free-spiny', 'free-spiny-za-registraciu', 'bonus-za-registraciu', 'bonus-bez-vkladu', 'bonus-bez-vkladu-25-eur', '5-eur-bonus-bez-vkladu', 'bonusy', 'promo-kody', 'nove-online-casino', 'casina', 'bonus-za-vklad', 'casino-bonus-10-eur', 'casino-s-minimalnym-vkladom-1-eur', 'tyzdenne-bonusy-casino', 'online-kasina', 'rebuy-stars-promo-akcie', 'tipsport-casino-zadarmo', 'kajot-casino', 'eurogold-game', 'sms-casino', 'automaty-zdarma-kajot', 'platobne-metody'];
export function soZivymBlokom(html: string, slug: string) {
	const start = PENAZNE.includes(slug) || /-(casino|prihlasenie|aplikacia|promo-kod|pobocky|kontakt|free-spiny)$/.test(slug) ? rychlyStart(slug + '-start', partnerOfPage(slug)) : '';
	const p = html.indexOf('</section>'), at = p < 0 ? 0 : p + 10;
	const blok = html.includes('sp-mriezka') ? (p < 0 ? '' : start) : start + blokStranky(slug);   // rewritten pages carry their own offers
	// "<Casino> free spiny dnes": the casino's own offers come before the general selection
	const own = /^\s*<section[^>]*id="akcie"/.test(html.slice(at)) ? html.indexOf('</section>', at) + 10 : 0;
	return own ? html.slice(0, at) + start + html.slice(at, own) + blok.slice(start.length) + html.slice(own) : html.slice(0, at) + blok + html.slice(at);
}
