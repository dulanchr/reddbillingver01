import type { Grade, GradeId, Item, Package, Quotation, QuoteDraft, Business } from './types';
import { isoDate, uid } from '../lib/format';

/** Work in cents so that decimal quantities and costs add up exactly. */
export const lineCost = (i: Item) => Math.round(i.quantity * (i.unitCost ?? 0) * 100) / 100;

export function totals(grade: Grade) {
  const cost = grade.items.reduce((sum, i) => sum + Math.round(lineCost(i) * 100), 0) / 100;
  const missing = grade.items.filter((i) => i.unitCost === null).length;
  const profit = grade.price === null ? null : Math.round((grade.price - cost) * 100) / 100;
  const margin = profit === null || !grade.price ? null : (profit / grade.price) * 100;
  return { cost, profit, margin, missing };
}

export function buildQuotation(
  pkg: Package, draft: QuoteDraft, business: Business, sequence: number,
): Quotation | null {
  const grade = pkg.grades[draft.grade as GradeId];
  if (grade.price === null) return null;
  const { cost, missing } = totals(grade);
  const today = isoDate();
  return {
    id: uid(),
    number: `Q-${today.slice(0, 4)}-${String(sequence).padStart(3, '0')}`,
    issuedOn: today,
    serviceId: pkg.serviceId,
    packageName: pkg.name,
    grade: draft.grade,
    price: grade.price,
    features: grade.items
      .filter((i) => i.kind === 'feature')
      .map(({ name, description, quantity, spec }) => ({ name, description, quantity, spec })),
    internalCost: cost,
    missingCosts: missing,
    client: { ...draft.client },
    validUntil: draft.validUntil,
    notes: draft.notes,
    business: { ...business },
  };
}
