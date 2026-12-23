// TIPOS lottery results: blocks on game pages, per-draw pages, "yesterday" pages, archive, widget, open data, ticket check.
import raw from '../../data/loterie.json';
import statRaw from '../../data/loterie-stat.json';
import { cut, esc, lotDm, lotDmy, lotWords, TODAY, url } from './wp';
import { platne } from './akcie';
import { ikona, mriezka, zive } from './render';

export interface Tah { nazov: string; cisla: number[]; doplnkove: number[] }
export interface Zreb { datum: string; tahy: Tah[]; joker: string; extra: Record<string, string>; jackpot?: string; top?: string; tab?: string[][] }
type Stat = { pocet: number; od: string; do: string; frekv: [number, number][]; dlzka: [number, number][] };

// key = page slug
export const HRY: Record<string, { nazov: string; dopl: string }> = {
	loto: { nazov: 'Loto', dopl: 'dodatkové číslo' },
	'loto-5-z-35': { nazov: 'Loto 5 z 35', dopl: '' },
	eurojackpot: { nazov: 'Eurojackpot', dopl: 'Euro čísla' },
	euromiliony: { nazov: 'Euromilióny', dopl: 'dodatkové číslo' },
	'keno-10': { nazov: 'Keno 10', dopl: '' },
	'extra-vyplata': { nazov: 'Extra výplata', dopl: 'dodatkové číslo' },
	'vsetko-alebo-nic': { nazov: 'Všetko alebo nič', dopl: '' },
};
export const KLUCE = Object.keys(HRY);
const store = raw as unknown as Record<string, { archiv: Zreb[] }>;   // newest first, max 120
const stats = statRaw as unknown as Record<string, Stat>;
export const archiv = (hra: string) => store[hra]?.archiv ?? [];
export const posledne = (hra: string) => archiv(hra)[0];

/** Only the latest draws get their own page (30, daily games 45) so a small domain is not flooded with thin pages. */
const okno = (hra: string) => (hra === 'keno-10' || hra === 'vsetko-alebo-nic' ? 45 : 30);
export const dniOkna = (hra: string) => archiv(hra).slice(0, okno(hra));
const vOkne = (hra: string, d: string) => dniOkna(hra).some((z) => z.datum === d);
export const denPath = (hra: string, d: string) => `/${hra}-vysledky/${d.split('-').reverse().join('-')}/`;
export const vceraPath = (hra: string) => `/${hra}-vysledky-vcera/`;
const archivPath = (hra: string) => `/${hra}-vysledky-archiv/`;
const overPath = (hra: string) => (['loto', 'eurojackpot', 'euromiliony', 'keno-10'].includes(hra) ? `/${hra}-overenie-tipu/` : '/overenie-tipu/');

/** Brand suffix only when the title still fits in ~60 characters. */
const znacka = (t: string) => ([...t].length <= 49 ? t + ' | Spiny.sk' : t);
const gule = (c: number[], cls = '') => c.map((n) => `<span class="sp-gula ${cls}">${n}</span>`).join('');
const jack = (s: string) => s.replace(/,00 €$/, ' €');
const cisla = (t: Tah) => t.cisla.join(', ') + (t.doplnkove.length ? ' + ' + t.doplnkove.join(', ') : '');
const riadok = (z: Zreb) => esc(z.tahy.map(cisla).join(' | '));
const plne = (z: Zreb) => esc(z.tahy.map((t) => (z.tahy.length > 1 ? t.nazov + ': ' : '') + cisla(t)).join(' | '));
const denLink = (hra: string, z: Zreb) => (vOkne(hra, z.datum) ? `<a href="${url(denPath(hra, z.datum))}">${esc(lotWords(z.datum, false))}</a>` : esc(lotWords(z.datum, false)));

