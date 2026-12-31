/** Draws the app with its made-up flights in a headless browser, to look at it without the simulator.
 * Usage: npm run picture -- <folder> [<name>=<scene>[:<tap>...][@<wide>x<high>] ...]     a set of its own by default
 * BROWSER names the program; Edge, Chrome and Chromium are looked for in their usual places. */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { preview } from "./preview.mjs";

const SET = ["electrics_cold=cold", "electrics_batteries=batteries", "electrics_generators=generators",
  "electrics_trouble=trouble", "electrics_ground=ground", "electrics_apu=apu", "air_apu=apu:page-air",
  "electrics_details=trouble:bus1", "electrics_not_running=none", "electrics_standing=generators@900x1400",
  "details_standing=trouble:bat1@900x1400",
  "aircraft=generators:page-aircraft:dirt1", "ground=shut:page-ground:do-fuel", "ground_served=served:page-ground",
  "failures=broken:page-failures", "failures_hydraulics=broken:page-failures:fail-group-hydraulics",
  "failures_standing=broken:page-failures@900x1400", "load=loaded:page-load", "load_wrong=overloaded:page-load",
  "load_standing=loaded:page-load@900x1400",
  "runway=loaded:page-runway", "runway_landing=loaded:page-runway:run-landing:run-wet:run-trouble+",
  "runway_standing=loaded:page-runway@900x1400",
  "simbrief_number=loaded:page-load:brief-open:brief-1:brief-2",
  "simbrief=loaded:page-load:brief-open:" + [..."123456"].map(key => "brief-" + key).join(":") + ":brief-get",
  "ground_taxi=taxi:page-ground", "ground_standing=served:page-ground@900x1400", ...["fuel", "hydraulics", "air", "engines"].flatMap(page =>
    [`${page}_cold=cold:page-${page}`, `${page}_cruise=cruise:page-${page}`, `${page}_trouble=${page}:page-${page}`,
      `${page}_standing=${page}:page-${page}@900x1400`]), "engines_start=start:page-engines"];
const browser = [process.env.BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(one => one && existsSync(one));
if (!browser) throw new Error("no browser found: name one in BROWSER");
const [folder = "pictures", ...asked] = process.argv.slice(2), out = resolve(folder);
const work = mkdtempSync(join(tmpdir(), "do328-"));
mkdirSync(out, { recursive: true });
const address = await preview(work, false);
for (const one of asked.length ? asked : SET) {
  const [, name, scene, size = "1400x900"] = /^(\w+)=([^@]+)(?:@(\d+x\d+))?$/.exec(one);
  const file = join(out, name + ".png");
  execFileSync(browser, ["--headless=new", "--disable-gpu", "--hide-scrollbars",
    "--user-data-dir=" + join(work, "user"), `--window-size=${size.replace("x", ",")}`, "--force-device-scale-factor=1",
    "--virtual-time-budget=1500", "--screenshot=" + file, address + encodeURI(`?${size}#${scene}`)],
    { stdio: "ignore", timeout: 60000 });
  console.log(file);
}
rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
