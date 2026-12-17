/**
 * Universal search over a local, in-memory index. No network, no search API.
 */
import { discoveries } from '../../data';
import { modules } from '../../data/modules';
import { countries } from '../comparison/metrics';
import { allRecordCategories } from '../statistics/records';
import { parseNumber } from '../visualization/numberEngine';
import type { SearchItem, SearchKind } from '../../types';

const COUNTRY_ALIASES: Record<string, string[]> = {
  us: ['usa', 'u.s.', 'america', 'united states of america', 'the states'],
  gb: ['uk', 'u.k.', 'britain', 'great britain', 'england'],
  tr: ['turkey', 'turkiye'],
  cd: ['congo', 'drc', 'democratic republic of the congo'],
  kr: ['korea', 'republic of korea'],
  ru: ['russian federation'],
  va: ['vatican', 'holy see'],
  cn: ['prc', "people's republic of china"],
  sa: ['saudi'],
  za: ['south africa rsa'],
};

/** Lowercases and strips accents so "Türkiye" matches "turkiye". */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

const CONCEPTS: { id: string; title: string; subtitle: string; n: number; keywords: string[] }[] = [
  { id: 'million', title: 'What is one million?', subtitle: 'Concept · see it as dots and seconds', n: 1e6, keywords: ['million', '1000000', '1,000,000', 'big number'] },
  { id: 'billion', title: 'What is one billion?', subtitle: 'Concept · see it as dots and seconds', n: 1e9, keywords: ['billion', '1000000000', 'big number'] },
  { id: 'trillion', title: 'What is one trillion?', subtitle: 'Concept · see it as dots and seconds', n: 1e12, keywords: ['trillion', 'big number'] },
];

let cache: SearchItem[] | null = null;

export function buildIndex(): SearchItem[] {
  if (cache) return cache;
  const items: SearchItem[] = [];

  for (const m of modules) {
    items.push({
      id: `tool:${m.id}`,
      kind: 'Tool',
      title: m.title,
      subtitle: m.status === 'live' ? m.description : `${m.tagline} · not built yet`,
      to: m.path,
      keywords: [m.tagline, m.id],
    });
  }
  items.push({
    id: 'tool:sources',
    kind: 'Tool',
    title: 'Data sources',
    subtitle: 'Where every number comes from, with licences and verification status',
    to: '/data-sources',
    keywords: ['methodology', 'licence', 'license', 'citation', 'source'],
  });

  for (const c of countries) {
    items.push({
      id: `country:${c.id}`,
      kind: 'Country',
      title: c.name,
      subtitle: `${c.continent} · compare on population, area, density and more`,
      to: `/compare?c=${c.id}`,
      keywords: [c.continent, ...(COUNTRY_ALIASES[c.id] ?? [])],
    });
  }

  for (const r of allRecordCategories()) {
    items.push({
      id: `record:${r.id}`,
      kind: 'Record',
      title: r.title,
      subtitle: r.description,
      to: `/records?c=${r.id}`,
      keywords: ['ranking', 'record', 'largest', 'longest', 'highest', 'deepest', 'smallest', r.unit],
    });
  }

  for (const d of discoveries) {
    items.push({
      id: `discovery:${d.id}`,
      kind: 'Discovery',
      title: d.headline,
      subtitle: `${d.category} · ${d.value}`,
      to: `/discovery/${d.id}`,
      keywords: [d.category, d.valueLabel],
    });
  }

  for (const c of CONCEPTS) {
    items.push({ id: `concept:${c.id}`, kind: 'Concept', title: c.title, subtitle: c.subtitle, to: `/big-numbers?n=${c.n}`, keywords: c.keywords });
  }
  items.push(
    { id: 'concept:density', kind: 'Concept', title: 'Population density', subtitle: 'People per km², compare any countries', to: '/compare?c=mc,sg,bd,mn&m=density', keywords: ['crowded', 'people per square kilometre'] },
    { id: 'concept:history', kind: 'Concept', title: 'Historical population', subtitle: 'Time Machine · not built yet', to: '/time-machine', keywords: ['history', 'time series', 'past'] },
    { id: 'concept:planets', kind: 'Concept', title: 'Planet size', subtitle: 'Earth & Space · not built yet', to: '/earth-space', keywords: ['planet', 'solar system', 'gravity', 'space'] },
  );

  cache = items;
  return items;
}

