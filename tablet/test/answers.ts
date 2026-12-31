/** Answers in the form of SimBrief's, with made-up flights and nobody's data. */
import type { Desk } from "../src/pages/brief.ts";

export const ANSWER = {
  fetch: { userid: "123456", static_id: [], status: "Success", time: "0.01" },
  params: { time_generated: "1798718400", units: "kgs" },
  general: { icao_airline: "DOR", flight_number: "328" },
  origin: { icao_code: "EDMO" }, destination: { icao_code: "EDNY" }, aircraft: { icaocode: "D328" },
  weights: { oew: "9090", pax_count: "24", pax_count_actual: "24", bag_count_actual: "24", pax_weight: "85.7",
    bag_weight: "15", freight_added: "40", cargo: "400", payload: "2457", est_zfw: "11547" },
  fuel: { plan_ramp: "1500", plan_takeoff: "1450" },
};
export const UNKNOWN = { fetch: { userid: "", static_id: "", status: "Error: Unknown UserID", time: "0" } };

/** A desk that knows one pilot. */
export const desk: Desk = { pilot: () => "", keep: () => undefined,
  ask: pilot => Promise.resolve(pilot === "123456" ? ANSWER : UNKNOWN) };