function karta(z: Zreb, dopl = '') {
	return z.tahy.map((t) => `<div class="sp-lot__tah">${z.tahy.length > 1 ? `<h3>${esc(t.nazov)}</h3>` : ''}<div class="sp-lot__gule">${gule(t.cisla)}${t.doplnkove.length ? `<span class="sp-lot__plus" aria-hidden="true">+</span>${gule(t.doplnkove, 'sp-gula--dopl')}` : ''}</div>${t.doplnkove.length && dopl ? `<p class="sp-lot__pozn">Farebne: ${esc(dopl)}</p>` : ''}</div>`).join('')
		+ Object.entries(z.extra ?? {}).map(([k, v]) => `<p class="sp-lot__extra">${esc(k)}: <b>${esc(v)}</b></p>`).join('')
		+ (z.joker ? `<div class="sp-lot__joker"><span>Joker</span>${[...z.joker].map((c) => `<b>${c}</b>`).join('')}</div>` : '');
}
const HLAV: Record<string, string[]> = {
	loto: ['Trieda', 'Uhádnuté', '1. ťah: výhra', '1. ťah: počet', '2. ťah: výhra', '2. ťah: počet'],
	'keno-10': ['Uhádnuté', 'Počet vkladov', 'Výhra', 'Počet výhier'],
};
const table = (head: string[], rows: string[][], cls = '') =>
	`<div class="sp-lot__archiv${cls}"><table><thead><tr>${head.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function vyhry(hra: string, z: Zreb) {
	const info = (z.jackpot ? `<li><span>Jackpot</span><b>${esc(z.jackpot)}</b></li>` : '') + (z.top ? `<li><span>Najvyššia výhra v žrebovaní</span><b>${esc(z.top)}</b></li>` : '');
	const head = HLAV[hra] ?? ['Trieda', 'Uhádnuté', 'Výhra', 'Počet výhier'];
	return (info ? `<ul class="sp-lot__info">${info}</ul>` : '')
		+ (z.tab?.length ? '<h3 class="sp-lot__nadpis">Výhry v tomto žrebovaní</h3>' + table(head, z.tab.map((r) => head.map((_, i) => esc(r[i] ?? ''))), ' sp-lot__vyhry') : '');
}
function statistika(hra: string) {
	const st = stats[hra], a = archiv(hra);
	const cast = (p: [number, number][], x: string) => p.slice(0, 6).map(([c, n]) => `<span class="sp-gula sp-gula--mala">${c}</span><small>${n}${x}</small> `).join('');
	if (st && st.pocet >= 30 && st.frekv.length) {
		const f = [...st.frekv].sort((x, y) => y[1] - x[1]);
		return `<div class="sp-lot__stat sp-lot__stat--dlha"><h3 class="sp-lot__nadpis">Štatistika čísel: ${st.pocet} žrebovaní od ${esc(lotWords(st.od, false))}</h3>`
			+ `<p><b>Padli najčastejšie:</b> ${cast(f, '×')}</p><p><b>Padli najzriedkavejšie:</b> ${cast([...f].sort((x, y) => x[1] - y[1]), '×')}</p>`
			+ `<p><b>Najdlhšie nepadli</b> (žrebovaní od posledného zásahu): ${cast([...st.dlzka].sort((x, y) => y[1] - x[1]), '')}</p>`
			+ '<p class="sp-lot__pozn">Čísla v žrebovaní nemajú pamäť. Štatistika ukazuje minulosť, budúce žrebovanie neovplyvňuje a šancu žiadneho čísla nezvyšuje.</p></div>';
	}
	if (a.length < 8) return '';
	const f = new Map<number, number>();
	for (const z of a) for (const t of z.tahy) for (const c of t.cisla) f.set(c, (f.get(c) ?? 0) + 1);
	return `<p class="sp-lot__stat">Najčastejšie čísla v posledných ${a.length} žrebovaniach: ${cast([...f].sort((x, y) => y[1] - x[1]), '×')}</p>`;
}

/** Results block on a game page. */
export function loteriaHtml(hra: string) {
	const p = posledne(hra);
	if (!p) return '';
	const a = archiv(hra), prev = a.slice(1, 16);
	return `<section class="sp-lot" id="vysledky"><div class="sp-lot__hlava"><span class="sp-pulz" aria-hidden="true"></span><h2>${esc(HRY[hra].nazov)} výsledky: ${esc(lotWords(p.datum))}</h2></div>`
		+ `<p class="sp-lot__viac"><a href="${url(denPath(hra, p.datum))}">Podrobnosti žrebovania ${lotDmy(p.datum)} →</a> &nbsp;·&nbsp; <a href="${url(vceraPath(hra))}">Výsledky včera →</a></p>`
		+ `<div class="sp-lot__karta">${karta(p, HRY[hra].dopl)}<p class="sp-lot__zdroj">Čísla preberáme z oficiálnych výsledkov TIPOS hneď po žrebovaní. Pred výplatou si tiket over priamo v TIPOS.</p></div>${vyhry(hra, p)}`
		+ (prev.length ? '<h3 class="sp-lot__nadpis">Predchádzajúce žrebovania</h3>' + table(['Dátum', 'Vyžrebované čísla', ...(p.joker ? ['Joker'] : [])], prev.map((z) => [denLink(hra, z), riadok(z), ...(p.joker ? [esc(z.joker)] : [])]))
			+ `<p class="sp-lot__viac"><a href="${url(archivPath(hra))}">Celý archív: ${a.length} žrebovaní →</a></p>` : '')
		+ statistika(hra) + '</section>';
}
/** Title and description of a game page carry the last draw. */
export function loteriaMeta(hra: string) {
	const p = posledne(hra);
	if (!p) return null;
	const n = HRY[hra].nazov, c = p.tahy[0].cisla;
	const eur = p.jackpot && ['eurojackpot', 'loto', 'euromiliony'].includes(hra) ? parseFloat(p.jackpot.replace(/[^\d,]/g, '').replace(',', '.')) : 0;
	let t = `${n} výsledky dnes – ${lotDmy(p.datum)}` + (eur >= 1e6 ? `, jackpot ${(Math.round(eur / 1e5) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '')} mil. €` : '');
	if ([...t].length <= 53) t += ' | Spiny.sk';
	return { t, d: cut(`${n} výsledky žrebovania ${lotWords(p.datum, false)}: ${c.slice(0, 8).join(', ')}${c.length > 8 ? '…' : ''}${p.joker ? ', Joker ' + p.joker : ''}.${p.jackpot ? ` Jackpot ${jack(p.jackpot)}.` : ''} Archív a štatistika čísel.`) };
}

/** Hub /vysledky-loterii/: last draw of every game, newest first. */
export function hubHtml() {
	const r = KLUCE.filter(posledne).sort((a, b) => (posledne(a).datum < posledne(b).datum ? 1 : posledne(a).datum > posledne(b).datum ? -1 : 0));
	return '<div class="sp-lothub">' + r.map((hra) => {
		const p = posledne(hra);
		return `<article class="sp-lothub__hra"><header><h3><a href="${url(`/${hra}/`)}">${esc(HRY[hra].nazov)} výsledky</a></h3><time datetime="${p.datum}">${esc(lotWords(p.datum))}</time></header>`
			+ p.tahy.map((t) => `<div class="sp-lothub__gule">${p.tahy.length > 1 ? `<small>${esc(t.nazov)}</small>` : ''}<span>${gule(t.cisla.slice(0, 20), 'sp-gula--mala')}${t.doplnkove.length ? '<i>+</i>' + gule(t.doplnkove, 'sp-gula--mala sp-gula--dopl') : ''}</span></div>`).join('')
			+ (p.joker ? `<p class="sp-lothub__joker">Joker <b>${[...p.joker].join(' ')}</b></p>` : '')
			+ `<a class="sp-lothub__viac" href="${url(`/${hra}/`)}">Archív a štatistika ${ikona('sipka')}</a></article>`;
	}).join('') + `</div><p class="sp-lot__viac">Výsledky včera: ${KLUCE.filter(posledne).map((k) => `<a href="${url(vceraPath(k))}">${esc(HRY[k].nazov)} včera</a>`).join(' &nbsp;·&nbsp; ')}</p>`
		+ `<p class="sp-lot__viac">Pre webmasterov: <a href="${url('/vysledky-loterii/widget/')}">widget s výsledkami na vloženie</a> a <a href="${url('/vysledky-loterii/data/')}">história žrebovaní ako CSV</a>.</p>`;
}
export function hubMeta() {
	const d = KLUCE.map((k) => posledne(k)?.datum ?? '').sort().at(-1)!;
	return { t: `Výsledky lotérií TIPOS ${lotDmy(d)}: Loto, Keno | Spiny.sk`, d: `Výsledky lotérií TIPOS z ${lotWords(d, false)}: Loto, Loto 5 z 35, Eurojackpot, Euromilióny, Keno 10, Extra výplata a Všetko alebo nič.` };
}

// Draws by year since 2022 from data/historia (refreshed weekly); the 120 newest are already in the main table.
const historia = import.meta.glob<Record<string, Zreb>>('../../data/historia/*.json', { eager: true, import: 'default' });
function rokyHtml(hra: string, a: Zreb[]) {
	const n = esc(HRY[hra].nazov), od = a.at(-1)!.datum, j = a.some((z) => z.joker);
	const roky = Object.entries(historia).map(([f, d]) => [f.match(/\/([^/]+)-(\d{4})\.json$/)!, d] as const).filter(([m]) => m[1] === hra && (hra !== 'keno-10' || Number(m[2]) >= 2025))   // daily game: keep the page light
		.map(([m, d]) => ({ rok: m[2], z: Object.values(d).filter((z) => z.datum < od).sort((x, y) => (x.datum < y.datum ? 1 : -1)) }))
		.filter((r) => r.z.length).sort((x, y) => Number(y.rok) - Number(x.rok));
	return roky.length ? `<div class="spiny-prose" id="roky"><h2>${n} výsledky podľa rokov</h2><p>Staršie žrebovania, ktoré už nie sú v tabuľke vyššie. Rozbaľ rok a nájdi dátum zo svojho tiketu. Celú históriu si môžeš stiahnuť aj ako <a href="${url('/vysledky-loterii/data/')}">CSV tabuľku</a>.</p></div><div class="spiny-faq">`
		+ roky.map(({ rok, z }) => `<details data-archiv><summary>${n} výsledky ${rok} (počet žrebovaní: ${z.length})</summary><div>${table(['Dátum', 'Vyžrebované čísla', ...(j ? ['Joker'] : [])], z.map((x) => [lotDmy(x.datum), riadok(x), ...(j ? [esc(x.joker)] : [])]), ' sp-lot__archiv--plny')}</div></details>`).join('') + '</div>' : '';
}

/** Full archive: up to 120 latest draws in detail, then older years. */
export function archivHtml(hra: string) {
	const a = archiv(hra);
	if (!a.length) return '';
	const j = a.some((z) => z.joker), jp = a.some((z) => z.jackpot);
	return table(['Dátum', 'Vyžrebované čísla', ...(j ? ['Joker'] : []), ...(jp ? ['Jackpot'] : []), 'Najvyššia výhra'],
		a.map((z) => [esc(lotWords(z.datum, false)), riadok(z), ...(j ? [esc(z.joker)] : []), ...(jp ? [esc(z.jackpot)] : []), esc(z.top)]), ' sp-lot__archiv--plny')
		+ `<p class="sp-lot__pozn">Archív obsahuje ${a.length} posledných žrebovaní, najnovšie hore. Údaje preberáme z oficiálnych výsledkov TIPOS.</p>` + rokyHtml(hra, a);
}

const obal = (meta: string, h1: string, body: string, po = '') =>
	`<article class="sp-stranka"><header class="sp-stranka__hlava"><div class="sp-obal sp-obal--uzke"><p class="sp-meta">${meta}</p><h1>${h1}</h1></div></header><div class="sp-obal sp-obal--uzke sp-prose">${body}</div>${po}</article>`;
const viac = (h: string) => `<p class="sp-lot__viac">${h}</p>`;
const li = (href: string, text: string) => `<li><a href="${url(href)}">${text}</a></li>`;
const faq = (q: [string, string][]) => `<h2>Časté otázky</h2><div class="spiny-faq">${q.map(([s, d]) => `<details><summary>${s}</summary><div>${d}</div></details>`).join('')}</div>`;
export interface Virtual { path: string; t: string; d: string; html: string; crumbs: [string, string][]; ld?: object[]; lastmod?: string }
const crumbs = (hra: string, name: string, path: string): [string, string][] => [['Domov', '/'], ['Výsledky lotérií', '/vysledky-loterii/'], [HRY[hra].nazov, `/${hra}/`], [name, path]];

/** /<hra>-vysledky/<dd-mm-yyyy>/ */
export function denPage(hra: string, i: number): Virtual {
	const a = archiv(hra), z = a[i], N = HRY[hra].nazov, n = esc(N), c = z.tahy[0].cisla, dop = z.tahy[0].doplnkove, path = denPath(hra, z.datum);
	let d = `${N} výsledky ${lotWords(z.datum, false)}: ${c.slice(0, 8).join(', ')}${c.length > 8 ? '…' : ''}${dop.length ? ' + ' + dop.join(', ') : ''}${z.joker ? ', Joker ' + z.joker : ''}.${z.jackpot ? ` Jackpot ${jack(z.jackpot)}.` : ''} Tabuľka výhier.`;
	if ([...d].length < 112) d += ' Archív žrebovaní a overenie tipu.';
	const [prev, next] = [a[i + 1], a[i - 1]];
	const nav = [prev && vOkne(hra, prev.datum) ? `<a href="${url(denPath(hra, prev.datum))}">← Predchádzajúce žrebovanie (${lotDmy(prev.datum)})</a>` : '', next ? `<a href="${url(denPath(hra, next.datum))}">Ďalšie žrebovanie (${lotDmy(next.datum)}) →</a>` : ''].filter(Boolean);
	const body = `<p>V žrebovaní <strong>${n}</strong> (${esc(lotWords(z.datum))}) padli čísla <strong>${plne(z)}</strong>${z.joker ? ` a Joker <strong>${z.joker}</strong>` : ''}.${z.jackpot ? ` Jackpot bol ${esc(jack(z.jackpot))}.` : ''} Čísla preberáme z oficiálnych výsledkov TIPOS; pred výplatou si tiket over priamo v TIPOS.</p>`
		+ viac(`<a href="${url('/free-spiny-dnes/')}">Hráš aj v casíne? Dnešné free spiny a bonusy →</a>`)
		+ `<section class="sp-lot" id="vysledky"><div class="sp-lot__karta">${karta(z)}</div>${vyhry(hra, z)}</section>`
		+ (nav.length ? viac(nav.join(' &nbsp;·&nbsp; ')) : '')
		+ '<h2>Čo ďalej s týmto žrebovaním</h2><ul>' + li(`/${hra}/`, `Aktuálne ${n} výsledky a štatistika čísel`) + li(vceraPath(hra), `${n} výsledky včera`) + li(archivPath(hra), `Celý archív žrebovaní ${n}`) + li(overPath(hra), 'Overenie tipu: zistí, či tvoj tiket vyhral') + li('/vysledky-loterii/', 'Výsledky všetkých lotérií TIPOS') + '</ul>'
		+ faq([[`Aké čísla padli v ${n} ${lotDmy(z.datum)}?`, `${plne(z)}${z.joker ? '. Joker: ' + z.joker : ''}.`],
			['Dokedy môžem uplatniť výhru?', `Lehota na uplatnenie výhry je 60 dní. Podrobnosti nájdeš v našom texte <a href="${url('/ako-skontrolovat-tiket-tipos-a-kedy-ho-vyplatit/')}">ako skontrolovať tiket TIPOS a kedy ho vyplatiť</a>.`],
			['Odkiaľ sú čísla?', 'Z oficiálnych výsledkov TIPOS, ktoré preberáme po každom žrebovaní. Rozhodujú vždy údaje TIPOS.']]);
	return { path, t: znacka(`${N} výsledky ${lotDmy(z.datum)}: čísla a výhry`), d: cut(d), lastmod: z.datum, crumbs: crumbs(hra, `${N} ${lotDmy(z.datum)}`, path),
		html: obal('Výsledky lotérie TIPOS', `${n} výsledky <span>${esc(lotWords(z.datum, false))}</span>`, body, zive('Kým čakáš na ďalšie žrebovanie: free spiny platné dnes', mriezka(platne(), { filtre: false, limit: 3, miesto: 'loteria-den-' + hra }), { mini: true, viac: 'text' })) };
}

/** /<hra>-vysledky-vcera/: yesterday's draw, or the last one before today. */
export function vceraPage(hra: string): Virtual | null {
	const pred = archiv(hra).filter((z) => z.datum < TODAY.ymd), z = pred[0];
	if (!z) return null;
	const N = HRY[hra].nazov, n = esc(N), c = z.tahy[0].cisla, dop = z.tahy[0].doplnkove, path = vceraPath(hra);
	const je = z.datum === new Date((TODAY.day - 1) * 864e5).toISOString().slice(0, 10);
	const t = znacka(`${N} výsledky včera: ${je ? 'čísla zo ' : 'posledné žrebovanie '}${lotDm(z.datum)}`);
	const d = `${je ? 'Včerajšie ' : 'Posledné '}${N} výsledky (${lotWords(z.datum, false)}): ${c.slice(0, 8).join(', ')}${c.length > 8 ? '…' : ''}${dop.length ? ' + ' + dop.join(', ') : ''}${z.joker ? ', Joker ' + z.joker : ''}. Tabuľka výhier a predchádzajúce žrebovania.`;
	const body = '<p>' + (je ? `Včera, ${esc(lotWords(z.datum))}, sa žrebovalo <strong>${n}</strong>. Padli čísla <strong>` : `${n} sa včera nežrebovalo. Posledné žrebovanie pred dneškom bolo ${esc(lotWords(z.datum))} a padli v ňom čísla <strong>`)
		+ `${plne(z)}</strong>${z.joker ? ` a Joker <strong>${z.joker}</strong>` : ''}.${z.jackpot ? ` Jackpot: ${esc(jack(z.jackpot))}.` : ''}</p>`
		+ `<section class="sp-lot" id="vysledky"><div class="sp-lot__karta">${karta(z)}</div>${vyhry(hra, z)}</section>`
		+ (pred.length > 1 ? '<h2>Žrebovania pred tým</h2>' + table(['Dátum', 'Vyžrebované čísla'], pred.slice(1, 5).map((p) => [denLink(hra, p), riadok(p)])) : '')
		+ '<h2>Ďalšie odkazy</h2><ul>' + li(`/${hra}/`, `${n} výsledky dnes a štatistika čísel`) + (vOkne(hra, z.datum) ? li(denPath(hra, z.datum), `Podrobnosti žrebovania ${lotDmy(z.datum)}`) : '') + li(archivPath(hra), `Celý archív ${n}`) + li(overPath(hra), 'Overenie tipu') + li('/kedy-sa-zrebuje-loterie-tipos/', 'Kedy sa žrebuje: kalendár lotérií TIPOS') + '</ul>'
		+ faq([[`Aké čísla padli v ${n} včera?`, `${je ? '' : `Včera sa žrebovanie nekonalo, posledné bolo ${lotDmy(z.datum)}: `}${plne(z)}.`],
			['Kde nájdem výsledky z iných dní?', `V <a href="${url(archivPath(hra))}">archíve žrebovaní ${n}</a>.`],
			['Odkiaľ sú čísla?', 'Z oficiálnych výsledkov TIPOS. Pred výplatou si tiket vždy over priamo v TIPOS.']]);
	return { path, t, d: cut(d), lastmod: TODAY.ymd, crumbs: crumbs(hra, `${N} výsledky včera`, path),
		html: obal('Výsledky lotérie TIPOS', `${n} výsledky <span>včera</span>`, body, zive('Free spiny platné dnes', mriezka(platne(), { filtre: false, limit: 3, miesto: 'loteria-vcera-' + hra }), { mini: true, viac: 'text' })) };
}

/** /embed/<hra>/: iframe widget (noindex) with a link back. */
export function embedHtml(hra: string) {
	const p = posledne(hra), n = esc(HRY[hra].nazov);
	return `<!doctype html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>${n} výsledky</title><style>body{margin:0;font:14px/1.4 system-ui,sans-serif;color:#16120e;background:#fff}.w{border:2px solid #16120e;border-radius:12px;padding:12px;margin:2px}h1{font-size:16px;margin:0 0 2px}time{color:#6a625a;font-size:12px}.r{margin:8px 0}.r i{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#ffd23f;border:2px solid #16120e;font-style:normal;font-weight:700;margin:2px}.r i.d{background:#e53740;color:#fff}.r b{margin:0 2px}small{color:#6a625a}.j{margin:6px 0}.j b{display:inline-block;padding:2px 6px;background:#16120e;color:#ffd23f;border-radius:4px;margin-right:2px}a{color:#a31d2a;font-weight:600}.f{font-size:12px;margin-top:8px}</style></head><body><div class="w">`
		+ `<h1>${n} výsledky</h1><time datetime="${p.datum}">${esc(lotWords(p.datum))}</time>`
		+ p.tahy.map((t) => `<div class="r">${p.tahy.length > 1 ? `<small>${esc(t.nazov)}</small> ` : ''}${t.cisla.slice(0, 20).map((c) => `<i>${c}</i>`).join('')}${t.doplnkove.length ? '<b>+</b>' + t.doplnkove.map((c) => `<i class="d">${c}</i>`).join('') : ''}</div>`).join('')
		+ (p.joker ? `<div class="j">Joker ${[...p.joker].map((c) => `<b>${c}</b>`).join('')}</div>` : '') + (p.jackpot ? `<div class="j">Jackpot: <strong>${esc(jack(p.jackpot))}</strong></div>` : '')
		+ `<div class="f"><a href="${url(`/${hra}/`)}" target="_top">Archív a štatistika na Spiny.sk →</a></div></div></body></html>`;
}
const frame = (hra: string) => `<iframe src="${url(`/embed/${hra}/`)}" width="100%" height="250" style="border:0;max-width:460px" loading="lazy" title="${esc(HRY[hra].nazov)} výsledky"></iframe>`;
export const csvPath = (hra: string) => `/wp-content/uploads/loterie-data/${hra}.csv`;