function scoreItem(item: SearchItem, tokens: string[]): number {
  const title = normalize(item.title);
  const sub = normalize(item.subtitle);
  const kws = item.keywords.map(normalize);
  let total = 0;
  for (const t of tokens) {
    let s = 0;
    if (title === t) s = 100;
    else if (title.startsWith(t)) s = 80;
    else if (title.split(/[\s—–-]+/).some((w) => w.startsWith(t))) s = 60;
    else if (kws.some((k) => k === t)) s = 55;
    else if (kws.some((k) => k.split(' ').some((w) => w.startsWith(t)))) s = 45;
    else if (title.includes(t)) s = 30;
    else if (kws.some((k) => k.includes(t))) s = 25;
    else if (sub.includes(t)) s = 10;
    if (s === 0) return 0; // every token has to match somewhere
    total += s;
  }
  return total;
}

export interface SearchIntent {
  kind: 'compare' | 'number';
  label: string;
  to: string;
}

export interface SearchGroup {
  kind: SearchKind;
  items: SearchItem[];
}

export interface SearchResponse {
  query: string;
  intent: SearchIntent | null;
  groups: SearchGroup[];
  total: number;
}

const KIND_ORDER: SearchKind[] = ['Country', 'Record', 'Discovery', 'Tool', 'Concept'];

/** Looks a country up by name or alias; returns its id. */
export function resolveCountryId(text: string): string | null {
  const t = normalize(text).replace(/^the\s+/, '');
  if (!t) return null;
  for (const c of countries) {
    if (normalize(c.name) === t) return c.id;
    if ((COUNTRY_ALIASES[c.id] ?? []).some((a) => normalize(a) === t)) return c.id;
    if (c.id === t) return c.id;
  }
  return null;
}

export function detectIntent(query: string): SearchIntent | null {
  const q = query.trim();
  if (!q) return null;

  const parts = q.split(/\s+(?:vs\.?|versus|v|compared to|compared with)\s+/i);
  if (parts.length >= 2) {
    const ids = parts.map(resolveCountryId);
    if (ids.every((i): i is string => i != null) && new Set(ids).size >= 2) {
      const unique = [...new Set(ids)].slice(0, 5);
      const names = unique.map((id) => countries.find((c) => c.id === id)?.name ?? id);
      return { kind: 'compare', label: `Compare ${names.join(' vs ')}`, to: `/compare?c=${unique.join(',')}&m=population` };
    }
  }

  const n = parseNumber(q);
  if (n != null && /[\d]|million|billion|trillion|thousand/i.test(q)) {
    return { kind: 'number', label: `Visualize ${n.toLocaleString('en-US')}`, to: `/big-numbers?n=${n}` };
  }
  return null;
}

export function search(query: string, limitPerGroup = 5): SearchResponse {
  const q = normalize(query);
  const intent = detectIntent(query);
  if (!q) return { query, intent: null, groups: [], total: 0 };

  const tokens = q.split(' ').filter((t) => t.length > 0 && !['the', 'of', 'a', 'in', 'vs', 'vs.', 'versus'].includes(t));
  const scored = buildIndex()
    .map((item) => ({ item, score: scoreItem(item, tokens.length ? tokens : [q]) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));

  const groups: SearchGroup[] = KIND_ORDER.map((kind) => ({
    kind,
    items: scored.filter((x) => x.item.kind === kind).map((x) => x.item).slice(0, limitPerGroup),
  })).filter((g) => g.items.length > 0);

  return { query, intent, groups, total: groups.reduce((n, g) => n + g.items.length, 0) };
}

/** Starter suggestions for an empty search box. */
export const suggestions: { label: string; query: string }[] = [
  { label: 'India vs Japan', query: 'India vs Japan' },
  { label: 'Largest countries', query: 'largest countries' },
  { label: 'Population density', query: 'population density' },
  { label: 'What is one trillion?', query: 'what is one trillion' },
  { label: 'Planet size', query: 'planet size' },
  { label: 'Historical population', query: 'historical population' },
];
