/** The steps of the double tuning knobs. A frequency goes round inside its band: the outer knob changes the whole MHz
 * (kHz tens for the ADF) and leaves the rest, the inner knob changes the rest and leaves the whole MHz. */

export interface Band {
  /** The lowest and highest whole MHz. */
  readonly low: number;
  readonly high: number;
  /** What may follow the point, in kHz. */
  readonly parts: readonly number[];
}

const every = (step: number): number[] => Array.from({ length: 1000 / step }, (_, i) => i * step);
/** Channels 25 kHz apart. */
export const COM: Band = { low: 118, high: 136, parts: every(25) };
/** With 8.33 kHz between them: the names of the channels, not their true frequencies. */
export const COM_NARROW: Band = { low: 118, high: 136, parts: every(5).filter(part => part % 25 !== 20) };
export const NAV: Band = { low: 108, high: 117, parts: every(50) };
/** AOM volume 2, PDF page 907, in kHz. */
export const ADF = { low: 100, high: 1749.5, outer: 10, inner: 0.5 };

/** A place in a row of `count`, going round. */
export const round = (place: number, count: number): number => ((place % count) + count) % count;

/** The frequency in MHz after some clicks of the outer and inner knob. */
export function tuned(band: Band, mhz: number, outer: number, inner: number): number {
  const khz = Math.round(mhz * 1000), whole = Math.floor(khz / 1000), rest = khz - whole * 1000;
  let place = 0;
  band.parts.forEach((part, i) => { if (Math.abs(part - rest) < Math.abs(band.parts[place] - rest)) place = i; });
  const count = band.high - band.low + 1;
  const start = Math.min(band.high, Math.max(band.low, whole));
  return band.low + round(start - band.low + outer, count) + band.parts[round(place + inner, band.parts.length)] / 1000;
}

/** The same for the ADF, in kHz. The tens for the outer knob are an estimate. */
export function tunedAdf(khz: number, outer: number, inner: number): number {
  const count = (ADF.high - ADF.low) / ADF.inner + 1, start = Math.min(ADF.high, Math.max(ADF.low, khz));
  const place = Math.round((start - ADF.low + outer * ADF.outer) / ADF.inner) + inner;
  return ADF.low + round(place, count) * ADF.inner;
}

/** A transponder code: the outer knob turns its first two figures, the inner one the last two; there is no 8 or 9. */
export function codeAfter(code: number, outer: number, inner: number): number {
  const pair = (value: number, clicks: number) => {
    const n = round(Math.floor(value / 10) % 8 * 8 + value % 10 % 8 + clicks, 64);
    return Math.floor(n / 8) * 10 + n % 8;
  };
  const now = Math.min(7777, Math.max(0, Math.round(code)));
  return pair(Math.floor(now / 100), outer) * 100 + pair(now % 100, inner);
}

/** A whole number as the simulator's packed events want it: each decimal figure in four bits. */
export const packed = (value: number): number => parseInt(String(Math.max(0, Math.round(value))), 16);
