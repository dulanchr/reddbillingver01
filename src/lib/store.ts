import { useEffect, useState } from 'react';
import type { AppData } from '../domain/types';
import { GRADE_IDS } from '../domain/types';
import { SERVICES } from '../domain/services';

const KEY = 'wedding-studio:v1';
const BROKEN_KEY = `${KEY}:unreadable`;

export const initialData = (): AppData => ({
  version: 1,
  packages: SERVICES.flatMap((s) => s.seedPackages()),
  quotations: [],
  business: {
    name: 'Your Studio Name', phone: '', email: '', address: '',
    terms: 'This quotation is valid until the date shown above.',
  },
  nextQuoteNumber: 1,
});

export function isAppData(v: unknown): v is AppData {
  const d = v as AppData;
  return !!d && d.version === 1 && Array.isArray(d.quotations) && !!d.business &&
    typeof d.nextQuoteNumber === 'number' && Array.isArray(d.packages) && d.packages.length > 0 &&
    d.packages.every((p) => GRADE_IDS.every((g) => Array.isArray(p.grades?.[g]?.items)));
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (isAppData(parsed)) return parsed;
      } catch { /* fall through and keep a copy */ }
      localStorage.setItem(BROKEN_KEY, raw);
    }
  } catch { /* storage blocked */ }
  return initialData();
}

export function useAppData() {
  const [data, setData] = useState<AppData>(load);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [data]);

  // Keep two open tabs from overwriting each other.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        const next = JSON.parse(e.newValue);
        if (isAppData(next)) setData((cur) => (JSON.stringify(cur) === e.newValue ? cur : next));
      } catch { /* ignore */ }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return { data, setData, saveFailed };
}

export type Update = (fn: (d: AppData) => AppData) => void;
