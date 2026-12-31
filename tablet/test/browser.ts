/** The app in a normal browser, with the made-up flights of scenes.json in place of the simulator. The address says
 * what to show and how large: preview.html?<wide>x<high>#<scene>:<what is tapped>:<what is tapped next>... */
import type { Now } from "../src/kit/scheme.ts";
import { Screen } from "../src/screen.ts";
import { desk } from "./answers.ts";
import SCENES from "./scenes.json" with { type: "json" };
import { STANDS } from "./stands.ts";

const [asked, ...taps] = decodeURI(location.hash.slice(1)).split(":");
const scenes: Readonly<Record<string, Readonly<Record<string, number>>>> = { ...SCENES, ...STANDS };
let scene = asked in scenes ? asked : "generators", steps = 1;
const now: Now = name => scene === "none" ? 0 : name === "SYSTEMS_STEPS" ? steps : scenes[scene][name] ?? 0;
const glass = document.getElementById("glass")!, [wide, high] = location.search.slice(1).split("x");
if (high) [glass.style.width, glass.style.height] = [wide + "px", high + "px"];
const screen = new Screen(glass, now, () => undefined, desk);
for (const tap of taps) screen.frame.press(tap, now);

const choice = document.querySelector("select")!;
for (const name of Object.keys(scenes)) choice.add(new Option(name, name, name === scene, name === scene));
choice.onchange = () => { scene = choice.value; };
// a timer, as a headless browser that draws pictures runs no animation frames
const draw = (): void => {
  if (scene !== "still") steps++;
  screen.tick(performance.now());
};
draw();
setInterval(draw, 50);
