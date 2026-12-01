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
      className="graph-grid -mx-4 -my-8 flex min-h-[60vh] flex-col items-center justify-center rounded-none px-4 py-16 text-center sm:-mx-6 sm:px-6"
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
