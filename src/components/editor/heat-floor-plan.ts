import { LitElement, html, css, svg, type TemplateResult } from 'lit';
import { customElement, state, query } from 'lit/decorators.js';
import {
  StoreController,
  EditorController,
} from '../../state/store-controller.ts';
import type { Point, Rect } from '../../types/geometry.ts';
import type { Floor, OpeningKind, Room } from '../../types/rooms.ts';
import {
  snapPoint,
  projectToNearestWall,
  collectEdges,
  snapPointToEdges,
  snapRectToEdges,
  DEFAULT_GRID_MM,
} from '../../geometry/snapping.ts';
import {
  DEFAULT_DOOR_CONSTRUCTION_ID,
  DEFAULT_WINDOW_CONSTRUCTION_ID,
} from '../../data/standard-constructions.ts';
import { DEFAULT_EMITTER_TYPE_ID } from '../../data/standard-emitters.ts';
import type { PipeResult, RoomResult } from '../../types/results.ts';
import type { PipeNode } from '../../types/pipework.ts';
import { contains } from '../../geometry/rect.ts';
import { snapToPoint } from '../../geometry/snapping.ts';
import { renderGridLayer } from './heat-grid-layer.ts';
import { renderRoomsLayer, type HandleId } from './heat-rooms-layer.ts';
import { renderOpeningsLayer } from './heat-openings-layer.ts';
import { renderEmittersLayer } from './heat-emitters-layer.ts';
import { renderPipesLayer } from './heat-pipes-layer.ts';
import { renderOverlayLayer } from './heat-overlay-layer.ts';
import { clientToModel, viewScale, type ViewBox } from './viewbox.ts';

type DragMode = 'none' | 'pan' | 'move' | 'resize' | 'draw' | 'draw-zone';

const MIN_ROOM_MM = DEFAULT_GRID_MM;

/**
 * The SVG floor-plan editor. Owns one `<svg>` viewport and the entire pointer
 * FSM (select/move/resize, draw-room, pan, zoom); the layer modules are dumb
 * render helpers. Edits flow one-directionally into the store on pointer-up.
 */
@customElement('heat-floor-plan')
export class HeatFloorPlan extends LitElement {
  static override styles = css`
    :host {
      display: block;
      width: 100%;
      height: 100%;
      background: var(--color-bg);
    }
    svg {
      width: 100%;
      height: 100%;
      display: block;
      touch-action: none;
      cursor: crosshair;
    }
    svg.select {
      cursor: default;
    }
  `;

  private readonly store = new StoreController(this);
  private readonly editor = new EditorController(this);

  @state() private vb: ViewBox = { x: -500, y: -500, w: 9000, h: 7000 };
  @query('svg') private svgEl!: SVGSVGElement;

  private mode: DragMode = 'none';
  private pointerId?: number;
  private startModel = { xMm: 0, yMm: 0 };
  private startRect?: Rect;
  private handle?: HandleId;
  private dragRoomId?: string;
  private liveRect?: Rect;
  private previewRect?: Rect;
  private fittedFloor?: number;
  private pendingNodeId?: string;

  private get activeFloor(): Floor | undefined {
    const level = this.editor.value?.activeFloorLevel ?? 0;
    return this.store.value?.project.floors.find((f) => f.level === level);
  }

  override willUpdate(): void {
    // Fit the view the first time we see a given floor (pre-render so the new
    // viewBox is part of this same update cycle).
    const floor = this.activeFloor;
    if (floor && this.fittedFloor !== floor.level) {
      this.fittedFloor = floor.level;
      this.fitToContent(floor);
    }
    // Drop a half-finished pipe run when leaving the draw-pipe tool.
    if (this.editor.value?.activeTool !== 'draw-pipe' && this.pendingNodeId) {
      this.pendingNodeId = undefined;
    }
  }

