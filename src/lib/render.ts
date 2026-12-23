// Offer tickets, partner cards, weekly calendar, quick start. Markup is styled by src/styles and driven by public/…/main.js.
import icons from '../data/ikony.json';
import { NOW, TODAY, DAYS, dm, esc, parts, slugify, url } from './wp';
import { odkaz, partneri } from './partneri';
import { cislo, ostatnePlatne, platne, suhrn, tyzden, type Akcia } from './akcie';

export const ikona = (m: keyof typeof icons) =>
	`<svg class="sp-ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[m]}</svg>`;
const TYPY: Record<string, string> = { 'FREE SPINOV': 'free spinov', KREDIT: 'kredit', COINOV: 'coinov', DOTÁCIA: 'dotácia', CASHBACK: 'cashback', FREEBET: 'freebet', TURNAJ: 'turnaj' };
const typText = (t: string) => TYPY[t.trim().toUpperCase()] ?? t.toLowerCase();
const OPAK: Record<string, string> = { vikend: 'Každý víkend', denne: 'Každý deň', pondelok: 'Každý pondelok', utorok: 'Každý utorok', streda: 'Každú stredu', štvrtok: 'Každý štvrtok', piatok: 'Každý piatok', sobota: 'Každú sobotu', nedeľa: 'Každú nedeľu' };
export const jeSpin = (a: Akcia) => /SPIN/i.test(a.typ);

/** Validity badge: [text, class]. */
export function platnost(a: Akcia): [string, string] {
	const opak = OPAK[a.opakovanie] ?? '';
	if (a.plati_do_ts === null) return [opak || 'Do vyčerpania', 'sp-stitok--volne'];
	if (a.plati_od_ts && a.plati_od_ts > NOW) return ['Od ' + dm(a.plati_od_ts), 'sp-stitok--volne'];
	const end = parts(a.plati_do_ts), n = end.day - TODAY.day;
	if (n <= 0) return ['Končí dnes ' + end.time, 'sp-stitok--hori'];
	if (n === 1) return ['Končí zajtra', 'sp-stitok--skoro'];
	if (opak) return [opak, 'sp-stitok--volne'];
	return [`Ešte ${n} ${n >= 2 && n <= 4 ? 'dni' : 'dní'}`, 'sp-stitok--volne'];
}
export const hori = (a: Akcia) => platnost(a)[1] === 'sp-stitok--hori';

export const logo = (slug: string, cls = 'sp-logo', name = true) =>
	`<span class="${cls}"><img src="${url('/wp-content/plugins/spiny-core/assets/' + partneri[slug].logo)}" alt="" width="44" height="44" loading="lazy" decoding="async">${name ? `<b>${esc(partneri[slug].nazov)}</b>` : ''}</span>`;
const aff = (href: string, cls: string, slug: string, miesto: string, text: string) =>
	`<a class="${cls}" href="${esc(href)}" target="_blank" rel="nofollow sponsored noopener" data-sp-klik="${slug}" data-sp-miesto="${esc(miesto)}">${text}</a>`;
const farby = (slug: string, extra = '') => `--p:${partneri[slug].farba};--pt:${partneri[slug].text}${extra}`;

