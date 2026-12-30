/** The elevator's trim tabs, in degrees; plus is nose up. AOM volume 2, PDF page 644, and flight_model.cfg. */
export const TAB = { down: 5, up: 15 } as const;

/** Degrees from the simulator's percent, which counts each way by itself from 0. */
export const tab = (percent: number): number => percent / 100 * (percent > 0 ? TAB.up : TAB.down);
