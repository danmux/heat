# 04 — Floor-plan editor

A hand-rolled **SVG editor inside a Lit component**, driven by pointer events. No
canvas library: SVG maps naturally onto Lit's reactive `svg` templates, integrates
with the store, and keeps the bundle small. Each room/wall/opening/emitter/pipe is a
template expression; reactive properties update the DOM; pointer events are native.

## Component structure

`heat-floor-plan.ts` owns one `<svg>` viewport (pan/zoom via `viewBox`) and composes
stacked **layer components**, each its own `heat-*` file rendered as an SVG `<g>` group
in z-order:

1. `heat-grid-layer` — snap grid background.
2. `heat-rooms-layer` — room rectangles + wall strokes, coloured by exposure
   (external / party / internal tokens from `styles/tokens.ts`).
3. `heat-openings-layer` — windows/doors as marks on walls; draggable along the wall.
4. `heat-emitters-layer` — placed emitters + new-emitter zones.
5. `heat-pipes-layer` — pipe sections (flow+return drawn as a double line, flow-only
   single), tees, risers (floor-link icon), and the heat-source marker.
6. `heat-overlay-layer` — read-only computed text: per-room loss (kW), mass flow
   (kg/s), and the RED highlight when a room is undersized.

`pointer-events: none` is set on the overlay and grid layers so interaction falls
through to the geometry layers.

## Interaction model — pointer-event FSM

The editor holds an `activeTool` (chosen in `heat-toolbar`) and runs a small state
machine using `pointerdown` / `pointermove` / `pointerup` with `setPointerCapture` for
drag tracking across elements:

| Tool                                          | Behaviour                                                                                                                                                                                                                        |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **select**                                    | Click selects a room/opening/emitter/pipe → writes to `state/selected.ts` → contextual panel appears in `heat-sidebar`. Drag moves the selection; corner handles resize a room rect (snapped).                                   |
| **draw-room**                                 | `pointerdown` sets a corner; drag rubber-bands a rect; `pointerup` commits via `store.addRoom`. Dimensions are then editable numerically in `heat-room-panel` — **manual entry is authoritative**, snapping is only convenience. |
| **add-opening**                               | Drag a window/door from a palette onto a wall; the layer projects the pointer to the nearest wall and snaps `offsetMm`.                                                                                                          |
| **draw-pipe**                                 | Click node → node to add a `PipeSection`; clicking an existing section's midpoint inserts a `tee`; a riser sub-tool links a node to a node on an adjacent floor.                                                                 |
| **place-emitter / place-zone / place-source** | Click to drop a `PlacedEmitter`, an `EmitterZone`, or the `HeatSource`.                                                                                                                                                          |

Keep the entire FSM in `heat-floor-plan.ts`; the layer components stay "dumb"
renderers that emit intent events.

## Snapping (`geometry/snapping.ts`)

- Room corners snap to a configurable grid (e.g. 50 mm).
- Openings snap the projected pointer to the nearest wall line and clamp within the
  wall extent.
- Pipe endpoints snap to existing nodes / emitter attach points within `EPSILON`.

## Multi-floor switching

`heat-floor-tabs` selects the `activeFloorLevel` (stored in `state/selected.ts`). The
editor renders the active floor at full opacity and can render the floor below as a
faint **ghost layer** to help align stacking — purely visual, never interactive.

## Model update flow (one-directional)

```
layer emits intent  →  heat-floor-plan calls a store mutation
                         (store.moveRoom(id, rect), store.addOpening(...), …)
                    →  store mutates Project, bumps revision, invalidates
                       results-cache, schedules autosave, triggers Lit reactivity
                    →  components @consume the store and re-render
                    →  heat-overlay-layer reads recomputed results from results-cache
```

Layers never mutate the model directly and never write computed values back into it.
This keeps the editor consistent with the "model → compute → overlay" principle in
doc 01.

## Live room table & chart

- `heat-room-table` (`tables/`) subscribes to the store + results-cache and renders a
  live row per room: name, type, area, ACH, heat loss (kW), emitter output, and the
  undersized flag — built up during editing as required by the spec.
- `heat-loss-chart` (`charts/`) plots external temperature vs whole-house heat loss
  from `calc/aggregate.lossVsOutdoor`. Use **uPlot** (~48 KB) for interactivity, or a
  hand-rolled SVG `<polyline>` if a zero-dependency chart is preferred.

## Number input & units

`common/heat-number-field.ts` is a unit-aware numeric input (mm, °C, kW, kPa) used by
all panels, formatting via `utils/format.ts` and emitting plain numbers back to the
store. Pressure fields show kPa with bar in brackets per the spec.
