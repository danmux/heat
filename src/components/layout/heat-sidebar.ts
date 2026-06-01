import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import { EditorController } from '../../state/store-controller.ts';
import '../panels/heat-design-conditions.ts';
import '../panels/heat-room-panel.ts';
import '../panels/heat-opening-panel.ts';
import '../panels/heat-emitter-panel.ts';

/**
 * Contextual property-panel host. Shows the selection-specific panel (room,
 * opening, emitter/zone, and later pipe) when something is selected, otherwise
 * the design-conditions panel.
 */
@customElement('heat-sidebar')
export class HeatSidebar extends LitElement {
  static override styles = css`
    :host {
      display: block;
      width: 20rem;
      flex: 0 0 auto;
      padding: var(--space-lg);
      border-right: 1px solid var(--color-border);
      background: var(--color-surface);
      overflow-y: auto;
    }
  `;

  private readonly editor = new EditorController(this);

  override render() {
    const selection = this.editor.value?.selection;
    if (selection?.kind === 'room') {
      return html`<heat-room-panel></heat-room-panel>`;
    }
    if (selection?.kind === 'opening') {
      return html`<heat-opening-panel></heat-opening-panel>`;
    }
    if (selection?.kind === 'emitter' || selection?.kind === 'zone') {
      return html`<heat-emitter-panel></heat-emitter-panel>`;
    }
    return html`<heat-design-conditions></heat-design-conditions>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-sidebar': HeatSidebar;
  }
}
