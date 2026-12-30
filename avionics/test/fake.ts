/** A canvas that only writes down what is asked of it, so that drawing can be tested with Node alone. */
import { Pen, type Canvas } from "../src/kit/pen.ts";
import type { Display } from "../src/kit/display.ts";

export function fake() {
  const calls: { name: string; args: unknown[] }[] = [];
  const canvas = new Proxy({} as Record<string, unknown>, {
    get: (own, name: string) => name in own ? own[name] : (...args: unknown[]) => { calls.push({ name, args }); },
    set: (own, name: string, value) => { own[name] = value; return true; },
  }) as unknown as Canvas;
  const words: { text: string; x: number; y: number }[] = [];
  const pen = new Pen(canvas), write = pen.text.bind(pen);
  pen.text = (text, x, y, how) => { words.push({ text: String(text), x, y }); write(text, x, y, how); };
  return { pen, calls, words };
}

/** The words that a display shows for a sample, some of its values changed, after `seconds`. */
export function shows(shown: Display<any, any, any>, sample: string, changed: object = {}, seconds = 4): string[] {
  const { pen, words } = fake(), memory = shown.start();
  let picture: unknown;
  for (let gone = 0; gone < seconds; gone += 0.1) {
    picture = shown.step({ ...shown.samples[sample], ...changed }, memory, 0.1);
  }
  shown.draw(pen, picture);
  return words.map(one => one.text);
}
