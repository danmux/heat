import { expect, test } from 'vitest';
import { fixture, html } from '@open-wc/testing';
import '../src/components/heat-app.ts';
import type { HeatApp } from '../src/components/heat-app.ts';

test('<heat-app> renders the toolbar brand', async () => {
  const el = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  await el.updateComplete;
  const toolbar = el.shadowRoot?.querySelector('heat-toolbar');
  expect(toolbar?.shadowRoot?.querySelector('.brand')?.textContent).toContain(
    'Heat',
  );
});

test('<heat-app> provides a store with a default flow temperature', async () => {
  const el = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  expect(el.store.project.design.flowTempC).toBe(45);
});
