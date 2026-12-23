import type { APIRoute } from 'astro';
import { KLUCE, embedHtml, posledne } from '../../../lib/loterie';
export const getStaticPaths = () => KLUCE.filter(posledne).map((hra) => ({ params: { hra } }));
export const GET: APIRoute = ({ params }) => new Response(embedHtml(params.hra!), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
