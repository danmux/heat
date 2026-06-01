import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import {
  StoreController,
  EditorController,
} from '../../state/store-controller.ts';
import type { Room, RoomType } from '../../types/rooms.ts';
import type { WallSide } from '../../types/geometry.ts';
import { WALL_SIDES } from '../../types/geometry.ts';
import { ROOM_TYPE_DEFAULTS } from '../../data/room-type-defaults.ts';
import '../common/heat-number-field.ts';
import '../common/heat-select.ts';
import './heat-construction-picker.ts';
import './heat-ceiling-panel.ts';

const ROOM_TYPE_OPTIONS = (Object.keys(ROOM_TYPE_DEFAULTS) as RoomType[]).map(
  (t) => ({ value: t, label: t[0].toUpperCase() + t.slice(1) }),
);

const WALL_LABELS: Record<WallSide, string> = {
  north: 'North wall',
  east: 'East wall',
  south: 'South wall',
  west: 'West wall',
};

/** Contextual panel for the selected room: name, type, dimensions, height.
 * Manual dimension entry is authoritative (snapping is only a convenience). */
@customElement('heat-room-panel')
export class HeatRoomPanel extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-md);
    }
    h3 {
      margin: 0;
      font-size: 0.95rem;
    }
    label.text {
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
      font-size: 0.85rem;
      color: var(--color-muted);
    }
    input.name {
      background: var(--color-bg);
      color: var(--color-text);
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      padding: var(--space-xs) var(--space-sm);
      font: inherit;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-sm) var(--space-md);
    }
    button.delete {
      align-self: flex-start;
      background: transparent;
      color: var(--color-undersized);
      border: 1px solid var(--color-undersized);
      border-radius: var(--radius);
      padding: var(--space-xs) var(--space-md);
      font: inherit;
      cursor: pointer;
    }
  `;

  private readonly store = new StoreController(this);
  private readonly editor = new EditorController(this);

  private get room(): Room | undefined {
    const sel = this.editor.value?.selection;
    if (sel?.kind !== 'room') return undefined;
    for (const f of this.store.value?.project.floors ?? []) {
      const r = f.rooms.find((x) => x.id === sel.id);
      if (r) return r;
    }
    return undefined;
  }

  override render() {
    const room = this.room;
    if (!room) return null;
    const update = (patch: Partial<Room>) =>
      this.store.value?.updateRoom(room.id, patch);
    const setRect = (p: Partial<Room['rect']>) =>
      update({ rect: { ...room.rect, ...p } });

    return html`
      <h3>Room</h3>
      <label class="text">
        Name
        <input
          class="name"
          .value=${room.name}
          @change=${(e: Event) =>
            update({ name: (e.target as HTMLInputElement).value })}
        />
      </label>
      <heat-select
        label="Type"
        .value=${room.type}
        .options=${ROOM_TYPE_OPTIONS}
        @value-change=${(e: CustomEvent<string>) =>
          update({ type: e.detail as RoomType })}
      ></heat-select>
      <div class="grid">
        <heat-number-field
          label="Width"
          unit="mm"
          step="50"
          .value=${room.rect.wMm}
          @value-change=${(e: CustomEvent<number>) =>
            setRect({ wMm: e.detail })}
        ></heat-number-field>
        <heat-number-field
          label="Depth"
          unit="mm"
          step="50"
          .value=${room.rect.hMm}
          @value-change=${(e: CustomEvent<number>) =>
            setRect({ hMm: e.detail })}
        ></heat-number-field>
        <heat-number-field
          label="Wall height"
          unit="mm"
          step="50"
          .value=${room.wallHeightMm}
          @value-change=${(e: CustomEvent<number>) =>
            update({ wallHeightMm: e.detail })}
        ></heat-number-field>
      </div>

      <h3>Walls</h3>
      ${WALL_SIDES.map((side) => this.renderWall(room, side))}

      <heat-construction-picker
        label="Floor"
        .value=${room.floor.constructionId}
        .kinds=${['floor']}
        @value-change=${(e: CustomEvent<string>) =>
          this.store.value?.setFloorConstruction(room.id, e.detail)}
      ></heat-construction-picker>

      <heat-ceiling-panel></heat-ceiling-panel>

      <button
        class="delete"
        @click=${() => this.store.value?.removeRoom(room.id)}
      >
        Delete room
      </button>
    `;
  }

  /** A construction picker (and per-wall solid thickness) for one wall side. */
  private renderWall(room: Room, side: WallSide) {
    const store = this.store.value;
    if (!store) return null;
    const wall = room.walls[side];
    const set = (constructionId: string, thicknessMm?: number) =>
      store.setWallConstruction(room.id, side, constructionId, thicknessMm);

    return html`
      <heat-construction-picker
        label=${WALL_LABELS[side]}
        .value=${wall.constructionId}
        .kinds=${['wall']}
        @value-change=${(e: CustomEvent<string>) =>
          set(e.detail, wall.thicknessMm)}
      ></heat-construction-picker>
      ${this.isSolid(wall.constructionId)
        ? html`<heat-number-field
            label="Thickness"
            unit="mm"
            step="10"
            .value=${wall.thicknessMm ?? 0}
            @value-change=${(e: CustomEvent<number>) =>
              set(wall.constructionId, e.detail)}
          ></heat-number-field>`
        : null}
    `;
  }

  private isSolid(constructionId: string): boolean {
    const c = this.store.value?.project.library.constructions.find(
      (x) => x.id === constructionId,
    );
    return c?.buildUp === 'solid';
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-room-panel': HeatRoomPanel;
  }
}
