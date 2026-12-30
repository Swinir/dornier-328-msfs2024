/** What the build and the pictures share. */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const HOME = join(dirname(fileURLToPath(import.meta.url)), "..");
/** The app's folder and script must have the name that src/app.ts gives. */
export const NAME = "Do328Systems";
export const APP = join(HOME, "../project/PackageSources/Copys", NAME);

/** One figure for everything the app is made from, so that a test without Node sees when it is out of date.
 * tests/tablet_test.py works it out the same way. */
export function sources() {
  const files = readdirSync(join(HOME, "src"), { recursive: true, withFileTypes: true }).filter(one => one.isFile())
    .map(one => relative(HOME, join(one.parentPath, one.name)).replaceAll("\\", "/"));
  const all = createHash("sha256");
  for (const name of [...files, "package.json", "tools/build.mjs"].sort()) {
    all.update(name + "\n").update(readFileSync(join(HOME, name), "utf8").replaceAll("\r\n", "\n"));
  }
  return all.digest("hex");
}
