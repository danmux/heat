# 01 — Overview & architecture

All physics and geometry live in pure functions; the Lit layer only renders and
dispatches mutations. This document sets the principles, the allowed dependency
directions, and the full `src/` layout that the rest of the plan refers to.

## Architectural principles

1. **Pure core, thin shell.** All physics (`src/calc/`) and geometry
   (`src/geometry/`) are pure functions with **zero Lit/DOM imports** — extending the
   existing AGENTS.md convention "keep heating calculations as pure functions…
   testable without the DOM." Components only render and dispatch.
2. **Single source of truth via context.** Keep the existing `@lit/context` pattern.
   `HeatingStore` (grown into a project store) holds one `Project` document, exposes
   mutation methods, and notifies subscribers. No signals library.
3. **Model → compute → overlay, one-directional.** Editor interactions mutate the
   model through the store; a derived, memoized "results" snapshot is recomputed and
   rendered as overlay layers. The editor never writes computed values back into the
   model.
4. **Geometry is rectangles + epsilon.** Rooms are axis-aligned rectangles, so
   adjacency/exposure detection is segment-overlap maths with a tolerance constant —
   no geometry library.
5. **Serialization is total.** The entire `Project` round-trips to YAML and to
   IndexedDB. The in-memory model equals the persisted model (no view state, no class
   instances, no methods on model objects).

## Layered dependency graph (allowed import directions)

```
types/      ───────────►  (no deps; pure interfaces + enums)
constants/  ───────────►  types
data/       ───────────►  types, constants            (standard libraries / seed data)
geometry/   ───────────►  types, constants
calc/       ───────────►  types, constants, geometry
persistence/ + io/  ───►  types  (+ dexie / js-yaml)
state/      ───────────►  types, calc, geometry, persistence, io
components/ ───────────►  state, calc (read-only), geometry, data, styles, utils
```

**Enforced rule:** `calc/`, `geometry/`, `data/`, `types/`, `constants/` must never
import `lit` or anything under `components/`. This is the testability guarantee and
should be checked in review (optionally an ESLint `no-restricted-imports` rule).

## Top-level `src/` directory map

