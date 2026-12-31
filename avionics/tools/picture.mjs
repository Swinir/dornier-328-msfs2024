/** Draws displays with their made-up values in a headless browser, to look at them without the simulator.
 * Usage: npm run picture -- <folder> [display[:side[:sample[:page]]] ...]     all of them by default
 * The page of the flight management unit is the keys to press before, as in "fms:1:empty:LSZB LINE_L1".
 * BROWSER names the program; Edge, Chrome and Chromium are looked for in their usual places. */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { DISPLAYS } from "../src/displays.ts";
import { HOME, SCREENS } from "./shared.mjs";

const browser = [process.env.BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(one => one && existsSync(one));
if (!browser) throw new Error("no browser found: name one in BROWSER");
const [folder = "pictures", ...asked] = process.argv.slice(2), out = resolve(folder);
const work = mkdtempSync(join(tmpdir(), "do328-"));
mkdirSync(out, { recursive: true });
await build({
  stdin: { contents: `import { DISPLAYS } from "./src/displays.ts"; import { paint } from "./src/kit/sim.ts";
    const [name, side, sample, page] = decodeURI(location.hash.slice(1)).split(":");
    const shown = DISPLAYS[name](Number(side), page || undefined);
    const canvas = document.querySelector("canvas"), memory = shown.start();
    canvas.width = shown.width; canvas.height = shown.height;
    (async () => {
      let picture;
      for (let i = 0; i < 40 + (page ? page.length * 4 : 0); i++) {
        picture = shown.step(shown.samples[sample], memory, 0.1);
        await null;                                         // what was asked for in this step comes
      }
      paint(canvas, shown, picture);
    })();`, resolveDir: HOME, loader: "ts" },
  outfile: join(work, "page.js"), bundle: true, format: "iife", target: "es2017",
});
writeFileSync(join(work, "page.html"),
  "<!DOCTYPE html><body style='margin:0;background:#000'><canvas style='display:block'></canvas>"
  + "<script src='page.js'></script>");
const wanted = asked.length ? asked.map(one => one.split(":")) : SCREENS.map(one => [one.display, String(one.side)]);
for (const [name, side = "1", only, page = ""] of wanted) {
  const shown = DISPLAYS[name](Number(side));
  for (const sample of only ? [only] : Object.keys(shown.samples)) {
    const file = join(out, `${name}${side}_${sample}${page && "_" + page.replace(/\W/g, "_").slice(-50)}.png`);
    execFileSync(browser, ["--headless=new", "--disable-gpu", "--hide-scrollbars",
      "--user-data-dir=" + join(work, "user"), `--window-size=${shown.width},${shown.height}`,
      "--force-device-scale-factor=1", "--screenshot=" + file,
      pathToFileURL(join(work, "page.html")).href + encodeURI(`#${name}:${side}:${sample}:${page}`)],
      { stdio: "ignore", timeout: 60000 });
    console.log(file);
  }
}
rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