/** One offer as a "ticket". data-do lets main.js hide it once it expires between two builds. */
export function tiket(a: Akcia, miesto = 'zoznam') {
	const [text, cls] = platnost(a), spin = jeSpin(a), turnaj = a.druh === 'turnaj';
	const fakty: [keyof typeof icons, string, string][] = [];
	if (a.podmienky) fakty.push(turnaj ? ['minca', 'Min. stávka', a.podmienky] : ['pretoc', 'Ako na to', a.podmienky]);
	if (a.hodnota_spinu) fakty.push(['spin', 'Hodnota spinu', a.hodnota_spinu]);
	for (const [k, lab, ik] of [['hry do turnaja', 'Hry', 'oko'], ['odmenených hráčov', 'Odmenených', 'oko'], ['prvé miesto', '1. miesto', 'pohar']] as const) if (a.detaily?.[k]) fakty.push([ik, lab, a.detaily[k]]);
	if (a.plati_do_text) fakty.push(['hodiny', 'Platí do', a.plati_do_text]);
	const nove = a.first_seen && a.first_seen > NOW - 86400;
	return `<article class="sp-tiket${hori(a) ? ' sp-tiket--hori' : ''}" style="${farby(a.partner)}" data-partner="${a.partner}" data-druh="${spin ? 'spiny' : turnaj ? 'turnaj' : 'bonus'}" data-konci="${hori(a) ? 1 : 0}"${a.plati_do_ts ? ` data-do="${a.plati_do_ts}"` : ''}>`
		+ `<header class="sp-tiket__hlava">${logo(a.partner)}</header>`
		+ `<div class="sp-tiket__stitky"><span class="sp-stitok ${cls}">${ikona('hodiny')}${esc(text)}</span>${nove ? '<i class="sp-nove">nové</i>' : ''}</div>`
		+ `<div class="sp-tiket__suma"><b>${esc(a.suma.trim())}</b><span>${esc((turnaj ? 'dotácia turnaja · ' : '') + typText(a.typ))}</span></div>`
		+ `<h3 class="sp-tiket__nazov">${esc(a.nazov)}</h3>`
		+ (fakty.length ? `<ul class="sp-tiket__fakty">${fakty.map(([i, l, v]) => `<li>${ikona(i)}<span><small>${esc(l)}</small>${esc(v)}</span></li>`).join('')}</ul>` : '')
		+ (fakty.length > 2 ? '<button type="button" class="sp-tiket__viac" aria-expanded="false">Podrobnosti</button>' : '')
		+ '<div class="sp-tiket__rez" aria-hidden="true"></div>'
		+ aff(a.detaily?.odkaz ? url(a.detaily.odkaz) : odkaz(a.partner), 'sp-tiket__cta', a.partner, miesto, (turnaj ? 'Hrať turnaj' : spin ? 'Chcem spiny' : 'Chcem bonus') + ikona('sipka'))
		+ '</article>';
}

export function mriezka(list: Akcia[], o: { filtre?: boolean; miesto?: string; limit?: number; prazdne?: string } = {}) {
	const { filtre = true, miesto = 'zoznam', limit = 0, prazdne = '' } = o;
	let a = [...list].sort((x, y) => Number(x.druh === 'turnaj') - Number(y.druh === 'turnaj'));   // tournaments last
	if (limit) a = a.slice(0, limit);
	if (!a.length) return `<div class="sp-prazdne">${ikona('kalendar')}<p>${prazdne || 'Dnes tu zatiaľ nie je žiadna aktívna akcia. Ponuky dopĺňame niekoľkokrát denne — skús to znova poobede, alebo mrkni na vstupné bonusy nižšie.'}</p></div>`;
	let h = '';
	if (filtre && a.length > 4) {
		const n = a.filter(hori).length;
		h += `<div class="sp-zetony" role="toolbar" aria-label="Filtrovať akcie"><button type="button" class="is-on" data-f="vsetko">Všetko <i>${a.length}</i></button>`
			+ (n ? `<button type="button" data-f="konci">Končí dnes <i>${n}</i></button>` : '')
			+ '<button type="button" data-f="druh:spiny">Len spiny</button>'
			+ [...new Set(a.map((x) => x.partner))].map((s) => `<button type="button" data-f="partner:${s}">${esc(partneri[s].nazov)}</button>`).join('') + '</div>';
	}
	return h + `<div class="sp-mriezka">${a.map((x) => tiket(x, miesto)).join('')}</div>`;
}

// Sign-up offers, easiest first (checked texts, not the import): slug, title, note, tag.
const START = [
	['kajot-intacto', '200 free spinov za registráciu', 'po dokončení registrácie · v balíku až 500 FS', 'bez vkladu'],
	['tipsport', '100 free spinov za registráciu', 'bez vkladu · vo vstupnej ponuke až 500 FS', 'bez vkladu'],
	['eurogold', '30 free spinov bez vkladu', 'po registrácii a overení účtu', 'bez vkladu'],
	['gameworldbet', '20 free spinov za overenie účtu', 'bez vkladu · v balíku až 150 FS', 'bez vkladu'],
	['allwyn', '500 spinov bez rizika', 'po 0,50 € · prehru z nich ti vrátia', 'bez rizika'],
	['go4games', '44 free spinov k vstupnému bonusu', 'vklad od 10 € · bonus až 4 000 €', 'za vklad'],
	['rebuy-stars', 'Denné spiny za pretočenie', 'vstupný VIP bonus až 5 000 €', 'za pretočenie'],
].map(([slug, titul, pozn, tag]) => ({ slug, titul, pozn, tag, nazov: partneri[slug].nazov }));
/** The partner of the current page goes first. */
export const startData = (prvy?: string | null) => (prvy ? [...START.filter((x) => x.slug === prvy), ...START.filter((x) => x.slug !== prvy)] : START);
const tag = (t: string) => `<em class="sp-start__tag sp-start__tag--${slugify(t)}">${esc(t)}</em>`;

