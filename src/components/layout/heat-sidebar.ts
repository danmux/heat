import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import '../panels/heat-design-conditions.ts';

/**
 * Contextual property-panel host. For now it shows the design-conditions
 * panel; later phases render the selection-specific panel (room, ceiling,
 * emitter, pipe) above it based on `EditorState.selection`.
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

  override render() {
    return html`<heat-design-conditions></heat-design-conditions>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-sidebar': HeatSidebar;
  }
}
