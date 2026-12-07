import { MaterialId, MaterialSpec } from '../types/engineering';

export const MATERIALS_DATABASE: Record<MaterialId, MaterialSpec> = {
  'al-2024-t3': {
    id: 'al-2024-t3',
    name: 'Aluminum 2024-T3',
    category: 'Aluminum Alloy',
    densityKgM3: 2780,
    description: 'Damage-tolerant Al-Cu alloy reference typically assigned to commercial lower wing skins.',
    colorHex: '#cbd5e1',
  },
  'al-2024-t351': {
    id: 'al-2024-t351',
    name: 'Aluminum 2024-T351',
    category: 'Aluminum Alloy',
    densityKgM3: 2780,
    description: 'Stress-relieved plate alloy reference for lower wing skins and spar tension caps.',
    colorHex: '#94a3b8',
  },
  'al-7075-t6': {
    id: 'al-7075-t6',
    name: 'Aluminum 7075-T6',
    category: 'Aluminum Alloy',
    densityKgM3: 2810,
    description: 'Al-Zn aerospace alloy reference for upper wing skins, stringers, and structural ribs.',
    colorHex: '#64748b',
  },
  'al-7050-t7451': {
    id: 'al-7050-t7451',
    name: 'Aluminum 7050-T7451',
    category: 'Aluminum Alloy',
    densityKgM3: 2830,
    description: 'Thick-plate aerospace alloy reference for machined primary spars and root bulkhead ribs.',
    colorHex: '#f59e0b',
  },
  'ti-6al-4v': {
    id: 'ti-6al-4v',
    name: 'Titanium Ti-6Al-4V',
    category: 'Titanium Alloy',
    densityKgM3: 4430,
    description: 'Titanium alloy reference assigned to root attachment lugs and high-bearing structural fittings.',
    colorHex: '#a78bfa',
  },
  'cfrp-ud': {
    id: 'cfrp-ud',
    name: 'CFRP Aerospace Laminate',
    category: 'Composite Laminate',
    densityKgM3: 1580,
    description: 'Carbon fiber composite reference ready for Phase 2 laminate definition and stiffness assignment.',
    colorHex: '#334155',
  },
  'gfrp-quasi': {
    id: 'gfrp-quasi',
    name: 'GFRP Glass/Epoxy',
    category: 'Composite Laminate',
    densityKgM3: 1920,
    description: 'Glass-fiber composite reference used for leading-edge fairings and secondary aerodynamic panels.',
    colorHex: '#38bdf8',
  },
};

export const MATERIALS_LIST: MaterialSpec[] = Object.values(MATERIALS_DATABASE);
