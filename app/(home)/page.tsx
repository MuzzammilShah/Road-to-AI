import { getSidebarTabs } from 'fumadocs-ui/components/sidebar/tabs';
import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { GithubIcon } from '@/components/github-icon';
import { TorchGrid } from '@/components/landing/torch-grid';
import { Copyright } from '@/components/site-footer';
import { appDescription, blogUrl, githubUrl, websiteUrl } from '@/lib/shared';
import { source } from '@/lib/source';

/** the term of the site's description set apart */
const KEY = 'Artificial Intelligence';
const [before, after] = appDescription.split(KEY);
/** on phones the tagline breaks on purpose before the word that leads into KEY:
 * "Documenting My Journey" / "in Artificial Intelligence." */
const lead = before.trimEnd();
const cut = lead.lastIndexOf(' ');
const firstLine = cut > 0 ? lead.slice(0, cut) : lead;
const joiner = cut > 0 ? lead.slice(cut + 1) : '';

const LOGO_LIGHT = '/assets/images/white-bg-logo.png';
const LOGO_DARK = '/assets/images/black-bg-logo.png';

/** the first docs section's URL (the order of content/docs/meta.json), for "Start reading" */
function firstSectionUrl() {
  const tabs = getSidebarTabs(source.getPageTree(), { transform: (tab) => tab });
  return tabs[0]?.url ?? '/';
}

const footerLink =
  'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-fd-muted-foreground transition-colors hover:text-fd-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring [&_svg]:size-3.5';

export default function HomePage() {
  const first = firstSectionUrl();
  return (
    // One viewport under the h-14 navbar: the grid region centres the hero, and a plain footer strip
    // sits below it so the grid reads as "ending" there. No scroll.
    <main className="flex min-h-[calc(100svh-3.5rem)] flex-col">
      {/* The grid, with the torch that follows the pointer over it (components/landing/torch-grid.tsx). */}
      <TorchGrid className="graph-grid flex flex-1 flex-col items-center justify-center px-5 text-center">
        {/* above the torch's canvas; the same centred column as the grid itself */}
        <div className="relative z-10 flex flex-col items-center">
          <h1 className="sr-only">Road to AI</h1>
          {/* logo: the dark-ink logo on light mode, the light logo in dark mode, and the torch's
              accent tint over it (masked to the logo's shape, invisible until the torch is on) */}
          <div className="relative flex flex-col items-center">
            <Image
              src={LOGO_LIGHT}
              alt="Road to AI"
              width={999}
              height={250}
              priority
              className="h-auto w-72 dark:hidden sm:w-[30rem]"
            />
            <Image
              src={LOGO_DARK}
              alt="Road to AI"
              width={999}
              height={250}
              priority
              className="hidden h-auto w-72 dark:block sm:w-[30rem]"
            />
            <span
              data-torch="logo"
              aria-hidden
              className="torch-logo"
              style={
                {
                  '--torch-logo-light': `url(${LOGO_LIGHT})`,
                  '--torch-logo-dark': `url(${LOGO_DARK})`,
                } as React.CSSProperties
              }
            />
          </div>
          <p
            data-torch="text"
            className="mt-6 text-lg text-fd-muted-foreground sm:whitespace-nowrap sm:text-2xl"
          >
            {after === undefined ? (
              before
            ) : (
              <>
                {firstLine}
                {/* the phone line break; from sm up it is hidden and the space joins the line */}
                <br className="sm:hidden" /> {joiner && `${joiner} `}
                <span className="font-semibold text-fd-foreground">{KEY}</span>
                {after}
              </>
            )}
          </p>
          <div className="mt-8 inline-flex flex-wrap items-center justify-center gap-2 rounded-xl border border-fd-border/60 bg-fd-muted/40 p-1.5 backdrop-blur-sm">
            <Link
              href={first}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-fd-primary px-3.5 text-sm font-medium text-fd-primary-foreground transition-colors hover:bg-fd-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring sm:h-11 sm:px-5 sm:text-base"
            >
              Start reading
            </Link>
            <a
              href={githubUrl}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-medium text-fd-foreground transition-colors hover:bg-fd-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring sm:h-11 sm:px-5 sm:text-base [&_svg]:size-4 sm:[&_svg]:size-5"
            >
              <GithubIcon />
              GitHub
            </a>
          </div>
        </div>
      </TorchGrid>

      {/* Plain footer strip: the grid stops above it, so the links sit on a flat background. */}
      <footer className="border-t border-fd-border bg-fd-background">
        <div className="mx-auto flex w-full max-w-(--fd-layout-width) flex-col items-center justify-between gap-3 px-4 py-4 sm:flex-row sm:px-6">
          <nav aria-label="Footer">
            <ul className="-mx-2 flex flex-wrap items-center gap-x-1">
              <li>
                <a href={githubUrl} className={footerLink}>
                  <GithubIcon />
                  GitHub
                </a>
              </li>
              <li>
                <a href={websiteUrl} className={footerLink}>
                  Website
                  <ArrowUpRight aria-hidden />
                </a>
              </li>
              <li>
                <a href={blogUrl} className={footerLink}>
                  Blog
                  <ArrowUpRight aria-hidden />
                </a>
              </li>
            </ul>
          </nav>
          <Copyright />
        </div>
      </footer>
    </main>
  );
}
