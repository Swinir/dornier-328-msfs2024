/** The built app with a made-up tablet: how it signs in, and what it does with the choice between clean and dirty. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const CODE = readFileSync(new URL("../../project/PackageSources/Copys/Do328Systems/Do328Systems.js", import.meta.url),
  "utf8");

/** Runs the script on a tablet that refuses the app `refusals` times, with these stored settings. */
function tablet(stored: Record<string, string>, refusals = 0) {
  const sent: Record<string, number> = {}, styles: string[] = [], later: (() => void)[] = [], apps: any[] = [];
  let tap: (event: object) => void = () => undefined;
  const glass = { clientWidth: 0, clientHeight: 0,
    addEventListener: (_: string, heard: typeof tap) => { tap = heard; } };
  const window = {
    msfssdk: { DisplayComponent: class { onAfterRender() {} destroy() {} },
      Subject: { create: (value: unknown) => value },
      FSComponent: { createRef: () => ({ instance: glass }), buildComponent: (type: any, props: object) =>
        ({ instance: typeof type === "string" ? glass : new type(props) }) } },
    EFB_API: { loadCss: async (address: string) => void styles.push(address),
      use(app: new () => object) {
        if (refusals-- > 0) throw new Error("not yet");
        apps.push(new app());
      } },
  };
  runInNewContext(CODE, { window, console, setTimeout: (run: () => void) => later.push(run),
    SimVar: { GetSimVarValue: (name: string) => name === "A:SIM ON GROUND" ? 1 : 0,
      SetSimVarValue: async (name: string, _: string, value: number) => { sent[name] = value; } },
    GetStoredData: (key: string) => stored[key] ?? null,
      SetStoredData: (key: string, value: string) => { stored[key] = value; } });
  const press = (name: string) => tap({ target: { getAttribute: () => name } });
  return { sent, styles, later, apps, press, stored };
}
const props = { bus: {}, options: {}, unitsSettingManager: {} };

test("it asks again until the tablet takes it, and once only", () => {
  const { apps, later } = tablet({}, 2);
  while (later.length) later.shift()!();
  assert.equal(apps.length, 1);
});

test("it is what the tablet asks of an app, and for the Dornier only", async () => {
  const { apps: [app], styles } = tablet({});
  assert.equal(app.isReady, false);
  await app._install(props);
  assert.deepEqual([app.internalName, app.isReady, [...app.compatibleAircraftModels]], ["Do328Systems", true, ["328"]]);
  assert.deepEqual(styles, ["coui://html_ui/efb_ui/efb_apps/Do328Systems/Do328Systems.css"]);
  for (const name of ["onOpen", "onClose", "onPause", "onResume", "onUpdate", "render", "destroy"]) {
    assert.equal(typeof app.render().instance[name], "function", name);
  }
});

test("the choice of the last flight is set before anybody opens the app, and clean without one", async () => {
  for (const [stored, dirt] of [[{ "do328.dirt": "1" }, 1], [{}, 0]] as const) {
    const { apps: [app], sent } = tablet({ ...stored });
    await app._install(props);
    assert.equal(sent["L:DO328_DIRT"], dirt);
  }
});

test("a tap on the other choice sets the variable and is stored", async () => {
  const { apps: [app], sent, press, stored } = tablet({});
  await app._install(props);
  app.render().instance.onAfterRender({});
  press("dirt1");
  assert.deepEqual([sent["L:DO328_DIRT"], stored["do328.dirt"]], [1, "1"]);
});

test("a tap on the page for the ground gives the simulator the order", async () => {
  const { apps: [app], sent, press, stored } = tablet({});
  await app._install(props);
  app.render().instance.onAfterRender({});
  ["page-ground", "do-door0", "do-power"].forEach(press);
  assert.deepEqual([sent["A:INTERACTIVE POINT GOAL:0"], sent["K:REQUEST_POWER_SUPPLY"], stored], [100, 1, {}]);
});

test("the rate of the failures by chance is kept too, a single failure is not", async () => {
  const { apps: [app], sent, press, stored } = tablet({ "do328.failures": "1" });
  await app._install(props);
  assert.equal(sent["L:DO328_FAIL_RATE"], 1);
  app.render().instance.onAfterRender({});
  ["page-failures", "fail-rate-3", "fail-part-TRU"].forEach(press);
  assert.deepEqual([sent["L:DO328_FAIL_RATE"], sent["L:DO328_FAIL_TRU"], stored], [5, 2, { "do328.failures": "5" }]);
});
