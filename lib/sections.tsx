import {
  Activity,
  AudioWaveform,
  Blocks,
  BookOpen,
  Bot,
  Brain,
  Building2,
  ClipboardCheck,
  Compass,
  Cpu,
  Feather,
  FileSearch,
  Gauge,
  GitBranch,
  GraduationCap,
  Hammer,
  Layers,
  LibraryBig,
  List,
  ListChecks,
  type LucideIcon,
  MessageSquare,
  Network,
  PenLine,
  Plug,
  Repeat,
  Rocket,
  Scissors,
  Sparkles,
  Telescope,
  Type,
  Webhook,
  Workflow,
  Wrench,
} from 'lucide-react';

/**
 * Icons used by the page tree, by name (the build fails with "Unknown icon" for any other name):
 * - sections (`icon` in each root meta.json): Brain, LibraryBig, GraduationCap, Hammer. Each gets its
 *   section's accent colour via `[data-section-icon]` in app/global.css, where the `--section-*`
 *   colours are defined. They are the only coloured icons;
 * - the "Contents" page of every section (`icon: List` in front matter);
 * - group separators (`---[Icon]Label---` in meta.json): Rocket, Feather, Bot, Building2;
 * - units, neutral (`icon` in a unit folder's meta.json, or in a single-page unit's front matter):
 *   - Neural Networks: GitBranch, Type, Layers, Activity, Wrench, AudioWaveform, Sparkles, Scissors,
 *     Cpu, and MessageSquare / Telescope on the two talks;
 *   - Library (chapters are single pages): BookOpen, PenLine, FileSearch, Workflow;
 *   - Academy / Agentic AI modules: Compass (module 1, a single page), Repeat, Plug,
 *     ClipboardCheck, Network;
 *   - Workshop / Software Architecture (sections are single pages): Blocks, ListChecks, Gauge,
 *     Webhook.
 */
const sectionIcons: Record<string, LucideIcon> = {
  // sections
  Brain,
  LibraryBig,
  GraduationCap,
  Hammer,
  // section "Contents" pages
  List,
  // group separators
  Rocket,
  Feather,
  Bot,
  Building2,
  // units: Neural Networks
  GitBranch,
  Type,
  Layers,
  Activity,
  Wrench,
  AudioWaveform,
  Sparkles,
  Scissors,
  Cpu,
  MessageSquare,
  Telescope,
  // units: Library
  BookOpen,
  PenLine,
  FileSearch,
  Workflow,
  // units: Academy
  Compass,
  Repeat,
  Plug,
  ClipboardCheck,
  Network,
  // units: Workshop
  Blocks,
  ListChecks,
  Gauge,
  Webhook,
};

export function resolveIcon(name: string | undefined) {
  if (!name) return;
  const Icon = sectionIcons[name];
  if (!Icon) throw new Error(`Unknown icon "${name}": add it to lib/sections.tsx`);
  return <Icon data-section-icon={name} />;
}

/**
 * Per-section settings, by root folder (first URL segment):
 * - `accent`: colour variable from app/global.css. Used for each docs page's subtle primary colour
 *   (SectionAccent) and the section overview hero's icon tile and tinted grid.
 */
const sections: Record<string, { accent: string }> = {
  NeuralNetworks: { accent: 'var(--section-neural-networks)' },
  Library: { accent: 'var(--section-library)' },
  Academy: { accent: 'var(--section-academy)' },
  Workshop: { accent: 'var(--section-workshop)' },
};

export function getSection(folder: string | undefined) {
  return folder ? sections[folder] : undefined;
}

/**
 * Sets the section's subtle primary colour for the whole page. A plain rule rendered with the page
 * (not a `body:has(...)` selector, which the browser re-checks on every DOM change while scrolling).
 */
export function SectionAccent({ section }: { section: string | undefined }) {
  const accent = getSection(section)?.accent;
  if (!accent) return null;
  return <style>{`body{--color-fd-primary:${accent}}`}</style>;
}
