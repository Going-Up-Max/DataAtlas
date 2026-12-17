import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';

/** Saved discoveries. Only ids are stored, and only in this browser. */
export function useFavorites() {
  const [ids, setIds] = useLocalStorage<string[]>('da:favorites', []);
  const isFavorite = useCallback((id: string) => ids.includes(id), [ids]);
  const toggle = useCallback(
    (id: string) => setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    [setIds],
  );
  return { ids, isFavorite, toggle };
}

export interface RecentItem {
  to: string;
  title: string;
  at: number;
}

const MAX_RECENT = 8;

/** Recently explored pages (path + title only). */
export function useRecents() {
  const [items, setItems] = useLocalStorage<RecentItem[]>('da:recent', []);
  const add = useCallback(
    (to: string, title: string) =>
      setItems((prev) => [{ to, title, at: Date.now() }, ...prev.filter((x) => x.to !== to)].slice(0, MAX_RECENT)),
    [setItems],
  );
  const clear = useCallback(() => setItems([]), [setItems]);
  return { items, add, clear };
}
