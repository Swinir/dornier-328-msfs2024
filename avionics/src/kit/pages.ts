/** The system pages of the multifunction displays: mfd/systems.ts draws them, eicas/calls.ts calls them up. */
export type Page = "FLIGHT CONTROL" | "HYDR" | "ENGINE" | "FUEL" | "ELECTR" | "ECS" | "ICE PROTECT" | "CPCS OXYGEN"
  | "DOORS" | "SYS MAINT" | "SENSOR DATA" | "APU";
/** Their places are numbers for the engine display (eicas/calls.ts): new ones go to the end. */
export const PAGES: readonly Page[] = ["FLIGHT CONTROL", "HYDR", "ENGINE", "FUEL", "ELECTR", "ECS", "ICE PROTECT",
  "CPCS OXYGEN", "DOORS", "SYS MAINT", "SENSOR DATA", "APU"];
