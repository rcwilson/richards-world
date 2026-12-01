# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A personal site built as a Vite **multi-page app** (plain JS/CSS, no framework, no TypeScript). The entries are listed in `vite.config.js`, so a new HTML page must be added there too or it won't be built.

| Path (dev) | Live domain | Page | Look | Code |
| --- | --- | --- | --- | --- |
| `/` | `wilsonrichard.com` | Welcome page with two paths | dark, professional | `index.html`, `src/pro/landing.css` |
| `/acting/` | `acting.wilsonrichard.com` | Acting portfolio | sleek, dark, editorial | `acting/index.html`, `src/pro/acting.css` |
| `/world/` | `dev.wilsonrichard.com` | Richard's World (software portfolio) | playful, retro pixel game | `world/index.html`, `src/world/` |

Deployment is one Netlify site with all three domains attached. `netlify.toml` rewrites each subdomain to its folder in `dist/`. Write links between pages as plain paths (`href="/"`, `"/acting/"`, `"/world/"`, optionally with a `#hash`). The `site-links` plugin in `vite.config.js` swaps them for the absolute domain URLs in the production build only. Never hardcode a page link as `/` inside acting or world without that plugin: on a subdomain, `/` is that subdomain's own home page. Shared files (`/assets/*`, `/favicon.svg`) live at the root, and the non-forced subdomain rules let them through.

The two looks are deliberately kept apart. The welcome and acting pages share `src/pro/base.css` (color tokens, Cormorant Garamond + Inter) and use no JS. Richard's World has its own `src/world/style.css` (Press Start 2P / VT323 fonts, pixel borders). Don't share styles across that line. The one exception is the Richard's World card on the welcome page, which borrows pixel type and stars as a teaser. The acting page is static HTML so its content is crawlable. Its placeholder text is edited in place, and headshot and resume files go in `public/acting/`.

Richard's World is a tiny voxel "pixel planet" (Three.js). Each portfolio section is a "level" with a landmark on the globe. Hovering a level in the left menu spins the globe to it. Clicking opens a side panel with that section's HTML. The rest of this file describes it.

## Commands

```bash
npm install
npm run dev      # Vite dev server at http://localhost:5173
npm run build    # all pages to dist/
npm run preview  # serve the production build
```

There is no test suite, linter or formatter configured.

Debug URL flags: `?snap` turns off all easing and the intro animation, which helps with screenshots. `/world/#<section-id>` (e.g. `/world/#projects`) deep-links to an open panel.

## Richard's World architecture (`src/world/`)

Data flows one way: `content.js` → `main.js`, which hands landmark directions to `planet.js` and builds the models from `voxels.js`.

- **`content.js`**: the `sections` array is the single source of truth for levels: `id` (used for the URL hash), `level` label, `label`, `lat`/`lon` in degrees, `landmark` key, and an `html` string that gets injected into the panel with `innerHTML`. Adding an entry here adds a menu button, a landmark, an island and a path automatically.
- **`planet.js`** `buildPlanet({ spots, seed })`: a cube-sphere with 6 faces × `N`×`N` tiles. Each tile is extruded into a column whose height step comes from **quantiles** of fbm noise, so land/sea proportions stay the same for every seed. The landmark `spots` then override the terrain: a flat plateau within `SPOT_FLAT` and guaranteed land within `SPOT_ISLAND`. Paths are slerped between consecutive spots in a **closed loop** (the last section connects back to the first), and water tiles on a path become bridges. It returns one merged non-indexed mesh (flat per-face normals, vertex colors) plus `tileAt`/`radiusAt` lookups and a list of `decorations` (tree/pine/rock/flower spots) that `main.js` fills with props.
- **`voxels.js`**: every model is made of boxes `[x, y, z, w, h, d, color]` where **y is the bottom** of the box, merged into one mesh by `voxelMesh`. Landmark builders return a Group that must set `userData.height` (used for the bouncing arrow and the speech-bubble position) and may set `userData.update(t)` for per-frame animation. Register new landmarks in the `LANDMARKS` export.
- **`main.js`**: scene setup, UI wiring, state and the render loop. Tunables are at the top. Key details:
  - Scene graph: `scene > root > world`. `world` rotates (the planet and everything on it). `root` slides sideways so the planet stays centered in the gap between the nav and the panel when the panel is open on wide screens. Clouds sit on their own layer inside `world`, so they turn with the planet, and that layer's extra spin makes them drift relative to the ground.
  - `orientOnSurface` places objects with local +Y along the surface normal and +Z pointing "south", so landmark fronts face the camera once they are focused.
  - State is `active` (globe turned to it), `hovered` (3D raycast hit, only counted when `isFacing`) and `openIndex` (panel open). Rotation, zoom and lift ease exponentially toward `target` values every frame.
  - Pixelation: the renderer draws at `1/PIXEL_SIZE` resolution with antialiasing off, and CSS (`image-rendering: pixelated`) upscales the canvas.
- **`noise.js`**: seeded value noise/fbm and `mulberry32`. Everything is deterministic: the terrain seed is the `seed` passed to `buildPlanet` in `main.js`, and props, clouds and stars use a separate `mulberry32(2024)` rng. Changing the order of `rng()` calls changes how the world looks.
- **`world/index.html`**: static DOM shell (canvas, nav `ul` filled from JS, bubble, panel, HUD). The fonts (Press Start 2P, VT323) load from Google Fonts. `body.preload` is removed after two frames so CSS transitions don't run on first load.

## Design

Design intent and visual rules for both looks live in DESIGN.md. Follow it for any visual or copy change:

@DESIGN.md
