# The landing page (`/`)

The landing is a single, non-scrolling viewport: a faint graph-paper grid, the logo, the tagline and two buttons centred in it, and a small footer at the bottom. It is plain server-rendered HTML and CSS — no canvas, no WebGL, no client JavaScript of its own. The same graph-paper grid, tinted per section, is reused on each section's overview page.

> The previous landing (a pixel-art lofi bedroom hero, a section board of animated "mechanisms", a WebGL CRT computer scene, and a falling-sand wordmark footer) is preserved under `archive/site-designs/pixel-art-landing/`, with its own README and a copy of its old write-up. Nothing in that folder is used by the site.

## Files

```
app/(home)/
  layout.tsx            Fumadocs HomeLayout, transparent-at-top navbar. No landing-only fonts.
  page.tsx              The landing: grid <main>, centred logo/tagline/buttons, footer. Server component.

components/
  github-icon.tsx       The GitHub mark (lucide-react 1.x has no brand icons). Used by the landing and footer.
  site-footer.tsx       `Copyright` (the year comes from current-year.tsx, which updates in the browser).

app/global.css          The `.graph-grid` utility (see "The grid" below) and the --section-* tokens.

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

- the grid region (`flex-1`) centres the hero: the logo (a light-ink logo in light mode, a light logo in dark mode, swapped with `dark:hidden`/`dark:block`), the tagline from `appDescription` with "Artificial Intelligence" set apart (one line from `sm` up), and a button bar grouped on a faint translucent rounded panel: "Start reading" (primary, → the first docs section's URL) and "GitHub" (secondary). The buttons are a little smaller on phones;
- below the grid, a plain footer strip (its own `bg-fd-background` with a top border, so the grid reads as ending there) holds the GitHub / Website / Blog links and the `Copyright`.

The first section's URL comes from `getSidebarTabs(source.getPageTree())` (the order of `content/docs/meta.json`). There is no scroll: the hero and footer fit one viewport in both themes and down to 375px.

### The section overview hero

Each section's root index page (`/NeuralNetworks/`, `/Library/`, `/Academy/`, `/Workshop/`) shows `SectionOverviewHero` instead of a title and body: the section icon in a rounded square filled with a faded tint of the accent, the section name below it, over the grid tinted to that accent. The sidebar still lists the section's contents. On desktop (`lg`, where the sidebar shows) the hero is a fixed viewport height so it never scrolls and stays centred; on mobile it is at least a viewport tall.

`app/(docs)/[...slug]/page.tsx` detects a root index page (`page.slugs.length === 1`), looks up the section's name + resolved icon from `getSidebarTabs` and its accent from `getSection` (`lib/sections.tsx`), and renders the hero with `full` (so the grid fills the whole content pane edge-to-edge) and with the TOC, breadcrumb and prev/next footer all disabled. The four `index.mdx` files carry only front matter (`hideToc: true`); their bodies are empty.

## Colours and fonts

- **Colours:** the grid and hero reuse the existing `--section-*` tokens in `app/global.css` (light and dark). No landing-only colour tokens remain.
- **Fonts:** the landing uses the site font, **Inter** (loaded in `app/layout.tsx`). The old landing-only fonts (Geist Pixel Square, JetBrains Mono) and their packages were removed.
- **Dependencies:** none beyond the site's own. The old landing's `motion`, `world-atlas`, `topojson-client` and `geist` were removed (see the archive README to revive them).

## Accessibility and performance

- All real DOM: links, buttons and headings are focusable and keyboard-reachable; the logo has alt text and an `sr-only` `<h1>`.
- No client JavaScript, no canvas, no `requestAnimationFrame`, no animation — nothing to pause, nothing that moves, so reduced-motion needs no special handling and there is no no-WebGL fallback to worry about.
- The grid is a pure CSS background (no `:has()`, no per-frame work). The theme crossfade in `app/global.css` still applies.

## Checking it by hand

On `npx serve out -l 4173` after a `npm run build`:

- **Landing `/`:** light and dark; 375 / 768 / 1280 / 1440px. The grid is crisp (solid lines, a solid dot on each intersection), subtle but visible in both themes, with a sensible cell ratio on mobile. The logo, tagline and buttons are centred and read as one group, and everything fits one viewport (no scroll), footer included.
- **Each section overview** (`/NeuralNetworks/`, `/Library/`, `/Academy/`, `/Workshop/`): the grid is tinted the section colour, the icon sits in a faded-accent rounded square, the name is centred, and the sidebar still lists the contents.

## History

- **2026-12-01:** replaced the pixel-art landing (archived) with this minimal graph-paper design, and gave the section overview pages the matching tinted-grid hero in place of their content-listing cards.
