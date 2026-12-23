// SEO head: same tags and JSON-LD graph the site had with Rank Math.
import type { Doc } from './data';
import type { Virtual } from './loterie';
import { HRY, hubMeta, loteriaMeta, zmenene } from './loterie';
import { suhrn, vsetko } from './akcie';
import { dateWords, dmy, esc, json, strip, url } from './wp';

export interface Meta { t: string; d: string }
/** Pages with daily data carry the date, the number of offers or the last draw in title and description. */
export function meta(doc: Doc): Meta {
	if (doc.path === '/') return { t: `Casino bonusy dnes: ${suhrn.akcii} akcií a free spiny | Spiny.sk`, d: `Casino bonusy dnes (${dmy()}): ${suhrn.akcii} akcií v ${suhrn.partnerov} slovenských casínach s licenciou. Bonus za registráciu, bez vkladu aj za vklad, s podmienkami.` };
	if (doc.slug === 'free-spiny-dnes') return { t: `Free spiny dnes ${dateWords()}: ${vsetko.akcii} akcií, ${vsetko.casin} casín`, d: `Free spiny dnes ${dmy()}: ${vsetko.akcii} akcií v ${vsetko.casin} slovenských casínach. Tipsport, Kajot, Fortuna, Niké, SYNOTtip, DOXXbet a ďalšie s podmienkou a hodnotou spinu.` };
	if (doc.slug === 'vysledky-loterii') return hubMeta();
	return (doc.type === 'page' && HRY[doc.slug] && loteriaMeta(doc.slug)) || { t: doc.seo_title, d: doc.description };
}

const ORG = { '@type': 'Organization', '@id': url('/#organization'), name: 'Spiny', url: url(''), logo: { '@type': 'ImageObject', '@id': url('/#logo'), url: url('/wp-content/uploads/2024/12/cropped-spiny-e1735575060892-150x150.png'), contentUrl: url('/wp-content/uploads/2024/12/cropped-spiny-e1735575060892-150x150.png'), caption: 'Spiny', inLanguage: 'sk-SK' } };
const SITE = { '@type': 'WebSite', '@id': url('/#website'), url: url(''), name: 'Spiny', publisher: { '@id': url('/#organization') }, inLanguage: 'sk-SK' };
const AVATAR = 'https://secure.gravatar.com/avatar/6a5e9ac91e9f393637dfe2e802445064ef67cca3118aa6633817a450db131ca0?s=96&d=mm&r=g';
const PERSON = { '@type': 'Person', '@id': url('/author/admin/'), name: 'Jan', url: url('/author/admin/'), image: { '@type': 'ImageObject', '@id': AVATAR, url: AVATAR, caption: 'Jan', inLanguage: 'sk-SK' }, sameAs: [url('')], worksFor: { '@id': url('/#organization') } };
const script = (o: unknown) => `<script type="application/ld+json">${json(o)}</script>`;
const crumbLd = (c: [string, string][]) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: c.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(p) })) });

