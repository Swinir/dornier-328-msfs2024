/** What the build and the picture script share. */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const HOME = join(dirname(fileURLToPath(import.meta.url)), "..");
export const PAGES = join(HOME, "../project/PackageSources/Copys/Do328-Instruments");
export const SCREENS = JSON.parse(readFileSync(join(HOME, "screens.json"), "utf8")).screens;

/** One figure for everything the pages are made from, so that a test without Node sees when they are out of date.
 * tests/avionics_test.py works it out the same way. */
export function sources() {
  const files = readdirSync(join(HOME, "src"), { recursive: true, withFileTypes: true }).filter(one => one.isFile())
    .map(one => relative(HOME, join(one.parentPath, one.name)).replaceAll("\\", "/"));
  const all = createHash("sha256");
  for (const name of [...files, "package.json", "screens.json", "tools/build.mjs", "tools/framework.mjs",
    "tools/framework_licence.txt"].sort()) {
    all.update(name + "\n").update(readFileSync(join(HOME, name), "utf8").replaceAll("\r\n", "\n"));
  }
  return all.digest("hex");
}
