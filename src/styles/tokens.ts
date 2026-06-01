import { css } from 'lit';

/**
 * Design tokens exposed as CSS custom properties.
 *
 * Define these once on `:host` of the root component (or `:root` in a global
 * stylesheet) and reference them with `var(--...)` from any component's
 * scoped styles.
 */
export const tokens = css`
  :host {
    --color-bg: #0f1720;
    --color-surface: #18222e;
    --color-text: #e6edf3;
    --color-muted: #9bb0c1;
    --color-accent: #2dd4bf;
    --color-warn: #f59e0b;
    --color-border: #2a3947;
    --color-surface-2: #1f2c3a;

    /* Result / status colours */
    --color-undersized: #ef4444; /* RED: emitter output < room loss */
    --color-ok: #22c55e;

    /* Wall / element exposure colours (floor-plan editor) */
    --color-external: #f87171; /* exposed to outside */
    --color-party: #60a5fa; /* shared with a neighbour */
    --color-internal: #475569; /* internal partition */
    --color-grid: #243240;
    --color-selected: #2dd4bf;

    --space-xs: 0.25rem;
    --space-sm: 0.5rem;
    --space-md: 1rem;
    --space-lg: 1.5rem;
    --space-xl: 2.5rem;

    --radius: 8px;
    --font-sans:
      system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  }
`;

/** Reusable resets / primitives shared across components. */
export const baseStyles = css`
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
`;
