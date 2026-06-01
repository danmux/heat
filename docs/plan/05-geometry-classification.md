# 05 — Geometry: exposure & wall classification

All geometry lives in `src/geometry/`, is **pure**, and is rectangle-based with a
single `EPSILON_MM` tolerance from `constants/standards.ts`. Because rooms are
axis-aligned rectangles, no polygon-clipping library is needed.

## Wall classification (`adjacency.ts`)

For each room wall (a line segment in floor coordinates):

1. Decompose the wall into candidate intervals along its length.
2. For every **other room on the same floor**, find the collinear overlap between this
   wall and the neighbour's facing wall (collinear within epsilon, overlapping
   interval longer than epsilon).
3. Overlapping sub-intervals → `party` (adjacent heated room) or `internal`. In v1,
   treat all same-floor neighbours as `party` (default) — both are excluded from heat
   loss, so the distinction is cosmetic until unheated spaces are modelled.
4. Remaining sub-intervals with no neighbour → `external`.
5. Produce an ordered `WallSegment[]` covering `[0, wallLength]`, each tagged with its
   `exposure` and `adjacentRoomId`.

This directly yields the spec's "which **sections** of wall are external" requirement —
a single wall can be part external and part party.

```ts
// sketch
function classifyWall(
  room: Room,
  side: WallSide,
  others: Room[],
): WallSegment[] {
  const wall = wallSegment(room, side); // start/end points in floor coords
  const overlaps = others
    .map((other) => collinearOverlap(wall, facingWall(other), EPSILON_MM))
    .filter(Boolean); // [{startMm, endMm, roomId}]
  return splitIntoSegments(wall.lengthMm, overlaps); // fills gaps with 'external'
}
```

## Floor & ceiling exposure (`exposure.ts`)

Stacking uses `Floor.level`. For a room on floor _n_:

- **Ceiling**: compute footprint overlap with all rooms on floor _n+1_.
  - Fully covered → `internal`.
  - Uncovered area, or no floor above → `external` (exposed roof).
  - If `CeilingSpec.isExternalRoof` is set, force `external` and apply the roof
    construction + `shape` + `insulationLocation`.
- **Floor**: overlap with floor _n−1_.
  - No floor below (ground), or uncovered area → `external` / exposed.
  - Covered by a heated room below → `internal`.

For **partial** overlaps, the truly-exposed area is computed by rectangle
overlap-subtraction in `rect.ts`, so `calc/fabric-loss.ts` uses the exposed area rather
than the whole-room footprint.

```ts
// sketch
function ceilingExposure(
  room: Room,
  floorAbove?: Floor,
): {
  exposure: ExposureKind;
  exposedAreaM2: number;
} {
  if (room.ceiling.isExternalRoof || !floorAbove)
    return { exposure: 'external', exposedAreaM2: areaM2(room.rect) };
  const covered = subtractRects(
    room.rect,
    floorAbove.rooms.map((r) => r.rect),
  );
  return covered.uncoveredAreaM2 > EPSILON_AREA
    ? { exposure: 'external', exposedAreaM2: covered.uncoveredAreaM2 }
    : { exposure: 'internal', exposedAreaM2: 0 };
}
```

## When the model is recomputed

Classification runs whenever room geometry changes (add/move/resize/delete room, add
floor). The store recomputes `WallSegment[]` and floor/ceiling `exposure` for affected
rooms and stores the snapshot on the model (so it serializes), then invalidates the
results cache. Editor colours walls by exposure so mis-classification is visible.

## De-risking

- Keep rooms axis-aligned (the spec says rectangular) — avoids general polygon maths.
- Centralize `EPSILON_MM`; never compare coordinates with `===`.
- Unit-test the edge cases: touching corners, T-junctions, partial overlaps, stacked
  rooms with offsets, ground floor, and explicitly-marked external roofs (doc 08).
