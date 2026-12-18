#!/usr/bin/env node
// Site consistency checks. Run after `npm run build`.
//
//   npm run check:parity
//
// 1. every URL in scripts/old-urls.txt (the old MkDocs site, except `/`) exists in out/
// 2. the sidebar, walked from content/docs/meta.json: every MDX page listed exactly once (possibly
//    from another folder's meta.json), every meta.json used, every entry exists
// 3. every notebook has a generated page, a title and an up-to-date download copy
// 4. no MkDocs leftovers in content/ (.md/.ipynb links, !!!, ???, grid cards, icon shortcodes)
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import {
  CONTENT_DIR,
  listFiles,
  NOTEBOOK_TITLES,
  NOTEBOOKS_DIR,
  PUBLIC_DIR,
  ROOT,
  sourceStem,
} from './lib/site.mjs';

const OUT = join(ROOT, 'out');
const problems = [];

// 1. URL parity
const oldUrls = readFileSync(join(ROOT, 'scripts', 'old-urls.txt'), 'utf8')
  .split('\n')
  .filter((u) => u.startsWith('/'));
const exported = new Set(
  listFiles(OUT, (f) => f.endsWith('index.html')).map((f) => `/${f.replace(/index\.html$/, '')}`),
);
const missing = oldUrls.filter((u) => u !== '/' && !exported.has(u));
const extra = [...exported].filter((u) => !oldUrls.includes(u)).sort();
for (const u of missing) problems.push(`missing old URL: ${u}`);
console.log(
  `URL parity: ${oldUrls.length - 1 - missing.length}/${oldUrls.length - 1} old URLs exist.`,
);
console.log(`Extra exported pages (not in the old site): ${extra.join(', ') || 'none'}`);

// 2. MDX pages and folders <-> meta.json
// Walks the sidebar the way Fumadocs builds it, from content/docs/meta.json down: every MDX page
// must be listed exactly once, every meta.json must be reached, and every entry must exist.
// An entry may point into another folder of the same section ("../notes/2-reflection"): that is
// how a folder holding only a meta.json (e.g. Academy's "(module-2)") groups pages in the sidebar
// without changing their URLs. A folder whose pages are all listed elsewhere needs no meta.json.
const mdxFiles = listFiles(CONTENT_DIR, (f) => f.endsWith('.mdx'));
const pages = mdxFiles.map((f) => f.replace(/\.mdx$/, ''));
const metas = new Map(
  listFiles(CONTENT_DIR, (f) => posix.basename(f) === 'meta.json').map((f) => [
    posix.dirname(f) === '.' ? '' : posix.dirname(f),
    JSON.parse(readFileSync(join(CONTENT_DIR, f), 'utf8')),
  ]),
);
const pageSet = new Set(pages);
/** page -> meta.json dirs that list it; meta.json dir -> times it was reached */
const placements = new Map(pages.map((p) => [p, []]));
const reached = new Map([...metas.keys()].map((d) => [d, 0]));
// Fumadocs syntax that is not a page: ---Separator---, ---, !excluded, [Link](url), external:...
const NOT_A_PAGE = /^(---.*---|---|!.*|\[.*\]\(.*\)|external:.*)$/;
const sectionOf = (path) => path.split('/')[0];
const parentOf = (path) => (posix.dirname(path) === '.' ? '' : posix.dirname(path));

function walk(dir, trail = []) {
  const meta = metas.get(dir);
  reached.set(dir, reached.get(dir) + 1);
  if (trail.includes(dir)) return problems.push(`${dir}/meta.json is listed inside itself`);
  // A folder listed twice is reported below; walking it again would report each of its pages too.
  if (reached.get(dir) > 1) return;
  for (const entry of meta.pages ?? []) {
    if (NOT_A_PAGE.test(entry)) continue;
    if (entry === '...' || entry === 'z...a') {
      // "rest": every page and folder of `dir` that no entry of this meta.json names.
      const named = new Set(meta.pages.map((e) => posix.join(dir, e.replace(/^\.\.\./, ''))));
      for (const p of pages)
        if (parentOf(p) === dir && !named.has(p)) placements.get(p).push(dir || '.');
      for (const d of metas.keys())
        if (d !== '' && parentOf(d) === dir && !named.has(d)) walk(d, [...trail, dir]);
      continue;
    }
    // posix.join resolves "..", as Fumadocs' joinPath does.
    const target =
      dir === '' ? entry.replace(/^\.\.\./, '') : posix.join(dir, entry.replace(/^\.\.\./, ''));
    const where = `${dir || '.'}/meta.json lists "${entry}"`;
    if (dir !== '' && (target.startsWith('..') || sectionOf(target) !== sectionOf(dir))) {
      problems.push(`${where}, which is outside its section`);
    } else if (metas.has(target)) {
      walk(target, [...trail, dir]);
    } else if (pageSet.has(target) && !entry.startsWith('...')) {
      placements.get(target).push(dir || '.');
    } else if (
      existsSync(join(CONTENT_DIR, target)) &&
      statSync(join(CONTENT_DIR, target)).isDirectory()
    ) {
      problems.push(`${where}, a folder without a meta.json`);
    } else {
      problems.push(`${where}, which does not exist`);
    }
  }
}

