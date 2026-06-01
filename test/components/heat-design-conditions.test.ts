import { expect, test } from 'vitest';
import { fixture, html, nextFrame } from '@open-wc/testing';
import '../../src/components/heat-app.ts';
import type { HeatApp } from '../../src/components/heat-app.ts';
import type { HeatDesignConditions } from '../../src/components/panels/heat-design-conditions.ts';
import type { HeatNumberField } from '../../src/components/common/heat-number-field.ts';

async function mountDesignConditions(
  app: HeatApp,
): Promise<HeatDesignConditions> {
  // Wait for context to propagate and nested shadow roots to render.
  for (let i = 0; i < 10; i++) {
    const sidebar = app.shadowRoot?.querySelector('heat-sidebar');
    const dc = sidebar?.shadowRoot?.querySelector(
      'heat-design-conditions',
    ) as HeatDesignConditions | null;
    if (dc?.shadowRoot?.querySelector('heat-number-field')) return dc;
    await nextFrame();
  }
  throw new Error('design-conditions did not render its fields');
}

test('editing a design field writes through to the store model', async () => {
  const app = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  const dc = await mountDesignConditions(app);

  const fields = [
    ...dc.shadowRoot!.querySelectorAll<HeatNumberField>('heat-number-field'),
  ];
  const outdoor = fields.find((f) => f.label === 'Outdoor (design)');
  expect(outdoor).toBeTruthy();

  outdoor!.dispatchEvent(
    new CustomEvent<number>('value-change', {
      detail: -7,
      bubbles: true,
      composed: true,
    }),
  );

  expect(app.store.project.design.outdoorC).toBe(-7);
});

test('the shell renders toolbar, sidebar, and statusbar', async () => {
  const app = await fixture<HeatApp>(html`<heat-app></heat-app>`);
  await app.updateComplete;
  expect(app.shadowRoot?.querySelector('heat-toolbar')).toBeTruthy();
  expect(app.shadowRoot?.querySelector('heat-sidebar')).toBeTruthy();
  expect(app.shadowRoot?.querySelector('heat-statusbar')).toBeTruthy();
});
