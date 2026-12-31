/** The most torque for take-off with the packs on, from the tables of AOM volume 1, PDF pages 280 and 281: every fourth
 * height of them. A row is a pressure height in feet, the temperature in Celsius of its first figure, and the torque in
 * percent for each 5 degrees more. */
const ROWS: readonly (readonly [feet: number, celsius: number, torques: readonly number[]])[] = [
  [0, 25, [100, 95.3, 90.6, 86.4, 82.2, 78.3]],
  [2000, 20, [98.1, 93, 87.9, 83.5, 79.3, 75.6, 71.9]],
  [4000, 15, [95.8, 90.6, 85.3, 80.7, 76.6, 72.9, 69.4]],
  [6000, 5, [95.8, 91.7, 87.4, 82.7, 78.2, 74.1, 70.2, 66.8]],
  [8000, -10, [98, 95, 91.9, 87.9, 84, 80, 75.9, 71.7, 67.7, 64.3]],
  [10000, -20, [96.8, 93.7, 90.8, 87.9, 84.2, 80.4, 77, 73.7, 69.5, 65.3, 61.9, 58.5]],
  [12000, -35, [97.4, 94.9, 92.3, 89.7, 86.9, 84, 80.6, 77, 73.7, 70.4, 66.9, 63.2, 59.7, 56.4]],
  [14000, -45, [94.8, 92.3, 90, 87.6, 85.3, 82.8, 80.1, 77, 73.6, 70.3, 67.2, 64, 60.9, 57.6, 54.3]],
];
const STEP = 5;
/** What the packs take: without them there is this much more, from the airport table on PDF page 315. */
const PACKS = 1.04;

/** The value at a place between rows of equal distance; past the ends it goes on as straight as there. */
function between(values: readonly number[], place: number): number {
  const i = Math.min(Math.max(Math.floor(place), 0), values.length - 2);
  return values[i] + (values[i + 1] - values[i]) * (place - i);
}

/** Percent of torque at a pressure height and an outside temperature; 100 is what the gearbox may take. */
export function takeOffTorque(feet: number, celsius: number, packs = true): number {
  const place = Math.min(Math.max(feet, 0), ROWS[ROWS.length - 1][0]) / (ROWS[1][0] - ROWS[0][0]);
  const all = between(ROWS.map(([, first, torques]) => between(torques, (celsius - first) / STEP)), place);
  return Math.min(all * (packs ? 1 : PACKS), 100);
}