```
src/
  index.ts                      # entry; imports component registrations (exists)

  types/                        # domain model (supersedes heating.ts) — see doc 02
    project.ts                  # Project, ProjectMeta, DesignConditions
    geometry.ts                 # Point, Rect, WallSide, ExposureKind
    rooms.ts                    # Floor, Room, Wall, WallSegment, Opening, CeilingSpec, FloorSpec
    construction.ts             # Construction, Layer, SurfaceResistances
    emitters.ts                 # EmitterType, PlacedEmitter, EmitterZone
    pipework.ts                 # PipeNetwork, PipeSection, PipeNode, HeatSource
    results.ts                  # derived RoomResult, PipeResult, SystemResult
    index.ts                    # barrel re-export

  constants/
    physics.ts                  # SPECIFIC_HEAT_WATER, ventilation factor 0.33, water density/viscosity
    standards.ts                # air-permeability default, ACH caps, default ΔT, EPSILON_MM
    units.ts                    # mm↔m, W↔kW, Pa↔kPa↔bar conversions

  data/                         # standard libraries (seed data, user-extendable) — see doc 02
    standard-constructions.ts   # walls/doors/windows/floors/ceilings/roofs standard set
    standard-emitters.ts        # default radiator, high-output aluminium, UFH circuit
    pipe-materials.ts           # material → roughness + OD→ID lookup
    room-type-defaults.ts       # kitchen/utility/bathroom/living → ACH + default temp

  geometry/                     # pure rectangle geometry — see doc 05
    rect.ts                     # contains, overlap, area, overlap-subtraction
    segments.ts                 # wall→segment decomposition, collinear overlap (epsilon)
    adjacency.ts                # room-to-room wall classification
    exposure.ts                 # floor/ceiling exposure across stacked floors
    snapping.ts                 # snap-to-grid, snap point to wall, projection
    index.ts

  calc/                         # pure physics, one module per area — see doc 03
    u-value.ts                  # U from layered build-up + surface resistances
    fabric-loss.ts              # Σ U·A·ΔT per element
    ventilation.ts              # ACH estimate + 0.33·ACH·V·ΔT
    room-loss.ts                # total room loss = fabric + ventilation
    emitter-sizing.ts           # (ΔT_actual/50)^1.3, output vs loss flag
    mass-flow.ts                # Q/(c·ΔT) primary + per-room
    pipe-hydraulics.ts          # ID, velocity, Reynolds, friction, Darcy-Weisbach, fittings %
    aggregate.ts                # whole-project compute orchestration → results.ts
    index.ts

  persistence/                  # see doc 06
    db.ts                       # Dexie schema (projects table)
    project-repository.ts       # load/save/list/delete/create
    autosave.ts                 # debounced autosave controller wired to store

  io/                           # see doc 06
    yaml.ts                     # Project ↔ YAML (js-yaml) + download/upload helpers
    migrations.ts               # schemaVersion upgraders

  state/
    store.ts                    # HeatingStore (exists) → ProjectStore + mutations
    selected.ts                 # transient editor selection / active-floor context
    results-cache.ts            # memoized computed results, keyed by store revision

  styles/
    tokens.ts                   # exists; add result/exposure colour tokens (RED undersized)
    layers.ts                   # shared SVG/editor style fragments

  utils/
    format.ts                   # exists; add formatFlow, formatPressure (kPa+bar), formatArea
    id.ts                       # crypto.randomUUID wrapper
    debounce.ts

  components/                   # one heat-* component per file (exists: heat-app.ts) — see doc 04
    heat-app.ts                 # shell + provider (exists; grows into layout)
    layout/
      heat-toolbar.ts           # tool selection, floor switch, project actions
      heat-sidebar.ts           # contextual property-panel host
      heat-statusbar.ts         # totals (whole-house loss, flow rate, save status)
    editor/
      heat-floor-plan.ts        # the SVG editor (orchestrates layers + pointer FSM)
      heat-grid-layer.ts
      heat-rooms-layer.ts
      heat-openings-layer.ts
      heat-emitters-layer.ts
      heat-pipes-layer.ts
      heat-overlay-layer.ts     # computed values (loss, mass flow, RED flags)
      heat-floor-tabs.ts        # multi-floor switcher
    panels/
      heat-design-conditions.ts
      heat-room-panel.ts
      heat-ceiling-panel.ts
      heat-construction-picker.ts
      heat-emitter-panel.ts
      heat-pipe-panel.ts
    library/
      heat-construction-editor.ts  # layer-by-layer build-up editor
      heat-emitter-library.ts
    tables/
      heat-room-table.ts        # live room list (loss, area, emitter output, flag)
      heat-system-table.ts      # mass flow per room, pipe pressure drops
    charts/
      heat-loss-chart.ts        # external temp vs heat loss
    dialogs/
      heat-project-dialog.ts    # open/new/delete projects (multi-project)
      heat-import-export.ts     # YAML up/download
    common/
      heat-number-field.ts      # unit-aware numeric input
      heat-select.ts
```

## Reuse from the existing scaffold

| Existing                                                     | Role going forward                                                                                                                     |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `src/state/store.ts` (`HeatingStore`, `heatingStoreContext`) | Grows into the `Project` store + autosave/cache wiring; **keep the context token export** so `heat-app.ts`'s `@provide` keeps working. |
| `src/components/heat-app.ts`                                 | The `@provide` shell; grows into toolbar/sidebar/editor layout.                                                                        |
| `src/types/heating.ts`                                       | Superseded by the `types/` tree; acts as the migration anchor (see doc 02).                                                            |
| `src/utils/format.ts`                                        | Extend with `formatPressure` (kPa + bar), `formatFlow`, `formatArea`.                                                                  |
| `src/styles/tokens.ts`                                       | Add result/exposure colour tokens incl. RED undersized + external/party/internal wall colours.                                         |