  override render() {
    const floor = this.activeFloor;
    const rooms = this.renderRooms(floor?.rooms ?? []);
    const tool = this.editor.value?.activeTool ?? 'select';
    const vb = `${this.vb.x} ${this.vb.y} ${this.vb.w} ${this.vb.h}`;
    return html`<svg
      class=${tool === 'select' ? 'select' : ''}
      viewBox=${vb}
      @pointerdown=${this.onPointerDown}
      @pointermove=${this.onPointerMove}
      @pointerup=${this.onPointerUp}
      @wheel=${this.onWheel}
    >
      ${renderGridLayer(this.vb)}
      ${renderRoomsLayer({
        rooms,
        selectedId: this.editor.value?.selection?.id,
        vb: this.vb,
      })}
      ${renderOpeningsLayer({
        rooms,
        selectedId: this.editor.value?.selection?.id,
        vb: this.vb,
      })}
      ${renderEmittersLayer({
        emitters: floor?.emitters ?? [],
        zones: floor?.emitterZones ?? [],
        types: this.emitterTypes(),
        selectedId: this.editor.value?.selection?.id,
        vb: this.vb,
      })}
      ${renderPipesLayer({
        nodes: this.pipeNodes(),
        sections: this.activePipeSections(),
        heatSource: this.activeHeatSource(),
        results: this.pipeResults(),
        selectedId: this.editor.value?.selection?.id,
        pendingNodeId: this.pendingNodeId,
        vb: this.vb,
      })}
      ${renderOverlayLayer({ rooms, results: this.results(), vb: this.vb })}
      ${this.renderPreview()}
    </svg>`;
  }

  /** Per-room results keyed by room id (read-only overlay data). */
  private results(): Map<string, RoomResult> {
    const result = this.store.value?.results();
    return new Map((result?.rooms ?? []).map((r) => [r.roomId, r]));
  }

  private emitterTypes() {
    return new Map(
      (this.store.value?.project.library.emitterTypes ?? []).map((t) => [
        t.id,
        t,
      ]),
    );
  }

  private pipeNodes(): Map<string, PipeNode> {
    return new Map(
      (this.store.value?.project.pipework.nodes ?? []).map((n) => [n.id, n]),
    );
  }

  private activePipeSections() {
    const level = this.editor.value?.activeFloorLevel ?? 0;
    return (this.store.value?.project.pipework.sections ?? []).filter(
      (s) => s.floorLevel === level,
    );
  }

  private activeHeatSource() {
    const hs = this.store.value?.project.pipework.heatSource;
    const level = this.editor.value?.activeFloorLevel ?? 0;
    return hs && hs.floorLevel === level ? hs : undefined;
  }

  private pipeResults(): Map<string, PipeResult> {
    return new Map(
      (this.store.value?.results().pipes ?? []).map((p) => [p.sectionId, p]),
    );
  }

  /** Apply any in-progress live drag rect to the rendered room set. */
  private renderRooms(rooms: Room[]): Room[] {
    if (!this.liveRect || !this.dragRoomId) return rooms;
    return rooms.map((r) =>
      r.id === this.dragRoomId ? { ...r, rect: this.liveRect! } : r,
    );
  }

  private renderPreview(): TemplateResult | null {
    if (
      (this.mode !== 'draw' && this.mode !== 'draw-zone') ||
      !this.previewRect
    ) {
      return null;
    }
    const r = this.previewRect;
    const color =
      this.mode === 'draw-zone'
        ? 'var(--color-party)'
        : 'var(--color-selected)';
    return svg`<rect
      x=${r.xMm} y=${r.yMm} width=${r.wMm} height=${r.hMm}
      fill="rgba(45,212,191,0.15)" stroke=${color}
      stroke-width=${viewScale(this.vb) * 2} stroke-dasharray=${viewScale(this.vb) * 6}
    />`;
  }

  // --- Pointer FSM -------------------------------------------------------

