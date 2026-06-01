/**
 * Reactive controllers that bridge an `EventTarget`-based context value
 * (the {@link HeatingStore} or {@link EditorState}) to Lit's render lifecycle:
 * they consume the value from context and call `host.requestUpdate()` whenever
 * it dispatches `change`.
 */
import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { ContextConsumer, type Context } from '@lit/context';
import { HeatingStore, heatingStoreContext } from './store.ts';
import { EditorState, editorStateContext } from './selected.ts';

class SubscribingConsumer<T extends EventTarget> implements ReactiveController {
  value?: T;

  constructor(
    private readonly host: ReactiveControllerHost,
    context: Context<unknown, T>,
  ) {
    host.addController(this);
    new ContextConsumer(host as never, {
      context,
      subscribe: true,
      callback: (value: T) => this.bind(value),
    });
  }

  private readonly onChange = (): void => this.host.requestUpdate();

  private bind(value: T): void {
    if (this.value === value) return;
    this.value?.removeEventListener('change', this.onChange);
    this.value = value;
    this.value.addEventListener('change', this.onChange);
    this.host.requestUpdate();
  }

  hostDisconnected(): void {
    this.value?.removeEventListener('change', this.onChange);
  }
}

/** Subscribe a component to the shared {@link HeatingStore}. */
export class StoreController extends SubscribingConsumer<HeatingStore> {
  constructor(host: ReactiveControllerHost) {
    super(host, heatingStoreContext);
  }
}

/** Subscribe a component to the transient {@link EditorState}. */
export class EditorController extends SubscribingConsumer<EditorState> {
  constructor(host: ReactiveControllerHost) {
    super(host, editorStateContext);
  }
}
