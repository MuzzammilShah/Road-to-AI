# Maintaining Road to AI

How to change the site: add pages, notebooks and sections, preview, publish and roll back.

Every recipe below was tested end to end (build + all checks) before it was written down.

- Agents: also read `CLAUDE.md`, which has the code map and the hard rules.
- History of the MkDocs → Fumadocs move: `archive/`.

## Contents

1. [Setup (once per machine)](#1-setup-once-per-machine)
2. [The everyday workflow](#2-the-everyday-workflow)
3. [Where things live](#3-where-things-live)
4. [Content structure standard](#4-content-structure-standard)
5. [Add a page](#5-add-a-page)
6. [Add a group: a book, course or series](#6-add-a-group-a-book-course-or-series)
7. [Add a notebook](#7-add-a-notebook)
8. [Add a section (a new category)](#8-add-a-section-a-new-category)
9. [Writing MDX: cheat sheet](#9-writing-mdx-cheat-sheet)
10. [Things not to do](#10-things-not-to-do)
11. [Deployment and rollback](#11-deployment-and-rollback)
12. [When a check fails](#12-when-a-check-fails)
13. [Change the landing page](#13-change-the-landing-page)

## 1. Setup (once per machine)

```bash
cd Road-to-AI
node -v        # needs 22 or newer (.nvmrc says 24)
npm ci         # installs exactly what package-lock.json lists, into node_modules/ only
```

## 2. The everyday workflow

```bash
git switch main && git pull           # start from the live version
git switch -c notes/my-change         # a branch for the change

npm run dev                           # live preview at http://localhost:3000 while you edit
# ... edit files ...

npm run typecheck && npm run lint && npm run build && npm run check:links && npm run check:parity
npx serve out -l 4173                 # optional: browse the exact site that will be deployed

git add -A && git commit -m "Add chapter 7 notes"
git push -u origin notes/my-change
```

Then:
1. Open a pull request to `main` on GitHub.
2. The **"Deploy to GitHub Pages"** check runs the same build and checks (about 1 minute).
3. When it is green, merge.
4. The merge deploys the site automatically (about 1–2 minutes; watch it in the **Actions** tab).

> Pushing straight to `main` also works and deploys too. The checks still run first, so a broken build never goes live. A PR just lets you see the result before it is public.

## 3. Where things live

| What | Where |
|---|---|
| Pages (MDX) | `content/docs/<Section>/…/<name>.mdx` → URL `/<Section>/…/<name>/` |
| Sidebar order and labels | `meta.json` in each folder of `content/docs/` (section order: `content/docs/meta.json`) |
| Notebooks (source) | `notebooks/<Section>/…/<name>.ipynb` (+ title in `notebooks/titles.json`) |
| Images for pages | `public/assets/images/…` → referenced as `/assets/images/…` |
| Section icons and colours | `lib/sections.tsx` + `app/global.css` |
| Navbar links | `lib/layout.shared.tsx` |
| Landing page | `app/(home)/page.tsx` (+ `.graph-grid` in `app/global.css`, see section 13) |
| Deploy workflow | `.github/workflows/deploy.yml` |

The four current sections, in dropdown order, are `NeuralNetworks/` ("Neural Networks"), `Library/` ("Library"), `Academy/` ("Academy", course notes) and `Workshop/` ("Workshop", software engineering).

## 4. Content structure standard

**This is the settled design of the site (December 2026).** New content follows it as it is; change the standard itself only on purpose, and then everywhere at once.

Every section uses the same pattern, so a reader moving between sections always finds things in the same place. Follow it for anything new.

```
Section          the dropdown: Neural Networks / Library / Academy / Workshop
 └ Group         a series, book or course: a separator WITH an icon, shown in caps.
   │             Its first item is the group's "Overview" page.
   └ Unit        a lecture, chapter or module: ONE collapsible folder WITH an icon.
      └ Pages    flat under caps headings: LECTURE NOTES / NOTEBOOKS / EXERCISES
```

What it looks like (Neural Networks):

```
☰ Contents
🚀 ZERO TO HERO SERIES          ← group separator "---[Rocket]Zero to Hero Series---"
   Overview                     ← Zero-To-Hero-Series.mdx, sidebarTitle "Overview"
   ⑂ Backpropagation  ▸         ← unit folder (Micrograd/), icon in its meta.json
   T Language Model-1 ▾
       Makemore Part 1          ← the unit's first page (its index.mdx)
       LECTURE NOTES            ← "---Lecture Notes---"
       Set A · Counting Bigrams
       …
       NOTEBOOKS
       Set A · Notebook
       …
   ─────────────                ← a bare "---": a thin divider between parts of a group
   ✂ Tokenizer                  ← a single-page unit: a page with an icon, not a folder
```

**Rules:**
1. **One expand is enough.** An opened unit shows its first page, then caps headings with the pages directly under them. No deeper nesting.
2. **Same headings in every unit, however long the list.** Micrograd's 8 notes and 19 notebooks (in their current order, which is deliberate: Graph Visualisation comes before Value Object) live in `notes/` and `notebooks/` folders, but its `meta.json` spreads them (`"---Lecture Notes---", "...notes", "---Notebooks---", "...notebooks"`), so the sidebar shows them flat.
3. **A unit with one page is a page, not a folder.** Give it an `icon` in its front matter (Library chapters, Workshop sections, Tokenizer, Academy module 1).
4. **Titles say what the page is.** Not three "Lecture Notes" in a row: "Set A · Counting Bigrams", "Set A · Notebook", "Exercise 2 · Cross-Entropy", "Graded Lab · Reflective Writing". Separate parts with ` · `, not `:` or `-`. Keep sidebar labels to about 27 characters where you can, or they wrap onto two lines. **No index or chapter numbers in sidebar labels** of Library, Academy and Workshop pages: the order shows the sequence, and the chapter number is in the note at the top of the page.
5. **Group overview pages** are titled `"<Group> – Overview"` with `sidebarTitle: "Overview"`. **A unit's first page is never titled "Overview".**
6. **No repeated navigation in page bodies.** Don't add cards or tables that only list what the sidebar already lists. Keep ones that add information (the Neural Networks status table, the Academy lab cards with their one-line descriptions).
7. **Icons** are Lucide names registered in `sectionIcons` in `lib/sections.tsx` (the build fails with "Unknown icon" otherwise). Unit icons stay neutral; only the section icons in the dropdown carry the section's accent colour.

**Naming rule: concept vs. source (deliberate).** In Neural Networks the *folder label is the concept* ("Backpropagation", "Language Model-1", "Transformer Model-1", "Tokenizer") and the *unit's first page is titled with the source/video name* ("Micrograd", "Makemore Part 1", "Let's Build GPT"). That avoids the same title twice in a row and stays valid when other sources on the same concept arrive. For the same reason the section is "Neural Networks", not "Zero to Hero": Zero to Hero is one *series* (a group), and other series get their own separator groups next to it. A single-page unit gets both: `title` = source name, `sidebarTitle` = concept (Tokenizer).

**Headings inside a page** (they build the right-hand table of contents, which indents `##`, `###` and `####`):
- `##` is a topic, `###` a sub-topic, `####` a point or a timestamp (Micrograd's Master Notes: `##` topic, `####` timestamp; skipping `###` like that is fine).
- Never `#` (the title is the page's `#`), never `#####` or deeper (use `####` or bold text), never a deeper heading before its parent (no page starting at `###`).
- **Plain words only**, because headings are also the table of contents: no `**bold**`, no icons or emoji, no trailing `:` or `-`. Write "Batch normalization summary" instead of "Batch normalization: summary"; when two parts are needed, use ` · ` ("Set A · Intro") or parentheses. Hyphenated words (GPT-2) are fine. The notebook converter does this to notebook headings by itself.
- Give every content page headings, so its table of contents isn't empty (notebooks too: section 7).
- Keep every explicit `[#id]`, also when you reword the heading: old links point at them. If a heading must stop being a heading, keep its id on an element, e.g. `<span id="chapter-1" />` (as the Library chapters do).
- Notebook pages take their headings from the notebook's markdown cells: fix them in the `.ipynb` (only the `source` strings) and re-run `npm run notebooks`.

**Dividers and spacing come from the design; don't add them by hand:**
- the **page title** is shown in caps, with **no line** under it (`.page-title` in `app/global.css`);
- every **`##`** has a line under it and space above it (`.prose h2`); `###` and `####` have no line;
- every **page ends** with a line above the previous/next links (the `<hr>` in `app/(docs)/[...slug]/page.tsx`).

So no `&nbsp;` or `---` around headings, and none at the start or end of a page. The notebook converter drops them.

**Notes at the top of a page are callouts**, not loose text:
- `<Callout type="info" title="Timeline">` for when a lecture or course was studied (the first page of a Neural Networks unit, a course's overview): `8th - 9th February, 2025`, or `November, 2026 - Present (Ongoing)` while it is running;
- `<Callout type="info" title="Chapter 7">` with `**Topic:** … | **Date:** …` for a Library chapter;
- `<Callout type="info" title="Note from the author">` for a personal remark about the page;
- `<Callout type="warn" title="Work in progress">` (or "Coming soon", "On a hiatus") for anything unfinished, and `title="Credits"` for course material (this one goes at the end of the overview page).

**A course or book overview page** says what it is, with a link to it, who it is by and on which platform, when it was studied, and who owns the material ("Credits"). While it is still running it also has a "Work in progress" callout; when it is finished, remove that callout and complete the dates. Example: `content/docs/Workshop/Software-Architecture/index.mdx`.

**Link every mention of another page.** When a note or notebook refers to another page, notebook, lecture or script ("the previous lecture", "check the Value Object notebook", "`gpt.py`"), make those words a link:
- in a page: `[Value Object](/NeuralNetworks/Micrograd/notebooks/3-value-object/)`;
- in a notebook's markdown cell: the full address, `[Value Object notebook](https://docs.muhammedshah.com/NeuralNetworks/Micrograd/notebooks/3-value-object/)`. It also works in the downloaded `.ipynb`, and the converter shortens it, so `check:links` verifies it;
- a script that isn't on the site: its file on GitHub.

Use the page's sidebar title rather than its file name, and don't link a page to itself.

**Sidebar headings and dividers** are `meta.json` separators: `"---Label---"` renders as a caps heading, `"---[Icon]Label---"` as a caps heading with an icon (groups), `"---"` as a thin line. The caps and the line come from `.sidebar-heading` / `.sidebar-divider` in `app/global.css` (added by the `sidebar-separators` plugin in `lib/source.ts`). Separators never change a URL.

**Grouping pages from different folders.** A `meta.json` entry can point into another folder of the same section, e.g. `"../notes/2-reflection"`. A folder that holds **only a `meta.json`** can therefore be a unit in the sidebar without moving any page, so no URL changes. Academy uses this: `Agentic-AI/(module-2)/meta.json` lists the module's notes page from `notes/` and its labs from `notebooks/Reflection-Design-Pattern/`. Name such folders in parentheses so they read as "not a URL". A page may be listed only once in the whole sidebar; `check:parity` enforces that.

### Skeletons to copy

**A unit folder** (a lecture with notes and notebooks), e.g. `content/docs/NeuralNetworks/<Unit>/`:

```
<Unit>/
  meta.json          { "title": "<Concept>", "icon": "<LucideIcon>",
                       "pages": ["index", "---Lecture Notes---", "notes-a", "notes-b",
                                 "---Notebooks---", "notebook-a"] }
  index.mdx          title: "<Source / video name>"   (the unit's first page, never "Overview")
  notes-a.mdx        title: "Set A · <what it covers>"
  notes-b.mdx        title: "Set B · <what it covers>"
  notebook-a.mdx     generated from notebooks/<Section>/<Unit>/notebook-a.ipynb,
                     title "Set A · Notebook" in notebooks/titles.json
```
Then list `"<Unit>"` in the section's `meta.json`, under its group's separator.

**A single-page unit** (a chapter, a course section), e.g. `content/docs/Library/AI-Engineering/(chapter-notes)/chapter-7.mdx`:

```mdx
---
title: "Finetuning"
icon: SlidersHorizontal
---

<Callout type="info" title="Chapter 7">
**Topic:** Finetuning | **Date:** January, 2027
</Callout>

## First topic [#first-topic]
```
List it in its folder's `meta.json` (here `(chapter-notes)/meta.json`, which the group spreads with `"...(chapter-notes)"`), and register the icon in `lib/sections.tsx`.

**A new group** (a book, course or series), e.g. `content/docs/Library/<Book>/`:

```
<Book>/
  meta.json            { "title": "<Book>", "pages": ["index", "...(chapter-notes)"] }
  index.mdx            title: "<Book> – Overview", sidebarTitle: "Overview", description
  (chapter-notes)/
    meta.json          { "title": "Chapter Notes", "pages": ["chapter-1", "chapter-2"] }
    chapter-1.mdx      single-page units, as above
```
and in the section's `meta.json`: `"---[<GroupIcon>]<Book title>---", "...<Book>"`. The steps are in section 6.

**A unit that regroups existing pages** (no URL change), e.g. `content/docs/Academy/<Course>/(module-3)/meta.json`, with no other file in the folder:

```json
{
  "title": "Tool Use",
  "icon": "Plug",
  "pages": ["../notes/3-tool-use", "---Notebooks---", "../notebooks/Tool-Use/index", "../notebooks/Tool-Use/graded-assignment"]
}
```

## 5. Add a page

Example: a new chapter in the AI Engineering book. A chapter is a single-page unit (section 4).

**1. Create `content/docs/Library/AI-Engineering/(chapter-notes)/chapter-7.mdx`:**

```mdx
---
title: "Finetuning"
icon: SlidersHorizontal
description: "Optional one-line summary, shown under the title"
---

<Callout type="info" title="Chapter 7">
**Topic:** Finetuning | **Date:** January, 2027
</Callout>

## When to finetune [#when-to-finetune]

Your notes…
```

The file name becomes the URL: `/Library/AI-Engineering/chapter-7/` (a folder in parentheses is not part of the URL, see section 6). Use lowercase-with-dashes for new files. Case matters in URLs.

A new icon must be registered in `sectionIcons` in `lib/sections.tsx` (import it from `lucide-react` and add it to the map); the build fails with "Unknown icon" otherwise.

**2. Add the file name (without `.mdx`) to the folder's `meta.json`** (`(chapter-notes)/meta.json`), where it should appear in the sidebar:

```json
{
  "title": "Chapter Notes",
  "pages": ["chapter-1", "chapter-5", "chapter-6-a", "chapter-6-b", "chapter-7"]
}
```

**3. Check it:** `npm run dev`, open the page, then run the checks. `check:parity` fails if a page is in no `meta.json` or in more than one, or if a `meta.json` lists something that doesn't exist.

**Front matter options:**

| Field | Required | Effect |
|---|---|---|
| `title` | yes | page heading, browser tab, and the sidebar label unless `sidebarTitle` is set |
| `description` | no | subtitle under the title, and the page's meta description |
| `icon` | no | sidebar icon (a Lucide name registered in `sectionIcons` in `lib/sections.tsx`): the `List` icon of each section's "Contents" page, and the icon of a single-page unit. Folder units set `icon` in their `meta.json`; groups put theirs on the separator |
| `sidebarTitle` | no | shorter label for the sidebar and breadcrumbs, e.g. `"Overview"` while the title is `"AI Engineering – Overview"` |
| `hideToc: true` | no | hides the "On this page" table of contents (for pages without headings) |

## 6. Add a group: a book, course or series

Example: a second book, `content/docs/Library/Designing-ML-Systems/` (skeleton in section 4).

1. **Group overview:** create `Designing-ML-Systems/index.mdx` with `title: "Designing ML Systems – Overview"`, `sidebarTitle: "Overview"` and a `description`. Write an intro, with a "Work in progress" callout until it is complete; don't list the chapters again (the sidebar does).
2. **Chapters:** put them in `Designing-ML-Systems/(chapter-notes)/` as single-page units (section 5), with a `meta.json`:
   ```json
   { "title": "Chapter Notes", "pages": ["chapter-1", "chapter-2"] }
   ```
   The parentheses keep the folder out of the URL: the pages stay at `/Library/Designing-ML-Systems/chapter-1/`. Use a normal folder name (e.g. `notes/`, `notebooks/`) when the folder should be part of the URL, as in Academy.
3. **Group `meta.json`** (`Designing-ML-Systems/meta.json`): `{ "title": "Designing ML Systems", "pages": ["index", "...(chapter-notes)"] }`. The `...` shows the chapters directly under the Overview instead of inside a "Chapter Notes" folder.
4. **Section `meta.json`** (`Library/meta.json`): add a separator with the group's icon, and the folder with `...` in front, which shows its overview and chapters right under the separator instead of nesting them:
   ```json
   "pages": ["index", "---[Feather]AI Engineering---", "...AI-Engineering", "---[Bird]Designing ML Systems---", "...Designing-ML-Systems"]
   ```
   The icon is a Lucide name and must be added to `sectionIcons` in `lib/sections.tsx` (the build fails with "Unknown icon" otherwise).

**A new series in Neural Networks:** its own separator (`"---[Icon]<Series>---"`) and an overview page (`"<Series> – Overview"`, `sidebarTitle: "Overview"`), then one unit folder per lecture (skeleton in section 4). Zero to Hero lists its units one by one in `NeuralNetworks/meta.json`; bare `"---"` entries divide it into its three parts (language modelling, transformers, talks).

**A new course in Academy:** a folder such as `content/docs/Academy/<Course>/` with `index` ("Overview"), `notes/` and `notebooks/<Lab group>/`, listed in `content/docs/Academy/meta.json` as `"---[Icon]<Course name>---", "...<Course>"`. Group the sidebar **by module**: a module with only notes is a single page (`"notes/1-introduction"` in the course's `meta.json`, with `sidebarTitle: "Introduction"` and an `icon`); a module with labs is a `(module-N)/meta.json` folder that lists `"../notes/N-…"` (its first page, `sidebarTitle: "Lecture Notes"`), then `"---Notebooks---"` and the labs from `notebooks/` (see `Agentic-AI/`). `notes/` and `notebooks/` then need no `meta.json` of their own. Then add a course card to `content/docs/Academy/index.mdx`:

```mdx
<CourseCards>
  <CourseCard
    href="/Academy/<Course>/"
    title="Course name"
    description="One line about the course."
    thumbnail="/assets/images/academy/<course>/thumbnail.jpg"
    duration="Oct 28 – Nov 5, 2025"
    provider="DeepLearning.AI"
    providerLogo="/assets/images/academy/providers/deeplearning-ai.png"
    providerLogoDark="…"   {/* optional, see below */}
  />
</CourseCards>
```

- **Thumbnail:** landscape 16:9 (e.g. 1280×720), saved as JPEG to keep it small. On macOS: `sips -s format jpeg -s formatOptions 80 in.png --out thumbnail.jpg`.
- **Provider logo:** in `public/assets/images/academy/providers/`, reused for every course from the same provider. Crop it to the logo itself (no empty margins) at about 96px tall, so they size consistently: up to 16px tall on mobile, and on desktop up to 20px tall and 128px wide (very wide logos stop at the width cap). If it has black text, also add a white-text `<name>-dark.png` and pass it as `providerLogoDark` (see Udemy).
- **No notes yet:** leave out `href` and the card is shown without a link.
- **Large slide screenshots:** shrink them before committing: `sips -Z 1920 *.png --out <folder>/`.

**A new course in Workshop** works like Library: `content/docs/Workshop/<Course>/` with an `index` ("Overview") and one single-page unit per course section (see `Software-Architecture/`), listed as `"---[Icon]<Course>---", "...<Course>"`. Images go to `public/assets/images/workshop/<course>/<unit>/`. Notes written in plain Markdown elsewhere can be converted with `convertMarkdown` from `scripts/lib/mdx.mjs`, which escapes `{`, `}` and `<` and pins an `[#id]` on every heading.

**More `meta.json` tricks:**
- **Order:** the order of `pages` is the sidebar order.
- **Label:** a folder's label is its `title`; a page's label is its `sidebarTitle`, or else its `title`.
- **Inline a folder:** `"...<Folder>"` shows the folder's index and items in place, without the folder.
- **Another folder's page:** `"../<folder>/<page>"` (same section only; see "Grouping pages from different folders" in section 4).

## 7. Add a notebook

Notebooks are never run by the site. It converts their **saved outputs**, so run and save the notebook in Jupyter first.

1. Save it as `notebooks/<Section>/<path>/<name>.ipynb`, for example `notebooks/NeuralNetworks/GPT-2/section-3.ipynb`.
2. Add its sidebar title to `notebooks/titles.json`:
   ```json
   "NeuralNetworks/GPT-2/section-3.ipynb": "Section 3"
   ```
   Give it a title that says what the notebook is ("Section 3 · Distributed Training", "Set A · Notebook"), not just "Jupyter Notebook" (section 4).
   Also give the notebook `##` headings in its markdown cells (they become the page's table of contents), and link other pages it mentions by their full address (section 4).
3. Add `section-3` to `content/docs/NeuralNetworks/GPT-2/meta.json`, under its `"---Notebooks---"` heading. (In Academy, list it in the module's `(module-N)/meta.json` as `"../notebooks/<Lab group>/<name>"`.)
4. Run `npm run notebooks`. This creates:
   - `content/docs/…/section-3.mdx` (the page);
   - output images in `public/notebook-outputs/…`;
   - the download copy in `public/notebooks/…`.

   The two "indented code block" warnings about Micrograd 4_2 are expected.
5. Commit **all** the generated files too. The deploy doesn't run the converter, and `check:parity` fails if a notebook changed without re-converting.

**Changing a notebook later:** edit it in Jupyter (or edit only the markdown cell text in the `.ipynb`), then re-run `npm run notebooks`. **Never edit the generated `.mdx`.** It says "Generated from notebooks/…" at the top and would be overwritten.

**Images inside markdown cells** must already exist in `public/` (e.g. `/assets/images/...`), or the converter stops with an error. If an image isn't available (e.g. course material that wasn't downloaded), replace it in the markdown cell with a short italic note, as the Agentic AI notebooks do.

**Rich outputs:**
- `text/html` outputs (styled cards, tables, charts as `data:` images) are saved as standalone pages in `public/notebook-outputs/…/cell-<n>-<k>.html`. They are shown in a sandboxed iframe that sizes itself to the content (`NotebookHtmlOutput`), so their CSS can't affect the site and their scripts never run.
- `text/markdown` outputs are converted like markdown cells, inside a bordered box. Their headings become bold lines, so they don't fill the page's table of contents. Local images they reference were never saved with the notebook, so they become a note.
- Any other output type stops the converter with "unsupported output type".

## 8. Add a section (a new category)

Example: a "Papers" section next to Neural Networks and Library. It shows up in the sidebar's section dropdown with its own icon and accent colour.

**1. Content:** add the folder name to the root `content/docs/meta.json` at the position it should have in the dropdown (`"pages": ["NeuralNetworks", "Library", "Academy", "Workshop", "Papers"]`). Then create `content/docs/Papers/meta.json`:

```json
{
  "title": "Papers",
  "description": "Notes on research papers",
  "icon": "ScrollText",
  "root": true,
  "pages": ["index", "---[Zap]Transformers---", "...Transformers"]
}
```

Then add `content/docs/Papers/index.mdx` (the section's "Contents" page: front matter only, as in the other sections, since the overview hero replaces its body) and a first group, `Papers/Transformers/`, as in section 6.

- `"root": true` makes it a section.
- `title` and `description` appear in the dropdown.
- `icon` is a [Lucide icon](https://lucide.dev/icons) name in PascalCase.

**2. Icon and accent colour** in `lib/sections.tsx`:

```tsx
import { Brain, LibraryBig, type LucideIcon, ScrollText } from 'lucide-react';

const sectionIcons: Record<string, LucideIcon> = { Brain, LibraryBig, ScrollText };

const sections: Record<string, { accent: string }> = {
  NeuralNetworks: { accent: 'var(--section-neural-networks)' },
  Library: { accent: 'var(--section-library)' },
  // key = folder name
  Papers: { accent: 'var(--section-papers)' },
};
```

- `accent` colours the docs pages of the section (the subtle primary colour) and the section's overview hero: its icon tile and its tinted grid background.

The build fails with "Unknown icon" if the `meta.json` icon isn't registered here.

**3. Colours** in `app/global.css`, next to the existing `--section-*` lines:

```css
:root {
  /* … */
  --section-papers: oklch(0.55 0.14 25);   /* light mode */
}

.dark {
  /* … */
  --section-papers: oklch(0.78 0.12 25);   /* dark mode: lighter */
}

[data-section-icon="ScrollText"] {
  color: var(--section-papers);
}
```

In `oklch(lightness chroma hue)`, the last number is the hue: 268 is indigo (Neural Networks), 55–70 is amber (Library), 152 is green (Academy), 92–95 is yellow (Workshop), 25 is red. Keep chroma low (around 0.12–0.19) for a subtle accent.

**4. Optional:**
- **Navbar link:** add `{ text: 'Papers', url: '/Papers/', icon: <ScrollText />, active: 'nested-url' }` to `links` in `lib/layout.shared.tsx`.
- **Landing page:** nothing to do. The section's overview page (`/Papers/`) gets its tinted-grid hero automatically — the icon and name come from the root `meta.json`, the tint from the `accent` in step 2.

## 9. Writing MDX: cheat sheet

MDX is Markdown plus components. Everything normal works: headings, lists, tables, code fences, links, images. (No LaTeX math plugin is set up.)

**Escape these in normal text:** `{` → `\{`, `}` → `\}`, `<` → `\<`. Inside code (backticks or fences) no escaping is needed.

**HTML must be JSX:**
- `className` instead of `class`;
- `style={{ width: '50%' }}` instead of `style="width:50%"`;
- self-close tags: `<img />`, `<br />`.

**Divider line:** a line with only `---`, with an empty line above and below it:

```mdx
Some paragraph.

---

Another paragraph.
```

Without the empty line above, Markdown turns `---` into an underline for the text before it, making that text a heading. Only use dividers inside a section: `##` headings and the end of the page bring their own (section 4).

**Links and images:**
```mdx
[Chapter 1](/Library/AI-Engineering/chapter-1/)          ← absolute, with trailing slash
[a heading on this page](#when-to-finetune)
![Diagram](/assets/images/books-assets/diagram.png)
```

**Heading ids:**
- Headings get automatic ids (`## When to finetune` → `#when-to-finetune`).
- To pin an id so links never break if you reword the heading: `## When to finetune [#finetune]`.
- Existing pages use pinned ids (from the old site). Keep them.

**Components:**

```mdx
<Callout type="info" title="Note">Text</Callout>
{/* type: info | warn | warning | error | success | idea */}

<Accordions>
  <Accordion title="Click to expand">Hidden text</Accordion>
</Accordions>

<Cards>
  <Card title="AI Engineering" href="/Library/AI-Engineering/chapter-1/">Short description</Card>
</Cards>

<Icon name="Sparkle" />   {/* Sparkle, CircleCheckBig, CircleAlert, CornerDownRight, LibraryBig, Bird, Feather, FileText, Network */}

<Tweet url="https://twitter.com/<user>/status/<id>" />

<GithubRepo owner="MuzzammilShah" repo="Agentic-AI" description="Optional one line" />
{/* repo card; stars/forks are fetched at build time and left out if GitHub can't be reached */}

<CourseCards><CourseCard … /></CourseCards>   {/* course cards, see "A new course in Academy" */}
```

`<Icon>` only knows the icons listed above. To use another Lucide icon, import it and add it to the `icons` map in `components/mdx/icon.tsx`.

## 10. Things not to do

- **Don't rename or move published pages or folders.** The URL comes from the path, so old links (and Google) would get a 404. The site is a static export, so redirects are pages written by `scripts/write-redirects.mjs` during `npm run build` (that's how `/ZeroToHero/…` now forwards to `/NeuralNetworks/…`). If you must rename, add the old → new prefix there. `scripts/old-urls.txt` lists the URLs that must always work, and `check:parity` enforces them.
- **Don't edit generated notebook pages.** Edit the notebook and re-run `npm run notebooks`.
- **Don't delete or push to the `gh-pages` branch.** It holds the old MkDocs site and is the emergency rollback.
- **Don't install packages globally** (`npm i -g`, `sudo`, `brew`). Everything is local to the project. New npm packages are pinned to exact versions (`.npmrc` does this) and `package-lock.json` is committed.

## 11. Deployment and rollback

**How it works:**
- **Workflow:** `.github/workflows/deploy.yml` (GitHub Actions).
- **On every pull request to `main`:** install → typecheck → lint → build → check:links → check:parity. Nothing is published.
- **On every push/merge to `main`:** the same steps, then the `out/` folder is published to GitHub Pages.
  - Deploys run one at a time, and a running deploy is never cancelled.
  - Re-publish without a change: Actions → "Deploy to GitHub Pages" → **Run workflow** (branch `main`).
- **Domain:** `docs.muhammedshah.com`, set in Settings → Pages, with HTTPS enforced. `public/CNAME` mirrors it.
- **Allowed branches:** the `github-pages` environment (Settings → Environments) allows deploys from `main` and `gh-pages`.

**Undo a bad change:** revert its commit (on GitHub: the merged PR → **Revert** → merge the revert PR). The previous version deploys again in a couple of minutes.

**Emergency rollback to the old MkDocs site:**
1. Settings → Pages → Source: **Deploy from a branch**, `gh-pages` / `(root)` → Save. The old site is live again in about a minute.
2. Actions → "Deploy to GitHub Pages" → **⋯ → Disable workflow**, so the next push doesn't fail trying to deploy.
3. **To come back:** Source → **GitHub Actions**, enable the workflow, then **Run workflow** on `main`.

## 12. When a check fails

| Check | Typical cause | Fix |
|---|---|---|
| `typecheck` | a TypeScript error in `app/`, `components/` or `lib/` | read the file:line in the message |
| `typecheck` mentions `.next/dev/types` | stale route types after moving a route | `rm -rf .next` and re-run |
| `lint` | formatting or lint issues in code | `npm run format`, then re-run |
| `build` | MDX syntax: an unescaped `{` `}` `<`, HTML attributes not in JSX form, an unknown `<Icon name>` | the error names the file and line |
| `build` "Unknown icon" | an `icon` (section, unit, page or separator) not registered | add it to `lib/sections.tsx` (step 8.2) |
| `check:links` | a link to a page or `#anchor` that doesn't exist, or a missing image | fix the link, or add the file under `public/` |
| `check:parity` | a page in no `meta.json` or in two, a `meta.json` entry that doesn't exist or leaves its section, a `meta.json` nothing reaches, a notebook without a title or not re-converted, or an old URL gone | add or remove the `meta.json` entry / add the `titles.json` entry, run `npm run notebooks`, restore the old page |

On GitHub, open the failed check on the PR → the red step shows the same message as locally.

## 13. Change the landing page

The landing is `app/(home)/page.tsx` (server-rendered) plus the interactive grid, `components/landing/torch-grid.tsx`. [LANDING.md](LANDING.md) is the full write-up. Change it, then run the checks and look at `/` in `npx serve out -l 4173`, in light and dark mode.

**The logo:** the two `<Image>` tags (`LOGO_LIGHT` = `/assets/images/white-bg-logo.png` for light mode, `LOGO_DARK` = `black-bg-logo.png` for dark). Change the `w-72 sm:w-[30rem]` classes on both to resize it; the torch's tint overlay next to them follows automatically.

**The tagline:** comes from `appDescription` in `lib/shared.ts`. The word set apart ("Artificial Intelligence") is the `KEY` constant at the top of `page.tsx`. On phones (below `sm`, 640px) the line breaks before the word just ahead of `KEY` ("Documenting My Journey" / "in Artificial Intelligence."); `firstLine` and `joiner` in `page.tsx` work that out from the text, so a new tagline keeps the same pattern.

**The buttons:** "Start reading" links to the first docs section (dropdown order); "GitHub" uses `githubUrl`. Both are plain links in `page.tsx`.

**The footer links:** GitHub / Website / Blog in `page.tsx`; the addresses are in `lib/shared.ts` (`githubUrl`, `websiteUrl`, `blogUrl`).

**The grid background:** `.graph-grid` in `app/global.css`. `--grid-cell` sets the square size, `--grid-line` and `--grid-dot` the faintness; the landing uses the neutral default, a section overview page sets `--grid-accent` to its accent.

**The torch** (the light that follows the pointer and bends the grid): `components/landing/torch-grid.tsx`. Its tuning constants are at the top of the file, all lengths in grid cells: `RADIUS` (size of the light), `LENS` and `SIGMA` (how far and how wide the lines bow), `GLIDE` and `FADE` (how quickly it follows and appears), `STIFFNESS`, `DAMPING` and `COUPLING` (how springy the wobble is), and `LIT` (how strong the lit lines and dots are, light and dark). The tagline and logo effects are `.torch-text` and `.torch-logo` in `app/global.css`. The logo's grey shades are the `linear-gradient` in `.torch-logo` (keep them neutral, to match the monochrome theme). To turn the torch off, swap `<TorchGrid …>` back for a plain `<div …>` in `page.tsx`.

**The section overview hero** (`/NeuralNetworks/`, `/Library/`, …): `components/section-overview-hero.tsx` (the icon tile + name over the tinted grid), rendered by `app/(docs)/[...slug]/page.tsx` for a section's root index page. Its icon and name come from the root `meta.json`; its tint from the `accent` in `lib/sections.tsx`.

**Things to keep:**
- Colours come from the theme (`--color-fd-*`) and the `--section-*` tokens; don't hard-code colours.
- Never add `:has(...)` selectors for the landing (see `CLAUDE.md`, performance notes).
- The landing must fit one viewport without scrolling, in both themes and down to 375px.

> The previous pixel-art landing is archived under `archive/site-designs/pixel-art-landing/` (with a README on how to revive it).

