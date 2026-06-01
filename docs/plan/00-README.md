# Heat app — implementation plan

This directory holds the design and implementation plan for the **Heat** app: a
client-side-only single-page app for designing low-temperature (heat-pump-oriented)
heating systems. The plan is derived from [`specification.md`](../../specification.md)
and is intended to be executed phase by phase.

Today the repository is a minimal Lit 3 + TypeScript + Vite scaffold (see
[`AGENTS.md`](../../AGENTS.md)). These documents describe how to grow that scaffold
into the full app **without** discarding its conventions.

## What the app must do (spec summary)

- Client-side only; **all storage in the browser** using modern Chrome features.
- Units: **kW**, **°C**, **mm** (linear), **m² / m³**, **kPa (bar in brackets)**.
- Editable design conditions (indoor default 21 °C, outdoor default −3 °C).
- A **drag-and-drop, multi-floor floor-plan editor**: rectangular rooms with manually
  enterable dimensions incl. wall height; windows/doors dragged onto walls; each room
  has a name and a type (kitchen / utility / bathroom / living) with per-type ACH.
- A **constructions library** assigning U-values, with a layer-by-layer construction
  editor (incl. inside/outside surface resistances); separate standard sets for
  walls/doors/windows and for floors/ceilings/roofs; solid constructions take a
  per-wall thickness, built-up ones are fixed.
- Ceilings can be marked as **external roofs** (fully sloped / sloped-with-knee-walls
  / fully flat) with roof construction and insulation location.
- **Auto-detection** of which walls (or wall sections) are external vs party vs
  internal, and which floors/ceilings are exposed, from adjacent rooms and rooms
  above/below.
- A **live room-list table** built during editing.
- **Heat loss per room** (kW) at design conditions, shown on the plan and in the
  table, plus a small **external-temp-vs-heat-loss chart**.
- An **emitter library** (standard radiators, high-output aluminium, underfloor
  circuits), placement of existing emitters and zones for new ones, **low-ΔT output
  correction**, and a **RED flag** where emitter output < room loss.
- **System design**: primary and per-room **mass flow** from total loss, flow temp,
  and flow/return ΔT.
- **Pipework**: pipe sections drawn on the plan with material + external diameter,
  a fittings-allowance percentage, tees, vertical risers between floors, flow-only
  vs flow-and-return runs, a heat-pump/boiler marker, explicit attachment of
  pipework to emitters and the heat source, and **pressure-drop** results.
- **YAML import/export** of the whole project document.

## Reading order

| #   | Document                                                   | Purpose                                              |
| --- | ---------------------------------------------------------- | ---------------------------------------------------- |
| 01  | [Overview & architecture](01-overview-architecture.md)     | Principles, layering, full `src/` map. Start here.   |
| 02  | [Domain model & data schema](02-domain-model.md)           | The `Project` document tree (TypeScript).            |
| 03  | [Calculation engine](03-calculation-engine.md)             | Pure physics modules, formulas, constants.           |
| 04  | [Floor-plan editor](04-floor-plan-editor.md)               | The SVG-in-Lit editor and interaction model.         |
| 05  | [Geometry & classification](05-geometry-classification.md) | Auto external/party/internal + exposure.             |
| 06  | [Persistence & YAML I/O](06-persistence-yaml.md)           | IndexedDB autosave + YAML round-trip.                |
| 07  | [Phased roadmap](07-roadmap.md)                            | The order of work. Implementation starts at Phase 0. |
| 08  | [Testing strategy](08-testing.md)                          | What to test and how.                                |
| 09  | [Risks & de-risking](09-risks.md)                          | The tricky bits and how to handle them.              |

## Status

**Implementation complete — Phases 0–7 all delivered** (see
[`07-roadmap.md`](07-roadmap.md)). The pure model/calc/geometry engine, the
multi-floor SVG floor-plan editor, constructions + auto-classification,
heat-loss results/overlay/chart, emitters with the undersized flag, system mass
flow, and the pipework graph with Darcy-Weisbach pressure drops are all in
place, with `npm run lint && npm run test && npm run build` green.
