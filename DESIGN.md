# DESIGN.md

The design intent for Richard's site: what each part should feel like, and the rules that keep it that way.
When a design question comes up, check here first. If the answer isn't here, decide it and write it down.

> **Status: first draft.** Anything marked **[TBD]** is a guess or an open question for Richard to settle.

---

## 1. The idea

One person, two crafts, two rooms.

The site has a quiet, confident **front door** and two doors behind it:

- **The Actor** (`/acting/`): sleek, dark, editorial. It should feel like a well-lit gallery wall.
- **Richard's World** (`/world/`): a playful, retro, game-like overworld. It should feel like the save screen of a game you loved as a kid.

The contrast is the point. Each room fully commits to its own look, and we don't blend them into a compromise.

### Audiences [TBD: confirm]

| Page | Main visitor | What they need in about 10 seconds |
| --- | --- | --- |
| Welcome `/` | Anyone with the link | Who Richard is, and which door to take |
| Acting `/acting/` | Casting directors, agents, producers | Headshot, reel, credits, how to reach representation |
| World `/world/` | Recruiters, engineers, collaborators | A sense of craft and personality, then projects, experience, contact |

---

## 2. Principles that apply everywhere

1. **Content first, chrome second.** The headshot, the reel and the planet are the stars. UI frames them and never competes with them.
2. **Commit to the room you're in.** Professional pages never borrow pixel styling, and Richard's World never goes corporate. The only exceptions are the deliberate bridges in §5.
3. **Every motion eases.** Nothing jumps. Professional pages glide, and the World moves in steps but still settles smoothly.
4. **Respect `prefers-reduced-motion`.** Both looks already handle it, and new motion must too.
5. **Readable at phone width.** Use a 16px side gutter and no horizontal scroll, and test both looks around 375px wide.
6. **Fast and static.** No frameworks, no tracking scripts, no heavy libraries on the professional pages. Three.js is the World's one big dependency.

---

## 3. Design language A: Professional (welcome page + acting)

**Feel:** dark, calm, cinematic. Lots of space, thin lines, serif display type. Restraint reads as confidence.

### Tokens (source of truth: `src/pro/base.css`)

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#0b0b0d` | page background (near-black, never pure `#000`) |
| `--bg-raised` | `#131316` | cards, contact blocks |
| `--bg-sunk` | `#08080a` | the reel frame |
| `--line` / `--line-strong` | `#26262b` / `#3a3a41` | 1px rules and borders |
| `--text` | `#ece8e1` | warm off-white body and headings |
| `--text-muted` / `--text-faint` | `#9a958c` / `#6b675f` | secondary text, labels |
| `--accent` | `#c9a96e` | muted brass, used **sparingly**: hover lines, section numbers, kickers |
| `--ease` | `cubic-bezier(0.2, 0.7, 0.2, 1)` | all transitions |

### Type

- **Display:** Cormorant Garamond, weight 400, often very large (`clamp()`), with slightly tight letter-spacing. Italic is for small flourishes such as section numbers.
- **Body / UI:** Inter 400/500.
- **Labels ("eyebrows"):** Inter 500, 11–13px, uppercase, wide tracking (0.2–0.28em), muted color.
- Use two families only. Never put the pixel fonts here, except on the welcome page's World card (§5).

### Layout

- Content max width is 1120px, with 40px gutters on desktop and 16px on mobile.
- Sections are separated by a 1px `--line` rule and generous vertical padding (around 96px desktop, 72px mobile).
- Section heads are an italic brass number plus a large serif title.
- Use square corners and no drop shadows. Depth comes from small background steps (`--bg` → `--bg-raised`) and thin lines.

### Motion

- Transitions take 0.3–0.6s with `--ease`.
- Hover states make small, physical moves: a 4px lift, an underline or rule drawing in from the left, an arrow nudging 6px.
- No parallax, scroll-jacking or autoplaying motion.

### Imagery [TBD]

- The headshot is the hero. It's 4:5, gets a very light treatment (`grayscale(0.15)`, slight contrast), and is never cropped harder than the photographer intended.
- The reel is 16:9 in a dark frame, embedded (Vimeo preferred, `dnt=1`) and never autoplayed.
- **[TBD]** Should production stills or a gallery be added? If so, keep them dark-framed and consistently cropped, with no carousels.

### Voice

- Third person or plain first person, short and declarative, like an industry bio. No exclamation marks.
- Credits follow industry format: **Project, Role, Director / Network / Company**.

### Don't

- No bright colors, gradients on text, rounded "app" buttons or emoji.
- Don't use the accent color for large areas.
- Don't add JavaScript just for effects. These pages work with no JS at all.

---

## 4. Design language B: Richard's World (`/world/`)

**Feel:** a cozy, retro overworld map, like a 16-bit level select on a tiny planet you can spin. It's playful but tidy, and the personality comes from craft, not clutter.

### Tokens (source of truth: `src/world/style.css` and the `PALETTE` in `src/world/planet.js`)

