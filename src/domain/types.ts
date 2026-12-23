export type GradeId = 'A' | 'B' | 'C';
export const GRADE_IDS: GradeId[] = ['A', 'B', 'C'];

/** 'feature' is shown to the client. 'cost' is internal only. */
export type ItemKind = 'feature' | 'cost';

export interface Item {
  id: string;
  kind: ItemKind;
  name: string;
  description: string;
  quantity: number;
  spec: string;
  /** Internal cost of ONE unit in LKR. null = not entered yet. */
  unitCost: number | null;
}

export interface Grade {
  /** Selling price in LKR. null = not set. */
  price: number | null;
  items: Item[];
}

export interface Package {
  id: string;
  serviceId: string;
  name: string;
  grades: Record<GradeId, Grade>;
}

export interface Business {
  name: string;
  phone: string;
  email: string;
  address: string;
  terms: string;
}

export interface Client {
  name: string;
  phone: string;
  eventDate: string;
  venue: string;
}

export interface QuoteDraft {
  packageId: string;
  grade: GradeId;
  client: Client;
  validUntil: string;
  notes: string;
}

/** A frozen copy. Nothing here points back to the live package. */
export interface Quotation {
  id: string;
  number: string;
  issuedOn: string;
  serviceId: string;
  packageName: string;
  grade: GradeId;
  price: number;
  features: Pick<Item, 'name' | 'description' | 'quantity' | 'spec'>[];
  internalCost: number;
  missingCosts: number;
  client: Client;
  validUntil: string;
  notes: string;
  business: Business;
}

export interface AppData {
  version: 1;
  packages: Package[];
  quotations: Quotation[];
  business: Business;
  nextQuoteNumber: number;
}
