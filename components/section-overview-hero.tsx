import type { ReactNode } from 'react';

/**
 * The hero at the top of a section's overview (its "Contents" index page): the section icon in a
 * rounded square filled with a faded tint of the accent, the section name below it, over the shared
 * graph-paper grid tinted to the section's accent. Rendered server-side by
 * app/(docs)/[...slug]/page.tsx for section index pages; the sidebar still lists the contents.
 */
export function SectionOverviewHero({
  name,
  icon,
  accent,
}: {
  name: string;
  icon: ReactNode;
  accent: string;
}) {
  return (
    <div
      // Fills the article (which fills the scroll wrapper) and centres in it. Mobile: at least a
      // viewport tall so it still fills the screen; desktop: the wrapper is a fixed viewport height,
      // so `h-full` makes this exactly one screen and the content stays centred (no top-pinning).
      className="graph-grid flex min-h-[calc(100svh-3.5rem)] w-full flex-1 flex-col items-center justify-center px-5 py-16 text-center md:min-h-0 md:h-full"
      style={{ '--grid-accent': accent } as React.CSSProperties}
    >
      <div
        className="flex size-16 items-center justify-center rounded-2xl border sm:size-20 [&_svg]:size-8 sm:[&_svg]:size-10"
        style={
          {
            color: accent,
            backgroundColor: `color-mix(in oklab, ${accent} 12%, transparent)`,
            borderColor: `color-mix(in oklab, ${accent} 24%, transparent)`,
          } as React.CSSProperties
        }
      >
        {icon}
      </div>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-fd-foreground sm:text-4xl">
        {name}
      </h1>
    </div>
  );
}