| Token | Value | Use |
| --- | --- | --- |
| `--sky-1/2/3` | `#0f0b2a` / `#2a1f5c` / `#4b2f7a` | night-sky radial background |
| `--ink` | `#14102b` | outlines, hard shadows, text on light panels |
| `--paper` | `#fff8e7` | panel background, button borders |
| `--gold` | `#ffd93b` | title, highlights, the focus arrow |
| `--red` | `#e8443a` | title shadow, open/active state |
| `--blue` | `#3b6fd8` | hover state on level buttons |
| `--green` | `#63c74d` | grass, positive accents |

Terrain colors (water, sand, grass, stone, snow, path, bridge) live in `PALETTE` and come in **checkered pairs**: two close shades that alternate per tile.

### Type

- **Pixel display:** Press Start 2P for titles, level numbers, buttons and the HUD. Keep it small (8–12px for UI, up to 44px for the title).
- **Body:** VT323 for readable panel text at about 22px.
- Font smoothing is off (`-webkit-font-smoothing: none`). Text should look crisp and blocky.

### The pixel rules

1. **Render at low resolution, upscale crisp.** The 3D scene draws at 1/`PIXEL_SIZE` (currently 3) and is scaled up with `image-rendering: pixelated`. Antialiasing stays off.
2. **Everything is boxes.** Landmarks, props, clouds and the arrow are all built from axis-aligned boxes with flat shading and vertex colors. Don't use spheres, curves or textures.
3. **Hard shadows, thick borders.** UI uses 3–4px solid borders and offset `box-shadow`s with zero blur.
4. **Stepped motion in UI.** CSS transitions use `steps()` so buttons feel like sprites, not web elements.
5. **The world is deterministic.** It's seeded, so the same planet loads every time. That makes it a place you can come back to, not a random screensaver.

### Navigation & motion

- **Hover a level and the globe turns to its landmark.** A bouncing gold arrow and a speech bubble mark it.
- **Clicking** opens the paper panel, and the planet slides so it stays visible beside the panel.
- Idle: a slow spin (`IDLE_SPIN`), cut to 25% under reduced motion. Dragging spins the planet by hand.
- The intro is a quick "pop" scale-in (ease-out-back). It plays once and never loops.

### Voice

- Game-flavored framing around real content. Kickers read like level names ("WORLD 1-2 · THE CASTLE"), and labels like stats ("CLASS: Developer", "POWER-UP: Coffee").
- **The content underneath stays professional.** Project descriptions, experience and skills are written the way a recruiter needs to read them. The game is in the framing, not in the facts.

### Adding a level

Pick a landmark that fits the section's meaning (a castle for projects, a peak for experience, a tower for skills, a lighthouse for contact, a cottage for home). Spread `lat`/`lon` so landmarks don't crowd, and give it a level number and a themed kicker. New landmarks get built from boxes in `voxels.js` and must set `userData.height`.

### Don't

- No smooth gradients on UI elements, rounded corners, blur or glassmorphism.
- No modern sans-serif fonts.
- Don't add more than about 7 levels; the planet gets crowded. **[TBD]**

---

## 5. Bridges between the rooms

These are the only places the two looks touch. They're deliberate, so keep them few.

| Where | What | Rule |
| --- | --- | --- |
| Welcome page, World card | Pixel-font title in gold with a red hard shadow, faint stars, a purple glow in the corner | It's a *teaser*. The card frame, spacing and hover still follow the professional rules. |
| World, top-right "◀ EXIT" | Pixel-styled link back to the welcome page (`wilsonrichard.com`) | Styled entirely in World language, and hidden while a panel is open. |
| Acting page footer | "Also a developer: visit Richard's World →" | A plain professional link with no pixel styling. |
| Favicon | `public/favicon.svg`, shared by all pages | **[TBD]** Should the acting pages get their own, more neutral icon? |

---

## 6. Accessibility

- Text contrast is at least WCAG AA on both looks. Watch `--text-faint` on `--bg`, and keep it to labels only.
- Every interactive element gets a visible focus style: a brass outline on professional pages, the existing color states on the World.
- The World's level menu is real `<button>`s, so keyboard and screen-reader users can reach every section without the 3D canvas.
- Images need meaningful `alt` text, and the reel iframe needs a `title`.

---

## 7. Open questions [TBD]

1. **Audiences:** are the visitors in §1 right? Is one portfolio more important than the other, and should the welcome page favor it?
2. **Name & wordmark:** is "Richard Wilson" the final display name on the professional pages? Is there a stage name?
3. **Acting photography:** how many headshots (one theatrical and one commercial?), and is a gallery wanted?
4. **Accent color:** keep the muted brass, or choose a different signature color?
5. **Domain & URLs:** settled on `wilsonrichard.com` (welcome), `acting.wilsonrichard.com` and `dev.wilsonrichard.com`. Each room has its own address, and the bridges in §5 are now links across domains.
6. **World growth:** what new levels might come (blog, talks, games)? That decides whether the planet needs more room.
