import { expect, test } from 'vitest';
import { fixture, html, nextFrame } from '@open-wc/testing';
import '../../src/components/heat-app.ts';
import type { HeatApp } from '../../src/components/heat-app.ts';

test('switching to the System tab shows per-room mass flow and a primary total', async () => {
  const app = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  await app.updateComplete;

  // Click the "System" dock tab.
  const tabs = [
    ...(app.shadowRoot?.querySelectorAll<HTMLButtonElement>('.tabs button') ??
      []),
  ];
  const systemTab = tabs.find((b) => b.textContent?.trim() === 'System');
  expect(systemTab).toBeTruthy();
  systemTab!.click();
  await app.updateComplete;

  let table: HTMLElement | null = null;
  for (let i = 0; i < 10 && !table; i++) {
    table =
      app.shadowRoot
        ?.querySelector('heat-system-table')
        ?.shadowRoot?.querySelector('table') ?? null;
    if (!table) await nextFrame();
  }
  expect(table).toBeTruthy();
  // Header has a Mass flow column and the footer reports the primary flow.
  const headers = [...table!.querySelectorAll('th')].map((h) => h.textContent);
  expect(headers).toContain('Mass flow');
  expect(table!.querySelector('tfoot')?.textContent).toMatch(/Primary/);
  expect(table!.querySelector('tfoot')?.textContent).toMatch(/kg\/s/);
});
