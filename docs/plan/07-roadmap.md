# 07 — Phased roadmap

Each phase is a **vertical slice** that leaves the app working, linted, and tested
(`npm run lint && npm run test && npm run build` all green). Implementation starts at
Phase 0.

## Phase 0 — Model & engine foundation (no UI change)

Expand `types/`, add `constants/` and the `data/` standard libraries, and build the
pure `calc/` modules with full unit tests. Replace `emptySystem` with `emptyProject`
and adapt the store typing + `heat-app.test.ts`.

- **Deliverable:** green calc test suite; physics is correct before any UI exists.
- **Depends on:** nothing. De-risks the most important thing first.

## Phase 1 — Project shell, design conditions, persistence

Grow `heat-app` layout (toolbar / sidebar / statusbar), add `heat-design-conditions`,
Dexie persistence + autosave + the multi-project dialog, and YAML import/export.

- **Deliverable:** create / save / load / export a project with editable design
  conditions; survives reload.
- **Depends on:** 0.

## Phase 2 — Floor-plan editor: rooms only

SVG editor with grid, draw / select / resize / move rooms, manual dimension entry,
room name + type, wall height, and multi-floor tabs. Live `heat-room-table`.

- **Deliverable:** draw a multi-floor plan; rooms persist and round-trip through YAML.
- **Depends on:** 1.

## Phase 3 — Constructions + geometry classification

Construction library + layer-by-layer editor, construction pickers on
walls/floors/ceilings/openings, windows/doors dragged onto walls, ceiling/roof spec.
Wire `geometry/adjacency.ts` + `exposure.ts` to auto-classify wall segments and exposed
floors/ceilings.

- **Deliverable:** every fabric element has a U-value and a correct exposure.
- **Depends on:** 2.

## Phase 4 — Heat-loss results + overlay + chart

`calc/aggregate.computeProject`, `results-cache`, the overlay layer (per-room kW), the
room-table loss column, and `heat-loss-chart` (external temp vs loss).

- **Deliverable:** live whole-house heat loss on the plan and in the table.
- **Depends on:** 3 (needs U-values + exposed areas + ACH).

## Phase 5 — Emitters

Emitter library + standard set, place emitters and zones, ΔT-corrected sizing, and the
undersized **RED flag** on the plan and table.

- **Deliverable:** per-room emitter adequacy.
- **Depends on:** 4 (needs room loss).

## Phase 6 — System mass flow

Primary + per-room mass flow from total loss / flow temp / flow-return ΔT; show
per-room mass flow on the plan and in `heat-system-table`.

- **Deliverable:** flow rates.
- **Depends on:** 4.

## Phase 7 — Pipework + pressure drop (most complex; do last)

Pipe-graph editor (sections, tees, risers, heat-source marker), explicit attachment to
emitters and the source, material + OD, fittings %, flow-only vs flow+return,
Darcy-Weisbach pressure drops + worst-path.

- **Deliverable:** full hydraulic results.
- **Depends on:** 6 (mass flow feeds velocity).

## Deferrable / later

- Web Worker for `aggregate` — only if recompute perf becomes an issue; the
  `computeProject` boundary is designed so it can move behind a worker with no UI
  change.
- Automatic pipe routing.
- Distinguishing party vs internal walls for heat loss to **unheated** spaces.
- Print / PDF report export.
