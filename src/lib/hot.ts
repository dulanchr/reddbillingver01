import { useEffect, useRef } from 'react';

type Hot<T> = { data?: T; snapshot?: (fn: () => T) => void; ready?: (fn: (data?: T) => void) => void };

/** Keeps unsaved screen state when a hosted page is updated while open. No-op elsewhere. */
export function useHotState<T extends object>(state: T, restore: (saved: T) => void) {
  const latest = useRef(state);
  latest.current = state;
  useEffect(() => {
    const hot = (window as unknown as { claude?: { hot?: Hot<T> } }).claude?.hot;
    if (!hot) return;
    hot.snapshot?.(() => latest.current);
    const apply = (saved?: T) => { if (saved && 'draft' in saved) restore(saved); };
    if (hot.ready) hot.ready(apply); else apply(hot.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
