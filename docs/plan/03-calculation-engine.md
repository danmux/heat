# 03 — Calculation engine

One module per area in `src/calc/`, all **pure** — each takes explicit model fragments
and returns numbers or result objects, never reading the store or DOM. Constants live
in `src/constants/` so they are tweakable and referenceable in tests. Internally
calculations work in SI (W, m, K, Pa); formatting to kW / kPa (bar) happens in the UI
via `src/utils/format.ts`.

Formulas below are grounded in **BS EN 12831-1:2017**, **CIBSE** guidance (incl. the
2026 Domestic Heating Design Guide and BR 443 U-value conventions), and **EN 442** for
emitter ratings. Treat the cited values as defaults that the user can override.

## Constants (`src/constants/`)

`physics.ts`

| Name                  | Value  | Unit       | Note                         |
| --------------------- | ------ | ---------- | ---------------------------- |
| `SPECIFIC_HEAT_WATER` | 4180   | J/(kg·K)   | 4.18 kJ/kgK                  |
| `WATER_DENSITY`       | 1000   | kg/m³      |                              |
| `WATER_VISCOSITY`     | 1.0e-3 | Pa·s       | ~20 °C                       |
| `VENT_HEAT_FACTOR`    | 0.33   | W·h/(m³·K) | air ρ·cp ≈ 1.2 × 1006 / 3600 |

`standards.ts`

| Name                          | Value | Unit           | Note                   |
| ----------------------------- | ----- | -------------- | ---------------------- |
| `DEFAULT_INDOOR_C`            | 21    | °C             |                        |
| `DEFAULT_OUTDOOR_C`           | -3    | °C             | UK design default      |
| `DEFAULT_AIR_PERMEABILITY`    | 3.0   | m³/(h·m²)@50Pa |                        |
| `PERMEABILITY_TO_ACH_DIVISOR` | 20    | —              | ÷20 rule of thumb      |
| `ACH_MIN`                     | 0.5   | ACH            | habitable-room minimum |
| `ACH_MAX`                     | 1.0   | ACH            | design cap (no MVHR)   |
| `RADIATOR_EXPONENT`           | 1.3   | —              | EN 442 steel/aluminium |
| `EN442_REF_DELTA_T`           | 50    | K              | rating ΔT              |
| `EPSILON_MM`                  | 1     | mm             | geometry tolerance     |

Typical **surface resistances** (BR 443), seeded into standard constructions:

| Element        | Rsi (m²·K/W) | Rso (m²·K/W) |
| -------------- | ------------ | ------------ |
| External wall  | 0.12         | 0.06         |
| Floor          | 0.14         | 0.04         |
| Roof / ceiling | 0.10         | 0.04         |

## Modules

| Module               | Key functions                                                                                                                                           | Formula / notes                                                                                                                                     |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `u-value.ts`         | `uValue(construction, thicknessOverrideMm?)`                                                                                                            | `U = 1 / (Rsi + Σ(t_i/λ_i) + Rso)`. Honours `fixedUValue`; solid-layer thickness overridden by the per-wall value.                                  |
| `fabric-loss.ts`     | `fabricLossW(room, constructions, deltaT)`                                                                                                              | `Σ (U · A · ΔT)` over **external** wall segments, openings, and exposed floor/ceiling/roof. Opening areas are subtracted from their host wall area. |
| `ventilation.ts`     | `estimateAch(room, airPermeability)`, `ventLossW(volumeM3, ach, deltaT)`                                                                                | `ACH ≈ permeability / 20`, clamped to `[ACH_MIN, ACH_MAX]` and overridden by room-type defaults / `achOverride`. `Q_vent = 0.33 · ACH · V · ΔT`.    |
| `room-loss.ts`       | `roomLoss(room, ctx) → Partial<RoomResult>`                                                                                                             | `fabric + ventilation`. `ΔT = targetTempC − outdoorC` (target from room override → room-type default → design indoor).                              |
| `emitter-sizing.ts`  | `correctedOutputW(type, actualDeltaT)`, `roomEmitterOutputW(placed, types, system)`                                                                     | `Q = Q_rated · (ΔT_actual / 50)^1.3`. `ΔT_actual = meanWaterTemp − roomTemp`, `meanWaterTemp = (flow + return)/2`. `undersized = output < loss`.    |
| `mass-flow.ts`       | `primaryMassFlowKgS(totalLossW, deltaTfr)`, `roomMassFlowKgS(roomLossW, deltaTfr)`                                                                      | `m = Q / (c · ΔT_flowreturn)`, `c = 4180 J/kgK`. To L/min: `× 60` (ρ ≈ 1 kg/L).                                                                     |
| `pipe-hydraulics.ts` | `internalDiameterMm(material, odMm)`, `velocityMS(mKgS, idMm)`, `reynolds(...)`, `frictionFactor(re, roughness, idM)`, `pressureDropKpa(section, flow)` | See below.                                                                                                                                          |
| `aggregate.ts`       | `computeProject(project) → SystemResult`, `lossVsOutdoor(project, tempRange) → {tempC,totalLossW}[]`                                                    | Orchestrates everything; memoized at the store layer.                                                                                               |