  private onPointerDown(event: PointerEvent): void {
    const editor = this.editor.value;
    if (!editor) return;
    const model = this.toModel(event);
    this.startModel = model;
    this.pointerId = event.pointerId;
    this.svgEl.setPointerCapture(event.pointerId);

    const target = event.target as Element;
    const roomId = target.getAttribute('data-room-id') ?? undefined;
    const openingId = target.getAttribute('data-opening-id') ?? undefined;
    const emitterId = target.getAttribute('data-emitter-id') ?? undefined;
    const zoneId = target.getAttribute('data-zone-id') ?? undefined;
    const sectionId = target.getAttribute('data-section-id') ?? undefined;
    const handle = target.getAttribute('data-handle') as HandleId | null;

    if (editor.activeTool === 'place-source') {
      this.store.value?.setHeatSource(
        editor.activeFloorLevel,
        snapPoint(model),
      );
      this.mode = 'none';
      return;
    }

    if (editor.activeTool === 'draw-pipe') {
      this.handlePipeClick(model, target);
      this.mode = 'none';
      return;
    }

    if (editor.activeTool === 'draw-room') {
      this.mode = 'draw';
      const snapped = this.snapToRooms(model);
      this.previewRect = { xMm: snapped.xMm, yMm: snapped.yMm, wMm: 0, hMm: 0 };
      return;
    }

    if (
      editor.activeTool === 'add-window' ||
      editor.activeTool === 'add-door'
    ) {
      this.addOpeningAt(
        model,
        editor.activeTool === 'add-window' ? 'window' : 'door',
      );
      this.mode = 'none';
      return;
    }

    if (editor.activeTool === 'place-emitter') {
      this.placeEmitterAt(snapPoint(model));
      this.mode = 'none';
      return;
    }

    if (editor.activeTool === 'place-zone') {
      this.mode = 'draw-zone';
      const snapped = snapPoint(model);
      this.previewRect = { xMm: snapped.xMm, yMm: snapped.yMm, wMm: 0, hMm: 0 };
      return;
    }

    // Select tool.
    if (sectionId) {
      editor.select({ kind: 'section', id: sectionId });
      this.mode = 'none';
      return;
    }
    if (emitterId) {
      editor.select({ kind: 'emitter', id: emitterId });
      this.mode = 'none';
      return;
    }
    if (zoneId) {
      editor.select({ kind: 'zone', id: zoneId });
      this.mode = 'none';
      return;
    }
    if (openingId) {
      editor.select({ kind: 'opening', id: openingId });
      this.mode = 'none';
      return;
    }
    if (roomId && handle) {
      this.mode = 'resize';
      this.handle = handle;
      this.dragRoomId = roomId;
      this.startRect = this.roomRect(roomId);
      editor.select({ kind: 'room', id: roomId });
      return;
    }
    if (roomId) {
      this.mode = 'move';
      this.dragRoomId = roomId;
      this.startRect = this.roomRect(roomId);
      editor.select({ kind: 'room', id: roomId });
      return;
    }
    // Background → pan and clear selection.
    this.mode = 'pan';
    editor.select(undefined);
  }

  private onPointerMove(event: PointerEvent): void {
    if (this.mode === 'none') return;
    const model = this.toModel(event);

    if (this.mode === 'pan') {
      this.vb = {
        ...this.vb,
        x: this.vb.x - (model.xMm - this.startModel.xMm),
        y: this.vb.y - (model.yMm - this.startModel.yMm),
      };
      return;
    }
    if (this.mode === 'draw') {
      // New room: snap its dragged corner to neighbouring room edges.
      this.previewRect = rectFromPoints(
        this.startModel,
        this.snapToRooms(model),
      );
      this.requestUpdate();
      return;
    }
    if (this.mode === 'draw-zone') {
      this.previewRect = rectFromPoints(this.startModel, snapPoint(model));
      this.requestUpdate();
      return;
    }
    if (!this.startRect) return;
    if (this.mode === 'move') {
      // Move by the raw pointer delta, then snap the whole rect to neighbours.
      const moved = {
        ...this.startRect,
        xMm: this.startRect.xMm + (model.xMm - this.startModel.xMm),
        yMm: this.startRect.yMm + (model.yMm - this.startModel.yMm),
      };
      this.liveRect = snapRectToEdges(
        moved,
        this.otherRoomEdges(this.dragRoomId),
        DEFAULT_GRID_MM,
        this.snapThresholdMm(),
      );
      this.requestUpdate();
    } else if (this.mode === 'resize' && this.handle) {
      this.liveRect = resizeRect(
        this.startRect,
        this.handle,
        this.snapToRooms(model, this.dragRoomId),
      );
      this.requestUpdate();
    }
  }

  private onPointerUp(): void {
    const store = this.store.value;
    const editor = this.editor.value;
    if (this.pointerId !== undefined) {
      this.svgEl.releasePointerCapture(this.pointerId);
    }

    if (this.mode === 'draw' && this.previewRect && store && editor) {
      const r = this.previewRect;
      if (r.wMm >= MIN_ROOM_MM && r.hMm >= MIN_ROOM_MM) {
        const id = store.addRoom(editor.activeFloorLevel, r, {
          name: `Room ${(this.activeFloor?.rooms.length ?? 0) + 1}`,
        });
        if (id) editor.select({ kind: 'room', id });
      }
    } else if (
      this.mode === 'draw-zone' &&
      this.previewRect &&
      store &&
      editor
    ) {
      const r = this.previewRect;
      const room = this.roomAt({
        xMm: r.xMm + r.wMm / 2,
        yMm: r.yMm + r.hMm / 2,
      });
      if (room && r.wMm >= MIN_ROOM_MM && r.hMm >= MIN_ROOM_MM) {
        const id = store.addZone(editor.activeFloorLevel, room.id, r);
        if (id) editor.select({ kind: 'zone', id });
      }
    } else if (
      (this.mode === 'move' || this.mode === 'resize') &&
      this.liveRect &&
      this.dragRoomId &&
      store
    ) {
      store.updateRoom(this.dragRoomId, { rect: this.liveRect });
    }

    this.mode = 'none';
    this.pointerId = undefined;
    this.startRect = undefined;
    this.handle = undefined;
    this.dragRoomId = undefined;
    this.liveRect = undefined;
    this.previewRect = undefined;
    this.requestUpdate();
  }

