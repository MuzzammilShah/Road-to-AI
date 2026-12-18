# Road to AI: docs site

Personal documentation site (notes, Jupyter notebooks, book notes on AI), served at docs.muhammedshah.com. It was migrated from MkDocs Material and went live on Fumadocs on 2026-10-31. `content/docs/` and `notebooks/` are the only sources.

- **Docs for this repo:**
  - `MAINTAINING.md` is the step-by-step guide for humans (pages, notebooks, sections, deploy, rollback). Keep it in sync when a workflow changes.
  - `archive/` holds the MkDocs config/theme and the migration history (`archive/MIGRATION_NOTES.md`). Nothing there is used by the site.
  - `LANDING.md` is the full write-up of the landing page (`/`): what each part is, how it works, its tokens, dependencies, performance and history. Keep it in sync when the landing changes.
- **How changes ship:**
  1. Work on a branch.
  2. Open a PR to `main`; CI runs the build and all checks.
  3. Merging deploys automatically.
  - Don't push to `main` or merge unless the owner asks.
  - Never touch the `gh-pages` branch.

## Stack

- **Framework:** Next.js 16 (App Router, Turbopack) + Fumadocs 16:
  - `fumadocs-core`;
  - `fumadocs-ui`, aliased to the Base UI build `@fumadocs/base-ui`;
  - `fumadocs-mdx` with the macro API in `lib/source.ts`, so there is no `source.config.ts`.
- **Docs layout:** the Fumadocs **spacious** layout (as on fumadocs.dev). It adds two pieces of the classic layout: the collapsed-sidebar pill and the `'normal'` TOC style.
- **Styling:** Tailwind CSS 4, the Fumadocs `neutral` preset, the Inter font (`next/font`), #121212 dark background, subtle per-section accent colours.
- **Search:** Orama static search. The index is exported to `/api/search.json`.
- **Landing page:** `HomeLayout` with a single, non-scrolling viewport (see "Landing page" below): a graph-paper grid, the logo, tagline and buttons centred in it, a small footer. Server-rendered HTML/CSS plus one small client component, the "torch" (`components/landing/torch-grid.tsx`): a light that follows the pointer or finger over the grid and bows the lines out like a liquid lens. No landing-only fonts or dependencies. The same grid, tinted per section and without the torch, is reused on the section overview pages.
- **Tooling:** TypeScript (strict) and Biome (lint + format). npm only.

## Commands

```bash
npm ci                    # install exactly what package-lock.json says
npm run dev               # http://localhost:3000 (dev mode is slower than the real site)
npm run build             # static export into out/, then redirect pages for renamed URLs
npx serve out -l 4173     # preview the export (serve is a local devDependency)
npm run typecheck         # next typegen && tsc --noEmit
npm run lint              # biome check (npm run format to fix formatting)
npm run notebooks         # re-convert notebooks/**/*.ipynb -> content/docs/**/*.mdx
npm run check:links       # after build: every internal href/src/#anchor in out/ must resolve
npm run check:parity      # after build: old MkDocs URLs exist, pages/folders = meta.json entries,
                          # notebooks converted and up to date, no MkDocs leftovers
```

## Hard constraints

- **Local installs only.** No global npm packages, no `sudo`, no `brew`, no edits to shell profiles or `~/.npmrc`.
- **Pin exact versions.** `.npmrc` has `save-exact=true`, so always commit `package-lock.json`. Node version is in `.nvmrc` (24); `engines` is `>=22`.
- **Static export only.** `trailingSlash: true` and `images.unoptimized` are always on. `output: 'export'` applies to builds only (`next.config.mjs` checks the phase), so `next dev` answers unknown URLs with 404 instead of throwing. In practice:
  - no server runtime;
  - no route handlers that need a request;
  - every dynamic route has `generateStaticParams` (+ `dynamicParams = false`);
  - route handlers set `dynamic = 'force-static'`.
