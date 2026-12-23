import type { Grade, Item, Package } from './types';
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
    id: uid(), kind: 'feature', name, description: '', quantity, spec, unitCost: null,
  })),
});

const wedding: ServiceDefinition = {
  id: 'wedding',
  label: 'Wedding photography',
  documentTitle: 'Wedding photography quotation',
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
