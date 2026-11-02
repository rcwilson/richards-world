# Richard's World

A portfolio site where each section is a "level" on a tiny pixel planet, built with
Three.js and Vite. Hover a level in the left menu and the globe spins to its landmark.
Click to open that level's panel.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/ (deploy anywhere: Netlify, Vercel, GitHub Pages…)
npm run preview  # serve the production build locally
```

## Make it yours

| What | Where |
| --- | --- |
| Section text, links, level names, landmark positions | `src/content.js` |
| Landmark models (cottage, castle, peak, wizard tower, lighthouse) | `src/voxels.js` |
| Terrain: size, tile count, colors, sea level, paths | `src/planet.js` |
| Pixel size, spin speed, camera / focus feel | top of `src/main.js` |
| Colors, fonts, menu and panel styling | `src/style.css` |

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
- **Deep links:** `/#projects` opens straight to that level.
- **Debug:** `?snap` skips all easing, which is handy for screenshots.
