/** Every variable that a page can ask for. What it asks depends on what it hears, so it is told several values,
 * each with all circuit breakers in and pulled. */
import { type Now, type Scheme, subjects } from "../src/kit/scheme.ts";

export function asked(scheme: Scheme): string[] {
  const names = new Set<string>();
  for (const value of [0, 1, 2, 3, 100]) for (const pulled of [0, 1]) {
    const now: Now = name => (names.add(name), name.startsWith("BREAKER_") ? pulled : value);
    for (const part of scheme.parts) part.read(now), part.pulled?.(now);
    for (const { contact } of scheme.wires) contact?.passes(now), contact?.fault?.(now);
    for (const subject of subjects(scheme)) subject.rows.forEach(([, read]) => read(now));
  }
  return [...names].sort();
}
