/** The app as the simulator's tablet (EFB) takes it. The tablet has two globals: EFB_API, where apps sign in, and
 * msfssdk, Microsoft's library. The library of the tablet's own app classes comes only with the simulator's samples, so
 * this keeps to what it asks of an app, and brings nothing with it. The contract:
 * https://docs.flightsimulator.com/msfs2024/retail/programming-apis/efb/efb-api/classes/class-app/ */
import { listen } from "./keys.ts";
import { Screen } from "./screen.ts";
import { give, now, setDirt, storedDirt } from "./sim.ts";

/** The folder, the script and the app must have the same name, or the tablet leaves the app out. */
const NAME = "Do328Systems";
const HOME = `coui://html_ui/efb_ui/efb_apps/${NAME}/`;
/** Our aircraft's atc_model (tools/package/common/config/aircraft.cfg): the app is for no other. */
const MODELS = ["328"];
/** Milliseconds between two tries to sign in, and how many: the tablet may start after its apps' scripts. */
const PAUSE = 100, TRIES = 300;

interface Tablet { use(app: new () => object): unknown; loadCss(address: string): Promise<unknown> }
interface Vnode { readonly instance: unknown }
interface Library {
  DisplayComponent: new (props: object) => { onAfterRender(node: Vnode): void; destroy(): void };
  FSComponent: { buildComponent(type: unknown, props: object | null, ...children: unknown[]): Vnode;
    createRef(): { instance: HTMLElement } };
  Subject: { create<T>(value: T): unknown };
}
declare const window: Window & { EFB_API?: Tablet; msfssdk?: Library };

function make({ DisplayComponent, FSComponent, Subject }: Library): new () => object {
  class View extends DisplayComponent {
    readonly pageKeyActions = new Map<string, unknown>();
    private readonly glass = FSComponent.createRef();
    private screen?: Screen;

    render(): Vnode {
      return FSComponent.buildComponent("div", { ref: this.glass, class: "do328-glass" });
    }
    onAfterRender(node: Vnode): void {
      super.onAfterRender(node);
      this.screen = new Screen(this.glass.instance, now, give);
      this.onResume();
    }
    onOpen(): void {
      this.onResume();
    }
    onResume(): void {
      if (this.screen) setDirt(this.screen.frame.dirt = storedDirt());
    }
    onUpdate(time: number): void {
      this.screen?.tick(time);
    }
    onClose(): void {}
    onPause(): void {}
    handlePageKeyAction(): boolean {
      return false;
    }
    routeGamepadInteractionEvent(): void {}
  }

  return class App {
    readonly BootMode = 0;                              // cold: the page is made when somebody opens it
    readonly SuspendMode = 0;                           // sleep: it is kept when somebody leaves it
    readonly available = Subject.create(true);
    readonly name = "Do 328 systems";
    readonly internalName = NAME;
    readonly icon = HOME + "icon.svg";
    readonly compatibleAircraftModels = MODELS;
    favoriteIndex = -1;
    isReady = false;
    bus: unknown;
    options: unknown;
    private units: unknown;

    async _install(props: { bus: unknown; options: unknown; unitsSettingManager: unknown; favoriteIndex?: number }) {
      [this.bus, this.options, this.units] = [props.bus, props.options, props.unitsSettingManager];
      this.favoriteIndex = props.favoriteIndex ?? -1;
      await this.install();
      this.isReady = true;
    }
    /** The choice of the last flight counts even when nobody opens the app. */
    async install(): Promise<void> {
      setDirt(storedDirt());
      await window.EFB_API!.loadCss(HOME + NAME + ".css");
    }
    get unitsSettingsManager(): unknown {
      return this.units;
    }
    render(): Vnode {
      return FSComponent.buildComponent(View, { bus: this.bus });
    }
  };
}

/** Signs in. The tablet refuses it with an error until it has started itself. */
function signIn(tries: number): void {
  try {
    window.EFB_API!.use(make(window.msfssdk!));
  } catch (error) {
    if (tries > 0) setTimeout(() => signIn(tries - 1), PAUSE);
    else console.error("Do 328: the tablet did not take the app", error);
  }
}
signIn(TRIES);
listen();