- **URL parity with the old MkDocs site.** Docs are served at the site root (`baseUrl: '/'`), and folder and file names, including their case, are the URLs. Never rename content files or folders without adding redirects. `scripts/old-urls.txt` lists the URLs that must keep working. Redirects live in `scripts/write-redirects.mjs` (run by `npm run build` after `next build`): for a renamed prefix it writes a small forwarding page (meta refresh + JS that keeps `#anchor`) at every old path. `ZeroToHero/` → `NeuralNetworks/` and `Books/` → `Library/` were renamed this way; the old `/ZeroToHero/` itself goes to `/NeuralNetworks/Zero-To-Hero-Series/` (it used to be that page). Old `/notebooks/ZeroToHero/*.ipynb` download links are not redirected. Headings carry explicit MkDocs-style ids (`## Title [#id]`), so old `#anchor` links keep working too.
- **Notebooks are never executed.** The converter only reads the saved outputs.
- **Biome is limited by an allow-list** in `biome.jsonc` (JSONC, so it can carry comments). It also formats YAML and Markdown, so keep `content/`, `notebooks/`, `archive/`, `*.md` and `.github/` out of its scope. Never relax rules repo-wide; if ported code ever needs a style exception again, scope it with an `overrides` entry.
- **Read the versioned docs before using framework APIs:**
  - Next.js docs ship in `node_modules/next/dist/docs/` (see `AGENTS.md`).
  - Fumadocs: https://www.fumadocs.dev/docs, but trust the installed package source and types in `node_modules/fumadocs-*` when they differ.

## Content structure

