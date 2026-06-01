# 09 — Risks & de-risking

| #   | Risk                                | Why it matters                                                                                                  | De-risking                                                                                                                                                               |
| --- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Physics correctness**             | Wrong formulas invalidate the whole tool.                                                                       | Build the pure engine first (Phase 0); golden-value unit tests against hand-worked examples; constants centralized in `constants/` and documented with sources (doc 03). |
| 2   | **Geometry edge cases**             | Touching corners, partial overlaps, and stacked offsets can silently mis-classify walls/exposure and skew loss. | Single `EPSILON_MM`; never compare coords with `===`; exhaustive geometry unit tests; render exposure colour on walls so errors are visible in the editor.               |
| 3   | **Editor pointer/state complexity** | A multi-tool SVG interaction is the biggest UI risk.                                                            | Keep one explicit tool FSM in `heat-floor-plan`; layers are dumb renderers; ship rooms-only (Phase 2) before openings/pipes.                                             |
| 4   | **Pipe-graph hydraulics**           | Traversal across floors / risers / tees and worst-path drop is intricate.                                       | Schedule it last (Phase 7); model as a plain node/section graph with explicit attach points; test traversal separately from drawing.                                     |
| 5   | **Model/UI coupling drift**         | Computed values leaking into the persisted model would break YAML round-trip and any future undo.               | Hard separation: `results.ts` is derived and never serialized; enforce the no-`lit`-in-`calc`/`geometry` import rule.                                                    |
| 6   | **Autosave + multi-project races**  | Debounced saves could clobber a just-switched project.                                                          | Key saves by `meta.id`; `flush()` the debounce before switching/closing; show a saving/saved status in `heat-statusbar`.                                                 |
| 7   | **Full recompute on every edit**    | Large plans could make recompute janky.                                                                         | Memoize via the store `revision` in `results-cache`; keep `computeProject` worker-ready behind one function boundary; only optimize once measured.                       |
| 8   | **Browser API availability**        | `showSaveFilePicker`/OPFS are Chrome/Edge-only.                                                                 | Use Blob-download + `<input type=file>` as the baseline (works everywhere); treat File System Access API as a progressive enhancement.                                   |

## Critical files to touch first (Phase 0)

- `src/types/heating.ts` → expand into the `types/` tree (migration anchor; doc 02).
- `src/state/store.ts` → keep `heatingStoreContext`; grow `HeatingStore` into the
  project store (doc 06).
- `src/components/heat-app.ts` → the `@provide` shell that grows into the layout.
- `src/utils/format.ts` → add `formatPressure` (kPa + bar), `formatFlow`, `formatArea`.
- `src/styles/tokens.ts` → add result/exposure colour tokens incl. RED undersized.
