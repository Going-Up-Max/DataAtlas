import { useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Compass, Mountain, Shuffle, Globe, Sparkles } from 'lucide-react';
import { Link, navigate } from '../../router';
import { discoveries, world, countryDatasets } from '../../data';
import { modules } from '../../data/modules';
import { dailyIndex } from '../../utils/daily';
import { useRecents } from '../../hooks/useFavorites';
import { countries } from '../../engines/comparison/metrics';
import { getRecordCategory } from '../../engines/statistics/records';
import { formatCompact, formatFull } from '../../engines/statistics/format';
import { formatRecordLong, formatRecordValue } from '../../utils/recordFormat';
import { UniversalSearch } from '../../components/search/UniversalSearch';
import { GlobeStage } from '../../components/globe/GlobeStage';
import { WorldCard } from '../../components/cards/WorldCard';
import { DiscoveryCard } from '../../components/cards/DiscoveryCard';
import { AnimatedBarChart, type BarItem } from '../../components/charts/AnimatedBarChart';
import { SourceCitation, SourceLine } from '../../components/common/SourceCitation';
import type { DatasetMeta } from '../../types';

function randomDiscoveryPath(): string {
  const d = discoveries[Math.floor(Math.random() * discoveries.length)];
  return `/discovery/${d.id}`;
}