if (metas.has('')) walk('');
else problems.push('content/docs/meta.json is missing');
for (const [dir, meta] of metas) {
  if (dir !== '' && !dir.includes('/') && meta.root !== true)
    problems.push(`${dir}/meta.json: top level needs "root": true`);
  const times = reached.get(dir);
  if (times === 0) problems.push(`${dir}/meta.json is not used: no meta.json lists ${dir}/`);
  if (times > 1) problems.push(`${dir}/ is listed ${times} times (Fumadocs shows it once)`);
}
let listed = 0;
for (const [page, where] of placements) {
  if (!page.includes('/')) problems.push(`${page}.mdx is outside a section folder`);
  else if (where.length === 0)
    problems.push(`${page} is not in the sidebar: list it in ${posix.dirname(page)}/meta.json`);
  else if (where.length > 1)
    problems.push(
      `${page} is listed ${where.length} times (${where.join(', ')}): Fumadocs shows it once`,
    );
  else listed++;
}
console.log(
  `Sidebar: ${pages.length} MDX pages, ${listed} listed once in meta.json; ${metas.size} meta.json files.`,
);

// 3. notebooks -> generated pages, titles and download copies
const notebooks = listFiles(NOTEBOOKS_DIR, (f) => f.endsWith('.ipynb'));
const titles = JSON.parse(readFileSync(NOTEBOOK_TITLES, 'utf8'));
const BANNER = /\{\/\* Generated from notebooks\/(\S+\.ipynb) /;
const generated = new Map();
for (const file of mdxFiles) {
  const m = BANNER.exec(readFileSync(join(CONTENT_DIR, file), 'utf8'));
  if (m) generated.set(m[1], file);
}
for (const nb of notebooks) {
  const stem = sourceStem(nb);
  if (generated.get(nb) !== `${stem}.mdx`) {
    problems.push(`notebooks/${nb} has no generated page: run \`npm run notebooks\``);
  }
  if (!titles[nb]) problems.push(`notebooks/${nb} has no title in notebooks/titles.json`);
  const copy = join(PUBLIC_DIR, 'notebooks', `${stem}.ipynb`);
  if (!existsSync(copy) || !readFileSync(copy).equals(readFileSync(join(NOTEBOOKS_DIR, nb)))) {
    problems.push(`public/notebooks/${stem}.ipynb is out of date: run \`npm run notebooks\``);
  }
}
for (const [nb, file] of generated) {
  if (!notebooks.includes(nb)) problems.push(`${file} was generated from a missing notebook ${nb}`);
}
for (const nb of Object.keys(titles)) {
  if (!notebooks.includes(nb)) problems.push(`notebooks/titles.json: no notebook ${nb}`);
}
console.log(
  `Notebooks: ${notebooks.length} notebooks, ${generated.size} generated pages, ${Object.keys(titles).length} titles.`,
);

// 4. leftovers
const LEFTOVERS = [
  [/\]\((?!https?:)[^)]*\.(?:md|ipynb)(?:#[^)]*)?\)/, 'relative .md/.ipynb link'],
  [/^\s*!!!/m, '!!! admonition'],
  [/^\s*\?\?\?/m, '??? details'],
  [/class="grid cards"/, 'grid cards'],
  [/:(?:material|fontawesome|simple|octicons)-[a-z0-9-]+:/, 'icon shortcode'],
  [/<!--/, 'HTML comment'],
  [/Generated from docs\//, 'old docs/ banner'],
];
let leftovers = 0;
for (const file of mdxFiles) {
  const text = readFileSync(join(CONTENT_DIR, file), 'utf8');
  for (const [re, what] of LEFTOVERS) {
    if (re.test(text)) {
      problems.push(`${file}: ${what}`);
      leftovers++;
    }
  }
}
console.log(`Leftover MkDocs syntax: ${leftovers} found.`);

if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('\nAll parity checks passed.');
