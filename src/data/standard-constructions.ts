/**
 * Seeded standard construction library (all `isStandard: true`). Stable string
 * ids let the empty project and migrations reference them directly. λ values
 * are typical CIBSE/BR 443 figures; surface resistances follow doc 03.
 *
 * Two groups: walls/doors/windows and floors/ceilings/roofs.
 */
import type {
  Construction,
  SurfaceResistances,
} from '../types/construction.ts';

const WALL_SURFACE: SurfaceResistances = {
  insideM2KW: 0.12,
  outsideM2KW: 0.06,
};
const FLOOR_SURFACE: SurfaceResistances = {
  insideM2KW: 0.14,
  outsideM2KW: 0.04,
};
const ROOF_SURFACE: SurfaceResistances = { insideM2KW: 0.1, outsideM2KW: 0.04 };

/** Default construction ids referenced by `emptyProject` and new rooms. */
export const DEFAULT_WALL_CONSTRUCTION_ID = 'std-wall-solid-brick-single';
export const DEFAULT_FLOOR_CONSTRUCTION_ID = 'std-floor-suspended-timber';
export const DEFAULT_CEILING_CONSTRUCTION_ID = 'std-ceiling-plasterboard';
export const DEFAULT_ROOF_CONSTRUCTION_ID = 'std-roof-pitched-between-rafters';
export const DEFAULT_WINDOW_CONSTRUCTION_ID = 'std-window-double-glazed';
export const DEFAULT_DOOR_CONSTRUCTION_ID = 'std-door-standard';

