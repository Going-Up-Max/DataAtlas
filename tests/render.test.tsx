/**
 * Render smoke test: server-renders every page for many URL states and fails on a crash or on
 * visible garbage such as "NaN", "undefined" or "Infinity". It does not replace a browser test;
 * effects, canvas and WebGL never run here.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ComponentType } from 'react';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

function setLocation(url: string) {
  const u = new URL(url, 'http://x.test');
  (globalThis as unknown as { window: unknown }).window = {
    location: { pathname: u.pathname, search: u.search, origin: 'http://x.test' },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener() {},
    removeEventListener() {},
    localStorage: { getItem: () => null, setItem() {} },
    scrollTo() {},
    history: { pushState() {}, replaceState() {} },
    devicePixelRatio: 1,
  };
}

async function load(path: string, name = 'default'): Promise<ComponentType> {
  setLocation('/');
  const mod = (await import(path)) as Record<string, ComponentType>;
  return mod[name];
}

function render(Comp: ComponentType, url: string): string {
  setLocation(url);
  return renderToString(createElement(Comp));
}

function assertClean(html: string, label: string) {
  for (const bad of ['NaN', 'undefined', 'Infinity', '[object Object]']) {
    assert.ok(!html.includes(bad), `${label}: output contains "${bad}" near: ${html.slice(Math.max(0, html.indexOf(bad) - 80), html.indexOf(bad) + 80)}`);
  }
  assert.ok(html.length > 200, `${label}: output is suspiciously short`);
}

test('home page renders its sections', async () => {
  const Home = await load('../src/pages/Home/index.tsx');
  const html = render(Home, '/');
  assertClean(html, 'home');
  for (const s of ['The World Is More', 'Today’s discovery', 'Explore the worlds', 'Wait… did you know?', 'Popular explorations', 'Data Stories', 'Not built yet']) {
    assert.ok(html.includes(s), `home is missing "${s}"`);
  }
});

test('compare page: selections, metrics and edge cases', async () => {
  const Page = await load('../src/pages/WorldCompare/index.tsx');
  const urls = [
    '/compare',
    '/compare?c=in,jp,us&m=density',
    '/compare?c=mc,mn&m=density',
    '/compare?c=pk,ng&m=internetPct',
    '/compare?c=none',
    '/compare?c=in',
    '/compare?c=in,cn,us,id,br,jp,ru&m=gdp',
    '/compare?c=zz,in&m=bogus',
  ];
  for (const u of urls) assertClean(render(Page, u), u);
  const html = render(Page, '/compare?c=in,jp&m=population');
  assert.ok(html.includes('India') && html.includes('Japan') && html.includes('All values'));
  assert.ok(render(Page, '/compare?c=pk,ng&m=internetPct').includes('Data unavailable'));
  assert.ok(render(Page, '/compare?c=none').includes('No countries selected'));
});

test('what-if page: every scenario and parameter extreme', async () => {
  const Page = await load('../src/pages/WhatIf/index.tsx');
  const urls = [
    '/what-if', '/what-if?s=double&k=0.5', '/what-if?s=double&k=99', '/what-if?s=equal-density', '/what-if?s=equal-area',
    '/what-if?s=redistribute&b=0', '/what-if?s=redistribute&b=1', '/what-if?s=one-city&ref=texas', '/what-if?s=one-city&ref=nyc',
    '/what-if?s=one-city&ref=bogus', '/what-if?s=nope', '/what-if?show=none', '/what-if?s=equal-area&show=mc,va',
  ];
  for (const u of urls) assertClean(render(Page, u), u);
  const html = render(Page, '/what-if?s=one-city&ref=texas');
  assert.ok(html.includes('Assumptions') && html.includes('How it is calculated') && html.includes('Hypothetical arithmetic, not a forecast'));
});

test('big numbers page: parsing and units', async () => {
  const Page = await load('../src/pages/BigNumbers/index.tsx');
  const urls = ['/big-numbers', '/big-numbers?n=1000000000&u=seconds', '/big-numbers?n=384400&u=km', '/big-numbers?n=695662&u=km2', '/big-numbers?n=3e9&u=bytes', '/big-numbers?n=abc', '/big-numbers?n=0.5', '/big-numbers?n=1e30&u=count', '/big-numbers?n=5&u=nope'];
  for (const u of urls) assertClean(render(Page, u), u);
  assert.ok(render(Page, '/big-numbers?n=1000000000&u=seconds').includes('31.7 years'));
});

test('records page: every category, search and empty result', async () => {
  const Page = await load('../src/pages/WorldRecords/index.tsx');
  const { allRecordCategories } = await import('../src/engines/statistics/records.ts');
  for (const c of allRecordCategories()) {
    const html = render(Page, `/records?c=${c.id}`);
    assertClean(html, c.id);
    assert.ok(html.includes(c.definitionNote.slice(0, 30).replace(/'/g, '&#x27;')) || html.includes('What is being measured'), `${c.id} shows its definition`);
  }
  assertClean(render(Page, '/records?c=rivers&q=nile'), 'search');
  assert.ok(render(Page, '/records?c=rivers&q=zzzz').includes('Nothing matches'));
  assertClean(render(Page, '/records?c=bogus'), 'unknown category falls back');
});

test('discovery pages: every discovery plus a missing one', async () => {
  const Page = await load('../src/pages/Discovery/index.tsx');
  const { discoveries } = await import('../src/data/index.ts');
  for (const d of discoveries) {
    const html = render(Page, `/discovery/${d.id}`);
    assertClean(html, d.id);
    assert.ok(html.includes('Related discoveries'));
  }
  assert.ok(render(Page, '/discovery/nope').includes('could not find that discovery'));
});

test('info, search, favorites and coming-soon pages', async () => {
  const info = await import('../src/pages/Info/index.tsx');
  for (const k of ['About', 'DataSources', 'Methodology', 'Privacy', 'Terms', 'Contact'] as const) {
    assertClean(render(info[k] as ComponentType, '/x'), k);
  }
  assert.ok(render(info.DataSources as ComponentType, '/data-sources').includes('provisional'));
  const misc = await import('../src/pages/Misc/index.tsx');
  assertClean(render(misc.SearchPage as ComponentType, '/search'), 'search empty');
  assertClean(render(misc.SearchPage as ComponentType, '/search?q=india%20vs%20japan'), 'search intent');
  assert.ok(render(misc.SearchPage as ComponentType, '/search?q=zzzzqq').includes('Nothing found'));
  assert.ok(render(misc.FavoritesPage as ComponentType, '/favorites').includes('No favorites yet'));
  for (const p of ['/world-pulse', '/time-machine', '/human-story', '/earth-space', '/stories']) {
    const html = render(misc.ComingSoonPage as ComponentType, p);
    assertClean(html, p);
    assert.ok(html.includes('not built yet'), `${p} says it is not built`);
  }
  assertClean(render(misc.NotFoundPage as ComponentType, '/nope'), '404');
});

test('layout chrome renders', async () => {
  const { Header } = await import('../src/components/layout/Header.tsx');
  const { Footer } = await import('../src/components/layout/Footer.tsx');
  assertClean(render(Header as ComponentType, '/'), 'header');
  assertClean(render(Footer as ComponentType, '/'), 'footer');
});
