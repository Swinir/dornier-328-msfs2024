/** Indicated, true and Mach speeds in one another, by the formulas of the standard atmosphere up to 36,000 ft. */
const SOUND = 661.479;                                      // knots at sea level

const cold = (feet: number): number => 1 - 6.87559e-6 * feet;
const thin = (feet: number): number => cold(feet) ** 5.25588;

export const machOf = (cas: number, feet: number): number =>
  Math.sqrt(5 * ((((1 + 0.2 * (cas / SOUND) ** 2) ** 3.5 - 1) / thin(feet) + 1) ** (2 / 7) - 1));
export const casOf = (mach: number, feet: number): number =>
  SOUND * Math.sqrt(5 * ((((1 + 0.2 * mach ** 2) ** 3.5 - 1) * thin(feet) + 1) ** (2 / 7) - 1));
/** `warmer`: degrees over the standard temperature. */
export const trueOf = (mach: number, feet: number, warmer = 0): number =>
  mach * SOUND * Math.sqrt(Math.max(0.5, cold(feet) + warmer / 288.15));
