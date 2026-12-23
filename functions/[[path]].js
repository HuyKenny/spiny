// Draw pages leave the site after 30-45 draws: send old addresses to the archive of the game.
// public/_routes.json limits this function to /<game>-vysledky/*, everything else is served as a static file.
export async function onRequest({ request, env }) {
	const r = await env.ASSETS.fetch(request);
	if (r.status !== 404) return r;
	const m = new URL(request.url).pathname.match(/^\/([a-z0-9-]+)-vysledky\//);
	return m ? Response.redirect(new URL(`/${m[1]}-vysledky-archiv/`, request.url), 301) : r;
}
