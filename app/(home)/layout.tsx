import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { baseOptions } from '@/lib/layout.shared';

export default function Layout({ children }: LayoutProps<'/'>) {
  const options = baseOptions();
  return (
    // Transparent navbar while it sits on top of the landing's full-bleed grid.
    <HomeLayout
      {...options}
      nav={{ ...options.nav, transparentMode: 'top' }}
      className="overflow-x-clip"
    >
      {children}
    </HomeLayout>
  );
}
