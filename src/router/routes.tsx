import { lazy, type ComponentType } from 'react';
import meta from './routes.meta.json';
import Home from '../pages/Home';

type Page = ComponentType;

const WorldCompare = lazy(() => import('../pages/WorldCompare'));
const WhatIf = lazy(() => import('../pages/WhatIf'));
const BigNumbers = lazy(() => import('../pages/BigNumbers'));
const WorldRecords = lazy(() => import('../pages/WorldRecords'));
const SearchPage = lazy(() => import('../pages/Misc').then((m) => ({ default: m.SearchPage })));
const FavoritesPage = lazy(() => import('../pages/Misc').then((m) => ({ default: m.FavoritesPage })));
const ComingSoon = lazy(() => import('../pages/Misc').then((m) => ({ default: m.ComingSoonPage })));
const About = lazy(() => import('../pages/Info').then((m) => ({ default: m.About })));
const DataSources = lazy(() => import('../pages/Info').then((m) => ({ default: m.DataSources })));
const Methodology = lazy(() => import('../pages/Info').then((m) => ({ default: m.Methodology })));
const Privacy = lazy(() => import('../pages/Info').then((m) => ({ default: m.Privacy })));
const Terms = lazy(() => import('../pages/Info').then((m) => ({ default: m.Terms })));
const Contact = lazy(() => import('../pages/Info').then((m) => ({ default: m.Contact })));

/** path -> component. Keep in step with routes.meta.json (a test checks the live modules). */
const components: Record<string, Page> = {
  '/': Home,
  '/compare': WorldCompare,
  '/what-if': WhatIf,
  '/big-numbers': BigNumbers,
  '/records': WorldRecords,
  '/search': SearchPage,
  '/favorites': FavoritesPage,
  '/world-pulse': ComingSoon,
  '/time-machine': ComingSoon,
  '/human-story': ComingSoon,
  '/earth-space': ComingSoon,
  '/stories': ComingSoon,
  '/about': About,
  '/data-sources': DataSources,
  '/methodology': Methodology,
  '/privacy': Privacy,
  '/terms': Terms,
  '/contact': Contact,
};

export interface RouteDef {
  path: string;
  title: string;
  description: string;
  indexable: boolean;
  Component: Page;
}

export const routes: RouteDef[] = meta
  .filter((m) => components[m.path])
  .map((m) => ({ ...m, Component: components[m.path] }));

export const DiscoveryRoute = lazy(() => import('../pages/Discovery'));
export const NotFound = lazy(() => import('../pages/Misc').then((m) => ({ default: m.NotFoundPage })));
