/** Builds the tablet's app. Usage: npm run build, in tablet/
 *
 * It goes to project/PackageSources/Copys/Do328Systems/, which the package builder copies to
 * html_ui/efb_ui/efb_apps/Do328Systems/, where the tablet looks for apps. It is kept in git, so that the aircraft
 * builds without Node. sources.txt says from which sources it was made. */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";
import { APP, HOME, NAME, sources } from "./shared.mjs";

const NOTE = "Written by tablet/tools/build.mjs. Do not edit by hand.";

rmSync(APP, { recursive: true, force: true });
mkdirSync(APP, { recursive: true });
await build({
  entryPoints: [join(HOME, "src/app.ts")], outfile: join(APP, NAME + ".js"), bundle: true, format: "iife",
  target: "es2017", charset: "ascii", legalComments: "none", banner: { js: `// ${NOTE}` },
});
writeFileSync(join(APP, NAME + ".css"),
  `/* ${NOTE} */\n` + readFileSync(join(HOME, "src/style.css"), "utf8").replaceAll("\r\n", "\n"));
copyFileSync(join(HOME, "src/icon.svg"), join(APP, "icon.svg"));
writeFileSync(join(APP, "sources.txt"), sources() + "\n");
