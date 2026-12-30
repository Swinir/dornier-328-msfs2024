/** Listens for the simulator's key events, to see whether a page can: issue 16, task 1. Not to be merged. The events go
 * on to the simulator. The calls are those of Microsoft's avionics library (KeyEventManager, @microsoft/msfs-sdk). */
import { KEYS } from "./pages/probe.ts";

declare function RegisterViewListener(name: string, ready: () => void): unknown;
declare const Coherent: { on(name: string, heard: (key: string) => void): unknown;
  call(name: string, ...values: unknown[]): unknown };

/** How often each was heard, as KEY_ and the name; KEY_HEARD is 1 once it listens. */
export const heard: Record<string, number> = {};

export function listen(): void {
  if (typeof RegisterViewListener === "undefined" || typeof Coherent === "undefined") return;
  RegisterViewListener("JS_LISTENER_KEYEVENT", () => {
    Coherent.on("keyIntercepted", key => { heard["KEY_" + key] = (heard["KEY_" + key] ?? 0) + 1; });
    for (const key of KEYS) Coherent.call("INTERCEPT_KEY_EVENT", key, 0);
    heard.KEY_HEARD = 1;
  });
}
