import { LitElement, html, css, svg } from 'lit';
import { customElement } from 'lit/decorators.js';
import { StoreController } from '../../state/store-controller.ts';
import { lossVsOutdoor } from '../../calc/aggregate.ts';

const W = 320;
const H = 180;
const PAD_L = 40;
const PAD_B = 26;
const PAD_T = 12;
const PAD_R = 12;

/**
 * External-temperature-vs-whole-house-heat-loss chart. Hand-rolled SVG
 * polyline (zero dependencies) fed by `calc/aggregate.lossVsOutdoor`, with a
 * marker at the current design outdoor temperature.
 */
@customElement('heat-loss-chart')
export class HeatLossChart extends LitElement {
  static override styles = css`
    :host {
      display: block;
      padding: var(--space-sm);
    }
    h4 {
      margin: 0 0 var(--space-xs);
      font-size: 0.85rem;
      color: var(--color-muted);
      font-weight: 600;
    }
    svg {
      width: 100%;
      height: auto;
      display: block;
    }
    text {
      fill: var(--color-muted);
      font-size: 9px;
    }
  `;

  private readonly store = new StoreController(this);

  override render() {
    const store = this.store.value;
    if (!store) return null;
    const design = store.project.design;

    const temps: number[] = [];
    for (let t = -15; t <= 18; t += 3) temps.push(t);
    const series = lossVsOutdoor(store.project, temps);

    const tMin = temps[0];
    const tMax = temps[temps.length - 1];
    const maxLossKw = Math.max(0.1, ...series.map((p) => p.totalLossW / 1000));

    const x = (t: number) =>
      PAD_L + ((t - tMin) / (tMax - tMin)) * (W - PAD_L - PAD_R);
    const y = (kw: number) =>
      H - PAD_B - (kw / maxLossKw) * (H - PAD_T - PAD_B);

    const points = series
      .map(
        (p) => `${x(p.tempC).toFixed(1)},${y(p.totalLossW / 1000).toFixed(1)}`,
      )
      .join(' ');

    const current = lossVsOutdoor(store.project, [design.outdoorC])[0];
    const cx = x(design.outdoorC);
    const cy = y(current.totalLossW / 1000);

    return html`
      <h4>Heat loss vs outdoor temperature</h4>
      <svg
        viewBox="0 0 ${W} ${H}"
        role="img"
        aria-label="Heat loss versus outdoor temperature"
      >
        <!-- axes -->
        <line
          x1=${PAD_L}
          y1=${PAD_T}
          x2=${PAD_L}
          y2=${H - PAD_B}
          stroke="var(--color-border)"
        />
        <line
          x1=${PAD_L}
          y1=${H - PAD_B}
          x2=${W - PAD_R}
          y2=${H - PAD_B}
          stroke="var(--color-border)"
        />
        <!-- y labels -->
        <text x=${PAD_L - 4} y=${PAD_T + 4} text-anchor="end">
          ${maxLossKw.toFixed(1)} kW
        </text>
        <text x=${PAD_L - 4} y=${H - PAD_B} text-anchor="end">0</text>
        <!-- x labels -->
        <text x=${PAD_L} y=${H - PAD_B + 12} text-anchor="middle">
          ${tMin}°
        </text>
        <text x=${W - PAD_R} y=${H - PAD_B + 12} text-anchor="end">
          ${tMax}°
        </text>
        <!-- series -->
        <polyline
          points=${points}
          fill="none"
          stroke="var(--color-accent)"
          stroke-width="2"
        />
        <!-- design-point marker -->
        ${svg`<line x1=${cx} y1=${PAD_T} x2=${cx} y2=${H - PAD_B}
          stroke="var(--color-warn)" stroke-dasharray="3 3" />`}
        <circle cx=${cx} cy=${cy} r="3.5" fill="var(--color-warn)" />
        <text
          x=${cx}
          y=${PAD_T + 8}
          text-anchor="middle"
          fill="var(--color-warn)"
        >
          ${design.outdoorC}° → ${(current.totalLossW / 1000).toFixed(2)} kW
        </text>
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-loss-chart': HeatLossChart;
  }
}
