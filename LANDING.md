# The landing page (`/`)

The landing is a single, non-scrolling viewport: a faint graph-paper grid, the logo, the tagline and two buttons centred in it, and a small footer at the bottom. It is server-rendered HTML and CSS plus one small client component, the **torch**: a light that follows the pointer (or a finger) over the grid, thickens and brightens the lines under it and bows them out like a liquid lens that wobbles back into place. At rest the page is exactly the static design. The same graph-paper grid, tinted per section and without the torch, is reused on each section's overview page.

> The previous landing (a pixel-art lofi bedroom hero, a section board of animated "mechanisms", a WebGL CRT computer scene, and a falling-sand wordmark footer) is preserved under `archive/site-designs/pixel-art-landing/`, with its own README and a copy of its old write-up. Nothing in that folder is used by the site.

## Files

```
app/(home)/
  layout.tsx            Fumadocs HomeLayout, transparent-at-top navbar. No landing-only fonts.
  page.tsx              The landing: grid <main>, centred logo/tagline/buttons, footer. Server component.

components/
  landing/torch-grid.tsx
                        `TorchGrid` (client): wraps the grid region; the torch's canvas, spring mesh and input.
  github-icon.tsx       The GitHub mark (lucide-react 1.x has no brand icons). Used by the landing and footer.
  site-footer.tsx       `Copyright` (the year comes from current-year.tsx, which updates in the browser).

app/global.css          The `.graph-grid` utility (see "The grid" below), the torch's `.torch-text` and
                        `.torch-logo`, and the --section-* tokens.

content/docs/<Section>/index.mdx
                        Each section's "Contents" page. Front matter only (title, sidebarTitle: "Contents",
                        icon: List, hideToc: true); the body is empty. The overview hero is injected server-side.

components/section-overview-hero.tsx
                        The section overview hero (icon tile + name over the tinted grid).

app/(docs)/[...slug]/page.tsx
                        Renders the overview hero for a root index page (one slug segment); otherwise a normal doc.
```

## How it works

### The grid

`.graph-grid` in `app/global.css` is one reusable background: straight 1px lines (two `linear-gradient`s) with a solid dot at every intersection (a `radial-gradient` layer shifted half a cell so each dot sits on a crossing). Everything is tinted through one custom property, `--grid-accent`:

- the landing leaves it at the default (`--color-fd-foreground`, a neutral ink);
- a section overview page sets it inline to the section's accent (`--grid-accent: var(--section-…)`).

Two `color-mix` tints (`--grid-line`, `--grid-dot`) derive the faint line and the slightly stronger dot from the accent, with a touch more opacity in dark mode. `--grid-cell` sets the square size (2.25rem, dropping to 1.75rem below 768px so the ratio reads well on phones). Because it is one class driven by a variable, the same rule serves the neutral landing and every section accent.

### The landing page

`app/(home)/page.tsx` is a server component. It is a flex column that fills the viewport under the `h-14` navbar (`min-h-[calc(100svh-3.5rem)]`), with the grid as its background:

