import type { APIRoute } from 'astro';
import { indexXml, mapXml, maps } from '../lib/sitemaps';
export const getStaticPaths = () => ['sitemap_index', ...Object.keys(maps)].map((map) => ({ params: { map } }));
export const GET: APIRoute = ({ params }) => new Response(params.map === 'sitemap_index' ? indexXml() : mapXml(params.map!));
