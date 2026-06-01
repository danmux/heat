# 02 — Domain model & data schema

This supersedes `src/types/heating.ts`. The current `HeatingSystem` / `Room` /
`Emitter` become a small subset of a much richer `Project` tree. The whole tree is
**plain data** (no methods, no class instances) so it round-trips to YAML and
IndexedDB structurally.

## Migration from the current types

| Current (`src/types/heating.ts`)                             | Becomes                                                         |
| ------------------------------------------------------------ | --------------------------------------------------------------- |
| `HeatingSystem.flowTempC / returnTempC / designOutdoorTempC` | `DesignConditions`                                              |
| `HeatingSystem.rooms[]`                                      | `Project.floors[].rooms[]` (rooms gain geometry)                |
| `Room` (flat, `floorAreaM2`, `heatLossW?`)                   | geometric `Room` (rect, walls, openings) + derived `RoomResult` |
| `Emitter` (`kind`, `ratedOutputW`, `ratedDeltaT`)            | `EmitterType` (library) + `PlacedEmitter` (instance on plan)    |
| `emptySystem`                                                | `emptyProject` (seeded with standard libraries)                 |

Keep the spirit of `emptySystem`: `emptyProject` provides sane defaults (21 °C / −3 °C,
45/40 flow/return, one ground floor, standard constructions + emitters loaded).

## Top-level document — `types/project.ts`

```ts
export interface Project {
  schemaVersion: number; // for io/migrations.ts
  meta: ProjectMeta; // id, name, created, modified (ISO strings)
  design: DesignConditions;
  library: {
    constructions: Construction[]; // standard set seeded from data/, user-editable
    emitterTypes: EmitterType[];
  };
  floors: Floor[]; // ordered bottom→top; index aligns with Floor.level
  pipework: PipeNetwork; // single graph spanning floors via risers
}

export interface ProjectMeta {
  id: string; // crypto.randomUUID
  name: string;
  created: string;
  modified: string;
}

export interface DesignConditions {
  indoorDefaultC: number; // 21
  outdoorC: number; // -3
  flowTempC: number; // 45
  returnTempC: number; // 40 → ΔT derived
  airPermeabilityM3hm2: number; // m³/(h·m²) @ 50 Pa, default 3.0
}
```

## Geometry & rooms

```ts
// types/geometry.ts
export interface Point {
  xMm: number;
  yMm: number;
}
export interface Rect {
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
}
export type WallSide = 'north' | 'east' | 'south' | 'west';
export type ExposureKind = 'external' | 'party' | 'internal';

// types/rooms.ts
export type RoomType = 'kitchen' | 'utility' | 'bathroom' | 'living';

export interface Floor {
  id: string;
  name: string; // "Ground", "First"
  level: number; // 0,1,2 — drives stacking for exposure
  floorToFloorMm: number; // used for riser lengths
  rooms: Room[];
  emitters: PlacedEmitter[];
  emitterZones: EmitterZone[];
}

export interface Room {
  id: string;
  name: string;
  type: RoomType;
  rect: Rect; // position + plan dimensions (mm)
  wallHeightMm: number;
  targetTempC?: number; // override; else from room-type / design
  achOverride?: number; // else estimated from air permeability
  walls: Record<WallSide, Wall>;
  ceiling: CeilingSpec;
  floor: FloorSpec;
}

export interface Wall {
  constructionId: string; // default construction for the whole wall
  thicknessMm?: number; // only meaningful for 'solid' constructions
  segments: WallSegment[]; // computed by adjacency; persisted snapshot
  openings: Opening[];
}

export interface WallSegment {
  startMm: number; // position along the wall
  endMm: number;
  exposure: ExposureKind; // auto-detected (doc 05)
  adjacentRoomId?: string; // for party/internal
  constructionOverrideId?: string;
}

export type OpeningKind = 'window' | 'door';
export interface Opening {
  id: string;
  kind: OpeningKind;
  side: WallSide;
  offsetMm: number; // position along the wall
  widthMm: number;
  heightMm: number;
  constructionId: string; // window/door construction (U-value)
}

export type CeilingShape = 'flat' | 'fully-sloped' | 'sloped-with-knee-walls';
export type InsulationLocation =
  | 'at-ceiling'
  | 'between-rafters'
  | 'between-joists'
  | 'both';

export interface CeilingSpec {
  isExternalRoof: boolean;
  shape: CeilingShape; // only meaningful if external roof
  constructionId: string; // ceiling or roof construction
  insulationLocation?: InsulationLocation;
  exposure: ExposureKind; // auto: external if no room above / marked roof
}

export interface FloorSpec {
  constructionId: string;
  exposure: ExposureKind; // auto: external (ground/exposed) if nothing below
}
```

## Constructions — `types/construction.ts`