export const STANDARD_CONSTRUCTIONS: Construction[] = [
  // --- Walls (solid) ---
  {
    id: DEFAULT_WALL_CONSTRUCTION_ID,
    name: 'Solid brick (single, 105 mm)',
    kind: 'wall',
    buildUp: 'solid',
    layers: [{ name: 'Brick', thicknessMm: 105, conductivityWmK: 0.77 }],
    surface: WALL_SURFACE,
    isStandard: true,
  },
  {
    id: 'std-wall-solid-brick-double',
    name: 'Solid brick (double, 215 mm)',
    kind: 'wall',
    buildUp: 'solid',
    layers: [{ name: 'Brick', thicknessMm: 215, conductivityWmK: 0.77 }],
    surface: WALL_SURFACE,
    isStandard: true,
  },
  {
    id: 'std-wall-stone',
    name: 'Stone (500 mm)',
    kind: 'wall',
    buildUp: 'solid',
    layers: [{ name: 'Stone', thicknessMm: 500, conductivityWmK: 2.0 }],
    surface: WALL_SURFACE,
    isStandard: true,
  },
  // --- Walls (built-up) ---
  {
    id: 'std-wall-brick-cavity',
    name: 'Brick cavity wall',
    kind: 'wall',
    buildUp: 'built-up',
    layers: [
      { name: 'Outer brick', thicknessMm: 102, conductivityWmK: 0.77 },
      { name: 'Cavity (unventilated)', thicknessMm: 50, conductivityWmK: 0.28 },
      { name: 'Inner blockwork', thicknessMm: 100, conductivityWmK: 0.51 },
      { name: 'Plaster', thicknessMm: 13, conductivityWmK: 0.57 },
    ],
    surface: WALL_SURFACE,
    isStandard: true,
  },
  {
    id: 'std-wall-tymawr-stud-sheepswool',
    name: 'Ty-Mawr 100 mm stud + 100 mm sheep’s wool',
    kind: 'wall',
    buildUp: 'built-up',
    layers: [
      { name: 'Sheep’s wool', thicknessMm: 100, conductivityWmK: 0.039 },
      {
        name: 'Timber stud (effective)',
        thicknessMm: 100,
        conductivityWmK: 0.13,
      },
      { name: 'Plasterboard', thicknessMm: 13, conductivityWmK: 0.21 },
    ],
    surface: WALL_SURFACE,
    isStandard: true,
  },
  // --- Doors & windows (fixed U-value) ---
  {
    id: DEFAULT_DOOR_CONSTRUCTION_ID,
    name: 'Standard external door',
    kind: 'door',
    buildUp: 'built-up',
    layers: [],
    surface: WALL_SURFACE,
    isStandard: true,
    fixedUValue: 2.0,
  },
  {
    id: 'std-window-single-glazed',
    name: 'Single-glazed window',
    kind: 'window',
    buildUp: 'built-up',
    layers: [],
    surface: WALL_SURFACE,
    isStandard: true,
    fixedUValue: 4.8,
  },
  {
    id: DEFAULT_WINDOW_CONSTRUCTION_ID,
    name: 'Double-glazed window',
    kind: 'window',
    buildUp: 'built-up',
    layers: [],
    surface: WALL_SURFACE,
    isStandard: true,
    fixedUValue: 1.4,
  },
  {
    id: 'std-window-triple-glazed',
    name: 'Triple-glazed window',
    kind: 'window',
    buildUp: 'built-up',
    layers: [],
    surface: WALL_SURFACE,
    isStandard: true,
    fixedUValue: 0.8,
  },
  // --- Floors ---
  {
    id: DEFAULT_FLOOR_CONSTRUCTION_ID,
    name: 'Suspended timber floor',
    kind: 'floor',
    buildUp: 'built-up',
    layers: [
      { name: 'Floorboards', thicknessMm: 22, conductivityWmK: 0.13 },
      {
        name: 'Mineral wool (between joists)',
        thicknessMm: 100,
        conductivityWmK: 0.04,
      },
    ],
    surface: FLOOR_SURFACE,
    isStandard: true,
  },
  {
    id: 'std-floor-solid-concrete',
    name: 'Solid concrete floor (uninsulated)',
    kind: 'floor',
    buildUp: 'built-up',
    layers: [{ name: 'Concrete slab', thicknessMm: 150, conductivityWmK: 1.4 }],
    surface: FLOOR_SURFACE,
    isStandard: true,
  },
  {
    id: 'std-floor-insulated-slab',
    name: 'Insulated slab',
    kind: 'floor',
    buildUp: 'built-up',
    layers: [
      { name: 'Screed', thicknessMm: 65, conductivityWmK: 1.0 },
      { name: 'PIR insulation', thicknessMm: 100, conductivityWmK: 0.022 },
      { name: 'Concrete slab', thicknessMm: 150, conductivityWmK: 1.4 },
    ],
    surface: FLOOR_SURFACE,
    isStandard: true,
  },
  // --- Ceilings & roofs ---
  {
    id: DEFAULT_CEILING_CONSTRUCTION_ID,
    name: 'Plasterboard ceiling',
    kind: 'ceiling',
    buildUp: 'built-up',
    layers: [{ name: 'Plasterboard', thicknessMm: 13, conductivityWmK: 0.21 }],
    surface: ROOF_SURFACE,
    isStandard: true,
  },
  {
    id: DEFAULT_ROOF_CONSTRUCTION_ID,
    name: 'Pitched roof — insulation between rafters',
    kind: 'roof',
    buildUp: 'built-up',
    layers: [
      { name: 'PIR between rafters', thicknessMm: 120, conductivityWmK: 0.022 },
      { name: 'Plasterboard', thicknessMm: 13, conductivityWmK: 0.21 },
    ],
    surface: ROOF_SURFACE,
    isStandard: true,
  },
  {
    id: 'std-roof-between-joists',
    name: 'Roof — insulation between/over joists (cold loft)',
    kind: 'roof',
    buildUp: 'built-up',
    layers: [
      { name: 'Mineral wool', thicknessMm: 270, conductivityWmK: 0.04 },
      { name: 'Plasterboard', thicknessMm: 13, conductivityWmK: 0.21 },
    ],
    surface: ROOF_SURFACE,
    isStandard: true,
  },
];
