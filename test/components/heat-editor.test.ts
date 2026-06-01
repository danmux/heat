import { expect, test } from 'vitest';
import { fixture, html, nextFrame } from '@open-wc/testing';
import '../../src/components/heat-app.ts';
import type { HeatApp } from '../../src/components/heat-app.ts';

async function querySub<T extends Element>(
  app: HeatApp,
  outer: string,
  inner: string,
): Promise<T> {
  for (let i = 0; i < 10; i++) {
    const host = app.shadowRoot?.querySelector(outer);
    const found = host?.shadowRoot?.querySelector(inner) as T | null;
    if (found) return found;
    await nextFrame();
  }
  throw new Error(`${outer} >>> ${inner} did not render`);
}

test('the floor-plan renders a rect for the seeded room', async () => {
  const app = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  const rect = await querySub(app, 'heat-floor-plan', 'rect[data-room-id]');
  const roomId = app.store.project.floors[0].rooms[0].id;
  expect(rect.getAttribute('data-room-id')).toBe(roomId);
});

test('the room table lists a row per room and reflects new rooms', async () => {
  const app = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  const table = await querySub<HTMLElement>(app, 'heat-room-table', 'table');
  expect(table.querySelectorAll('tbody tr').length).toBe(1);

  app.store.addRoom(
    0,
    { xMm: 6000, yMm: 0, wMm: 3000, hMm: 3000 },
    {
      name: 'Hall',
    },
  );
  await nextFrame();
  await nextFrame();
  const rows = app.shadowRoot
    ?.querySelector('heat-room-table')
    ?.shadowRoot?.querySelectorAll('tbody tr');
  expect(rows?.length).toBe(2);
});
