// Demo slots (SlotsLaunch). The licence and its token are bound to spiny.sk; the iframe loads only after a click.
import { hry, type Doc } from './data';
import { esc, url } from './wp';
import { ikona } from './render';

const TOKEN = process.env.SLOTSLAUNCH_TOKEN ?? '';
const TAGY: Record<string, string> = { ovocne: 'Ovocné', klasicke: 'Klasické 81', video: 'Video automaty', jackpot: 'Jackpot', novinky: 'Novinky' };
const zoradene = [...hry].sort((a, b) => a.hra!.poradie - b.hra!.poradie);
export const podlaTagu = (tag?: string) => (tag ? zoradene.filter((h) => h.hra!.tagy.includes(tag)) : zoradene);
const obr = (h: Doc, attr: string) => (h.hra!.nahlad ? `<img src="${url('/wp-content/plugins/spiny-core/assets/hry/' + h.hra!.nahlad)}" alt="${esc(h.title)} – demo automat" width="300" height="200"${attr} decoding="async">` : '');

export function hryMriezka(list: Doc[], filtre = true) {
	const n = (k: string) => list.filter((h) => h.hra!.tagy.includes(k)).length;
	return (filtre ? `<div class="sp-zetony sp-zetony--hry" role="toolbar" aria-label="Filtrovať automaty"><button type="button" class="is-on" data-f="vsetko">Všetky <i>${list.length}</i></button>${Object.keys(TAGY).filter(n).map((k) => `<button type="button" data-f="tag:${k}">${TAGY[k]} <i>${n(k)}</i></button>`).join('')}</div>` : '')
		+ `<div class="sp-hry">${list.map((h) => `<a class="sp-hra" href="${url(h.path)}" data-tagy="${h.hra!.tagy.join(' ')}">${obr(h, ' loading="lazy"') || '<span class="sp-hra__bez"></span>'}<span class="sp-hra__meno">${esc(h.title)}</span><span class="sp-hra__vyr">${esc(h.hra!.vyrobca || 'Demo')}</span></a>`).join('')}</div>`;
}
export const demoHtml = (h: Doc) => (TOKEN && h.hra!.sl_id
	? `<div class="sp-demo" data-src="${esc(`https://slotslaunch.com/iframe/${h.hra!.sl_id}?token=${encodeURIComponent(TOKEN)}`)}" data-nazov="${esc(h.title)}">${obr(h, '')}<button type="button" class="sp-btn sp-demo__hraj">${ikona('spin')} Hrať demo zadarmo</button><p class="sp-demo__pozn">Demo bez registrácie a bez peňazí. 18+</p></div>` : '');
export const podobne = (h: Doc) => zoradene.filter((x) => x !== h && x.hra!.tagy.some((t) => h.hra!.tagy.includes(t))).slice(0, 8);