export const rychlyStart = (miesto: string, prvy?: string | null) =>
	'<section class="sp-start" id="start" aria-labelledby="sp-start-h"><div class="sp-obal"><div class="sp-start__hlava"><h2 id="sp-start-h">Nový hráč? Začni tu</h2><ol class="sp-start__kroky"><li>Registrácia</li><li>Overenie účtu</li><li>Spiny v hre</li></ol></div><ul class="sp-start__zoznam">'
	+ startData(prvy).map((x, i) => `<li class="sp-start__riadok${i ? '' : ' sp-start__riadok--top'}" style="${farby(x.slug)}">`
		+ (i ? '' : `<i class="sp-start__stitok">${prvy === x.slug ? 'ponuka z tejto stránky' : 'najviac spinov u partnerov'}</i>`)
		+ logo(x.slug, 'sp-logo sp-logo--maly', false)
		+ `<span class="sp-start__text"><b>${esc(x.titul)}</b><small>${esc(x.nazov)} · ${esc(x.pozn)}</small>${tag(x.tag)}</span>`
		+ aff(odkaz(x.slug), 'sp-start__cta', x.slug, miesto, 'Registrovať') + '</li>').join('')
	+ '</ul><p class="sp-start__pozn">18+ · Podmienky každej ponuky nájdeš nižšie a u casína. Cez odkazy môžeme dostať províziu.</p></div></section>';

export const partneriHtml = (miesto = 'partneri') => '<div class="sp-obal"><div class="sp-partneri">' + START.map((x, i) => {
	const p = partneri[x.slug], n = platne(x.slug).length;
	return `<div class="sp-partner" style="${farby(x.slug, ';--i:' + i)}">${logo(x.slug, 'sp-logo sp-logo--velke')}<div class="sp-partner__telo"><p class="sp-partner__reg"><b>${esc(x.titul)}</b><span>${esc(x.pozn)}</span></p>${tag(x.tag)}<p class="sp-partner__popis">${esc(p.popis)}</p></div><div class="sp-partner__pata">`
		+ (n ? `<a class="sp-partner__dnes" href="${url(p.free_spiny)}">${n} ${n === 1 ? 'akcia' : n < 5 ? 'akcie' : 'akcií'} dnes</a>` : `<a class="sp-partner__dnes is-off" href="${url(p.recenzia)}">recenzia</a>`)
		+ aff(odkaz(x.slug), 'sp-btn sp-btn--maly', x.slug, miesto, 'Registrovať') + '</div></div>';
}).join('') + '</div></div>';

export const tyzdenHtml = () => (Object.keys(tyzden).length ? '<div class="sp-tyzden">' + DAYS.map((den, i) => {
	const dnes = i + 1 === TODAY.wd;
	return `<div class="sp-den${dnes ? ' is-dnes' : ''}"><h4><span>${['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'][i]}</span>${den === 'štvrtok' ? den : den[0].toUpperCase() + den.slice(1)}${dnes ? ' <em>dnes</em>' : ''}</h4><ul>`
		+ (tyzden[den] ?? []).filter((r) => partneri[r.partner]).map((r) => `<li style="--p:${partneri[r.partner].farba}">` + aff(odkaz(r.partner), '', r.partner, 'tyzden', `<b>${esc(r.bonus)}</b><span>${esc(partneri[r.partner].nazov + ' · ' + r.akcia)}</span>`).replace(' class=""', '') + '</li>').join('') + '</ul></div>';
}).join('') + '</div>' : '');

