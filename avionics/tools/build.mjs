/** Builds the pages of the screens. Usage: npm run build, in avionics/
 *
 * Each display in screens.json becomes a page and a script in project/PackageSources/Copys/Do328-Instruments/, which
 * the package builder copies to html_ui/Pages/VCockpit/Instruments/Do328/. The pages are kept in git, so that the
 * aircraft builds without Node. sources.txt says from which sources they were made. */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";
import { HOME, PAGES, SCREENS, sources } from "./shared.mjs";

const page = (name, { size: [wide, high], sharp }) => `<!DOCTYPE html>
<script type="text/html" id="DO328_${name.toUpperCase()}">
	<div id="Mainframe">
		<div id="Electricity" state="off">
			<canvas width="${Math.round(wide * sharp)}" height="${Math.round(high * sharp)}"></canvas>
		</div>
	</div>
</script>
<link rel="stylesheet" href="screen.css">
<script type="text/html" import-script="/Pages/VCockpit/Instruments/Do328/${name}.js"></script>
`;
const STYLE = `#Mainframe, #Electricity, canvas {
	position: absolute;
	left: 0;
	top: 0;
	width: 100%;
	height: 100%;
	background: #000;
}
`;

rmSync(PAGES, { recursive: true, force: true });
mkdirSync(PAGES, { recursive: true });
for (const name of new Set(SCREENS.map(one => one.display))) {
  writeFileSync(join(PAGES, name + ".html"), page(name, SCREENS.find(one => one.display === name)));
  await build({
    stdin: { contents: `import { DISPLAYS } from "./src/displays.ts"; import { register } from "./src/kit/sim.ts";
      register("${name}", DISPLAYS["${name}"]);`, resolveDir: HOME, loader: "ts" },
    outfile: join(PAGES, name + ".js"), bundle: true, format: "iife", target: "es2017", charset: "ascii",
    legalComments: "none", banner: { js: "// Written by avionics/tools/build.mjs. Do not edit by hand." },
  });
}
writeFileSync(join(PAGES, "screen.css"), STYLE);
writeFileSync(join(PAGES, "sources.txt"), sources() + "\n");
