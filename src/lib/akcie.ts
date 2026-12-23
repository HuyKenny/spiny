import state from '../../data/akcie.json';
import { partneri } from './partneri';
import { NOW, parts } from './wp';

export interface Akcia { hash: string; partner: string; suma: string; typ: string; nazov: string; druh: string; podmienky: string; hodnota_spinu: string; detaily: Record<string, string>; plati_do_text: string; plati_do_ts: number | null; plati_od_ts: number | null; opakovanie: string; first_seen: number; stav: string }

export const cislo = (s: unknown) => Number(String(s ?? '').split('-')[0].replace(/\D/g, '')) || 0;
const active = (state.akcie as unknown as Akcia[]).filter((a) => a.stav === 'aktivna' && partneri[a.partner]);

/** Offers valid right now: ending first, then by the number of spins. The only source of truth for "today". */
const all = active
	.filter((a) => (a.plati_do_ts === null || a.plati_do_ts >= NOW) && (a.plati_od_ts === null || a.plati_od_ts <= NOW))
	.sort((x, y) => {
		const [kx, ky] = [x.plati_do_ts ?? Infinity, y.plati_do_ts ?? Infinity];
		const den = (k: number) => (k === Infinity ? 'x' : parts(k).ymd);
		return den(kx) !== den(ky) ? kx - ky : cislo(y.suma) - cislo(x.suma);
	});
export const platne = (partner?: string | null, druh?: string | null) => all.filter((a) => (!partner || a.partner === partner) && (!druh || a.druh === druh));

/** Announced offers that start within `dni` days. */
export const buduce = (partner?: string | null, dni = 8) =>
	active
		.filter((a) => (!partner || a.partner === partner) && a.plati_od_ts !== null && a.plati_od_ts > NOW && a.plati_od_ts <= NOW + dni * 86400 && !(a.plati_do_ts !== null && a.plati_do_ts < NOW))
		.sort((x, y) => x.plati_od_ts! - y.plati_od_ts!);

export const suhrn = {
	akcii: all.length,
	spinov: all.reduce((n, a) => (/SPIN/i.test(a.typ) ? n + cislo(a.suma.split('-').at(-1)) : n), 0),
	partnerov: new Set(all.map((a) => a.partner)).size,
	import: state.stav.cas_ts,
};
export const tyzden = state.tyzden as Record<string, { partner: string; akcia: string; bonus: string }[]>;
export const ostatne = state.ostatne as unknown as (Akcia & { casino: string; strana: string })[];
/** Offers of casinos we do not work with that are valid now. */
export const ostatnePlatne = ostatne.filter((a) => !a.plati_do_ts || Number(a.plati_do_ts) > NOW);
/** Everything on /free-spiny-dnes/: partners and other licensed casinos. */
export const vsetko = { akcii: all.length + ostatnePlatne.length, casin: suhrn.partnerov + new Set(ostatnePlatne.map((a) => a.casino)).size };
export const registracne = Object.fromEntries(Object.entries(partneri).map(([k, p]) => {
	const r = (state.registracne as { partner: string; vstupny: string; spiny: string }[]).filter((x) => x.partner === k).at(-1);
	return [k, r ? { vstupny: r.vstupny, spiny: r.spiny } : p.reg];
}));
