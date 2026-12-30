/** Where things stand on the glass, in pixels: 5 to a millimetre. Measured on photos of the lit screens, checked with
 * the pictures of AOM volume 2, PDF pages 555 to 611. */
export const LEFT = 32, RIGHT = 698, MIDDLE = 365;
/** The line under the map, the line above the menu, and the two upright lines between them. */
export const LINE = 592, FOOT = 776, WALLS = [160, 562] as const;
/** The arc: the aircraft, the half range ring and the full range at the compass card. */
export const ARC = { x: MIDDLE, y: 428, half: 159, full: 318, open: 60 } as const;
export const PLAN = { x: MIDDLE, y: 322, radius: 170 } as const;
export const ROSE = { x: MIDDLE, y: 318, radius: 218 } as const;
/** The height profile in the lower box: the aircraft, and 20,000 feet up and down. */
export const PROFILE = { x: 206, y: (LINE + FOOT) / 2, reach: 20000 } as const;