export const widgetPage = (): Virtual => ({
	path: '/vysledky-loterii/widget/', crumbs: [], t: 'Widget výsledkov lotérií TIPOS na váš web | Spiny.sk',
	d: 'Zadarmo vložiteľný widget s posledným žrebovaním Loto, Eurojackpot, Euromilióny, Keno 10 a ďalších hier TIPOS. Stačí skopírovať kód na váš web.',
	html: obal('Pre webmasterov a blogerov', 'Widget <span>výsledkov lotérií TIPOS</span> na váš web',
		'<p>Potrebuješ na webe aktuálne výsledky Lota, Eurojackpotu alebo Kena? Skopíruj kód nižšie. Widget je zadarmo, ukáže vždy posledné žrebovanie a aktualizuje sa sám po každom žrebovaní TIPOS. Jedinou podmienkou je ponechať odkaz so zdrojom pod widgetom.</p><p>Čísla preberáme z oficiálnych výsledkov TIPOS. Pred výplatou si tiket vždy over priamo v TIPOS. Hráčom pod 18 rokov hazardné hry nepatria.</p>'
		+ KLUCE.map((k) => `<h2>${esc(HRY[k].nazov)}</h2>${frame(k)}<p><strong>Kód na vloženie:</strong></p><textarea readonly rows="5" style="width:100%;font:12px/1.4 monospace" onclick="this.select()">${esc(`${frame(k)}\n<p style="font-size:12px;margin:4px 0 0">Zdroj: <a href="${url(`/${k}/`)}">${esc(HRY[k].nazov)} výsledky na Spiny.sk</a></p>`)}</textarea>`).join('')
		+ `<h2>Potrebuješ celé dáta?</h2><p>Históriu žrebovaní nájdeš ako <a href="${url('/vysledky-loterii/data/')}">CSV na stiahnutie</a>. Výsledky všetkých hier sú na stránke <a href="${url('/vysledky-loterii/')}">výsledky lotérií</a>.</p>`),
});
export const dataPage = (): Virtual => {
	const rok = TODAY.y, path = '/vysledky-loterii/data/';
	return { path, crumbs: [], t: `Výsledky lotérií TIPOS v CSV: dáta 2022–${rok} | Spiny.sk`,
		d: 'Stiahni si históriu žrebovaní Loto, Loto 5 z 35, Eurojackpot, Euromilióny, Keno 10, Extra výplata a Všetko alebo nič ako CSV. Zdroj: oficiálne výsledky TIPOS.',
		ld: [{ '@context': 'https://schema.org', '@type': 'Dataset', name: `Výsledky číselných lotérií TIPOS 2022–${rok}`, description: 'História žrebovaní Loto, Loto 5 z 35, Eurojackpot, Euromilióny, Keno 10, Extra výplata a Všetko alebo nič: dátum, vyžrebované čísla, Joker, jackpot, najvyššia výhra.',
			url: url(path), inLanguage: 'sk', temporalCoverage: '2022-01-01/..', creator: { '@type': 'Organization', name: 'Spiny.sk', url: url('/') }, isBasedOn: 'https://www.tipos.sk/',
			distribution: KLUCE.map((k) => ({ '@type': 'DataDownload', encodingFormat: 'text/csv', name: `${HRY[k].nazov} (CSV)`, contentUrl: url(csvPath(k)) })), isAccessibleForFree: true }],
		html: obal('Otvorené dáta', 'Výsledky lotérií TIPOS <span>ako CSV</span>',
			'<p>História žrebovaní číselných lotérií TIPOS od januára 2022 vo formáte CSV: dátum, vyžrebované čísla, doplnkové čísla, Joker, jackpot a najvyššia výhra. Údaje vychádzajú z oficiálnych výsledkov TIPOS, aktualizujeme ich raz týždenne. Pri použití v článku, práci alebo na webe uveď zdroj a odkaz na túto stránku.</p>'
			+ table(['Hra', 'Súbor', 'Výsledky'], KLUCE.map((k) => [esc(HRY[k].nazov), `<a href="${url(csvPath(k))}" download>${k}.csv</a>`, `<a href="${url(`/${k}/`)}">aktuálne výsledky</a>`]))
			+ '<h2>Čo je v súbore</h2><ul><li><strong>datum</strong>: dátum žrebovania (RRRR-MM-DD)</li><li><strong>tah</strong>: názov ťahu (pri hrách s viac ťahmi)</li><li><strong>cisla</strong>: vyžrebované čísla oddelené medzerou</li><li><strong>doplnkove</strong>: doplnkové čísla (napr. euro čísla pri Eurojackpote)</li><li><strong>joker</strong>: číslo Jokera</li><li><strong>jackpot</strong> a <strong>najvyssia_vyhra</strong>: podľa TIPOS, v eurách</li></ul>'
			+ `<h2>Ako s dátami pracovať</h2><p>Príklady, čo sa z nich dá spočítať, nájdeš v našich článkoch o štatistike: <a href="${url('/najcastejsie-tiahnute-cisla-loto-5-z-35/')}">Loto 5 z 35</a>, <a href="${url('/najcastejsie-cisla-eurojackpot/')}">Eurojackpot</a> a <a href="${url('/statistika-loto-6-z-49-najcastejsie-cisla/')}">Loto 6 z 49</a>. Výsledky na vloženie do webu pomôže zobraziť <a href="${url('/vysledky-loterii/widget/')}">widget</a>. Pamätaj: žrebovania sú navzájom nezávislé, z histórie sa budúce čísla predpovedať nedajú.</p>`) };
};
export const virtualPages = (): Virtual[] => [widgetPage(), dataPage(), ...KLUCE.flatMap((h) => vceraPage(h) ?? []), ...KLUCE.flatMap((h) => dniOkna(h).map((_, i) => denPage(h, i)))];

