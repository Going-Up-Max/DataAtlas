import { useCallback, useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';

export type ThemePref = 'dark' | 'light' | 'system';

function resolve(pref: ThemePref): 'dark' | 'light' {
  if (pref === 'system') return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  return pref;
}

export function useTheme() {
  const [pref, setPref] = useLocalStorage<ThemePref>('da:theme', 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolve(pref));
  }, [pref]);

  const toggle = useCallback(() => {
    setPref((p) => (resolve(p) === 'dark' ? 'light' : 'dark'));
  }, [setPref]);

  return { theme: resolve(pref), toggle };
}
