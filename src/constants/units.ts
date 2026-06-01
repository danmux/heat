/** Unit conversion helpers. Internal maths is SI; these bridge to model units. */

export const mmToM = (mm: number): number => mm / 1000;
export const mToMm = (m: number): number => m * 1000;

export const wToKw = (w: number): number => w / 1000;
export const kwToW = (kw: number): number => kw * 1000;

export const paToKpa = (pa: number): number => pa / 1000;
export const kpaToPa = (kpa: number): number => kpa * 1000;

/** kPa → bar (1 bar = 100 kPa). */
export const kpaToBar = (kpa: number): number => kpa / 100;
export const barToKpa = (bar: number): number => bar * 100;

/** Area of a rectangle given in mm, returned in m². */
export const mm2ToM2 = (mm2: number): number => mm2 / 1_000_000;

/** kg/s → L/min (water, ρ ≈ 1 kg/L). */
export const kgsToLpm = (kgs: number): number => kgs * 60;