```ts
export type ConstructionKind =
  | 'wall'
  | 'door'
  | 'window'
  | 'floor'
  | 'ceiling'
  | 'roof';
export type BuildUpType = 'solid' | 'built-up';
// 'solid'   → user may enter thickness per wall; one variable-thickness layer.
// 'built-up'→ fixed layered build-up (e.g. brick cavity wall, stud + sheep's wool).

export interface Layer {
  name: string;
  thicknessMm: number; // fixed for built-up; nominal for solid
  conductivityWmK: number; // λ — resistance contribution = thickness(m) / λ
}

export interface SurfaceResistances {
  insideM2KW: number; // Rsi
  outsideM2KW: number; // Rso
}

export interface Construction {
  id: string;
  name: string;
  kind: ConstructionKind;
  buildUp: BuildUpType;
  layers: Layer[];
  surface: SurfaceResistances;
  isStandard: boolean; // seeded; user copies/extends
  fixedUValue?: number; // optional shortcut for rated window/door values
}
```

`calc/u-value.ts` computes `U = 1 / (Rsi + Σ(t_i / λ_i) + Rso)`. For `solid`
constructions with a per-wall thickness, the solid layer's thickness is overridden by
`Wall.thicknessMm`. `fixedUValue`, when present, short-circuits the build-up
(typical for off-the-shelf windows/doors).

### Standard sets (`data/standard-constructions.ts`)

Two seeded groups, all `isStandard: true`:

- **Walls/doors/windows**: solid brick single (default), solid brick double, stone
  (all `solid`); brick cavity wall, "Ty-Mawr 100 mm stud + 100 mm sheep's wool"
  (`built-up`); standard door, single-glazed / double-glazed / triple-glazed window
  (`fixedUValue`).
- **Floors/ceilings/roofs**: suspended timber floor, solid concrete floor,
  insulated slab; plasterboard ceiling; pitched roof build-ups for the insulation
  locations in `CeilingSpec`.

## Emitters — `types/emitters.ts`

```ts
export type EmitterKind = 'radiator' | 'aluminium' | 'underfloor' | 'fan-coil';

export interface EmitterType {
  id: string;
  name: string;
  kind: EmitterKind;
  ratedOutputW: number;
  ratedDeltaT: number; // usually 50 (EN 442)
  isStandard: boolean;
}

export interface PlacedEmitter {
  id: string;
  typeId: string;
  roomId: string;
  at: Point;
  countOrLengthOverride?: number; // e.g. UFH circuit length, radiator multiplier
  pipeNodeId?: string; // explicit attach point into the pipe graph
}

export interface EmitterZone {
  id: string;
  roomId: string;
  rect: Rect;
  note?: string;
}
```

Standard emitter set (`data/standard-emitters.ts`): default radiator, high-output
aluminium radiator, underfloor heating circuit — each with editable `ratedDeltaT` and
power.

## Pipework graph — `types/pipework.ts`

```ts
export type PipeMaterial = 'copper' | 'pex' | 'pe-rt' | 'steel';
export type PipeFunction = 'flow-and-return' | 'flow-only';

export interface PipeNode {
  id: string;
  floorLevel: number;
  at: Point;
  kind: 'endpoint' | 'tee' | 'riser' | 'heat-source' | 'emitter';
  refId?: string; // emitter id or heat-source id
}

export interface PipeSection {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  floorLevel: number;
  material: PipeMaterial;
  externalDiameterMm: number; // → internal diameter via data/pipe-materials.ts
  fittingsAllowancePct: number; // % uplift on straight-pipe loss
  function: PipeFunction;
  isRiser?: boolean; // vertical between floors
  riserSpanMm?: number; // floor-to-floor height when riser
}

export interface HeatSource {
  id: string;
  kind: 'heat-pump' | 'boiler';
  floorLevel: number;
  at: Point;
  pipeNodeId: string;
}

export interface PipeNetwork {
  nodes: PipeNode[];
  sections: PipeSection[];
  heatSource?: HeatSource;
}
```

A planar section's length is the distance between its node points (mm → m); a riser's
length is `riserSpanMm`. A tee is just a `PipeNode { kind: 'tee' }` with three
incident sections.

## Derived results — `types/results.ts` (never persisted)

```ts
export interface RoomResult {
  roomId: string;
  fabricLossW: number;
  ventLossW: number;
  totalLossW: number;
  achUsed: number;
  volumeM3: number;
  emitterOutputW: number;
  undersized: boolean; // → RED flag
  massFlowKgS: number;
}

export interface PipeResult {
  sectionId: string;
  idMm: number;
  lengthM: number;
  velocityMS: number;
  reynolds: number;
  frictionFactor: number;
  pressureDropKpa: number; // bar = / 100
}

export interface SystemResult {
  totalLossW: number;
  primaryMassFlowKgS: number;
  rooms: RoomResult[];
  pipes: PipeResult[];
  worstPathDropKpa: number;
}
```

Results are computed by `calc/aggregate.ts` and cached in `state/results-cache.ts`.
They are **derived**, never written into `Project`, and never serialized — this keeps
YAML/IndexedDB and any future undo clean.
