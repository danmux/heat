import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { StoreController } from '../../state/store-controller.ts';
import type { SaveStatus } from '../../persistence/autosave.ts';
import { formatKw, formatFlow } from '../../utils/format.ts';

/** Bottom status bar: whole-house totals and the autosave status. */
@customElement('heat-statusbar')
export class HeatStatusbar extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      align-items: center;
      gap: var(--space-lg);
      padding: var(--space-sm) var(--space-lg);
      border-top: 1px solid var(--color-border);
      background: var(--color-surface);
      font-size: 0.85rem;
      color: var(--color-muted);
    }
    strong {
      color: var(--color-text);
    }
    .spacer {
      flex: 1;
    }
    .status {
      text-transform: capitalize;
    }
    .dot {
      display: inline-block;
      width: 0.6em;
      height: 0.6em;
      border-radius: 50%;
      margin-right: var(--space-xs);
      background: var(--color-muted);
    }
    .saved .dot {
      background: var(--color-ok);
    }
    .saving .dot,
    .dirty .dot {
      background: var(--color-warn);
    }
  `;

  private readonly store = new StoreController(this);
  @state() private saveStatus: SaveStatus = 'idle';

  override connectedCallback(): void {
    super.connectedCallback();
    // Poll-free: the Autosave pushes status changes to us.
    queueMicrotask(() => this.wireAutosave());
  }

  private wireAutosave(): void {
    const store = this.store.value;
    if (!store) return;
    this.saveStatus = store.autosave.status;
    store.autosave.onStatusChange = (status) => {
      this.saveStatus = status;
    };
  }

  override render() {
    const store = this.store.value;
    if (!store) return null;
    const result = store.results();
    return html`
      <span
        >Whole-house loss: <strong>${formatKw(result.totalLossW)}</strong></span
      >
      <span
        >Primary flow:
        <strong>${formatFlow(result.primaryMassFlowKgS)}</strong></span
      >
      <span class="spacer"></span>
      <span class="status ${this.saveStatus}"
        ><span class="dot"></span>${this.saveStatus}</span
      >
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-statusbar': HeatStatusbar;
  }
}