// Ticket check form; main.js compares the numbers with the data attributes.
const OVER: Record<string, object & { nazov: string }> = {
	loto: { nazov: 'Loto', hlavne: 6, z: 49, dod: 0, dod_hl: 1 }, 'loto-5-z-35': { nazov: 'Loto 5 z 35', hlavne: 5, z: 35, dod: 0 },
	eurojackpot: { nazov: 'Eurojackpot', hlavne: 5, z: 50, dod: 2, dod_z: 12, dod_nazov: 'Euro čísla' }, euromiliony: { nazov: 'Euromilióny', hlavne: 7, z: 33, dod: 1, dod_z: 6, dod_nazov: 'Dodatkové číslo' },
	'extra-vyplata': { nazov: 'Extra výplata', hlavne: 6, z: 27, dod: 1, dod_z: 7, dod_nazov: 'Dodatkové číslo' }, 'vsetko-alebo-nic': { nazov: 'Všetko alebo nič', hlavne: 11, z: 22, dod: 0 }, 'keno-10': { nazov: 'Keno 10', hlavne: 10, z: 80, dod: 0, min: 1 },
};
export const overenieHtml = (hra: string) => (OVER[hra] && posledne(hra)
	? `<section class="sp-overenie" id="ov-${hra}" data-hra="${hra}" data-cfg="${esc(JSON.stringify(OVER[hra]))}" data-ziebr="${esc(JSON.stringify(archiv(hra).slice(0, 9).map((z) => ({ datum: z.datum, tahy: z.tahy.map((t) => ({ nazov: t.nazov, cisla: t.cisla, dod: t.doplnkove })) }))))}"><h2>Overenie tipu: ${esc(OVER[hra].nazov)}</h2><p class="sp-overenie__uvod">Zadaj čísla zo svojho tiketu a porovnáme ich s posledným žrebovaním a s archívom, ktorý na Spiny.sk vedieme. Overenie je orientačné; výhru a jej výšku potvrdzuje len TIPOS.</p><form class="sp-overenie__form" novalidate><div class="sp-overenie__polia"></div><button type="submit" class="sp-btn">Skontrolovať tip</button></form><div class="sp-overenie__vysl" aria-live="polite"></div></section>` : '');

/** Home page strip. */
export const lotkyHtml = () => KLUCE.filter(posledne).map((k) => `<a class="sp-lotka" href="${url(`/${k}/`)}"><b>${esc(HRY[k].nazov)}</b><small>${esc(lotWords(posledne(k).datum, false))}</small><span>${gule(posledne(k).tahy[0].cisla.slice(0, 7), 'sp-gula--mala')}</span></a>`).join('');
