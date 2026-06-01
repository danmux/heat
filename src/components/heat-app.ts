import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { provide } from '@lit/context';
import { baseStyles, tokens } from '../styles/tokens.ts';
import { HeatingStore, heatingStoreContext } from '../state/store.ts';
import { formatTemp } from '../utils/format.ts';

/**
 * Root application shell.
 *
 * This is the one fully-wired example component: it owns the {@link HeatingStore}
 * and provides it to descendants via context, and renders the app frame. The
 * actual design panels (room form, results table, system settings…) are the
 * next components to add under `src/components/`.
 */
@customElement('heat-app')
export class HeatApp extends LitElement {
  static override styles = [
    tokens,
    baseStyles,
    css`
      :host {
        display: block;
        min-height: 100vh;
        background: var(--color-bg);
        color: var(--color-text);
        font-family: var(--font-sans);
      }

      header {
        padding: var(--space-lg) var(--space-xl);
        border-bottom: 1px solid var(--color-surface);
      }

      h1 {
        margin: 0;
        font-size: 1.4rem;
      }

      h1 .accent {
        color: var(--color-accent);
      }

      .tagline {
        margin: var(--space-xs) 0 0;
        color: var(--color-muted);
        font-size: 0.9rem;
      }

      main {
        padding: var(--space-xl);
      }

      .placeholder {
        max-width: 42rem;
        padding: var(--space-lg);
        background: var(--color-surface);
        border-radius: var(--radius);
        line-height: 1.6;
      }

      code {
        color: var(--color-accent);
      }
    `,
  ];

  /** Single source of truth for the current design, shared via context. */
  @provide({ context: heatingStoreContext })
  @property({ attribute: false })
  store = new HeatingStore();

  override render() {
    const { flowTempC } = this.store.project.design;
    return html`
      <header>
        <h1>Heat <span class="accent">·</span> Low-Temperature Designer</h1>
        <p class="tagline">
          Size emitters and balance a low-flow-temperature system.
        </p>
      </header>
      <main>
        <section class="placeholder">
          <p>
            Project scaffold is ready. Design flow temperature is currently
            <strong>${formatTemp(flowTempC)}</strong>.
          </p>
          <p>
            Build out the design UI by adding components under
            <code>src/components/</code> — e.g. a room form, a system-settings
            panel, and a results table — each consuming the shared store via
            <code>@consume({ context: heatingStoreContext })</code>.
          </p>
        </section>
      </main>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-app': HeatApp;
  }
}
