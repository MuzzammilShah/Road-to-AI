# The pixel-art landing

Nothing in this folder is used by the site. It is kept for reference.

This was the landing page from the Fumadocs migration (2026-10-31) until the minimal-grid redesign on 2026-12-01. The hero (a pixel-art lofi bedroom) was the owner's own idea; the rest was adapted from the Fumadocs reference landing (commit `55decd9`, MIT — the licence header is on every ported file and in `landing/LICENSE-fumadocs.txt`). It was replaced because everything except the hero leaned on the Fumadocs design rather than the owner's minimal, modern theme.

| Path | What it is |
|---|---|
| `landing/` | The whole `components/landing/` tree as it was, verbatim. |
| `home.page.tsx` | The old `app/(home)/page.tsx` (renamed so it is clearly not a live route). |
| `home.layout.tsx` | The old `app/(home)/layout.tsx` (renamed likewise). It loaded the two landing-only fonts and set the `.landing-surface` class. |
| `LANDING.md` | The full write-up of this design (the root `LANDING.md` was rewritten for the new landing). |
| `global.css.landing-excerpt.css` | The landing-only CSS that was cut from `app/global.css`: the `.landing-surface` tokens, the pixel-room palette and keyframes, the `@theme inline` landing additions, and the `.landing-section-card` / `.landing-cards` card rules. |

## How it worked

The page (`home.page.tsx`) gathered the docs sections and rendered four parts:

- **Hero** — `landing/hero/index.tsx` + `room.tsx`: a full-bleed SVG pixel bedroom (200×90 grid) with a day/night window, a Macintosh on a desk, a bed, a bookshelf and a plant, all theme-reactive (a bright day room in light mode, a night room in dark mode). Ambient motion was pure CSS, paused off screen via `pause-offscreen.tsx`. The logo, tagline and buttons overlaid the upper-left wall.
- **Section board** — `landing/sections/`: one card per docs section (`board.tsx`), each with a small animated pixel "mechanism" (`mechanisms.tsx`, drawn with the helpers in `stage.tsx`), an entrance animation and connector cables (`engine.ts`), tied to a 120 bpm tick grid (`landing/lib/motion.ts`).
- **The computer** — `landing/start/`: a pinned, scroll-driven WebGL scene of a Bondi-blue all-in-one computer running a macOS Terminal session (a real makemore training-loss log from `data.ts`), rendered by the hand-written WebGL2 renderer in `landing/lib/mesh.ts` (no three.js) with GLSL in `scene.ts`.
- **Footer** — `landing/footer/`: a Canvas2D falling-sand simulation (`wordmark.tsx`) that filled "Road to AI" with glyphs, then the GitHub / Website / Blog links.

Shared machinery lived in `landing/lib/` (`mesh.ts` the WebGL2 renderer, `motion.ts` the tick grid, `theme.ts` colour parsing, `script.ts` mount/lifecycle, `cable.ts`, `dither.ts`, `status.ts`) and `landing/ui/` (`chip.tsx`, `github-icon.tsx`).

**Already dead code at archive time:** the original WebGL globe hero and its character were superseded by the SVG room but left in the tree. These files were unused when archived: `landing/hero/{stage.tsx, engine.ts, scene.ts, earth.ts, talk.ts, starfield.tsx}` and the whole `landing/character/` folder. `home.page.tsx` still imported only the `Satellite` *type* from `hero/stage.tsx`.

## Dependencies it needed

These were removed from the live `package.json` when this design was archived (nothing else in the repo used them):

| Package | Version at archive | Used by |
|---|---|---|
| `motion` | 14.6.0 | springs, easing, reduced-motion hook (`landing/lib/motion.ts`, the hero/start stages) |
| `world-atlas` | 2.0.2 | the (already-dead) WebGL globe's land data (`landing/hero/earth.ts`) |
| `topojson-client` | 3.1.0 | TopoJSON → GeoJSON for that globe (`landing/hero/earth.ts`); its local types were `types/topojson-client.d.ts` |
| `geist` | 1.9.0 | the Geist Pixel Square font (the machine voice) |

JetBrains Mono (the CRT terminal) came from `next/font/google`, not a dependency. `lucide-react` stayed (used site-wide).

## How to bring it back

1. Copy `landing/` back to `components/landing/`.
2. Restore `home.page.tsx` → `app/(home)/page.tsx` and `home.layout.tsx` → `app/(home)/layout.tsx`.
3. Paste `global.css.landing-excerpt.css` back into `app/global.css` (after the `[data-section-icon]` rules), and remove whatever the new landing added there.
4. Reinstall the deps: `npm install --save-exact motion@14.6.0 topojson-client@3.1.0 world-atlas@2.0.2 geist@1.9.0` (restore `types/topojson-client.d.ts` too if it was removed).
5. Follow `LANDING.md` in this folder for the full build, and run the verification chain in `CLAUDE.md`.
