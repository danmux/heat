import { createContext } from '@lit/context';
import { emptySystem, type HeatingSystem } from '../types/heating.ts';

/**
 * Application state container.
 *
 * Provided via `@lit/context` so any descendant component can `@consume` the
 * current `HeatingSystem` without prop-drilling. The root `<heat-app>`
 * component owns the single source of truth and provides it.
 *
 * As the app grows, give the store mutation methods (addRoom, setFlowTemp…)
 * and have components dispatch through them rather than mutating directly.
 */
export class HeatingStore {
  system: HeatingSystem = structuredClone(emptySystem);
}

/** Context token used by providers and consumers of the store. */
export const heatingStoreContext = createContext<HeatingStore>(
  Symbol('heating-store'),
);