- the grid region (`flex-1`) centres the hero: the logo (a light-ink logo in light mode, a light logo in dark mode, swapped with `dark:hidden`/`dark:block`), the tagline from `appDescription` with "Artificial Intelligence" set apart (one line from `sm` up; below `sm` it breaks on purpose into "Documenting My Journey" / "in Artificial Intelligence.", via a `<br className="sm:hidden">` before the word that leads into the key term), and a button bar grouped on a faint translucent rounded panel: "Start reading" (primary, → the first docs section's URL) and "GitHub" (secondary). The buttons are a little smaller on phones;
- below the grid, a plain footer strip (its own `bg-fd-background` with a top border, so the grid reads as ending there) holds the GitHub / Website / Blog links and the `Copyright`.

The first section's URL comes from `getSidebarTabs(source.getPageTree())` (the order of `content/docs/meta.json`). There is no scroll: the hero and footer fit one viewport in both themes and down to 375px.

The grid region is a `TorchGrid` (below), which adds `relative isolate overflow-hidden` to it. The hero sits in one `relative z-10` column so it paints above the torch's canvas, and the two logos sit in a `relative` box with the torch's tint overlay. Neither changes the layout.

### The torch

`components/landing/torch-grid.tsx` (`TorchGrid`, a client component) makes the grid react to the pointer. It was built on 2026-12-18 from three choices by the owner: a "liquid lens" wave, a neutral-ink lit grid, and a tagline and logo that react too.

**Layers.** The CSS `.graph-grid` stays the base layer. It is all you see at rest, without JS, and everywhere outside the torch. While the torch is lit, a small `<canvas>` (the torch's box, about 2 × radius, not the whole grid) moves with it via `transform` and draws the **lit grid**: an opaque background fill, then the grid lines bent through the displaced crossings (smooth quadratic curves), thicker "core" lines faded towards the centre, and dots that grow towards the centre, all in the grid's own ink but stronger. The canvas is then masked (`destination-in`) by a soft radial falloff × intensity. Over the CSS grid this gives exactly `lerp(static grid, lit grid, falloff)`. The lens bulge dies away before the falloff does, so at the rim the lit lines lie on the CSS ones and there is no seam. The cell size, ink and background are read from the live page (computed `background-size`, `--grid-accent`, `background-color`), so the mobile cell and both themes just work. They are re-read on resize and on a theme switch; the canvas redraws synchronously then, so the view-transition snapshot already has the new palette.

**Motion.**
- The torch glides after the pointer (exponential smoothing, `GLIDE`) and fades in and out (`FADE`).
- Every grid crossing is a node in a spring mesh (typed arrays, about 1k nodes at 1440px). Its target is a radial lens bulge, `A·(r/σ)·e^{-(r/σ)²}` outward, plus a small "wake" along the torch's velocity. An underdamped spring (`STIFFNESS`, `DAMPING`, ζ ≈ 0.5) pulls it there, and neighbour coupling (`COUPLING`) lets the wobble ripple outward.
- The simulation runs in fixed sub-steps (1/120 s), with the frame time clamped.

**Cost.** `requestAnimationFrame` runs only while something moves: the pointer is active, the springs haven't settled (speed and force on every node under a threshold), or the torch is fading. It stops once everything is still, even while hovering, and nothing reads layout per frame (target offsets are cached on resize and on wake). When the torch fades out, the canvas is hidden and every class and property it set is removed, so the page is back to the static design exactly.

**Content.** Elements with `data-torch` get `--torch-x/--torch-y` (the torch position relative to themselves); the grid gets `--torch-r` (radius) and `--torch-i` (0..1 intensity). Both effects live in `app/global.css`:
- `.torch-text`: added to the tagline (`data-torch="text"`) only while the torch is lit. It paints the text with a radial gradient clipped to the glyphs (`background-clip: text`), from full ink under the torch to the usual muted grey. "Artificial Intelligence" is already full ink.
- `.torch-logo`: an `aria-hidden` overlay on the logo (`data-torch="logo"`), filled with a gradient of neutral greys (mixes of the ink, the muted grey and the background), so the lit part of the logo reads as a soft grey sheen, in keeping with the monochrome theme. It is masked to the logo's own shape (the PNG for the current theme, via `--torch-logo-light/-dark`) intersected with the torch circle, at `opacity: --torch-i × 0.85`. It is invisible at rest.

**Input.**
- Mouse and pen use pointer events on the grid region; they bubble from the content, so the torch keeps going over the logo and buttons.
- Touch uses passive touch events: the torch follows a finger while it is down and fades out when it lifts. Passive listeners never block scrolling or pinch-zoom (touch pointer events would be cancelled by panning, so they aren't used).
- With `prefers-reduced-motion` the torch is a light only: it tracks directly, with no lens and no wobble.

**Tuning.** The constants at the top of `torch-grid.tsx`, with lengths in grid cells: `RADIUS`, `LENS`, `SIGMA`, `CORE`, `GLIDE`, `FADE`, `STIFFNESS`, `DAMPING`, `COUPLING`, `WAKE`, `WAKE_MAX`, and `LIT` (the lit alphas, light and dark).

### The section overview hero

Each section's root index page (`/NeuralNetworks/`, `/Library/`, `/Academy/`, `/Workshop/`) shows `SectionOverviewHero` instead of a title and body: the section icon in a rounded square filled with a faded tint of the accent, the section name below it, over the grid tinted to that accent. The sidebar still lists the section's contents. On desktop (`lg`, where the sidebar shows) the hero is a fixed viewport height so it never scrolls and stays centred; on mobile it is at least a viewport tall.

`app/(docs)/[...slug]/page.tsx` detects a root index page (`page.slugs.length === 1`), looks up the section's name + resolved icon from `getSidebarTabs` and its accent from `getSection` (`lib/sections.tsx`), and renders the hero with `full` (so the grid fills the whole content pane edge-to-edge) and with the TOC, breadcrumb and prev/next footer all disabled. The four `index.mdx` files carry only front matter (`hideToc: true`); their bodies are empty.

## Colours and fonts

- **Colours:** the grid and hero reuse the existing `--section-*` tokens in `app/global.css` (light and dark). No landing-only colour tokens remain.
- **Fonts:** the landing uses the site font, **Inter** (loaded in `app/layout.tsx`). The old landing-only fonts (Geist Pixel Square, JetBrains Mono) and their packages were removed.
- **Dependencies:** none beyond the site's own (the torch is plain canvas 2D and DOM). The old landing's `motion`, `world-atlas`, `topojson-client` and `geist` were removed (see the archive README to revive them).

## Accessibility and performance

- All real DOM: links, buttons and headings are focusable and keyboard-reachable; the logo has alt text and an `sr-only` `<h1>`.
- The only client JS is the torch. Its canvas and logo overlay are `aria-hidden` and `pointer-events: none`, and the focus order and links are unchanged. Without JS, the page is the static design.
- Reduced motion: the torch is a light only (no lens, no glide, no wobble).
- `requestAnimationFrame` runs only while the torch moves, settles or fades, and stops when idle. The canvas is only the torch's box, and nothing reads layout per frame.
- The grid itself is a pure CSS background (no `:has()`, no per-frame work). The theme crossfade in `app/global.css` still applies.

## Checking it by hand

On `npx serve out -l 4173` after a `npm run build`:

- **Landing `/`:** light and dark; 375 / 768 / 1280 / 1440px. The grid is crisp (solid lines, a solid dot on each intersection), subtle but visible in both themes, with a sensible cell ratio on mobile. The logo, tagline and buttons are centred and read as one group, and everything fits one viewport (no scroll), footer included.
- **The torch on `/`:** at rest the page is unchanged. Moving the pointer, the light glides after it, the lines bow out and wobble back, and there is no seam or doubled line at the rim. The tagline darkens and the logo tints only under the light. It never draws over the navbar or footer, and it fades out when the pointer leaves. On a phone (or DevTools touch emulation) it follows a drag and fades on lift. With reduced motion emulated there is no lens. In the Performance panel there are no frames while the pointer rests.
- **Each section overview** (`/NeuralNetworks/`, `/Library/`, `/Academy/`, `/Workshop/`): the grid is tinted the section colour, the icon sits in a faded-accent rounded square, the name is centred, and the sidebar still lists the contents.

## History

- **2026-12-01:** replaced the pixel-art landing (archived) with this minimal graph-paper design, and gave the section overview pages the matching tinted-grid hero in place of their content-listing cards.
- **2026-12-18:** added the torch: an interactive liquid-lens light over the landing grid, with the tagline darkening and the logo turning shades of grey under it (a first try tinted the logo with the four section accents; the owner preferred neutral greys) (landing only; the section overviews stay static).
