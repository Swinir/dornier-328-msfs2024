/** Takes out of Microsoft's avionics framework what a page needs. The package is one file of 4.4 MB, and its classes
 * get their fixed values in statements of their own, which no bundler dares to leave out: 2.5 MB would stay. This cuts
 * the file into its statements and keeps those that the wanted names lead to.
 *
 * It relies on how the package is written: each statement of the top level starts at the left edge and belongs to one
 * name. A version that is written otherwise makes it stop, not guess. */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

export const PACKAGE = "@microsoft/msfs-sdk";
const NAME = "[A-Za-z_$][\\w$]*";
/** What a statement of the top level may look like, with the name that it belongs to. */
const FORMS = [`(?:async )?(?:class|function\\*?|const|let|var) (${NAME})`, `\\(function \\((${NAME})\\) \\{`,
  `(${NAME})\\.[\\w$.]+ = `].map(form => new RegExp("^" + form));
const bare = code => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** The statements by the name that they belong to, in their order. */
export function statements(text) {
  const parts = [];
  for (const line of bare(text.replaceAll("\r\n", "\n")).split("\n")) {
    if (/^[^\s})\]`]/.test(line) || !parts.length) parts.push(line);
    else parts[parts.length - 1] += "\n" + line;
  }
  return parts.filter(part => part.trim() && !part.startsWith("export {")).map(part => {
    const name = FORMS.map(form => form.exec(part)?.[1]).find(Boolean);
    if (!name) throw new Error(`${PACKAGE}: a statement of an unknown form: ${part.slice(0, 100)}`);
    return { name, part };
  });
}

/** What a statement declares; one that only sets something belongs to a name that another one declares. */
const DECLARES = new RegExp(FORMS[0].source);

/** A module with the wanted names and all that they lead to. A word that only looks like a name keeps too much, never
 * too little. Statements that change an object of the simulator are left out: the framework puts functions of its own
 * into SimVar, and this page is to read as the other screens do. */
export function pick(text, wanted) {
  const found = statements(text), own = new Set(found.filter(one => DECLARES.test(one.part)).map(one => one.name));
  const all = found.filter(one => own.has(one.name)), names = new Set(all.map(one => one.name)), kept = new Set(),
    open = [...wanted];
  const uses = new Map();
  for (const { name, part } of all) {
    const words = [...part.matchAll(new RegExp(`(?<![\\w$]|[^.]\\.)${NAME}`, "g"))].map(one => one[0]);
    uses.set(name, [...uses.get(name) ?? [], ...words.filter(word => names.has(word))]);
  }
  while (open.length) {
    const name = open.pop();
    if (!names.has(name)) throw new Error(`${PACKAGE} has no ${name}`);
    if (kept.has(name)) continue;
    kept.add(name);
    open.push(...uses.get(name));
  }
  return [...all.filter(one => kept.has(one.name)).map(one => one.part), `export { ${[...wanted].join(", ")} };`, ""]
    .join("\n");
}

/** For esbuild: every import of the framework gets the module that holds just what `source` asks for. */
export const framework = source => ({
  name: "framework",
  setup(build) {
    const found = createRequire(import.meta.url).resolve(PACKAGE);
    const names = new RegExp(`import \\{([^}]*)\\} from "${PACKAGE}"`).exec(readFileSync(source, "utf8"));
    if (!names) throw new Error(`${source} does not import from ${PACKAGE}`);
    const wanted = names[1].split(",").map(one => one.trim()).filter(one => one && !one.startsWith("type "));
    build.onResolve({ filter: new RegExp(`^${PACKAGE}$`) }, () => ({ path: found, namespace: "framework" }));
    build.onLoad({ filter: /.*/, namespace: "framework" }, () =>
      ({ contents: pick(readFileSync(found, "utf8"), wanted), loader: "js" }));
  },
});
