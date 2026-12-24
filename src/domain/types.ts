export type GradeId = 'A' | 'B' | 'C';
export const GRADE_IDS: GradeId[] = ['A', 'B', 'C'];

/** Something the studio pays for, priced once and reused in packages. */
export interface CostItem {
  id: string;
  name: string;
  /** Size or other detail, e.g. "12x24, 15 pages". */
  spec: string;
  /** Free-text group, e.g. Albums, Prints, Staff. */
  category: string;
  /** What one unit is, e.g. "album", "day". */
  unit: string;
  /** Cost of ONE unit in LKR. null = not entered yet. */
  unitCost: number | null;
  notes: string;
}

/** 'feature' is shown to the client. 'cost' is internal only. */
export type ItemKind = 'feature' | 'cost';

export interface Item {
  id: string;
  kind: ItemKind;
  name: string;
  description: string;
  quantity: number;
  spec: string;
  /** When set, the cost per unit comes from this cost item and unitCost is ignored. */
  costItemId: string | null;
  /** Internal cost of ONE unit in LKR, for lines not linked to a cost item. null = not entered yet. */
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
  tagline: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  /** Image as a data: URL, or '' for none. */
  logo: string;
  /** Hex colour used on the invoice, e.g. #682d5c. */
  brandColor: string;
  terms: string;
  /** Bank account or other payment instructions. */
  paymentDetails: string;
}

export interface Client {
  name: string;
  phone: string;
  eventDate: string;
  venue: string;
}

export interface DraftLine {
  packageId: string;
  grade: GradeId;
}

export interface QuoteDraft {
  lines: DraftLine[];
  /** 0 to 100. null = no discount. */
  discountPercent: number | null;
  client: Client;
  validUntil: string;
  notes: string;
}

export type Feature = Pick<Item, 'name' | 'description' | 'quantity' | 'spec'>;

/** One package in an invoice, frozen when saved. */
export interface QuoteLine {
  packageName: string;
  grade: GradeId;
  price: number;
  features: Feature[];
  internalCost: number;
  missingCosts: number;
}

/** A frozen copy. Nothing here points back to the live packages or cost items. */
export interface Quotation {
  id: string;
  number: string;
  issuedOn: string;
  serviceId: string;
  lines: QuoteLine[];
  subtotal: number;
  discountPercent: number;
  discount: number;
  total: number;
  internalCost: number;
  missingCosts: number;
  client: Client;
  validUntil: string;
  notes: string;
  business: Business;
}

export interface AppData {
  version: 2;
  costItems: CostItem[];
  packages: Package[];
  quotations: Quotation[];
  business: Business;
  nextQuoteNumber: number;
}
