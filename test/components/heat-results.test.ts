import { expect, test } from 'vitest';
import { fixture, html, nextFrame } from '@open-wc/testing';
import '../../src/components/heat-app.ts';
import type { HeatApp } from '../../src/components/heat-app.ts';

async function querySub<T extends Element>(
  app: HeatApp,
  outer: string,
  inner: string,
): Promise<T> {
  for (let i = 0; i < 12; i++) {
    const host = app.shadowRoot?.querySelector(outer);
    const found = host?.shadowRoot?.querySelector(inner) as T | null;
    if (found) return found;
    await nextFrame();
  }
  throw new Error(`${outer} >>> ${inner} did not render`);
}

test('the overlay layer shows a per-room loss in kW on the plan', async () => {
  const app = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  const overlay = await querySub<SVGGElement>(
    app,
    'heat-floor-plan',
    'g.overlay-layer',
  );
  expect(overlay.textContent).toMatch(/kW/);
});

test('the room table shows a loss column and a whole-house total', async () => {
  const app = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  const table = await querySub<HTMLTableElement>(
    app,
    'heat-room-table',
    'table',
  );
  const headers = [...table.querySelectorAll('th')].map((h) => h.textContent);
  expect(headers).toContain('Loss');
  expect(table.querySelector('tfoot')?.textContent).toMatch(/Whole house/);
});

test('the loss chart renders a polyline and a design-point marker', async () => {
  const app = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  const svgEl = await querySub<SVGSVGElement>(app, 'heat-loss-chart', 'svg');
  expect(svgEl.querySelector('polyline')).toBeTruthy();
  expect(svgEl.querySelector('circle')).toBeTruthy();
});
