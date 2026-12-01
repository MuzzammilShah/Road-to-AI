import { getSidebarTabs } from 'fumadocs-ui/components/sidebar/tabs';
import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { GithubIcon } from '@/components/github-icon';
import { Copyright } from '@/components/site-footer';
import { appDescription, blogUrl, githubUrl, websiteUrl } from '@/lib/shared';
import { source } from '@/lib/source';

/** the term of the site's description set apart */
const KEY = 'Artificial Intelligence';
const [before, after] = appDescription.split(KEY);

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
    // One viewport: the grid fills the space under the h-14 navbar; the content centres in it and the
    // footer sits at the bottom. No scroll.
    <main className="graph-grid flex min-h-[calc(100svh-3.5rem)] flex-col">
      <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
        <h1 className="sr-only">Road to AI</h1>
        {/* logo: the dark-ink logo on light mode, the light logo in dark mode */}
        <Image
          src="/assets/images/white-bg-logo.png"
          alt="Road to AI"
          width={999}
          height={250}
          priority
          className="h-auto w-56 dark:hidden sm:w-72"
        />
        <Image
          src="/assets/images/black-bg-logo.png"
          alt="Road to AI"
          width={999}
          height={250}
          priority
          className="hidden h-auto w-56 dark:block sm:w-72"
        />
        <p className="mt-5 max-w-sm text-balance text-base text-fd-muted-foreground sm:text-lg">
          {before}
          {after !== undefined && (
            <>
              <span className="font-semibold text-fd-foreground">{KEY}</span>
              {after}
            </>
          )}
        </p>
        <div className="mt-7 inline-flex flex-wrap items-center justify-center gap-2 rounded-xl border border-fd-border/60 bg-fd-muted/40 p-1.5 backdrop-blur-sm">
          <Link
            href={first}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-fd-primary px-4 text-sm font-medium text-fd-primary-foreground transition-colors hover:bg-fd-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring"
          >
            Start reading
          </Link>
          <a
            href={githubUrl}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium text-fd-foreground transition-colors hover:bg-fd-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring [&_svg]:size-4"
          >
            <GithubIcon />
            GitHub
          </a>
        </div>
      </div>

      <footer className="flex flex-col items-center justify-between gap-3 px-4 py-5 sm:flex-row sm:px-6">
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
      </footer>
    </main>
  );
}
