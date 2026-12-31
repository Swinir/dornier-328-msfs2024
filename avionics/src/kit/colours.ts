/** The colours of the tubes, by eye from photos of the lit cockpit: estimates, bright as on a tube. */
export const COLOURS = {
  black: "#000000", white: "#f2f2f2", grey: "#9a9a9a", dark: "#3a3a3e", tape: "#4a4658", green: "#22e03a",
  cyan: "#25d9f0", magenta: "#f03cf0", amber: "#ffb000", red: "#ff2a1e", yellow: "#fff04a", blue: "#2a6be0", orange: "#ff8a1f",
  /** The radio units' tubes are not black: photos of two aircraft show them green by day and turquoise by night. */
  tube: "#26452f", sky: "#1f66cf", ground: "#7a4a1c",
} as const;
export type Colour = keyof typeof COLOURS;
