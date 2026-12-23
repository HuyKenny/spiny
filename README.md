# spiny.sk

Static site (Astro 7) on Cloudflare Pages: free spins and bonuses of licensed Slovak casinos, demo slots, TIPOS lottery results. Moved 1:1 from WordPress in December 2026.

| What | Where |
|---|---|
| Pages, articles, casino reviews, demo slots | `src/data/{pages,posts,casino,hry}/<slug>.json` (HTML with `{{shortcode}}` markers + SEO fields + dates) |
| Live offers | `data/akcie.json` (written by the importer, 7× a day) |
| Lottery results, statistics, history since 2022 | `data/loterie.json`, `data/loterie-stat.json`, `data/historia/<game>-<year>.json` |
| Affiliate links `/tipsport`, `/crs`… | `src/data/affiliate.json` → `public/_redirects` (generated, 307) |
| Old addresses | `src/data/redirects.json`; expired draw pages → archive in `functions/[[path]].js` |
| Partners, menu, FAQ, internal link clusters | `src/lib/partneri.ts`, `src/data/{menu,home-faq,zhluky}.json` |
| Templates | `src/components`, `src/layouts/Base.astro`, render helpers `src/lib/*.ts` |
| Styles, script | `src/styles/*.css`, `src/client/main.js` (joined and versioned by `scripts/build-static.mjs`) |
| Speed | `scripts/inline-css.mjs` puts only the rules a page uses into its HTML (runs inside `astro build`), `fonts.css` = Slovak subset + full files as a fallback, analytics starts after load, links are prerendered except affiliate redirects (`Base.astro`) |

- Titles of the homepage, `/free-spiny-dnes/`, lottery pages and draw pages are computed at build time (`src/lib/head.ts`, `src/lib/loterie.ts`).
- An offer that ends between two builds is hidden in the browser (`data-do`).
- `modified` feeds JSON-LD and sitemap `lastmod`. Change it only when the content really changed.
- Secrets (GitHub Actions): `SLOTSLAUNCH_TOKEN`, `SPINY_PREVADZKOVATEL` (operator's name, address, ID as JSON), `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. The repository is public: no credentials or personal data.

## Commands

```
npm run build                              # needs SLOTSLAUNCH_TOKEN and SPINY_PREVADZKOVATEL
node scripts/serve.mjs 8765                # dist/ with redirects
node scripts/test-browser.cjs [base]       # consent, menu, filters, demo, ticket check, links
python3 scripts/check-parity.py            # against the WordPress snapshot (local backup only)
gh workflow run build.yml -f mode=quick    # fast deploy of a small fix
gh workflow run build.yml -f mode=historia # lottery history + statistics + CSV
```
