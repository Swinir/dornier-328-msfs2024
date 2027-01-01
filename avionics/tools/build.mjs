/** Builds the pages of the screens. Usage: npm run build, in avionics/
 *
 * Each display in screens.json becomes a page and a script in project/PackageSources/Copys/Do328-Instruments/, which
 * the package builder copies to html_ui/Pages/VCockpit/Instruments/Do328/. The pages are kept in git, so that the
 * aircraft builds without Node. sources.txt says from which sources they were made. */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";
import { framework } from "./framework.mjs";
import { HOME, PAGES, SCREENS, sources } from "./shared.mjs";

/** The notice that the framework's licence wants beside every copy of it; the package itself has none, so it is from
 * the source: https://github.com/microsoft/msfs-avionics-mirror. */
const NOTICE = `// Written by avionics/tools/build.mjs. Do not edit by hand.
//
// This file holds parts of the Microsoft Flight Simulator Avionics Framework (npm: @microsoft/msfs-sdk).
${readFileSync(join(HOME, "tools/framework_licence.txt"), "utf8").replaceAll("\r\n", "\n").trimEnd().split("\n")
    .map(line => `// ${line}`.trimEnd()).join("\n")}`;
/** The page of the flight management unit alone stands on the framework. It shows no other screen, so it takes no other
 * one with it. */
const PAGE = { fms: `import { fms } from "./src/small/fms.ts"; import { simBrain } from "./src/small/fms_msfs.ts";
  import { register, ROUTES } from "./src/kit/sim.ts";
  register("fms", { fms: side => fms(side, () => simBrain(ROUTES)) });` };

/** Pages that keep something between flights: the simulator's own script has the calls. */
const KEEPS = ["fms", "rmu", "volts"];
const page = (name, { size: [wide, high], sharp }) => `<!DOCTYPE html>
<script type="text/html" id="DO328_${name.toUpperCase()}">
	<div id="Mainframe">
		<div id="Electricity" state="off">
			<canvas width="${Math.round(wide * sharp)}" height="${Math.round(high * sharp)}"></canvas>
		</div>
	</div>
</script>
<link rel="stylesheet" href="screen.css">
${KEEPS.includes(name) ? '<script type="text/html" import-script="/JS/dataStorage.js"></script>\n' : ""}<script type="text/html" import-script="/Pages/VCockpit/Instruments/Do328/${name}.js"></script>
`;
const STYLE = `#Mainframe, #Electricity, canvas {
	position: absolute;
	left: 0;
	top: 0;
	width: 100%;
	height: 100%;
	background: #000;
}
/* the radar's picture lies under it: src/kit/weather.ts */
canvas {
	background: none;
}
`;

rmSync(PAGES, { recursive: true, force: true });
mkdirSync(PAGES, { recursive: true });
for (const name of new Set(SCREENS.map(one => one.display))) {
  writeFileSync(join(PAGES, name + ".html"), page(name, SCREENS.find(one => one.display === name)));
  await build({
    stdin: { contents: PAGE[name] ?? `import { TOGETHER } from "./src/displays.ts";
      import { register } from "./src/kit/sim.ts"; register("${name}", TOGETHER);`, resolveDir: HOME, loader: "ts" },
    outfile: join(PAGES, name + ".js"), bundle: true, format: "iife", target: "es2017", charset: "ascii",
    legalComments: "none", banner: { js: PAGE[name] ? NOTICE : NOTICE.split("\n")[0] },
    // the framework is large, so its page is written close; a line stays short enough to be looked at
    ...(PAGE[name] && { minifyWhitespace: true, minifySyntax: true, lineLimit: 160 }),
    plugins: PAGE[name] ? [framework(join(HOME, "src/small/fms_msfs.ts"))] : [],
  });
}
writeFileSync(join(PAGES, "screen.css"), STYLE);
writeFileSync(join(PAGES, "sources.txt"), sources() + "\n");
