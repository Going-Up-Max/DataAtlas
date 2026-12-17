import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from '../../router';
import { Header } from './Header';
import { Footer } from './Footer';

export function Layout({ children }: { children: ReactNode }) {
  const { path } = useLocation();
  const first = useRef(true);

  // After a client-side navigation, move keyboard/screen-reader focus to the new page heading.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const heading = document.querySelector<HTMLElement>('[data-page-heading]');
    (heading ?? document.getElementById('main'))?.focus({ preventScroll: true });
  }, [path]);

  return (
    <>
      <a href="#main" className="sr-only-focusable fixed left-3 top-3 z-[100] rounded-lg bg-accent px-4 py-2 font-semibold text-bg">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer />
    </>
  );
}
