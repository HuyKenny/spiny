// Small helpers with the same output as their WordPress namesakes.
export const HOST = 'https://spiny.sk';
export const url = (p: string) => HOST + p;
/** Build time; SPINY_NOW (unix seconds) freezes it for the parity check. */
export const NOW = Math.floor(Number(process.env.SPINY_NOW) || Date.now() / 1000);

export const esc = (s: unknown) =>
	String(s ?? '')
		.replace(/&(?!(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);)/gi, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#039;');
export const strip = (h: string) => h.replace(/<(script|style)[^>]*?>[\s\S]*?<\/\1>/gi, '').replace(/<[^>]*>/g, '').trim();
export const json = (o: unknown) => JSON.stringify(o).replace(/</g, '\\u003c');
export const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Bratislava', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' });
/** Local (Bratislava) date parts of a unix timestamp. */
export function parts(ts: number) {
	const p = Object.fromEntries(fmt.formatToParts(ts * 1000).map((x) => [x.type, x.value]));
	const [y, m, d] = [Number(p.year), Number(p.month), Number(p.day)];
	const ymd = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
	return { y, m, d, ymd, wd: new Date(`${ymd}T12:00:00Z`).getUTCDay() || 7, time: `${Number(p.hour)}:${p.minute}`, day: Date.parse(`${ymd}T00:00:00Z`) / 864e5 };
}
export const TODAY = parts(NOW);
export const DAYS = ['pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota', 'nedeľa'];
const MONTHS = ['januára', 'februára', 'marca', 'apríla', 'mája', 'júna', 'júla', 'augusta', 'septembra', 'októbra', 'novembra', 'decembra'];
export const dm = (ts = NOW) => { const p = parts(ts); return `${p.d}. ${p.m}.`; };
export const dmy = (ts = NOW) => { const p = parts(ts); return `${p.d}. ${p.m}. ${p.y}`; };
export const dateWords = (ts = NOW) => { const p = parts(ts); return `${p.d}. ${MONTHS[p.m - 1]} ${p.y}`; };
/** Lottery dates are plain Y-m-d strings. */
export const lotDmy = (ymd: string) => ymd.split('-').map(Number).reverse().join('. ');
export const lotDm = (ymd: string) => lotDmy(ymd).split(' ').slice(0, 2).join(' ');
export const lotWords = (ymd: string, day = true) => {
	const [y, m, d] = ymd.split('-').map(Number);
	return (day ? DAYS[(new Date(`${ymd}T12:00:00Z`).getUTCDay() || 7) - 1] + ' ' : '') + `${d}. ${MONTHS[m - 1]} ${y}`;
};
export const cut = (s: string, max = 158) => ([...s].length > max ? [...s].slice(0, 155).join('') + '…' : s);
