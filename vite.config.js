import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Multi-page site: each entry is its own HTML page with its own look.
//   /         welcome page (dark, professional) – index.html
//   /acting/  acting portfolio (dark, professional) – acting/index.html
//   /world/   Richard's World, the pixel-planet dev portfolio – world/index.html
//
// In production each page lives on its own domain (see netlify.toml), so a
// link like href="/" on acting.wilsonrichard.com would point back at the
// acting page itself. The HTML keeps plain path links so `npm run dev` works,
// and this plugin swaps them for absolute URLs in the production build only.
const SITE_URLS = {
  '/': 'https://wilsonrichard.com/',
  '/acting/': 'https://acting.wilsonrichard.com/',
  '/world/': 'https://dev.wilsonrichard.com/',
};

function siteLinks() {
  return {
    name: 'site-links',
    apply: 'build',
    transformIndexHtml(html) {
      // Only exact page links (optionally with a #hash), never assets like /favicon.svg.
      return html.replace(/href="(\/(?:acting\/|world\/)?)(#[^"]*)?"/g, (match, path, hash = '') =>
        SITE_URLS[path] ? `href="${SITE_URLS[path]}${hash}"` : match,
      );
    },
  };
}

export default defineConfig({
  plugins: [siteLinks()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        acting: resolve(__dirname, 'acting/index.html'),
        world: resolve(__dirname, 'world/index.html'),
      },
    },
  },
});
