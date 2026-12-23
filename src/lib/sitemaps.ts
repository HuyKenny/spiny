import { casino, hry, pages, posts, type Doc } from './data';
import { KLUCE, denPath, dniOkna, zmenene } from './loterie';
import { NOW, esc, url } from './wp';

const utc = (s: string) => new Date(s).toISOString().replace('.000Z', '+00:00');
const doc = (list: Doc[]) => list.filter((d) => !d.noindex).map((d) => ({ ...d, modified: zmenene(d.path === '/' ? '' : d.slug, d.modified) })).sort((a, b) => Number(b.path === '/') - Number(a.path === '/') || Date.parse(b.modified) - Date.parse(a.modified))
	.map((d) => ({ loc: d.path, lastmod: utc(d.modified), images: d.sitemap_images ?? [] }));
// Same file names as the WordPress sitemaps, so Search Console keeps its history.
export const maps: Record<string, { loc: string; lastmod?: string; images?: string[] }[]> = {
	'post-sitemap': doc(posts), 'page-sitemap': doc(pages), 'casino-sitemap': doc(casino), 'sp_hra-sitemap': doc(hry),
	'sitemap-loterie': [{ loc: '/vysledky-loterii/widget/' }, { loc: '/vysledky-loterii/data/' }, ...KLUCE.flatMap((k) => dniOkna(k).map((z) => ({ loc: denPath(k, z.datum), lastmod: z.datum })))],
};
const X = '<?xml version="1.0" encoding="UTF-8"?>\n';
export const mapXml = (name: string) => X + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
	+ maps[name].map((u) => `<url><loc>${url(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}${(u.images ?? []).map((i) => `<image:image><image:loc>${esc(url(i))}</image:loc></image:image>`).join('')}</url>\n`).join('') + '</urlset>\n';
export const indexXml = () => X + '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
	+ Object.entries(maps).map(([n, l]) => `<sitemap><loc>${url(`/${n}.xml`)}</loc><lastmod>${n === 'sitemap-loterie' ? utc(new Date(NOW * 1000).toISOString().slice(0, 19) + 'Z') : l.map((u) => u.lastmod!).sort().at(-1)}</lastmod></sitemap>\n`).join('') + '</sitemapindex>\n';