  private onWheel(event: WheelEvent): void {
    event.preventDefault();
    const focus = this.toModelXY(event.clientX, event.clientY);
    const factor = event.deltaY > 0 ? 1.1 : 1 / 1.1;
    const w = this.vb.w * factor;
    const h = this.vb.h * factor;
    // Keep the cursor's model point stationary while zooming.
    this.vb = {
      x: focus.xMm - ((focus.xMm - this.vb.x) * w) / this.vb.w,
      y: focus.yMm - ((focus.yMm - this.vb.y) * h) / this.vb.h,
      w,
      h,
    };
  }

  // --- Helpers -----------------------------------------------------------

  private toModel(event: PointerEvent) {
    return this.toModelXY(event.clientX, event.clientY);
  }

  private toModelXY(clientX: number, clientY: number) {
    return clientToModel(this.svgEl, this.vb, clientX, clientY);
  }

  private roomRect(roomId: string): Rect | undefined {
    return this.activeFloor?.rooms.find((r) => r.id === roomId)?.rect;
  }

  /** The room on the active floor whose rectangle contains the point. */
  private roomAt(model: Point): Room | undefined {
    return this.activeFloor?.rooms.find((r) => contains(r.rect, model));
  }

  /** Edge snap tolerance in model units, scaled so it feels constant on screen. */
  private snapThresholdMm(): number {
    return viewScale(this.vb) * 12;
  }

  /** Edges of the active-floor rooms, excluding the one being dragged. */
  private otherRoomEdges(excludeId?: string) {
    const rects = (this.activeFloor?.rooms ?? [])
      .filter((r) => r.id !== excludeId)
      .map((r) => r.rect);
    return collectEdges(rects);
  }

  /** Snap a point to neighbouring room edges, else the grid. */
  private snapToRooms(model: Point, excludeId?: string): Point {
    return snapPointToEdges(
      model,
      this.otherRoomEdges(excludeId),
      DEFAULT_GRID_MM,
      this.snapThresholdMm(),
    );
  }

  /** Drop a default emitter into the room under the pointer. */
  private placeEmitterAt(model: Point): void {
    const store = this.store.value;
    const editor = this.editor.value;
    const room = this.roomAt(model);
    if (!store || !editor || !room) return;
    const id = store.addEmitter(
      editor.activeFloorLevel,
      room.id,
      DEFAULT_EMITTER_TYPE_ID,
      model,
    );
    if (id) editor.select({ kind: 'emitter', id });
  }

  /** Draw-pipe click: connect the pending node to the resolved node. */
  private handlePipeClick(model: Point, target: Element): void {
    const store = this.store.value;
    const editor = this.editor.value;
    if (!store || !editor) return;
    const nodeId = this.resolvePipeNode(model, target);
    if (!nodeId) return;

    if (this.pendingNodeId && this.pendingNodeId !== nodeId) {
      const id = store.addPipeSection(this.pendingNodeId, nodeId, {
        floorLevel: editor.activeFloorLevel,
      });
      editor.select({ kind: 'section', id });
    }
    // Chain: the resolved node becomes the start of the next section.
    this.pendingNodeId = nodeId;
    this.requestUpdate();
  }

