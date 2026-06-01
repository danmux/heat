import { expect, test } from 'vitest';
import { fixture, html } from '@open-wc/testing';
import '../src/components/heat-app.ts';
import type { HeatApp } from '../src/components/heat-app.ts';

test('<heat-app> renders the app heading', async () => {
  const el = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  const heading = el.shadowRoot?.querySelector('h1');
  expect(heading?.textContent).toContain('Low-Temperature Designer');
});

test('<heat-app> provides a store with a default flow temperature', async () => {
  const el = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  expect(el.store.project.design.flowTempC).toBe(45);
});
