import type { Business, CostItem, Grade, Item, Package, Quotation, QuoteDraft, QuoteLine } from './types';
import { isoDate, uid } from '../lib/format';

const cents = (n: number) => Math.round(n * 100);
const fromCents = (c: number) => c / 100;

/** Cost of one unit: from the linked cost item when there is one. null = unknown. */
export function unitCostOf(i: Item, costItems: CostItem[]): number | null {
  if (i.costItemId) return costItems.find((c) => c.id === i.costItemId)?.unitCost ?? null;
  return i.unitCost;
}

/** Work in cents so that decimal quantities and costs add up exactly. */
export const lineCost = (i: Item, costItems: CostItem[]) =>
  fromCents(Math.round(i.quantity * cents(unitCostOf(i, costItems) ?? 0)));

export function totals(grade: Grade, costItems: CostItem[]) {
  const cost = fromCents(grade.items.reduce((sum, i) => sum + cents(lineCost(i, costItems)), 0));
  const missing = grade.items.filter((i) => unitCostOf(i, costItems) === null).length;
  const profit = grade.price === null ? null : fromCents(cents(grade.price) - cents(cost));
  const margin = profit === null || !grade.price ? null : (profit / grade.price) * 100;
  return { cost, profit, margin, missing };
}

/** How many package lines use a cost item. */
export const usesOf = (costItemId: string, packages: Package[]) =>
  packages.reduce((n, p) => n + Object.values(p.grades)
    .reduce((m, g) => m + g.items.filter((i) => i.costItemId === costItemId).length, 0), 0);

export const discountOf = (subtotal: number, percent: number) =>
  fromCents(Math.round(cents(subtotal) * percent / 100));

/** Returns null while any chosen grade has no price. */
export function buildQuotation(
  packages: Package[], costItems: CostItem[], draft: QuoteDraft, business: Business, sequence: number,
): Quotation | null {
  const lines: QuoteLine[] = [];
  let serviceId = 'wedding';
  for (const l of draft.lines) {
    const pkg = packages.find((p) => p.id === l.packageId) ?? packages[0];
    if (!pkg) return null;
    const grade = pkg.grades[l.grade];
    if (grade.price === null) return null;
    const { cost, missing } = totals(grade, costItems);
    serviceId = pkg.serviceId;
    lines.push({
      packageName: pkg.name,
      grade: l.grade,
      price: grade.price,
      features: grade.items
        .filter((i) => i.kind === 'feature')
        .map(({ name, description, quantity, spec }) => ({ name, description, quantity, spec })),
      internalCost: cost,
      missingCosts: missing,
    });
  }
  if (lines.length === 0) return null;

  const subtotal = fromCents(lines.reduce((s, l) => s + cents(l.price), 0));
  const discountPercent = Math.min(100, Math.max(0, draft.discountPercent ?? 0));
  const discount = discountOf(subtotal, discountPercent);
  const today = isoDate();
  return {
    id: uid(),
    number: `INV-${today.slice(0, 4)}-${String(sequence).padStart(3, '0')}`,
    issuedOn: today,
    serviceId,
    lines,
    subtotal,
    discountPercent,
    discount,
    total: fromCents(cents(subtotal) - cents(discount)),
    internalCost: fromCents(lines.reduce((s, l) => s + cents(l.internalCost), 0)),
    missingCosts: lines.reduce((s, l) => s + l.missingCosts, 0),
    client: { ...draft.client },
    validUntil: draft.validUntil,
    notes: draft.notes,
    business: { ...business },
  };
}