/* ------------------------------------------------------------------ */
function Hero() {
  const indicators = [
    { icon: <Globe size={18} aria-hidden="true" />, value: `${formatFull(world.populationMillions / 1000, 2)}B`, label: 'People on Earth', sub: 'UN estimate, 2023', pos: 'right-0 top-4 sm:right-2' },
    { icon: <Mountain size={18} aria-hidden="true" />, value: `${formatFull(world.highestPointM, 0)} m`, label: 'Highest point (Everest)', sub: 'Survey of 2020', pos: 'right-0 top-[44%] sm:right-6' },
    { icon: <Compass size={18} aria-hidden="true" />, value: `${formatFull(world.surfaceAreaKm2 / 1e6, 0)}M km²`, label: 'Earth’s surface area', sub: 'CIA World Factbook', pos: 'bottom-6 right-0 sm:right-16' },
  ];
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div className="container-x grid items-center gap-6 pb-10 pt-10 lg:min-h-[640px] lg:grid-cols-[1.05fr_1fr] lg:pb-16 lg:pt-14">
        <div className="relative z-10">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-warm/40 px-3 py-1 text-xs font-semibold text-warm">
            <Sparkles size={13} aria-hidden="true" /> Understand the World. Discover the Unexpected.
          </p>
          <h1 id="hero-title" className="text-[2.6rem] font-extrabold leading-[1.02] sm:text-6xl xl:text-7xl" tabIndex={-1} data-page-heading>
            The World Is More <span className="bg-gradient-to-r from-accent to-sky-400 bg-clip-text text-transparent">Interesting</span> Than <span className="text-warm">You Think.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Explore extraordinary facts, compare the impossible, uncover hidden patterns and understand our world through interactive data.
          </p>

          <div className="mt-7 max-w-xl">
            <UniversalSearch variant="hero" />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className="btn-warm" onClick={() => navigate(randomDiscoveryPath())}>
              <Shuffle size={16} aria-hidden="true" /> Discover something
            </button>
            <span className="text-sm text-muted">or try:</span>
            {[
              ['Largest countries', '/records?c=largest-countries'],
              ['Population', '/compare?c=in,cn,us&m=population'],
              ['What if?', '/what-if'],
              ['Big numbers', '/big-numbers'],
            ].map(([label, to]) => (
              <Link key={to} to={to} className="chip">
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[560px] lg:max-w-none">
          <div className="absolute inset-0">
            <GlobeStage />
          </div>
          {indicators.map((i) => (
            <div key={i.label} className={`glass pointer-events-none absolute ${i.pos} flex items-center gap-3 px-3 py-2 animate-floaty`}>
              <span className="text-accent">{i.icon}</span>
              <span className="leading-tight">
                <span className="block font-display text-lg font-extrabold">{i.value}</span>
                <span className="block text-[11px] text-muted">{i.label}</span>
                <span className="block text-[10px] text-muted/80">{i.sub}</span>
              </span>
            </div>
          ))}
          <p className="absolute bottom-0 left-0 text-[11px] text-muted">Decorative globe · drag to rotate · markers are the countries in DataAtlas</p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function DailyDiscovery() {
  const d = useMemo(() => discoveries[dailyIndex(discoveries.length)], []);
  return (
    <section aria-labelledby="daily-title" className="container-x">
      <div className="glass grid gap-4 p-5 sm:p-6 md:grid-cols-[auto_1fr_auto] md:items-center">
        <div className="flex items-center gap-3 md:flex-col md:items-start md:gap-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-warm/40 px-3 py-1 text-xs font-semibold text-warm">
            <Clock size={12} aria-hidden="true" /> Today’s discovery
          </span>
          <span className="font-display text-3xl font-extrabold text-accent">{d.value}</span>
        </div>
        <div>
          <h2 id="daily-title" className="text-xl font-bold leading-snug sm:text-2xl">
            {d.headline}
          </h2>
          <p className="mt-1 text-sm text-muted">{d.valueLabel}</p>
          <div className="mt-2">
            <SourceLine name={d.source.name} url={d.source.url} year={d.dataYear} />
          </div>
        </div>
        <Link to={`/discovery/${d.id}`} className="btn-primary justify-self-start md:justify-self-end">
          Explore <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function ExploreWorlds() {
  return (
    <section aria-labelledby="worlds-title" className="container-x mt-14">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-1">Nine ways in</p>
          <h2 id="worlds-title" className="text-3xl font-bold">
            Explore the worlds
          </h2>
          <p className="mt-1 text-muted">Four are ready to use. The others are marked until they are built.</p>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9" role="list">
        {modules.map((m) => (
          <li key={m.id}>
            <WorldCard m={m} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function DidYouKnow() {
  const [i, setI] = useState(() => Math.floor(Math.random() * discoveries.length));
  const n = discoveries.length;
  const go = (delta: number) => setI((x) => (x + delta + n) % n);
  const d = discoveries[i];
  return (
    <section aria-labelledby="dyk-title" className="container-x mt-16">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-1">Curated, sourced, never generated</p>
          <h2 id="dyk-title" className="text-3xl font-bold">
            Wait… did you know?
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="btn-ghost !px-3" onClick={() => go(-1)} aria-label="Previous discovery">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <span className="min-w-[3.5rem] text-center text-sm tabular-nums text-muted" aria-hidden="true">
            {i + 1} / {n}
          </span>
          <button type="button" className="btn-ghost !px-3" onClick={() => go(1)} aria-label="Next discovery">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button type="button" className="btn-ghost" onClick={() => setI(Math.floor(Math.random() * n))}>
            <Shuffle size={16} aria-hidden="true" /> Random
          </button>
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <DiscoveryCard key={d.id} d={d} />
      </div>
      <p className="sr-only">
        Discovery {i + 1} of {n}
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ */
interface Tab {
  id: string;
  label: string;
  title: string;
  to: string;
  items: BarItem[];
  datasets?: DatasetMeta[];
  source?: { name: string; url: string; year: number };
  note?: string;
}

function buildTabs(): Tab[] {
  const tabs: Tab[] = [];
  const largest = getRecordCategory('largest-countries');
  const populous = getRecordCategory('most-populous');
  const mountains = getRecordCategory('mountains');

  if (largest)
    tabs.push({
      id: 'largest',
      label: 'Largest countries',
      title: 'The ten largest countries by area',
      to: '/records?c=largest-countries',
      items: largest.entries.map((e) => ({ id: e.name, label: e.name, value: e.value, display: formatRecordValue(largest, e.value), detail: formatRecordLong(largest, e.value) })),
      datasets: [countryDatasets.area],
      note: largest.scopeNote,
    });
  if (populous)
    tabs.push({
      id: 'populous',
      label: 'Population',
      title: 'The ten most populous countries',
      to: '/compare?c=in,cn,us,id,pk&m=population',
      items: populous.entries.map((e) => ({ id: e.name, label: e.name, value: e.value, display: formatRecordValue(populous, e.value), detail: formatRecordLong(populous, e.value) })),
      datasets: [countryDatasets.population],
      note: populous.scopeNote,
    });

  const top8 = [...countries].filter((c) => c.population != null && c.urbanPct != null).sort((a, b) => b.population! - a.population!).slice(0, 8);
  tabs.push({
    id: 'urban',
    label: 'Urbanization',
    title: 'How urban are the most populous countries?',
    to: `/compare?c=${top8.slice(0, 5).map((c) => c.id).join(',')}&m=urbanPct`,
    items: top8.map((c) => ({ id: c.id, label: c.name, value: c.urbanPct, display: `${c.urbanPct}%`, detail: `${c.urbanPct}% of people live in urban areas` })),
    datasets: [countryDatasets.urbanPct],
    note: 'Share of population living in urban areas; national definitions of "urban" differ.',
  });

  if (mountains)
    tabs.push({
      id: 'mountains',
      label: 'Extreme records',
      title: 'The ten highest mountains',
      to: '/records?c=mountains',
      items: mountains.entries.map((e) => ({ id: e.name, label: e.name, value: e.value, display: formatRecordValue(mountains, e.value), detail: formatRecordLong(mountains, e.value), sublabel: e.location })),
      source: { name: mountains.source.name, url: mountains.source.url, year: mountains.dataYear },
      note: mountains.definitionNote,
    });
  return tabs;
}

function PopularExplorations() {
  const tabs = useMemo(buildTabs, []);
  const [active, setActive] = useState(tabs[0]?.id);
  const tab = tabs.find((t) => t.id === active) ?? tabs[0];
  if (!tab) return null;
  return (
    <section aria-labelledby="popular-title" className="container-x mt-16">
      <p className="eyebrow mb-1">Interactive</p>
      <h2 id="popular-title" className="mb-5 text-3xl font-bold">
        Popular explorations
      </h2>
      <div className="glass p-5 sm:p-6">
        <div role="tablist" aria-label="Popular explorations" className="mb-5 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={t.id === tab.id} aria-controls="popular-panel" className="chip" onClick={() => setActive(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <div role="tabpanel" id="popular-panel" aria-labelledby={`tab-${tab.id}`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold">{tab.title}</h3>
            <Link to={tab.to} className="btn-ghost">
              Open full view <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <AnimatedBarChart key={tab.id} items={tab.items} ariaLabel={tab.title} />
          {tab.note && <p className="mt-4 text-xs text-muted">{tab.note}</p>}
          <div className="mt-3">
            {tab.datasets ? <SourceCitation datasets={tab.datasets} /> : tab.source ? <SourceLine name={tab.source.name} url={tab.source.url} year={tab.source.year} /> : null}
          </div>
        </div>
        <p className="mt-4 border-t border-line/10 pt-3 text-xs text-muted">
          Planet sizes and historical population changes arrive with Earth &amp; Space and Time Machine; they are not shown here until the data and views exist.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function StoriesTeaser() {
  const story = modules.find((m) => m.id === 'data-stories');
  const planned = story?.planned ?? [];
  return (
    <section aria-labelledby="stories-title" className="container-x mt-16">
      <div className="glass relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
        <p className="eyebrow mb-1">Editorial · in development</p>
        <h2 id="stories-title" className="text-3xl font-bold">
          Data Stories
        </h2>
        <p className="mt-2 max-w-2xl text-muted">Scroll-driven stories with interactive charts and cited sources. The story system is not built yet; these are the first three planned. Until then, each discovery above links to its sources.</p>
        <ul className="mt-5 grid gap-3 md:grid-cols-3" role="list">
          {planned.map((p) => (
            <li key={p} className="rounded-xl border border-line/15 bg-elev/50 p-4">
              <span className="mb-2 inline-flex items-center gap-1 rounded-full border border-warm/40 px-2 py-0.5 text-[10px] font-semibold text-warm">Planned</span>
              <p className="font-semibold leading-snug">{p}</p>
            </li>
          ))}
        </ul>
        <Link to="/stories" className="btn-ghost mt-5">
          See the plan <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

function Recents() {
  const { items, clear } = useRecents();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="recent-title" className="container-x mt-16">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="recent-title" className="text-xl font-bold">
          Recently explored
        </h2>
        <button type="button" className="text-xs text-muted underline hover:text-accent" onClick={clear}>
          Clear
        </button>
      </div>
      <ul className="flex flex-wrap gap-2" role="list">
        {items.map((r) => (
          <li key={r.to}>
            <Link to={r.to} className="chip">
              {r.title}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">Stored only in this browser.</p>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <DailyDiscovery />
      <ExploreWorlds />
      <DidYouKnow />
      <PopularExplorations />
      <StoriesTeaser />
      <Recents />
      <p className="container-x mt-10 text-xs text-muted">
        {countries.length} countries are bundled so far; world total {formatCompact(world.populationMillions * 1e6)} people (UN 2023 estimate). All figures are static datasets labelled with their year, none are live.
      </p>
    </>
  );
}