- **`content/docs/`** holds the docs content, with one root folder per sidebar section. Root folders show up in the section dropdown at the top of the sidebar.
  - `NeuralNetworks/` is "Neural Networks" (formerly `ZeroToHero/`, see URL parity). `index.mdx` is the section's "Contents"; the series "Overview" is `Zero-To-Hero-Series.mdx`. It contains `Micrograd/`, `Makemore-part1..5/`, `GPT-1/`, `GPT-2/`, `GPT-Tokenizer/` and `General-MISC/`, listed flat under the `---Zero to Hero Series---` separator.
  - `Library/` is "Library" (formerly `Books/`, see URL parity). It contains `AI-Engineering/`: `index.mdx` (the book's "Overview") and `(chapter-notes)/` (the chapters; the parentheses keep the folder out of the URL, so they stay at `/Library/AI-Engineering/chapter-1/`).
  - `Academy/` is "Academy" (course notes). It contains `Agentic-AI/`, which has `notes/` (one page per module, from the old blog post) and `notebooks/<Category>/` (generated, plus a hand-written `index.mdx` per category).
  - `Workshop/` is "Workshop" (software engineering). Its overview is a `Cards` list like Library's; no content yet.
- **Sidebar pattern** (every section):
  1. `index.mdx` (`title: "<Section> – Contents"`, `sidebarTitle: "Contents"`, `icon: List`, `hideToc: true`) is the section overview. Its body is empty: `app/(docs)/[...slug]/page.tsx` renders `SectionOverviewHero` (the section icon + name over the accent-tinted grid) for a root index page instead of the title and body. The sidebar lists the section's contents;
  2. then one separator with an icon per group (a book, a course, a series), e.g. `"---[Feather]AI Engineering---"`;
  3. under it, the group's overview page (no icon): `title: "<Group> – Overview"` with `sidebarTitle: "Overview"`;
  4. then the group's notes in collapsible folders.
  - In Library/Academy (and later Workshop), each group is one folder listed as `"...<Folder>"`: its `index.mdx` and sub-folders show directly under the separator.
  - Neural Networks lists its series pages and folders individually instead.
- **`content/docs/meta.json`** (root) only sets the section order in the dropdown: `NeuralNetworks`, `Library`, `Academy`, `Workshop`.
- **`meta.json`** in each folder controls the sidebar. They are all hand-maintained (no generator any more):
  - `title` and `pages` set order and labels;
  - `"---Label---"` adds a separator (non-clickable heading); `"---[Icon]Label---"` adds one with an icon, and `"---"` a plain line;
  - `"...<Folder>"` shows a sub-folder's index and items inline instead of as a nested folder;
  - a folder named `(name)` is a sidebar group without a URL segment;
  - listing `"index"` makes the folder's index a child item;
  - `"root": true` marks a section;
  - root folders also have `icon` and `description` for the dropdown.
- **Page front matter:** `title`, optional `description`, optional `icon` (sidebar icon; must be in `sectionIcons` in `lib/sections.tsx`), optional `sidebarTitle` (shorter sidebar/breadcrumb label, applied by the `sidebar-title` loader plugin in `lib/source.ts`), and `hideToc: true` to hide the table of contents.
- **`notebooks/`** holds the executed `.ipynb` files at the same relative paths as their pages (`notebooks/NeuralNetworks/GPT-1/gpt-dev.ipynb` → `content/docs/NeuralNetworks/GPT-1/gpt-dev.mdx`). `notebooks/titles.json` maps each notebook path to its page title. The generated MDX carries a "Generated from notebooks/…" banner: never edit those pages by hand, edit the notebook and re-run the converter.
- **`public/`:**
  - `assets/images/` holds images referenced by pages (`academy/<course>/` for course slides and thumbnails, `academy/providers/` for provider logos);
  - `assets/academy/` holds standalone files linked from course pages (e.g. the Agentic AI sample research report);
  - `notebook-outputs/` holds the generated notebook output images;
  - `notebooks/` holds the `.ipynb` download copies;
  - `manifest.webmanifest` and the icons are for the PWA / iOS home-screen;
  - `CNAME` is the custom domain for GitHub Pages (exported as `out/CNAME`), and `.nojekyll` is the empty Jekyll opt-out (see "Deployment").
- **`scripts/`:** `convert-notebooks.mjs` (+ `lib/mdx.mjs`, `lib/site.mjs`), `check-links.mjs`, `check-parity.mjs`, `old-urls.txt`, `write-redirects.mjs`.
- **`archive/`:** reference only.
  - `mkdocs/` is the old MkDocs config, theme and workflow, copied from commit `f58d881`.
  - `MIGRATION_NOTES.md` is the migration log.
  - `README.md` is the overview and how to restore the old site.
  - It is outside Biome, TypeScript, the build and the checks. Don't edit it, except to add history.

## App code map

- **Routes:**
  - `app/(home)/` is the landing page. `layout.tsx` is the `HomeLayout` with a transparent-at-top navbar; `page.tsx` is the single-viewport landing (grid, logo, tagline, buttons, footer), server-rendered, using `getSidebarTabs` only to find the first section's URL. See "Landing page".
  - `app/(docs)/layout.tsx` is the spacious `DocsLayout` + `CollapsedSidebarControls`.
  - `app/(docs)/[...slug]/page.tsx` is the docs pages: TOC style `'normal'`, TOC titles stripped of links, `SectionAccent`. For a section root index page (one slug segment) it renders `SectionOverviewHero` (icon + name over the accent-tinted grid, no TOC) instead of the title and MDX body.
  - `app/api/search.json/route.ts` builds the static search index.
- **`app/global.css`:**
  - the theme, plus `@import "fumadocs-ui/css/generated/spacious.css"`;
  - section colours (`--section-*`), the `.graph-grid` background utility (used by the landing and the section overview hero, tinted via `--grid-accent`), the theme crossfade (`::view-transition-*`), wide table/image handling and the tweet card styles.
  - Fumadocs' `preset.css` does not include the spacious layout's classes. Any layout from `fumadocs-ui/css/generated/` that preset.css doesn't list needs the same import, otherwise its pages render unstyled.
- **`lib/`:**
  - `source.ts`: loader, MDX options, `getDocumentTitle`.
  - `sections.tsx`: dropdown icons (`resolveIcon`), the `sections` map (accent colour per root folder, used by `SectionAccent` and the overview hero), `SectionAccent`.
  - `layout.shared.tsx`: navbar title and links (add links here).
  - `shared.ts`: site name, URL, GitHub repo.
- **`components/`:**
  - `mdx.tsx`: MDX component map.
  - `mdx/heading.tsx`: headings that contain a link skip Fumadocs' self-link, and TOC entries get their links stripped. Both prevent `<a>` inside `<a>`.
  - `mdx/icon.tsx`, `mdx/tweet.tsx`, `mdx/notebook-download.tsx`.
  - `mdx/course-card.tsx`: `CourseCards`/`CourseCard` (thumbnail, title, one-liner, dates, provider logo). `href` is optional (no link until a course has notes), and `providerLogoDark` is an optional dark-mode logo. Logos in `public/assets/images/academy/providers/` are cropped to their content so they share one height.
  - `mdx/github-repo.tsx`: `GithubRepo`, a repo card with stars/forks fetched at build time. If the fetch fails it renders without counts and never fails the build; it uses `GITHUB_TOKEN` when set.
  - `mdx/notebook-html-output.tsx`: `NotebookHtmlOutput`, a sandboxed (no scripts) auto-height iframe for `text/html` notebook outputs.
  - `collapsed-sidebar-controls.tsx`: the classic "open sidebar + search" pill.
  - `github-icon.tsx`: the GitHub mark (lucide-react 1.x has no brand icons); used by the landing and its footer.
  - `landing/torch-grid.tsx`: `TorchGrid` (client), the landing's interactive grid (see "Landing page").
  - `section-overview-hero.tsx`: `SectionOverviewHero`, the section overview's icon tile + name over the accent-tinted grid (rendered by the docs route, see "Routes").
  - `site-footer.tsx`: `Copyright` (the landing footer in `app/(home)/page.tsx`; the year comes from `current-year.tsx`, which updates in the browser). Docs pages end with a divider (`<hr>` in `app/(docs)/[...slug]/page.tsx`) instead.
- **Switching to navbar tabs instead of the dropdown:** change `fumadocs-ui/layouts/spacious` (+ `/page`) back to `fumadocs-ui/layouts/docs` and pass `tabMode="top"`. The collapsed-sidebar pill then becomes unnecessary, because the classic layout has its own.
- **MDX components available in content:**
  - from Fumadocs: `Callout`, `Cards`/`Card`, `Accordions`/`Accordion`;
  - site-specific: `Icon` (Lucide), `Tweet` (X/Twitter embed), `NotebookDownload`, `NotebookHtmlOutput`, `CourseCards`/`CourseCard`, `GithubRepo`.
- **Escaping in MDX:** `{`, `}` and `<` in prose must be escaped (`\{`, `\}`, `\<`). HTML must be JSX (`className`, `style={{...}}`, self-closing `<img />`).

## Landing page

- **Full write-up:** `LANDING.md`. The essentials follow.
- **What it is:** a single, non-scrolling viewport in `app/(home)/page.tsx` (server component): the `.graph-grid` background, the logo (light/dark swap), the tagline from `appDescription` with "Artificial Intelligence" set apart, a button bar ("Start reading" → the first docs section's URL, "GitHub"), and a small footer (GitHub / Website / Blog links + `Copyright`). Server-rendered; the only client JS is the torch. `app/(home)/layout.tsx` is the `HomeLayout` with a transparent-at-top navbar — no landing-only fonts.
- **The grid:** `.graph-grid` in `app/global.css` — straight 1px lines plus a solid dot at each intersection, all tinted through `--grid-accent` (two `color-mix` shades derive the line and dot; `--grid-cell` sets the square size, smaller below 768px). The landing uses the default neutral ink; a section overview page sets `--grid-accent` to its `--section-*` accent inline.
- **The torch:** `TorchGrid` (`components/landing/torch-grid.tsx`, client) wraps the grid region. The CSS grid stays the base layer and is all you see at rest (the page is pixel-identical to the static design). A small canvas moves with the pointer and draws the lit, lens-bent grid, masked to a soft circle that crossfades into the CSS grid. A spring mesh of the grid crossings gives the wobble. `data-torch` elements get the torch position as CSS custom properties: the tagline (`data-torch="text"`, `.torch-text`) darkens to full ink, and a `.torch-logo` overlay tints the logo with the section accents, both clipped to the circle. Touch: it follows a finger while it is down. Reduced motion: light only, no lens. The tuning constants are at the top of the file.
- **Section overview hero:** `SectionOverviewHero` (`components/section-overview-hero.tsx`) — the section icon in a rounded square with a faded-accent fill, the section name below it, over the tinted grid. The docs route renders it for a root index page; the four `content/docs/<Section>/index.mdx` carry only front matter (`hideToc: true`) with empty bodies.
- **The previous design** (a pixel-art hero, a section board of WebGL/CSS mechanisms, a WebGL CRT scene, a falling-sand wordmark footer, and the `--lp-*` tokens, `motion`/`world-atlas`/`topojson-client`/`geist` deps and landing-only fonts it needed) is in `archive/site-designs/pixel-art-landing/`, with a README on how to revive it.
- **Check by hand** on `npx serve out -l 4173` after changing it: light and dark, 375/768/1280/1440 px. The grid is crisp and subtle in both themes with a sensible cell ratio on mobile; the landing is centred and fits one viewport (no scroll); the torch glides, bends and settles smoothly, with no seam at its rim, and also works on touch; each section overview shows its tinted grid, icon tile and name, with the sidebar still listing contents.

## Deployment

- **Workflow:** `.github/workflows/deploy.yml` (GitHub Actions → GitHub Pages, custom domain docs.muhammedshah.com).
  - Every run: `npm ci`, then the full verification chain below, then `actions/upload-pages-artifact` with `out/`.
  - PRs to `main`: build and checks only, never a deploy.
  - Push to `main` (or a manual run on `main`): the `deploy` job runs `actions/deploy-pages`.
  - Concurrency group `pages` for main/manual runs, without cancelling an in-progress deploy; PR runs get their own group per PR.
- **Repository settings** (live since 2026-10-31):
  - Pages → Source is "GitHub Actions", with HTTPS enforced.
  - The domain comes from the Pages settings; with Actions deploys, `public/CNAME` is kept but ignored.
  - The `github-pages` environment allows `main` and `gh-pages` (the latter for rollback).
- **Re-deploy without a change:** Actions → "Deploy to GitHub Pages" → Run workflow on `main`, or `gh workflow run deploy.yml --ref main`.
- **`public/.nojekyll`** is exported as `out/.nojekyll`. Actions deploys don't run Jekyll anyway, but a branch deploy of `out/` would need it for `_next/`. The upload step sets `include-hidden-files: true`, otherwise dotfiles are dropped.
- **Rollback:**
  1. Settings → Pages → Source: "Deploy from a branch: `gh-pages` / (root)". That branch holds the last MkDocs build, so the old site is back within about a minute.
  2. While rolled back, disable the workflow (`gh workflow disable deploy.yml`) so pushes to `main` don't try to deploy.
  3. **Never delete or push to `gh-pages`**: it is the rollback.

## Performance notes

- **CSS selectors:** avoid `body:has(...)` / layout-wide `:has(...)` selectors. The browser re-checks them on every DOM change, and the TOC changes the DOM while scrolling. Emit small `<style>` rules from the component that knows the state instead (see `SectionAccent`, `CollapsedSidebarControls`).
- **Landing:** the section overview hero is static HTML on a pure-CSS grid. The landing adds only the torch: its `requestAnimationFrame` loop runs only while something moves (pointer active, springs not settled, fading) and stops once all is still, even while hovering. Its canvas is the torch's box, not the page, and it reads no layout per frame (offsets are cached on resize). Keep `.graph-grid` a plain background (no `:has()`, no per-frame work).
- **Judge speed on the export:** use `npm run build && npx serve out -l 4173`, not `npm run dev`.

## How to add a page

`MAINTAINING.md` has the full versions of these recipes, with examples. All of them were tested end to end, so keep both files in sync.

1. Create `content/docs/<Section>/<path>/<name>.mdx` with front matter `title:`. The URL becomes `/<Section>/<path>/<name>/`.
2. Add `<name>` to the `pages` array of the folder's `meta.json`, at the position it should appear in the sidebar.
3. Put images in `public/assets/images/...` and reference them as `/assets/images/...`.
4. Run the verification below.

A new sub-folder needs its own `meta.json` (`title`, `pages`) and must be listed in its parent's `pages`.

## How to add a section

1. Create `content/docs/<Section>/meta.json` with `"root": true`, `title`, `description`, `icon` and `pages`, and add the folder to the root `content/docs/meta.json` (dropdown order).
2. In `lib/sections.tsx`, add the Lucide icon to `sectionIcons` and add the folder name to `sections` with its `accent` colour (used by `SectionAccent` and the section overview hero). In `app/global.css`, define the `--section-*` colour (light and dark) and its `[data-section-icon]` rule.
3. Optionally add a navbar link in `lib/layout.shared.tsx`. The section's overview page gets its tinted-grid hero automatically (icon + name, from the root `meta.json` and the `accent`).

The build fails with "Unknown icon" if the `meta.json` icon is missing from `sectionIcons`. The MDX `<Icon>` component has its own short list in `components/mdx/icon.tsx`.

## How to add a notebook

1. Save the executed notebook (outputs included) as `notebooks/<Section>/<path>/<name>.ipynb`. The path becomes the URL `/<Section>/<path>/<name>/`.
2. Add `"<Section>/<path>/<name>.ipynb": "<Sidebar title>"` to `notebooks/titles.json`.
3. Add `<name>` to the `pages` array of `content/docs/<Section>/<path>/meta.json`.
4. Run `npm run notebooks`. This writes `content/docs/<path>.mdx`, output images to `public/notebook-outputs/<path>/` and a download copy to `public/notebooks/`. Images referenced from markdown cells resolve against the page URL and must already exist in `public/` (the converter fails otherwise).
5. Output types the converter handles: images (PNG/SVG files), `text/html` (standalone page in `public/notebook-outputs/`, shown via `NotebookHtmlOutput`), `text/markdown` (converted inline; headings become bold lines and missing local images become a note), and text. Anything else stops it.
6. Commit the generated files too. The build does not run the converter, and `check:parity` fails if a notebook changed without re-converting.

To edit a notebook's prose, change only the affected markdown-cell `source` strings in the `.ipynb` JSON, then re-run `npm run notebooks`.

## Verification before calling something done

```bash
npm run typecheck && npm run lint && npm run build && npm run check:links && npm run check:parity
```

CI (`.github/workflows/deploy.yml`) runs the same chain on every PR and before every deploy.

Then run `npx serve out -l 4173` and look at the changed pages in light and dark mode.

**Gotchas:**
- **Stale route types:** if `tsc` complains about missing modules under `.next/dev/types` after a route rename, run `rm -rf .next`.
- **Service worker on `localhost:3000`:** a worker from another local app (it requests `/sw.js`) can serve stale CSS there. Unregister it in DevTools → Application, or use another port.
