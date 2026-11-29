# Richard's World

The site has three pages, built with Vite as a multi-page app:

- `/`: a dark, professional welcome page (`index.html`) with two paths
- `/acting/`: the acting portfolio (`acting/index.html`, styles in `src/pro/acting.css`). Edit the placeholder text in place.
- `/world/`: **Richard's World**, the software portfolio (`world/index.html`, code in `src/world/`).

The welcome and acting pages share `src/pro/base.css` (dark palette, Cormorant Garamond + Inter).

## Deploying (Netlify)

It's one Netlify site with three domains. `netlify.toml` holds the build settings and the routing:

| Domain | Serves |
| --- | --- |
| `wilsonrichard.com` | `dist/` (welcome page) |
| `acting.wilsonrichard.com` | `dist/acting/` |
| `dev.wilsonrichard.com` | `dist/world/` |

`wilsonrichard.com/acting/` and `/world/` 301 to their subdomains, and `www` 301s to the main domain.
In the HTML, links between pages stay plain paths (`/`, `/acting/`, `/world/`) so `npm run dev` works.
The `site-links` plugin in `vite.config.js` turns them into absolute URLs in the production build,
so links in `npm run preview` point at the live domains.

## Richard's World

Each section is a "level" on a tiny pixel planet, built with Three.js. Hover a level in the left menu and the globe spins to its landmark.
Click to open that level's panel.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # all three pages to dist/ (deploy anywhere: Netlify, Vercel, GitHub Pages…)
npm run preview  # serve the production build locally
```

## Make it yours

| What | Where |
| --- | --- |
| Section text, links, level names, landmark positions | `src/world/content.js` |
| Landmark models (cottage, castle, peak, wizard tower, lighthouse) | `src/world/voxels.js` |
| Terrain: size, tile count, colors, sea level, paths | `src/world/planet.js` |
| Pixel size, spin speed, camera / focus feel | top of `src/world/main.js` |
| Colors, fonts, menu and panel styling | `src/world/style.css` |

Each section in `content.js` has a `lat`/`lon` (where its landmark sits), a `landmark`
type, and an `html` string for the panel. Paths between levels and the islands that
landmarks sit on are generated automatically from those coordinates.

To add a new section, add an entry to `sections` and pick a landmark from the
`LANDMARKS` export in `voxels.js`, or build a new one out of boxes.

## How the pixel look works

- **Planet:** a cube-sphere. The 6 cube faces × 20×20 tiles are each extruded into a
  column with stepped heights. You get green-topped dirt blocks, sand beaches,
  checkered water, and stone/snow peaks. Terrain comes from seeded noise, so it
  looks the same on every load. Change `seed` in `main.js` for a different world.
- **Pixelation:** the scene renders at 1/3 resolution (`PIXEL_SIZE`) and is upscaled
  with `image-rendering: pixelated`. There's no antialiasing.
- **Deep links:** `/world/#projects` (live: `dev.wilsonrichard.com/#projects`) opens straight to that level.
- **Debug:** `?snap` skips all easing, which is handy for screenshots.