## Heat loss (detail)

```
Q_room = Q_fabric + Q_vent                                   [W]
Q_fabric = Σ (U_i · A_i · ΔT)                                 over exposed elements
Q_vent   = 0.33 · ACH · V · ΔT
ΔT       = T_indoor − T_outdoor      (e.g. 21 − (−3) = 24 K)
V        = floorArea · wallHeight    (m³)
```

Only **exposed** elements contribute: external wall segments (doc 05), openings on
those walls, and floor/ceiling where `exposure === 'external'`. Party/internal
elements are excluded in v1 (heat flow to adjacent heated space ≈ 0).

### Air change rate

```
ACH_raw = airPermeability / 20         (≈ 3.0 / 20 = 0.15 → clamp up to 0.5)
ACH     = clamp(max(ACH_raw, roomTypeDefault), ACH_MIN, ACH_MAX)
```

Per-room-type defaults live in `data/room-type-defaults.ts` (kitchen / utility /
bathroom / living). Most rooms end up at ~0.5 ACH, none above ~1.0.

## Emitter correction (detail)

EN 442 rates radiators at ΔT = 50 K (75/65/20 °C). At low-temperature flow the output
drops sharply:

```
meanWaterTemp = (flowTempC + returnTempC) / 2     e.g. (45 + 40)/2 = 42.5 °C
ΔT_actual     = meanWaterTemp − roomTempC          e.g. 42.5 − 21  = 21.5 K
factor        = (ΔT_actual / 50) ^ 1.3             ≈ 0.37
output        = ratedOutputW · factor
```

A room is flagged **undersized** (rendered RED on plan + table) when the summed
corrected output of its placed emitters is below its `totalLossW`.

## Pipe hydraulics (detail)

```
ID         = lookup(material, OD)                  (data/pipe-materials.ts)
volFlow    = massFlow / ρ                           (m³/s)
v          = 4·volFlow / (π · ID²)                  (m/s)        target 0.3–1.0
Re         = ρ · v · ID / μ
f          = 64/Re                       (laminar,  Re < 2300)
           = Swamee–Jain(Re, ε/ID)       (turbulent, Re > 4000)
Δp_friction= f · (L_eff / ID) · (ρ · v² / 2)        (Pa)
L_eff      = L · (1 + fittingsAllowancePct/100)
Δp_section = Δp_friction / 1000                     (kPa;   bar = /100)
```

`pipe-materials.ts` supplies OD→ID per material (copper Type L, PEX/PE-RT, steel) and
absolute roughness ε (copper/plastic ≈ 1.5e-6 m, steel ≈ 4.5e-5 m). The worst-path
pressure drop is found by traversing the pipe graph from the heat source to the
hydraulically furthest emitter and summing section drops.

## Whole-project orchestration

`computeProject(project)`:

1. For each room: `uValue` per element → `fabricLossW` + `ventLossW` → `RoomResult`.
2. Sum to `totalLossW`; `primaryMassFlowKgS` from total loss + flow/return ΔT.
3. Per room: `roomMassFlowKgS`, corrected emitter output, `undersized` flag.
4. Traverse `pipework` for per-section `PipeResult` and `worstPathDropKpa`.
5. Return `SystemResult`.

`lossVsOutdoor` re-runs the loss sum across a range of outdoor temperatures to feed the
external-temp-vs-heat-loss chart (doc 04). Both functions are pure and memoizable; the
store calls them through `results-cache.ts` keyed on a revision counter, and the
boundary is kept narrow enough to move behind a Web Worker later without UI changes.
