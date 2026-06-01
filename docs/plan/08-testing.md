# 08 — Testing strategy

Vitest + jsdom is already configured (see `vite.config.ts`), and `@open-wc/testing`
provides the `fixture` helper for components (see the existing `test/heat-app.test.ts`).
Tests import with explicit `.ts` extensions, mirroring `src/`.

The strategy is **heavy on the pure layer** (`calc/`, `geometry/`, `io/`) — fast,
deterministic, high value — and **light, targeted** on components.

## Pure layer (the bulk)

`test/calc/`

| Target                    | What to assert                                                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `u-value`                 | Known build-ups within tolerance (e.g. brick cavity wall ≈ 0.3 W/m²K); surface resistances applied; solid-thickness override; `fixedUValue` short-circuit. |
| `fabric-loss`             | Opening area subtracted from host wall; only `external` segments counted; partial exposed floor/ceiling area honoured.                                     |
| `ventilation`             | `estimateAch` from permeability (≈ /20), room-type defaults, clamp to [0.5, 1.0]; `0.33·ACH·V·ΔT`.                                                         |
| `room-loss` / `aggregate` | Golden whole-room and whole-project fixtures (hand-computed expected kW).                                                                                  |
| `emitter-sizing`          | `(ΔT/50)^1.3` correction; undersized boundary just below/above loss.                                                                                       |
| `mass-flow`               | `Q/(c·ΔT)` with c = 4180; L/min conversion.                                                                                                                |
| `pipe-hydraulics`         | OD→ID per material; velocity; laminar vs turbulent friction; Δp in kPa and bar; worst-path sum across a small graph.                                       |

`test/geometry/`

| Target              | What to assert                                                                                                                   |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `adjacency`         | Touching rooms → `party`; partial overlap → split segments; T-junction; no neighbour → `external`; full wall coverage `[0,len]`. |
| `exposure`          | Fully / partly stacked rooms; ground floor → external; marked external roof forced external; partial overlap exposed-area maths. |
| `rect` / `segments` | overlap, contains, overlap-subtraction, collinear-overlap with epsilon edge cases.                                               |

`test/io/`

| Target       | What to assert                                                   |
| ------------ | ---------------------------------------------------------------- |
| `yaml`       | `project → yaml → project` deep-equals (round-trip is lossless). |
| `migrations` | An older `schemaVersion` document upgrades to current.           |

## Component layer (targeted, behavioural)

Using `@open-wc/testing` `fixture` under jsdom, as in the existing test:

- `heat-design-conditions` — editing a field calls the store and updates the model.
- `heat-floor-plan` — a synthesized draw-room pointer sequence creates a room; select
  populates the side panel.
- `heat-room-table` — renders a row per store room with the computed loss.
- `heat-overlay-layer` — an undersized room renders with the RED token.
- `store` — a mutation bumps `revision`, invalidates the results cache, and schedules
  autosave (with a mocked repository).

## Conventions & gating

- Pure tests never import `lit` or touch the DOM.
- Keep golden fixtures small and documented with the hand-calculation they encode.
- `npm run lint && npm run test && npm run build` must pass at the end of every phase
  (doc 07); this is exactly what CI runs.