  /** Resolve the pipe node for a click: existing node/emitter/source/section
   * (tee split) or a fresh endpoint, snapping to nearby nodes. */
  private resolvePipeNode(model: Point, target: Element): string | undefined {
    const store = this.store.value;
    const editor = this.editor.value;
    if (!store || !editor) return undefined;
    const level = editor.activeFloorLevel;
    const snapped = snapPoint(model);

    const nodeId = target.getAttribute('data-node-id');
    if (nodeId) return nodeId;
    const emitterId = target.getAttribute('data-emitter-id');
    if (emitterId) return store.ensureEmitterNode(emitterId);
    if (target.getAttribute('data-source')) {
      return store.project.pipework.heatSource?.pipeNodeId;
    }
    const sectionId = target.getAttribute('data-section-id');
    if (sectionId) return store.insertTee(sectionId, snapped);

    // Snap to a nearby existing node on this floor before creating one.
    const near = snapToPoint(
      snapped,
      store.project.pipework.nodes
        .filter((n) => n.floorLevel === level)
        .map((n) => ({ xMm: n.at.xMm, yMm: n.at.yMm, id: n.id })),
      300,
    );
    if (near) return near.id;
    return store.addPipeNode(level, snapped, 'endpoint');
  }

  /** Add a window/door to the wall nearest the pointer on the active floor. */
  private addOpeningAt(model: Point, kind: OpeningKind): void {
    const store = this.store.value;
    const floor = this.activeFloor;
    if (!store || !floor) return;

    let best:
      | { roomId: string; side: ReturnType<typeof projectToNearestWall> }
      | undefined;
    for (const room of floor.rooms) {
      const proj = projectToNearestWall(room.rect, model);
      if (!best || proj.distanceMm < best.side.distanceMm) {
        best = { roomId: room.id, side: proj };
      }
    }
    // Only attach when reasonably close to a wall.
    if (!best || best.side.distanceMm > 1500) return;

    const widthMm = kind === 'window' ? 1200 : 900;
    const heightMm = kind === 'window' ? 1200 : 2000;
    const room = floor.rooms.find((r) => r.id === best!.roomId)!;
    const wallLen =
      best.side.side === 'north' || best.side.side === 'south'
        ? room.rect.wMm
        : room.rect.hMm;
    const offsetMm = Math.max(
      0,
      Math.min(best.side.offsetMm - widthMm / 2, wallLen - widthMm),
    );

    const id = store.addOpening(best.roomId, {
      kind,
      side: best.side.side,
      offsetMm,
      widthMm,
      heightMm,
      constructionId:
        kind === 'window'
          ? DEFAULT_WINDOW_CONSTRUCTION_ID
          : DEFAULT_DOOR_CONSTRUCTION_ID,
    });
    if (id) this.editor.value?.select({ kind: 'opening', id });
  }

  private fitToContent(floor: Floor): void {
    if (floor.rooms.length === 0) {
      this.vb = { x: -500, y: -500, w: 9000, h: 7000 };
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const r of floor.rooms) {
      minX = Math.min(minX, r.rect.xMm);
      minY = Math.min(minY, r.rect.yMm);
      maxX = Math.max(maxX, r.rect.xMm + r.rect.wMm);
      maxY = Math.max(maxY, r.rect.yMm + r.rect.hMm);
    }
    const pad = Math.max(1000, (maxX - minX) * 0.15, (maxY - minY) * 0.15);
    this.vb = {
      x: minX - pad,
      y: minY - pad,
      w: maxX - minX + pad * 2,
      h: maxY - minY + pad * 2,
    };
  }
}

function rectFromPoints(
  a: { xMm: number; yMm: number },
  b: { xMm: number; yMm: number },
): Rect {
  return {
    xMm: Math.min(a.xMm, b.xMm),
    yMm: Math.min(a.yMm, b.yMm),
    wMm: Math.abs(b.xMm - a.xMm),
    hMm: Math.abs(b.yMm - a.yMm),
  };
}

function resizeRect(
  start: Rect,
  handle: HandleId,
  p: { xMm: number; yMm: number },
): Rect {
  const x0 = handle === 'nw' || handle === 'sw' ? p.xMm : start.xMm;
  const y0 = handle === 'nw' || handle === 'ne' ? p.yMm : start.yMm;
  const x1 = handle === 'ne' || handle === 'se' ? p.xMm : start.xMm + start.wMm;
  const y1 = handle === 'sw' || handle === 'se' ? p.yMm : start.yMm + start.hMm;
  const xMin = Math.min(x0, x1);
  const yMin = Math.min(y0, y1);
  return {
    xMm: xMin,
    yMm: yMin,
    wMm: Math.max(MIN_ROOM_MM, Math.abs(x1 - x0)),
    hMm: Math.max(MIN_ROOM_MM, Math.abs(y1 - y0)),
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-floor-plan': HeatFloorPlan;
  }
}
