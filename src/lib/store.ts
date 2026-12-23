import { useEffect, useState } from 'react';
import type { AppData, Business, Item, Quotation } from '../domain/types';
import { GRADE_IDS } from '../domain/types';
import { SERVICES, seedCostItems } from '../domain/services';

const KEY = 'wedding-studio:v1';
const BROKEN_KEY = `${KEY}:unreadable`;

export const DEFAULT_BRAND = '#682d5c';

const defaultBusiness = (): Business => ({
  name: 'Your Studio Name', tagline: '', phone: '', email: '', website: '', address: '',
  logo: '', brandColor: DEFAULT_BRAND,
  terms: 'Payment is due by the date shown above.', paymentDetails: '',
});

/** The default terms before documents became invoices. Replaced only if never edited. */
const OLD_DEFAULT_TERMS = 'This quotation is valid until the date shown above.';
const currentBusiness = (b: any): Business => {
  const out = fillBusiness(b);
  return out.terms === OLD_DEFAULT_TERMS ? { ...out, terms: defaultBusiness().terms } : out;
};

export const initialData = (): AppData => ({
  version: 2,
  costItems: seedCostItems(),
  packages: SERVICES.flatMap((s) => s.seedPackages()),
  quotations: [],
  business: defaultBusiness(),
  nextQuoteNumber: 1,
});

/* eslint-disable @typescript-eslint/no-explicit-any */
const fillBusiness = (b: any): Business => ({ ...defaultBusiness(), ...b });

/** Version 1 quotations held a single package. */
const upgradeQuotation = (q: any): Quotation => {
  if (Array.isArray(q.lines)) return { ...q, business: fillBusiness(q.business) };
  return {
    id: q.id, number: q.number, issuedOn: q.issuedOn, serviceId: q.serviceId,
    lines: [{
      packageName: q.packageName, grade: q.grade, price: q.price, features: q.features ?? [],
      internalCost: q.internalCost ?? 0, missingCosts: q.missingCosts ?? 0,
    }],
    subtotal: q.price, discountPercent: 0, discount: 0, total: q.price,
    internalCost: q.internalCost ?? 0, missingCosts: q.missingCosts ?? 0,
    client: q.client, validUntil: q.validUntil ?? '', notes: q.notes ?? '',
    business: fillBusiness(q.business),
  };
};

/** Accepts saved data or a backup from any version and returns current data, or null if unusable. */
export function upgrade(v: unknown): AppData | null {
  const d = v as any;
  if (!d || (d.version !== 1 && d.version !== 2)) return null;
  if (!Array.isArray(d.quotations) || !d.business || typeof d.nextQuoteNumber !== 'number') return null;
  if (!Array.isArray(d.packages) || d.packages.length === 0) return null;
  if (!d.packages.every((p: any) => GRADE_IDS.every((g) => Array.isArray(p.grades?.[g]?.items)))) return null;
  if (d.version === 2) return { ...d, business: currentBusiness(d.business) } as AppData;
  return {
    version: 2,
    costItems: seedCostItems(),
    packages: d.packages.map((p: any) => ({
      ...p,
      grades: Object.fromEntries(GRADE_IDS.map((g) => [g, {
        ...p.grades[g],
        items: p.grades[g].items.map((i: any): Item => ({ ...i, costItemId: null })),
      }])),
    })),
    quotations: d.quotations.map(upgradeQuotation),
    business: currentBusiness(d.business),
    nextQuoteNumber: d.nextQuoteNumber,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      try {
        const parsed = upgrade(JSON.parse(raw));
        if (parsed) return parsed;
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
        const next = upgrade(JSON.parse(e.newValue));
        if (next) setData((cur) => (JSON.stringify(cur) === e.newValue ? cur : next));
      } catch { /* ignore */ }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return { data, setData, saveFailed };
}

export type Update = (fn: (d: AppData) => AppData) => void;
