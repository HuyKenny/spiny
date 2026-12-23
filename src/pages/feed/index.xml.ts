import type { APIRoute } from 'astro';
import { posts } from '../../lib/data';
import { expand } from '../../lib/content';
import { url } from '../../lib/wp';
const cd = (s: string) => `<![CDATA[${s.replaceAll(']]>', ']]]]><![CDATA[>')}]]>`;
const t = (s: string) => new Date(s).toUTCString().replace('GMT', '+0000');
export const GET: APIRoute = () => {
	const list = posts.slice(0, 10);
	return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
<channel><title>Spiny</title><atom:link href="${url('/feed/')}" rel="self" type="application/rss+xml" /><link>${url('')}</link><description>Free spiny a bonusy pre online casína</description><lastBuildDate>${t(list.map((p) => p.modified).sort((a, b) => Date.parse(b) - Date.parse(a))[0])}</lastBuildDate><language>sk-SK</language>
${list.map((p) => `<item><title>${cd(p.title)}</title><link>${url(p.path)}</link><dc:creator>${cd('Jan')}</dc:creator><pubDate>${t(p.date)}</pubDate><category>${cd(p.section!)}</category><guid isPermaLink="false">${url(p.path)}</guid><description>${cd(p.perex ?? '')}</description><content:encoded>${cd(expand(p.html))}</content:encoded></item>`).join('\n')}
</channel></rss>
`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
