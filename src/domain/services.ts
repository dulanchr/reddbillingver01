import type { CostItem, Grade, Item, Package } from './types';
import { uid } from '../lib/format';

/**
 * Service catalogue. To add another service (e.g. events, portraits), add an
 * entry here with its starting packages; the editor and quotations reuse it.
 */
export interface ServiceDefinition {
  id: string;
  label: string;
  documentTitle: string;
  seedPackages: () => Package[];
}

type Seed = [name: string, quantity?: number, spec?: string];

const grade = (price: number | null, seeds: Seed[]): Grade => ({
  price,
  items: seeds.map(([name, quantity = 1, spec = '']): Item => ({
    id: uid(), kind: 'feature', name, description: '', quantity, spec, costItemId: null, unitCost: null,
  })),
});

const wedding: ServiceDefinition = {
  id: 'wedding',
  label: 'Wedding photography',
  documentTitle: 'Wedding photography',
  seedPackages: () => [
    {
      id: uid(),
      serviceId: 'wedding',
      name: 'Wedding Package',
      grades: {
        A: grade(280000, [
          ['Bathrobe Session'], ['Get Ready with Bride'], ['Get Ready with Groom'],
          ['Main Photoshoot at Preferred Location'], ['Wedding Ceremony and Reception'],
          ['Photo Prints', 8, '8x12'], ['Enlargements', 2, '16x24'],
          ['Photobook Album', 1, '18x24, 15 pages'], ['Family Album', 1, '12x24, 15 pages'],
          ['Camera', 3], ['Cameraman', 2],
        ]),
        B: grade(230000, [
          ['Get Ready with Bride'], ['Get Ready with Groom'],
          ['Main Photoshoot at Preferred Location'], ['Wedding Ceremony and Reception'],
          ['Photo Prints', 4, '8x12'], ['Enlargements', 2, '16x24'],
          ['Photobook Album', 1, '16x24, 25 pages'], ['Camera', 2], ['Cameraman', 1],
        ]),
        C: grade(null, [
          ['Get Ready with Bride'], ['Main Photoshoot at Preferred Location'],
          ['Wedding Ceremony and Reception'], ['Enlargements', 2, '16x24'],
          ['Photobook Album', 1, '16x24, 20 pages'], ['Camera', 2], ['Cameraman', 1],
        ]),
      },
    },
  ],
};

export const SERVICES: ServiceDefinition[] = [wedding];
export const serviceById = (id: string) => SERVICES.find((s) => s.id === id) ?? wedding;

/** Example cost items with no prices, so the list is not empty on first use. */
export const seedCostItems = (): CostItem[] => ([
  ['Album', '12x24', 'Albums', 'album'],
  ['Photobook album', '16x24', 'Albums', 'album'],
  ['Photobook album', '18x24', 'Albums', 'album'],
  ['Enlargement', '12x14', 'Prints', 'print'],
  ['Enlargement', '16x24', 'Prints', 'print'],
  ['Photo print', '8x12', 'Prints', 'print'],
  ['Cameraman', '', 'Staff', 'day'],
  ['Transport', '', 'Other', 'trip'],
] as const).map(([name, spec, category, unit]) => ({
  id: uid(), name, spec, category, unit, unitCost: null, notes: '',
}));
