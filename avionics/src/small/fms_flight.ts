/** The log of a flight, for the flight summary page: it starts at take-off and ends at landing. */
import type { Now } from "./fms_sources.ts";

export class Flight {
  off: number | undefined;
  on: number | undefined;
  /** Seconds in the air, kilograms burnt, nautical miles through the air and over the ground. */
  gone = 0;
  burnt = 0;
  air = 0;
  ground = 0;
  private flying: boolean | undefined;

  follow(now: Now, seconds: number): void {
    const flying = !(now.ground > 0.5);
    if (this.flying === false && flying && now.cas > 50) {  // a bounce goes on with the same flight
      if (this.on === undefined || now.time - this.on > 60 || now.time < this.on) {
        this.off = now.time;
        this.gone = this.burnt = this.air = this.ground = 0;
      }
      this.on = undefined;
    }
    if (this.flying && !flying && this.off !== undefined) this.on = now.time;
    if (this.flying === undefined || flying === false || now.cas > 50) this.flying = flying;
    if (this.off === undefined || this.on !== undefined) return;
    const hours = seconds / 3600;
    this.gone += seconds;
    this.burnt += Math.max(0, now.flow1 + now.flow2) * hours;
    this.air += Math.max(0, now.tas) * hours;
    this.ground += Math.max(0, now.speed) * hours;
  }
}
