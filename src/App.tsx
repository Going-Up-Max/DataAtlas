import { Suspense, useEffect } from 'react';
import { matchPath, useLocation } from './router';
import { routes, DiscoveryRoute, NotFound } from './router/routes';
import { Layout } from './components/layout/Layout';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LoadingState } from './components/common/States';
import { usePageMeta } from './hooks/usePageMeta';
import { useRecents } from './hooks/useFavorites';
import { getDiscovery } from './data';
import { getModule } from './data/modules';

/** Applies the title, description and robots tags for a static route. */
function RouteMeta({ title, description, path, indexable }: { title: string; description: string; path: string; indexable: boolean }) {
  usePageMeta(title, description, path, { indexable });
  return null;
}

/** Remembers pages worth returning to (modules and discoveries) in local storage. */
function useRecentTracking(path: string) {
  const { add } = useRecents();
  useEffect(() => {
    const mod = getModule(path);
    if (mod && mod.status === 'live') return add(path, mod.title);
    const slug = matchPath('/discovery/:slug', path)?.slug;
    const d = slug ? getDiscovery(slug) : undefined;
    if (d) add(path, d.headline.length > 48 ? d.headline.slice(0, 46) + '…' : d.headline);
    // `add` is stable enough for this purpose; re-running only on path changes is intended.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
}

export default function App() {
  const { path } = useLocation();
  useRecentTracking(path);

  const route = routes.find((r) => r.path === path);
  const isDiscovery = !route && matchPath('/discovery/:slug', path) != null;

  return (
    <Layout>
      <ErrorBoundary resetKey={path}>
        {route && <RouteMeta title={route.title} description={route.description} path={route.path} indexable={route.indexable} />}
        {!route && !isDiscovery && <RouteMeta title="Page not found | DataAtlas" description="This page does not exist." path={path} indexable={false} />}
        <Suspense fallback={<LoadingState label="Loading…" />}>
          {route ? <route.Component /> : isDiscovery ? <DiscoveryRoute /> : <NotFound />}
        </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}
