/**
 * Transient editor state — the active tool, active floor, and current
 * selection. This is NOT part of the persisted `Project`; it lives in its own
 * context (`editorStateContext`) alongside the store. Dispatches `change` so
 * components can subscribe and re-render.
 */
import { createContext } from '@lit/context';

export type ToolId =
  | 'select'
  | 'draw-room'
  | 'add-window'
  | 'add-door'
  | 'draw-pipe'
  | 'add-riser'
  | 'place-emitter'
  | 'place-zone'
  | 'place-source';

export type SelectionKind =
  | 'room'
  | 'opening'
  | 'emitter'
  | 'zone'
  | 'section'
  | 'node';

export interface Selection {
  kind: SelectionKind;
  id: string;
}

export class EditorState extends EventTarget {
  activeTool: ToolId = 'select';
  activeFloorLevel = 0;
  selection?: Selection;

  setTool(tool: ToolId): void {
    this.activeTool = tool;
    if (tool !== 'select') this.selection = undefined;
    this.notify();
  }

  setFloor(level: number): void {
    this.activeFloorLevel = level;
    this.selection = undefined;
    this.notify();
  }

  select(selection: Selection | undefined): void {
    this.selection = selection;
    this.notify();
  }

  isSelected(kind: SelectionKind, id: string): boolean {
    return this.selection?.kind === kind && this.selection.id === id;
  }

  private notify(): void {
    this.dispatchEvent(new Event('change'));
  }
}

export const editorStateContext = createContext<EditorState>(
  Symbol('editor-state'),
);
