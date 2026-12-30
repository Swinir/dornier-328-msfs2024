/** The app as a page for a normal browser, with made-up flights: tablet/test/browser.ts.
 * Usage: npm run preview     writes tablet/pictures/preview.html, to be opened by hand */
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { HOME } from "./shared.mjs";

/** Writes the page into a folder and gives its address. `bar`: with the choice of the flight above the glass. */
export async function preview(folder, bar) {
  mkdirSync(folder, { recursive: true });
  await build({ entryPoints: [join(HOME, "test/browser.ts")], outfile: join(folder, "preview.js"), bundle: true,
    format: "iife", target: "es2017" });
  copyFileSync(join(HOME, "src/style.css"), join(folder, "preview.css"));
  writeFileSync(join(folder, "preview.html"), `<!DOCTYPE html><meta charset="utf-8"><title>Do 328 systems</title>
<link rel="stylesheet" href="preview.css">
<body style="margin:0;background:#000;font-family:Roboto,'Segoe UI',Arial,sans-serif">
<select style="font-size:20px;${bar ? "" : "display:none"}"></select>
<div id="glass" class="do328-glass" style="top:${bar ? 40 : 0}px"></div><script src="preview.js"></script>`);
  return pathToFileURL(join(folder, "preview.html")).href;
}

if (process.argv[1]?.endsWith("preview.mjs")) console.log(await preview(join(HOME, "pictures"), true));
