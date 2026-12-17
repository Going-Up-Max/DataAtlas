/** The nine Discovery Worlds. `status: 'soon'` pages exist but say plainly they are not built yet. */
export interface ModuleDef {
  id: string;
  title: string;
  tagline: string;
  description: string;
  path: string;
  status: 'live' | 'soon';
  /** For unfinished modules: what is planned and which free data it needs. */
  planned?: string[];
  needs?: string;
}

export const modules: ModuleDef[] = [
  {
    id: 'compare',
    title: 'World Compare',
    tagline: 'Compare countries & more',
    description: 'Put up to five countries side by side on population, area, density, urbanization, internet use and GDP.',
    path: '/compare',
    status: 'live',
  },
  {
    id: 'what-if',
    title: 'What If Engine',
    tagline: 'Simulate & explore',
    description: 'Run hypothetical arithmetic experiments: double every population, equalize density, put the world in one city.',
    path: '/what-if',
    status: 'live',
  },
  {
    id: 'world-pulse',
    title: 'World Pulse',
    tagline: 'Global patterns on a map',
    description: 'A globe and a 2D map coloured by population, area, density and urbanization.',
    path: '/world-pulse',
    status: 'soon',
    planned: ['Interactive 3D globe and flat-map alternative', 'Metric selector, legend and country panel', 'Country search and zoom'],
    needs: 'Natural Earth country boundaries (public domain) bundled as local TopoJSON.',
  },
  {
    id: 'time-machine',
    title: 'Time Machine',
    tagline: 'Travel through history',
    description: 'Scrub a timeline of historical population and urbanization, with honest gaps where data does not exist.',
    path: '/time-machine',
    status: 'soon',
    planned: ['Timeline slider with animated playback', 'Before-and-after comparison', 'Visible data coverage range'],
    needs: 'Historical population series from Our World in Data / UN (licence checked before bundling).',
  },
  {
    id: 'big-numbers',
    title: 'Big Numbers Lab',
    tagline: 'Visualize the unimaginable',
    description: 'Turn millions, billions and trillions into dots, time, distance, area and storage you can feel.',
    path: '/big-numbers',
    status: 'live',
  },
  {
    id: 'records',
    title: 'World Records',
    tagline: 'Discover extremes',
    description: 'Sortable rankings of mountains, rivers, islands, lakes, deserts, oceans and countries, with each definition spelled out.',
    path: '/records',
    status: 'live',
  },
  {
    id: 'human-story',
    title: 'Human Story',
    tagline: 'Our journey together',
    description: 'Population growth, urbanization and civilization milestones told with care about what is still debated.',
    path: '/human-story',
    status: 'soon',
    planned: ['Population growth timeline', 'Urbanization and city growth', 'Milestones with uncertainty marked'],
    needs: 'Curated, sourced historical datasets.',
  },
  {
    id: 'earth-space',
    title: 'Earth & Space',
    tagline: 'Beyond our world',
    description: 'Solar system explorer, planet size and gravity comparisons, and a day-and-night simulator.',
    path: '/earth-space',
    status: 'soon',
    planned: ['Planet size, distance and gravity comparison', 'Day and night and seasons simulators', 'Scale of the universe'],
    needs: 'The NASA planetary values are already bundled; the interactive explorer is not built yet.',
  },
  {
    id: 'data-stories',
    title: 'Data Stories',
    tagline: 'Read. Explore. Share.',
    description: 'Scroll-driven editorial stories with interactive charts and cited sources.',
    path: '/stories',
    status: 'soon',
    planned: ['How the world population changed over 200 years', 'How big is the Pacific Ocean?', 'The scale of the solar system'],
    needs: 'Story scripts and the scroll-transition system.',
  },
];

export const liveModules = modules.filter((m) => m.status === 'live');
export function getModule(path: string): ModuleDef | undefined {
  return modules.find((m) => m.path === path);
}
