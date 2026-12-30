/** Every variable that a page can ask for. What it asks depends on what it hears, so it is told several values. */
import { type Now, type Scheme, subjects } from "../src/kit/scheme.ts";

export function asked(scheme: Scheme): string[] {
  const names = new Set<string>();
  for (const value of [0, 1, 2, 3]) {
    const now: Now = name => (names.add(name), value);
    for (const part of scheme.parts) part.read(now), part.pulled?.(now);
    for (const { contact } of scheme.wires) contact?.closed(now);
    for (const subject of subjects(scheme)) subject.rows.forEach(([, read]) => read(now));
  }
  return [...names].sort();
}