function tags(path: string, m: Meta, o: { type?: string; noindex?: boolean; before?: [string, string][]; after?: [string, string][]; image?: Doc['image']; labels?: [string, string][] }) {
	const img = o.image ? url(o.image.src) : '';
	const props: [string, string][] = [['og:locale', 'sk_SK'], ['og:type', o.type ?? 'article'], ['og:title', m.t], ['og:description', m.d], ['og:url', url(path)], ['og:site_name', 'Spiny'], ...(o.before ?? []),
		...(o.image ? ([['og:image', img], ['og:image:secure_url', img], ['og:image:width', String(o.image.w)], ['og:image:height', String(o.image.h)], ['og:image:alt', o.image.alt], ['og:image:type', o.image.type]] as [string, string][]) : []), ...(o.after ?? [])];
	const names: [string, string][] = [['twitter:card', 'summary_large_image'], ['twitter:title', m.t], ['twitter:description', m.d], ...(img ? ([['twitter:image', img]] as [string, string][]) : []), ...(o.labels ?? []).flatMap(([l, v], i) => [[`twitter:label${i + 1}`, l], [`twitter:data${i + 1}`, v]] as [string, string][])];
	return [`<title>${esc(m.t)}</title>`, `<meta name="description" content="${esc(m.d)}">`, `<meta name="robots" content="${o.noindex ? 'noindex, follow' : 'index, follow, max-snippet:-1, max-video-preview:-1, max-image-preview:large'}">`,
		...(o.noindex ? [] : [`<link rel="canonical" href="${url(path)}">`]), ...props.map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`), ...names.map(([k, v]) => `<meta name="${k}" content="${esc(v)}">`)].join('\n');
}

export function docHead(d: Doc) {
	const doc = { ...d, modified: zmenene(d.path === '/' ? '' : d.slug, d.modified) };
	const m = meta(doc), post = doc.type === 'post', home = doc.path === '/', changed = doc.modified !== doc.date;
	const upd: [string, string][] = changed ? [['og:updated_time', doc.modified]] : [];
	const art = doc.type === 'page' || post;
	const head = tags(doc.path, m, { type: home ? 'website' : 'article', noindex: doc.noindex, image: home ? undefined : doc.image,
		before: [...(post ? [['article:section', doc.section!] as [string, string]] : []), ...upd],
		after: art ? [['article:published_time', doc.date], ...(changed ? [['article:modified_time', doc.modified] as [string, string]] : [])] : [],
		labels: art && doc.read ? [...(post || home ? [['Napísané', 'Jan'] as [string, string]] : []), ['Čas na čítanie', doc.read]] : [] });
	if (!art) return head + '\n' + script(crumbLd([['Domov', '/'], doc.type === 'casino' ? ['Casína', '/casina/'] : ['Automaty zdarma', '/automaty-zdarma/'], [strip(doc.title), doc.path]]));
	const page = url(doc.path) + '#webpage', img = doc.image && { '@type': 'ImageObject', '@id': url(doc.image.src), url: url(doc.image.src), ...(home ? {} : { width: String(doc.image.w), height: String(doc.image.h), caption: doc.image.alt }), inLanguage: 'sk-SK' };
	const ref = img && { '@id': img['@id'] };
	const graph = [ORG, SITE, ...(img ? [img] : []),
		{ '@type': 'WebPage', '@id': page, url: url(doc.path), name: m.t, datePublished: doc.date, dateModified: doc.modified, ...(home ? { about: { '@id': ORG['@id'] } } : {}), isPartOf: { '@id': SITE['@id'] }, ...(ref ? { primaryImageOfPage: ref } : {}), inLanguage: 'sk-SK' }, PERSON,
		{ '@type': post ? 'BlogPosting' : 'Article', headline: m.t, ...(doc.keywords ? { keywords: doc.keywords } : {}), datePublished: doc.date, dateModified: doc.modified, ...(post ? { articleSection: doc.section } : {}), author: { '@id': PERSON['@id'], name: 'Jan' }, publisher: { '@id': ORG['@id'] }, description: m.d, name: m.t, '@id': url(doc.path) + '#richSnippet', isPartOf: { '@id': page }, ...(ref ? { image: ref } : {}), inLanguage: 'sk-SK', mainEntityOfPage: { '@id': page } }];
	return [head, script({ '@context': 'https://schema.org', '@graph': graph }),
		home ? '<link rel="alternate" hreflang="sk-SK" href="https://spiny.sk/">\n<link rel="alternate" hreflang="cs-CZ" href="https://spinydnes.cz/">\n<link rel="alternate" hreflang="x-default" href="https://spinydnes.cz/">'
			: script(crumbLd([['Domov', '/'], ...(doc.section === 'Blog' ? [['Blog', '/blog/'] as [string, string]] : []), [strip(doc.title), doc.path]]))].join('\n');
}
export const virtualHead = (v: Virtual) => [tags(v.path, v, { type: 'website' }), script({ '@context': 'https://schema.org', '@graph': [ORG, SITE, { '@type': 'CollectionPage', '@id': url(v.path) + '#webpage', url: url(v.path), name: v.t, isPartOf: { '@id': SITE['@id'] }, inLanguage: 'sk-SK' }] }),
	...(v.crumbs.length ? [script(crumbLd(v.crumbs))] : []), ...(v.ld ?? []).map(script)].join('\n');
