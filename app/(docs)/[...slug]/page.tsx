import { getSidebarTabs } from 'fumadocs-ui/components/sidebar/tabs';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/spacious/page';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMDXComponents } from '@/components/mdx';
import { tocWithoutLinks } from '@/components/mdx/heading';
import { SectionOverviewHero } from '@/components/section-overview-hero';
import { getSection, SectionAccent } from '@/lib/sections';
import { getDocumentTitle, source } from '@/lib/source';

// Required catch-all at the site root: it never matches `/`, which is the landing page.
export const dynamicParams = false;

/** The section overview is a root index page: one slug segment, e.g. `/NeuralNetworks`. */
function sectionOverview(section: string) {
  // Identity transform keeps the plain resolved icon instead of the dropdown's wrapper.
  const tab = getSidebarTabs(source.getPageTree(), { transform: (t) => t }).find(
    (t) => t.url === `/${section}`,
  );
  const accent = getSection(section)?.accent;
  if (!tab || !accent) return undefined;
  return {
    name: typeof tab.title === 'string' ? tab.title : section,
    icon: tab.icon,
    accent,
  };
}

export default async function Page(props: PageProps<'/[...slug]'>) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;
  // A section's "Contents" index page gets the overview hero instead of the title/body; the sidebar
  // still lists its contents.
  const overview = page.slugs.length === 1 ? sectionOverview(page.slugs[0]) : undefined;

  if (overview) {
    return (
      // `full` fills the whole content pane (no centred max-width column) so the grid is edge-to-edge;
      // no TOC, breadcrumb or prev/next footer on the overview. The article fills the scroll wrapper
      // (flex-1, no padding) so the hero can centre against the real height instead of pinning to the
      // top — on desktop the wrapper is a fixed viewport height, so the overview is one screen.
      <DocsPage
        full
        toc={[]}
        tableOfContent={{ enabled: false }}
        tableOfContentPopover={{ enabled: false }}
        footer={{ enabled: false }}
        breadcrumb={{ enabled: false }}
        className="flex-1 self-stretch p-0 md:h-full md:py-0"
      >
        <SectionOverviewHero name={overview.name} icon={overview.icon} accent={overview.accent} />
        <SectionAccent section={page.slugs[0]} />
      </DocsPage>
    );
  }

  return (
    <DocsPage
      toc={tocWithoutLinks(page.data.toc)}
      full={page.data.full}
      // 'normal' = the classic layout's TOC (thin line with a sliding indicator); spacious defaults
      // to 'block'.
      tableOfContent={{ enabled: !page.data.hideToc, style: 'normal' }}
      tableOfContentPopover={{ enabled: !page.data.hideToc, style: 'normal' }}
    >
      <DocsTitle className="page-title">{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            // this allows you to link to other pages with relative file paths
            a: createRelativeLink(source, page),
          })}
        />
      </DocsBody>
      {/* Separates the page from the previous/next links below. */}
      <hr className="mt-8 border-fd-border" />
      <SectionAccent section={page.slugs[0]} />
    </DocsPage>
  );
}

export async function generateStaticParams() {
  // The root folder has no index page, so every page has at least one slug.
  return source.generateParams().filter((params) => params.slug.length > 0);
}

export async function generateMetadata(props: PageProps<'/[...slug]'>): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  return {
    title: getDocumentTitle(page),
    description: page.data.description,
  };
}
