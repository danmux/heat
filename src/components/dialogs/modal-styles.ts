import { css } from 'lit';

/** Shared modal/backdrop styling for dialog components. */
export const modalStyles = css`
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 10;
  }
  .dialog {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    z-index: 11;
    width: min(32rem, 92vw);
    background: var(--color-surface);
    color: var(--color-text);
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
    padding: var(--space-lg);
    display: flex;
    flex-direction: column;
    gap: var(--space-md);
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.45);
  }
  .dialog h2 {
    margin: 0;
    font-size: 1.1rem;
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-sm);
  }
  button {
    background: var(--color-surface-2);
    color: var(--color-text);
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
    padding: var(--space-xs) var(--space-md);
    font: inherit;
    cursor: pointer;
  }
  button:hover {
    border-color: var(--color-accent);
  }
`;