/** Free spins at casinos we do not work with: information only, no outgoing link. */
export function ostatneHtml(casino = '') {
	const z = ostatnePlatne.filter((a) => !casino || a.casino.toLowerCase().includes(casino.toLowerCase()));
	return z.length ? '<div class="sp-ostatne"><ul class="sp-ostatne__zoznam">' + z.map((a) =>
		`<li class="sp-ostatne__riadok"${a.plati_do_ts ? ` data-do="${a.plati_do_ts}"` : ''}><div class="sp-ostatne__hlava"><a class="sp-ostatne__casino" href="${url(a.strana)}">${esc(a.casino)}</a><b>${esc(a.suma + ' ' + a.typ.toLowerCase())}</b></div><p class="sp-ostatne__akcia">${esc(a.nazov)}</p><p class="sp-ostatne__pod">${esc(a.podmienky)}</p><p class="sp-ostatne__plati">Platí: ${esc(a.plati_do_text || 'neuvedené')}${a.hodnota_spinu ? ' · 1 spin ' + esc(a.hodnota_spinu) : ''}</p></li>`).join('')
		+ '</ul><p class="sp-ostatne__pozn">S týmito casínami nespolupracujeme a nedávame na ne odkazy. Údaje sú z verejného prehľadu akcií, aktualizujeme ich niekoľkokrát denne. Presné podmienky si vždy over u prevádzkovateľa. 18+, hraj zodpovedne.</p></div>' : '';
}

/** Today's offers grouped by casino: partners first, then the other licensed casinos (no outgoing links). */
export function podlaCasinaHtml() {
	const riadok = (nazov: string, cesta: string, list: Akcia[]) => {
		const n = list.length;
		return `<li class="sp-ostatne__riadok"><div class="sp-ostatne__hlava"><h3><a class="sp-ostatne__casino" href="${url(cesta)}">${esc(nazov)} free spiny dnes</a></h3><b>${n} ${n === 1 ? 'akcia' : n < 5 ? 'akcie' : 'akcií'}</b></div>`
			+ list.slice(0, 4).map((a) => `<p${a.plati_do_ts ? ` data-do="${a.plati_do_ts}"` : ''}><strong>${esc((a.druh === 'turnaj' ? 'Turnaj o ' : '') + a.suma.trim() + ' ' + (a.druh === 'turnaj' && !jeSpin(a) ? '' : typText(a.typ)))}</strong> · ${esc(a.nazov)}${a.podmienky ? ': ' + esc(a.podmienky.replace(/\.$/, '')) : ''}${a.hodnota_spinu ? ` (1 spin ${esc(a.hodnota_spinu)})` : ''}</p>`).join('')
			+ (n > 4 ? `<p><a href="${url(cesta)}">Ďalšie akcie ${esc(nazov)}: ${n - 4}</a></p>` : '') + '</li>';
	};
	const moje = Object.keys(partneri).map((k) => riadok(partneri[k].nazov, partneri[k].free_spiny, [...platne(k)].sort((x, y) => Number(jeSpin(y)) - Number(jeSpin(x)))) ).filter((_, i) => platne(Object.keys(partneri)[i]).length);
	const cudzie = [...new Set(ostatnePlatne.map((a) => a.partner))].map((k) => { const l = ostatnePlatne.filter((a) => a.partner === k); return riadok(l[0].casino, `/${k}-free-spiny/`, l); });
	return '<div class="sp-ostatne"><ul class="sp-ostatne__zoznam">' + [...moje, ...cudzie].join('') + '</ul>'
		+ (cudzie.length ? `<p class="sp-ostatne__pozn">S casínami ${esc([...new Set(ostatnePlatne.map((a) => a.casino))].join(', '))} nespolupracujeme a nedávame na ne odkazy. Ich akcie preberáme z verejného prehľadu niekoľkokrát denne, presné podmienky si over u prevádzkovateľa. 18+, hraj zodpovedne.</p>` : '') + '</div>';
}

/** Live block with a heading, used under lottery results and on content pages. */
export const zive = (nadpis: string, obsah: string, o: { mini?: boolean; viac?: '' | 'sipka' | 'text'; pulz?: boolean } = {}) =>
	`<section class="sp-zive${o.mini ? ' sp-zive--mini' : ''}"><div class="sp-zive__hlava">${o.pulz === false ? '' : '<span class="sp-pulz" aria-hidden="true"></span>'}<h2>${esc(nadpis)}</h2></div>${obsah}`
	+ (o.viac ? `<p class="sp-viac"><a href="${url('/free-spiny-dnes/')}">Všetky dnešné akcie${o.viac === 'sipka' ? ' ' + ikona('sipka') : ''}</a></p>` : '') + '</section>';

/** "Tip of the day": the most spins among offers ending today, otherwise the biggest offer. */
export function tipDna() {
	const a = platne(), h = a.filter(hori);
	const k = (h.length ? h : a).filter(jeSpin);
	return (k.length ? k : [...a]).sort((x, y) => cislo(y.suma) - cislo(x.suma))[0];
}
export { suhrn };
