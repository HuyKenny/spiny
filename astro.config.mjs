// @ts-check
import { defineConfig } from 'astro/config';
import { inlineCss } from './scripts/inline-css.mjs';

// Static build → Cloudflare Pages ($0). Every old WordPress URL ends with "/" — keep it.
export default defineConfig({
	site: 'https://spiny.sk',
	output: 'static',
	trailingSlash: 'always',
	build: { format: 'directory', inlineStylesheets: 'never', concurrency: 4 },
	compressHTML: false,
	prefetch: false,
	devToolbar: { enabled: false },
	integrations: [{ name: 'inline-css', hooks: { 'astro:build:done': ({ logger }) => { logger.info(inlineCss()); } } }],
});
