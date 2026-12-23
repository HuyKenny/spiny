// Content files: src/data/{pages,posts,casino,hry}/<slug>.json. `html` holds WordPress-rendered HTML with {{shortcode {args}}} markers.
import { operator } from './operator';
import { NOW } from './wp';

export interface Doc {
	type: 'page' | 'post' | 'casino' | 'hra';
	slug: string; path: string; title: string; seo_title: string; description: string;
	date: string; modified: string; read?: string; noindex?: boolean;
	html: string; intro?: string;            // intro: hero text of /free-spiny-dnes/
	section?: string;                        // posts: "Blog" or "Free spiny dnes"
	keywords?: string; perex?: string; layout?: 'prose' | 'modern';
	image?: { src: string; w: number; h: number; alt: string; type: string };
	thumb?: { large: string; card: string; caption: string };
	hra?: { sl_id: string; vyrobca: string; typ: string; tagy: string[]; valce: string; rtp: string; volat: string; nahlad: string; poradie: number };
	sitemap_images?: string[];
}
const load = (m: Record<string, unknown>) => (Object.values(m) as Doc[]).filter((d) => Date.parse(d.date) / 1000 <= NOW).map((d) => ({ ...d, html: operator(d.html) }));
export const pages = load(import.meta.glob('../data/pages/*.json', { eager: true, import: 'default' }));
export const posts = load(import.meta.glob('../data/posts/*.json', { eager: true, import: 'default' })).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
export const casino = load(import.meta.glob('../data/casino/*.json', { eager: true, import: 'default' }));
export const hry = load(import.meta.glob('../data/hry/*.json', { eager: true, import: 'default' }));
export const blog = posts.filter((p) => p.section === 'Blog');
export const denne = posts.filter((p) => p.section !== 'Blog');
export const all = [...pages, ...posts, ...casino, ...hry];
export const bySlug = new Map([...pages, ...posts].map((d) => [d.slug, d]));
