// Written by avionics/tools/build.mjs. Do not edit by hand.
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value3) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value: value3 }) : obj[key] = value3;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));

  // src/kit/display.ts
  function display(made2) {
    return made2;
  }
  var Press = class {
    constructor() {
      this.down = false;
    }
    pressed(value3) {
      const now = value3 > 0.5, fresh = now && !this.down;
      this.down = now;
      return fresh;
    }
  };
  var Turn = class {
    constructor(click = 1) {
      this.click = click;
    }
    clicks(value3) {
      if (this.last === void 0) this.last = value3;
      let way2 = value3 - this.last;
      if (way2 > 50) way2 -= 100;
      if (way2 < -50) way2 += 100;
      const clicks = Math.round(way2 / this.click);
      if (clicks !== 0) this.last = value3;
      return clicks;
    }
  };

  // src/kit/cross.ts
  function crossed(pen, x, y, wide, high2, colour2 = "red") {
    pen.line([[x, y], [x + wide, y + high2]], { colour: colour2, width: 4 });
    pen.line([[x + wide, y], [x, y + high2]], { colour: colour2, width: 4 });
  }

  // src/kit/limiter.ts
  var failed = (value3) => value3 > 0.5 && value3 < 2.5;
  var BOLT = { out: 155, in: 160 };
  var own = (name) => [`L:DO328_${name}`, "number"];
  var LIMITER = {
    rudderFree: own("RUDDER_LIMIT"),
    // the button RUD LIMIT: 1 is UN, pressed out
    rudderFed: ["ESS:B12 BUS_1:B05", "supply"],
    // breakers RUDDER LIMIT and STBY RUD LIMIT
    rudderTest: own("TEST_TAB_LOCK_ACTR"),
    // the button TEST TAB LOCK has the bolt in
    // failures: the bolt stays where it is, or it stops halfway
    rudderStuck: own("FAIL_RUDDER_LIMIT_STUCK"),
    rudderBroken: own("FAIL_RUDDER_LIMIT")
  };
  var LIMITING = { rudderFree: 0, rudderFed: 1, rudderTest: 0, rudderStuck: 0, rudderBroken: 0 };
  var Limiter = class {
    constructor() {
      /** The page's line as the last step found it. */
      this.told = { text: "RUDDER NOT LIMITED", colour: "cyan" };
    }
    /** Its line on the FLIGHT CONTROL page, `ias` in knots. The manual shows one line only; that the button's word goes
     * before the others, and that the button pulls a stuck bolt too, are estimates. */
    step(now, airspeed) {
      var _a, _b;
      const { rudderFree, rudderFed, rudderStuck, rudderBroken } = now;
      const ias = now.rudderTest > 0.5 ? BOLT.in + 1 : airspeed;
      const fast = ias > BOLT.in, slow = ias < BOLT.out;
      const moves = rudderFed > 0.5 && !failed(rudderStuck) && !failed(rudderBroken);
      if (rudderFree > 0.5) this.bolted = false;
      else if (moves) this.bolted = fast || !slow && ((_a = this.bolted) != null ? _a : ias > (BOLT.in + BOLT.out) / 2);
      else (_b = this.bolted) != null ? _b : this.bolted = fast;
      if (rudderFree > 0.5) this.told = { text: "RUDDER MAN UNLIMIT", colour: "cyan" };
      else if (failed(rudderBroken)) this.told = { text: "RUDDER LIMIT FAIL", colour: "amber" };
      else {
        const wrong2 = this.bolted ? slow : fast, text2 = this.bolted ? "RUDDER LIMITED" : "RUDDER NOT LIMITED";
        const stays = !slow && !fast && this.told.text === text2 && this.told.colour === "amber";
        this.told = { text: text2, colour: wrong2 || stays ? "amber" : "cyan" };
      }
      return this.told;
    }
  };

  // src/kit/health.ts
  var FEEDS = {
    /** Air data computers. */
    adc: ["ESS:A15", "BUS_2:B28"],
    /** Attitude and heading units: each has two supplies and lives on either. */
    ahrsMain: ["NON_ESS_1:WALL_L_F1", "BUS_2:C28"],
    ahrsAux: ["ESS:A25", "NON_ESS_1:WALL_L_F2"],
    /** The avionics computers: each has a symbol generator, a fault warning computer and a bus controller. */
    iac: ["ESS:A14", "BUS_2:B27"],
    /** The channels A and B of the data acquisition units. */
    dauA: ["ESS:A09", "ESS:A10"],
    dauB: ["BUS_1:A08", "BUS_2:C27"],
    /** The display controllers: the guidance and display panel's half of each pilot. */
    control: ["ESS:A16", "NON_ESS_2:WALL_R_N3"],
    /** The first radio altimeter has two breakers. */
    radar: ["ESS:B18 NON_ESS_1:WALL_L_G9", "NON_ESS_2:WALL_R_P5"],
    nav: ["ESS:B20", "NON_ESS_2:WALL_R_P1"],
    dme: ["ESS:B21", "NON_ESS_2:WALL_R_P2"],
    adf: ["BUS_1:B02", "NON_ESS_2:WALL_R_P3"],
    atc: ["ESS:B22", "NON_ESS_2:WALL_R_O2"],
    /** COM 1 also by the button COM 1 HOT: PDF page 188. */
    com: ["ESS:B23 COM1_HOT", "BUS_1:B01"],
    tone: ["ESS:A17", "NON_ESS_2:WALL_R_N2"],
    rmu: ["BUS_1:A07 ESS:A23", "BUS_2:REAR_U1 ESS:A24"],
    vane: ["ESS:A19", "NON_ESS_2:WALL_R_N5"]
  };
  var FAULTS = {
    adc: ["ADC_1", "ADC_2"],
    ahrs: ["AHRS_1", "AHRS_2"],
    iac: ["IAC_1", "IAC_2"],
    sg: ["SG_1", "SG_2"],
    fwc: ["FWC_1", "FWC_2"],
    dauA: ["DAU_1A", "DAU_2A"],
    dauB: ["DAU_1B", "DAU_2B"],
    control: ["DISP_CTRL_1", "DISP_CTRL_2"],
    radar: ["RAD_ALT_1", "RAD_ALT_2"],
    /** The vanes for the angle of attack, and the stick shakers. */
    vane: ["AOA_LH", "AOA_RH"],
    shaker: ["SHAKER_LH", "SHAKER_RH"],
    com: ["COM_1", "COM_2"],
    nav: ["NAV_1", "NAV_2"],
    dme: ["DME_1", "DME_2"],
    adf: ["ADF_1", "ADF_2"],
    atc: ["ATC_1", "ATC_2"],
    rmu: ["RMU_1", "RMU_2"],
    /** These still answer, but wrongly. */
    adcWrong: ["ADC_WRONG_1", "ADC_WRONG_2"],
    ahrsWrong: ["AHRS_WRONG_1", "AHRS_WRONG_2"],
    radarWrong: ["RAD_ALT_WRONG_1", "RAD_ALT_WRONG_2"],
    navWrong: ["NAV_WRONG_1", "NAV_WRONG_2"],
    /** The two sensors of the air temperature probe, one for each air data computer. */
    probe: ["TAT_PROBE_1", "TAT_PROBE_2"],
    /** The channels of a data acquisition unit disagree: on an engine, on its fuel. */
    engineApart: ["DAU_DIFF_ENG_LH", "DAU_DIFF_ENG_RH"],
    fuelApart: ["DAU_DIFF_FUEL_LH", "DAU_DIFF_FUEL_RH"]
  };
  function units(...names2) {
    const found2 = {};
    for (const name of names2) {
      for (const i of [0, 1]) {
        if (name in FEEDS) found2[`${name}Fed${i + 1}`] = [FEEDS[name][i], "supply"];
        if (name in FAULTS) found2[`${name}Fail${i + 1}`] = [`L:DO328_FAIL_${FAULTS[name][i]}`, "number"];
      }
    }
    return found2;
  }
  function working(...names2) {
    const found2 = {};
    for (const key of Object.keys(units(...names2))) found2[key] = key.includes("Fed") ? 1 : 0;
    return found2;
  }
  var REVERSION = {
    sourceAtt: ["L:DO328_SOURCE_ATT_HDG", "number"],
    sourceAdc: ["L:DO328_SOURCE_ADC", "number"],
    sourceSg: ["L:DO328_SOURCE_SG", "number"],
    sourceDau: ["L:DO328_SOURCE_DAU", "number"],
    reversionFail: ["L:DO328_FAIL_REV_CTRL", "number"]
  };
  var NORMAL = { sourceAtt: 1, sourceAdc: 1, sourceSg: 1, sourceDau: 1, reversionFail: 0 };
  var value = (now, key) => {
    var _a;
    return Number((_a = now[key]) != null ? _a : NaN);
  };
  var works = (now, unit2, n) => !(value(now, `${unit2}Fed${n}`) < 0.5) && !failed(value(now, `${unit2}Fail${n}`));
  var attitude = (now, n) => (works(now, "ahrsMain", n) || works(now, "ahrsAux", n)) && works(now, "ahrs", n);
  var generator = (now, n) => works(now, "iac", n) && works(now, "sg", n);
  var warner = (now, n) => works(now, "iac", n) && works(now, "fwc", n);
  var tempered = (now) => works(now, "probe", 1) || works(now, "probe", 2);
  var turned = (now, knob) => {
    const at = value(now, knob);
    return failed(value(now, "reversionFail")) ? 1 : at < 0.5 ? 0 : at > 1.5 ? 2 : 1;
  };
  var unit = (knob, side2) => knob < 0.5 ? 1 : knob > 1.5 ? 2 : side2 === 2 ? 2 : 1;
  var channel = (now, n) => turned(now, "sourceDau") === (n === 1 ? 0 : 2) ? "dauB" : "dauA";
  var acquired = (now, n) => works(now, channel(now, n), n);

  // src/kit/numbers.ts
  var clamp = (value3, low, high2) => Math.min(high2, Math.max(low, value3));
  var circle = (angle2) => (angle2 % 360 + 360) % 360;
  var between = (from, to) => circle(to - from + 180) - 180;
  var heading = (angle2) => String(circle(Math.round(angle2)) || 360).padStart(3, "0");
  var digits = (value3, wide, places = 0) => value3.toFixed(places).padStart(wide, "0");
  var nearest = (value3, step) => Math.round(value3 / step) * step;
  function marks(low, high2, step) {
    const found2 = [];
    for (let n = Math.ceil(low / step); n * step <= high2; n++) found2.push(n * step);
    return found2;
  }
  var follow = (now, wanted, seconds, lag) => wanted + (now - wanted) * Math.exp(-Math.max(0, seconds) / lag);
  var blink = (clock2) => clock2 % 1 < 0.5;

  // src/eicas/message.ts
  var on = (value3) => value3 > 0.5;

  // src/eicas/messages_controls.ts
  var own2 = (name) => [`L:DO328_${name}`, "number"];
  var CONTROLS = __spreadValues({
    aileronsParted: own2("AIL_DISCONNECT"),
    elevatorsParted: own2("ELEV_DISCONNECT"),
    tab1: own2("TRIM_TAB_LH"),
    tab2: own2("TRIM_TAB_RH"),
    // degrees, plus is nose up
    tabsApart: own2("TRIM_ASYM"),
    trimFast: own2("TRIM_FAST"),
    trimSlow: own2("TRIM_SLOW"),
    pusherOff: own2("STICK_PUSHER"),
    pusherDisarmed: own2("PUSHER_DISARMED"),
    pusherFail: own2("FAIL_PUSHER"),
    resetFail: own2("PUSH_RESET_FAIL"),
    pusherIce: own2("FAIL_PUSHER_ICE"),
    vanesApart: own2("FAIL_AOA_DIFF")
  }, units("vane", "shaker"));
  var CONTROLLED = __spreadValues({
    aileronsParted: 0,
    elevatorsParted: 0,
    tab1: 0,
    tab2: 0,
    tabsApart: 0,
    trimFast: 0,
    trimSlow: 0,
    pusherOff: 0,
    pusherDisarmed: 0,
    pusherFail: 0,
    resetFail: 0,
    pusherIce: 0,
    vanesApart: 0
  }, working("vane", "shaker"));
  var nth = (i) => i ? 2 : 1;
  var disarmed = (now) => on(now.pusherOff) || on(now.pusherDisarmed);
  var CONTROLS_CAUTIONS = [
    { words: "AIL DISCONNECT", held: "", page: 327, when: (plane) => on(plane.aileronsParted) },
    { words: "ELEV DISCONNECT", held: "", page: 327, when: (plane) => on(plane.elevatorsParted) },
    { words: "PITCH TRIM ASYM", held: "2", page: 329, when: (plane) => on(plane.tabsApart) },
    { words: "TRIM SPEED FAST", held: "123", page: 330, when: (plane) => on(plane.trimFast) },
    { words: "TRIM SPEED SLOW", held: "2", page: 330, when: (plane) => on(plane.trimSlow) },
    {
      words: "# SHAKER FAIL",
      each: "LR",
      held: "123",
      page: 328,
      when: (plane, _one, _other, i) => !works(plane, "shaker", nth(i))
    },
    // switched off it is told by PUSH DISARM: estimate
    { words: "PUSHER FAIL", held: "123", page: 329, when: (plane) => failed(plane.pusherFail) && !disarmed(plane) },
    // both horns' heaters on, quick reference handbook, PDF page 124
    {
      words: "PUSHER NO ICE",
      held: "1",
      page: 329,
      when: (plane, one, other) => failed(plane.pusherIce) && on(one.horns) && on(other.horns) && !disarmed(plane)
    },
    { words: "PUSH RESET FAIL", held: "123", page: 329, when: (plane) => on(plane.resetFail) },
    // both vanes must give a signal
    {
      words: "AOA MISCOMPARE",
      held: "2",
      page: 327,
      wait: 15,
      when: (plane) => failed(plane.vanesApart) && works(plane, "vane", 1) && works(plane, "vane", 2)
    }
  ];
  var CONTROLS_ADVISORIES = [
    { words: "PUSH DISARM", held: "123", page: 329, when: disarmed },
    // it has only the vane of its own side left: quick reference handbook, PDF pages 132 and 250
    {
      words: "# SHAKER ONSIDE",
      each: "LR",
      held: "123",
      page: 328,
      when: (plane, _one, _other, i) => works(plane, "vane", nth(i)) && !works(plane, "vane", i ? 1 : 2)
    }
  ];

  // src/kit/hydraulics.ts
  var own3 = (name) => [`L:DO328_${name}`, "number"];
  var HYDRAULICS = {
    systems: own3("SYSTEMS_STEPS"),
    hydPsi: own3("HYD_PSI"),
    hydBrakePsi: own3("HYD_BRAKE_PSI"),
    hydHeat: own3("HYD_HEAT"),
    hydMainRuns: own3("HYD_MAIN_RUNS"),
    hydStandbyRuns: own3("HYD_STBY_RUNS"),
    // 0 no, 1 on demand, 2 by hand or ROLL, 3 low level
    hydRollOnly: own3("HYD_ROLL_ONLY"),
    hydAccuLow: own3("HYD_ACCU_LOW"),
    hydCover: own3("HYD_COVER_OPEN"),
    hydAuxFail: own3("HYD_AUX_QTY_FAIL"),
    hydAuxLow: own3("HYD_AUX_QTY_LOW"),
    hydQtyFail: own3("HYD_MAIN_QTY_FAIL"),
    hydQtyLow: own3("HYD_MAIN_QTY_LOW"),
    hydPumpFail: own3("HYD_MAIN_PMP_FAIL"),
    hydPumpInop: own3("HYD_MAIN_PMP_INOP"),
    hydHigh: own3("HYD_PRSS_HIGH"),
    hydLow: own3("HYD_PRSS_LOW"),
    hydStandbyFail: own3("HYD_STBY_FAIL"),
    hydStandbyOff: own3("HYD_STBY_OFF"),
    hydBrakesLow: own3("HYD_BRAKES_LOW"),
    hydProxi: own3("HYD_PROXI_FAILED"),
    // how many of all the switches
    uplockFail: own3("GEAR_UPLOCK_FAIL"),
    skidFail: own3("ANTI_SKID_FAIL"),
    skidInop: own3("ANTI_SKID_INOP"),
    levelSwitch: own3("PROXI_LEV_FAIL"),
    lockSwitch: own3("PROXI_LOCK_FAIL"),
    weightSwitch: own3("PROXI_WOW_FAIL"),
    bypassSwitch: own3("PROXI_BYPASS_FAIL"),
    switchUnit: own3("PROXI_SYS_FAIL"),
    weightWrong: own3("WOW_WRONG"),
    weightLost1: own3("WOW_1_INOP"),
    weightLost2: own3("WOW_2_INOP"),
    bypassFail: own3("NWS_BYPASS_FAIL"),
    steeringStart: own3("NWS_PWR_UP_FAIL"),
    // left outer, left inner, right inner, right outer: degrees Celsius, degrees more in a minute, and a dead probe
    brakeHeat1: own3("BRAKE_HEAT_1"),
    brakeHeat2: own3("BRAKE_HEAT_2"),
    brakeHeat3: own3("BRAKE_HEAT_3"),
    brakeHeat4: own3("BRAKE_HEAT_4"),
    brakeTrend1: own3("BRAKE_TREND_1"),
    brakeTrend2: own3("BRAKE_TREND_2"),
    brakeTrend3: own3("BRAKE_TREND_3"),
    brakeTrend4: own3("BRAKE_TREND_4"),
    brakeDead1: own3("BRAKE_PROBE_FAIL_1"),
    brakeDead2: own3("BRAKE_PROBE_FAIL_2"),
    brakeDead3: own3("BRAKE_PROBE_FAIL_3"),
    brakeDead4: own3("BRAKE_PROBE_FAIL_4"),
    steeringFail: own3("NWS_FAIL"),
    flapFail: own3("FLAP_CTRL_FAIL"),
    flapApart: own3("FLAP_ASYM"),
    spoiler1: own3("SPOILER_L"),
    spoiler2: own3("SPOILER_R")
    // percent of the way
  };
  var silent = {};
  for (const key of Object.keys(HYDRAULICS)) silent[key] = 0;
  var SILENT = silent;
  var HEALTHY = __spreadProps(__spreadValues({}, SILENT), {
    systems: 100,
    hydPsi: 3e3,
    hydBrakePsi: 3e3,
    hydHeat: 60,
    hydMainRuns: 1,
    brakeHeat1: 20,
    brakeHeat2: 20,
    brakeHeat3: 20,
    brakeHeat4: 20
  });
  var told = (now) => now.systems > 0;
  var stands = (now) => now.ground > 0.5 !== (told(now) && now.weightWrong > 0.5);
  var HOT = 135;
  var BURNT = 400;
  function brakes(now) {
    if (!told(now)) {
      return [now.brake1, now.brake1 * 1.06, now.brake2 * 1.06, now.brake2].map((heat3) => ({ heat: heat3, trend: 0, dead: false }));
    }
    return [1, 2, 3, 4].map((i) => ({
      heat: now[`brakeHeat${i}`],
      trend: now[`brakeTrend${i}`],
      dead: now[`brakeDead${i}`] > 0.5
    }));
  }
  var hot = ({ heat: heat3, trend, dead: dead2 }) => !dead2 && Math.max(heat3, heat3 + trend) >= HOT;
  var APART = 3.5;
  var flapsApart = (now, left5, right3) => now.flapApart > 0.5 || Math.abs(left5 - right3) > APART;

  // src/kit/trim.ts
  var TAB = { down: 5, up: 15 };
  var tab = (percent) => percent / 100 * (percent > 0 ? TAB.up : TAB.down);
  var percentOf = (degrees2) => degrees2 * 100 / (degrees2 > 0 ? TAB.up : TAB.down);
  var signal = (inverter, place2) => [`INV_BUS_${inverter}_LOW:REAR_${place2}`, "supply"];
  var SIGNALS = {
    aileronSignal: signal(1, "S2"),
    rudderSignal: signal(2, "T2"),
    elevatorSignal1: signal(1, "S1"),
    elevatorSignal2: signal(2, "T1")
  };
  var SIGNALLED = { aileronSignal: 1, rudderSignal: 1, elevatorSignal1: 1, elevatorSignal2: 1 };

  // src/eicas/monitor.ts
  var LIMITS = { tq: 10, np: 6, itt: 50, nh: 6, oilHeat: 40, oilPress: 8, fuel: 100, trim: 0.5 };
  var MORE = { tq: 13, np: 8, itt: 70, nh: 8, oilHeat: 48, oilPress: 11, fuel: 160, trim: 1 };
  var WAIT = 1;
  var BLINKS = 5;
  var BEAT = 1.5;
  var LIT = 1;
  var ENGINE = ["tq", "np", "itt", "nh", "oilHeat", "oilPress"];
  function compared(a, b) {
    return [...ENGINE, "fuel"].filter((key) => Math.abs(a[key] - b[key]) > LIMITS[key]);
  }
  var trimsApart = (a, b) => Math.abs(a - b) > LIMITS.trim;
  function channelA(seen2, n) {
    const found2 = { fuel: seen2[`fuel${n}`] };
    for (const key of ENGINE) found2[key] = seen2[`${key}${n}`];
    return found2;
  }
  function channelB(seen2, n) {
    const a = channelA(seen2, n), found2 = {};
    const engine6 = failed(seen2[`engineApartFail${n}`]), fuel3 = failed(seen2[`fuelApartFail${n}`]);
    for (const key of ENGINE) found2[key] = a[key] + (engine6 ? MORE[key] : 0);
    found2.fuel = a.fuel + (fuel3 ? MORE.fuel : 0);
    return found2;
  }
  function unitOf(seen2, n) {
    const b = channelB(seen2, n), both5 = works(seen2, "dauA", n) && works(seen2, "dauB", n);
    const marks2 = both5 ? compared(channelA(seen2, n), b) : [];
    return {
      values: channel(seen2, n) === "dauB" ? b : channelA(seen2, n),
      marks: marks2,
      engine: marks2.some((key) => key !== "fuel"),
      fuel: marks2.includes("fuel")
    };
  }
  var trimOf = (seen2, degrees2) => [1, 2].every((n) => works(seen2, "dauA", n) && works(seen2, "dauB", n)) && trimsApart(degrees2, degrees2 + (failed(seen2.trimApart) ? MORE.trim : 0));
  var Marks = class {
    constructor() {
      this.since = /* @__PURE__ */ new Map();
    }
    /** Whether the ? called `name` is lit. */
    lit(name, there2, seconds) {
      var _a;
      const gone3 = there2 ? ((_a = this.since.get(name)) != null ? _a : 0) + seconds : 0, shown4 = gone3 - WAIT;
      this.since.set(name, gone3);
      return shown4 > 0 && (shown4 > BLINKS || shown4 % BEAT < LIT);
    }
  };

  // src/kit/air.ts
  var own4 = (name) => [`L:DO328_${name}`, "number"];
  var PAIRS = {
    bleedLeak: "BLEED_#_LEAK",
    bleedHot: "BLEED_#_OVHT",
    bleedPressed: "BLEED_#_OVPRSS",
    highValve: "BLEED_#_HP",
    mainValve: "BLEED_#_MAIN",
    packOpen: "PACK_#_OPEN",
    packHot: "PACK_#_OVHT",
    packFan: "PACK_#_FAN_FAIL",
    packStarved: "PACK_#_NO_APU",
    intakeBoot: "ICE_BOOT_INTAKE_#",
    iceLow: "ICE_AIR_#_LOW",
    iceBlind: "ICE_AIR_#_SENS_FAIL",
    propFail: "ICE_PROP_#_FAIL",
    hornFail: "ICE_HORNS_#_FAIL",
    pitotFail: "ICE_PITOT_#_FAIL",
    screenFail: "ICE_WINDSHIELD_#_FAIL",
    frontPane: "ICE_PANE_FRONT_#",
    sidePane: "ICE_PANE_SIDE_#"
  };
  var PAIR_KEYS = Object.keys(PAIRS);
  var of = (key) => (n) => own4(PAIRS[key].replace("#", n === 1 ? "LH" : "RH"));
  function filled(keys, make) {
    const found2 = {};
    for (const key of keys) found2[key] = make(key);
    return found2;
  }
  var AIR_EACH = filled(PAIR_KEYS, of);
  function twice(make) {
    const found2 = {};
    for (const key of PAIR_KEYS) for (const n of [1, 2]) found2[key + n] = make(key, n);
    return found2;
  }
  var AIR_PAIRS = twice((key, n) => of(key)(n));
  var CABIN = {
    systems: own4("SYSTEMS_STEPS"),
    cabinAltitude: ["PRESSURIZATION CABIN ALTITUDE", "feet"],
    ownAltitude: own4("CABIN_ALT"),
    cabinRate: ["PRESSURIZATION CABIN ALTITUDE RATE", "feet per minute"],
    ownRate: own4("CABIN_RATE"),
    cabinPressure: ["PRESSURIZATION PRESSURE DIFFERENTIAL", "psi"],
    ownPressure: own4("CABIN_PSI")
  };
  var AIR_ONE = __spreadProps(__spreadValues({}, CABIN), {
    crossValve: own4("BLEED_CROSS"),
    mixingFail: own4("REC_FAN_FAIL"),
    efisFanFail: own4("AIR_EFIS_FAN_FAIL"),
    avionicFanFail: own4("AIR_AVIONIC_FAN_FAIL"),
    cabinHeat: own4("CABIN_TEMP"),
    cockpitHeat: own4("COCKPIT_TEMP"),
    cpcsFail: own4("CPCS_AUTO_FAIL"),
    cpcsDiffers: own4("CPCS_MISCOMPARE"),
    // the window of the pressure panel sends both: small/landing.ts
    elevation: own4("LAND_ELEV"),
    elevationSet: own4("LAND_ELEV_SET"),
    // outer wing; left outer and right inner tail with the upper fin; the other halves with the lower fin; middle; inner
    boot1: own4("ICE_BOOT_1"),
    boot2: own4("ICE_BOOT_2"),
    boot3: own4("ICE_BOOT_3"),
    boot4: own4("ICE_BOOT_4"),
    boot5: own4("ICE_BOOT_5"),
    airfoilFail: own4("ICE_AIRFOIL_FAIL"),
    standbyPitotFail: own4("ICE_PITOT_STBY_FAIL"),
    thermometerFail: own4("ICE_TAT_FAIL"),
    detected: own4("ICE_DETECTOR_TEST_ICE"),
    detectorFail: own4("ICE_DETECTOR_TEST_FAIL"),
    oxygen: own4("OXY_PERCENT"),
    oxygenFlows: own4("OXY_PAX_FLOW"),
    oxygenLittle: own4("OXY_QTY_LOW"),
    oxygenBlind: own4("OXY_QTY_FAIL"),
    crewLow: own4("OXY_CREW_LOW"),
    paxLow: own4("OXY_PAX_LOW")
  });
  var told2 = (now) => now.systems > 0;
  var cabinOf = (now) => told2(now) ? { altitude: now.ownAltitude, rate: now.ownRate, pressure: now.ownPressure } : { altitude: now.cabinAltitude, rate: now.cabinRate, pressure: now.cabinPressure };
  var SILENT_EACH = filled(PAIR_KEYS, () => 0);
  var SILENT_ONE = __spreadProps(__spreadValues({}, filled(Object.keys(AIR_ONE), () => 0)), { elevation: 1500, elevationSet: 1 });
  var HEALTHY_EACH = __spreadProps(__spreadValues({}, SILENT_EACH), { mainValve: 1, packOpen: 1, frontPane: 1, sidePane: 1 });
  var SILENT_PAIRS = twice(() => 0);
  var HEALTHY_PAIRS = twice((key) => HEALTHY_EACH[key]);
  var HEALTHY_ONE = __spreadProps(__spreadValues({}, SILENT_ONE), {
    systems: 100,
    ownAltitude: 5300,
    ownPressure: 6.6,
    cabinHeat: 22,
    cockpitHeat: 21,
    oxygen: 100
  });
  var cabinColours = (altitude, rate) => ({
    heights: altitude < -1500 || altitude >= 9500 ? "red" : "white",
    rates: Math.abs(rate) < 1e3 ? "white" : Math.abs(rate) < 2500 ? "amber" : "red"
  });

  // src/kit/supply.ts
  var LEAST = 12;
  var RUNNING = "L:DO328_SYSTEMS_STEPS";
  var OTHERWISE = "CIRCUIT GENERAL PANEL ON";
  var running = (ask2) => ask2(RUNNING, "number") > 0;
  var ours = (name, otherwise, unit2) => [`L:DO328_${name}`, "number", [[otherwise, unit2]]];
  var GUIDES = "L:DO328_FGC_RUNS";
  var guided = (name, otherwise, unit2) => [`L:DO328_${name}`, "guidance", [[otherwise, unit2]]];
  function fed(supply, ask2) {
    if (!running(ask2)) return ask2(OTHERWISE, "bool") > 0.5 ? 1 : 0;
    return supply.split(" ").some((feed3) => {
      const [bus3, breaker] = feed3.split(":");
      return ask2(`L:DO328_${bus3.startsWith("INV_") ? bus3 : "DC_" + bus3}_VOLTS`, "number") >= LEAST && !(breaker && ask2(`L:DO328_BREAKER_${breaker}`, "number") > 0.5);
    }) ? 1 : 0;
  }

  // src/kit/fuel.ts
  var HAND = ["LH", "RH"];
  var tank = (which, n, unit2) => [`FUELSYSTEM TANK WEIGHT:${n + { inner: 0, outer: 2, feeder: 4 }[which]}`, unit2];
  var quantity = (n, unit2) => [
    `L:DO328_FUEL_QTY_${HAND[n - 1]}_${unit2 === "pounds" ? "LB" : "KG"}`,
    "number",
    [tank("inner", n, unit2), tank("outer", n, unit2), tank("feeder", n, unit2)]
  ];
  var result = (name, n, ...instead) => [`L:DO328_FUEL_${name.replace("#", HAND[n - 1])}`, "number", instead];
  var CALCULATED = 1;
  var NOTHING = 2;
  var inlet = (n) => result("PRSS_#", n, [`FUELSYSTEM ENGINE PRESSURE:${n}`, "psi"]);
  var shutOff = (n) => result("FLOW_#_BAR", n, [`GENERAL ENG FUEL VALVE:${n}`, "bool"]);
  var electric = (n) => result("ELPMP_#_RUNS", n, [`FUELSYSTEM PUMP SWITCH:${n + 2}`, "bool"]);
  var burn = (n, unit2) => result(`BURN_#_${unit2 === "pounds per hour" ? "PPH" : "KGH"}`, n, [`ENG FUEL FLOW PPH:${n}`, unit2]);
  var TANK_HEAT = { low: -40, high: 55 };

  // src/kit/pages.ts
  var PAGES = [
    "FLIGHT CONTROL",
    "HYDR",
    "ENGINE",
    "FUEL",
    "ELECTR",
    "ECS",
    "ICE PROTECT",
    "CPCS OXYGEN",
    "DOORS",
    "SYS MAINT",
    "SENSOR DATA",
    "APU"
  ];

  // src/eicas/calls.ts
  var BELONGS = [
    ["APU", /^APU|FUEL APU/],
    ["FUEL", /FUEL|FEED TANK/],
    ["HYDR", /^HYD |HANDPMP|BRK|ANTI SKID|NWS|PROXI|GEAR UPLOCK/],
    ["FLIGHT CONTROL", /FLAP|RUDDER|TRIM|PUSH|SHAKER|DISCONNECT/],
    ["ELECTR", /DC GEN|[LR#] ALT FAIL|AC VOLT|BATT|DC BUS|ESS BUS|^INV|NON-ESS/],
    ["CPCS OXYGEN", /CPCS|CAB DIFF|OXY|LAND ELEV/],
    ["ICE PROTECT", /ICE|HEAT/],
    ["ECS", /BLEED|PACK|HX FAN|REC FAN|AIR COND/],
    ["ENGINE", /ENGINE|ENG ECU|PROP|AUTOFEATHER/],
    ["DOORS", /^DOOR/]
  ];
  var pageOf = (words3) => {
    var _a;
    return (_a = BELONGS.find(([, one]) => one.test(words3))) == null ? void 0 : _a[0];
  };
  var own5 = (name) => [`L:DO328_${name}`, "number"];
  var RED = {
    redFire1: ["WARN_LH_FIRE_LH_ENG_FIRE", "ENGINE"],
    redFire2: ["WARN_RH_FIRE_RH_ENG_FIRE", "ENGINE"],
    redOil1: ["WARN_L_OIL_PRS_L_OIL_PRS", "ENGINE"],
    redOil2: ["WARN_R_OIL_PRS_R_OIL_PRS", "ENGINE"],
    redBattery1: ["WARN_L_OIL_PRS_LOWER_BAT1_OVHT", "ELECTR"],
    redBattery2: ["WARN_R_OIL_PRS_LOWER_BAT2_OVHT", "ELECTR"],
    redCabin: ["WARN_CAB_ALT_CAB_ALT", "CPCS OXYGEN"],
    redDoors: ["WARN_DOORS_DOORS", "DOORS"],
    redApu: ["WARN_OXYGEN_LOWER_APU_FIRE", "APU"]
  };
  var KEYS = [
    "redFire1",
    "redFire2",
    "redOil1",
    "redOil2",
    "redBattery1",
    "redBattery2",
    "redCabin",
    "redDoors",
    "redApu"
  ];
  var made = { redMaster: own5("MASTER_WARNING") };
  for (const key of KEYS) made[key] = own5(RED[key][0]);
  var REDS = made;
  var NO_REDS = {
    redMaster: 0,
    redFire1: 0,
    redFire2: 0,
    redOil1: 0,
    redOil2: 0,
    redBattery1: 0,
    redBattery2: 0,
    redCabin: 0,
    redDoors: 0,
    redApu: 0
  };
  var CALL = "L:DO328_PAGE_CALL";
  var SHADES = ["cyan", "amber", "red"];
  var coded = ({ page, colour: colour2 }, count2) => count2 % 1e3 * 1e3 + SHADES.indexOf(colour2) * 100 + PAGES.indexOf(page) + 1;
  function read(code3) {
    const page = PAGES[Math.round(code3) % 100 - 1], colour2 = SHADES[Math.floor(Math.round(code3) % 1e3 / 100)];
    return page && colour2 && { page, colour: colour2 };
  }
  var Calls = class {
    constructor() {
      this.lit = /* @__PURE__ */ new Set();
      // the newest last
      this.master = false;
      this.moves = false;
      this.count = 0;
    }
    /** `answered` is the message that the crew has just acknowledged. The answer is the number to send. */
    step(now, answered) {
      var _a;
      for (const key of KEYS) {
        if (now[key] <= 0.5) this.lit.delete(key);
        else this.lit.add(key);
      }
      const master = now.redMaster > 0.5, moves = now.apuMoves > 0.5, call = (_a = this.find(this.master && !master, answered)) != null ? _a : moves && !this.moves ? { page: "APU", colour: "cyan" } : void 0;
      this.master = master;
      this.moves = moves;
      return call && coded(call, ++this.count);
    }
    find(quiet, answered) {
      const red = quiet ? Array.from(this.lit).pop() : void 0;
      if (red) return { page: RED[red][1], colour: "red" };
      const page = answered && pageOf(answered);
      return page ? { page, colour: "amber" } : void 0;
    }
  };

  // src/eicas/messages_apu.ts
  var own6 = (name) => [`L:DO328_${name}`, "number"];
  var APU = {
    apuMoves: own6("APU_MOVES"),
    apuFail: own6("APU_FAIL"),
    apuValve: ours("APU_FUEL_SOV", "APU SWITCH", "bool"),
    apuGenFail: own6("ELEC_GEN_APU_FAIL"),
    apuGenHot: own6("GEN_APU_OVHT"),
    apuLeak: own6("BLEED_APU_LEAK"),
    apuOpen: own6("BLEED_APU_OPEN")
  };
  var NO_APU = {
    apuMoves: 0,
    apuFail: 0,
    apuValve: 0,
    apuGenFail: 0,
    apuGenHot: 0,
    apuLeak: 0,
    apuOpen: 0
  };
  var APU_CAUTIONS = [
    { words: "APU FAIL", held: "23", page: 657, when: (plane) => on(plane.apuFail) },
    { words: "APU GEN FAIL", held: "23", page: 657, when: (plane) => on(plane.apuGenFail) },
    { words: "APU GEN OVHT", held: "23", page: 657, when: (plane) => on(plane.apuGenHot) },
    { words: "APU BLEED LEAK", held: "23", page: 657, when: (plane) => on(plane.apuLeak) },
    { words: "APU BLEED SOV OPEN", held: "23", page: 657, when: (plane) => on(plane.apuOpen) },
    // 2: it has failed
    { words: "FUEL APU SOV FAIL", held: "23", page: 653, when: (plane) => plane.apuValve > 1.5 }
  ];
  var APU_ADVISORIES = [
    { words: "APU START/STOP", held: "", page: 679, when: (plane) => on(plane.apuMoves) }
  ];

  // src/kit/colours.ts
  var COLOURS = {
    black: "#000000",
    white: "#f2f2f2",
    grey: "#9a9a9a",
    dark: "#3a3a3e",
    tape: "#4a4658",
    green: "#22e03a",
    cyan: "#25d9f0",
    magenta: "#f03cf0",
    amber: "#ffb000",
    red: "#ff2a1e",
    yellow: "#fff04a",
    blue: "#2a6be0",
    orange: "#ff8a1f",
    /** The radio units' tubes are not black: photos of two aircraft show them green by day and turquoise by night. */
    tube: "#26452f",
    sky: "#1f66cf",
    ground: "#7a4a1c"
  };

  // src/kit/letters.ts
  var STROKES = {
    A: "0004264440 0242",
    B: "00063645443303 3342413000",
    C: "4536160501103041",
    D: "00062644422000",
    E: "46060040 0333",
    F: "460600 0333",
    G: "45361605011030414323",
    H: "0006 4640 0343",
    I: "1030 1636 2026",
    J: "4641301001",
    K: "0006 4602 1340",
    L: "060040",
    M: "0006234640",
    N: "00064046",
    O: "010516364541301001",
    P: "00063645443303",
    Q: "010516364541301001 2240",
    R: "00063645443303 2340",
    S: "453616050413334241301001",
    T: "0646 2620",
    U: "060110304146",
    V: "062046",
    W: "0610243046",
    X: "0046 0640",
    Y: "062346 2320",
    Z: "06460040",
    0: "010516364541301001",
    1: "152620 1030",
    2: "05163645440040",
    3: "05163645443313 334241301001",
    4: "30360242",
    5: "460603334241301001",
    6: "4536160501103041423303",
    7: "064610",
    8: "133342413010010213 1304051636454433",
    9: "0110304145361605041343",
    ".": "2021",
    ",": "2110",
    ":": "2122 2425",
    "-": "0343",
    "+": "0343 2125",
    "/": "0046",
    "=": "0242 0444",
    "(": "36252130",
    ")": "16252110",
    "%": "0046 0616150506 3031414030",
    "'": "2625",
    "<": "450341",
    ">": "054301",
    "?": "05163645442322 2120",
    "*": "0145 0541 2125",
    "_": "0040",
    "&": "400516262501103042",
    "#": "1016 3036 0242 0444",
    "\xB0": "1626251516",
    "\u2191": "2026 042644",
    "\u2193": "2620 022042",
    "\u2190": "4303 250321",
    "\u2192": "0343 254321",
    "\u25A1": "0006464000",
    " ": ""
  };
  function read2(text2) {
    return text2.split(" ").filter((part) => part.length >= 4).map((part) => {
      const points = [];
      for (let i = 0; i + 1 < part.length; i += 2) points.push([Number(part[i]), Number(part[i + 1])]);
      return points;
    });
  }
  var LETTERS = new Map(Object.keys(STROKES).map((letter2) => [letter2, read2(STROKES[letter2])]));
  var strokes = (letter2) => {
    var _a;
    return (_a = LETTERS.get(letter2)) != null ? _a : LETTERS.get("\u25A1");
  };
  var ADVANCE = 5.6;
  var HIGH = 6;

  // src/kit/pen.ts
  var TURN = Math.PI / 180;
  var Pen = class _Pen {
    constructor(on6) {
      this.on = on6;
      on6.lineCap = "round";
      on6.lineJoin = "round";
    }
    ink({ colour: colour2 = "white", width = 3, dash = [] }) {
      this.on.strokeStyle = COLOURS[colour2];
      this.on.lineWidth = width;
      this.on.setLineDash(dash);
    }
    path(places, closed2) {
      this.on.beginPath();
      places.forEach(([x, y], i) => i ? this.on.lineTo(x, y) : this.on.moveTo(x, y));
      if (closed2) this.on.closePath();
    }
    line(places, how = {}) {
      this.ink(how);
      this.path(places, false);
      this.on.stroke();
    }
    /** A closed outline; `fill` paints its inside first. */
    shape(places, how = {}) {
      this.path(places, true);
      if (how.fill) {
        this.on.fillStyle = COLOURS[how.fill];
        this.on.fill();
      }
      if (how.bare) return;
      this.ink(how);
      this.on.stroke();
    }
    box(x, y, wide, high2, how = {}) {
      this.shape([[x, y], [x + wide, y], [x + wide, y + high2], [x, y + high2]], how);
    }
    /** A part of a circle from one angle to another, clockwise. */
    arc(x, y, radius2, from = 0, to = 360, how = {}) {
      this.on.beginPath();
      this.on.arc(x, y, radius2, (from - 90) * TURN, (to - 90) * TURN);
      if (how.fill) {
        this.on.fillStyle = COLOURS[how.fill];
        this.on.fill();
      }
      if (how.bare) return;
      this.ink(how);
      this.on.stroke();
    }
    /** Words, or lines of words, whose middle height is at y. `size` is the height of a capital letter. */
    text(words3, x, y, how = {}) {
      const { size = 24, align = "middle", narrow = 1 } = how, high2 = size / HIGH, wide = high2 * 0.86 * narrow;
      this.ink(__spreadValues({ width: Math.max(1.5, size / 9) }, how));
      String(words3).split("\n").forEach((row2, down3) => {
        const long2 = _Pen.long(row2, size, narrow), foot2 = y + size / 2 + down3 * size * 1.5;
        let left5 = align === "left" ? x : align === "right" ? x - long2 : x - long2 / 2;
        this.on.beginPath();
        for (const letter2 of row2) {
          for (const stroke of strokes(letter2)) {
            stroke.forEach(([u, v], i) => i ? this.on.lineTo(left5 + u * wide, foot2 - v * high2) : this.on.moveTo(left5 + u * wide, foot2 - v * high2));
          }
          left5 += ADVANCE * wide;
        }
        this.on.stroke();
      });
    }
    /** How long a row of words becomes. */
    static long(row2, size, narrow = 1) {
      return row2.length ? (row2.length * ADVANCE - (ADVANCE - 4)) * size / HIGH * 0.86 * narrow : 0;
    }
    /** Draws inside an outline only. */
    inside(places, draw) {
      this.on.save();
      this.path(places, true);
      this.on.clip();
      draw();
      this.on.restore();
    }
    /** Cuts a sector out of the picture, `open` degrees to each side of the top, so that what is under it shows. */
    cut(x, y, radius2, open4) {
      this.on.save();
      this.on.beginPath();
      this.on.moveTo(x, y);
      this.on.arc(x, y, radius2, (-open4 - 90) * TURN, (open4 - 90) * TURN);
      this.on.closePath();
      this.on.clip();
      this.on.clearRect(x - radius2, y - radius2, radius2 * 2, radius2 * 2);
      this.on.restore();
    }
    window(x, y, wide, high2, draw) {
      this.inside([[x, y], [x + wide, y], [x + wide, y + high2], [x, y + high2]], draw);
    }
    /** Draws with the origin at a place, turned clockwise. */
    at(x, y, turn2, draw) {
      this.on.save();
      this.on.translate(x, y);
      this.on.rotate(turn2 * TURN);
      draw();
      this.on.restore();
    }
    /** Paints the whole screen; `share` below 1 lets what is under it shine through. */
    cover(wide, high2, colour2 = "black", share2 = 1) {
      this.on.globalAlpha = share2;
      this.on.fillStyle = COLOURS[colour2];
      this.on.fillRect(0, 0, wide, high2);
      this.on.globalAlpha = 1;
    }
  };
  function polar(x, y, angle2, far2) {
    return [x + far2 * Math.sin(angle2 * TURN), y - far2 * Math.cos(angle2 * TURN)];
  }

  // src/kit/geo.ts
  var TURN2 = Math.PI / 180;
  var MILES = 60;
  function course(from, to) {
    const [a, b, turn2] = [from.lat * TURN2, to.lat * TURN2, (to.lon - from.lon) * TURN2];
    const east = Math.sin(turn2) * Math.cos(b);
    const north = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(turn2);
    const ahead2 = Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(turn2);
    return {
      bearing: circle(Math.atan2(east, north) / TURN2),
      distance: Math.atan2(Math.hypot(east, north), ahead2) / TURN2 * MILES
    };
  }
  function beyond(from, bearing3, distance2) {
    const [a, way2, far2] = [from.lat * TURN2, bearing3 * TURN2, distance2 / MILES * TURN2];
    const up = clamp(Math.sin(a) * Math.cos(far2) + Math.cos(a) * Math.sin(far2) * Math.cos(way2), -1, 1);
    const turn2 = Math.atan2(Math.sin(way2) * Math.sin(far2) * Math.cos(a), Math.cos(far2) - Math.sin(a) * up);
    return { lat: Math.asin(up) / TURN2, lon: circle(from.lon + turn2 / TURN2 + 180) - 180 };
  }
  function project({ middle, x, y, up, scale: scale5 }, place2) {
    const { bearing: bearing3, distance: distance2 } = course(middle, place2);
    return polar(x, y, bearing3 - up, distance2 * scale5);
  }

  // src/kit/traffic.ts
  var MOST = 12;
  var OFTEN = 1;
  var GIVEN_UP = 5;
  var FAR = 40;
  var HIGH2 = 1e4;
  var US = 0.02;
  var OVER = 100;
  var FEET = 1 / 0.3048;
  var Feeler = class {
    constructor(made2) {
      this.asked = -Infinity;
      this.busy = false;
      /** Who has which place, and the number by which our systems know them. */
      this.places = Array.from({ length: MOST }, () => void 0);
      this.count = 0;
      this.made = made2;
    }
    /** At each picture; `now` in seconds. */
    async update(now, read4, send) {
      const gone3 = now - this.asked;
      if (gone3 >= 0 && gone3 < (this.busy ? GIVEN_UP : OFTEN)) return;
      [this.asked, this.busy] = [now, true];
      try {
        const found2 = await (await this.made()).call("GET_AIR_TRAFFIC");
        if (this.asked === now && Array.isArray(found2)) this.pass(found2, read4, send);
      } catch (e) {
      }
      if (this.asked === now) this.busy = false;
    }
    pass(found2, read4, send) {
      const here = { lat: read4("PLANE LATITUDE", "degrees"), lon: read4("PLANE LONGITUDE", "degrees") };
      const altitude = read4("PLANE ALTITUDE", "feet");
      const near = found2.filter((one) => one && [one.uId, one.lat, one.lon, one.alt].every(Number.isFinite)).map((one) => ({ one, distance: course(here, one).distance, above: Math.abs(one.alt * FEET - altitude) })).filter(({ distance: distance2, above }) => distance2 <= FAR && above <= HIGH2 && (distance2 > US || above > OVER)).sort((a, b) => a.distance - b.distance).slice(0, MOST).map(({ one }) => one);
      const { places } = this, set = (at, what, value3) => send(`L:DO328_TCAS_${at + 1}_${what}`, "number", value3);
      places.forEach((place2, at) => {
        if (!place2 || near.some((one) => one.uId === place2.uId)) return;
        places[at] = void 0;
        set(at, "ID", 0);
      });
      for (const one of near) {
        let at = places.findIndex((place2) => (place2 == null ? void 0 : place2.uId) === one.uId);
        if (at < 0) {
          at = places.indexOf(void 0);
          places[at] = { uId: one.uId, number: this.count += 1 };
        }
        set(at, "LAT", one.lat);
        set(at, "LON", one.lon);
        set(at, "ALT", one.alt * FEET);
        set(at, "ID", places[at].number);
      }
      send("L:DO328_TCAS_TIME", "number", read4("E:SIMULATION TIME", "seconds"));
    }
  };
  var SLOTS = Array.from({ length: MOST }, (_, at) => at + 1);
  var OTHERS = Object.assign({}, ...SLOTS.map((at) => Object.assign({}, ...["Lat", "Lon", "Alt", "Seen"].map((what) => ({ [`other${what}${at}`]: [`L:DO328_TCAS_${at}_${what.toUpperCase()}`, "number"] })))));
  var ALONE = Object.assign({}, ...Object.keys(OTHERS).map((key) => ({ [key]: 0 })));
  var STATES = [
    { text: "OFF", colour: "white" },
    { text: "TA ONLY", colour: "white" },
    { text: "", colour: "white" },
    { text: "TEST", colour: "white" },
    { text: "FAIL", colour: "amber" }
  ];
  var TESTS = 3;
  var FAILS = 4;
  var stateOf = (state) => {
    var _a;
    return (_a = STATES[Math.round(state)]) != null ? _a : STATES[0];
  };

  // src/kit/apart.ts
  var LIMITS2 = {
    pitch: 5,
    bank: 6,
    heading: 10,
    speed: 20,
    altitude: 200,
    lateral: 1 / 2,
    slope: 2 / 3,
    height: 10,
    share: 1 / 8
  };
  var WRONG = {
    pitch: 7,
    bank: 4,
    heading: 15,
    speed: 28,
    altitude: 320,
    lateral: 0.8,
    slope: 1,
    height: 20,
    part: 0.3
  };
  var far = (one, other, limit2) => one !== void 0 && other !== void 0 && Math.abs(one - other) > limit2;
  var heightsApart = (one, other) => Math.abs(one - other) > LIMITS2.height + (one + other) / 2 * LIMITS2.share;
  function apart(one, other) {
    const turned2 = one.heading === void 0 || other.heading === void 0 ? 0 : between(one.heading, other.heading);
    return {
      ATT: far(one.pitch, other.pitch, LIMITS2.pitch) || far(one.bank, other.bank, LIMITS2.bank),
      HDG: Math.abs(turned2) > LIMITS2.heading,
      IAS: far(one.speed, other.speed, LIMITS2.speed),
      ALT: far(one.altitude, other.altitude, LIMITS2.altitude),
      LOC: far(one.lateral, other.lateral, LIMITS2.lateral),
      GS: far(one.slope, other.slope, LIMITS2.slope),
      RA: one.height !== void 0 && other.height !== void 0 && heightsApart(one.height, other.height)
    };
  }
  var measured = (now, n, feet) => works(now, "radarWrong", n) ? feet : Math.max(0, feet) * (1 + WRONG.part) + WRONG.height;
  var altimetersApart = (now, feet) => feet <= 2500 && works(now, "radar", 1) && works(now, "radar", 2) && heightsApart(measured(now, 1, feet), measured(now, 2, feet));

  // src/eicas/messages_avionics.ts
  var NEEDED = [
    "adc",
    "ahrsMain",
    "ahrsAux",
    "ahrs",
    "iac",
    "sg",
    "fwc",
    "dauA",
    "dauB",
    "control",
    "radar",
    "nav",
    "dme",
    "adf",
    "atc",
    "com",
    "tone",
    "rmu",
    "radarWrong",
    "engineApart",
    "fuelApart",
    "probe"
  ];
  var own7 = (name) => [`L:DO328_${name}`, "number"];
  var feed = (name) => [name, "supply"];
  var AVIONICS = __spreadProps(__spreadValues(__spreadValues({}, units(...NEEDED)), REVERSION), {
    trimApart: own7("FAIL_DAU_DIFF_TRIM"),
    airApart: own7("FAIL_DAU_DIFF_AIR"),
    warningsApart: own7("FAIL_FWC_DIFF"),
    // the big screens from left to right; without the supply a screen does not answer the avionics computers
    glass1: feed("ESS:A11 DISPLAY:A11"),
    glass2: feed("ESS:A12 DISPLAY:A12"),
    glass3: feed("ESS:A13 DISPLAY:A13"),
    glass4: feed("BUS_2:A28 DISPLAY:A28"),
    glass5: feed("BUS_2:A27 DISPLAY:A27"),
    managerFed: feed("BUS_1:B04"),
    recorderFed: feed("INV_BUS_2:REAR_T5"),
    trafficState: own7("TCAS_STATE"),
    staticTest1: own7("TEST_MADC_1"),
    staticTest2: own7("TEST_MADC_2")
    // 0 SSEC DISABLE, 1 NORM
  });
  var WHOLE = __spreadProps(__spreadValues(__spreadValues({}, working(...NEEDED)), NORMAL), {
    trimApart: 0,
    airApart: 0,
    warningsApart: 0,
    glass1: 1,
    glass2: 1,
    glass3: 1,
    glass4: 1,
    glass5: 1,
    managerFed: 1,
    recorderFed: 1,
    trafficState: 2,
    staticTest1: 1,
    staticTest2: 1
  });
  var nth2 = (i) => i ? 2 : 1;
  var without = (unit2) => (plane, _one, _other, i) => !works(plane, unit2, nth2(i));
  var glass = (n) => ({ words: `CHECK DU ${n}`, held: "23", page: 648, when: (plane) => !on(plane[`glass${n}`]) });
  var AVIONICS_CAUTIONS = [
    { words: "ADC # FAIL", each: "12", held: "23", page: 655, when: without("adc") },
    {
      words: "AHRS # FAIL",
      each: "12",
      held: "23",
      page: 655,
      when: (plane, _one, _other, i) => !attitude(plane, nth2(i))
    },
    // on one supply alone: quick reference handbook, PDF page 277
    {
      words: "AHRS # ON AUX",
      each: "12",
      held: "23",
      page: 655,
      when: (plane, _one, _other, i) => attitude(plane, nth2(i)) && !works(plane, "ahrsMain", nth2(i))
    },
    {
      words: "AHRS # NO AUX",
      each: "12",
      held: "23",
      page: 655,
      when: (plane, _one, _other, i) => attitude(plane, nth2(i)) && !works(plane, "ahrsAux", nth2(i))
    },
    { words: "BUS CTRL # FAIL", each: "12", held: "23", page: 648, when: without("iac") },
    { words: "FWC # FAIL", each: "12", held: "23", page: 656, when: (plane, _one, _other, i) => !warner(plane, nth2(i)) },
    {
      words: "SG # FAIL",
      each: "12",
      held: "23",
      page: 656,
      when: (plane, _one, _other, i) => !generator(plane, nth2(i))
    },
    glass(1),
    glass(2),
    glass(3),
    glass(4),
    glass(5),
    { words: "DAU #A FAIL", each: "12", held: "23", page: 656, when: without("dauA") },
    { words: "DAU #B FAIL", each: "12", held: "23", page: 656, when: without("dauB") },
    {
      words: "RAD ALT 1-2 FAIL",
      held: "23",
      page: 656,
      when: (plane) => !works(plane, "radar", 1) && !works(plane, "radar", 2)
    },
    { words: "REV CTRL FAIL", held: "23", page: 656, when: (plane) => failed(plane.reversionFail) },
    { words: "RMU # FAIL", each: "12", held: "23", page: 190, when: without("rmu") },
    { words: "FDR FAIL", held: "23", page: 656, when: (plane) => !on(plane.recorderFed) },
    { words: "TCAS FAIL", held: "23", page: 656, when: (plane) => Math.round(plane.trafficState) === FAILS },
    { words: "# AOA FAIL", each: "LR", held: "23", page: 656, when: without("vane") },
    // the switches count on the ground only: page 821
    {
      words: "SSEC # DISABLED",
      each: "12",
      held: "23",
      page: 656,
      when: (plane, _one, _other, i) => on(plane.ground) && !on(plane[`staticTest${nth2(i)}`])
    },
    // two sources disagree: monitor.ts and kit/apart.ts
    { words: "MISCMP-RAD ALT", held: "23", page: 656, wait: 1, when: (plane) => altimetersApart(plane, plane.height) },
    { words: "MISCMP-ENGINE", held: "", page: 648, wait: 1, when: ({ differs }) => differs.some((one) => one.engine) },
    { words: "MISCMP-FUEL", held: "23", page: 376, wait: 1, when: ({ differs }) => differs.some((one) => one.fuel) },
    { words: "MISCMP-TRIM", held: "23", page: 328, wait: 1, when: (plane) => plane.trimDiffers },
    // with one channel gone nothing is compared
    {
      words: "MISCMP-CPCS/OXY",
      held: "23",
      page: 933,
      wait: 1,
      when: (plane) => failed(plane.airApart) && [1, 2].every((n) => works(plane, "dauA", n) && works(plane, "dauB", n))
    },
    { words: "TAT PROBE # FAIL", each: "12", held: "12", page: 431, when: without("probe") }
  ];
  var AVIONICS_ADVISORIES = [
    { words: "ADF # INOP", each: "12", held: "23", page: 671, when: without("adf") },
    {
      words: "AHRS # BASIC",
      each: "12",
      held: "23",
      page: 671,
      // no true airspeed from its own computer
      when: (plane, _one, _other, i) => attitude(plane, nth2(i)) && !works(plane, "adc", nth2(i))
    },
    { words: "ATC # INOP", each: "12", held: "23", page: 671, when: without("atc") },
    {
      words: "CAT 2 RAD ALT",
      held: "23",
      page: 671,
      when: (plane) => !works(plane, "radar", 1) && !works(plane, "radar", 2)
    },
    { words: "DISP CTRL # INOP", each: "12", held: "23", page: 671, when: without("control") },
    { words: "DME # INOP", each: "12", held: "23", page: 671, when: without("dme") },
    { words: "FMS CDU INOP", held: "23", page: 672, when: (plane) => !on(plane.managerFed) },
    // it hangs on the first avionics computer: quick reference handbook, PDF page 255
    { words: "FMS INOP", held: "23", page: 672, when: (plane) => !works(plane, "iac", 1) },
    // with both gone the amber one takes its place
    {
      words: "RAD ALT # INOP",
      each: "12",
      held: "23",
      page: 672,
      when: (plane, _one, _other, i) => !works(plane, "radar", nth2(i)) && works(plane, "radar", nth2(i ? 0 : 1))
    },
    { words: "TONE GEN # INOP", each: "12", held: "23", page: 672, when: without("tone") },
    { words: "VHF COM # INOP", each: "12", held: "123", page: 190, when: without("com") },
    { words: "VOR/LOC # INOP", each: "12", held: "23", page: 672, when: without("nav") }
  ];

  // src/eicas/messages_smoke.ts
  var own8 = (name) => [`L:DO328_${name}`, "number"];
  var SMOKE = {
    smokeLavatory: own8("SMOKE_LAV"),
    smokeBaggage: own8("SMOKE_CARGO"),
    blindLavatory: own8("SMOKE_LAV_FAIL"),
    blindBaggage: own8("SMOKE_CARGO_FAIL")
  };
  var NO_SMOKE = {
    smokeLavatory: 0,
    smokeBaggage: 0,
    blindLavatory: 0,
    blindBaggage: 0
  };
  var SMOKE_CAUTIONS = [
    { words: "SMOKE LAV", held: "", page: 651, when: (plane) => on(plane.smokeLavatory) },
    { words: "SMOKE CARGO", held: "", page: 651, when: (plane) => on(plane.smokeBaggage) },
    { words: "SMOKE LAV FAIL", held: "23", page: 651, when: (plane) => on(plane.blindLavatory) },
    { words: "SMOKE CARGO FAIL", held: "23", page: 651, when: (plane) => on(plane.blindBaggage) }
  ];

  // src/eicas/sources.ts
  var HAND2 = ["LH", "RH"];
  var LETTER = ["L", "R"];
  var lit = (name) => (n) => [`L:DO328_${name}_${HAND2[n - 1]}`, "number"];
  var engine = (name, otherwise, unit2) => (n) => ours(`ENG_${name}_${HAND2[n - 1]}`, `${otherwise}:${n}`, unit2);
  var numbered = (name, unit2) => (n) => [`${name}:${n}`, unit2];
  var EACH = __spreadValues({
    tq: engine("TORQUE", "TURB ENG MAX TORQUE PERCENT", "percent"),
    np: numbered("PROP MAX RPM PERCENT", "percent"),
    itt: engine("ITT", "TURB ENG ITT", "celsius"),
    nh: engine("NH", "TURB ENG N1", "percent"),
    // the model's gas generator is this engine's NH
    oilHeat: engine("OIL_HEAT", "GENERAL ENG OIL TEMPERATURE", "celsius"),
    oilPress: engine("OIL_PRESS", "GENERAL ENG OIL PRESSURE", "psi"),
    flow: (n) => burn(n, "pounds per hour"),
    // the fuel system is ours: systems/sim/src/fuel/results.rs
    fuel: (n) => quantity(n, "pounds"),
    feeder: (n) => tank("feeder", n, "pounds"),
    fuelShown: (n) => result("QTY_#_SHOWN", n),
    // 0 gauged, 1 calculated, 2 nothing
    fuelFail: (n) => result("QTY_#_FAIL", n),
    fuelInexact: (n) => result("QTY_#_ACCUR", n),
    fuelLow: (n) => result("LEVEL_LOW_#", n),
    lowFail: (n) => result("LOW_#_FAIL", n),
    feed: inlet,
    valve: shutOff,
    valveFail: (n) => result("SOV_#_FAIL", n),
    pump: electric,
    pumpFail: (n) => result("ELPMP_#_FAIL", n),
    pumpAcross: (n) => result("ELPMP_#_XFEED", n),
    jetFail: (n) => result("JETPMP_#_FAIL", n),
    jetAcross: (n) => result("JETPMP_#_XFEED", n),
    pumpStays: (n) => result("ELPMP_#_STAYS", n),
    jetStays: (n) => result("JETPMP_#_STAYS", n),
    transfer: (n) => result("TRANSFER_#", n),
    filter: (n) => result("FILTER_#", n),
    lpFilter: (n) => result("LP_FILTER_#", n),
    dirty: (n) => result("CONTAMIN_#", n),
    tankHeat: (n) => result("TANK_#_TEMP", n, ["AMBIENT TEMPERATURE", "celsius"]),
    feedHeat: (n) => result("FEED_#_TEMP", n, ["AMBIENT TEMPERATURE", "celsius"]),
    blade: numbered("PROP BETA", "degrees"),
    sync: (n) => ours("ENG_SYNC", `PROP SYNC ACTIVE:${n}`, "bool"),
    igniting: engine("IGNITING", "TURB ENG IS IGNITING", "bool"),
    burning: numbered("GENERAL ENG COMBUSTION", "bool"),
    power: numbered("GENERAL ENG THROTTLE LEVER POSITION", "percent"),
    // the electrics are ours: systems/sim/src/writes.rs
    generatorFail: (n) => [`L:DO328_ELEC_GEN_${HAND2[n - 1]}_FAIL`, "number"],
    generatorHot: (n) => [`L:DO328_GEN_${HAND2[n - 1]}_OVHT`, "number"],
    alternatorFail: (n) => [`L:DO328_ELEC_ALT_${HAND2[n - 1]}_FAIL`, "number"],
    batteryFail: (n) => [`L:DO328_ELEC_BAT_${n}_FAIL`, "number"],
    inverter: (n) => [`L:DO328_INV_${n}_ONLINE`, "number"],
    busVolts: (n) => [`L:DO328_DC_BUS_${n}_VOLTS`, "number"],
    extraVolts: (n) => [`L:DO328_DC_NON_ESS_${n}_VOLTS`, "number"],
    phaseVolts: (n) => [`L:DO328_AC_BUS_${n}_VOLTS`, "number"],
    inverterVolts: (n) => [`L:DO328_INV_BUS_${n}_VOLTS`, "number"],
    pitot: numbered("PITOT HEAT SWITCH", "enum"),
    intake: numbered("ENG ANTI ICE", "bool"),
    bleed: numbered("BLEED AIR ENGINE", "bool"),
    condition: (n) => [`L:DO328_CONDITION_${LETTER[n - 1]}`, "number"],
    alternatorOff: lit("ELEC_ALT"),
    packOff: lit("AIR_PACK"),
    iceBleedOff: lit("ICE_BLEED"),
    horns: lit("ICE_HORNS"),
    propHeat: lit("ICE_PROP"),
    // 0 BELOW -10, 1 OFF, 2 ABOVE -10
    ecuManual: lit("ECU"),
    ecuFail: (n) => [`L:DO328_ECU_${HAND2[n - 1]}_FAIL`, "number"],
    propOilLow: lit("ENG_PROP_LOW")
  }, AIR_EACH);
  var own9 = (name) => [`L:DO328_${name}`, "number"];
  var ONE = __spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues({
    key0: own9("EICAS_KEY_0"),
    key1: own9("EICAS_KEY_1"),
    key2: own9("EICAS_KEY_2"),
    key3: own9("EICAS_KEY_3"),
    key4: own9("EICAS_KEY_4"),
    key5: own9("EICAS_KEY_5"),
    knob: own9("EICAS_KNOB"),
    around: own9("GA_PRESSED"),
    essentialVolts: own9("DC_ESS_VOLTS"),
    acknowledged: ["MASTER CAUTION ACKNOWLEDGED", "bool"],
    ground: ["SIM ON GROUND", "bool"],
    speed: ["AIRSPEED INDICATED", "knots"],
    height: ["RADIO HEIGHT", "feet"],
    altitude: ["PRESSURE ALTITUDE", "feet"],
    outside: ["AMBIENT TEMPERATURE", "celsius"]
  }, AIR_ONE), {
    cabinKnob: own9("AIR_TEMP_CABIN"),
    aileronTrim: ["AILERON TRIM PCT", "percent"],
    rudderTrim: ["RUDDER TRIM PCT", "percent"],
    elevatorTrim: ["ELEVATOR TRIM PCT EX2", "percent"]
  }), SIGNALS), {
    flapLeft: ["TRAILING EDGE FLAPS LEFT ANGLE", "degrees"],
    flapRight: ["TRAILING EDGE FLAPS RIGHT ANGLE", "degrees"],
    flapLever: ["FLAPS HANDLE INDEX", "number"],
    gearLeft: ["GEAR LEFT POSITION", "percent"],
    gearNose: ["GEAR CENTER POSITION", "percent"],
    gearRight: ["GEAR RIGHT POSITION", "percent"],
    parkingBrake: ["BRAKE PARKING POSITION", "bool"],
    skidOff: own9("ANTI_SKID"),
    brake1: ["BRAKE LEFT TEMPERATURE", "celsius"],
    brake2: ["BRAKE RIGHT TEMPERATURE", "celsius"],
    ice: ["STRUCTURAL ICE PCT", "percent"],
    standbyPitot: ["PITOT HEAT SWITCH:3", "enum"],
    autofeather: ours("FEATHER_AUTO_ARM", "PROP AUTO FEATHER ARMED:1", "bool"),
    autofeatherButton: own9("FEATHER_AUTO"),
    // 1 is pressed in
    autopilot: guided("FGC_AP", "AUTOPILOT MASTER", "bool"),
    yawDamper: guided("FGC_YD", "AUTOPILOT YAW DAMPER", "bool"),
    director: guided("FGC_FD", "AUTOPILOT FLIGHT DIRECTOR ACTIVE", "bool"),
    // our flight guidance, 0 while the simulator's autopilot flies
    guidanceFail: own9("FGC_FAIL"),
    tooFast: own9("FGC_NOTE_OVSP_PROTECT"),
    powerMisfit: own9("FGC_NOTE_FLCH_MISMANAGE"),
    servosOff: own9("FGC_NOTE_SERVO_PWR_OFF"),
    dataFail: own9("FGC_DATA_FAIL"),
    headingOff: own9("FGC_NOTE_HDG_HLD_OFF"),
    lateralOff: own9("FGC_NOTE_LAT_MODE_OFF"),
    verticalOff: own9("FGC_NOTE_VERT_MODE_OFF"),
    yawOff: own9("FGC_NOTE_YD_OFF"),
    trimFail: own9("FGC_NOTE_EL_TRIM_FAIL"),
    loadHigh: own9("FGC_NOTE_ELEV_LOAD"),
    allGone: own9("FGC_NOTE_FD_GONE"),
    invalid: own9("FGC_NOTE_CPL_INVALID"),
    oneAttitude: own9("FGC_NOTE_ATT_DATA"),
    oneAirData: own9("FGC_NOTE_ADC_DATA"),
    selfTest: own9("FGC_NOTE_TEST"),
    wrongSource: own9("FGC_NOTE_NAV_SOURCE"),
    // 1 is nose up or right, -1 the other way
    pitchMistrim: own9("FGC_NOTE_EL_MISTRIM"),
    rollMistrim: own9("FGC_NOTE_AIL_MISTRIM")
  }), APU), {
    door0: ["INTERACTIVE POINT OPEN:0", "percent"],
    // entrance, cargo, service
    door1: ["INTERACTIVE POINT OPEN:1", "percent"],
    door2: ["INTERACTIVE POINT OPEN:2", "percent"],
    beacon: ["ELT ACTIVATED", "bool"],
    steeringOff: own9("NWS")
  }), LIMITER), CONTROLS), {
    doorSwitch: own9("FAIL_DOOR_SWITCH"),
    // a failure to set: a switch of a door is broken
    // the take-off configuration and phase: systems/sim/src/warnings/results.rs
    takeoffPhase: own9("PHASE_TAKEOFF"),
    wrongFlaps: own9("TO_CONF_FLAPS"),
    wrongTrim: own9("TO_CONF_TRIM"),
    wrongProps: own9("TO_CONF_PROPS"),
    wrongBrake: own9("TO_CONF_BRAKE"),
    wrongFeather: own9("TO_CONF_FEATHER"),
    crossFeed: own9("FUEL_XFEED_FLOW_LEVEL"),
    crossFail: own9("FUEL_XFEED_FAIL"),
    connected: own9("FUEL_CONN_VLV"),
    hydMainOff: own9("HYD_MAIN"),
    hydStandby: own9("HYD_STBY_PUMP"),
    // 0 OFF, 1 AUTO, 2 MAN
    hydValve: own9("HYD_VALVE")
  }), HYDRAULICS), {
    iceCycle: own9("ICE_CYCLE"),
    // 0 S, 1 OFF, 2 F
    iceSingle: own9("ICE_SINGLE"),
    iceTest: own9("ICE_DETECTOR_TEST"),
    cabinManual: own9("PRESS_AUTO_MAN"),
    crossBleed: own9("AIR_XBLEED"),
    // 1 LEVEL is open, PDF page 961
    oxygenOff: own9("OXY_PAX_SUPPLY"),
    test1: own9("TEST_MFD1"),
    test2: own9("TEST_MFD2"),
    // see self_test.ts
    groundFail: own9("GPWS_FAIL")
  }), SMOKE), REDS), {
    uninhibited: own9("INHIBIT_CANCEL"),
    maintained: own9("SYSTEM_MAINT")
  }), AVIONICS);
  var KEYS2 = Object.keys(EACH);
  var sided = {};
  for (const key of KEYS2) for (const n of [1, 2]) sided[key + n] = EACH[key](n);
  var SOURCES = __spreadValues(__spreadValues({}, sided), ONE);
  function side(seen2, n) {
    const found2 = {};
    for (const key of KEYS2) found2[key] = seen2[`${key}${n}`];
    return found2;
  }
  function both(left5, right3 = {}) {
    var _a;
    const found2 = {};
    for (const key of KEYS2) {
      found2[key + 1] = left5[key];
      found2[key + 2] = (_a = right3[key]) != null ? _a : left5[key];
    }
    return found2;
  }

  // src/eicas/plane.ts
  var RUNS = 64;
  var KILO = 0.45359237;
  var CLIMBED = 400;
  var LONG = 20;
  var Past = class {
    constructor() {
      this.field = 0;
      this.air = 0;
      this.wheels = 0;
      this.flown = false;
      this.landing = false;
      this.ran = [false, false];
      this.limiter = new Limiter();
    }
    look(seen2, seconds) {
      const differs = [unitOf(seen2, 1), unitOf(seen2, 2)];
      const arrive = [acquired(seen2, 1), acquired(seen2, 2)];
      const sides3 = [__spreadValues(__spreadValues({}, side(seen2, 1)), differs[0].values), __spreadValues(__spreadValues({}, side(seen2, 2)), differs[1].values)];
      const [left5, right3] = sides3, from = unit(turned(seen2, "sourceSg"), 1);
      const ground5 = stands(seen2), stopped = left5.nh < RUNS && right3.nh < RUNS;
      this.air = ground5 ? 0 : this.air + seconds;
      this.wheels = ground5 ? this.wheels + seconds : 0;
      if (ground5) this.field = seen2.altitude;
      const low = ground5 || this.air < LONG && seen2.altitude < this.field + CLIMBED;
      const landed = ground5 && this.flown && left5.np < 70 && right3.np < 70;
      this.flown = !ground5 || this.flown && !landed;
      const down3 = Math.min(seen2.gearLeft, seen2.gearNose, seen2.gearRight) > 99;
      if (left5.tq < 51 && right3.tq < 51 && down3 && seen2.height < 300 && !ground5) this.landing = true;
      if (left5.tq >= 51 || right3.tq >= 51 || !down3 || seen2.height >= 310 || this.wheels >= 5 || ground5 && seen2.speed <= 70) this.landing = false;
      const failed3 = sides3.map((one, i) => {
        if (one.condition < 10) this.ran[i] = false;
        else if (one.nh > RUNS) this.ran[i] = true;
        return (this.ran[i] || !ground5) && one.condition >= 10 && one.nh < 40;
      });
      return __spreadProps(__spreadValues({}, seen2), {
        ground: Number(ground5),
        sides: sides3,
        stopped,
        low,
        landed,
        phases: [ground5 && stopped, seen2.takeoffPhase > 0.5, this.landing],
        failed: [failed3[0], failed3[1]],
        limiter: this.limiter.step(seen2, seen2.speed),
        differs,
        trimDiffers: trimOf(seen2, tab(seen2.elevatorTrim)),
        acquired: arrive,
        drawn: generator(seen2, from),
        warned: warner(seen2, from) && arrive.includes(true),
        deaf: failed(seen2.warningsApart) && warner(seen2, 1) && warner(seen2, 2)
      });
    }
  };
  var Held = class {
    constructor() {
      this.times = /* @__PURE__ */ new Map();
    }
    /** The seconds that it has held; 0 when it does not. */
    time(name, holds, seconds) {
      var _a;
      const gone3 = holds ? ((_a = this.times.get(name)) != null ? _a : 0) + seconds : 0;
      this.times.set(name, gone3);
      return gone3;
    }
  };

  // src/eicas/holds.ts
  var DIRECT = 18;
  var ALTERNATING = 98;
  var gas = (one) => one.nh < RUNS;
  var turns = (one) => one.np < RUNS;
  var land = ({ ground: ground5 }) => on(ground5);
  var air = ({ ground: ground5 }) => !on(ground5);
  var all = ({ sides: sides3 }, test2) => sides3.every(test2);
  var both2 = (name, when, words3) => [0, 1].map((i) => ({
    name: `${name} ${i + 1}`,
    when: (plane) => when(plane, plane.sides[i]),
    words: words3.map((one) => one.replace("#", "LR"[i]).replace("%", String(i + 1)))
  }));
  var ENGINES = [
    ...both2("ground, NH", (plane, one) => land(plane) && gas(one), ["# DC GEN OVHT", "NON-ESS % FAIL"]),
    {
      name: "ground, left NP",
      when: (plane) => land(plane) && turns(plane.sides[0]),
      words: ["ICE DETECTED", "ICE DETECTOR FAIL"]
    },
    { name: "ground, both NH", when: (plane) => land(plane) && all(plane, gas), words: [
      "ANTI SKID INOP",
      "ANTI SKID FAIL",
      "L PACK INOP",
      "R PACK INOP",
      "NWS INOP",
      "NWS FAIL",
      "NWS BYPASS FAIL",
      "PROXI SYSTEM",
      "PROXI HYD SINGLE",
      "AIR COND ON",
      "PUSH RESET FAIL",
      "PITOT HEAT OFF",
      "FMS DEGRAD",
      "RUD EXP DEFL FAIL",
      "GND SPOILER OFF"
    ] },
    {
      name: "ground, both NP",
      when: (plane) => land(plane) && all(plane, turns),
      words: ["HYD MAIN PRSS LOW", "HYD STBY PMP OFF", "HYD MAIN PMP INOP"]
    },
    {
      name: "ground, pitot heat off",
      when: (plane) => land(plane) && plane.sides.some((one) => !on(one.pitot)),
      words: ["L AOA FAIL", "R AOA FAIL", "L SHAKER FAIL", "R SHAKER FAIL", "PUSHER FAIL"]
    },
    ...both2(
      "air, NH",
      (plane, one) => air(plane) && gas(one),
      ["# DC GEN FAIL", "# FUEL SOV CLSD", "# FUEL PRSS LOW", "# ENG DEICE FAIL", "# ENG ECU FAIL"]
    ),
    { name: "air, both NH", when: (plane) => air(plane) && all(plane, gas), words: ["FUEL JETPMP FAIL", "BLEED SOV FAIL"] },
    ...both2("air, NP", (plane, one) => air(plane) && turns(one), ["# ELEV HEAT FAIL", "# ALT FAIL", "# PROP OIL PRSS"]),
    { name: "air, both NP", when: (plane) => air(plane) && all(plane, turns), words: ["WSHLD HEAT FAIL"] },
    { name: "air, one NP", when: (plane) => air(plane) && plane.sides.some(turns), words: ["AUTOFEATHER BUTTON"] }
  ];
  var dead = (name, volts3, least, words3, more = []) => ({ name, when: (plane) => volts3(plane) < least, words: [...words3, ...more] });
  var pair = (name, one, other, words3) => ({ name, when: (plane) => Math.max(one(plane), other(plane)) < DIRECT, words: words3 });
  var bus = (i) => ({ sides: sides3 }) => sides3[i].busVolts;
  var extra = (i) => ({ sides: sides3 }) => sides3[i].extraVolts;
  var essential = ({ essentialVolts }) => essentialVolts;
  var BUSES = [
    pair("ESS BUS, NON-ESS 1", essential, extra(0), ["AHRS 1 FAIL"]),
    pair("DC BUS 2, NON-ESS 1", bus(1), extra(0), ["AHRS 2 FAIL"]),
    pair("DC BUS 1, ESS BUS", bus(0), essential, ["RMU 1 FAIL"]),
    pair("DC BUS 2, ESS BUS", bus(1), essential, ["RMU 2 FAIL"]),
    pair("ESS BUS, NON-ESS 2", essential, extra(1), ["RAD ALT 1-2 FAIL", "CAT 2 RAD ALT"]),
    dead(
      "NON-ESS 1",
      extra(0),
      DIRECT,
      ["REC FAN FAIL", "EFIS FAN FAIL", "GPWS FAIL"],
      ["AHRS 1 ON AUX", "AHRS 2 NO AUX"]
    ),
    dead("DC BUS 1", bus(0), DIRECT, [
      "L PACK INOP",
      "OXY QTY FAIL",
      "R FUEL QTY FAIL",
      "FMS CDU INOP",
      "ADF 1 INOP",
      "ADF INOP",
      "VHF COM 1 INOP"
    ], ["DAU 1B FAIL", "VHF COM 2 INOP"]),
    dead(
      "ESS BUS",
      essential,
      DIRECT,
      [
        "PITOT 1 HEAT FAIL",
        "GND SPOIL NOT STOW",
        "L FUEL SOV FAIL",
        "R FUEL SOV FAIL",
        "TAT HEAT FAIL",
        "GPWS FAIL",
        "CPCS MISCOMPARE",
        "HYD MAIN QTY FAIL",
        "HYD AUX QTY FAIL",
        "PROXI SYSTEM",
        "PROXI HYD SINGLE",
        "L AOA FAIL",
        "ADC 1 FAIL",
        "BUS CTRL 1 FAIL",
        "FGC FAIL",
        "RAD ALT INOP",
        "FWC 1 FAIL",
        "DISP CTRL 1 INOP",
        "FMS INOP",
        "CHECK DU 1",
        "CHECK DU 2",
        "CHECK DU 3",
        "DME 1 INOP",
        "DME INOP",
        "VOR/LOC 1 INOP",
        "VHF COM 1 INOP",
        "PROXI GNDSPLR FAIL",
        "ATC 1 INOP",
        "ATC INOP",
        "TCAS FAIL",
        "PITOT HEAT OFF",
        "R SHAKER ONSIDE",
        "R ALTIM ACCURACY",
        "GND SPOILER OFF"
      ],
      [
        "RAD ALT 1 INOP",
        "SG 1 FAIL",
        "AHRS 1 NO AUX",
        "DAU 1A FAIL",
        "DAU 2A FAIL",
        "TONE GEN 1 INOP",
        "AHRS 1 BASIC"
      ]
    ),
    dead("DC BUS 2", bus(1), DIRECT, [
      "R PACK INOP",
      "GND SPOIL NOT STOW",
      "PITOT S HEAT FAIL",
      "SMOKE LAV",
      "SMOKE LAV FAIL",
      "L FUEL QTY FAIL",
      "PROXI HYD SINGLE",
      "DOOR SWITCH FAIL",
      "ADC 2 FAIL",
      "BUS CTRL 2 FAIL",
      "FWC 2 FAIL",
      "CHECK DU 4",
      "CHECK DU 5",
      "PROXI GNDSPLR FAIL",
      "PITOT HEAT OFF",
      "L ALTIM ACCURACY"
    ], ["SG 2 FAIL", "AHRS 2 ON AUX", "DAU 2B FAIL", "AHRS 2 BASIC"]),
    dead("NON-ESS 2", extra(1), DIRECT, [
      "REC FAN FAIL",
      "AVIONIC FAN FAIL",
      "RAD ALT 2 INOP",
      "DISP CTRL 2 INOP",
      "ATC 2 INOP",
      "ADF 2 INOP",
      "DME 2 INOP",
      "VOR/LOC 2 INOP",
      "R AOA FAIL",
      "PITOT 2 HEAT FAIL",
      "PITOT HEAT OFF",
      "L SHAKER ONSIDE"
    ], ["TONE GEN 2 INOP"]),
    dead("INV BUS 1", ({ sides: sides3 }) => sides3[0].inverterVolts, ALTERNATING, ["GPWS FAIL", "TCAS FAIL"]),
    dead("INV BUS 2", ({ sides: sides3 }) => sides3[1].inverterVolts, ALTERNATING, ["FDR FAIL"])
  ];
  var HOLDS = [...ENGINES, ...BUSES];
  function holding(words3) {
    const found2 = HOLDS.filter((one) => one.words.includes(words3)).map((one) => one.when);
    return (plane) => found2.some((when) => when(plane));
  }

  // src/eicas/hydraulics.ts
  var down = (plane) => Math.max(plane.gearLeft, plane.gearRight) > 99;
  var powered = (one) => one.np >= RUNS && !on(one.alternatorOff);
  var apart2 = (plane) => flapsApart(plane, plane.flapLeft, plane.flapRight);
  var HYDRAULIC_CAUTIONS = [
    { words: "FLAP ASYM", held: "12", page: 652, when: apart2 },
    // it comes with FLAP ASYM too: page 652, and the quick reference handbook, page 121
    { words: "FLAP CTRL FAIL", held: "12", page: 327, when: (plane) => on(plane.flapFail) || apart2(plane) },
    { words: "E/P-BRK ACCU PRSS", held: "2", page: 400, when: (plane) => on(plane.hydAccuLow) },
    { words: "HANDPMP COVER OPEN", held: "23", page: 400, when: (plane) => on(plane.hydCover) },
    { words: "HYD AUX QTY FAIL", held: "123", page: 400, when: (plane) => on(plane.hydAuxFail) },
    { words: "HYD AUX QTY LOW", held: "23", page: 400, when: (plane) => on(plane.hydAuxLow) },
    { words: "HYD MAIN PMP FAIL", held: "2", page: 400, when: (plane) => on(plane.hydPumpFail) },
    { words: "HYD MAIN PRSS HIGH", held: "23", page: 400, when: (plane) => on(plane.hydHigh) },
    {
      words: "HYD MAIN PRSS LOW",
      held: "12",
      page: 400,
      when: (plane, one, other) => told(plane) ? on(plane.hydLow) : plane.hydStandby === 0 && (on(plane.hydMainOff) || Math.max(one.phaseVolts, other.phaseVolts) < ALTERNATING)
    },
    { words: "HYD MAIN QTY FAIL", held: "123", page: 401, when: (plane) => on(plane.hydQtyFail) },
    { words: "HYD MAIN QTY LOW", held: "23", page: 401, when: (plane) => on(plane.hydQtyLow) },
    { words: "HYD MAIN TEMP HIGH", held: "23", page: 401, when: (plane) => plane.hydHeat > 100 },
    {
      words: "HYD PRIO VLV CLSD",
      held: "2",
      page: 401,
      when: (plane) => told(plane) ? on(plane.hydRollOnly) : plane.hydValve === 2
    },
    { words: "HYD STBY SYS FAIL", held: "2", page: 401, when: (plane) => on(plane.hydStandbyFail) },
    { words: "NORM BRK PRSS LOW", held: "2", page: 402, when: (plane) => on(plane.hydBrakesLow) },
    {
      words: "PROXI SYSTEM",
      held: "123",
      page: 402,
      when: (plane) => plane.hydProxi > 1.5 || on(plane.switchUnit)
    },
    // QRH, page 172
    { words: "ANTI SKID FAIL", held: "12", page: 707, when: (plane) => on(plane.skidFail) && down(plane) },
    {
      words: "BRK MAINT",
      held: "23",
      page: 707,
      when: (plane) => brakes(plane).some(({ heat: heat3, dead: dead2 }) => !dead2 && heat3 > BURNT)
    },
    { words: "BRK TEMP HIGH", held: "", page: 707, when: (plane) => brakes(plane).some(hot) },
    { words: "GEAR UPLOCK FAIL", held: "3", page: 707, when: (plane) => on(plane.uplockFail) },
    { words: "NWS BYPASS FAIL", held: "12", page: 707, when: (plane) => on(plane.bypassFail) },
    { words: "NWS FAIL", held: "12", page: 707, when: (plane) => on(plane.steeringFail) },
    { words: "NWS PWR UP FAIL", held: "23", page: 707, when: (plane) => on(plane.steeringStart) }
  ];
  var HYDRAULIC_ADVISORIES = [
    {
      words: "ANTI SKID INOP",
      held: "12",
      page: 707,
      when: (plane) => (told(plane) ? on(plane.skidInop) : on(plane.skidOff)) && down(plane)
    },
    { words: "BRK TEMP INOP", held: "23", page: 707, when: (plane) => brakes(plane).some(({ dead: dead2 }) => dead2) },
    { words: "NWS INOP", held: "12", page: 707, when: (plane) => on(plane.steeringOff) },
    { words: "PROXI HYD SINGLE", held: "123", page: 400, when: (plane) => Math.round(plane.hydProxi) === 1 },
    {
      words: "WOW # INOP",
      each: "12",
      held: "23",
      page: 672,
      when: (plane, _one, _other, i) => on(i ? plane.weightLost2 : plane.weightLost1)
    },
    {
      words: "HYD MAIN PMP INOP",
      held: "123",
      page: 402,
      when: (plane, one, other) => told(plane) ? on(plane.hydPumpInop) : on(plane.hydMainOff) || !powered(one) && !powered(other)
    },
    {
      words: "HYD STBY PMP CONT",
      held: "23",
      page: 402,
      when: (plane) => plane.hydStandbyRuns > 2.5 && !on(plane.hydStandbyFail)
    },
    {
      words: "HYD STBY PMP MAN",
      held: "",
      page: 402,
      when: (plane) => told(plane) ? Math.round(plane.hydStandbyRuns) === 2 : plane.hydStandby === 2 || plane.hydValve === 2
    },
    {
      words: "HYD STBY PMP OFF",
      held: "1",
      page: 402,
      when: (plane) => told(plane) ? on(plane.hydStandbyOff) : plane.hydStandby === 0
    }
  ];

  // src/eicas/messages_air.ts
  var running2 = (one) => one.nh >= RUNS;
  var iceAir = (one) => running2(one) && on(one.bleed) && !on(one.iceBleedOff);
  var deicing = (plane) => plane.iceCycle !== 1 || on(plane.iceSingle);
  var packAir = (plane, one, other) => running2(one) && on(one.bleed) || on(plane.crossBleed) && running2(other) && on(other.bleed);
  var packRuns = (plane, one, other) => told2(plane) ? on(one.packOpen) : !on(one.packOff) && packAir(plane, one, other);
  var broken = (part) => part > 1.5;
  var AIR_CAUTIONS = [
    // bleed air, PDF page 963
    {
      words: "BLEED SOV FAIL",
      held: "123",
      page: 963,
      when: (_plane, one, other) => [one, other].some((it) => broken(it.highValve) || broken(it.mainValve))
    },
    { words: "X-BLEED FAIL", held: "23", page: 963, when: (plane) => broken(plane.crossValve) },
    { words: "# BLEED LEAK", each: "LR", held: "23", page: 963, when: (_plane, one) => on(one.bleedLeak) },
    // packs, fans and cabin
    {
      words: "# PACK FAIL",
      each: "LR",
      held: "2",
      page: 122,
      when: (_plane, one) => on(one.bleedHot) || on(one.bleedPressed) || on(one.packHot) || on(one.packStarved)
    },
    { words: "HX FAN FAIL", held: "23", page: 122, when: (_plane, one, other) => on(one.packFan) || on(other.packFan) },
    { words: "REC FAN FAIL", held: "123", page: 123, when: (plane) => on(plane.mixingFail) },
    { words: "EFIS FAN FAIL", held: "123", page: 122, when: (plane) => on(plane.efisFanFail) },
    { words: "AVIONIC FAN FAIL", held: "123", page: 121, when: (plane) => on(plane.avionicFanFail) },
    {
      words: "CAB DIFF PRSS",
      held: "23",
      page: 122,
      when: (plane) => {
        const { pressure: pressure2 } = cabinOf(plane);
        return on(plane.ground) ? pressure2 > 0.725 : pressure2 > 6.9 || pressure2 < -0.2;
      }
    },
    { words: "CPCS AUTO FAIL", held: "2", page: 122, when: (plane) => on(plane.cpcsFail) },
    { words: "CPCS MISCOMPARE", held: "123", page: 122, when: (plane) => on(plane.cpcsDiffers) },
    // ice protection, PDF pages 429 to 431
    {
      words: "AIRFOIL DEICE FAIL",
      held: "12",
      page: 429,
      when: (plane, one, other) => told2(plane) ? on(plane.airfoilFail) : deicing(plane) && !iceAir(one) && !iceAir(other)
    },
    {
      words: "DEICE SENS FAIL",
      held: "23",
      page: 429,
      when: (_plane, one, other) => on(one.iceBlind) || on(other.iceBlind)
    },
    { words: "ICE DETECTOR FAIL", held: "123", page: 429, when: (plane) => on(plane.detectorFail) },
    {
      words: "# DEICE PRSS LOW",
      each: "LR",
      held: "23",
      page: 430,
      // not with the button out at rest: estimate
      when: (plane, one) => !plane.stopped && (told2(plane) ? on(one.iceLow) && (deicing(plane) || !on(one.iceBleedOff)) : deicing(plane) && !iceAir(one))
    },
    { words: "# ELEV HEAT FAIL", each: "LR", held: "12", page: 430, when: (_plane, one) => on(one.hornFail) },
    {
      words: "# ENG DEICE FAIL",
      each: "LR",
      held: "12",
      page: 430,
      when: (plane, one) => told2(plane) ? broken(one.intakeBoot) : on(one.intake) && !iceAir(one)
    },
    {
      words: "# PROP HEAT",
      each: "LR",
      held: "123",
      page: 430,
      when: (plane, one) => told2(plane) ? on(one.propFail) : one.propHeat !== 1 && one.np < 46 || one.propHeat === 0 && plane.outside > 10
    },
    {
      words: "PITOT # HEAT FAIL",
      each: "12",
      held: "12",
      page: 430,
      when: (_plane, one) => !on(one.pitot) || on(one.pitotFail)
    },
    {
      words: "PITOT S HEAT FAIL",
      held: "12",
      page: 430,
      when: (plane) => !on(plane.standbyPitot) || on(plane.standbyPitotFail)
    },
    {
      words: "PITOT HEAT OFF",
      held: "1",
      page: 430,
      when: (plane, one, other) => [one.pitot, other.pitot, plane.standbyPitot].some((it) => !on(it))
    },
    { words: "TAT HEAT FAIL", held: "123", page: 430, when: (plane) => on(plane.thermometerFail) },
    {
      words: "WSHLD HEAT FAIL",
      held: "12",
      page: 431,
      when: (_plane, one, other) => on(one.screenFail) || on(other.screenFail)
    },
    // oxygen
    { words: "OXY QTY FAIL", held: "23", page: 933, when: (plane) => on(plane.oxygenBlind) },
    { words: "OXY QTY LOW", held: "23", page: 933, when: (plane) => on(plane.oxygenLittle) }
  ];
  var AIR_ADVISORIES = [
    // the message stays for five minutes after the last ice (page 446)
    {
      words: "ICE DETECTED",
      held: "12",
      page: 431,
      stay: 300,
      when: (plane) => told2(plane) ? on(plane.detected) : on(plane.iceTest) || plane.ice > 1
    },
    {
      words: "AIR COND ON",
      held: "123",
      page: 121,
      when: (plane, one, other) => on(plane.ground) && (packRuns(plane, one, other) || packRuns(plane, other, one))
    },
    {
      words: "# PACK INOP",
      each: "LR",
      held: "123",
      page: 123,
      when: (plane, one, other) => !packRuns(plane, one, other)
    },
    { words: "CPCS CTRL MODE MAN", held: "2", page: 122, when: (plane) => on(plane.cabinManual) },
    {
      words: "NO VALID LAND ELEV",
      held: "2",
      page: 123,
      // none is wanted by hand: estimate
      when: (plane) => !on(plane.elevationSet) && !on(plane.cabinManual)
    },
    { words: "OXY-PAX OFF", held: "", page: 671, when: (plane) => on(plane.oxygenOff) },
    {
      words: "OXY DROP OUT AUTO",
      held: "2",
      page: 933,
      // reminds the crew to switch it off
      when: (plane) => on(plane.elevationSet) && plane.elevation > 13e3 && plane.altitude < 15e3 && cabinOf(plane).altitude > 9e3 && !on(plane.oxygenOff)
    }
  ];

  // src/eicas/advisories.ts
  var ADVISORIES = [
    { words: "AUTOFEATHER ARM", held: "", page: 679, when: (plane) => on(plane.autofeather) },
    ...APU_ADVISORIES,
    { words: "P-BRK ON", held: "2", page: 708, when: (plane) => on(plane.parkingBrake) && !on(plane.wrongBrake) },
    // autopilot, PDF page 154
    {
      words: "AP OFF-YD/FD AVAIL",
      held: "",
      page: 154,
      when: (plane) => !on(plane.autopilot) && on(plane.yawDamper) && on(plane.director)
    },
    {
      words: "AP/YD OFF-FD AVAIL",
      held: "2",
      page: 154,
      when: (plane) => !on(plane.autopilot) && !on(plane.yawDamper) && on(plane.director)
    },
    { words: "CPL DATA INVALID", held: "23", page: 154, when: (plane) => on(plane.invalid) },
    { words: "FGC ATT/HDG DATA", held: "23", page: 154, when: (plane) => on(plane.oneAttitude) },
    { words: "FGC FLCH MISMANAGE", held: "23", page: 154, when: (plane) => on(plane.powerMisfit) },
    { words: "FGC MADC DATA", held: "23", page: 154, when: (plane) => on(plane.oneAirData) },
    { words: "FGC NAV SOURCE", held: "2", page: 154, when: (plane) => on(plane.wrongSource) },
    { words: "FGC OVSP PROTECT", held: "2", page: 154, when: (plane) => on(plane.tooFast) },
    { words: "FGC SERVO PWR OFF", held: "2", page: 154, when: (plane) => on(plane.servosOff) },
    { words: "FGC SYSTEM TEST", held: "23", page: 154, when: (plane) => on(plane.selfTest) },
    // flight controls
    { words: "RUDDER MAN UNLIMIT", held: "2", page: 330, when: (plane) => on(plane.rudderFree) },
    ...CONTROLS_ADVISORIES,
    { words: "SHAKER-PUSHER ICE", held: "", page: 330, when: (_plane, one, other) => on(one.horns) || on(other.horns) },
    // fuel
    {
      words: "FUEL BALANCE",
      held: "23",
      page: 373,
      // above 210 lb the amber one takes its place
      when: (_plane, one, other) => Math.abs(one.fuel - other.fuel) > 160 && Math.abs(one.fuel - other.fuel) <= 210
    },
    { words: "FUEL XFEED ACTIVE", held: "23", page: 374, when: (plane) => on(plane.crossFeed) },
    { words: "# FUEL QTY ACCUR", each: "LR", held: "23", page: 375, when: (_plane, one) => on(one.fuelInexact) },
    ...HYDRAULIC_ADVISORIES,
    ...AIR_ADVISORIES,
    ...AVIONICS_ADVISORIES,
    // the reversion switches and the beacon, PDF pages 668 to 673
    { words: "CAT 2 SG REV", held: "", page: 671, when: (plane) => turned(plane, "sourceSg") !== 1 },
    { words: "CAT 2 ATT/HDG", held: "", page: 671, when: (plane) => turned(plane, "sourceAtt") !== 1 },
    { words: "CAT 2 ADC", held: "", page: 671, when: (plane) => turned(plane, "sourceAdc") !== 1 },
    { words: "DAU 1-2 REV", held: "", page: 671, when: (plane) => turned(plane, "sourceDau") !== 1 },
    // a new line on the page SYS MAINT that nobody has looked at yet: mfd/sys_maint.ts; when it is held is an estimate
    { words: "SYSTEM MAINT 1-2", held: "23", page: 672, when: (plane) => on(plane.maintained) },
    { words: "ELT ACTIV", held: "", page: 673, when: (plane) => on(plane.beacon) }
  ];

  // src/kit/spool.ts
  var spool = (nh) => clamp(nh * 1.35 - 33.3, 0, 110);
  var NL = { most: 104.4, short: 105.9, seconds: 20 };

  // src/eicas/scales.ts
  var TORQUE = [[0, 0], [100, 270], [120, 297]];
  var PROPELLER = [[0, 0], [26.9, 27], [46.2, 45], [102.5, 270], [110, 285]];
  var HEAT = [[0, 0], [800, 270], [850, 283], [950, 317]];
  var GENERATOR = [[0, 0], [64, 62], [102.7, 270], [110, 288]];
  function angle(scale5, value3) {
    const seen2 = clamp(value3, scale5[0][0], scale5[scale5.length - 1][0]);
    const next = Math.max(1, scale5.findIndex(([known]) => known >= seen2));
    const [low, from] = scale5[next - 1], [high2, to] = scale5[next];
    return from + (seen2 - low) / (high2 - low) * (to - from);
  }

  // src/eicas/gauges.ts
  var figure = (value3, high2, places = 1) => clamp(value3, 0, high2).toFixed(places);
  var range = (scale5, from, to, colour2, thick2 = false) => ({ from: angle(scale5, from), to: angle(scale5, to), colour: colour2, thick: thick2 });
  var mark = (scale5, value3, colour2, through = false) => ({ at: angle(scale5, value3), colour: colour2, through });
  function torque({ tq }, held2, name, seconds, target, flash = false) {
    const over = held2.time(name + "tq", tq > 100.4, seconds), red = tq > 103 || over >= 5;
    const marks2 = [mark(TORQUE, 0, "white", true)];
    for (let ten = 10; ten < 100; ten += 10) marks2.push(mark(TORQUE, ten, "white"));
    marks2.push(mark(TORQUE, 100, "red", true));
    const ranges = [range(TORQUE, 0, 100, "white")];
    if (over > 0) ranges.push(range(TORQUE, 100, 120, "red", true));
    const hidden = target === void 0 || flash && tq > target + 3;
    return {
      figure: figure(tq, 161),
      colour: red ? "red" : "white",
      pointer: angle(TORQUE, tq),
      ranges,
      marks: marks2,
      bug: hidden ? void 0 : angle(TORQUE, target)
    };
  }
  var CATCH = [{ at: 1050 / 13, low: 1030 / 13, high: 1075 / 13 }, { at: 1100 / 13, low: 1085 / 13, high: 1110 / 13 }];
  var caught = (one, { low, high: high2 }) => one.np >= low && one.np <= high2;
  var synchronised = (one, other) => one.sync > 0.5 && CATCH.some((near) => caught(one, near) && caught(other, near));
  function propeller(one, other) {
    const { np } = one, slow = np >= 26.9 && np < 46.2, fast = np > 102.5;
    const ranges = [
      range(PROPELLER, 0, 26.9, "white"),
      range(PROPELLER, 26.9, 46.2, "amber"),
      range(PROPELLER, 46.2, 102.5, "white")
    ];
    if (fast) ranges.push(range(PROPELLER, 102.5, 110, "red", true));
    return {
      figure: figure(np, 200),
      colour: fast ? "red" : slow ? "amber" : "white",
      pointer: angle(PROPELLER, np),
      ranges,
      marks: [
        mark(PROPELLER, 0, "white", true),
        mark(PROPELLER, 26.9, "amber"),
        mark(PROPELLER, 46.2, "amber"),
        mark(PROPELLER, 102.5, "red", true)
      ],
      syncs: CATCH.map((near) => {
        const here = one.sync > 0.5 && caught(one, near), joined = here && caught(other, near);
        return { at: angle(PROPELLER, near.at), colour: joined ? "green" : here ? "cyan" : "white", filled: here };
      })
    };
  }
  function heat({ itt, nh }, held2, name, seconds) {
    const starting = nh < RUNS;
    const warm = held2.time(name + "warm", itt > 800, seconds), hot2 = held2.time(name + "hot", itt > 850, seconds);
    const red = warm > 20 || itt > 950 || (starting ? hot2 > 5 : itt > 850);
    const ranges = [range(HEAT, 0, 800, "white")];
    if (starting) ranges.push(range(HEAT, 800, 950, red ? "red" : "amber", true));
    else if (itt > 800) ranges.push(range(HEAT, 800, 850, red ? "red" : "amber", true));
    if (!starting && itt > 850) ranges.push(range(HEAT, 850, 950, "red", true));
    const marks2 = [mark(HEAT, 0, "white", true), mark(HEAT, 800, "amber", true)];
    if (starting) marks2.push(mark(HEAT, 850, "amber", true), mark(HEAT, 950, "red", true));
    return {
      figure: figure(itt, 1200, 0),
      colour: red ? "red" : itt > 800 ? "amber" : "white",
      pointer: angle(HEAT, itt),
      ranges,
      marks: marks2
    };
  }
  function generator2({ nh }) {
    const slow = nh < RUNS, fast = nh > 102.7;
    const ranges = [range(GENERATOR, 0, RUNS, slow ? "amber" : "white"), range(GENERATOR, RUNS, 102.7, "white")];
    if (fast) ranges.push(range(GENERATOR, 102.7, 110, "red", true));
    return {
      figure: figure(nh, 110),
      colour: fast ? "red" : slow ? "amber" : "white",
      pointer: angle(GENERATOR, nh),
      ranges,
      marks: [
        mark(GENERATOR, 0, slow ? "amber" : "white", true),
        mark(GENERATOR, RUNS, "amber"),
        mark(GENERATOR, 102.7, "red", true)
      ]
    };
  }

  // src/eicas/engine.ts
  var OIL_HEAT = { low: -54, cold: 45, warm: 115, hot: 125, high: 150 };
  var OIL_PRESS = { low: 0, least: 40, good: 55, much: 65, high: 70 };
  var LOW_FEED = 170;
  var BETA = 12.5;
  var DOUBTS = ["tq", "np", "itt", "nh", "oilHeat", "oilPress", "fuel"];
  var share = (value3, { low, high: high2 }) => clamp((value3 - low) / (high2 - low), 0, 1);
  function oilHeat({ oilHeat: value3 }, held2, name, seconds) {
    const { cold, warm, hot: hot2 } = OIL_HEAT, long2 = held2.time(name + "oil", value3 > warm, seconds) > 20 * 60;
    const colour2 = value3 > hot2 || long2 ? "red" : value3 < cold || value3 > warm ? "amber" : "white";
    const { low, high: high2 } = OIL_HEAT, ranges = [[low, cold], [cold, warm], [warm, hot2], [hot2, high2]];
    const [from, to] = ranges[value3 < cold ? 0 : value3 <= warm ? 1 : value3 <= hot2 ? 2 : 3];
    return { at: share(value3, OIL_HEAT), colour: colour2, band: colour2 === "white" ? void 0 : { from, to, colour: colour2 } };
  }
  function oilPress({ oilPress: value3, nh }, held2, name, seconds) {
    const { least, good: good2, much } = OIL_PRESS;
    const { low, high: high2 } = OIL_PRESS, fast = nh > 75, bad = value3 <= least;
    const off = held2.time(name + "press", value3 > much || fast && value3 < good2, seconds) > 20;
    const [from, to] = bad ? [low, least] : value3 < good2 ? [least, good2] : [much, high2];
    const colour2 = bad && !fast ? "red" : off ? "amber" : void 0;
    return {
      at: share(value3, OIL_PRESS),
      colour: bad ? "red" : off ? "amber" : "white",
      band: colour2 && { from, to, colour: colour2 }
    };
  }
  function silent2(made2) {
    const [torque2, propeller2, heat3, generator3] = made2.gauges.map((one) => __spreadProps(__spreadValues({}, one), { figure: "---", colour: "amber", pointer: void 0 }));
    return __spreadProps(__spreadValues({}, made2), {
      gauges: [torque2, __spreadProps(__spreadValues({}, propeller2), { syncs: void 0 }), heat3, generator3],
      igniting: false,
      beta: false,
      low: void 0,
      oilHeat: { colour: "amber" },
      oilPress: { colour: "amber" },
      flow: "---",
      flowColour: "amber",
      fuel: "----",
      fuelColour: "amber",
      doubts: []
    });
  }
  function engines(plane, held2, marks2, seconds, clock2, target) {
    const made2 = plane.sides.map((one, i) => {
      const { marks: apart3 } = plane.differs[i];
      const other = plane.sides[1 - i], name = String(i);
      const low = spool(one.nh), over = held2.time(name + "low", low > NL.most, seconds) > NL.seconds;
      const little = one.fuelLow > 0.5 || one.feeder < LOW_FEED;
      const shown4 = {
        gauges: [
          torque(one, held2, name, seconds, target, clock2 % 1 >= 0.5),
          propeller(one, other),
          heat(one, held2, name, seconds),
          generator2(one)
        ],
        igniting: one.igniting > 0.5,
        beta: one.np > 5 && one.blade < BETA,
        low: one.nh < RUNS ? "amber" : over || low > NL.short ? "red" : void 0,
        oilHeat: oilHeat(one, held2, name, seconds),
        oilPress: oilPress(one, held2, name, seconds),
        flow: String(Math.round(clamp(one.flow * KILO, 0, 9990) / 10) * 10),
        // a failed gauge leaves dashes or, with a C, what is worked out (page 375)
        fuel: one.fuelShown === NOTHING ? "----" : Math.round(clamp(one.fuel * KILO, 0, 9990) / 10) * 10 + (one.fuelShown === CALCULATED ? "C" : ""),
        fuelColour: little || one.fuelShown > 0 ? "amber" : "white",
        doubts: DOUBTS.filter((key) => marks2.lit(key + name, apart3.includes(key), seconds))
      };
      return plane.acquired[i] ? shown4 : silent2(shown4);
    });
    return {
      sides: [made2[0], made2[1]],
      sync: !plane.acquired.includes(false) && synchronised(plane.sides[0], plane.sides[1])
    };
  }

  // src/eicas/cautions.ts
  var running3 = (one) => one.nh >= RUNS;
  var flap = (plane) => Math.max(plane.flapLeft, plane.flapRight);
  var FEED_HEAT = { low: 3, high: 58 };
  var beyond2 = (value3, { low, high: high2 }) => value3 < low || value3 > high2;
  var limiter = ({ limiter: { text: text2, colour: colour2 } }, words3) => colour2 === "amber" && text2 === words3;
  var either = (test2) => (_plane, one, other) => test2(one) || test2(other);
  var CAUTIONS = [
    // engines and propellers
    { words: "# ENGINE FAIL", each: "LR", held: "", page: 657, when: (plane, _one, _other, i) => plane.failed[i] },
    {
      words: "# PROP LOW PITCH",
      each: "LR",
      held: "",
      page: 980,
      // flight idle is 15.5 degrees; estimate
      when: (plane, one) => !on(plane.ground) && one.np > 20 && one.blade < 14
    },
    {
      words: "# ENG ECU FAIL",
      each: "LR",
      held: "1",
      page: 657,
      // the button on MAN too: estimate
      when: (_plane, one) => on(one.ecuManual) || on(one.ecuFail)
    },
    {
      words: "# PROP OIL PRSS",
      each: "LR",
      held: "2",
      page: 980,
      when: (_plane, one) => on(one.propOilLow)
    },
    {
      words: "AUTOFEATHER BUTTON",
      held: "1",
      page: 980,
      when: (plane) => on(plane.wrongFeather) || plane.height < 1e3 && !on(plane.autofeatherButton)
    },
    // our flight guidance, PDF pages 153 and 648
    { words: "FGC FAIL", held: "123", page: 153, when: (plane) => on(plane.guidanceFail) },
    { words: "FGC DATA FAIL", held: "23", page: 153, when: (plane) => on(plane.dataFail) },
    { words: "FGC HDG HLD OFF", held: "2", page: 153, when: (plane) => on(plane.headingOff) },
    { words: "FGC LAT MODE OFF", held: "2", page: 153, when: (plane) => on(plane.lateralOff) },
    { words: "FGC VERT MODE OFF", held: "2", page: 153, when: (plane) => on(plane.verticalOff) },
    { words: "YD OFF", held: "2", page: 153, when: (plane) => on(plane.yawOff) },
    { words: "EL TRIM FAIL", held: "2", page: 153, when: (plane) => on(plane.trimFail) },
    { words: "EL MISTRIM NOSE UP", held: "2", page: 153, when: (plane) => plane.pitchMistrim > 0.5 },
    { words: "EL MISTRIM NOSE DN", held: "2", page: 153, when: (plane) => plane.pitchMistrim < -0.5 },
    { words: "AIL MISTRIM", held: "", page: 648, when: (plane) => Math.abs(plane.rollMistrim) > 0.5 },
    { words: "ELEV DISC LOAD HI", held: "23", page: 153, when: (plane) => on(plane.loadHigh) },
    { words: "AP/YD OFF-FD FAIL", held: "", page: 155, when: (plane) => on(plane.allGone) },
    // take-off configuration, PDF page 682: judged by the systems (systems/core/src/warnings/configuration.rs)
    { words: "FLAPS", held: "23", page: 328, when: (plane) => on(plane.wrongFlaps) },
    { words: "ELEV TRIM", held: "23", page: 652, when: (plane) => on(plane.wrongTrim) },
    { words: "PROP SPEED", held: "23", page: 657, when: (plane) => on(plane.wrongProps) },
    { words: "P-BRK ON", held: "23", page: 708, when: (plane) => on(plane.wrongBrake) },
    // flight controls
    {
      words: "FLAP OVERSPEED",
      held: "",
      page: 328,
      when: (plane) => plane.speed > (flap(plane) > 21 ? 160 : flap(plane) > 13 ? 180 : flap(plane) > 1 ? 200 : 999)
    },
    { words: "RUDDER LIMITED", held: "", page: 329, when: (plane) => limiter(plane, "RUDDER LIMITED") },
    // with the button pressed out too
    {
      words: "RUDDER NOT LIMITED",
      held: "23",
      page: 330,
      when: (plane) => limiter(plane, "RUDDER NOT LIMITED") || on(plane.rudderFree) && plane.speed > BOLT.in
    },
    { words: "RUDDER LIMIT FAIL", held: "", page: 652, when: (plane) => limiter(plane, "RUDDER LIMIT FAIL") },
    // fuel: most of it is judged by our fuel system, its waiting times too (systems/core/src/fuel/signals.rs)
    { words: "# FUEL LEVEL LOW", each: "LR", held: "123", page: 375, when: (_plane, one) => on(one.fuelLow) },
    { words: "# FUEL LOW FAIL", each: "LR", held: "123", page: 375, when: (_plane, one) => on(one.lowFail) },
    { words: "# FEED TANK LOW", each: "LR", held: "23", page: 374, when: (_plane, one) => one.feeder < LOW_FEED },
    { words: "# FUEL QTY FAIL", each: "LR", held: "123", page: 375, when: (_plane, one) => on(one.fuelFail) },
    { words: "# FUEL CONTAMIN", each: "LR", held: "123", page: 374, when: (_plane, one) => on(one.dirty) },
    {
      words: "# FUEL PRSS LOW",
      each: "LR",
      held: "1",
      page: 375,
      // not with the lever on FUEL OFF: estimate
      when: (_plane, one) => one.feed < 5 && one.condition >= 10
    },
    {
      words: "# FUEL SOV CLSD",
      each: "LR",
      held: "12",
      page: 376,
      wait: 5,
      when: (_plane, one) => !on(one.valve)
    },
    { words: "# FUEL SOV FAIL", each: "LR", held: "12", page: 376, when: (_plane, one) => on(one.valveFail) },
    { words: "# FUEL TRANSFER", each: "LR", held: "2", page: 376, when: (_plane, one) => on(one.transfer) },
    { words: "FUEL ASYM", held: "23", page: 373, when: (_plane, one, other) => Math.abs(one.fuel - other.fuel) > 210 },
    { words: "FUEL JETPMP FAIL", held: "123", page: 373, when: either((one) => on(one.jetFail)) },
    {
      words: "FUEL JETPMP ON",
      held: "23",
      page: 373,
      when: either((one) => on(one.jetAcross) || on(one.jetStays))
    },
    { words: "FUEL ELPMP FAIL", held: "23", page: 373, when: either((one) => on(one.pumpFail)) },
    {
      words: "FUEL ELPMP ON",
      held: "23",
      page: 373,
      when: either((one) => on(one.pumpAcross) || on(one.pumpStays))
    },
    { words: "FUEL XFEED PMP", held: "23", page: 374, when: either((one) => on(one.jetAcross) || on(one.pumpAcross)) },
    { words: "FUEL XFEED FAIL", held: "2", page: 374, when: (plane) => on(plane.crossFail) },
    { words: "FUEL TANK TEMP", held: "23", page: 374, when: either((one) => beyond2(one.tankHeat, TANK_HEAT)) },
    {
      words: "FUEL FEED TEMP",
      held: "23",
      page: 373,
      // behind a cold heater no news: estimate
      when: either((one) => running3(one) && beyond2(one.feedHeat, FEED_HEAT))
    },
    { words: "FUEL FILT BYPASS", held: "23", page: 373, when: either((one) => on(one.filter) || on(one.lpFilter)) },
    { words: "FUEL CONN VLV OPEN", held: "23", page: 373, when: (plane) => on(plane.connected) },
    // electrics
    {
      words: "# DC GEN FAIL",
      each: "LR",
      held: "123",
      page: 240,
      when: (_plane, one) => on(one.generatorFail)
    },
    { words: "# DC GEN OVHT", each: "LR", held: "23", page: 241, when: (_plane, one) => on(one.generatorHot) },
    { words: "# ALT FAIL", each: "LR", held: "123", page: 240, when: (_plane, one) => on(one.alternatorFail) },
    { words: "# AC VOLT FAIL", each: "LR", held: "23", page: 240, when: (_plane, one) => one.phaseVolts < ALTERNATING },
    { words: "BATT # FAIL", each: "12", held: "23", page: 239, when: (_plane, one) => on(one.batteryFail) },
    { words: "DC BUS # FAIL", each: "12", held: "12", page: 239, when: (_plane, one) => one.busVolts < DIRECT },
    { words: "ESS BUS FAIL", held: "12", page: 239, when: (plane) => plane.essentialVolts < DIRECT },
    { words: "INV # FAIL", each: "12", held: "12", page: 239, when: (_plane, one) => !on(one.inverter) },
    {
      words: "INV BUS # FAIL",
      each: "12",
      held: "12",
      page: 240,
      when: (_plane, one) => one.inverterVolts < ALTERNATING
    },
    { words: "NON-ESS # FAIL", each: "12", held: "12", page: 241, when: (_plane, one) => one.extraVolts < DIRECT },
    // its self test shows it too, page 897; when it is held back is an estimate
    { words: "GPWS FAIL", held: "23", page: 656, when: (plane) => on(plane.groundFail) },
    ...APU_CAUTIONS,
    ...HYDRAULIC_CAUTIONS,
    ...AIR_CAUTIONS,
    ...AVIONICS_CAUTIONS,
    ...SMOKE_CAUTIONS,
    ...CONTROLS_CAUTIONS,
    // a broken switch; an open door lights DOORS on the red panel, in flight too
    { words: "DOOR SWITCH FAIL", held: "123", page: 77, when: (plane) => failed(plane.doorSwitch) }
  ];

  // src/eicas/alerts.ts
  var ROWS = 14;
  var FLASHES = 5;
  var CROSSED = { rows: [], above: 0, below: 0, crossed: true };
  var LINES = [["amber", CAUTIONS], ["cyan", ADVISORIES]].reduce(
    (all2, [level2, table]) => all2.concat(...table.map((message) => message.each === "12" ? [{ message, level: level2, part: 0 }, { message, level: level2, part: 1 }] : [{ message, level: level2 }])),
    []
  );
  var wording = ({ message, part }, sides3) => message.words.replace("#", part !== void 0 ? String(part + 1) : ["", "L", "R", "L-R"][sides3]);
  var ENTRIES = LINES.map((line2) => __spreadProps(__spreadValues({}, line2), { kept: [1, 2].map((sides3) => holding(wording(line2, sides3))) }));
  function cause({ message, part }, plane) {
    const [left5, right3] = plane.sides, one = (i) => message.when(plane, i ? right3 : left5, i ? left5 : right3, i);
    if (part !== void 0) return one(part) ? 1 : 0;
    return (one(0) ? 1 : 0) + (message.each && one(1) ? 2 : 0);
  }
  var away = ({ kept }, plane) => (kept[0](plane) ? 1 : 0) + (kept[1](plane) ? 2 : 0);
  var SECOND = 12;
  var EACH2 = 4;
  var BITS = 4096;
  function packed(codes) {
    const part = (from) => [3, 2, 1, 0].reduce((sum, i) => {
      var _a;
      return sum * BITS + ((_a = codes[from * EACH2 + i]) != null ? _a : 0);
    }, 0);
    return [part(0), part(1), part(2)];
  }
  function unpacked(parts) {
    const rows = [];
    for (const part of parts) {
      for (let i = 0, rest = Math.max(0, Math.round(part)); i < EACH2; i++, rest = Math.floor(rest / BITS)) {
        const code3 = rest % BITS, entry = ENTRIES[Math.floor(code3 / 4) - 1];
        if (entry) rows.push({ text: wording(entry, code3 % 4), colour: entry.level });
      }
    }
    return rows;
  }
  var Alerts = class {
    constructor() {
      this.found = ENTRIES.map(() => ({ sides: 0, born: 0, new: false, since: Infinity, until: -1 }));
      this.clock = 0;
      this.from = 0;
    }
    /** `acknowledged`: the master caution button was pressed; `clicks`: the knob was turned; `free`: stopped engines and
     * dead buses keep nothing away. `fresh` in the answer: an amber message has come, `amber`: there is one, `answered`:
     * the newest that the button has acknowledged, `second`: what the other warning computer has, `apart`: the two do not
     * have the same. Then it is the first that has lost its cautions, an estimate: the handbook, PDF page 272, only says
     * that one of them shows more. Both warn, so the master caution comes all the same. */
    step(plane, acknowledged, clicks, seconds, free2 = false) {
      const now = this.clock += seconds;
      let fresh = false, news = false;
      const answered = acknowledged ? this.list().find((one) => one.seen.new && one.entry.level === "amber") : void 0;
      ENTRIES.forEach((entry, i) => {
        const seen2 = this.found[i], { wait = 0, stay = 0, held: held2 } = entry.message;
        const kept = free2 ? 0 : away(entry, plane);
        let sides3 = cause(entry, plane) & ~kept;
        seen2.since = sides3 ? Math.min(seen2.since, now) : Infinity;
        if (sides3 && now - seen2.since < wait) sides3 = seen2.sides;
        if (sides3) seen2.until = now + stay;
        else if (seen2.sides && now < seen2.until) sides3 = seen2.sides & ~kept;
        const added = sides3 & ~seen2.sides;
        if (added && plane.phases.some((on6, phase) => on6 && held2.includes(String(phase + 1)))) sides3 &= seen2.sides;
        else if (added) {
          Object.assign(seen2, { born: now, new: true });
          news = true;
          if (entry.level === "amber") fresh = true;
        }
        seen2.sides = sides3;
        if (!sides3 || acknowledged || entry.level === "cyan" && now - seen2.born > FLASHES) seen2.new = false;
      });
      const known = this.list(), amber2 = known.some((one) => one.entry.level === "amber"), apart3 = amber2 && plane.deaf;
      const shown4 = apart3 ? known.filter((one) => one.entry.level !== "amber") : known;
      const locked = shown4.some((one) => one.seen.new && one.entry.level === "amber");
      this.from = news || locked ? 0 : clamp(this.from + clicks, 0, Math.max(0, shown4.length + 1 - ROWS));
      return {
        fresh,
        amber: amber2,
        window: this.window(shown4),
        answered: answered && wording(answered.entry, answered.seen.sides),
        apart: apart3,
        second: packed(known.slice(0, SECOND).map(({ i, seen: seen2 }) => (i + 1) * 4 + seen2.sides))
      };
    }
    /** Amber over cyan, the newest of each on top. */
    list() {
      return ENTRIES.map((entry, i) => ({ entry, seen: this.found[i], i })).filter((one) => one.seen.sides).sort((a, b) => Number(a.entry.level === "cyan") - Number(b.entry.level === "cyan") || b.seen.born - a.seen.born || a.i - b.i);
    }
    window(shown4) {
      const dark2 = this.clock % 1.5 < 0.5;
      const rows = shown4.map(({ entry, seen: seen2 }) => ({ text: seen2.new && dark2 ? "" : wording(entry, seen2.sides), colour: entry.level }));
      rows.push({ text: "END", colour: "white" });
      return {
        rows: rows.slice(this.from, this.from + ROWS),
        above: this.from,
        below: Math.max(0, shown4.length - this.from - ROWS)
      };
    }
  };

  // src/eicas/draw-engines.ts
  var ACROSS = [122, 354];
  var DOWN = [109, 256, 403, 550];
  var RADIUS = 63;
  var MIDDLE = 238;
  function gauge(pen, x, y, seen2) {
    var _a;
    for (const { from, to, colour: colour2, thick: thick2 } of seen2.ranges) {
      pen.arc(x, y, RADIUS, from, to, { colour: colour2 });
      if (thick2) pen.arc(x, y, RADIUS - 5, from, to, { colour: colour2, width: 5 });
    }
    for (const { at, colour: colour2, through } of seen2.marks) {
      pen.line([polar(x, y, at, RADIUS - (through ? 8 : 0)), polar(x, y, at, RADIUS + 8)], { colour: colour2 });
    }
    for (const { at, colour: colour2, filled: filled2 } of (_a = seen2.syncs) != null ? _a : []) {
      pen.shape(
        [polar(x, y, at, RADIUS - 3), polar(x, y, at - 6, RADIUS - 15), polar(x, y, at + 6, RADIUS - 15)],
        { colour: colour2, width: 2, fill: filled2 ? colour2 : void 0 }
      );
    }
    if (seen2.bug !== void 0) {
      pen.shape([
        polar(x, y, seen2.bug, RADIUS + 3),
        polar(x, y, seen2.bug - 6, RADIUS + 14),
        polar(x, y, seen2.bug + 6, RADIUS + 14)
      ], { colour: "green", fill: "green", width: 1 });
    }
    if (seen2.pointer !== void 0) {
      pen.line([[x, y], polar(x, y, seen2.pointer, RADIUS - 5)], { colour: seen2.colour, width: 4 });
    }
    pen.box(x - 80, y - RADIUS - 14, 75, 27, { colour: "cyan", fill: "black", width: 2.5 });
    pen.text(seen2.figure, x - 11, y - RADIUS - 0.5, { size: 17, align: "right", colour: seen2.colour });
  }
  function framed(pen, words3, x, y, wide, colour2, full = false) {
    pen.box(x - wide / 2, y - 13, wide, 26, { colour: colour2, width: 2.5, fill: full ? colour2 : "black" });
    pen.text(words3, x, y, { size: 16, colour: full ? "black" : colour2 });
  }
  var under = (pen, x, y, colour2) => pen.shape([[x, y + 4], [x - 8, y + 17], [x + 8, y + 17]], { colour: colour2, fill: colour2, width: 1 });
  var LONG2 = 132;
  var along = (x, value3, { low, high: high2 }) => x + (value3 - low) / (high2 - low) * LONG2;
  var thick = (pen, x, y, ends, { from, to, colour: colour2 }) => pen.box(along(x, from, ends), y - 9, along(x, to, ends) - along(x, from, ends), 9, { colour: colour2, fill: colour2 });
  function oilHeat2(pen, x, y, { at, colour: colour2, band: band3 }) {
    const { cold, warm, hot: hot2 } = OIL_HEAT, place2 = (value3) => along(x, value3, OIL_HEAT);
    pen.line([[x, y - 11], [x, y], [place2(cold), y]], { colour: "amber" });
    pen.line([[place2(warm), y], [place2(hot2), y]], { colour: "amber" });
    pen.line([[place2(hot2), y], [x + LONG2, y], [x + LONG2, y - 11]], { colour: "red" });
    pen.box(place2(cold), y - 10, place2(warm) - place2(cold), 10);
    if (band3) thick(pen, x, y, OIL_HEAT, band3);
    if (at !== void 0) under(pen, x + at * LONG2, y, colour2);
  }
  function oilPress2(pen, x, y, { at, colour: colour2, band: band3 }) {
    const { least, good: good2, much } = OIL_PRESS, place2 = (value3) => along(x, value3, OIL_PRESS);
    pen.line([[x, y], [place2(least), y]], { colour: "red" });
    pen.line([[place2(least), y], [x + LONG2, y], [x + LONG2, y - 11]]);
    pen.box(place2(good2), y - 10, place2(much) - place2(good2), 10);
    if (band3) thick(pen, x, y, OIL_PRESS, band3);
    if (at !== void 0) under(pen, x + at * LONG2, y, colour2);
  }
  function doubts(pen, x, inward, box3, { doubts: found2 }) {
    const ask2 = (at, y, size) => pen.text("?", at, y, { size, colour: "amber" });
    ["tq", "np", "itt", "nh"].forEach((key, i) => {
      if (found2.some((one) => one === key)) ask2(x, DOWN[i], 34);
    });
    if (found2.includes("oilHeat")) ask2(MIDDLE - inward * 41, 638, 20);
    if (found2.includes("oilPress")) ask2(MIDDLE - inward * 41, 676, 20);
    if (found2.includes("fuel")) ask2(box3 - 31, 746.5, 17);
  }
  function engine2(pen, x, inward, seen2) {
    seen2.gauges.forEach((one, i) => gauge(pen, x, DOWN[i], one));
    const near = MIDDLE - inward * 25;
    if (seen2.beta) framed(pen, "B", near, DOWN[1] + 30, 24, "cyan");
    if (seen2.igniting) framed(pen, "IGN", MIDDLE - inward * 26, DOWN[2] + 30, 46, "cyan");
    if (seen2.low) framed(pen, "NL", near, DOWN[3] + 34, 38, seen2.low, true);
    const left5 = x - 66;
    oilHeat2(pen, left5, 642, seen2.oilHeat);
    oilPress2(pen, left5, 680, seen2.oilPress);
    const box3 = MIDDLE - inward * 98;
    pen.box(box3 - 40, 706, 80, 27, { colour: "cyan", width: 2.5 });
    pen.box(box3 - 40, 733, 80, 27, { colour: "cyan", width: 2.5 });
    pen.text(seen2.flow, box3 + 32, 719.5, { size: 17, align: "right", colour: seen2.flowColour });
    pen.text(seen2.fuel, box3 + 32, 746.5, { size: 17, align: "right", colour: seen2.fuelColour });
    doubts(pen, x, inward, box3, seen2);
  }
  function drawEngines(pen, { sides: sides3, sync }, rating2) {
    engine2(pen, ACROSS[0], 1, sides3[0]);
    engine2(pen, ACROSS[1], -1, sides3[1]);
    ["TQ", "NP", "ITT", "NH"].forEach((word3, i) => pen.text(word3, MIDDLE, DOWN[i] + (i ? 0 : 6), { size: 18 }));
    if (rating2) framed(pen, rating2, MIDDLE, DOWN[0] - 25, 58, "cyan");
    if (sync) framed(pen, "SYNC", MIDDLE, DOWN[1] - 30, 66, "cyan");
    pen.text("OIL\nTEMP", MIDDLE, 629, { size: 13.5 });
    pen.text("OIL\nPRSS", MIDDLE, 670, { size: 13.5 });
    pen.text("FF KG/HR", MIDDLE, 719.5, { size: 16 });
    pen.text("FQ   KG", MIDDLE, 746.5, { size: 16 });
  }

  // src/eicas/flight.ts
  var PITCH = { low: -TAB.down, high: TAB.up, from: 4.5, to: 10.5 };
  var DETENTS = [0, 12, 20, 32];
  var Cabin = class {
    step(plane, seconds) {
      if (told2(plane)) return plane.cabinHeat;
      const blown = plane.sides.some((one) => one.nh > 64 && on(one.bleed) && !on(one.packOff));
      const wanted = blown ? 18 + clamp(plane.cabinKnob, 0, 100) * 0.12 : clamp(plane.outside, -40, 50);
      this.heat = this.heat === void 0 ? wanted : follow(this.heat, wanted, seconds, blown ? 300 : 1800);
      return this.heat;
    }
  };
  var NOTHING2 = {
    cabin: {
      altitude: "-----",
      climbs: true,
      rate: "----",
      heat: "--",
      colour: "amber",
      heights: "amber",
      rates: "amber"
    },
    trims: { band: false, colour: "white", doubt: false },
    flaps: { angles: [], colours: ["amber", "amber"] }
  };
  function flight(plane, heat3, takeoff2, takeoffFlaps, doubt = false) {
    if (!plane.acquired.includes(true)) return NOTHING2;
    const cabin3 = cabinOf(plane), rate = clamp(nearest(cabin3.rate, 50), -9950, 9950);
    const told4 = (signal2, value3) => on(signal2) ? value3 : void 0;
    const parted = on(plane.tabsApart);
    const [elevator, right3] = [parted ? plane.tab1 : tab(plane.elevatorTrim), plane.tab2].map((it) => clamp(it, PITCH.low, PITCH.high));
    const band3 = takeoff2 && Math.abs(plane.flapLeft - takeoffFlaps) < 1;
    const asked = DETENTS[clamp(Math.round(plane.flapLever), 0, 3)];
    const angles = [plane.flapLeft, plane.flapRight].map((it) => clamp(it, 0, 32));
    const colours = angles.map((it) => takeoff2 && Math.abs(it - takeoffFlaps) > 0.5 ? "amber" : "cyan");
    return {
      cabin: __spreadValues({
        altitude: String(clamp(nearest(cabin3.altitude, 50), -1e3, 25e3) || 0),
        climbs: rate >= 0,
        rate: String(Math.abs(rate)),
        heat: heat3.toFixed(0),
        colour: "white"
      }, cabinColours(cabin3.altitude, cabin3.rate)),
      trims: {
        aileron: told4(plane.aileronSignal, clamp(plane.aileronTrim / 100, -1, 1)),
        rudder: told4(plane.rudderSignal, clamp(plane.rudderTrim / 100, -1, 1)),
        arrow: Math.abs(plane.rollMistrim) > 0.5 ? plane.rollMistrim > 0 ? 1 : -1 : void 0,
        elevator: told4(plane.elevatorSignal1, elevator),
        band: band3,
        // the left tab's
        right: parted ? told4(plane.elevatorSignal2, right3) : void 0,
        colour: parted ? "amber" : band3 && elevator >= PITCH.from && elevator <= PITCH.to ? "green" : "white",
        doubt
      },
      flaps: {
        angles: [angles[0], angles[1]],
        colours: [colours[0], colours[1]],
        asked: angles.some((it) => Math.abs(it - asked) > 0.5) ? asked : void 0
      }
    };
  }

  // src/eicas/draw-flight.ts
  var LEFT = 440;
  var RIGHT = 722;
  var FOOT = 770;
  function cabin(pen, { altitude, climbs, rate, heat: heat3, colour: colour2, heights: heights2, rates: rates2 }) {
    const box3 = { colour: "cyan", width: 2.5 }, right3 = { size: 17, align: "right", colour: colour2 };
    pen.text("CABIN", 452, 441, { size: 17, align: "left" });
    pen.box(462, 456, 44, 26, box3);
    pen.text(heat3, 499, 469, right3);
    pen.text("\xB0C", 511, 469, { size: 17, align: "left" });
    pen.box(570, 428, 92, 27, box3);
    pen.box(570, 455, 92, 27, box3);
    pen.text(altitude, 654, 441.5, __spreadProps(__spreadValues({}, right3), { colour: heights2 }));
    if (colour2 === "white") pen.text(climbs ? "\u2191" : "\u2193", 576, 468.5, { size: 17, align: "left", colour: rates2 });
    pen.text(rate, 654, 468.5, __spreadProps(__spreadValues({}, right3), { colour: rates2 }));
    pen.text("FT", 670, 441.5, { size: 17, align: "left" });
    pen.text("FPM", 670, 468.5, { size: 17, align: "left" });
  }
  var ARC = { x: 530, y: 616, far: 86, near: 76, half: 60 };
  var FLAT = { half: 82, y: 634, high: 10 };
  var UP = { x: 652, wide: 11, top: 512, foot: 660 };
  function trims(pen, { aileron, rudder, elevator, band: band3, colour: colour2, doubt, right: right3, arrow }) {
    const thin = { width: 2.5 }, { x, y, far: far2, near, half: half2 } = ARC;
    const spoke = (at, more) => pen.line([polar(x, y, at, near - more), polar(x, y, at, far2 + more)], thin);
    pen.arc(x, y, far2, -half2, half2, thin);
    pen.arc(x, y, near, -half2, half2, thin);
    for (let part = -4; part <= 4; part++) {
      const long2 = part % 4 === 0;
      spoke(part * half2 / 4, long2 ? 4 : 0);
      const across = x + part * FLAT.half / 4, more = long2 ? 5 : 0;
      pen.line([[across, FLAT.y - FLAT.high - more], [across, FLAT.y + more]], thin);
    }
    if (aileron !== void 0) {
      const at = aileron * half2;
      pen.shape(
        [polar(x, y, at, near - 3), polar(x, y, at - 9, near - 22), polar(x, y, at + 9, near - 22)],
        { fill: "white", width: 1 }
      );
    }
    if (arrow !== void 0) {
      const at = (degrees2, far3) => polar(x, y, arrow * degrees2, far3);
      pen.line([at(8, near - 30), at(21, near - 31), at(34, near - 30)], { colour: "green", width: 3 });
      pen.shape([at(44, near - 31), at(32, near - 22), at(32, near - 38)], { fill: "green", colour: "green", width: 1 });
    }
    for (const row2 of [FLAT.y, FLAT.y - FLAT.high]) pen.line([[x - FLAT.half, row2], [x + FLAT.half, row2]], thin);
    if (rudder !== void 0) {
      const under2 = x + rudder * FLAT.half;
      pen.shape([[under2, FLAT.y + 3], [under2 - 10, FLAT.y + 20], [under2 + 10, FLAT.y + 20]], { fill: "white", width: 1 });
    }
    const height2 = (value3) => UP.foot - (value3 - PITCH.low) / (PITCH.high - PITCH.low) * (UP.foot - UP.top);
    if (band3) {
      pen.box(UP.x, height2(PITCH.to), UP.wide, height2(PITCH.from) - height2(PITCH.to), { fill: "green", bare: true });
    }
    pen.box(UP.x, UP.top, UP.wide, UP.foot - UP.top, thin);
    for (const mark2 of [-3.75, 0, 3.75, 7.5, 11.25]) {
      const more = mark2 ? 0 : 6;
      pen.line([[UP.x - more, height2(mark2)], [UP.x + UP.wide + more, height2(mark2)]], thin);
    }
    for (const end of [UP.top, UP.foot]) pen.line([[UP.x - 5, end], [UP.x + UP.wide + 5, end]], thin);
    if (elevator !== void 0) {
      const here = height2(elevator);
      pen.shape([[UP.x - 3, here], [UP.x - 20, here - 9], [UP.x - 20, here + 9]], { fill: colour2, colour: colour2, width: 1 });
      if (doubt) pen.text("?", UP.x - 32, here, { size: 20, colour: "amber" });
    }
    if (right3 !== void 0) {
      const [at, here] = [UP.x + UP.wide, height2(right3)];
      pen.shape([[at + 3, here], [at + 20, here - 9], [at + 20, here + 9]], { fill: colour2, colour: colour2, width: 1 });
    }
    pen.text("NU", 697, UP.top + 8, { size: 17 });
    pen.text("ND", 697, UP.foot - 8, { size: 17 });
  }
  var ZERO = 698;
  var DEEP = 1.75;
  var CENTRE = 581;
  function flaps(pen, { angles, colours, asked }) {
    [0, 1].forEach((i) => {
      const angle2 = angles[i];
      const way2 = i ? 1 : -1, inner = CENTRE + way2 * 17, outer = CENTRE + way2 * 47, deep = ZERO + (angle2 != null ? angle2 : 0) * DEEP;
      const place2 = [[inner, ZERO], [outer, ZERO], [outer, deep], [inner, deep]];
      if (angle2 !== void 0 && angle2 > 0.3) pen.shape(place2, { colour: colours[i], fill: colours[i], width: 1 });
      const box3 = CENTRE + way2 * 100;
      pen.box(box3 - 23, 737, 46, 26, { colour: "cyan", width: 2.5 });
      const colour2 = colours[i] === "amber" ? "amber" : "white";
      pen.text(angle2 === void 0 ? "--" : Math.round(angle2), box3 + 16, 750, { size: 17, align: "right", colour: colour2 });
      pen.text("\xB0", box3 + 28, 750, { size: 17, align: "left" });
    });
    for (const mark2 of DETENTS.slice(1)) {
      pen.line([[CENTRE - 9, ZERO + mark2 * DEEP], [CENTRE + 9, ZERO + mark2 * DEEP]]);
    }
    pen.line([[454, ZERO], [708, ZERO]], { width: 5 });
    if (asked !== void 0) {
      pen.line([[CENTRE - 52, ZERO + asked * DEEP], [CENTRE + 52, ZERO + asked * DEEP]], { colour: "amber", width: 4 });
    }
  }
  function drawFlight(pen, seen2) {
    const line2 = { colour: "cyan", width: 3 };
    pen.line([[LEFT, 26], [LEFT, FOOT]], line2);
    pen.line([[36, FOOT], [RIGHT, FOOT]], line2);
    pen.line([[LEFT, 420], [RIGHT, 420]], line2);
    pen.line([[LEFT, 490], [RIGHT, 490]], line2);
    cabin(pen, seen2.cabin);
    trims(pen, seen2.trims);
    flaps(pen, seen2.flaps);
  }

  // src/eicas/draw-words.ts
  function drawMessages(pen, { rows, above, below, crossed: empty }) {
    if (empty) crossed(pen, 446, 28, 270, 386, "amber");
    rows.forEach(({ text: text2, colour: colour2 }, i) => {
      if (text2 === "END") pen.text(text2, 581, 34 + i * 26, { size: 18 });
      else if (text2) pen.text(text2, 451, 34 + i * 26, { size: 18, align: "left", colour: colour2 });
    });
    const count2 = (sign, many, x) => many && pen.text(sign + String(many).padStart(2, "0") + sign, x, 401, { size: 18 });
    count2("\u2191", above, 530);
    count2("\u2193", below, 632);
  }
  var KEYS3 = [55, 165, 260, 360, 455, 550];
  var KNOB = 690;
  var ROW = 819;
  var NEXT = 844;
  function drawMenu(pen, { title: title2, words: words3, knob, torque: torque2 }) {
    const small = { size: 16.5, narrow: 0.92 };
    pen.text(title2, 360 - (torque2 ? 40 : 0), 790, { size: 17 });
    for (const { key, words: name, value: value3, mark: mark2 } of words3) {
      const x = KEYS3[key], high2 = value3 === void 0 && !name.includes("\n") ? 26 : 51, full = mark2 === "full";
      const frame = full ? { colour: "white", fill: "white" } : { colour: "cyan" };
      if (mark2) pen.box(x - 44, ROW - 13, 88, high2, __spreadProps(__spreadValues({}, frame), { width: 2.5 }));
      pen.text(name, x, ROW, __spreadProps(__spreadValues({}, small), { colour: full ? "black" : "white" }));
      if (value3 !== void 0) pen.text(value3, x, NEXT, small);
    }
    if (torque2) {
      const { left: left5, right: right3, manual, byHand } = torque2;
      pen.text("AUT-TQ-MAN", 502, 790, { size: 14 });
      if (!byHand) pen.box(KEYS3[4] - 44, ROW - 13, 88, 51, { colour: "cyan", width: 2.5 });
      pen.text(`L${left5.padStart(6)}
R${right3.padStart(6)}`, KEYS3[4], ROW, { size: 16.5, narrow: 0.8 });
      if (manual !== void 0) {
        if (byHand) pen.box(KEYS3[5] - 42, ROW - 13, 84, 26, { colour: "cyan", width: 2.5 });
        pen.text(manual, KEYS3[5], ROW, small);
      }
    }
    pen.text(knob, KNOB, 806, { size: 18 });
  }

  // src/kit/torque.ts
  var ROWS2 = [
    [0, 25, [100, 95.3, 90.6, 86.4, 82.2, 78.3]],
    [2e3, 20, [98.1, 93, 87.9, 83.5, 79.3, 75.6, 71.9]],
    [4e3, 15, [95.8, 90.6, 85.3, 80.7, 76.6, 72.9, 69.4]],
    [6e3, 5, [95.8, 91.7, 87.4, 82.7, 78.2, 74.1, 70.2, 66.8]],
    [8e3, -10, [98, 95, 91.9, 87.9, 84, 80, 75.9, 71.7, 67.7, 64.3]],
    [1e4, -20, [96.8, 93.7, 90.8, 87.9, 84.2, 80.4, 77, 73.7, 69.5, 65.3, 61.9, 58.5]],
    [12e3, -35, [97.4, 94.9, 92.3, 89.7, 86.9, 84, 80.6, 77, 73.7, 70.4, 66.9, 63.2, 59.7, 56.4]],
    [14e3, -45, [94.8, 92.3, 90, 87.6, 85.3, 82.8, 80.1, 77, 73.6, 70.3, 67.2, 64, 60.9, 57.6, 54.3]]
  ];
  var STEP = 5;
  var PACKS = 1.04;
  function between2(values, place2) {
    const i = Math.min(Math.max(Math.floor(place2), 0), values.length - 2);
    return values[i] + (values[i + 1] - values[i]) * (place2 - i);
  }
  function takeOffTorque(feet, celsius, packs = true) {
    const place2 = Math.min(Math.max(feet, 0), ROWS2[ROWS2.length - 1][0]) / (ROWS2[1][0] - ROWS2[0][0]);
    const all2 = between2(ROWS2.map(([, first, torques]) => between2(torques, (celsius - first) / STEP)), place2);
    return Math.min(all2 * (packs ? 1 : PACKS), 100);
  }

  // src/eicas/refs.ts
  var RATINGS = ["T/O", "CLB", "CRZ", "LDG", "SE"];
  var ratingNumber = (rating2) => rating2 ? RATINGS.indexOf(rating2) + 1 : 0;
  var ratingOf = (number4) => RATINGS[Math.round(number4) - 1];
  var TORQUES = { "T/O": 100, CLB: 85, CRZ: 85.5, LDG: 100, SE: 100 };
  var SPEEDS = {
    v1: 105,
    vr: 107,
    v2: 113,
    vcl: 180,
    vc: 237,
    vlrng: 195,
    vstd: 222,
    vflo: 140,
    vref: 115,
    vsec: 132
  };
  var SHOWN = {
    "T/O": ["v1", "vr", "v2"],
    CLB: ["vcl"],
    CRZ: ["vc", "vlrng"],
    LDG: ["vref", "vflo"],
    SE: ["vsec"]
  };
  var Refs = class {
    constructor() {
      /** After a go-around, until a part of the flight is chosen: VREF alone, with the flaps as they are. */
      this.missed = false;
      this.flapsNow = 0;
      this.flapsUp = 12;
      this.flapsDown = 20;
      this.speeds = __spreadValues({}, SPEEDS);
      /** The torque set by hand, and whether it is used instead of the computed one. */
      this.manual = __spreadValues({}, TORQUES);
      this.byHand = {};
      /** No sensor gives the temperature, so there is no computed torque: quick reference handbook, PDF page 297. */
      this.blind = false;
      /** What the sensors say: feet of pressure height, and Celsius. */
      this.sensed = [0, 15];
    }
    /** Where the torque bug stands. */
    get target() {
      if (!this.rating) return void 0;
      return this.byHand[this.rating] ? this.manual[this.rating] : this.computed(this.rating);
    }
    computed(rating2) {
      var _a;
      if (this.blind) return void 0;
      return rating2 === "T/O" || rating2 === "LDG" ? Math.round(takeOffTorque(this.sensed[0], (_a = this.celsius) != null ? _a : this.sensed[1]) * 10) / 10 : TORQUES[rating2];
    }
    /** What the other screens need of the chosen part of the flight, as [variable, number], 0 for none: the speeds for
     * the bugs of the flight displays, the flaps that belong to them, and the torque. FSC, the final segment's climb
     * speed, has no key of its own: that it is VSEC is an estimate. */
    told() {
      var _a;
      const { rating: rating2 } = this, flaps3 = this.missed ? this.flapsNow : rating2 === "T/O" ? this.flapsUp : rating2 === "LDG" ? this.flapsDown : 0;
      return [
        ...this.bugs(),
        ["L:DO328_VFSC", rating2 === "T/O" ? this.speeds.vsec : 0],
        ["L:DO328_REF_RATING", ratingNumber(rating2)],
        ["L:DO328_REF_FLAPS", flaps3],
        ["L:DO328_REF_TORQUE", (_a = this.target) != null ? _a : 0]
      ];
    }
    bugs() {
      const shown4 = this.rating ? SHOWN[this.rating] : [];
      const all2 = RATINGS.reduce((some, rating2) => [...some, ...SHOWN[rating2]], []);
      return all2.map((speed) => ["L:DO328_" + speed.toUpperCase(), shown4.includes(speed) && !(this.missed && speed === "vflo") ? this.speeds[speed] : 0]);
    }
    /** A go-around: what was chosen goes, VREF stays in view and the torque bug moves to the one of the landing. PDF page
     * 694. */
    goAround() {
      this.rating = "LDG";
      this.missed = true;
    }
    /** After a landing all of it is void (PDF page 692). */
    clear() {
      this.rating = this.celsius = void 0;
      this.missed = false;
      this.flapsUp = 12;
      this.flapsDown = 20;
      Object.assign(this.speeds, SPEEDS);
      Object.assign(this.manual, TORQUES);
      for (const rating2 of RATINGS) this.byHand[rating2] = false;
    }
    /** Turns a value by some clicks of the knob. The speeds keep their order: V1 up to VR up to V2, VC 5 kt over VSEC
     * and VFLO 3 kt over VREF. */
    turn(what, clicks, sensed3) {
      var _a, _b, _c;
      const { speeds } = this;
      if (what === "flapsUp") this.flapsUp = clicks > 0 ? 20 : clicks < 0 ? 12 : this.flapsUp;
      else if (what === "flapsDown") this.flapsDown = clicks > 0 ? 32 : clicks < 0 ? 20 : this.flapsDown;
      else if (what === "torque") {
        if (this.rating) this.manual[this.rating] = clamp(this.manual[this.rating] + clicks * 0.1, 0, 120);
      } else if (what === "celsius" || what === "fahrenheit") {
        const step = what === "celsius" ? clicks : clicks / 1.8;
        this.celsius = clamp(((_a = this.celsius) != null ? _a : Math.round(sensed3)) + step, -60, 60);
      } else {
        const least = {
          vr: speeds.v1,
          v2: speeds.vr,
          vc: speeds.vsec + 5,
          vflo: speeds.vref + 3
        };
        const most = {
          v1: speeds.vr,
          vr: speeds.v2,
          vsec: speeds.vc - 5,
          vref: speeds.vflo - 3
        };
        speeds[what] = clamp(speeds[what] + clicks, (_b = least[what]) != null ? _b : 60, (_c = most[what]) != null ? _c : 270);
      }
    }
  };

  // src/eicas/menus.ts
  var RATED = [
    { page: "T/O", rating: "T/O", words: "T/O" },
    { page: "CLIMB", rating: "CLB", words: "CLIMB" },
    { page: "CRUISE", rating: "CRZ", words: "CRUISE" },
    { page: "LANDG", rating: "LDG", words: "LANDG" },
    { page: "SINGLE ENGINE", rating: "SE", words: "SINGLE\nENGINE" }
  ];
  var VALUES = {
    "T/O": [["flapsUp", "FLAPS"], ["v1", "V1"], ["vr", "VR"], ["v2", "V2"]],
    "T/O TQ": [["celsius", "TEMP\xB0C"], ["fahrenheit", "TEMP\xB0F"]],
    CLIMB: [["vcl", "VCL"]],
    CRUISE: [["vc", "VC"], ["vlrng", "VLRNG"], ["vstd", "VSTD"]],
    LANDG: [["flapsDown", "FLAPS"], ["vflo", "VFLO"], ["vref", "VREF"]],
    "SINGLE ENGINE": [["vsec", "VSEC"]]
  };
  var TORQUED = ["T/O TQ", "CLIMB", "CRUISE", "LANDG", "SINGLE ENGINE"];
  var ABOVE = { COPY: "MAIN", AHRS: "MAIN", "REF DATA": "MAIN", "T/O TQ": "T/O" };
  var REST = 15;
  var Menus = class {
    constructor() {
      this.refs = new Refs();
      /** On photos of a parked aircraft the screen shows REF DATA. */
      this.page = "REF DATA";
      this.boxed = /* @__PURE__ */ new Set();
      this.quiet = 0;
      this.free = [false, false];
    }
    /** Presses are the numbers of the keys that went down. The answer is the clicks left for the messages. */
    step(presses, clicks, sensed3, seconds) {
      this.quiet += seconds;
      for (const key of presses) this.press(key);
      if (this.set && this.quiet > REST) this.set = void 0;
      if (!this.set || !clicks) return clicks;
      this.quiet = 0;
      this.refs.turn(this.set, clicks, sensed3);
      return 0;
    }
    /** After a landing the data are void and the menu starts again; a flight that is joined in the air is in cruise. */
    clear(rating2) {
      this.refs.clear();
      this.refs.rating = rating2;
      this.boxed.clear();
      this.open("REF DATA");
    }
    /** The go-around button: PDF page 694. */
    goAround() {
      this.refs.goAround();
      this.boxed.clear();
      this.open("REF DATA");
    }
    open(page) {
      this.page = page;
      this.set = void 0;
    }
    press(key) {
      var _a, _b, _c;
      const { page, refs } = this;
      if (key === 0) return this.open((_a = ABOVE[page]) != null ? _a : page === "MAIN" ? "MAIN" : "REF DATA");
      if (page === "MAIN") {
        const next = { 2: "REF DATA", 3: "COPY", 4: "AHRS" }[key];
        if (next) this.open(next);
      } else if (page === "REF DATA") {
        refs.rating = RATED[key - 1].rating;
        refs.missed = false;
        this.open(RATED[key - 1].page);
      } else if (page === "AHRS") {
        if (key !== 3) this.free[key > 3 ? 1 : 0] = key === 2 || key === 5;
      } else if (page === "COPY") {
        if (key === 2) this.copied = 1;
        if (key === 4) this.copied = 2;
      } else if (page === "T/O" && key === 5) this.open("T/O TQ");
      else if (TORQUED.includes(page) && key === 4) {
        this.byHand(false);
      } else if (TORQUED.includes(page) && key === 5 && page !== "CRUISE") {
        const again = this.set === "torque";
        this.byHand(true);
        if (!again) this.give("torque");
      } else {
        const value3 = (_c = (_b = VALUES[page]) == null ? void 0 : _b[key - 1]) == null ? void 0 : _c[0];
        if (!value3) return;
        if (this.boxed.delete(value3)) this.set = this.set === value3 ? void 0 : this.set;
        else {
          this.boxed.add(value3);
          this.give(value3);
        }
      }
    }
    give(value3) {
      this.set = value3;
      this.quiet = 0;
    }
    byHand(yes) {
      if (this.refs.rating) this.refs.byHand[this.refs.rating] = yes;
      this.set = void 0;
    }
    value(what, sensed3) {
      var _a;
      const { refs } = this, celsius = clamp((_a = refs.celsius) != null ? _a : sensed3, -99, 99);
      if (what === "flapsUp" || what === "flapsDown") return String(refs[what]);
      if (what === "celsius") return celsius.toFixed(0);
      if (what === "fahrenheit") return (celsius * 1.8 + 32).toFixed(0);
      return String(refs.speeds[what]);
    }
    look(sensed3) {
      var _a, _b, _c;
      const { page, refs } = this, knob = this.set ? "SET" : "MSG";
      const chosen2 = (key, words4, yes) => ({ key, words: words4, mark: yes ? "box" : void 0 });
      if (page === "MAIN") {
        const words4 = [{ key: 2, words: "REF\nDATA" }, { key: 3, words: "COPY" }, { key: 4, words: "AHRS" }];
        return { title: page, knob, words: words4 };
      }
      if (page === "REF DATA") {
        return { title: page, knob, words: RATED.map(({ words: words4, rating: rating2 }, i) => ({ key: i + 1, words: words4, mark: rating2 === refs.rating && !refs.missed ? "full" : void 0 })) };
      }
      if (page === "COPY") {
        const { copied } = this;
        return { title: page, knob, words: [chosen2(2, "1\u21922", copied === 1), chosen2(4, "2\u21921", copied === 2)] };
      }
      if (page === "AHRS") {
        const [one, two3] = this.free;
        const title2 = "AHRS1" + " ".repeat(16) + "AHRS2";
        return { title: title2, knob, words: [
          chosen2(1, "NORM", !one),
          chosen2(2, "DG\nSET", one),
          chosen2(4, "NORM", !two3),
          chosen2(5, "DG\nSET", two3)
        ] };
      }
      const words3 = ((_a = VALUES[page]) != null ? _a : []).map((row2, i) => row2 ? {
        key: i + 1,
        words: row2[1],
        value: this.value(row2[0], sensed3),
        mark: this.boxed.has(row2[0]) ? "box" : void 0
      } : { key: i + 1, words: "" });
      if (page === "T/O") words3.push({ key: 5, words: "T/O\nTQ" });
      if (!TORQUED.includes(page) || !refs.rating) return { title: page, knob, words: words3 };
      const auto = (_c = (_b = refs.computed(refs.rating)) == null ? void 0 : _b.toFixed(1)) != null ? _c : "---";
      return { title: page, knob, words: words3, torque: {
        left: auto,
        right: auto,
        byHand: Boolean(refs.byHand[refs.rating]),
        manual: page === "CRUISE" ? void 0 : refs.manual[refs.rating].toFixed(1)
      } };
    }
  };

  // src/eicas/samples.ts
  var RUNNING2 = __spreadProps(__spreadValues({
    tq: 82.3,
    np: 80.8,
    itt: 680,
    nh: 95.5,
    oilHeat: 82,
    oilPress: 60,
    flow: 727,
    fuel: 1873,
    feeder: 187,
    fuelShown: 0,
    fuelFail: 0,
    dirty: 0,
    fuelInexact: 0,
    fuelLow: 0,
    lowFail: 0,
    valveFail: 0,
    pumpFail: 0,
    pumpAcross: 0,
    jetFail: 0,
    jetAcross: 0,
    pumpStays: 0,
    jetStays: 0,
    transfer: 0,
    filter: 0,
    lpFilter: 0,
    tankHeat: -10,
    feedHeat: 30,
    feed: 20,
    blade: 35,
    sync: 1,
    igniting: 0,
    burning: 1,
    valve: 1,
    power: 78,
    pitot: 1,
    generatorFail: 0,
    generatorHot: 0,
    intake: 0,
    bleed: 1,
    pump: 0,
    condition: 76.7,
    alternatorFail: 0,
    alternatorOff: 0,
    batteryFail: 0,
    inverter: 1,
    busVolts: 28,
    extraVolts: 28,
    phaseVolts: 115,
    inverterVolts: 115
  }, SILENT_EACH), {
    packOff: 0,
    iceBleedOff: 0,
    horns: 0,
    propHeat: 1,
    ecuManual: 0,
    ecuFail: 0,
    propOilLow: 0
  });
  var STOPPED = {
    tq: 0,
    np: 0,
    itt: 22,
    nh: 0,
    oilHeat: 21,
    oilPress: 0,
    flow: 0,
    feed: 0,
    jetFail: 1,
    tankHeat: 18,
    feedHeat: 18,
    blade: 77,
    sync: 0,
    burning: 0,
    valve: 0,
    power: 0,
    generatorFail: 1,
    alternatorFail: 1,
    busVolts: 24.4,
    extraVolts: 0,
    phaseVolts: 0,
    pitot: 0,
    condition: 0
  };
  var CRUISE = __spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues({}, SILENT), {
    brake1: 20,
    brake2: 20
  }), SILENT_ONE), {
    key0: 0,
    key1: 0,
    key2: 0,
    key3: 0,
    key4: 0,
    key5: 0,
    knob: 50,
    around: 0,
    acknowledged: 0,
    ground: 0,
    speed: 215,
    height: 9e3,
    altitude: 2e4,
    outside: -24,
    cabinAltitude: 2e3,
    cabinRate: 0,
    cabinPressure: 6.6,
    cabinKnob: 50
  }), SIGNALLED), {
    aileronTrim: 0,
    rudderTrim: 8,
    elevatorTrim: 17,
    flapLeft: 0,
    flapRight: 0,
    flapLever: 0,
    gearLeft: 0,
    gearNose: 0,
    gearRight: 0,
    parkingBrake: 0,
    skidOff: 0,
    ice: 0,
    standbyPitot: 1,
    essentialVolts: 28,
    autofeather: 0,
    autofeatherButton: 1,
    autopilot: 1,
    yawDamper: 1,
    director: 1,
    guidanceFail: 0,
    tooFast: 0,
    powerMisfit: 0,
    servosOff: 0,
    dataFail: 0,
    headingOff: 0,
    lateralOff: 0,
    verticalOff: 0,
    yawOff: 0,
    trimFail: 0,
    loadHigh: 0,
    allGone: 0,
    invalid: 0,
    oneAttitude: 0,
    oneAirData: 0,
    selfTest: 0,
    wrongSource: 0,
    pitchMistrim: 0,
    rollMistrim: 0
  }), NO_APU), {
    door0: 0,
    door1: 0,
    door2: 0,
    beacon: 0,
    steeringOff: 0
  }), CONTROLLED), LIMITING), {
    doorSwitch: 0,
    crossFeed: 0,
    takeoffPhase: 0,
    wrongFlaps: 0,
    wrongTrim: 0,
    wrongProps: 0,
    wrongBrake: 0,
    wrongFeather: 0,
    crossFail: 0,
    connected: 0,
    hydMainOff: 0,
    hydStandby: 1,
    hydValve: 1,
    iceCycle: 1,
    iceSingle: 0,
    iceTest: 0,
    cabinManual: 0,
    crossBleed: 0,
    oxygenOff: 0,
    groundFail: 0,
    test1: 0,
    test2: 0
  }), NO_SMOKE), NO_REDS), {
    uninhibited: 0,
    maintained: 0
  }), WHOLE);
  var GROUND = {
    ground: 1,
    speed: 0,
    height: 0,
    altitude: 350,
    outside: 18,
    cabinAltitude: 350,
    cabinPressure: 0,
    rudderTrim: 0,
    elevatorTrim: 25,
    gearLeft: 100,
    gearNose: 100,
    gearRight: 100,
    autopilot: 0,
    yawDamper: 0,
    director: 0
  };
  var SAMPLES = {
    /** High up and without any trouble. */
    cruise: __spreadValues(__spreadValues({}, both(RUNNING2, { itt: 675, nh: 95.4, fuel: 1852 })), CRUISE),
    /** Parked on the batteries. */
    ground: __spreadProps(__spreadValues(__spreadValues(__spreadValues({}, both(__spreadValues(__spreadValues({}, RUNNING2), STOPPED))), CRUISE), GROUND), { parkingBrake: 1, standbyPitot: 0 }),
    /** Lined up for take-off, with T/O pressed on the menu. */
    takeoff: __spreadProps(__spreadValues(__spreadValues(__spreadValues({}, both(__spreadProps(__spreadValues({}, RUNNING2), { tq: 99.2, np: 99.9, itt: 742, nh: 98.6, flow: 1180, power: 95, condition: 100, sync: 0 }))), CRUISE), GROUND), {
      key1: 1,
      speed: 40,
      flapLeft: 12,
      flapRight: 12,
      flapLever: 1,
      elevatorTrim: 48,
      autofeather: 1
    }),
    /** The right engine has lost its oil and much else is wrong. */
    trouble: __spreadProps(__spreadValues(__spreadValues({}, both(__spreadProps(__spreadValues({}, RUNNING2), { tq: 104.6, itt: 812, nh: 99.1, fuel: 160, feeder: 160, fuelLow: 1, propHeat: 0, sync: 0 }), __spreadProps(__spreadValues({}, STOPPED), {
      np: 38.5,
      itt: 310,
      nh: 24.8,
      oilHeat: 119,
      oilPress: 12,
      fuel: 960,
      feeder: 187,
      fuelLow: 0,
      condition: 76.7,
      blade: 60,
      valve: 1,
      propHeat: 0,
      intake: 1,
      pitot: 0
    }))), CRUISE), {
      altitude: 9e3,
      height: 7e3,
      speed: 188,
      outside: -12,
      cabinAltitude: 5400,
      cabinRate: 450,
      ice: 4,
      iceCycle: 0,
      aileronTrim: -30,
      rudderTrim: 45,
      elevatorTrim: 33,
      flapLeft: 9,
      flapRight: 9,
      flapLever: 1,
      crossFeed: 1,
      hydStandby: 2,
      hydValve: 2,
      steeringOff: 1,
      oxygenOff: 1,
      sourceSg: 0,
      cabinManual: 1,
      autopilot: 0,
      rudderFree: 1,
      skidOff: 1
    }),
    /** The main hydraulic system has lost its oil. */
    leak: __spreadProps(__spreadValues(__spreadValues(__spreadValues({}, both(RUNNING2)), CRUISE), HEALTHY), {
      hydPsi: 2880,
      hydStandbyRuns: 3,
      hydMainRuns: 1,
      hydQtyLow: 1,
      hydRollOnly: 1,
      hydAccuLow: 1
    }),
    /** The avionics: the left engine's channels disagree, the right one's data are gone, and much else is broken. */
    avionics: __spreadProps(__spreadValues(__spreadValues({}, both(RUNNING2)), CRUISE), {
      engineApartFail1: 1,
      fuelApartFail1: 1,
      dauAFail2: 1,
      dauBFail2: 1,
      adcFail1: 1,
      ahrsMainFed1: 0,
      radarFail2: 1,
      controlFail2: 1,
      reversionFail: 1
    }),
    /** Both data acquisition units give nothing. */
    blind: __spreadProps(__spreadValues(__spreadValues({}, both(RUNNING2)), CRUISE), { dauAFed1: 0, dauAFed2: 0 }),
    /** The symbol generator that draws this screen has failed. */
    crossed: __spreadProps(__spreadValues(__spreadValues({}, both(RUNNING2)), CRUISE), { sgFail1: 1 })
  };

  // src/eicas/self_test.ts
  var SCREENS = 4;
  var END = { text: "END", colour: "white" };
  function tested(window, keys) {
    if (keys.includes(SCREENS)) {
      const rows = Array.from({ length: ROWS - 1 }, (_, i) => ({ text: "CAS TEST", colour: i < (ROWS - 1) / 2 ? "amber" : "cyan" }));
      return { window: { rows: [...rows, END], above: 0, below: 0 }, caution: true };
    }
    return { window, caution: false };
  }

  // src/eicas/eicas.ts
  var CLICK = 1;
  var CAUTION = "MASTER CAUTION ACTIVE";
  var ANSWERED = "MASTER CAUTION ACKNOWLEDGED";
  var CHIME = "L:DO328_NEW_CAUTION";
  function eicas(_side) {
    return display({
      width: 730,
      height: 895,
      rate: 12,
      sources: SOURCES,
      dimmer: "L:DO328_DIM_EICAS",
      samples: SAMPLES,
      power: ["ESS:A13 DISPLAY:A13", "supply"],
      start: () => ({
        told: {},
        around: void 0,
        clock: 0,
        begun: false,
        lit: false,
        past: new Past(),
        held: new Held(),
        marks: new Marks(),
        alerts: new Alerts(),
        calls: new Calls(),
        menus: new Menus(),
        cabin: new Cabin(),
        knob: new Turn(CLICK),
        answer: new Press(),
        keys: [0, 1, 2, 3, 4, 5].map(() => new Press())
      }),
      step(now, memory, seconds) {
        const { menus, held: held2 } = memory, plane = memory.past.look(now, seconds);
        memory.clock += seconds;
        if (!memory.begun && !plane.ground) menus.clear("CRZ");
        if (plane.landed) menus.clear();
        if (memory.around !== void 0 && now.around > memory.around && !plane.ground) menus.goAround();
        memory.around = now.around;
        memory.begun = true;
        const down3 = [now.key0, now.key1, now.key2, now.key3, now.key4, now.key5];
        const pressed = memory.keys.map((key, i) => key.pressed(down3[i]) ? i : -1).filter((i) => i >= 0);
        const turned2 = memory.knob.clicks(now.knob);
        const heard = works(now, "control", 1) || works(now, "control", 2);
        menus.refs.flapsNow = Math.round(now.flapLeft);
        menus.refs.blind = !tempered(now);
        menus.refs.sensed = [now.altitude, now.outside];
        const clicks = menus.step(heard ? pressed : [], heard ? turned2 : 0, now.outside, seconds);
        const answered = memory.answer.pressed(now.acknowledged);
        const { fresh, amber: waiting, window: messages, answered: message, second: second2, apart: apart3 } = plane.warned && plane.drawn ? memory.alerts.step(plane, answered, clicks, seconds, now.uninhibited > 0.5) : { fresh: false, amber: false, window: CROSSED, answered: void 0, second: packed([]), apart: false };
        const { window, caution } = tested(messages, [now.test1, now.test2]), amber2 = waiting || caution;
        const send = [];
        if (fresh) send.push([ANSWERED, "bool", 0], [CHIME, "number", 1]);
        if (fresh || amber2 !== memory.lit) send.push([CAUTION, "bool", amber2 ? 1 : 0]);
        memory.lit = amber2;
        const call = memory.calls.step(plane, message);
        if (call) send.push([CALL, "number", call]);
        const told4 = [
          ...menus.refs.told(),
          ["L:DO328_FWC_APART", Number(apart3)],
          ...second2.map((value3, i) => [`L:DO328_FWC2_${i + 1}`, value3])
        ];
        for (const [name, value3] of told4) {
          if (memory.told[name] !== value3) send.push([name, "number", value3]);
          memory.told[name] = value3;
        }
        const { rating: rating2, target, flapsUp } = menus.refs, takeoff2 = rating2 === "T/O" && plane.low;
        return {
          send,
          window,
          rating: rating2,
          drawn: plane.drawn,
          menu: menus.look(now.outside),
          engines: engines(plane, held2, memory.marks, seconds, memory.clock, target),
          flight: flight(
            plane,
            memory.cabin.step(plane, seconds),
            takeoff2,
            flapsUp,
            memory.marks.lit("trim", plane.trimDiffers, seconds)
          )
        };
      },
      draw(pen, { drawn, engines: engines2, rating: rating2, window, flight: flight2, menu }) {
        if (!drawn) {
          crossed(pen, 0, 0, 730, 895);
          return;
        }
        drawEngines(pen, engines2, rating2);
        drawMessages(pen, window);
        drawFlight(pen, flight2);
        drawMenu(pen, menu);
      }
    });
  }

  // src/pfd/panel.ts
  var CLICK2 = 1;
  var STEP2 = 10;
  var MINIMA = { DH: { low: 10, high: 2500, preset: 200 }, MDA: { low: 10, high: 16e3, preset: 1500 } };
  var BEARINGS = ["VOR", "ADF", "FMS", "OFF"];
  var Source = class {
    constructor(own11) {
      this.preview = false;
      this.vl = new Press();
      this.fms = new Press();
      this.own = own11;
      this.nav = own11;
    }
    /** Back to the own radio, as without a display controller. */
    rest() {
      this.nav = this.own;
      this.preview = false;
    }
    /** `takes`: the guidance has captured what is previewed, which is the source from now on: PDF page 166. */
    update(vl, fms4, takes = false) {
      if (takes && this.preview) {
        this.nav = this.own;
        this.preview = false;
      }
      if (this.fms.pressed(fms4)) {
        this.nav = "FMS";
        this.preview = false;
      }
      if (!this.vl.pressed(vl)) return;
      if (this.nav === "FMS" && !this.preview) this.preview = true;
      else {
        this.nav = this.nav === this.own ? 3 - this.own : this.own;
        this.preview = false;
      }
    }
  };
  var Panel = class {
    constructor(side2) {
      this.hecto = true;
      // the figures show hPa and metres; not kept without power
      this.minimum = "DH";
      this.set = {};
      /** Seconds since the minimum was last set, and since the course was turned. */
      this.sinceSet = Infinity;
      this.sinceCourse = Infinity;
      this.arc = false;
      this.bearings = ["VOR", "VOR"];
      /** The source on this screen, and whether both pilots look at the same one. */
      this.nav = 1;
      this.preview = false;
      this.same = false;
      /** The source on the other pilot's screen. */
      this.cross = 2;
      /** Whether this pilot's display controller works, and whether any does: page 614. */
      this.own = true;
      this.heard = true;
      this.right = new Source(2);
      this.ring = new Turn(CLICK2);
      this.knob = new Turn(CLICK2);
      this.baro = new Turn(CLICK2);
      this.push = new Press();
      this.format = new Press();
      this.keys = [new Press(), new Press()];
      this.told = { PREVIEW: 0 };
      this.side = side2;
    }
    update(now, seconds) {
      const baro = this.baro.clicks(now.baroRing), ring2 = this.ring.clicks(now.minimumRing);
      if (baro) this.hecto = baro > 0;
      if (ring2) this.minimum = ring2 > 0 ? "MDA" : "DH";
      this.setMinimum(this.knob.clicks(now.minimumKnob), this.push.pressed(now.minimumPush), seconds);
      if (this.format.pressed(now.format)) this.arc = !this.arc;
      [now.bearing1, now.bearing2].forEach((key, i) => {
        if (this.keys[i].pressed(key)) this.bearings[i] = BEARINGS[(BEARINGS.indexOf(this.bearings[i]) + 1) % 4];
      });
      const side2 = this.side === 2 ? 2 : 1;
      this.own = works(now, "control", side2);
      this.heard = this.own || works(now, "control", side2 === 1 ? 2 : 1);
      if (!this.own) this.rest();
      this.chooseSource(now);
      const course6 = this.side === 2 ? now.obs2 : now.obs1;
      this.sinceCourse = this.course !== void 0 && course6 !== this.course ? 0 : this.sinceCourse + seconds;
      this.course = course6;
    }
    /** What a screen falls back to without its display controller: page 614. */
    rest() {
      this.hecto = false;
      this.minimum = "DH";
      this.set.DH = this.set.MDA = void 0;
      this.arc = true;
      this.bearings.fill("VOR");
    }
    /** The minimum descent altitude, for the altitude knob's steps of 10 ft, and the decision height, for the ground
     * proximity warning's "minimum", which has none while the ring is on MDA. 0 is none. For the flight guidance the
     * navigation source: 1, 2, or 3 for the FMS, and whether the radio is previewed beside it. Told when new. */
    orders() {
      var _a, _b;
      const now = {
        MDA: (_a = this.set.MDA) != null ? _a : 0,
        DH: this.minimum === "DH" ? (_b = this.set.DH) != null ? _b : 0 : 0,
        NAV: this.nav === "FMS" ? 3 : this.nav,
        PREVIEW: this.preview ? 1 : 0
      };
      const names2 = { MDA: "MDA_SET", DH: "DH_SET", NAV: "NAV_SOURCE", PREVIEW: "NAV_PREVIEW" };
      return ["MDA", "DH", "NAV", "PREVIEW"].filter((one) => now[one] !== this.told[one]).map((one) => {
        this.told[one] = now[one];
        return [`L:DO328_${names2[one]}_${this.side === 2 ? "R" : "L"}`, "number", now[one]];
      });
    }
    setMinimum(clicks, preset3, seconds) {
      var _a;
      const { low, high: high2, preset: usual } = MINIMA[this.minimum];
      this.sinceSet += seconds;
      if (!clicks && !preset3) return;
      this.set[this.minimum] = preset3 ? usual : clamp(((_a = this.set[this.minimum]) != null ? _a : 0) + clicks * STEP2, low, high2);
      this.sinceSet = 0;
    }
    /** The captain's V/L and FMS keys switch the simulator's own GPS DRIVES NAV1 and tell nothing else: so there is no
     * cross-side radio for him, and his preview comes by itself with a localizer. */
    chooseSource(now) {
      this.right.update(now.vlKey, now.fmsKey, now.takeover === 2);
      if (!works(now, "control", 2)) this.right.rest();
      const left5 = now.gps > 0.5 && works(now, "control", 1) ? "FMS" : 1, right3 = this.right.nav;
      this.nav = this.side === 2 ? right3 : left5;
      this.preview = this.side === 2 ? this.right.preview : left5 === "FMS" && now.has1 > 0.5 && now.loc1 > 0.5;
      this.same = left5 === right3;
      this.cross = this.side === 2 ? left5 : right3;
    }
  };

  // src/mfd/parts.ts
  var SMALL = 16;
  var HIGH3 = 26;
  var words = (text2, x, y, how = {}) => ({ kind: "words", words: text2, x, y, how: __spreadValues({ size: SMALL, narrow: 0.95 }, how) });
  var line = (places, how = {}) => ({ kind: "line", places, how: __spreadValues({ width: 2.5 }, how) });
  var shape = (places, how = {}) => ({ kind: "shape", places, how: __spreadValues({ width: 2.5 }, how) });
  var ring = (x, y, radius2, how = {}) => ({ kind: "ring", x, y, radius: radius2, how: __spreadValues({ width: 2.5 }, how) });
  var box = (x, y, wide, high2, how = {}) => shape([[x, y], [x + wide, y], [x + wide, y + high2], [x, y + high2]], how);
  function value2(text2, x, y, wide, unit2 = "", colour2 = "white", before = false) {
    const half2 = wide / 2;
    return [
      box(x - half2, y - HIGH3 / 2, wide, HIGH3, { colour: "cyan", width: 2, fill: "black" }),
      words(text2, x + half2 - 7, y, { align: "right", colour: colour2, size: 17 }),
      unit2 !== "" && words(unit2, before ? x - half2 - 6 : x + half2 + 6, y, { align: before ? "right" : "left" })
    ];
  }
  function note(text2, x, y, colour2, wide = 0) {
    const long2 = Math.max(wide, Pen.long(text2, SMALL, 0.95) + 16);
    return [box(x - long2 / 2, y - 12, long2, 24, { colour: colour2, width: 2, fill: "black" }), words(text2, x, y, { colour: colour2 })];
  }
  function notes(x, y, wide, told4) {
    return told4.filter(([holds]) => holds).map(([, text2, colour2], i) => note(text2, x, y + i * 26, colour2, wide));
  }
  function valve(x, y, open4, pipe, colour2, radius2 = 20) {
    const upright = open4 === (pipe === "up"), end = radius2 - 1;
    return [
      ring(x, y, radius2, { colour: colour2, fill: "black" }),
      line(upright ? [[x, y - end], [x, y + end]] : [[x - end, y], [x + end, y]], { colour: colour2, width: 3 })
    ];
  }
  function tip(x, y, way2, colour2 = "white", long2 = 14) {
    const half2 = long2 * 0.55;
    return shape(way2 === 90 ? [[x, y], [x - long2, y - half2], [x - long2, y + half2]] : way2 === 270 ? [[x, y], [x + long2, y - half2], [x + long2, y + half2]] : way2 === 0 ? [[x, y], [x - half2, y + long2], [x + half2, y + long2]] : [[x, y], [x - half2, y - long2], [x + half2, y - long2]], { colour: colour2, fill: colour2, width: 1 });
  }
  function band(value3, limits2, last) {
    var _a, _b;
    return (_b = (_a = limits2.find(([below]) => value3 < below)) == null ? void 0 : _a[1]) != null ? _b : last;
  }
  function flat(parts) {
    const found2 = [];
    for (const part of parts) {
      if (!part) continue;
      if ("kind" in part) found2.push(part);
      else found2.push(...flat(part));
    }
    return found2;
  }
  function paint(pen, parts) {
    for (const part of parts) {
      if (part.kind === "line") pen.line(part.places, part.how);
      else if (part.kind === "shape") pen.shape(part.places, part.how);
      else if (part.kind === "ring") pen.arc(part.x, part.y, part.radius, 0, 360, part.how);
      else pen.text(part.words, part.x, part.y, part.how);
    }
  }

  // src/mfd/exceed.ts
  var BEFORE = 10;
  var AFTER = 9;
  var MOST2 = 300;
  var NAMES = ["TQ", "ITT", "NH", "NL", "NP", "OIL P", "OIL T"];
  var two = (value3) => String(Math.floor(value3)).padStart(2, "0");
  function each(make) {
    const found2 = {};
    for (const name of NAMES) found2[name] = make(name);
    return found2;
  }
  var Recorder = class {
    constructor() {
      this.held = new Held();
      this.past = [];
      this.clock = 0;
      this.until = -1;
      this.rest = true;
    }
    // the switch: it springs back from EXCEED, its 0
    step(now, seconds) {
      var _a, _b, _c;
      this.clock += seconds;
      const read4 = [1, 2].map((n) => ({
        TQ: now[`tq${n}`],
        ITT: now[`itt${n}`],
        NH: now[`nh${n}`],
        NL: spool(now[`nh${n}`]),
        NP: now[`np${n}`],
        "OIL P": now[`oilPress${n}`],
        "OIL T": now[`oilHeat${n}`]
      }));
      const values = [read4[0], read4[1]], red = values.map((one, i) => this.red(one, i, seconds));
      const names2 = red.reduce((all2, one, i) => all2.concat(one.map((name) => `${"LR"[i]} ${name}`)), []);
      const pushed = now.exceedSwitch < 0.5 && !this.rest;
      this.rest = now.exceedSwitch < 0.5;
      if ((names2.length || pushed) && this.clock > this.until) this.begin(now, (_a = names2[0]) != null ? _a : "CREW");
      if (names2.length || pushed) this.until = this.clock + AFTER;
      if (this.last && this.clock <= this.until) {
        this.add(values);
        red.forEach((one, i) => one.forEach((name) => {
          const peak = this.last.sides[i][name];
          peak.long = Math.min(MOST2, peak.long + seconds);
        }));
      }
      if (this.clock - ((_c = (_b = this.past[this.past.length - 1]) == null ? void 0 : _b.at) != null ? _c : -1) >= 1) this.past.push({ at: this.clock, values });
      while (this.past.length && this.past[0].at < this.clock - BEFORE) this.past.shift();
    }
    /** What is red, by the rules of the engine display. An engine that stands has no oil pressure, and that is right. */
    red(one, i, seconds) {
      const { held: held2 } = this, name = "exceed" + i, nh = one.NH, slow = nh < RUNS;
      const low = held2.time(name + "low", one.NL > NL.most, seconds) > NL.seconds || one.NL > NL.short;
      const found2 = {
        TQ: torque({ tq: one.TQ }, held2, name, seconds).colour === "red",
        NL: low,
        NP: one.NP > 102.5,
        ITT: heat({ itt: one.ITT, nh }, held2, name, seconds).colour === "red",
        NH: generator2({ nh }).colour === "red",
        "OIL P": oilPress({ oilPress: one["OIL P"], nh }, held2, name, seconds).colour === "red" && !slow,
        "OIL T": oilHeat({ oilHeat: one["OIL T"] }, held2, name, seconds).colour === "red"
      };
      return NAMES.filter((name2) => found2[name2]);
    }
    begin(now, trigger) {
      const none = () => each(() => ({ top: -Infinity, long: 0 }));
      this.last = {
        date: two(now.day) + two(now.month) + two(now.year % 100),
        time: two(now.time / 3600 % 24) + two(now.time / 60 % 60),
        trigger,
        sides: [none(), none()]
      };
      for (const { values } of this.past) this.add(values);
    }
    add(values) {
      var _a;
      (_a = this.last) == null ? void 0 : _a.sides.forEach((side2, i) => NAMES.forEach((name) => {
        side2[name].top = Math.max(side2[name].top, values[i][name]);
      }));
    }
  };
  var COLUMNS = [250, 345, 440, 535];
  var TOP = 210;
  var ROW2 = 27;
  function exceedance({ date, time, trigger, sides: sides3 }) {
    const places = (name) => name === "ITT" || name.startsWith("OIL") ? 0 : 1;
    return [
      box(118, TOP - 34, 494, 328, { fill: "black", width: 2 }),
      words(`DATE: ${date}`, 140, TOP - 10, { align: "left" }),
      words(`TIME: ${time}`, 590, TOP - 10, { align: "right" }),
      words("ENG 1", (COLUMNS[0] + COLUMNS[1]) / 2, TOP + 20),
      words("ENG 2", (COLUMNS[2] + COLUMNS[3]) / 2, TOP + 20),
      COLUMNS.map((x, i) => words(i % 2 ? "TIME" : "MAX", x + 20, TOP + 46, { align: "right" })),
      line([[130, TOP + 60], [600, TOP + 60]], { width: 2 }),
      NAMES.map((name, row2) => [
        words(name + ":", 140, TOP + 78 + row2 * ROW2, { align: "left" }),
        sides3.map((side2, i) => {
          const { top: top4, long: long2 } = side2[name], y = TOP + 78 + row2 * ROW2, colour2 = long2 ? "red" : "white";
          return [
            words(top4.toFixed(places(name)), COLUMNS[i * 2] + 20, y, { align: "right", colour: colour2 }),
            words(`${Math.floor(long2 / 60)}:${two(long2 % 60)}`, COLUMNS[i * 2 + 1] + 20, y, { align: "right", colour: colour2 })
          ];
        })
      ]),
      words(`TRIGGERED BY: ${trigger}`, 140, TOP + 276, { align: "left" })
    ];
  }

  // src/mfd/choices.ts
  var RANGES = [5, 10, 25, 50, 100, 200, 300];
  var choices = (page) => ({
    menu: "MAIN 1/2",
    page,
    format: "arc",
    range: 3,
    radar: true,
    tcas: true,
    mode: "STBY",
    turns: "RNG",
    fixed: true,
    gain: 50,
    tilt: 0,
    sector: false,
    target: false,
    react: true,
    idents: true,
    stations: false,
    scroll: 0,
    cursor: void 0,
    aims: "",
    setting: 0,
    exceed: false,
    second: false,
    armed: void 0,
    held: void 0,
    heldFor: 0,
    hottest: [0, 0, 0, 0],
    limiter: new Limiter(),
    recorder: new Recorder()
  });

  // src/kit/holds.ts
  var HIGH4 = 14e3;
  var LOW_LEG = { minutes: 1, knots: 250 };
  var HIGH_LEG = { minutes: 1.5, knots: 350 };
  var legAt = (feet) => feet >= HIGH4 ? HIGH_LEG : LOW_LEG;
  var radius = (feet) => legAt(feet).knots / (60 * Math.PI);
  var STEP3 = 15;
  function racetrack(at, { course: course6, turn: turn2, miles }, feet) {
    const side2 = turn2 === "R" ? 90 : -90, wide = radius(feet), way2 = [at];
    const half2 = (middle, from) => {
      for (let angle2 = STEP3; angle2 <= 180; angle2 += STEP3) way2.push(beyond(middle, from + Math.sign(side2) * angle2, wide));
    };
    const near = beyond(at, course6 + side2, wide);
    half2(near, course6 - side2);
    half2(beyond(near, course6 + 180, miles), course6 + side2);
    return [...way2, at];
  }
  function unpackHold(value3) {
    const size = Math.abs(Math.round(value3)), miles = Math.floor(size / 1e3) / 10;
    return miles > 0 ? { course: size % 1e3, turn: value3 > 0 ? "R" : "L", miles } : void 0;
  }

  // src/kit/flown.ts
  var PLAN = "L:DO328_FMS_PLAN";
  var LEADS = "L:DO328_FMS_LEADS";
  var COUNT = "L:DO328_FMS_COUNT";
  var ACTIVE = "L:DO328_FMS_ACTIVE";
  var TOP2 = "L:DO328_FMS_TOC";
  var START = "L:DO328_FMS_TOD";
  var CURSOR = { count: "L:DO328_FMS_CURSOR", lat: "L:DO328_FMS_CURSOR_LAT", lon: "L:DO328_FMS_CURSOR_LON" };
  var VNAV = {
    on: "L:DO328_FMS_VNAV",
    climb: "L:DO328_FMS_VNAV_CLIMB",
    fall: "L:DO328_FMS_VNAV_FALL",
    path: "L:DO328_FMS_VNAV_PATH",
    sink: "L:DO328_FMS_VNAV_SINK",
    speed: "L:DO328_FMS_VNAV_SPEED"
  };
  var PLACES = 16;
  var LIMITS3 = [void 0, "at", "above", "below"];
  var placeName = (what, n) => `L:DO328_FMS_${what}_${n}`;
  var LED = {
    "GPS IS ACTIVE FLIGHT PLAN": LEADS,
    "GPS FLIGHT PLAN WP INDEX": ACTIVE,
    "GPS WP NEXT ID": "L:DO328_FMS_NEXT",
    "GPS WP PREV ID": "L:DO328_FMS_PREV",
    "GPS WP NEXT LAT": "L:DO328_FMS_NEXT_LAT",
    "GPS WP NEXT LON": "L:DO328_FMS_NEXT_LON",
    "GPS WP NEXT ALT": "L:DO328_FMS_NEXT_FEET",
    "GPS WP DISTANCE": "L:DO328_FMS_DIST",
    "GPS WP ETE": "L:DO328_FMS_ETE",
    "GPS WP DESIRED TRACK": "L:DO328_FMS_DTK",
    "GPS WP BEARING": "L:DO328_FMS_BRG",
    "GPS WP CROSS TRK": "L:DO328_FMS_XTK",
    "GPS CDI NEEDLE": "L:DO328_FMS_CDI",
    // the unit has no glide path yet: the simulator's would be that of another plan
    "GPS IS APPROACH ACTIVE": "L:DO328_FMS_GLIDES",
    "GPS GSI NEEDLE": "L:DO328_FMS_GSI"
  };
  var LETTERS2 = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789*-.";
  var LONGEST = 9;
  function unpack(value3) {
    let name = "", rest = Number.isFinite(value3) ? Math.max(0, Math.round(value3)) : 0;
    for (; rest > 0 && name.length < LONGEST; rest = Math.floor(rest / LETTERS2.length)) {
      name = LETTERS2[rest % LETTERS2.length] + name;
    }
    return name.trim();
  }
  var leads = (ask2) => ask2(LEADS, "number") > 0.5;
  var Flown = class {
    constructor() {
      this.serial = 0;
      this.fixes = [];
    }
    /** The places from the one behind us on; undefined while the unit has no plan. */
    read(ask2) {
      const serial = ask2(PLAN, "number");
      if (!(serial > 0)) {
        this.serial = 0;
        return void 0;
      }
      if (serial !== this.serial) {
        const fixes = [], count2 = Math.min(PLACES, ask2(COUNT, "number"));
        for (let n = 0; n < count2; n++) {
          const [name, lat, lon, feet, limit2, gap, round2] = [
            "NAME",
            "LAT",
            "LON",
            "FEET",
            "LIMIT",
            "GAP",
            "HOLD"
          ].map((what) => ask2(placeName(what, n), "number"));
          const kind = LIMITS3[limit2], hold2 = unpackHold(round2);
          fixes.push(__spreadValues(__spreadValues(__spreadValues({ ident: unpack(name), lat, lon }, kind && { feet, limit: kind }), gap > 0.5 && { gap: true }), hold2 && { hold: hold2 }));
        }
        if (ask2(PLAN, "number") === serial) [this.serial, this.fixes] = [serial, fixes];
      }
      return this.fixes;
    }
  };

  // src/kit/weather.ts
  var RADAR = { off: 0, warming: 1, forced: 2, ready: 3, failed: 4 };
  var MODES = ["STBY", "TEST", "WX", "GMAP"];
  var told3 = (side2) => {
    const one = (name) => [`L:DO328_WXR_${name}_${side2 === 2 ? 2 : 1}`, "number"];
    return {
      wxrState: ["L:DO328_WXR_STATE", "number"],
      wxrMode: one("MODE"),
      wxrRange: one("RANGE"),
      wxrTilt: one("TILT"),
      wxrGain: one("GAIN"),
      wxrSector: one("SECTOR"),
      wxrTarget: one("TARGET"),
      wxrReact: one("REACT")
    };
  };
  var RAIN = [["00000000", 1], ["22e03aff", 4], ["fff04aff", 12], ["ff2a1eff", 50], ["f03cf0ff", 50]];
  var GROUND2 = ["000000", "25d9f0", "fff04a", "f03cf0"];
  var STEP4 = 2500;
  var GAIN = 4;
  var SHARP = 1024;
  var AGAIN = 1;
  var METRES = 1852;
  var colour = (hex) => hex.match(/../g).reduce((sum, part, i) => sum + parseInt(part, 16) * 256 ** i, 0);
  var rates = (gain) => RAIN.map(([, most]) => most * GAIN ** ((50 - (gain != null ? gain : 50)) / 50));
  var place = (lat, lon) => typeof LatLong === "undefined" ? { __Type: "LatLong", lat, long: lon } : new LatLong(lat, lon);
  var Scope = class {
    constructor(name, listen2, call) {
      this.asked = false;
      this.told = "";
      this.at = 0;
      this.name = name;
      this.listen = listen2;
      this.call = call;
    }
    /** Shows the beam in the image, which `make` gives once, or hides it. The screen's size is in its drawing units. */
    show(beam, make, wide, high2, now) {
      var _a;
      if (!beam && !this.image) return;
      const { style } = (_a = this.image) != null ? _a : this.image = make();
      if (!beam) {
        style.display = "none";
        return;
      }
      if (!this.asked) this.bind();
      const { x, y, radius: radius2, ground: ground5, heading: heading2 } = beam, share2 = (part, all2) => `${part / all2 * 100}%`;
      Object.assign(style, {
        display: "",
        position: "absolute",
        left: share2(x - radius2, wide),
        top: share2(y - radius2, high2),
        width: share2(radius2 * 2, wide),
        height: share2(radius2 * 2, high2),
        // the rain comes with the nose up, the ground with north up
        transform: ground5 ? `rotate(${-heading2}deg)` : ""
      });
      if (this.map === void 0) return;
      this.choose(beam);
      if (Math.abs(now - this.at) < AGAIN) return;
      this.at = now;
      this.tell("SET_MAP_PARAMS", place(beam.lat, beam.lon), beam.miles * METRES);
    }
    tell(name, ...given) {
      this.call(name, this.map, ...given);
    }
    /** The simulator answers with the number of the map, and from then on with the address of each picture. */
    bind() {
      this.asked = true;
      this.listen().then((from) => {
        var _a;
        from.on("MapBinded", (one, map2) => {
          if ((one == null ? void 0 : one.friendlyName) !== this.name || this.map !== void 0) return;
          this.map = map2;
          this.tell("SHOW_MAP", true);
          this.tell("SET_MAP_RESOLUTION", SHARP, SHARP);
          this.tell("SET_MAP_CLEAR_COLOR", 0);
        });
        from.on("MapUpdated", (map2, address) => {
          if (map2 === this.map && this.image && this.image.src !== address) this.image.src = address;
        });
        (_a = from.trigger) == null ? void 0 : _a.call(from, "JS_BIND_BINGMAP", this.name, 0);
      }).catch((wrong2) => {
        this.asked = false;
        console.warn("DO328 radar: " + wrong2);
      });
    }
    /** What is to be seen, told when it changes. */
    choose({ ground: ground5, gain, open: open4, miles }) {
      const wanted = [ground5, gain, open4, miles].join();
      if (wanted === this.told) return;
      this.told = wanted;
      this.at = -AGAIN;
      this.tell("SET_MAP_HEIGHT_COLORS", ground5 ? GROUND2.map(colour) : [0, 0]);
      this.tell("SET_MAP_ALTITUDE_RANGE", -STEP4, STEP4 * (GROUND2.length - 1));
      this.tell("SET_MAP_WEATHER_RADAR_COLORS", RAIN.map(([hex]) => colour(hex)), rates(gain));
      this.tell("SHOW_MAP_WEATHER", ground5 ? LOOKS.off : LOOKS.ahead, open4 * Math.PI / 90);
    }
  };
  var LOOKS = { off: "Off", ahead: "Horizontal" };

  // src/kit/dme.ts
  var each2 = (n) => ({
    [`hold${n}`]: [`L:DO328_DME_HOLD_${n}`, "number"],
    [`heldThere${n}`]: [`NAV HAS DME:${n + 2}`, "bool"],
    [`heldDme${n}`]: [`NAV DME:${n + 2}`, "nautical miles"]
  });
  var HOLD = __spreadValues(__spreadValues({}, each2(1)), each2(2));
  var FREE = { hold1: 0, hold2: 0, heldThere1: 0, heldThere2: 0, heldDme1: 0, heldDme2: 0 };
  var held = (now, n) => now[`hold${n}`] > 0;
  function measured2(now, n, tuned2) {
    if (!works(now, "dme", n)) return void 0;
    if (held(now, n)) return now[`heldThere${n}`] > 0.5 ? now[`heldDme${n}`] : void 0;
    return tuned2 && now[`hasDme${n}`] > 0.5 ? now[`dme${n}`] : void 0;
  }
  function channel2(mhz) {
    const steps2 = Math.round((mhz - 108) * 20), tenth = Math.floor(steps2 / 2);
    return String(tenth + (tenth < 43 ? 17 : 27)).padStart(3, "0") + (steps2 % 2 ? "Y" : "X");
  }
  var holding2 = (n, mhz) => [
    [`L:DO328_DME_HOLD_${n}`, "number", mhz],
    ...mhz > 0 ? [[`K:NAV${n + 2}_RADIO_SET_HZ`, "Hz", Math.round(mhz * 1e6)]] : []
  ];

  // src/kit/probes.ts
  var SIDES = ["LH", "RH", "STBY"];
  var WHAT = [
    ["Blocked", "BLOCKED"],
    ["Ias", "IAS"],
    ["Mach", "MACH"],
    ["Off", "OFF"]
  ];
  var sources = {};
  var open = {};
  for (let i = 0; i < SIDES.length; i++) {
    for (const [key, name] of WHAT) {
      const at = `probe${key}${i + 1}`;
      sources[at] = [`L:DO328_ADS_${SIDES[i]}_${name}`, "number"];
      open[at] = 0;
    }
  }
  var PROBES = sources;
  var OPEN = open;
  function probed(now, which) {
    const blocked = now[`probeBlocked${which}`];
    if (!(blocked > 0.5)) return void 0;
    return {
      ias: now[`probeIas${which}`],
      mach: now[`probeMach${which}`],
      off: now[`probeOff${which}`],
      still: blocked > 1.5
    };
  }

  // src/mfd/sensed.ts
  var NEEDED2 = [
    "adc",
    "adcWrong",
    "ahrsMain",
    "ahrsAux",
    "ahrs",
    "ahrsWrong",
    "iac",
    "sg",
    "fwc",
    "dauA",
    "dauB",
    "nav",
    "dme",
    "adf",
    "probe"
  ];
  var UNITS = __spreadValues(__spreadValues(__spreadValues(__spreadValues({}, units(...NEEDED2)), REVERSION), HOLD), PROBES);
  var WHOLE2 = __spreadValues(__spreadValues(__spreadValues(__spreadValues({}, working(...NEEDED2)), NORMAL), FREE), OPEN);
  function sensed(read4, side2) {
    var _a, _b, _c, _d;
    const air2 = unit(turned(read4, "sourceAdc"), side2), turn2 = unit(turned(read4, "sourceAtt"), side2);
    const tilt = works(read4, "ahrsWrong", turn2) ? 0 : WRONG.heading;
    const radio4 = [1, 2].map((n) => {
      const lives = works(read4, "nav", n);
      return {
        has: lives ? read4[`has${n}`] : 0,
        dme: measured2(read4, n, lives && read4[`has${n}`] > 0.5),
        adfSignal: works(read4, "adf", n) ? read4[`adfSignal${n}`] : 0
      };
    });
    const probe = probed(read4, air2);
    const slowed = probe && read4.ias > 0 ? probe.ias / read4.ias : 1;
    const now = __spreadProps(__spreadValues({}, read4), {
      failHeading: attitude(read4, turn2) ? read4.failHeading : 1,
      heading: read4.heading + tilt,
      trueHeading: read4.trueHeading + tilt,
      tas: read4.tas * slowed + (works(read4, "adcWrong", air2) ? 0 : WRONG.speed),
      ias: (_a = probe == null ? void 0 : probe.ias) != null ? _a : read4.ias,
      altitude: read4.altitude + ((_b = probe == null ? void 0 : probe.off) != null ? _b : 0),
      vertical: (probe == null ? void 0 : probe.still) ? 0 : read4.vertical,
      has1: radio4[0].has,
      has2: radio4[1].has,
      hasDme1: radio4[0].dme === void 0 ? 0 : 1,
      hasDme2: radio4[1].dme === void 0 ? 0 : 1,
      dme1: (_c = radio4[0].dme) != null ? _c : 0,
      dme2: (_d = radio4[1].dme) != null ? _d : 0,
      adfSignal1: radio4[0].adfSignal,
      adfSignal2: radio4[1].adfSignal
    });
    return {
      now,
      drawn: generator(read4, unit(turned(read4, "sourceSg"), side2)),
      airless: !works(read4, "adc", air2),
      /** The air temperature, and with it the true airspeed: quick reference handbook, PDF page 297. */
      cold: !works(read4, "probe", air2),
      /** Whether any data of the aircraft's systems arrive. */
      systems: acquired(read4, 1) || acquired(read4, 2)
    };
  }

  // src/mfd/sources.ts
  function both3(key, name, unit2) {
    return { [key + 1]: [name + ":1", unit2], [key + 2]: [name + ":2", unit2] };
  }
  function sides(key, name, ends = ["_LH", "_RH"]) {
    return { [key + 1]: ["L:DO328_" + name + ends[0], "number"], [key + 2]: ["L:DO328_" + name + ends[1], "number"] };
  }
  function engine3(key, name, otherwise, unit2) {
    return {
      [key + 1]: ours(`ENG_${name}_LH`, otherwise + ":1", unit2),
      [key + 2]: ours(`ENG_${name}_RH`, otherwise + ":2", unit2)
    };
  }
  function twice2(key, make) {
    return { [key + 1]: make(1), [key + 2]: make(2) };
  }
  var FLIGHT = __spreadProps(__spreadValues({
    lat: ["PLANE LATITUDE", "degrees"],
    lon: ["PLANE LONGITUDE", "degrees"],
    heading: ["PLANE HEADING DEGREES MAGNETIC", "degrees"],
    trueHeading: ["PLANE HEADING DEGREES TRUE", "degrees"],
    track: ["GPS GROUND MAGNETIC TRACK", "degrees"],
    groundSpeed: ["GPS GROUND SPEED", "knots"],
    ias: ["AIRSPEED INDICATED", "knots"],
    tas: ["AIRSPEED TRUE", "knots"],
    windFrom: ["AMBIENT WIND DIRECTION", "degrees"],
    wind: ["AMBIENT WIND VELOCITY", "knots"],
    outside: ["AMBIENT TEMPERATURE", "celsius"],
    altitude: ["INDICATED ALTITUDE", "feet"],
    vertical: ["VERTICAL SPEED", "feet per minute"],
    ground: ["SIM ON GROUND", "bool"],
    flight: ["ATC FLIGHT NUMBER", "string"],
    tail: ["ATC ID", "string"],
    selAltitude: guided("ALT_SELECT", "AUTOPILOT ALTITUDE LOCK VAR", "feet")
  }, UNITS), {
    // with the source knobs of the pedestal
    failHeading: ["PARTIAL PANEL HEADING", "enum"],
    failNav: ["PARTIAL PANEL NAV", "enum"]
  });
  var PLAN2 = {
    route: ["GET_FLIGHTPLAN", "route"],
    wpIndex: ["GPS FLIGHT PLAN WP INDEX", "number"],
    handed: [CURSOR.count, "number"],
    toc: [TOP2, "number"],
    tod: [START, "number"],
    wpId: ["GPS WP NEXT ID", "string"],
    wpLat: ["GPS WP NEXT LAT", "degrees"],
    wpLon: ["GPS WP NEXT LON", "degrees"],
    wpAltitude: ["GPS WP NEXT ALT", "feet"],
    wpDistance: ["GPS WP DISTANCE", "nautical miles"],
    wpTime: ["GPS WP ETE", "seconds"],
    wpTrack: ["GPS WP DESIRED TRACK", "degrees"],
    wpBearing: ["GPS WP BEARING", "degrees"],
    wpCross: ["GPS WP CROSS TRK", "nautical miles"],
    gpsCdi: ["GPS CDI NEEDLE", "number"],
    gpsGsi: ["GPS GSI NEEDLE", "number"],
    gpsApproach: ["GPS IS APPROACH ACTIVE", "bool"],
    gps: ["GPS DRIVES NAV1", "bool"]
  };
  var RADIOS = __spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, both3("has", "NAV HAS NAV", "bool")), both3("loc", "NAV HAS LOCALIZER", "bool")), both3("slope", "NAV HAS GLIDE SLOPE", "bool")), both3("cdi", "NAV CDI", "number")), both3("gsi", "NAV GSI", "number")), both3("obs", "NAV OBS", "degrees")), both3("to", "NAV TOFROM", "enum")), both3("hasDme", "NAV HAS DME", "bool")), both3("dme", "NAV DME", "nautical miles")), both3("ident", "NAV IDENT", "string")), both3("frequency", "NAV ACTIVE FREQUENCY", "MHz")), both3("radial", "NAV RADIAL", "degrees")), both3("adf", "ADF RADIAL MAG", "degrees")), both3("adfSignal", "ADF SIGNAL", "number"));
  var ENGINES2 = __spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, engine3("tq", "TORQUE", "TURB ENG MAX TORQUE PERCENT", "percent")), both3("np", "PROP MAX RPM PERCENT", "percent")), engine3("itt", "ITT", "TURB ENG ITT", "celsius")), engine3("nh", "NH", "TURB ENG N1", "percent")), engine3("oilHeat", "OIL_HEAT", "GENERAL ENG OIL TEMPERATURE", "celsius")), engine3("oilPress", "OIL_PRESS", "GENERAL ENG OIL PRESSURE", "psi")), engine3("igniting", "IGNITING", "TURB ENG IS IGNITING", "bool")), both3("burning", "GENERAL ENG COMBUSTION", "bool")), both3("blade", "PROP BETA", "degrees")), twice2("flow", (n) => burn(n, "pounds per hour"))), both3("used", "GENERAL ENG FUEL USED SINCE START", "kilograms")), twice2("valve", shutOff)), twice2("valveFail", (n) => result("SOV_#_FAIL", n))), twice2("feed", inlet)), twice2("fuel", (n) => quantity(n, "kilograms"))), twice2("fuelShown", (n) => result("QTY_#_SHOWN", n))), twice2("inner", (n) => tank("inner", n, "kilograms"))), twice2("outer", (n) => tank("outer", n, "kilograms"))), twice2("feeder", (n) => tank("feeder", n, "kilograms"))), twice2("fuelInexact", (n) => result("QTY_#_ACCUR", n))), twice2("fuelLow", (n) => result("LEVEL_LOW_#", n))), twice2("filter", (n) => result("FILTER_#", n))), twice2("lpFilter", (n) => result("LP_FILTER_#", n))), twice2("pump", electric)), twice2("pumpFail", (n) => result("ELPMP_#_FAIL", n))), twice2("pumpAcross", (n) => result("ELPMP_#_XFEED", n))), twice2("jetFail", (n) => result("JETPMP_#_FAIL", n))), twice2("jetAcross", (n) => result("JETPMP_#_XFEED", n))), twice2("tankHeat", (n) => result("TANK_#_TEMP", n, ["AMBIENT TEMPERATURE", "celsius"]))), twice2("feedHeat", (n) => result("FEED_#_TEMP", n, ["AMBIENT TEMPERATURE", "celsius"]))), {
    crossOpen: ["L:DO328_FUEL_XFEED_FLOW_LEVEL", "number"],
    crossFail: ["L:DO328_FUEL_XFEED_FAIL", "number"],
    chosen: ["L:DO328_FUEL_PRESEL_KG", "number"]
  }), sides("jetOff", "FUEL_JETPMP")), {
    crossFeed: ["L:DO328_FUEL_XFEED", "number"],
    // 0 LH, 1 OFF, 2 RH
    // the auxiliary power unit: systems/sim/src/apu.rs. Its two valves: 0 shut, 1 open, 2 failed
    apu: ours("APU_FUEL_SOV", "APU SWITCH", "bool"),
    apuState: ["L:DO328_APU_STATE", "number"],
    apuSpeed: ours("APU_SPEED", "APU PCT RPM", "percent"),
    apuHeat: ["L:DO328_APU_EGT", "number"],
    apuFlow: ["L:DO328_APU_FLOW", "number"],
    apuFail: ["L:DO328_APU_FAIL", "number"],
    apuTrip: ["L:DO328_APU_TRIP", "number"],
    apuAmps: ["L:DO328_GEN_APU_AMPS", "number"],
    apuOnline: ["L:DO328_GEN_APU_ONLINE", "number"],
    apuGenFail: ["L:DO328_ELEC_GEN_APU_FAIL", "number"],
    apuGenHot: ["L:DO328_GEN_APU_OVHT", "number"],
    apuAir: ["L:DO328_BLEED_APU", "number"],
    apuAirValve: ["L:DO328_BLEED_APU_VALVE", "number"],
    apuLeak: ["L:DO328_BLEED_APU_LEAK", "number"]
  }), twice2("transfer", (n) => result("TRANSFER_#", n))), {
    // the switch TREND / EXCEED: 0 is EXCEED, 1 its rest; and the time of the recorder
    exceedSwitch: ["L:DO328_REFUEL_TREND", "number"],
    time: ["E:ZULU TIME", "seconds"],
    day: ["E:ZULU DAY OF MONTH", "number"],
    month: ["E:ZULU MONTH OF YEAR", "number"],
    year: ["E:ZULU YEAR", "number"],
    // what the EICAS menu has chosen: eicas/refs.ts
    rating: ["L:DO328_REF_RATING", "number"],
    torqueAsked: ["L:DO328_REF_TORQUE", "number"]
  }), sides("usedFrom", "FUEL_USED_FROM")), sides("counted", "FUEL_COUNTED")), {
    calculated: ["L:DO328_FUEL_CALCULATED", "number"]
  });
  var POWER = __spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, sides("genFail", "ELEC_GEN", ["_LH_FAIL", "_RH_FAIL"])), sides("genHot", "GEN", ["_LH_OVHT", "_RH_OVHT"])), sides("amps", "GEN", ["_LH_AMPS", "_RH_AMPS"])), sides("battery", "BAT", ["_1_CLOSED", "_2_CLOSED"])), sides("batFail", "ELEC_BAT", ["_1_FAIL", "_2_FAIL"])), sides("main", "DC_MAIN", ["_1_VOLTS", "_2_VOLTS"])), sides("bus", "DC_BUS", ["_1_VOLTS", "_2_VOLTS"])), sides("extra", "DC_NON_ESS", ["_1_VOLTS", "_2_VOLTS"])), {
    essential: ["L:DO328_DC_ESS_VOLTS", "number"],
    hydraulicBus: ["L:DO328_DC_HYD_SUB_VOLTS", "number"],
    external: ["L:DO328_ELEC_EXT_DC_ON", "number"],
    externalAc: ["L:DO328_ELEC_EXT_AC_ON", "number"],
    dcTie: ["L:DO328_ELEC_DC_TIE_LEVEL", "number"]
  }), sides("alternator", "ALT", ["_LH_ONLINE", "_RH_ONLINE"])), sides("altFail", "ELEC_ALT", ["_LH_FAIL", "_RH_FAIL"])), {
    acTie: ["L:DO328_ELEC_AC_TIE_LEVEL", "number"]
  }), sides("phase", "AC_BUS", ["_1_VOLTS", "_2_VOLTS"])), sides("inverter", "INV", ["_1_ONLINE", "_2_ONLINE"])), sides("high", "INV_BUS", ["_1_VOLTS", "_2_VOLTS"])), sides("low", "INV_BUS", ["_1_LOW_VOLTS", "_2_LOW_VOLTS"])), {
    truSwitch: ["L:DO328_ELEC_TRU", "number"],
    tru: ["L:DO328_TRU_ONLINE", "number"]
    // 0 LH, 1 NORM, 2 RH
  });
  var SURFACES = __spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues({
    elevator: ["ELEVATOR DEFLECTION PCT", "percent"],
    aileron1: ["AILERON LEFT DEFLECTION PCT", "percent"],
    aileron2: ["AILERON RIGHT DEFLECTION PCT", "percent"],
    rudder: ["RUDDER DEFLECTION PCT", "percent"],
    aileronTrim: ["AILERON TRIM PCT", "percent"],
    rudderTrim: ["RUDDER TRIM PCT", "percent"],
    // with an open disconnect unit each surface has its own place: systems/sim/src/controls.rs
    aileronsParted: ["L:DO328_AIL_DISCONNECT", "number"],
    elevatorsParted: ["L:DO328_ELEV_DISCONNECT", "number"]
  }, sides("aileronUp", "AIL_UP")), sides("elevatorUp", "ELEV_UP")), sides("tab", "TRIM_TAB")), {
    tabsApart: ["L:DO328_TRIM_ASYM", "number"],
    trimFast: ["L:DO328_TRIM_FAST", "number"],
    trimSlow: ["L:DO328_TRIM_SLOW", "number"],
    elevatorTrim: ["ELEVATOR TRIM PCT EX2", "percent"],
    flap1: ["TRAILING EDGE FLAPS LEFT ANGLE", "degrees"],
    flap2: ["TRAILING EDGE FLAPS RIGHT ANGLE", "degrees"],
    lever: ["FLAPS HANDLE INDEX", "number"]
  }), LIMITER), SIGNALS);
  var PRESSURE = __spreadProps(__spreadValues({}, HYDRAULICS), {
    brake1: ["BRAKE LEFT TEMPERATURE", "celsius"],
    brake2: ["BRAKE RIGHT TEMPERATURE", "celsius"],
    parking: ["BRAKE PARKING POSITION", "bool"],
    skidOff: ["L:DO328_ANTI_SKID", "number"],
    steeringOff: ["L:DO328_NWS", "number"],
    mainOff: ["L:DO328_HYD_MAIN", "number"],
    standby: ["L:DO328_HYD_STBY_PUMP", "number"],
    // 0 OFF, 1 AUTO, 2 MAN
    priority: ["L:DO328_HYD_VALVE", "number"]
    // 0 ALL, 1 AUTO, 2 ROLL
  });
  var AIR = __spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues({}, both3("bleed", "BLEED AIR ENGINE", "bool")), sides("packOff", "AIR_PACK")), {
    crossBleed: ["L:DO328_AIR_XBLEED", "number"],
    // 1 is the horizontal bar: open, PDF page 961
    cabinManual: ["L:DO328_AIR_CABIN", "number"],
    cockpitManual: ["L:DO328_AIR_COCKPIT", "number"],
    cabinKnob: ["L:DO328_AIR_TEMP_CABIN", "number"],
    cockpitKnob: ["L:DO328_AIR_TEMP_COCKPIT", "number"],
    high: ["L:DO328_AIR_FLOW_MODE", "number"]
  }), AIR_ONE), AIR_PAIRS), {
    pressureManual: ["L:DO328_PRESS_AUTO_MAN", "number"],
    oxygenOff: ["L:DO328_OXY_PAX_SUPPLY", "number"],
    masks: ["L:DO328_OXY_DROP_OUT", "number"],
    ice: ["STRUCTURAL ICE PCT", "percent"],
    iceTest: ["L:DO328_ICE_DETECTOR_TEST", "number"]
  }), both3("intake", "ENG ANTI ICE", "bool")), sides("screenOff", "ICE_WINDSHIELD")), sides("propHeat", "ICE_PROP")), sides("bootsOff", "ICE_BLEED")), sides("horns", "ICE_HORNS")), {
    iceCycle: ["L:DO328_ICE_CYCLE", "number"],
    iceSingle: ["L:DO328_ICE_SINGLE", "number"],
    // 0 SLOW, 1 OFF, 2 FAST
    door0: ["INTERACTIVE POINT OPEN:0", "percent"],
    door1: ["INTERACTIVE POINT OPEN:1", "percent"],
    door2: ["INTERACTIVE POINT OPEN:2", "percent"],
    // entrance, cargo, service
    doorSwitch: ["L:DO328_FAIL_DOOR_SWITCH", "number"],
    trimMotor: ["L:DO328_FAIL_TRIM_ELEVATOR", "number"],
    exit1: ["L:DO328_DOOR_EXIT_LEFT", "number"],
    exit2: ["L:DO328_DOOR_EXIT_RIGHT", "number"]
  });
  function sources2(side2) {
    const mfd2 = side2 === 2 ? "MFD2" : "MFD1", place2 = side2 === 2 ? "R" : "L";
    return __spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues({}, REDS), {
      call: [CALL, "number"],
      // what the engine display tells: eicas/calls.ts, alerts.ts
      second1: ["L:DO328_FWC2_1", "number"],
      second2: ["L:DO328_FWC2_2", "number"],
      second3: ["L:DO328_FWC2_3", "number"],
      uninhibited: ["L:DO328_INHIBIT_CANCEL", "number"]
    }), told3(side2)), FLIGHT), PLAN2), RADIOS), ENGINES2), POWER), SURFACES), PRESSURE), AIR), {
      key0: [`L:DO328_${mfd2}_KEY_0`, "number"],
      key1: [`L:DO328_${mfd2}_KEY_1`, "number"],
      key2: [`L:DO328_${mfd2}_KEY_2`, "number"],
      key3: [`L:DO328_${mfd2}_KEY_3`, "number"],
      key4: [`L:DO328_${mfd2}_KEY_4`, "number"],
      key5: [`L:DO328_${mfd2}_KEY_5`, "number"]
    }), OTHERS), {
      trafficState: ["L:DO328_TCAS_STATE", "number"],
      trueAltitude: ["PLANE ALTITUDE", "feet"],
      pressureAltitude: ["PRESSURE ALTITUDE", "feet"],
      trafficView: [`L:DO328_TCAS_VIEW_${side2 === 2 ? 2 : 1}`, "number"],
      trafficLevels: [`L:DO328_TCAS_ABSOLUTE_${side2 === 2 ? 2 : 1}`, "number"],
      knob: [`L:DO328_${mfd2}_KNOB`, "number"],
      alert: [`L:DO328_TCAS_ALERT_${place2}`, "number"],
      bearing1: [`L:DO328_BRG_1_${place2}`, "number"],
      bearing2: [`L:DO328_BRG_2_${place2}`, "number"],
      vlKey: ["L:DO328_V_L_R", "number"],
      fmsKey: ["L:DO328_FMS_R", "number"],
      takeover: ["L:DO328_FGC_NAV_TAKEOVER", "number"],
      selHeading: guided(`HDG_BUG_${place2}`, "AUTOPILOT HEADING LOCK DIR", "degrees"),
      // ours, sent by the DISPLAY menu for the primary flight display
      cross: ["L:DO328_FD_CROSS", "number"],
      directorOff: ["L:DO328_FD_OFF", "number"]
    });
  }
  var pair2 = (now, key) => [now[`${key}1`], now[`${key}2`]];
  var on2 = (value3) => value3 > 0.5;

  // src/mfd/fuel.ts
  var TANKS = { feeder: 85, outer: 633, inner: 990 };
  function used(now, which) {
    const burnt = now[`used${which}`], from = now[`usedFrom${which}`];
    return Math.max(0, from <= burnt ? burnt - from : burnt);
  }
  function left(now, which) {
    const counted = now[`counted${which}`];
    return counted > 0 ? Math.round(clamp(counted - now[`used${which}`], 0, 9999)) : void 0;
  }
  var quantity2 = (now, which) => on2(now.calculated) ? left(now, which) : now[`fuelShown${which}`] === NOTHING ? void 0 : now[`fuel${which}`];
  function tanks(now, which) {
    if (on2(now.calculated)) {
      const counted = left(now, which);
      return counted === void 0 ? void 0 : split(counted);
    }
    return now[`fuelShown${which}`] > 0 ? void 0 : { feeder: now[`feeder${which}`], outer: now[`outer${which}`], inner: now[`inner${which}`] };
  }
  function split(kilograms) {
    const feeder = clamp(kilograms, 0, TANKS.feeder), outer = clamp(kilograms - feeder, 0, TANKS.outer);
    return { feeder, outer, inner: Math.max(0, kilograms - feeder - outer) };
  }

  // src/kit/route.ts
  function nearest2(route, here, track) {
    let found2 = { index: 1, aside: 0 }, least = Infinity;
    for (let index = 1; index < route.length; index++) {
      const leg2 = course(route[index - 1], route[index]), away2 = course(route[index - 1], here);
      const angle2 = (away2.bearing - leg2.bearing) * Math.PI / 180, along2 = away2.distance * Math.cos(angle2);
      const aside = away2.distance * Math.sin(angle2);
      let far2 = along2 < 0 ? away2.distance : along2 > leg2.distance ? course(route[index], here).distance : Math.abs(aside);
      if (track !== void 0 && Math.abs(between(track, leg2.bearing)) > 90) far2 += 5;
      if (far2 < least) [found2, least] = [{ index, aside }, far2];
    }
    return found2;
  }
  var number = (value3) => typeof value3 === "number" ? value3 : NaN;
  function read3(plan2) {
    var _a, _b, _c;
    const found2 = [];
    for (const one of Array.isArray(plan2 == null ? void 0 : plan2.waypoints) ? plan2.waypoints : []) {
      const place2 = (_a = one == null ? void 0 : one.lla) != null ? _a : one, lat = number(place2 == null ? void 0 : place2.lat), lon = number((_b = place2 == null ? void 0 : place2.long) != null ? _b : place2 == null ? void 0 : place2.lon);
      const ident = String((one == null ? void 0 : one.ident) || String((_c = one == null ? void 0 : one.icao) != null ? _c : "").slice(7).trim());
      if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat || lon)) found2.push({ ident, lat, lon });
    }
    return found2;
  }
  var EVERY = 5;
  var PATIENCE = 60;
  var Route = class {
    constructor(sources9, patience = PATIENCE) {
      this.fixes = [];
      /** The source that answered, 0 for none. */
      this.source = 0;
      this.name = "none";
      this.wait = 0;
      this.busy = false;
      this.sources = sources9;
      this.patience = patience;
    }
    update(seconds) {
      this.wait -= seconds;
      if (this.wait <= 0 && !this.busy) {
        this.wait = EVERY;
        this.busy = true;
        this.first().then(() => {
          this.busy = false;
        });
      }
      return this.fixes;
    }
    async first() {
      for (const { number: number4, name, ask: ask2 } of this.sources) {
        const fixes = await this.answer(ask2);
        if (fixes.length > 1) {
          Object.assign(this, { fixes, source: number4, name });
          return;
        }
      }
      Object.assign(this, { fixes: [], source: 0, name: "none" });
    }
    /** What the source says; nothing when it throws, refuses or keeps silent. */
    answer(ask2) {
      return new Promise((done) => {
        const late = setTimeout(() => done([]), this.patience * 1e3);
        const end = (fixes) => {
          clearTimeout(late);
          done(fixes);
        };
        Promise.resolve().then(ask2).then((fixes) => end(Array.isArray(fixes) ? fixes : []), () => end([]));
      });
    }
  };

  // src/mfd/layout.ts
  var LEFT2 = 32;
  var RIGHT2 = 698;
  var MIDDLE2 = 365;
  var LINE = 592;
  var FOOT2 = 776;
  var WALLS = [160, 562];
  var ARC2 = { x: MIDDLE2, y: 428, half: 159, full: 318, open: 60 };
  var PLAN3 = { x: MIDDLE2, y: 322, radius: 170 };
  var ROSE = { x: MIDDLE2, y: 318, radius: 218 };
  var PROFILE = { x: 206, y: (LINE + FOOT2) / 2, reach: 2e4 };

  // src/mfd/others.ts
  var OTHER = 1;
  var NEAR = 2;
  var ALERT = 3;
  var THREAT = 4;
  var VIEWS = [[2700, 2700], [7e3, 2700], [2700, 7e3]];
  var SIZE = 10;
  var PATTERN = [
    [-90, 2, ALERT, -200, 1],
    [90, 2, THREAT, 200, 0],
    [33, 3.6, NEAR, -1e3, -1],
    [-33, 3.6, OTHER, 1e3, 0]
  ];
  var inside = (x, y) => Math.hypot(x - ARC2.x, y - ARC2.y) < ARC2.full && (Math.abs(x - ARC2.x) <= 275 && y <= 496 || x >= 120 && x <= 576 && y <= 556);
  function tagged(above, pressure2) {
    if (pressure2 !== void 0) return String(Math.max(0, Math.round((pressure2 + above) / 100))).padStart(3, "0");
    const hundreds = Math.round(above / 100), figure3 = String(Math.min(99, Math.abs(hundreds))).padStart(2, "0");
    return (hundreds > 0 ? "+" : hundreds < 0 ? "-" : "") + figure3;
  }
  function others(now, chart2) {
    var _a;
    if (Math.round(now.trafficState) === TESTS) {
      return PATTERN.map(([bearing3, miles, seen3, above, way2]) => {
        const [x, y] = polar(chart2.x, chart2.y, bearing3, miles * chart2.scale);
        return { x, y, seen: seen3, way: way2, tag: tagged(above, void 0), over: above >= 0 };
      }).filter(({ x, y }) => inside(x, y));
    }
    const all2 = SLOTS.map((at) => {
      const code3 = Math.round(now[`otherSeen${at}`]);
      return {
        seen: code3 % 10,
        way: Math.floor(code3 / 10) - 1,
        above: now[`otherAlt${at}`] - now.trueAltitude,
        lat: now[`otherLat${at}`],
        lon: now[`otherLon${at}`]
      };
    }).filter((one) => one.seen > 0);
    const alerts = all2.some((one) => one.seen >= ALERT);
    const [up, down3] = (_a = VIEWS[Math.round(now.trafficView)]) != null ? _a : VIEWS[0];
    const pressure2 = on2(now.trafficLevels) && !alerts ? now.pressureAltitude : void 0;
    const seen2 = all2.filter((one) => one.seen >= ALERT || one.above <= up && one.above >= -down3);
    return seen2.map((one) => {
      let [x, y] = project(chart2, one);
      const whole = [[0, -SIZE], [SIZE, 0], [0, SIZE], [-SIZE, 0]].every(([far2, high2]) => inside(x + far2, y + high2));
      if (!whole && one.seen < ALERT) return void 0;
      if (!inside(x, y)) {
        const [far2, high2] = [x - chart2.x, y - chart2.y], long2 = Math.hypot(far2, high2);
        let out = Math.min(long2, ARC2.full - 1);
        const place2 = () => [chart2.x + far2 / long2 * out, chart2.y + high2 / long2 * out];
        while (out > 0 && !inside(...place2())) out -= 1;
        [x, y] = place2();
      }
      return { x, y, seen: one.seen, way: one.way, tag: tagged(one.above, pressure2), over: one.above >= 0 };
    }).filter((one) => !!one).sort((a, b) => a.seen - b.seen);
  }
  var COLOURS2 = { [ALERT]: "amber", [THREAT]: "red" };
  function drawOthers(pen, all2) {
    var _a;
    for (const { x, y, seen: seen2, tag, over, way: way2 } of all2) {
      const colour2 = (_a = COLOURS2[seen2]) != null ? _a : "cyan", full = { colour: colour2, fill: colour2, width: 2 };
      if (seen2 === THREAT) pen.box(x - SIZE, y - SIZE, 2 * SIZE, 2 * SIZE, full);
      else if (seen2 === ALERT) pen.arc(x, y, SIZE, 0, 360, full);
      else {
        pen.shape(
          [[x, y - SIZE], [x + SIZE, y], [x, y + SIZE], [x - SIZE, y]],
          seen2 === NEAR ? full : { colour: colour2, fill: "black", width: 2 }
        );
      }
      pen.text(tag, clamp(x, ARC2.x - 250, ARC2.x + 250), y + (over ? -21 : 22), { colour: colour2, size: 17 });
      if (!way2) continue;
      const at = x + SIZE + 9, tip2 = y - way2 * 10;
      pen.line([[at, y + way2 * 10], [at, tip2]], { colour: colour2, width: 2 });
      pen.line([[at - 5, tip2 + way2 * 7], [at, tip2], [at + 5, tip2 + way2 * 7]], { colour: colour2, width: 2 });
    }
  }

  // src/mfd/map.ts
  var MOST3 = 16;
  var SOON = 60;
  var RING = 2;
  var NEAR2 = 25;
  var MOVES = 40;
  function ahead(now) {
    const { route, wpId } = now;
    let at = -1;
    route.forEach((fix, i) => {
      if (fix.ident === wpId && (at < 0 || Math.abs(i - now.wpIndex) < Math.abs(at - now.wpIndex))) at = i;
    });
    const track = now.groundSpeed > MOVES ? now.track - now.heading + now.trueHeading : void 0;
    if (at < 0 && route.length > 1) at = nearest2(route, now, track).index;
    if (at < 0) {
      const known = wpId !== "" && (now.wpLat !== 0 || now.wpLon !== 0);
      return { fixes: known ? [{ ident: wpId, lat: now.wpLat, lon: now.wpLon }] : [], active: 0 };
    }
    const first = Math.max(0, at - 1);
    return { fixes: route.slice(first, first + MOST3), active: at - first };
  }
  function chart(now, chosen2, middle) {
    const range2 = RANGES[chosen2.range];
    if (chosen2.format === "plan") return { middle, x: PLAN3.x, y: PLAN3.y, up: 0, scale: PLAN3.radius / range2 };
    const { x, y, radius: radius2 } = chosen2.format === "rose" ? ROSE : __spreadProps(__spreadValues({}, ARC2), { radius: ARC2.full });
    return { middle, x, y, up: now.trueHeading, scale: radius2 / range2 };
  }
  function map(now, chosen2, lit2) {
    const here = { lat: now.lat, lon: now.lon }, plan2 = chosen2.format === "plan", range2 = RANGES[chosen2.range];
    const arc2 = chosen2.format === "arc";
    const { fixes, active: active2 } = on2(now.failHeading) || on2(now.failNav) ? { fixes: [], active: 0 } : ahead(now);
    const scrolled = fixes[clamp(active2 + chosen2.scroll, 0, Math.max(0, fixes.length - 1))];
    const drawn = chart(now, chosen2, plan2 && scrolled ? scrolled : here), places = fixes.map((fix) => project(drawn, fix));
    const [x, y] = project(drawn, here), soon = now.wpTime < SOON && now.groundSpeed > 30;
    const points = chosen2.idents ? fixes.map((fix, i) => ({
      x: places[i][0],
      y: places[i][1],
      colour: i === active2 ? "magenta" : "white",
      ident: i === active2 && soon && !lit2 ? "" : fix.ident
    })) : [];
    const cursor2 = chosen2.format === "rose" ? void 0 : chosen2.cursor;
    if ((cursor2 == null ? void 0 : cursor2.to) !== void 0 && scrolled) {
      const { bearing: bearing3, distance: distance2 } = course(here, scrolled);
      Object.assign(cursor2, { bearing: bearing3 - now.trueHeading + now.heading, distance: distance2 });
    }
    const spot2 = cursor2 && spotOf(now, cursor2);
    const level2 = levelOff(now) * drawn.scale;
    const traffic = arc2 && chosen2.tcas && range2 <= NEAR2;
    return {
      points,
      line: places,
      gaps: fixes.map((fix, i) => fix.gap ? i : 0).filter(Boolean),
      ends: [["TOC", now.toc], ["TOD", now.tod]].map(([name, far2]) => ({ name, at: onWay(
        now,
        fixes,
        active2,
        far2
      ) })).filter((one) => one.at).map(({ name, at }) => {
        const [x2, y2] = project(drawn, at);
        return { x: x2, y: y2, name };
      }),
      holds: fixes.filter((fix) => fix.hold).map((fix) => racetrack(fix, fix.hold, fix.feet || now.altitude).map((spot3) => project(drawn, spot3))),
      cursor: spot2 && project(drawn, spot2),
      aircraft: { x, y, turn: plan2 ? now.trueHeading : 0 },
      cursorText: cursor2 ? `${Math.round((cursor2.bearing % 360 + 360) % 360)}\xB0/${cursor2.distance.toFixed(1)}NM` : "",
      labels: String(arc2 ? range2 / 2 : range2),
      level: arc2 && level2 < ARC2.full ? level2 : 0,
      traffic: traffic ? RING * drawn.scale : 0,
      others: traffic && !on2(now.failHeading) ? others(now, drawn) : []
    };
  }
  function onWay({ wpDistance }, fixes, active2, far2) {
    let left5 = far2 - wpDistance;
    for (let i = Math.max(1, active2); far2 > 0 && i < fixes.length; i++) {
      const back = course(fixes[i], fixes[i - 1]);
      if (i > active2) left5 -= back.distance;
      if (left5 <= 0) return beyond(fixes[i], back.bearing, -left5);
    }
    return void 0;
  }
  var spotOf = (now, { bearing: bearing3, distance: distance2 }) => beyond(now, bearing3 - now.heading + now.trueHeading, distance2);
  function levelOff(now) {
    const way2 = now.selAltitude - now.altitude, minutes2 = way2 / now.vertical;
    return Math.abs(now.vertical) < 200 || Math.abs(way2) < 100 || minutes2 < 0 || on2(now.ground) ? 0 : minutes2 * now.groundSpeed / 60;
  }
  var STEPS = 5;
  function heights(now) {
    const { fixes, active: active2 } = ahead(now), found2 = [];
    let far2 = now.wpDistance;
    if (on2(now.failNav) || now.wpId === "" || far2 < 0) return [];
    for (let i = active2; i < fixes.length && found2.length < STEPS; i++) {
      const fix = fixes[i], feet = i === active2 ? fix.feet || now.wpAltitude : fix.feet;
      if (i > active2 && fix.gap) break;
      if (i > active2) far2 += course(fixes[i - 1], fix).distance;
      if (feet && feet > 0) found2.push(__spreadProps(__spreadValues({}, fix), { feet, far: far2 }));
    }
    return found2;
  }
  function profile(now, chosen2) {
    const long2 = WALLS[1] - PROFILE.x, scale5 = (FOOT2 - LINE) / 2 / PROFILE.reach;
    const up = (feet) => PROFILE.y - clamp((feet - now.altitude) * scale5, -86, 86);
    const wide = long2 / RANGES[chosen2.range], away2 = Math.abs(now.selAltitude - now.altitude) <= PROFILE.reach;
    const per = now.groundSpeed > 60 ? now.vertical / now.groundSpeed * 60 / wide * scale5 : 0;
    const steep2 = clamp(per, -5, 5), far2 = Math.min(long2, 80 / Math.max(1e-3, Math.abs(steep2)));
    return {
      selected: away2 && now.selAltitude > 0 ? up(now.selAltitude) : void 0,
      points: heights(now).filter(({ far: far3 }) => far3 * wide < long2 - 40).map(({ ident, feet = 0, far: far3, limit: limit2 = "at" }) => ({
        x: PROFILE.x + far3 * wide,
        y: up(feet),
        ident,
        limit: limit2,
        feet: feet < 18e3 ? String(Math.round(feet)) : `FL${Math.round(feet / 100)}`,
        colour: ident === now.wpId ? "magenta" : "white"
      })),
      climb: per ? [PROFILE.x + far2, PROFILE.y - steep2 * far2] : void 0
    };
  }

  // src/mfd/menu.ts
  var FORMATS = ["arc", "rose", "plan"];
  var nothing = () => {
  };
  var ground = (now) => stands(now);
  var flip = (send, name, value3) => {
    send.push(["L:DO328_" + name, "number", on2(value3) ? 0 : 1]);
  };
  var opens = (words3, menu) => ({ words: words3, press: (_now, chosen2) => {
    chosen2.menu = menu;
  } });
  var toggle = (words3, key) => ({
    words: words3,
    press: (_now, chosen2) => {
      chosen2[key] = !chosen2[key];
    },
    mark: (chosen2) => chosen2[key] ? "*" : ""
  });
  var preset = (key) => __spreadProps(__spreadValues({}, key), {
    press: (now, chosen2, send) => {
      var _a;
      (_a = key.press) == null ? void 0 : _a.call(key, now, chosen2, send);
      chosen2.fixed = true;
    }
  });
  var system = (words3, page, more = {}) => __spreadValues({
    words: words3,
    page,
    press: (_now, chosen2) => {
      chosen2.page = page;
    },
    mark: (chosen2) => chosen2.page === page ? "*" : ""
  }, more);
  var scroll = (words3, way2) => ({
    words: words3,
    press(now, chosen2) {
      const last = Math.max(0, now.route.length - 1);
      chosen2.scroll = Math.max(0, Math.min(last, chosen2.scroll + way2));
      if (chosen2.format === "arc") chosen2.cursor = { to: chosen2.scroll, bearing: 0, distance: 0 };
    }
  });
  var test = (words3, at, there2) => ({ words: words3, press: nothing, mark: (chosen2) => chosen2.held === at ? "*" : "", there: there2 });
  var counter = (words3, which) => ({
    words: (now) => {
      var _a;
      return words3 + "\n" + ((_a = left(now, which)) != null ? _a : "----");
    },
    press: (_now, chosen2) => {
      chosen2.setting = chosen2.setting === which ? 0 : which;
    },
    mark: (chosen2, now) => {
      var _a;
      return chosen2.setting === which ? "*" : String((_a = left(now, which)) != null ? _a : "");
    },
    full: (chosen2) => chosen2.setting === which
  });
  var cool = (words3, which) => ({ words: words3, press: (_now, chosen2) => {
    chosen2.hottest[which] = -Infinity;
  } });
  var NEXT2 = (menu) => opens("NEXT", menu);
  function menuOf(page) {
    var _a;
    const names2 = Object.keys(MENUS);
    return (_a = names2.find((name) => MENUS[name].keys.some((key) => (key == null ? void 0 : key.page) === page))) != null ? _a : "SYSTEM 1/3";
  }
  var SYSTEM = {
    words: "SYSTEM",
    press(_now, chosen2) {
      var _a, _b;
      chosen2.page = (_b = (_a = chosen2.armed) == null ? void 0 : _a.page) != null ? _b : chosen2.page;
      chosen2.menu = chosen2.armed ? menuOf(chosen2.armed.page) : "SYSTEM 1/3";
      chosen2.armed = void 0;
    },
    mark: (chosen2) => chosen2.armed ? "*" : "",
    colour: (chosen2) => {
      var _a;
      return (_a = chosen2.armed) == null ? void 0 : _a.colour;
    }
  };
  var RADAR_KNOB = (chosen2) => chosen2.turns;
  var MENUS = {
    "MAIN 1/2": {
      back: "MAIN 2/2",
      // the manual does not say how to get there: estimate
      keys: [
        opens("DISPLAY", "DISPLAY"),
        opens("RADAR", "RADAR"),
        SYSTEM,
        // only with the arc and the plan, PDF page 490
        { words: "FMS", press: (_now, chosen2) => {
          if (chosen2.format !== "rose") chosen2.menu = "FMS";
        } },
        { words: "MFD\nFORMAT", press(_now, chosen2) {
          chosen2.format = FORMATS[(FORMATS.indexOf(chosen2.format) + 1) % FORMATS.length];
        } }
      ]
    },
    "MAIN 2/2": {
      back: "MAIN 1/2",
      keys: [
        opens("TEST", "TEST"),
        {
          words: "EXCEED",
          press: (_now, chosen2) => {
            chosen2.exceed = !chosen2.exceed;
          },
          mark: (chosen2) => chosen2.exceed ? "*" : "",
          there: ground
        },
        { words: "GND\nMAINT", press: nothing, there: ground },
        {
          words: "FWC2\nMSG",
          press: (_now, chosen2) => {
            chosen2.second = !chosen2.second;
          },
          mark: (chosen2) => chosen2.second ? "*" : "",
          there: (_now, side2) => side2 === 2
        },
        // a second push takes it back, estimate
        {
          words: "INHIBIT\nCANCEL",
          press: (now, _chosen, send) => flip(send, "INHIBIT_CANCEL", now.uninhibited),
          mark: (_chosen, now) => on2(now.uninhibited) ? "*" : ""
        }
      ]
    },
    DISPLAY: {
      back: "MAIN 1/2",
      heads: [["PFD", 1, 2], ["MFD", 3, 5]],
      keys: [
        {
          words: "FD",
          press: (now, _chosen, send) => flip(send, "FD_OFF", now.directorOff),
          mark: (_chosen, now) => on2(now.directorOff) ? "" : "*"
        },
        {
          words: "SC CP",
          press: (now, _chosen, send) => flip(send, "FD_CROSS", now.cross),
          mark: (_chosen, now) => on2(now.cross) ? "CP" : "SC"
        },
        toggle("RADAR", "radar"),
        toggle("TCAS", "tcas"),
        void 0
      ]
    },
    RADAR: {
      back: "MAIN 1/2",
      knob: RADAR_KNOB,
      keys: [
        {
          words: "STBY\nTEST",
          press: (_now, chosen2) => {
            chosen2.mode = chosen2.mode === "STBY" ? "TEST" : "STBY";
          },
          mark: (chosen2) => chosen2.mode
        },
        {
          words: "WX\nGMAP",
          press: (_now, chosen2) => {
            chosen2.mode = chosen2.mode === "WX" ? "GMAP" : "WX";
          },
          mark: (chosen2) => chosen2.mode
        },
        { words: "GAIN\nPRE VAR", press(_now, chosen2) {
          chosen2.fixed = !chosen2.fixed;
          chosen2.turns = chosen2.fixed ? "RNG" : "GAIN";
        }, mark: (chosen2) => chosen2.fixed ? "PRE" : "VAR" },
        {
          words: "TILT",
          press: (_now, chosen2) => {
            chosen2.turns = chosen2.turns === "TILT" ? "RNG" : "TILT";
          },
          mark: (chosen2) => chosen2.turns === "TILT" ? "*" : ""
        },
        opens("RADAR\nSUB", "RADAR SUB")
      ]
    },
    "RADAR SUB": {
      back: "RADAR",
      // both put the gain back to its preset one: PDF pages 859 and 860
      keys: [
        toggle("SECTOR", "sector"),
        preset(toggle("TGT", "target")),
        void 0,
        preset(toggle("RCT", "react")),
        void 0
      ]
    },
    FMS: {
      back: "MAIN 1/2",
      keys: [
        toggle("WAYPNT\nIDENT", "idents"),
        toggle("NAVAID\nAIRPRT", "stations"),
        scroll("SCROLL\nFORE", 1),
        scroll("SCROLL\nBACK", -1),
        opens("CURSOR", "CURSOR")
      ]
    },
    CURSOR: {
      back: "FMS",
      knob: (chosen2) => chosen2.aims || "RNG",
      keys: [
        // the unit gets it in its scratch pad: estimate, the manual only says that it is sent
        { words: "XFER", press(now, { cursor: cursor2 }, send) {
          const at = cursor2 && !on2(now.failHeading) && !on2(now.failNav) && spotOf(now, cursor2);
          if (at) {
            send.push(
              [CURSOR.lat, "number", at.lat],
              [CURSOR.lon, "number", at.lon],
              [CURSOR.count, "number", now.handed + 1]
            );
          }
        } },
        {
          words: "CLEAR",
          press: (_now, chosen2) => {
            Object.assign(chosen2, { cursor: void 0, aims: "", scroll: 0 });
          }
        },
        scroll("SCROLL\nFORE", 1),
        scroll("SCROLL\nBACK", -1),
        {
          words: "CURSOR\nBRG DIS",
          press: (_now, chosen2) => {
            chosen2.aims = chosen2.aims === "BRG" ? "DIS" : "BRG";
          },
          mark: (chosen2) => chosen2.aims
        }
      ]
    },
    "SYSTEM 1/3": {
      back: "MAIN 1/2",
      knob: "",
      keys: [
        system("FLIGHT\nCONTROL", "FLIGHT CONTROL"),
        system("HYDR", "HYDR"),
        system("ENGINE", "ENGINE"),
        system("FUEL", "FUEL", { press(_now, chosen2) {
          if (chosen2.page === "FUEL") chosen2.menu = "FUEL SET";
          chosen2.page = "FUEL";
        } }),
        NEXT2("SYSTEM 2/3")
      ]
    },
    "SYSTEM 2/3": {
      back: "MAIN 1/2",
      knob: "",
      keys: [
        system("ELECTR", "ELECTR"),
        system("ECS", "ECS"),
        system("ICE\nPROTECT", "ICE PROTECT"),
        system("APU", "APU"),
        NEXT2("SYSTEM 3/3")
      ]
    },
    "SYSTEM 3/3": {
      back: "MAIN 1/2",
      knob: "",
      keys: [
        system("CPCS/\nOXYGEN", "CPCS OXYGEN"),
        system("DOORS", "DOORS"),
        system("SYS\nMAINT", "SYS MAINT", { hold: (_now, chosen2) => {
          chosen2.menu = "MAX BRAKE TEMP RESET";
        } }),
        system("SENSOR\nDATA", "SENSOR DATA", { there: ground }),
        NEXT2("SYSTEM 1/3")
      ]
    },
    "FUEL SET": {
      back: "SYSTEM 1/3",
      knob: "FUEL",
      keys: [
        counter("LMAN", 1),
        { words: "RESET\nUSED", press(now, _chosen, send) {
          const [left5, right3] = pair2(now, "used");
          send.push(["L:DO328_FUEL_USED_FROM_LH", "number", left5], ["L:DO328_FUEL_USED_FROM_RH", "number", right3]);
        } },
        void 0,
        {
          words: "ACTUAL\nCALC",
          press: (now, _chosen, send) => flip(send, "FUEL_CALCULATED", now.calculated),
          mark: (_chosen, now) => on2(now.calculated) ? "CALC" : "ACTUAL"
        },
        counter("RMAN", 2)
      ]
    },
    TEST: {
      back: "MAIN 2/2",
      keys: [
        test("RADALT", 1),
        test("ADC/\nAHRS", 2, ground),
        test("TCAS", 3, ground),
        test("EFIS/\nEICAS", 4, ground),
        test("GPWS", 5, ground)
      ]
    },
    "MAX BRAKE TEMP RESET": {
      back: "SYSTEM 3/3",
      knob: "",
      keys: [cool("L OUTB", 0), cool("L INB", 1), void 0, cool("R INB", 2), cool("R OUTB", 3)]
    }
  };

  // src/mfd/controls.ts
  var HOLD2 = 3;
  var CLICK3 = 1;
  var FUEL = 10;
  var TILT = 0.5;
  var GAIN2 = 5;
  var MOST4 = 1814;
  var KEYS4 = [55, 165, 260, 360, 455, 550];
  var KNOB2 = 695;
  var Controls = class {
    // what the other screens were last told
    constructor(side2, page) {
      this.keys = [0, 1, 2, 3, 4, 5].map(() => new Press());
      this.knob = new Turn(CLICK3);
      this.alert = new Press();
      this.side = side2;
      this.chosen = choices(page);
      if (page) this.chosen.menu = menuOf(page);
    }
    update(now, seconds) {
      const send = [], { chosen: chosen2 } = this, downs = [now.key0, now.key1, now.key2, now.key3, now.key4, now.key5];
      if (this.call !== void 0 && now.call !== this.call) chosen2.armed = read(now.call);
      this.call = now.call;
      downs.forEach((down3, at) => {
        var _a;
        if (!this.keys[at].pressed(down3)) return;
        chosen2.held = at;
        chosen2.heldFor = 0;
        if (at === 0) this.back();
        else (_a = this.key(at, now)) == null ? void 0 : _a.press(now, chosen2, send);
      });
      if (chosen2.armed && chosen2.armed.page === chosen2.page) chosen2.armed = void 0;
      this.hold(downs, now, seconds, send);
      const test2 = chosen2.menu === "TEST" && chosen2.held && this.key(chosen2.held, now) ? chosen2.held : 0;
      if (test2 !== this.test) send.push([`L:DO328_TEST_MFD${this.side}`, "number", test2]);
      this.test = test2;
      const clicks = this.knob.clicks(now.knob);
      if (clicks) this.turn(clicks, now, send);
      if (this.alert.pressed(now.alert)) {
        Object.assign(chosen2, { page: void 0, menu: "MAIN 1/2", format: "arc", range: 0, tcas: true });
      }
      return send;
    }
    key(at, now) {
      var _a, _b;
      const key = MENUS[this.chosen.menu].keys[at - 1];
      return key && ((_b = (_a = key.there) == null ? void 0 : _a.call(key, now, this.side)) != null ? _b : true) ? key : void 0;
    }
    hold(downs, now, seconds, send) {
      var _a, _b;
      const { chosen: chosen2 } = this, at = chosen2.held;
      if (at === void 0) return;
      if (downs[at] <= 0.5) {
        chosen2.held = void 0;
        return;
      }
      const before = chosen2.heldFor;
      chosen2.heldFor += seconds;
      if (before < HOLD2 && chosen2.heldFor >= HOLD2 && at) (_b = (_a = this.key(at, now)) == null ? void 0 : _a.hold) == null ? void 0 : _b.call(_a, now, chosen2, send);
    }
    back() {
      const { chosen: chosen2 } = this, { menu } = chosen2;
      if (menu.startsWith("SYSTEM")) chosen2.page = void 0;
      if (menu === "CURSOR") chosen2.aims = "";
      if (menu === "MAIN 1/2") chosen2.armed = void 0;
      chosen2.setting = 0;
      chosen2.menu = MENUS[menu].back;
    }
    turn(clicks, now, send) {
      var _a;
      const { chosen: chosen2 } = this;
      switch (this.word()) {
        // one step a turn event, however wide the simulator's click is
        case "RNG":
          chosen2.range = clamp(chosen2.range + Math.sign(clicks), 0, RANGES.length - 1);
          break;
        case "GAIN":
          chosen2.gain = clamp(chosen2.gain + clicks * GAIN2, 0, 100);
          break;
        case "TILT":
          chosen2.tilt = clamp(chosen2.tilt + clicks * TILT, -15, 15);
          break;
        case "BRG":
        case "DIS":
          this.move(clicks, now);
          break;
        case "FUEL": {
          const which = chosen2.setting;
          if (!which) break;
          const set = clamp(((_a = left(now, which)) != null ? _a : now[`fuel${which}`]) + clicks * FUEL, 0, MOST4);
          send.push([`L:DO328_FUEL_COUNTED_${which === 1 ? "LH" : "RH"}`, "number", set + now[`used${which}`]]);
        }
      }
    }
    move(clicks, now) {
      var _a;
      const { chosen: chosen2 } = this, { bearing: bearing3, distance: distance2 } = (_a = chosen2.cursor) != null ? _a : { bearing: Math.round(now.heading), distance: RANGES[chosen2.range] / 2 };
      chosen2.cursor = chosen2.aims === "BRG" ? { to: void 0, bearing: circle(bearing3 + clicks), distance: distance2 } : { to: void 0, bearing: bearing3, distance: clamp(distance2 + clicks * RANGES[chosen2.range] / 100, 0, 999) };
    }
    word() {
      const { knob = "RNG" } = MENUS[this.chosen.menu];
      return typeof knob === "string" ? knob : knob(this.chosen);
    }
    picture(now) {
      const { chosen: chosen2 } = this, { heads = [], keys } = MENUS[chosen2.menu];
      const labels = [];
      keys.forEach((_, i) => {
        var _a, _b, _c, _d, _e, _f;
        const key = this.key(i + 1, now);
        if (key) labels.push({
          x: KEYS4[i + 1],
          words: typeof key.words === "string" ? key.words : key.words(now),
          mark: (_b = (_a = key.mark) == null ? void 0 : _a.call(key, chosen2, now)) != null ? _b : "",
          full: (_d = (_c = key.full) == null ? void 0 : _c.call(key, chosen2)) != null ? _d : false,
          colour: (_f = (_e = key.colour) == null ? void 0 : _e.call(key, chosen2)) != null ? _f : "white"
        });
      });
      return {
        title: chosen2.menu,
        knob: this.word(),
        labels,
        heads: heads.map(([words3, first, last]) => ({ words: words3, from: KEYS4[first] - 38, to: KEYS4[last] + 38 }))
      };
    }
  };

  // src/mfd/draw_menu.ts
  var SIZE2 = 16;
  var NARROW = 0.9;
  var TOP3 = 830;
  var ROW3 = 24;
  var long = (words3) => Pen.long(words3, SIZE2, NARROW);
  function label(pen, { x, words: words3, mark: mark2, full, colour: colour2 }, first) {
    const rows = words3.split("\n"), wide = Math.max(...rows.map(long)), all2 = mark2 === "*";
    const frame = (left5, top4, wide2, high2) => pen.box(left5 - 5, top4 - SIZE2 / 2 - 4, wide2 + 10, high2 + 8, { width: 2, colour: colour2, fill: full ? "white" : void 0 });
    if (all2) frame(x - wide / 2, first, wide, SIZE2 + (rows.length - 1) * ROW3);
    rows.forEach((row2, down3) => {
      const columns = row2.split(" "), gap = 14, y = first + down3 * ROW3;
      const pair3 = columns.length > 1 && !all2;
      if (!pair3) {
        if (row2 === mark2) frame(x - long(row2) / 2, y, long(row2), SIZE2);
        pen.text(row2, x, y, { size: SIZE2, narrow: NARROW, colour: all2 && full ? "black" : "white" });
        return;
      }
      let left5 = x - (columns.reduce((sum, one) => sum + long(one), 0) + gap * (columns.length - 1)) / 2;
      for (const one of columns) {
        if (one === mark2) frame(left5, y, long(one), SIZE2);
        pen.text(one, left5, y, { size: SIZE2, narrow: NARROW, align: "left" });
        left5 += long(one) + gap;
      }
    });
  }
  function drawMenu2(pen, { title: title2, heads, knob, labels }) {
    pen.line([[LEFT2, FOOT2], [RIGHT2, FOOT2]], { colour: "cyan" });
    pen.text(title2, MIDDLE2 - 5, 792, { size: 17, narrow: NARROW });
    for (const { words: words3, from, to } of heads) {
      const middle = (from + to) / 2, half2 = long(words3) / 2 + 8;
      pen.line([[from, 811], [middle - half2, 811]], { width: 2 });
      pen.line([[middle + half2, 811], [to, 811]], { width: 2 });
      pen.text(words3, middle, 811, { size: SIZE2, narrow: NARROW });
    }
    for (const one of labels) label(pen, one, heads.length ? TOP3 + 10 : TOP3);
    pen.text(knob, Math.min(KNOB2, RIGHT2 + 5 - long(knob) / 2), 808, { size: SIZE2, narrow: NARROW });
  }

  // src/pfd/layout.ts
  var BALL = { x: 350, y: 290, r: 178, degree: 6.8 };
  var FLAT2 = BALL.r * Math.sin(Math.PI / 3);
  var TAPE = { top: 98, bottom: 482, middle: 290, half: 192 };
  var SPEED = { left: 34, right: 117, knot: 4.85 };
  var ALTITUDE = { left: 590, right: 704, foot: TAPE.half / 550 };
  var ROSE2 = { x: 350, y: 738, r: 180, dot: 48 };
  var VERTICAL = { left: 614, right: 706, middle: 714, half: 118 };
  function outline() {
    const places = [];
    for (let angle2 = -60; angle2 <= 60; angle2 += 5) places.push(polar(BALL.x, BALL.y, angle2, BALL.r));
    for (let angle2 = 120; angle2 <= 240; angle2 += 5) places.push(polar(BALL.x, BALL.y, angle2, BALL.r));
    return places;
  }
  var OUTLINE = outline();

  // src/pfd/draw_words.ts
  var { x: X, y: Y, r: R } = BALL;
  var ACROSS2 = 35;
  var DOWN2 = 33;
  var BELOW = Y + R + 22;
  var BESIDE = X + FLAT2 + 26;
  function boxed(pen, words3, x, y, colour2, size = 18) {
    const rows = words3.split("\n"), wide = Math.max(...rows.map((row2) => row2.length)) * size * 0.8 + 10;
    const high2 = (rows.length * 1.5 - 0.5) * size + 14;
    pen.box(x - wide / 2, y - high2 / 2, wide, high2, { fill: "black", colour: colour2, width: 2 });
    pen.text(words3, x, y - (rows.length - 1) * size * 0.75, { size, colour: colour2 });
  }
  function drawModes(pen, mode3, fail) {
    if (fail || mode3.fail) {
      pen.text("FD FAIL", X, 40, { colour: "amber", size: 22 });
      return;
    }
    pen.text(mode3.armedLateral, 170, 40, { size: 19 });
    pen.text(mode3.lateral, 282, 40, { colour: "green", size: 23 });
    pen.text(mode3.vertical, 402, 40, { colour: "green", size: 23 });
    pen.text(mode3.armedVertical, 513, 40, { size: 19 });
    const left5 = mode3.arrow.includes("\u2190"), right3 = mode3.arrow.includes("\u2192");
    if (!left5 && !right3) return;
    const how = { colour: "green", width: 3.5 };
    pen.line([[X - 20, 72], [X + 20, 72]], how);
    if (left5) pen.line([[X - 12, 64], [X - 21, 72], [X - 12, 80]], how);
    if (right3) pen.line([[X + 12, 64], [X + 21, 72], [X + 12, 80]], how);
  }
  var AUTOPILOT = { on: ["AP", "green"], off: ["AP", "red"], tcs: ["TCS", "white"] };
  function drawAround(pen, ball2, mode3, sources9, tested4) {
    if (mode3.autopilot) {
      const [text3, colour3] = AUTOPILOT[mode3.autopilot];
      pen.text(text3, 184, 128, { colour: colour3, size: 21 });
    }
    if (mode3.categoryTwo && !ball2.declutter) pen.text("CAT 2", 524, 128, { colour: "green", size: 19 });
    if (ball2.fail) boxed(pen, tested4 ? "ATT\nTEST" : "ATT\nFAIL", X, Y - 84, tested4 ? "amber" : "red", 21);
    pen.text(sources9.attitude, 222, 88, { colour: "amber", size: 17 });
    pen.text(sources9.air, 478, 88, { colour: "amber", size: 17 });
    if (ball2.alert) boxed(pen, ball2.alert, X - 108, Y - 58, "amber");
    if (ball2.pushes) boxed(pen, "PUSHER", X - 98, Y - 100, "cyan", 16);
    if (ball2.marker) boxed(pen, ball2.marker.letter, X - 122, Y + 62, ball2.marker.colour, 21);
    if (ball2.ground) boxed(pen, "GPWS", X + 98, Y - 62, "red", 18);
    else if (ball2.glide) boxed(pen, "BELOW\nGLIDE", X + 98, Y - 62, "amber", 16);
    if (ball2.radio) pen.text(ball2.radio.text, X, Y + 122, { colour: ball2.radio.colour, size: 23 });
    if (!ball2.minimum) return;
    const { text: text2, label: label2, colour: colour2 } = ball2.minimum;
    pen.text(text2, 506, 506, { colour: colour2, size: 18, align: "right" });
    pen.text(label2, 516, 506, { colour: text2[0] === "-" ? "cyan" : colour2, size: 18, align: "left" });
  }
  var APART2 = {
    ATT: [X + 104, Y - 100],
    HDG: [430, 526],
    IAS: [76, Y - 94],
    ALT: [652, Y - 94],
    LOC: [X + 112, BELOW - 16],
    GS: [BESIDE, Y + 98],
    RA: [652, Y + 94],
    ENG: [X - 104, Y + 104],
    FWC: [X - 86, Y + 133]
  };
  function drawApart(pen, words3) {
    for (const one of words3) boxed(pen, one, ...APART2[one], "amber", one === "ALT" || one === "RA" ? 18 : 16);
  }
  var BEAM = [[8, -5], [22, -13], [22, 13], [8, 5]];
  var PATH = [[-8, 0], [-24, -11], [-24, 11]];
  function drawDeviations(pen, { lateral, slope: slope3 }) {
    if (lateral) {
      for (const dot of [-2, -1, 1, 2]) pen.arc(X + dot * ACROSS2, BELOW, 4.5, 0, 360, { width: 2.5 });
      pen.box(X - 6, BELOW - 9, 12, 18, { width: 2.5 });
      const at = lateral.at;
      if (at !== void 0) {
        pen.at(X + at * ACROSS2, BELOW, 90, () => pen.shape(BEAM, { fill: lateral.colour, bare: true }));
      }
    }
    if (!slope3) return;
    for (const dot of [-2, -1, 1, 2]) pen.arc(BESIDE, Y + dot * DOWN2, 4.5, 0, 360, { width: 2.5 });
    pen.box(BESIDE - 9, Y - 6, 18, 12, { width: 2.5 });
    const { beam, path } = slope3;
    if (beam !== void 0) {
      pen.at(BESIDE, Y + beam * DOWN2, 0, () => pen.shape(BEAM, { fill: slope3.colour, bare: true }));
    }
    if (path !== void 0) {
      pen.at(BESIDE, Y + path * DOWN2, 0, () => pen.shape(PATH, { fill: "magenta", bare: true }));
    }
    if (slope3.vta) pen.text("VTA", BESIDE, Y - DOWN2 * 2 - 36, { colour: "magenta", size: 17 });
    if (slope3.failed) pen.text("G\nS", BESIDE + 21, Y - DOWN2 * 2 + 4, { colour: "red", size: 17 });
  }

  // src/kit/test_pattern.ts
  var BANDS = [
    ["green", 0.2, 0.31],
    ["yellow", 0.31, 0.4],
    ["red", 0.4, 0.51],
    ["magenta", 0.51, 0.6]
  ];
  var FIELD = [0.6, 0.85, 0.955, 1];
  var AIM = 9;
  function testPattern(pen, x, y, radius2, { react, target, open: open4 }) {
    const band3 = (colour2, from, to, wide = open4) => {
      const many = Math.ceil(wide / 5), at = (i, far2) => polar(x, y, i * wide / many, far2 * radius2);
      const steps2 = Array.from({ length: 2 * many + 1 }, (_, i) => i - many);
      pen.shape([...steps2.map((i) => at(i, to)), ...steps2.reverse().map((i) => at(i, from))], { fill: colour2, bare: true });
    };
    for (const [colour2, from, to] of BANDS) band3(colour2, from, to);
    const [low, noise, high2, end] = FIELD;
    if (react) {
      band3("cyan", low, noise);
      band3("cyan", high2, end);
    }
    for (let i = 0; i < 4; i++) {
      pen.arc(
        x,
        y,
        (noise + (high2 - noise) * (i + 0.5) / 4) * radius2,
        -open4,
        open4,
        { colour: react ? "magenta" : "blue", width: 2, dash: [2 + i % 2 * 3, 7] }
      );
    }
    if (target) band3("red", (low + noise) / 2, end, AIM);
  }

  // src/mfd/draw_map.ts
  var NAMES2 = { 0: "N", 90: "E", 180: "S", 270: "W" };
  var named = (angle2) => {
    var _a;
    return (_a = NAMES2[circle(angle2)]) != null ? _a : String(circle(angle2) / 10);
  };
  function card(pen, x, y, radius2, up, open4) {
    for (const mark2 of marks(up - open4, up + open4, 5)) {
      const angle2 = mark2 - up, long2 = mark2 % 10 ? 12 : 22;
      if (open4 === 180 && angle2 === -180) continue;
      pen.line([polar(x, y, angle2, radius2), polar(x, y, angle2, radius2 - long2)]);
      if (mark2 % 30) continue;
      pen.at(...polar(x, y, angle2, radius2 - 40), angle2, () => pen.text(named(mark2), 0, 0, { size: 20 }));
    }
  }
  var AIRCRAFT = [
    [0, -24],
    [4, -17],
    [4, -7],
    [25, 6],
    [25, 11],
    [4, 5],
    [3, 16],
    [11, 22],
    [11, 26],
    [0, 23],
    [-11, 26],
    [-11, 22],
    [-3, 16],
    [-4, 5],
    [-25, 11],
    [-25, 6],
    [-4, -7],
    [-4, -17]
  ];
  function aircraft(pen, x, y, turn2) {
    pen.at(x, y, turn2, () => pen.shape(AIRCRAFT, { width: 2.5 }));
  }
  function star(pen, x, y, colour2, size = 11) {
    const near = size * 0.28;
    pen.shape([
      [x, y - size],
      [x + near, y - near],
      [x + size, y],
      [x + near, y + near],
      [x, y + size],
      [x - near, y + near],
      [x - size, y],
      [x - near, y - near]
    ], { colour: colour2, fill: "black", width: 2 });
  }
  function plan(pen, { line: line2, gaps, points, holds = [], ends = [] }) {
    const cuts = [0, ...gaps, line2.length];
    cuts.slice(1).forEach((end, i) => {
      if (end - cuts[i] > 1) pen.line(line2.slice(cuts[i], end), { width: 2, colour: "magenta" });
    });
    for (const way2 of holds) pen.line(way2, { width: 2, colour: "magenta" });
    for (const { x, y, name } of ends) {
      pen.arc(x, y, 6, 0, 360, { colour: "magenta", fill: "black", width: 2 });
      pen.text(name, x - 14, y - 3, { size: 17, align: "right", colour: "magenta", narrow: 0.95 });
    }
    for (const { x, y, ident, colour: colour2 } of points) {
      star(pen, x, y, colour2);
      pen.text(ident, x + 16, y - 3, { size: 17, align: "left", colour: colour2, narrow: 0.95 });
    }
  }
  function cursor(pen, { cursor: cursor2, aircraft: aircraft4 }) {
    if (!cursor2) return;
    const [x, y] = cursor2;
    pen.line([[aircraft4.x, aircraft4.y], cursor2], { colour: "cyan", width: 2, dash: [8, 8] });
    pen.box(x - 8, y - 8, 16, 16, { colour: "cyan", fill: "black", width: 2 });
  }
  var BELOW2 = [[640, 496], [576, 496], [576, 556], [120, 556], [120, 510], [90, 510]];
  var RIM = [-60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60].map((angle2) => polar(ARC2.x, ARC2.y, angle2, ARC2.full - 1));
  var HOLE = [...RIM, ...BELOW2];
  var FIELD2 = [[96, 92], [640, 92], ...BELOW2.slice(0, -2), [120, 510], [96, 510]];
  function drawArc(pen, { map: map2, up, bug: bug2, drift, tested: tested4 }) {
    const { x, y, half: half2, full, open: open4 } = ARC2;
    if (tested4) testPattern(pen, x, y, full, tested4);
    pen.arc(x, y, full, -open4, open4);
    card(pen, x, y, full, up != null ? up : 0, open4);
    pen.arc(x, y, half2, -84, 84, { width: 2 });
    for (const side2 of [-1, 1]) pen.text(map2.labels, x + side2 * half2, y + 6, { size: 18 });
    if (map2.traffic) {
      for (let angle2 = 0; angle2 < 360; angle2 += 30) {
        pen.arc(...polar(x, y, angle2, map2.traffic), 2, 0, 360, { fill: "white", width: 1 });
      }
    }
    pen.inside(HOLE, () => {
      plan(pen, map2);
      if (map2.level) pen.arc(x, y, map2.level, -14, 14, { colour: "green", dash: [9, 7] });
      cursor(pen, map2);
      drawOthers(pen, map2.others);
    });
    if (bug2) {
      pen.at(x, y, bug2.angle, () => {
        if (bug2.off) {
          const way2 = bug2.off * 26;
          pen.shape([[way2, -full - 12], [0, -full - 3], [0, -full - 21]], { colour: "cyan", fill: "cyan" });
        } else {
          pen.shape([
            [-17, -full],
            [-17, -full - 11],
            [-6, -full - 11],
            [0, -full - 2],
            [6, -full - 11],
            [17, -full - 11],
            [17, -full]
          ], { colour: "cyan", fill: "cyan", width: 1 });
        }
      });
    }
    if (drift !== void 0 && Math.abs(drift) < open4) {
      pen.at(x, y, drift, () => pen.text("T", 0, -full - 10, { size: 16, colour: "magenta", width: 3 }));
    }
    if (up === void 0) pen.text("HDG\nFAIL", x, 190, { colour: "red", size: 22 });
    aircraft(pen, x, y, 0);
  }
  function drawPlan(pen, { map: map2, up }) {
    const { x, y, radius: radius2 } = PLAN3;
    pen.arc(x, y, radius2, -84, 84, { width: 2 });
    pen.arc(x, y, radius2, 96, 264, { width: 2 });
    for (const side2 of [-1, 1]) pen.text(map2.labels, x + side2 * radius2, y, { size: 18 });
    pen.inside(FIELD2, () => {
      plan(pen, map2);
      if (up !== void 0) aircraft(pen, map2.aircraft.x, map2.aircraft.y, map2.aircraft.turn);
      cursor(pen, map2);
    });
    if (up === void 0) pen.text("HDG FAIL", x, y - radius2 + 24, { colour: "red", size: 22 });
  }

  // src/mfd/draw_rose.ts
  var DOT = 44;
  var BAR = 88;
  var END2 = 196;
  function pointers(pen, { pointers: pointers2 }) {
    const { x, y } = ROSE;
    pointers2.forEach((one, i) => {
      if (!one) return;
      const colour2 = i ? "white" : "cyan", low = 486 + i * 26;
      if (i) pen.shape([[42, low - 9], [51, low], [42, low + 9], [33, low]], { colour: colour2, width: 2 });
      else pen.arc(42, low, 8, 0, 360, { colour: colour2, width: 2 });
      pen.text(one.word, 58, low, { size: 18, align: "left", colour: colour2 });
      if (one.bearing === void 0) return;
      pen.at(x, y, one.bearing, () => {
        pen.line([[0, -END2 + 16], [0, -BAR - 12]], { colour: colour2, width: 2 });
        pen.line([[0, BAR + 12], [0, END2]], { colour: colour2, width: 2 });
        const head = { colour: colour2, fill: "black", width: 2 };
        if (i) pen.shape([[0, -END2], [8, -END2 + 13], [0, -END2 + 26], [-8, -END2 + 13]], head);
        else pen.arc(0, -END2 + 12, 9, 0, 360, head);
      });
    });
  }
  function course2(pen, { course: course6, colour: colour2 }) {
    if (!course6) return;
    const { angle: angle2, lateral, to } = course6;
    pen.at(ROSE.x, ROSE.y, angle2, () => {
      for (const dot of [-2, -1, 1, 2]) pen.arc(dot * DOT, 0, 6, 0, 360, { width: 2 });
      pen.line([[0, -END2 + 18], [0, -BAR]], { colour: colour2, width: 5 });
      pen.shape([[0, -END2], [11, -END2 + 24], [-11, -END2 + 24]], { colour: colour2, fill: colour2, width: 1 });
      pen.line([[0, BAR], [0, END2]], { colour: colour2, width: 5 });
      if (Number.isFinite(lateral)) {
        pen.line([[lateral * DOT, -BAR + 8], [lateral * DOT, BAR - 8]], { colour: colour2, width: 5 });
      }
      if (to) pen.shape([[0, -to * 62], [13, -to * 38], [-13, -to * 38]], { fill: "white", width: 1 });
    });
  }
  function slope(pen, { slope: slope3, colour: colour2 }) {
    if (slope3 === void 0) return;
    const x = 648, { y } = ROSE;
    for (const dot of [-2, -1, 1, 2]) pen.arc(x, y + dot * DOT, 6, 0, 360, { width: 2 });
    pen.box(x - 8, y - 8, 16, 16, { width: 2 });
    const at = y + slope3 * DOT;
    pen.shape([[x + 11, at], [x + 29, at - 12], [x + 29, at + 12]], { colour: colour2, fill: colour2, width: 1 });
  }
  var INNER = ROSE.radius - 52;
  var INSIDE = Array.from({ length: 72 }, (_, i) => polar(ROSE.x, ROSE.y, i * 5, INNER));
  function drawRose(pen, { rose: rose2, map: map2, up, bug: bug2, drift }) {
    const { x, y, radius: radius2 } = ROSE;
    if (map2.line.length) {
      pen.inside(INSIDE, () => plan(pen, { line: map2.line, gaps: map2.gaps, points: [] }));
      plan(pen, { line: [], gaps: [], points: map2.points.filter((one) => Math.hypot(one.x - x, one.y - y) < INNER) });
      pen.text(map2.labels + "NM", x + 176, y + 166, { size: 17, align: "left" });
    }
    card(pen, x, y, radius2, up != null ? up : 0, 180);
    pen.shape([[x, y - radius2 - 4], [x - 13, y - radius2 - 25], [x + 13, y - radius2 - 25]], { width: 2.5 });
    for (const side2 of [-1, 1]) pen.line([[x + side2 * (radius2 + 5), y], [x + side2 * (radius2 + 25), y]]);
    if (rose2) {
      pointers(pen, rose2);
      course2(pen, rose2);
      slope(pen, rose2);
    }
    if (bug2) {
      pen.at(x, y, bug2.angle, () => pen.shape(
        [
          [-15, -radius2 - 2],
          [-15, -radius2 - 12],
          [-5, -radius2 - 12],
          [0, -radius2 - 4],
          [5, -radius2 - 12],
          [15, -radius2 - 12],
          [15, -radius2 - 2]
        ],
        { colour: "cyan", fill: "cyan", width: 1 }
      ));
    }
    if (drift !== void 0) {
      pen.at(x, y, drift, () => pen.text("T", 0, -radius2 - 10, { size: 16, colour: "magenta", width: 3 }));
    }
    if (up === void 0) pen.text("HDG\nFAIL", x, y - 110, { colour: "red", size: 22 });
    aircraft(pen, x, y, 0);
  }

  // src/mfd/draw_nav.ts
  var left2 = { align: "left" };
  var right = { align: "right" };
  var say = (pen, { text: text2, colour: colour2 }, x, y, how = {}) => pen.text(text2, x, y, __spreadValues({ size: 21, colour: colour2 }, how));
  function top(pen, shown4) {
    const { format, heading: heading2, selected, flight: flight2, source, preview, shared, screens } = shown4;
    if (format === "plan") {
      pen.text("TRU", LEFT2, 48, __spreadProps(__spreadValues({}, left2), { size: 21 }));
      pen.line([[LEFT2 + 20, 122], [LEFT2 + 20, 78]]);
      pen.shape([[LEFT2 + 20, 68], [LEFT2 + 13, 82], [LEFT2 + 27, 82]], { fill: "white", width: 1 });
      pen.box(LEFT2 + 10, 91, 20, 20, { fill: "black", bare: true });
      pen.text("N", LEFT2 + 20, 101, { size: 16 });
    } else {
      pen.text("HDG", LEFT2, 48, __spreadProps(__spreadValues({}, left2), { size: 21, colour: "cyan" }));
      say(pen, selected, LEFT2, 76, left2);
      if (flight2) {
        const long2 = Pen.long(flight2, 18);
        pen.text("FLT ID", 104, 46, __spreadProps(__spreadValues({}, left2), { size: 17 }));
        pen.box(100, 62, long2 + 14, 28, { width: 2 });
        pen.text(flight2, 107, 76, __spreadProps(__spreadValues({}, left2), { size: 18 }));
      }
    }
    if (format === "arc") {
      pen.line([[ARC2.x, 66], [ARC2.x, ARC2.y - ARC2.full]]);
      pen.box(ARC2.x - 38, 32, 76, 34, { width: 2.5 });
      say(pen, heading2, ARC2.x, 49, { size: 24 });
      if (shared) pen.text(shared, ARC2.x + 50, 49, __spreadProps(__spreadValues({}, left2), { colour: "amber", size: 18 }));
      if (screens) boxed(pen, screens, ARC2.x + 132, 49, "amber");
    }
    say(pen, source, RIGHT2, 48, __spreadProps(__spreadValues({}, right), { size: 22 }));
    pen.text(preview, RIGHT2, 76, __spreadProps(__spreadValues({}, right), { size: 20 }));
  }
  function sides2(pen, shown4) {
    const { course: course6, aside, held: held2, goal: [distance2, ident, label2, time], wind, traffic, format, map: map2 } = shown4;
    const { colour: colour2 } = distance2;
    if (wind) {
      const y = format === "arc" ? 388 : format === "plan" ? 176 : 132;
      pen.at(LEFT2 + 20, y, wind.angle, () => {
        pen.line([[0, 17], [0, -10]], { colour: "magenta" });
        pen.shape([[0, -18], [6, -6], [-6, -6]], { colour: "magenta", fill: "magenta", width: 1 });
      });
      pen.text(wind.text, LEFT2 + 42, y, __spreadProps(__spreadValues({}, left2), { colour: "magenta", size: 19 }));
    }
    if (traffic) pen.text(`TCAS
${traffic.text}`, RIGHT2, 420, __spreadProps(__spreadValues({}, right), { size: 17, colour: traffic.colour }));
    say(pen, distance2, RIGHT2, 518, right);
    if (held2) pen.text("H", RIGHT2 - Pen.long(distance2.text, 21) - 8, 518, __spreadProps(__spreadValues({}, right), { size: 21, colour: "amber" }));
    say(pen, ident, RIGHT2, 545, right);
    say(pen, { text: label2, colour: colour2 === "amber" ? time.colour : colour2 }, 592, 573, left2);
    say(pen, time, RIGHT2, 573, right);
    pen.text(course6.label, LEFT2, 545, __spreadProps(__spreadValues({}, left2), { size: 21, colour: course6.value.colour }));
    say(pen, course6.value, LEFT2, 573, left2);
    pen.text(aside, 176, 573, __spreadProps(__spreadValues({}, left2), { size: 19, colour: "magenta" }));
    pen.text(map2.cursorText, 566, 573, __spreadProps(__spreadValues({}, right), { size: 19, colour: "cyan" }));
  }
  var FLYING = [[-34, -16], [-26, -16], [-14, -3], [18, -3], [34, 5], [18, 8], [-24, 8]];
  function box2(pen, { format, radar: radar2, air: air2, profile: profile2 }) {
    const [west, east] = WALLS, cyan2 = { colour: "cyan" };
    pen.line(format === "rose" ? [[LEFT2, LINE], [west, LINE], [west, FOOT2]] : [[LEFT2, LINE], [RIGHT2, LINE]], cyan2);
    if (format === "rose") pen.line([[RIGHT2, LINE], [east, LINE], [east, FOOT2]], cyan2);
    else for (const wall of WALLS) pen.line([[wall, LINE], [wall, FOOT2]], cyan2);
    radar2.forEach((one, i) => say(pen, one, LEFT2, 616 + i * 38, __spreadProps(__spreadValues({}, left2), { size: 19 })));
    air2.forEach(([label2, value3], i) => {
      const y2 = 620 + i * 64;
      pen.text(label2, east + 12, y2, __spreadProps(__spreadValues({}, left2), { size: 19, colour: value3.colour }));
      say(pen, value3, RIGHT2, y2, __spreadProps(__spreadValues({}, right), { size: 20 }));
    });
    if (!profile2) return;
    const { x, y } = PROFILE, { selected, climb: climb2, points } = profile2;
    pen.window(west + 2, LINE + 2, east - west - 4, FOOT2 - LINE - 4, () => {
      if (selected !== void 0) pen.line([[x + 44, selected], [east, selected]], __spreadProps(__spreadValues({}, cyan2), { width: 2, dash: [8, 8] }));
      if (climb2) pen.line([[x + 38, y + (climb2[1] - y) * 38 / (climb2[0] - x)], climb2], { width: 2 });
      for (const point of [...points].reverse()) {
        star(pen, point.x, point.y, point.colour);
        const over = point.y > LINE + 50 ? -1 : 1, half2 = Pen.long(point.ident, 16) / 2 + 4;
        const low = point.y + (point.y > FOOT2 - 40 ? -48 : over > 0 ? 48 : 26), wide = Pen.long(point.feet, 16) / 2;
        pen.box(point.x - half2, point.y + over * 24 - 11, half2 * 2, 22, { fill: "black", bare: true });
        pen.text(point.ident, point.x, point.y + over * 24, { size: 16, colour: point.colour });
        pen.text(point.feet, point.x, low, { size: 16, colour: point.colour });
        for (const [side2, not] of [[-11, "above"], [11, "below"]]) {
          const bar = [[point.x - wide, low + side2], [point.x + wide, low + side2]];
          if (point.limit !== not) pen.line(bar, { width: 2, colour: point.colour });
        }
      }
      pen.at(x, y, 0, () => pen.shape(FLYING, { width: 2.5, fill: "black" }));
    });
  }
  function drawNavigation(pen, shown4) {
    if (shown4.format === "arc") drawArc(pen, shown4);
    else if (shown4.format === "plan") drawPlan(pen, shown4);
    else drawRose(pen, shown4);
    top(pen, shown4);
    sides2(pen, shown4);
    box2(pen, shown4);
    if (shown4.note) {
      pen.box(WALLS[0] + 4, LINE + 4, WALLS[1] - WALLS[0] - 8, FOOT2 - LINE - 8, { fill: "black", width: 2 });
      pen.text(shown4.note, (WALLS[0] + WALLS[1]) / 2, PROFILE.y - 15, { size: 20 });
    }
  }

  // src/pfd/radio.ts
  var on3 = (value3) => value3 > 0.5;
  var END3 = 2.4;
  var dots = (needle, full, at) => clamp(needle / full * at, -END3, END3);
  var localizer = (mhz) => mhz >= 108 && mhz < 112 && Math.floor(mhz * 10 + 0.01) % 2 === 1;
  function radio(now, which) {
    const ok = on3(now[`has${which}`]) && !on3(now.failNav), to = now[`to${which}`];
    const loc = ok ? on3(now[`loc${which}`]) : localizer(now[`frequency${which}`]);
    return {
      word: (loc ? "LOC" : "VOR") + which,
      nav: which,
      ok,
      fms: false,
      loc,
      course: circle(now[`obs${which}`]),
      lateral: dots(now[`cdi${which}`], 127, 2.5),
      to: loc || !ok ? 0 : to === 1 ? 1 : to === 2 ? -1 : 0,
      distance: on3(now[`hasDme${which}`]) && !on3(now.failNav) ? now[`dme${which}`] : void 0,
      held: held(now, which),
      ident: ok ? now[`ident${which}`] : "",
      slope: ok && loc && on3(now[`slope${which}`]) && on3(now[`flag${which}`]) ? dots(now[`gsi${which}`], 119, 2) : void 0
    };
  }
  function fms(now) {
    const ok = now.wpId !== "", course6 = circle(now.wpTrack);
    return {
      word: "FMS",
      nav: "FMS",
      ok,
      fms: true,
      loc: false,
      course: course6,
      lateral: dots(now.gpsCdi, 127, 2),
      to: ok ? Math.abs(between(course6, now.wpBearing)) < 90 ? 1 : -1 : 0,
      distance: ok ? now.wpDistance : void 0,
      held: false,
      ident: now.wpId,
      slope: ok && on3(now.gpsApproach) ? dots(now.gpsGsi, 127, 2) : void 0
    };
  }
  var guide = (now, nav) => nav === "FMS" ? fms(now) : radio(now, nav);

  // src/mfd/guide.ts
  var END4 = 2.3;
  var LONGEST2 = 8 * 60 + 31;
  var minutes = (value3) => value3 >= 0 && value3 <= LONGEST2 ? Math.round(value3) : void 0;
  var dots2 = (needle, full, at) => clamp(needle / full * at, -END4, END4);
  function fms2(now) {
    const ok = now.wpId !== "" && !on2(now.failNav), course6 = circle(now.wpTrack);
    return {
      word: "FMS",
      fms: true,
      ok,
      course: course6,
      lateral: dots2(now.gpsCdi, 127, 2),
      to: !ok ? 0 : Math.abs(between(course6, now.wpBearing)) < 90 ? 1 : -1,
      ident: ok ? now.wpId : "",
      distance: ok ? now.wpDistance : void 0,
      held: false,
      minutes: ok && now.groundSpeed > 30 ? minutes(now.wpTime / 60) : void 0,
      slope: ok && on2(now.gpsApproach) ? dots2(now.gpsGsi, 127, 2) : void 0
    };
  }
  function radio2(now, which) {
    const ok = on2(now[`has${which}`]) && !on2(now.failNav), to = now[`to${which}`], miles = on2(now[`hasDme${which}`]) && !on2(now.failNav) ? now[`dme${which}`] : void 0;
    const loc = ok ? on2(now[`loc${which}`]) : localizer(now[`frequency${which}`]);
    return {
      word: (loc ? "LOC" : "VOR") + which,
      fms: false,
      ok,
      course: circle(now[`obs${which}`]),
      lateral: dots2(now[`cdi${which}`], 127, 2.5),
      to: loc || !ok ? 0 : to === 1 ? 1 : to === 2 ? -1 : 0,
      ident: ok ? now[`ident${which}`] : "",
      distance: miles,
      held: held(now, which),
      minutes: miles !== void 0 && now.groundSpeed > 30 ? minutes(miles / now.groundSpeed * 60) : void 0,
      slope: ok && loc && on2(now[`slope${which}`]) ? dots2(now[`gsi${which}`], 119, 2) : void 0
    };
  }
  var guide2 = (now, nav) => nav === "FMS" ? fms2(now) : radio2(now, nav);
  function pointer(now, source, which) {
    if (source === "OFF") return void 0;
    if (source === "FMS") return { word: "FMS", bearing: now.wpId && !on2(now.failNav) ? now.wpBearing : void 0 };
    if (source === "ADF") {
      const mine = now[`adfSignal${which}`] > 0 ? which : 1;
      return { word: "ADF" + which, bearing: now[`adfSignal${mine}`] > 0 ? now[`adf${mine}`] : void 0 };
    }
    const ok = on2(now[`has${which}`]) && !on2(now[`loc${which}`]);
    return { word: "VOR" + which, bearing: ok ? circle(now[`radial${which}`] + 180) : void 0 };
  }

  // src/mfd/radar.ts
  var TOLD = {
    MODE: (chosen2) => MODES.indexOf(chosen2.mode),
    RANGE: (chosen2) => RANGES[chosen2.range],
    TILT: (chosen2) => chosen2.tilt,
    GAIN: (chosen2) => chosen2.fixed ? -1 : chosen2.gain,
    SECTOR: (chosen2) => Number(chosen2.sector),
    TARGET: (chosen2) => Number(chosen2.target),
    REACT: (chosen2) => Number(chosen2.react)
  };
  var Teller = class {
    constructor(side2) {
      this.last = {};
      this.side = side2;
    }
    orders(chosen2) {
      return Object.keys(TOLD).filter((name) => this.last[name] !== TOLD[name](chosen2)).map((name) => [`L:DO328_WXR_${name}_${this.side}`, "number", this.last[name] = TOLD[name](chosen2)]);
    }
  };
  var SECTOR = { wide: 60, narrow: 30 };
  var cyan = (text2) => ({ text: text2, colour: "cyan" });
  var amber = (text2) => ({ text: text2, colour: "amber" });
  function mode({ wxrState, ground: ground5 }, { mode: mode3 }, lit2) {
    const blinking = (text2) => amber(lit2 ? text2 : "");
    switch (wxrState) {
      case RADAR.failed:
        return amber("FAIL");
      case RADAR.forced:
        return { text: "FSTBY", colour: mode3 === "STBY" ? "cyan" : "amber" };
      case RADAR.warming:
        return mode3 === "STBY" ? cyan("STBY") : blinking("WAIT");
      case RADAR.ready:
        return mode3 !== "STBY" && on2(ground5) ? blinking(mode3) : cyan(mode3);
      default:
        return amber("WX");
    }
  }
  function words2(now, chosen2, lit2) {
    if (!chosen2.radar) return [];
    const { tilt, fixed, gain, target, sector, react } = chosen2, said = [mode(now, chosen2, lit2)];
    said.push(cyan(`T ${Math.abs(tilt).toFixed(1)}${tilt < 0 ? "\u2193" : "\u2191"}`));
    if (target && chosen2.mode === "WX") said.push(cyan("TGT"));
    else if (!fixed) said.push(amber(`G ${gain}%`));
    const more = [react ? "RCT" : "", sector ? "SECT" : ""].filter(Boolean);
    if (chosen2.mode !== "STBY" && more.length) said.push(cyan(more.join(" ")));
    return said;
  }
  function picture(now, chosen2) {
    const { radar: radar2, format, mode: mode3, sector, react, target, fixed, gain } = chosen2;
    if (!radar2 || format !== "arc" || now.wxrState !== RADAR.ready || mode3 === "STBY") return {};
    const open4 = sector ? SECTOR.narrow : SECTOR.wide;
    if (mode3 === "TEST") return { tested: { react, target, open: open4 } };
    return { under: {
      ground: mode3 === "GMAP",
      x: ARC2.x,
      y: ARC2.y,
      radius: ARC2.full,
      miles: RANGES[chosen2.range],
      open: open4,
      gain: fixed ? void 0 : gain,
      lat: now.lat,
      lon: now.lon,
      heading: now.trueHeading,
      tilt: chosen2.tilt,
      altitude: now.trueAltitude
    } };
  }

  // src/mfd/nav.ts
  var gone = (text2) => ({ text: text2, colour: "amber" });
  var lasting = (minutes2) => minutes2 < 60 ? String(minutes2) : `${Math.floor(minutes2 / 60)}+${String(minutes2 % 60).padStart(2, "0")}`;
  function rose(now, panel, { fms: fms4, ok, course: course6, lateral, to, slope: slope3 }) {
    const failed3 = on2(now.failHeading), from = (angle2) => between(now.heading, angle2);
    return {
      colour: fms4 ? "magenta" : "green",
      slope: slope3,
      // a radio's course stays when the signal is lost, only its bar goes
      course: failed3 || fms4 && !ok ? void 0 : { angle: from(course6), lateral: ok ? lateral : NaN, to },
      pointers: panel.bearings.map((source, i) => {
        const found2 = pointer(now, source, i ? 2 : 1);
        return found2 && {
          word: found2.word,
          bearing: failed3 || found2.bearing === void 0 ? void 0 : from(found2.bearing)
        };
      })
    };
  }
  function navigation(now, chosen2, panel, lit2, airless = false) {
    const { format } = chosen2, plan2 = format === "plan", failed3 = on2(now.failHeading);
    const exceed = chosen2.menu === "MAIN 2/2" && chosen2.exceed;
    const guided2 = guide2(now, panel.nav), colour2 = guided2.fms ? "magenta" : "green";
    const said = (text2, dashes) => text2 === void 0 ? gone(dashes) : { text: text2, colour: colour2 };
    const turn2 = between(now.heading, now.selHeading), edge = format === "arc" && Math.abs(turn2) > ARC2.open;
    const { distance: distance2, minutes: minutes2 } = guided2;
    const course6 = failed3 || guided2.fms && !guided2.ok ? void 0 : heading(guided2.course);
    const aside = guided2.fms && guided2.ok ? now.wpCross : 0, common = (name, knob) => knob === 1 || plan2 ? "" : name + (knob || 1);
    const aired = (value3) => airless ? gone("---") : { text: String(Math.round(value3)), colour: "white" };
    return {
      format,
      up: failed3 ? void 0 : circle(now.heading),
      heading: failed3 ? gone("---") : { text: heading(now.heading), colour: "white" },
      shared: common("HDG", turned(now, "sourceAtt")),
      screens: common("SG", turned(now, "sourceSg")),
      selected: failed3 ? gone("---") : { text: heading(now.selHeading), colour: "cyan" },
      bug: failed3 || plan2 ? void 0 : { angle: edge ? Math.sign(turn2) * ARC2.open : turn2, off: !edge ? 0 : turn2 < 0 ? -1 : 1 },
      drift: failed3 || plan2 || now.groundSpeed < 30 ? void 0 : between(now.heading, now.track),
      flight: (now.flight || now.tail).toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 8),
      source: { text: guided2.word, colour: guided2.fms && !guided2.ok ? "red" : panel.same ? "amber" : colour2 },
      preview: panel.preview ? guide2(now, panel.preview).word : "",
      course: { label: guided2.fms ? "DTK" : "CRS", value: said(course6, "---") },
      aside: Math.abs(aside) >= 0.05 ? `${Math.min(99.9, Math.abs(aside)).toFixed(1)}${aside > 0 ? "R" : "L"}` : "",
      held: guided2.held,
      goal: [
        said(distance2 === void 0 ? void 0 : `${distance2.toFixed(distance2 < 1e3 ? 1 : 0)}NM`, "---.-NM"),
        said(guided2.ident, ""),
        guided2.fms ? "ETE" : "TTG",
        said(minutes2 === void 0 ? void 0 : lasting(minutes2), "---")
      ],
      wind: failed3 || now.wind < 3 || on2(now.ground) ? void 0 : { angle: circle(now.windFrom + 180 - (plan2 ? 0 : now.trueHeading)), text: String(Math.round(now.wind)) },
      traffic: chosen2.tcas && format === "arc" && stateOf(now.trafficState).text ? stateOf(now.trafficState) : void 0,
      radar: words2(now, chosen2, lit2),
      tested: picture(now, chosen2).tested,
      air: [
        ["SAT", aired(now.outside)],
        ["TAS", aired(clamp(now.tas, 0, 999))],
        ["GS", { text: String(Math.round(clamp(now.groundSpeed, 0, 999))), colour: "magenta" }]
      ],
      map: map(now, chosen2, lit2),
      profile: format === "rose" || exceed ? void 0 : profile(now, chosen2),
      rose: format === "rose" ? rose(now, panel, guided2) : void 0,
      note: exceed && !chosen2.recorder.last ? "NO EXCEEDANCE\nRECORDED" : ""
    };
  }

  // src/mfd/samples.ts
  var twice3 = (key, left5, right3 = left5) => ({ [key + 1]: left5, [key + 2]: right3 });
  var FLOWN = __spreadProps(__spreadValues({
    lat: 47.9,
    lon: 9.4,
    heading: 312,
    trueHeading: 315,
    track: 318,
    groundSpeed: 286,
    ias: 205,
    tas: 298,
    windFrom: 235,
    wind: 34,
    outside: -21,
    altitude: 21e3,
    vertical: 0,
    ground: 0,
    flight: "DO328",
    tail: "DO328",
    selHeading: 335,
    selAltitude: 25e3
  }, WHOLE2), {
    failHeading: 0,
    failNav: 0,
    wxrState: 3,
    wxrMode: 0,
    wxrRange: 50,
    wxrTilt: 0,
    wxrGain: -1,
    wxrSector: 0,
    wxrTarget: 0,
    wxrReact: 1
  });
  var LEGS = {
    route: [
      { ident: "KELMO", lat: 47.7, lon: 9.72 },
      { ident: "ALBEN", lat: 48.12, lon: 9.02, feet: 21e3, limit: "at" },
      { ident: "RIVOX", lat: 48.36, lon: 8.96, feet: 24e3, limit: "above" },
      { ident: "TANUS", lat: 48.52, lon: 8.3, feet: 12e3, limit: "below" },
      { ident: "OSTIR", lat: 48.95, lon: 8.12 },
      { ident: "BEVAN", lat: 49.32, lon: 7.4 }
    ],
    handed: 0,
    toc: 0,
    tod: 0,
    wpIndex: 1,
    wpId: "ALBEN",
    wpLat: 48.12,
    wpLon: 9.02,
    wpAltitude: 21e3,
    wpDistance: 20.2,
    wpTime: 254,
    wpTrack: 309,
    wpBearing: 308,
    wpCross: 0.3,
    gpsCdi: -12,
    gpsGsi: 0,
    gpsApproach: 0,
    gps: 1
  };
  var TUNED = __spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, twice3("has", 1)), twice3("loc", 0)), twice3("slope", 0)), twice3("cdi", 20, -35)), twice3("gsi", 0)), twice3("obs", 290, 25)), twice3("to", 1)), twice3("hasDme", 1)), twice3("dme", 31.4, 18.2)), {
    ident1: "XAM",
    ident2: "ZUL"
  }), twice3("frequency", 113.4, 116.05)), twice3("radial", 104, 236)), twice3("adf", 20)), twice3("adfSignal", 0.6, 0));
  var ENGINES3 = __spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, twice3("tq", 82.2, 82.5)), twice3("np", 80.7)), twice3("itt", 641, 640)), twice3("nh", 95.1, 95.4)), twice3("oilHeat", 80)), twice3("oilPress", 60, 61)), twice3("igniting", 0)), twice3("burning", 1)), twice3("blade", 38)), twice3("flow", 770, 775)), twice3("used", 279, 280)), twice3("valve", 1)), twice3("feed", 20)), twice3("fuel", 880, 905)), twice3("fuelShown", 0)), twice3("inner", 162, 187)), twice3("outer", 633)), twice3("feeder", 85)), twice3("fuelInexact", 0)), twice3("fuelLow", 0)), twice3("filter", 0)), twice3("lpFilter", 0)), twice3("valveFail", 0)), twice3("pump", 0)), twice3("pumpFail", 0)), twice3("pumpAcross", 0)), twice3("jetFail", 0)), twice3("jetAcross", 0)), twice3("tankHeat", -10)), twice3("feedHeat", 30)), {
    crossOpen: 0,
    crossFail: 0,
    chosen: 0
  }), twice3("jetOff", 0)), {
    crossFeed: 1,
    apu: 0,
    apuState: 0,
    apuSpeed: 0,
    apuHeat: 0,
    apuFlow: 0,
    apuFail: 0,
    apuTrip: 0,
    apuAmps: 0,
    apuOnline: 0,
    apuGenFail: 0,
    apuGenHot: 0,
    apuAir: 0,
    apuAirValve: 0,
    apuLeak: 0
  }), twice3("transfer", 0)), {
    exceedSwitch: 1,
    time: 59460,
    day: 31,
    month: 12,
    year: 2026,
    rating: 0,
    torqueAsked: 0
  }), twice3("usedFrom", 0)), twice3("counted", 0)), {
    calculated: 0
  });
  var POWER2 = __spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, twice3("genFail", 0)), twice3("genHot", 0)), twice3("amps", 200, 190)), twice3("battery", 1)), twice3("batFail", 0)), twice3("main", 28.3)), twice3("bus", 28.2)), twice3("extra", 28.2)), {
    essential: 28.2,
    hydraulicBus: 28.1,
    external: 0,
    externalAc: 0,
    dcTie: 0
  }), twice3("alternator", 1)), twice3("altFail", 0)), {
    acTie: 0
  }), twice3("phase", 115)), twice3("inverter", 1)), twice3("high", 115)), twice3("low", 26)), {
    truSwitch: 1,
    tru: 0
  });
  var SYSTEMS = __spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues({}, SILENT), SILENT_ONE), SILENT_PAIRS), {
    elevator: 8
  }), twice3("aileron", 12, 12)), {
    rudder: -4,
    aileronTrim: 5,
    rudderTrim: -10,
    elevatorTrim: 15
  }), SIGNALLED), {
    aileronsParted: 0,
    elevatorsParted: 0
  }), twice3("aileronUp", 0)), twice3("elevatorUp", 0)), twice3("tab", 0)), {
    tabsApart: 0,
    trimFast: 0,
    trimSlow: 0
  }), twice3("flap", 0)), {
    lever: 0
  }), LIMITING), twice3("brake", 40, 42)), {
    parking: 0,
    skidOff: 0,
    steeringOff: 0,
    mainOff: 0,
    standby: 1,
    priority: 1
  }), twice3("bleed", 1)), twice3("packOff", 0)), {
    crossBleed: 0,
    cabinManual: 0,
    cockpitManual: 0,
    cabinKnob: 50,
    cockpitKnob: 45,
    high: 0,
    cabinAltitude: 5200,
    cabinRate: 0,
    cabinPressure: 6.2,
    pressureManual: 0,
    oxygenOff: 0,
    masks: 0,
    ice: 0,
    iceTest: 0
  }), twice3("intake", 0)), twice3("screenOff", 0)), twice3("propHeat", 1)), twice3("bootsOff", 0)), twice3("horns", 0)), {
    iceCycle: 1,
    iceSingle: 0,
    door0: 0,
    door1: 0,
    door2: 0
  }), twice3("exit", 0)), {
    doorSwitch: 0,
    trimMotor: 0
  });
  var PRESSED = __spreadProps(__spreadValues(__spreadProps(__spreadValues({
    key0: 0,
    key1: 0,
    key2: 0,
    key3: 0,
    key4: 0,
    key5: 0,
    knob: 0,
    alert: 0,
    bearing1: 0,
    bearing2: 0,
    takeover: 0,
    vlKey: 0,
    fmsKey: 0,
    cross: 0,
    directorOff: 0
  }, NO_REDS), {
    call: 0,
    second1: 0,
    second2: 0,
    second3: 0,
    uninhibited: 0
  }), ALONE), {
    trafficState: 2,
    trueAltitude: 21300,
    pressureAltitude: 21e3,
    trafficView: 0,
    trafficLevels: 0
  });
  var cruise = __spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, FLOWN), LEGS), TUNED), ENGINES3), POWER2), SYSTEMS), PRESSED);
  var SAMPLES2 = {
    map: cruise,
    /** Air data and attitude 1 have failed, one symbol generator draws both sides, and no systems' data arrive. */
    units: __spreadProps(__spreadValues({}, cruise), { adcFail1: 1, adcFail2: 1, ahrsFail1: 1, ahrsFail2: 1, dauAFail1: 1, dauAFail2: 1, sourceSg: 2 }),
    /** The symbol generators of both sides are gone. */
    crossed: __spreadProps(__spreadValues({}, cruise), { sgFail1: 1, iacFed2: 0 }),
    approach: __spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues({}, cruise), {
      heading: 58,
      trueHeading: 61,
      track: 61,
      groundSpeed: 128,
      ias: 125,
      tas: 131,
      wind: 14,
      windFrom: 110,
      outside: 9,
      altitude: 3400,
      vertical: -650,
      selHeading: 60,
      selAltitude: 5e3,
      gps: 0
    }), twice3("loc", 1)), twice3("slope", 1)), twice3("obs", 61)), {
      ident1: "IXA",
      ident2: "IXA"
    }), twice3("dme", 6.8)), twice3("frequency", 110.3)), twice3("gsi", -20)), twice3("flap", 20)), {
      lever: 2
    }), twice3("tq", 34, 35)), twice3("np", 100)), {
      elevator: 35
    }), twice3("aileron", -55)), {
      rudder: -30,
      cabinAltitude: 1700,
      cabinRate: -300,
      cabinPressure: 1.1,
      ice: 4
    }), twice3("intake", 1)), twice3("propHeat", 2)), {
      iceCycle: 2
    }), twice3("horns", 1)), twice3("pump", 1)),
    ground: __spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues({}, cruise), {
      route: [],
      wpId: "",
      wpDistance: 0,
      wpTime: 0,
      wpAltitude: 0,
      groundSpeed: 0,
      ias: 0,
      tas: 0,
      wind: 4,
      outside: 18,
      altitude: 1370,
      selAltitude: 5e3,
      selHeading: 312,
      vertical: 0,
      ground: 1,
      parking: 1
    }), twice3("has", 0)), twice3("hasDme", 0)), twice3("adfSignal", 0)), twice3("tq", 0)), twice3("np", 0)), twice3("nh", 0)), twice3("itt", 18)), twice3("oilHeat", 18)), twice3("oilPress", 0)), twice3("burning", 0)), twice3("blade", 80)), twice3("flow", 0)), twice3("used", 0)), twice3("valve", 0)), twice3("feed", 0)), twice3("pump", 1)), twice3("jetFail", 1)), twice3("tankHeat", 18)), twice3("feedHeat", 18)), {
      chosen: 1800
    }), twice3("amps", 0)), twice3("main", 24.4)), twice3("bus", 24.3)), twice3("extra", 0)), {
      essential: 24.3,
      hydraulicBus: 24.2,
      dcTie: 1
    }), twice3("alternator", 0)), twice3("phase", 0)), twice3("inverter", 1, 0)), twice3("bleed", 0)), twice3("packOff", 1)), {
      cabinAltitude: 1370,
      cabinPressure: 0,
      elevator: 0
    }), twice3("aileron", 0)), {
      rudder: 0
    }), twice3("brake", 180, 260)), {
      standby: 0,
      door0: 100,
      door1: 100,
      exit2: 1
    }),
    /** A threat ahead, one to look out for beyond the edge, and two that only fly there. TCAS ALERT is pressed. */
    traffic: __spreadProps(__spreadValues({}, cruise), {
      alert: 1,
      otherLat1: 47.945,
      otherLon1: 9.33,
      otherAlt1: 21900,
      otherSeen1: 4,
      otherLat2: 48.03,
      otherLon2: 9.62,
      otherAlt2: 20900,
      otherSeen2: 23,
      otherLat3: 47.93,
      otherLon3: 9.42,
      otherAlt3: 20500,
      otherSeen3: 12,
      otherLat4: 47.915,
      otherLon4: 9.31,
      otherAlt4: 23e3,
      otherSeen4: 1
    }),
    /** The auxiliary power unit gives power and air. */
    apu: __spreadProps(__spreadValues({}, cruise), {
      apu: 1,
      apuState: 2,
      apuSpeed: 100,
      apuHeat: 560,
      apuFlow: 118,
      apuAmps: 210,
      apuOnline: 1,
      apuAir: 1,
      apuAirValve: 1
    }),
    /** The main hydraulic system has lost its oil, and the hand pump's cover is open. */
    leak: __spreadProps(__spreadValues(__spreadValues({}, cruise), HEALTHY), {
      hydPsi: 2880,
      hydBrakePsi: 1790,
      hydStandbyRuns: 3,
      hydRollOnly: 1,
      hydQtyLow: 1,
      hydAccuLow: 1,
      hydCover: 1,
      hydProxi: 1,
      levelSwitch: 1,
      spoiler1: 60,
      steeringFail: 1,
      flapFail: 1,
      // the magenta line up, a hot one that cools, a dead probe and a cold one
      brakeHeat1: 95,
      brakeTrend1: 60,
      brakeHeat2: 160,
      brakeTrend2: -40,
      brakeDead3: 1
    }),
    faults: __spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues({}, cruise), {
      failHeading: 1,
      wpId: "",
      route: []
    }), twice3("genFail", 0, 1)), twice3("amps", 420, 0)), twice3("burning", 1, 0)), twice3("nh", 95, 8)), twice3("oilPress", 58, 6)), twice3("tq", 104, 0)), twice3("np", 100, 4)), twice3("itt", 812, 120)), twice3("feed", 28, 0)), twice3("valve", 1, 0)), twice3("flow", 890, 0)), twice3("fuel", 60, 640)), twice3("feeder", 60, 85)), twice3("outer", 0, 555)), twice3("inner", 0)), twice3("fuelLow", 1, 0)), twice3("pump", 0, 1)), twice3("jetFail", 0, 1)), {
      crossOpen: 1,
      dcTie: 1,
      acTie: 1
    }), twice3("alternator", 1, 0)), {
      crossFeed: 0
    }), twice3("flap", 9, 14)), {
      lever: 1,
      mainOff: 1,
      skidOff: 1,
      steeringOff: 1
    }), twice3("brake", 310, 520)), {
      cabinManual: 1,
      crossBleed: 1
    }), twice3("bleed", 1, 0)), {
      cabinAltitude: 11200,
      cabinRate: 1400,
      cabinPressure: 3.1,
      pressureManual: 1,
      ice: 6
    }), twice3("screenOff", 0, 1)), {
      iceCycle: 0,
      rudderFree: 1,
      high: 1,
      aileronsParted: 1,
      elevatorsParted: 1
    }), twice3("aileronUp", 60, -15)), twice3("elevatorUp", -40, 5)), {
      tabsApart: 1
    }), twice3("tab", 9, 3)), {
      trimFast: 1
    }),
    /** Our systems run, and much is wrong with the air. */
    air: __spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, cruise), HEALTHY_PAIRS), HEALTHY_ONE), twice3("mainValve", 2, 1)), {
      highValve2: 2,
      crossValve: 2,
      bleedLeak1: 1,
      bleedHot1: 1,
      packHot1: 1,
      packFan2: 1,
      mixingFail: 1,
      cpcsFail: 1,
      cpcsDiffers: 1,
      oxygen: 62,
      oxygenLittle: 1,
      oxygenFlows: 1,
      crewLow: 1,
      iceSingle: 1,
      airfoilFail: 1,
      boot2: 1,
      boot4: 2,
      intakeBoot1: 1,
      intakeBoot2: 2
    }), twice3("intake", 1)), {
      propFail2: 1,
      frontPane1: 2,
      sidePane2: 2,
      iceLow1: 1,
      iceBlind2: 1,
      detected: 1,
      detectorFail: 1
    })
  };

  // src/mfd/sys_engine.ts
  var KILOGRAMS = 0.45359237;
  var LOW = 5;
  var XS = [138, 366];
  function rating(now) {
    const chosen2 = ratingOf(now.rating);
    if (chosen2) return { mode: chosen2, torque: now.torqueAsked };
    const thin = Math.pow(Math.max(0.1, 1 - clamp(now.altitude, -1e3, 4e4) * 68756e-10), 5.2559);
    const warm = (clamp(now.outside, -80, 60) + 273.15) / 288.15;
    const mode3 = on2(now.ground) || now.lever > 0 && now.vertical > 300 ? "T/O" : now.vertical > 300 ? "CLB" : "CRZ";
    return { mode: mode3, torque: Math.min(100, 128.5 * Math.pow(thin, 0.75) / Math.pow(warm, 1.2)) };
  }
  function gauge2({ x, y, at, low, high: high2, colour: colour2, marks: marks2, good: good2 }) {
    const place2 = (value3) => x - 66 + clamp((value3 - low) / (high2 - low), 0, 1) * 132;
    return [
      line([[x - 66, y - 8], [x - 66, y], [x + 66, y], [x + 66, y - 8]], { width: 2 }),
      marks2.map((mark2) => line([[place2(mark2), y - 8], [place2(mark2), y]], { width: 2 })),
      box(place2(good2[0]), y - 8, place2(good2[1]) - place2(good2[0]), 8, { width: 2 }),
      tip(place2(at), y + 4, 0, colour2, 13)
    ];
  }
  function engine4(now) {
    const nh = pair2(now, "nh"), runs2 = pair2(now, "burning"), rate = rating(now);
    const row2 = (name, y, unit2, values, places, limits2, last) => [
      words(name, 240, y),
      values.map((one, i) => value2(one.toFixed(places), XS[i] - 22, y, 76, unit2, band(one, limits2, last)))
    ];
    const starting = nh.map((speed) => speed < 64);
    return [
      row2("TQ", 62, "%", pair2(now, "tq"), 1, [[100.05, "white"], [115, "amber"]], "red"),
      row2("NP", 102, "%", pair2(now, "np"), 1, [[26.9, "white"], [46.2, "amber"], [102.5, "white"]], "red"),
      words("ITT", 240, 142),
      pair2(now, "itt").map((heat3, i) => value2(
        heat3.toFixed(0),
        XS[i] - 22,
        142,
        76,
        "\xB0C",
        band(heat3, [[800, "white"], [starting[i] ? 950 : 850, "amber"]], "red")
      )),
      row2("NH", 182, "%", nh, 1, [[64, "amber"], [102.7, "white"]], "red"),
      row2("NL", 222, "%", nh.map(spool), 1, [[NL.most, "white"]], "red"),
      // the blades are below their finest pitch in flight: estimate for the model's propeller
      pair2(now, "blade").map((pitch, i) => runs2[i] > 0.5 && pitch < 10 && note("B", XS[i], 262, "white")),
      words("OIL\nTEMP", 240, 306),
      pair2(now, "oilHeat").map((heat3, i) => {
        const colour2 = band(heat3, [[45, "amber"], [115.5, "white"], [125.5, "amber"]], "red");
        return [
          value2(heat3.toFixed(0), XS[i] - 22, 304, 76, "\xB0C", colour2),
          gauge2({ x: XS[i] - 4, y: 336, at: heat3, low: -54, high: 150, colour: colour2, marks: [115, 125], good: [45, 115] })
        ];
      }),
      words("OIL\nPRSS", 240, 386),
      pair2(now, "oilPress").map((press, i) => {
        const colour2 = band(press, [[40, "red"], [55, nh[i] > 75 ? "amber" : "white"], [65.5, "white"]], "amber");
        return [
          value2(press.toFixed(0), XS[i] - 22, 384, 76, "PSI", colour2),
          gauge2({ x: XS[i] - 4, y: 416, at: press, low: 0, high: 75, colour: colour2, marks: [40, 70], good: [55, 65] })
        ];
      }),
      XS.map((x, i) => {
        const side2 = i + 1, open4 = on2(now[`valve${side2}`]), feed3 = now[`feed${side2}`];
        const stuck = on2(now[`valveFail${side2}`]);
        return [
          line([[x, 470], [x, 706]], { colour: open4 ? "green" : "white" }),
          on2(now[`igniting${side2}`]) && note("IGN", x, 466, "cyan"),
          value2((now[`flow${side2}`] * KILOGRAMS).toFixed(0), x, 526, 74),
          runs2[i] > 0.5 && feed3 < LOW && note("PRSS LOW", x, 580, "amber"),
          valve(x, 648, open4, "up", stuck ? "amber" : "green", 25),
          stuck && note("FAIL", x, 686, "amber"),
          words("FUEL", x, 726)
        ];
      }),
      words("FF KG/HR", 252, 526),
      line([[466, 44], [466, 758]], { colour: "white", width: 2 }),
      line([[466, 280], [698, 280]], { width: 2 }),
      words("TQ OF DAY", 482, 62, { align: "left" }),
      words("OAT", 566, 102, { align: "right" }),
      value2(now.outside.toFixed(0), 622, 102, 96, "\xB0C"),
      words("A", 582, 102),
      words("ALTITUDE", 566, 138, { align: "right" }),
      value2(nearest(now.altitude, 10).toFixed(0), 622, 138, 96, "FT"),
      words("MAX TQ", 482, 182, { align: "left" }),
      words("ALLOW", 566, 214, { align: "right" }),
      value2(rate.torque.toFixed(1), 622, 214, 96, "%"),
      words("A", 582, 214),
      words("MODE", 566, 250, { align: "right" }),
      note(rate.mode, 606, 250, "cyan", 64)
    ];
  }

  // src/mfd/sys_apu.ts
  var HOT2 = { start: 974, run: 720 };
  var FAST = 108;
  var READY = 95;
  var STARTS = 1;
  var STATES2 = ["OFF", "START", "RUN", "STOP"];
  var X2 = 200;
  var scale = (y, share2, limit2, colour2) => {
    const long2 = 220, place2 = (part) => X2 - long2 / 2 + clamp(part, 0, 1) * long2;
    return [
      line([[place2(0), y - 9], [place2(0), y], [place2(1), y], [place2(1), y - 9]], { width: 2 }),
      line([[place2(limit2), y - 9], [place2(limit2), y]], { width: 3, colour: "red" }),
      tip(place2(share2), y + 4, 0, colour2, 13)
    ];
  };
  var TRIPS = { 1: "OVERSPEED", 2: "OVERSPEED EGT", 3: "OIL PRESS LOW" };
  function apu(now) {
    const state = clamp(Math.round(now.apuState), 0, 3), least = state === STARTS ? HOT2.start : HOT2.run;
    const heat3 = band(now.apuHeat, [[least, "white"]], "red"), speed = band(now.apuSpeed, [[FAST, "white"]], "red");
    const ready = state === 2 && now.apuSpeed >= READY, feeds = on2(now.apuOnline), blows = on2(now.apuAir);
    const stuck = now.apu > 1.5, air2 = now.apuAirValve > 1.5, flow = blows ? "green" : "white";
    return [
      words("APU", 365, 52),
      note(ready ? "READY" : STATES2[state], 365, 84, "cyan", 90),
      notes(365, 116, 110, [
        [on2(now.redApu), "APU FIRE", "red"],
        [on2(now.apuFail), "APU FAIL", "amber"],
        [now.apuTrip in TRIPS, TRIPS[now.apuTrip], "amber"]
      ]),
      words("SPEED", X2, 160),
      value2(now.apuSpeed.toFixed(0), X2, 190, 76, "%", speed),
      scale(230, now.apuSpeed / 120, 0.9, speed),
      words("EGT", X2, 290),
      value2(now.apuHeat.toFixed(0), X2, 320, 76, "\xB0C", heat3),
      scale(360, now.apuHeat / 1100, least / 1100, heat3),
      words("FF KG/HR", X2, 420),
      value2((now.apuFlow * KILOGRAMS).toFixed(0), X2, 450, 76),
      line([[X2, 480], [X2, 690]], { colour: on2(now.apu) ? "green" : "white" }),
      valve(X2, 580, now.apu === 1, "up", stuck ? "amber" : on2(now.apu) ? "green" : "white", 25),
      stuck && note("FAIL", X2 + 74, 580, "amber"),
      words("FUEL", X2, 710),
      line([[365, 190], [365, 758]], { width: 2 }),
      box(490, 160, 100, 44, { colour: "cyan", width: 2 }),
      words("DC BUS", 540, 182),
      line([[540, 204], [540, 330]], { colour: feeds ? "green" : "white" }),
      value2(Math.max(0, now.apuAmps).toFixed(0), 540, 262, 60, "A"),
      words("GEN", 540, 348),
      notes(540, 382, 80, [
        [on2(now.apuGenFail), "FAIL", "amber"],
        [on2(now.apuGenHot), "OVHT", "amber"],
        [!feeds && !on2(now.apuGenFail), "OFF", "cyan"]
      ]),
      line([[540, 500], [540, 690]], { colour: flow }),
      tip(540, 490, 0, flow, 18),
      words("BLEED", 540, 466),
      valve(540, 580, now.apuAirValve === 1, "up", air2 ? "amber" : flow, 25),
      air2 && note("FAIL", 614, 580, "amber"),
      on2(now.apuLeak) && note("LEAK", 540, 650, "amber"),
      words("APU", 540, 710)
    ];
  }

  // src/mfd/sys_cabin.ts
  var HIGHEST = 9500;
  var FULL = 100;
  var MASKS = 14e3;
  var BOTTOM = 470;
  var LONG3 = 320;
  function scale2({ x, low, high: high2, good: good2, at, colour: colour2, ticks }) {
    const y = (value3) => BOTTOM - clamp((value3 - low) / (high2 - low), 0, 1) * LONG3;
    return [
      line([[x, BOTTOM], [x, BOTTOM - LONG3]], { width: 2 }),
      box(x - 14, y(good2[1]), 14, y(good2[0]) - y(good2[1]), { width: 2 }),
      ticks.map((tick) => line([[x - 14, y(tick)], [x, y(tick)]], { width: 2 })),
      words("0", x - 26, y(0)),
      tip(x + 4, y(at), 270, colour2, 18)
    ];
  }
  function cabin2(now) {
    const { altitude: high2, pressure: press, rate } = cabinOf(now), manual = on2(now.pressureManual);
    const oxygen = told2(now) ? now.oxygen : FULL, set = !manual && on2(now.elevationSet);
    const flows = told2(now) ? on2(now.oxygenFlows) : on2(now.masks) || high2 > MASKS;
    const { heights: heights2, rates: rates2 } = cabinColours(high2, rate);
    const presses = band(press, [[-0.5, "red"], [-0.2, "amber"], [6.9, "white"], [7.4, "amber"]], "red");
    const fall = Math.abs(rate) < 25 ? 0 : Math.round(rate / 50) * 50;
    return [
      words("CABIN\nALTITUDE", 124, 46),
      value2(String(Math.round(high2 / 50) * 50), 114, 106, 78, "FT", heights2),
      words("DIFF PRSS", 290, 70),
      value2(Math.max(-9, press).toFixed(2), 276, 106, 74, "PSI", presses),
      words("CABIN RATE", 446, 70),
      value2(String(fall), 432, 106, 78, "FPM", rates2),
      scale2({ x: 124, low: -1500, high: 15e3, good: [-1500, HIGHEST], at: high2, colour: heights2, ticks: [0, 5e3] }),
      scale2({ x: 290, low: -0.2, high: 8, good: [-0.2, 6.9], at: press, colour: presses, ticks: [0, 7.4] }),
      scale2({
        x: 442,
        low: -3e3,
        high: 3e3,
        good: [-1e3, 1e3],
        at: rate,
        colour: rates2,
        ticks: [-2500, -2e3, -1500, -500, 0, 500, 1500, 2e3, 2500]
      }),
      words("UP", 404, 170),
      words("DN", 404, 450),
      words("CTRL MODE", 610, 176),
      note(manual ? "MAN" : "AUTO", 610, 204, "cyan", 70),
      words("LAND ELEV", 610, 252),
      value2(set ? String(now.elevation) : "-----", 600, 280, 78, "FT", set ? "green" : "white"),
      notes(600, 344, 156, [
        [high2 >= HIGHEST, "MAX CABIN ALT", "red"],
        [on2(now.cpcsFail), "AUTO CTRL FAIL", "amber"],
        [on2(now.cpcsDiffers), "MISCOMPARE", "amber"]
      ]),
      line([[32, 498], [698, 498]], { width: 2 }),
      words("OXY QTY 1", 176, 520),
      line([[178, 760], [178, 540]], { width: 2 }),
      box(178, 560, 14, 90, { width: 2 }),
      tip(174, 760 - oxygen * 2, 90, "white", 18),
      value2(oxygen.toFixed(0), 92, 620, 56, "%"),
      notes(600, 600, 156, [
        [
          true,
          on2(now.oxygenOff) ? "PAX OFF" : flows ? "PAX ON" : "PAX AUTO",
          "cyan"
        ],
        [on2(now.crewLow), "CREW PRSS LOW", "red"],
        [on2(now.paxLow), "PAX PRSS LOW", "red"],
        [on2(now.oxygenBlind), "OXY QTY 1 FAIL", "amber"],
        [on2(now.oxygenLittle), "OXY QTY LOW", "amber"]
      ])
    ];
  }

  // src/mfd/sys_doors.ts
  var AJAR = 1;
  var X3 = 356;
  function door(open4, y, way2, lean, far2 = 126) {
    const skin = X3 + way2 * far2, colour2 = open4 ? "red" : "green";
    const leaf = [[-lean, -18], [8 - lean, -18], [8 + lean, 18], [lean, 18]];
    return [
      shape(leaf.map(([out, down3]) => [skin + way2 * out, y + down3]), { colour: colour2, fill: colour2, width: 1 }),
      open4 && note("OPEN", skin + way2 * 74, y, "red")
    ];
  }
  function doors(now) {
    const open4 = [now.door0, now.door1, now.door2].map((way2) => way2 > AJAR);
    return [
      shape([
        [X3, 70],
        [X3 + 102, 124],
        [X3 + 126, 176],
        [X3 + 126, 640],
        [X3 + 78, 750],
        [X3 - 78, 750],
        [X3 - 126, 640],
        [X3 - 126, 176],
        [X3 - 102, 124]
      ]),
      line([[X3 - 126, 236], [X3 + 126, 236]]),
      line([[X3 - 126, 640], [X3 + 126, 640]]),
      words("COCKPIT", X3, 134),
      words("HATCH", X3 - 42, 186, { align: "right" }),
      // the hatch in the cockpit's roof does not open in this aircraft
      box(X3 - 22, 164, 44, 44, { colour: "green", fill: "green" }),
      words("C\nA\nB\nI\nN", X3, 384),
      words("BAGGAGE", X3, 698),
      door(open4[0], 284, -1, -10),
      words("PAX", X3 - 100, 284, { align: "left" }),
      door(on2(now.exit2), 284, 1, -10),
      words("EMERG", X3 + 100, 284, { align: "right" }),
      door(on2(now.exit1), 578, -1, -10),
      words("EMERG", X3 - 100, 578, { align: "left" }),
      door(open4[2], 578, 1, -10),
      words("SERVICE", X3 + 100, 578, { align: "right" }),
      door(open4[1], 692, -1, 10, 106),
      on2(now.doorSwitch) && note("SWITCH FAIL", X3, 536, "amber")
    ];
  }

  // src/mfd/sys_ecs.ts
  var SHOWN2 = [12, 35];
  var IDLE = 75;
  var inside2 = (now, knob, packs) => packs ? 16 + clamp(knob, 0, 100) * 0.14 : (22 + now.outside) / 2;
  function degrees(heat3, manual, y) {
    const seen2 = !manual && heat3 >= SHOWN2[0] && heat3 <= SHOWN2[1];
    return value2(seen2 ? heat3.toFixed(0) : "---", 354, y, 54, "\xB0C");
  }
  var highPressure = (state, open4) => state > 1.5 ? "amber" : open4 ? "white" : "green";
  function estimated(now) {
    const runs2 = pair2(now, "burning"), taps = pair2(now, "bleed").map(on2), cross = on2(now.crossBleed), open4 = pair2(now, "packOff").map((off) => !on2(off));
    const taken = taps.map((tap, i) => tap && on2(runs2[i]));
    return {
      cross,
      taps,
      taken,
      open: open4,
      high: taken.map((flows, i) => flows && pair2(now, "nh")[i] < IDLE),
      packs: open4.map((it, i) => it && (taken[i] || cross && taken[1 - i]))
    };
  }
  function found(now) {
    const taps = pair2(now, "mainValve").map((valve2, i) => valve2 === 1 || valve2 > 1.5 && !on2(pair2(now, "bleed")[i]));
    const open4 = pair2(now, "packOpen").map(on2);
    return {
      cross: now.crossValve === 1 || now.crossValve > 1.5 && !on2(now.crossBleed),
      taps,
      taken: taps.map((tap, i) => tap && on2(pair2(now, "burning")[i])),
      high: pair2(now, "highValve").map(on2),
      open: open4,
      packs: open4
    };
  }
  function ecs(now) {
    const { cross, taps, taken, high: high2, packs } = told2(now) ? found(now) : estimated(now), any = packs.some(Boolean);
    const heat3 = told2(now) ? [now.cockpitHeat, now.cabinHeat] : [now.cockpitKnob, now.cabinKnob].map((knob) => inside2(now, knob, any));
    const colour2 = (flows) => flows ? "green" : "white";
    const asked = pair2(now, "packOff").map((off) => !on2(off));
    const failed3 = (valve2, x, y) => valve2 > 1.5 ? note("FAIL", x, y, "amber") : [];
    return [
      // with the right bleed off the left pack is on high whatever is chosen: quick reference handbook, PDF page 227
      note(on2(now.high) || told2(now) && !on2(pair2(now, "bleed")[1]) ? "HIGH" : "ECONOMY", 104, 88, "cyan", 130),
      box(236, 50, 236, 214, { width: 2 }),
      line([[236, 157], [472, 157]], { width: 2 }),
      words("COCKPIT", 354, 70),
      degrees(heat3[0], on2(now.cockpitManual), 98),
      words("CABIN", 354, 177),
      degrees(heat3[1], on2(now.cabinManual), 205),
      line([[102, 364], [624, 364]], { colour: colour2(any) }),
      line([[200, 364], [200, 206], [222, 206]], { colour: colour2(any) }),
      tip(234, 206, 90, colour2(any)),
      line([[514, 364], [514, 114], [488, 114]], { colour: colour2(any) }),
      tip(474, 114, 270, colour2(any)),
      line([[102, 474], [624, 474]], { colour: colour2(cross && (taken[0] || taken[1])) }),
      words("X-BLEED", 363, 434),
      valve(363, 474, cross, "level", "green", 24),
      failed3(now.crossValve, 292, 452),
      on2(now.mixingFail) && [note("REC FAN FAIL", 354, 128, "amber"), note("REC FAN FAIL", 354, 238, "amber")],
      [0, 1].map((i) => {
        const x = i ? 624 : 102, way2 = i ? -1 : 1;
        return [
          line([[x, 364], [x, 474]], { colour: colour2(packs[i]) }),
          line([[x, 474], [x, 670]], { colour: colour2(taken[i]) }),
          line([[x, 670], [x, 704]], { colour: colour2(taken[i] && !high2[i]) }),
          line([[x, 666], [x + way2 * 96, 666], [x + way2 * 96, 704]], { colour: colour2(high2[i]) }),
          // what is asked of the valve, not what it does: AOM volume 2, PDF page 134
          valve(x, 422, asked[i], "up", asked[i] ? "green" : "white", 24),
          words(i ? "RH PACK" : "LH PACK", x + way2 * 34, 422, { align: i ? "right" : "left" }),
          valve(x, 604, taps[i], "up", taps[i] ? "green" : "white", 24),
          valve(x + way2 * 50, 666, high2[i], "level", highPressure(pair2(now, "highValve")[i], high2[i]), 20),
          words("LP", x, 720),
          words("HP", x + way2 * 96, 720),
          words(i ? "RH" : "LH", x + way2 * 48, 746),
          failed3(pair2(now, "mainValve")[i], x - way2 * 54, 604),
          failed3(pair2(now, "highValve")[i], x + way2 * 108, 640),
          notes(x, 278, 124, [
            [on2(pair2(now, "packFan")[i]), "HX FAN FAIL", "amber"],
            [on2(pair2(now, "packHot")[i]), "PACK OVHT", "amber"]
          ]),
          notes(x, 520, 100, [
            [on2(pair2(now, "bleedPressed")[i]), "OVPRSS", "amber"],
            [on2(pair2(now, "bleedHot")[i]), "OVHT", "amber"],
            [on2(pair2(now, "bleedLeak")[i]), "LEAK", "amber"]
          ])
        ];
      }),
      words("BLEED", 363, 720)
    ];
  }

  // src/mfd/sys_electr.ts
  var DC = [18, 32];
  var AC = [98, 132];
  var LOW2 = [16, 30];
  var LOAD = 400;
  var good = (volts3, [low, high2]) => volts3 > low && volts3 <= high2;
  var truFails = (now) => Math.round(now.truSwitch) !== 1 && !on2(now.tru);
  var bus2 = (x, y, long2, healthy) => [0, 7].map((down3) => line([[x - long2 / 2, y + down3], [x + long2 / 2, y + down3]], { colour: healthy ? "green" : "amber", width: 3 }));
  var volts = (now, x, y, limits2, places = 0, wide = 48) => value2(now.toFixed(places), x, y, wide, "V", good(now, limits2) ? "white" : "amber");
  function tie(x, y, closed2) {
    const colour2 = closed2 ? "white" : "green";
    return [
      shape([[x - 13, y - 13], [x + 13, y - 13], [x + 13, y + 13], [x - 13, y + 13]], { colour: colour2, fill: "black" }),
      line(closed2 ? [[x - 12, y], [x + 12, y]] : [[x, y - 12], [x, y + 12]], { colour: colour2, width: 3 })
    ];
  }
  function direct(now) {
    const [extra2, bus12, main] = [pair2(now, "extra"), pair2(now, "bus"), pair2(now, "main")];
    const [amps, failed3, empty] = [pair2(now, "amps"), pair2(now, "genFail"), pair2(now, "batFail")];
    const hot2 = pair2(now, "genHot"), boils = pair2(now, "redBattery");
    return [
      words("DC-POWER", 342, 44),
      ["NON-ESS1", "1", "2", "NON-ESS2"].map((name, i) => {
        const x = [88, 206, 478, 596][i], fed2 = [extra2[0], bus12[0], bus12[1], extra2[1]][i];
        return [words(name, x, 62), bus2(x, 78, i % 3 ? 62 : 92, good(fed2, DC)), line([[x, 86], [x, 158]])];
      }),
      words("ESSENTIAL", 342, 94),
      bus2(342, 110, 96, good(now.essential, DC)),
      line([[206, 113], [280, 113]]),
      tip(290, 113, 90),
      line([[478, 113], [404, 113]]),
      tip(394, 113, 270),
      main.map((dc, i) => volts(clamp(dc, 0, 99), i ? 526 : 148, 134, DC, 1, 58)),
      line([[88, 158], [596, 158]], { width: 5 }),
      tie(342, 158, on2(now.dcTie)),
      [0, 1].map((i) => {
        const x = i ? 596 : 88, load = Math.max(0, amps[i]);
        return [
          line([[x, 158], [x, 306]]),
          value2(load.toFixed(0), x, 218, 56, "A", load > LOAD ? "amber" : "white"),
          notes(x, 248, 0, [[on2(failed3[i]), "FAIL", "amber"], [on2(hot2[i]), "OVHT", "amber"]]),
          words(i ? "GEN RH" : "GEN LH", x, 322)
        ];
      }),
      pair2(now, "battery").map((closed2, i) => [
        line([[i ? 478 : 206, on2(closed2) ? 158 : 250], [i ? 478 : 206, 306]]),
        notes(i ? 478 : 206, 264, 0, [[on2(boils[i]), "OVHT", "red"], [on2(empty[i]), "FAIL", "amber"]]),
        words(`BATT ${i + 1}`, i ? 478 : 206, 322)
      ]),
      on2(now.ground) && [
        line([[300, 158], [300, 306]]),
        note(on2(now.external) ? "ON" : "OFF", 300, 278, "cyan", 46),
        words("EXT", 300, 322)
      ]
    ];
  }
  function alternating(now) {
    const [failed3, phases, inverters] = [pair2(now, "altFail"), pair2(now, "phase"), pair2(now, "inverter")];
    const [highs, lows] = [pair2(now, "high"), pair2(now, "low")], tru = on2(now.tru), y = 446;
    const wire = [line([[130, 544], [394, 544]]), line([[554, 544], [424, 544]])];
    return [
      line([[32, 346], [698, 346]], { width: 2 }),
      words("AC-POWER", 342, 368),
      [0, 1].map((i) => {
        const x = i ? 596 : 88, healthy = good(phases[i], AC);
        return [
          words(`BUS ${i + 1}`, x, 380),
          bus2(x, 397, 76, healthy),
          line([[x, 405], [x, 526]]),
          [0, 1, 2].map((phase) => volts(phases[i], i ? 500 : 178, 374 + phase * 26, AC)),
          notes(x, 470, 0, [[phases[i] < AC[0], "AC VOLT FAIL", "amber"], [on2(failed3[i]), "FAIL", "amber"]])
        ];
      }),
      line([[88, y], [596, y]]),
      tie(342, y, on2(now.acTie)),
      wire,
      words("ALT LH", 88, 544),
      words("ALT RH", 596, 544),
      // alternating ground power, only to be seen on the ground: AOM volume 2, PDF page 244
      on2(now.ground) && [words("EXT", 342, 478), note(on2(now.externalAc) ? "ON" : "OFF", 342, 502, "cyan", 46)],
      // the transformer rectifier feeds the essential direct current bus
      shape([[388, 528], [430, 528], [430, 560], [388, 560]], { fill: "black", colour: tru ? "green" : "white" }),
      words("TRU", 409, 544),
      line([[409, 528], [409, 516]], { colour: tru ? "green" : "white" }),
      tip(409, 505, 0, tru ? "green" : "white"),
      words("ESS-DC", 409, 490),
      truFails(now) && note("FAIL", 350, 578, "amber"),
      [0, 1].map((i) => {
        const x = i ? 608 : 76, near = i ? 490 : 186, runs2 = on2(inverters[i]), low = lows[i];
        return [
          volts(highs[i], x, 630, AC),
          bus2(x, 650, 76, good(highs[i], AC)),
          volts(low, near, 630, LOW2, 0, 40),
          bus2(near, 650, 66, good(low, LOW2)),
          line([[near, 658], [near, 676]]),
          line([[x, 658], [x, 722]]),
          !runs2 && note("FAIL", x, 704, "amber"),
          words(`INV ${i + 1}`, x, 738)
        ];
      }),
      line([[76, 676], [608, 676]]),
      [186, 490].map((x) => ring(x, 676, 2, { fill: "white" }))
    ];
  }
  var electr = (now) => [direct(now), alternating(now)];

  // src/mfd/sys_flight.ts
  var FULL2 = 34;
  var FLAPS = [0, 12, 20, 32];
  var DEGREE = 4.4;
  var HINGE = 617;
  var START2 = 4;
  var STOP = 30;
  var SPOILER = 68;
  var block = (x, wide, hinge, up, colour2 = "cyan") => box(x, Math.min(hinge, hinge - up), wide, Math.abs(up), { colour: colour2, fill: colour2, width: 1 });
  function surfaces(now) {
    const way2 = (up) => clamp(up, -100, 100) / 100 * FULL2, turn2 = clamp(now.rudder, -100, 100) / 100 * 48;
    const rolls = on2(now.aileronsParted), lifts = on2(now.elevatorsParted);
    const [left5, right3] = (rolls ? pair2(now, "aileronUp") : [-now.aileron1, now.aileron2]).map(way2);
    const [lift, other] = (lifts ? pair2(now, "elevatorUp") : [now.elevator, now.elevator]).map(way2);
    const joined = (parted) => ({ width: 6, colour: parted ? "amber" : "white" });
    const stops = (xs, y) => xs.map((x) => [-1, 1].map((way3) => line([[x - 7, y + way3 * (FULL2 + 4)], [x + 7, y + way3 * (FULL2 + 4)]])));
    return [
      words("LH", 52, 48),
      words("RH", 678, 48),
      block(222, 92, 103, lift),
      block(370, 92, 103, other),
      stops([214, 470], 103),
      line([[196, 103], [488, 103]]),
      line([[314, 103], [370, 103]], joined(lifts)),
      words("ELEVATOR", 188, 103, { align: "right" }),
      box(Math.min(342, 342 + turn2), 168, Math.abs(turn2), 88, { colour: "cyan", fill: "cyan", width: 1 }),
      line([[342, 60], [342, 316]]),
      words("RUDDER", 280, 212, { align: "right" }),
      [-1, 1].map((way3) => line([[342 + way3 * 52, 256], [342 + way3 * 52, 268]])),
      block(68, 130, 292, left5),
      block(494, 130, 292, right3),
      stops([60, 632], 292),
      line([[52, 292], [640, 292]]),
      line([[198, 292], [494, 292]], joined(rolls)),
      words("AILERON", 130, 240)
    ];
  }
  function trimSpeed(now) {
    const wrong2 = on2(now.trimFast) || on2(now.trimSlow), fast = wrong2 ? on2(now.trimFast) : now.ias < 200;
    return { text: fast ? "TRIM SPEED FAST" : "TRIM SPEED SLOW", colour: wrong2 ? "amber" : "cyan" };
  }
  function trims2(now) {
    const x = 234, y = 468, [roll, turn2] = [now.aileronTrim * 0.4, now.rudderTrim * 0.74].map((way2, i) => clamp(way2, i ? -74 : -40, i ? 74 : 40));
    const apart3 = on2(now.tabsApart), colour2 = apart3 ? "amber" : "white", tabs = pair2(now, "tab").map(percentOf);
    const [nose, right3] = (apart3 ? tabs : [now.elevatorTrim, now.elevatorTrim]).map((at) => 440 - clamp(at, -100, 100) * 0.68);
    const curve = (radius2) => [-40, -30, -20, -10, 0, 10, 20, 30, 40].map((angle2) => polar(x, y, angle2, radius2));
    return [
      words("TRIM", 118, 386),
      shape([...curve(102), ...curve(92).reverse()], { width: 2 }),
      [-40, -20, 0, 20, 40].map((angle2) => line([polar(x, y, angle2, 92), polar(x, y, angle2, 102)], { width: 2 })),
      on2(now.aileronSignal) && [polar(x, y, roll, 90)].map(([tx, ty]) => tip(tx, ty, 0)),
      words("AIL", x, 420),
      box(160, 458, 148, 9, { width: 2 }),
      [-1, 0, 1].map((tick) => line([[x + tick * 37, 458], [x + tick * 37, 467]], { width: 2 })),
      on2(now.rudderSignal) && tip(x + turn2, 470, 0),
      words("RUD", x, 500),
      box(363, 372, 9, 136, { width: 2 }),
      box(364, 412, 7, 40, { colour: "green", fill: "green", width: 1 }),
      [..."ELEV"].map((letter2, i) => words(letter2, 332, 404 + i * 26)),
      words("NU", 408, 382),
      words("ND", 408, 500),
      on2(now.elevatorSignal1) && tip(361, nose, 90, colour2),
      on2(now.elevatorSignal2) && tip(374, right3, 270, colour2)
    ];
  }
  function flaps2(now) {
    const angles = pair2(now, "flap"), wanted = FLAPS[clamp(Math.round(now.lever), 0, 3)];
    const colours = angles.map((angle2) => Math.abs(angle2 - wanted) < 1 ? "cyan" : "amber");
    const spoiler = (up) => clamp((up * STOP / 100 - START2) / (STOP - START2), 0, 1) * SPOILER;
    const [left5, right3] = told(now) ? pair2(now, "spoiler").map((up) => up / 100 * SPOILER) : [spoiler(-now.aileron1), spoiler(now.aileron2)];
    const y = (angle2) => HINGE + angle2 * DEGREE;
    return [
      block(76, 54, HINGE, left5),
      block(548, 54, HINGE, right3),
      words("ROLL", 103, 534),
      words("ROLL", 575, 534),
      [103, 575].map((x) => line([[x - 30, 547], [x + 30, 547]], { width: 2 })),
      [252, 372].map((x, i) => block(x, 70, HINGE, -clamp(angles[i], 0, 34) * DEGREE, colours[i])),
      line([[66, HINGE], [628, HINGE]]),
      words("FLAPS", 347, 600),
      FLAPS.slice(1).map((angle2) => [
        words(String(angle2), 347, y(angle2), { size: 15 }),
        [-1, 1].map((way2) => line([[347 + way2 * 15, y(angle2)], [347 + way2 * 23, y(angle2)]], { width: 2 }))
      ]),
      angles.map((angle2, i) => value2(
        String(Math.round(angle2)),
        i ? 508 : 186,
        706,
        50,
        "\xB0",
        colours[i] === "cyan" ? "white" : "amber"
      ))
    ];
  }
  function flightControl(now, { limiter: limiter2 }) {
    const [left5, right3] = pair2(now, "flap"), apart3 = flapsApart(now, left5, right3), { told: rudder } = limiter2;
    const speed = trimSpeed(now);
    return [
      surfaces(now),
      trims2(now),
      flaps2(now),
      on2(now.elevatorsParted) && note("ELEV DISCONNECT", 560, 146, "amber", 230),
      note(rudder.text, 560, 172, rudder.colour, 230),
      on2(now.aileronsParted) && note("AIL DISCONNECT", 560, 198, "amber", 230),
      on2(now.tabsApart) && note("PITCH TRIM ASYM", 347, 346, "amber", 180),
      note(speed.text, 556, 412, speed.colour, 190),
      // PDF page 587 has a line for each; the second comes with the first: page 652
      notes(347, 546, 180, [[apart3, "FLAP ASYM", "amber"], [apart3 || on2(now.flapFail), "FLAP CTRL FAIL", "amber"]]),
      ring(342, 292, 3, { fill: "white" })
    ];
  }

  // src/mfd/sys_fuel.ts
  var MIDDLE3 = 362;
  var XS2 = [97, 627];
  var CROSS = 432;
  var FLOOR = 640;
  var SIDES2 = [1, 2];
  var FEEDER_LOW = 77;
  var SHAPES = [["feeder", 44, 124, 578, 568], ["outer", 124, 226, 568, 555], ["inner", 226, 354, 555, 555]];
  function tanks2(now, which) {
    const mirror = (x) => which === 1 ? x : 2 * MIDDLE3 - x, parts = tanks(now, which);
    if (!parts) return [value2("----", mirror(175), 618, 62, "", "amber")];
    const low = parts.feeder < FEEDER_LOW || on2(now[`fuelLow${which}`]);
    return SHAPES.map(([name, outside, inside5, far2, near]) => {
      const full = clamp(parts[name] / TANKS[name], 0, 1), top4 = (roof) => FLOOR - (FLOOR - roof) * full;
      const colour2 = name === "feeder" && low ? "amber" : "white";
      const body = (roofs, how) => shape([
        [mirror(outside), FLOOR],
        [mirror(outside), roofs[0]],
        [mirror(inside5), roofs[1]],
        [mirror(inside5), FLOOR]
      ], how);
      return [
        full > 0 && body([top4(far2), top4(near)], { fill: "cyan", bare: true }),
        body([far2, near], { width: 2 }),
        value2(
          parts[name].toFixed(0),
          mirror((outside + inside5) / 2),
          618,
          name === "feeder" ? 48 : 62,
          "",
          colour2
        )
      ];
    });
  }
  var pump = (name, x, y, runs2, fails, across) => note(`${name} ${fails ? "FAIL" : runs2 ? "ON" : "OFF"}`, x, y, fails || across ? "amber" : "cyan", 128);
  function feed2(now, which) {
    const x = XS2[which - 1], open4 = on2(now[`valve${which}`]), runs2 = on2(now[`burning${which}`]);
    const heat3 = now[`feedHeat${which}`], colour2 = runs2 && open4 ? "green" : "white", press = now[`feed${which}`];
    const inside5 = which === 1 ? 1 : -1, stuck = on2(now[`valveFail${which}`]);
    const jetOff = on2(now[`jetOff${which}`]) || now.crossFeed === (which === 1 ? 0 : 2);
    return [
      words(which === 1 ? "LH\nENG" : "RH\nENG", x, 58),
      line([[x, 112], [x, 566]], { colour: colour2 }),
      tip(x, 106, 0, colour2, 18),
      value2(heat3.toFixed(0), x + inside5 * 74, 144, 54, "\xB0C", band(heat3, [[3, "amber"], [58, "white"]], "amber")),
      on2(now[`filter${which}`]) && note("HP FILTER", x, 204, "amber", 116),
      runs2 && press < LOW && note("PRSS LOW", x, 252, "amber", 116),
      valve(x, 334, open4, "up", stuck ? "amber" : "green", 27),
      stuck && note("FAIL", x + inside5 * 66, 334, "amber"),
      pump("ELPMP", x, 482, on2(now[`pump${which}`]), on2(now[`pumpFail${which}`]), on2(now[`pumpAcross${which}`])),
      pump("JETPMP", x, 508, !jetOff, on2(now[`jetFail${which}`]), on2(now[`jetAcross${which}`]))
    ];
  }
  function fuel(now) {
    const way2 = Math.round(clamp(now.crossFeed, 0, 2)) - 1, apu2 = on2(now.apu), branch = apu2 ? "green" : "white";
    const [left5, right3] = [quantity2(now, 1), quantity2(now, 2)], heat3 = now.tankHeat1, open4 = on2(now.crossOpen);
    const stuck = on2(now.crossFail), doubt = on2(now.calculated) ? 0 : Math.max(now.fuelShown1, now.fuelShown2);
    const sure = (shown4, unit2 = "") => shown4 > 0 && !on2(now.calculated) ? [(unit2 + " C").trim(), "amber"] : [unit2, "white"];
    const sum = left5 === void 0 || right3 === void 0 ? void 0 : left5 + right3;
    const told4 = (kilograms) => kilograms === void 0 ? "----" : kilograms.toFixed(0);
    return [
      SIDES2.map((which) => {
        const x = which === 1 ? 262 : 462;
        return [
          value2((now[`flow${which}`] * KILOGRAMS).toFixed(0), x, 58, 70),
          value2(used(now, which).toFixed(0), x, 86, 70)
        ];
      }),
      words("FF KG/HR\nUSED KG", MIDDLE3, 59),
      // the cross line and the branch to the auxiliary power unit behind it
      line([[XS2[0], CROSS], [XS2[1], CROSS]], { colour: "green" }),
      line([[440, CROSS], [440, 262]], { colour: branch }),
      tip(440, 252, 0, branch, 18),
      words("APU", 440, 232),
      valve(440, 334, apu2, "up", branch, 27),
      now.apu > 1.5 && note("FAIL", 502, 334, "amber"),
      words("X-FEED", MIDDLE3 - 6, 390),
      valve(MIDDLE3, CROSS, open4, "level", stuck ? "amber" : "green", 27),
      stuck && note("FAIL", MIDDLE3, CROSS + 44, "amber"),
      // closed the arrow points up, open to the side that gets the fuel: PDF page 379
      tip(MIDDLE3 + way2 * 25, CROSS - (way2 ? 0 : 25), way2 < 0 ? 270 : way2 ? 90 : 0, "green", 15),
      SIDES2.map((which) => [feed2(now, which), tanks2(now, which)]),
      words(on2(now.calculated) ? "TOTAL QTY CALC" : "TOTAL QTY", MIDDLE3, 662),
      value2(told4(left5), 238, 690, 74, ...sure(now.fuelShown1, "KG"), true),
      value2(told4(sum), MIDDLE3, 690, 74, ...sure(doubt)),
      value2(told4(right3), 486, 690, 74, ...sure(now.fuelShown2, "KG")),
      words("PRESEL QTY", 316, 721, { align: "right" }),
      value2(now.chosen > 0 ? now.chosen.toFixed(0) : "----", MIDDLE3, 721, 74, "KG"),
      words("TANK TEMP.", 316, 752, { align: "right" }),
      value2(
        heat3.toFixed(0),
        MIDDLE3,
        752,
        74,
        "\xB0C",
        band(heat3, [[TANK_HEAT.low, "amber"], [TANK_HEAT.high, "white"]], "amber")
      )
    ];
  }

  // src/mfd/sys_hydr.ts
  var NOMINAL = 3e3;
  var GOOD = [1813, 3191];
  var RUNS2 = ["", "PMP ON", "PMP MAN", "PMP CONT"];
  function hydraulics(now) {
    if (told(now)) {
      return {
        main: on2(now.hydMainRuns),
        standby: on2(now.hydStandbyRuns),
        press: now.hydPsi,
        brakes: now.hydBrakePsi,
        spoilersOnly: on2(now.hydRollOnly),
        heat: clamp(now.hydHeat, -60, 200)
      };
    }
    const main = !on2(now.mainOff) && Math.max(now.phase1, now.phase2) > 98, wanted = Math.round(now.standby);
    const standby2 = now.hydraulicBus > 18 && (wanted > 1 || wanted === 1 && !main && !on2(now.ground));
    const press = main || standby2 ? NOMINAL : 0;
    const spoilersOnly = now.priority > 1.5 || now.priority > 0.5 && press < GOOD[0];
    return { main, standby: standby2, press, brakes: NOMINAL, spoilersOnly, heat: clamp(now.outside + (press ? 45 : 0), -60, 200) };
  }
  function pumps(now) {
    const { main, standby: standby2 } = hydraulics(now);
    if (!told(now)) {
      return [
        notes(124, 496, 104, [
          [now.standby < 0.5, "PMP OFF", "cyan"],
          [now.standby > 1.5, "PMP MAN", "cyan"],
          [standby2 && now.standby < 1.5, "PMP CONT", "cyan"]
        ]),
        notes(264, 496, 104, [[on2(now.mainOff), "PMP INOP", "cyan"], [!on2(now.mainOff) && !main, "PMP FAIL", "amber"]])
      ];
    }
    const why = RUNS2[clamp(Math.round(now.hydStandbyRuns), 0, 3)], fails = on2(now.hydStandbyFail);
    return [
      notes(124, 484, 104, [
        [fails, "SYS FAIL", "amber"],
        [!fails && why !== "", why, "cyan"],
        [on2(now.hydStandbyOff), "PMP OFF", "cyan"]
      ]),
      notes(264, 484, 104, [[on2(now.hydPumpInop), "PMP INOP", "cyan"], [on2(now.hydPumpFail), "PMP FAIL", "amber"]]),
      notes(194, 520, 104, [[on2(now.hydQtyFail), "QTY FAIL", "amber"], [on2(now.hydQtyLow), "QTY LOW", "amber"]]),
      notes(420, 520, 104, [[on2(now.hydAuxFail), "QTY FAIL", "amber"], [on2(now.hydAuxLow), "QTY LOW", "amber"]])
    ];
  }
  function users(now) {
    const ours2 = told(now), off = ours2 ? on2(now.skidInop) : on2(now.skidOff);
    return notes(572, 204, 230, [
      [on2(now.skidFail), "ANTI SKID FAIL", "amber"],
      [off, "ANTI SKID INOP", "cyan"],
      [on2(now.bypassFail), "NWS BYPASS FAIL", "amber"],
      [on2(now.steeringFail), "NWS FAIL", "amber"],
      [on2(now.steeringOff), "NWS INOP", "cyan"],
      [on2(now.hydCover), "HANDPMP COVER OPEN", "amber"],
      [on2(now.levelSwitch), "PROXI LEV FAIL", "amber"],
      [on2(now.lockSwitch), "PROXI LOCK FAIL", "amber"],
      [on2(now.weightSwitch), "PROXI WOW FAIL", "amber"],
      [on2(now.bypassSwitch), "PROXI BYPASS FAIL", "amber"],
      [on2(now.switchUnit), "PROXI SYS FAIL", "amber"]
    ]);
  }
  var user = (text2, x, y, wide, high2) => [
    box(x - wide / 2, y - high2 / 2, wide, high2, { colour: "cyan", width: 2, fill: "black" }),
    words(text2, x, y - (text2.split("\n").length - 1) * 12)
  ];
  function brake(x, now, outside) {
    const y = (degrees2) => 742 - clamp(degrees2 / 250, 0, 1) * 102, { heat: heat3, trend, dead: dead2 } = now, colour2 = hot(now) ? "amber" : "white", side2 = x + outside * 8;
    return [
      box(x - 6, 640, 12, 102, { width: 2 }),
      line([[x - 6, y(HOT)], [x + 6, y(HOT)]], { width: 2, colour: "amber" }),
      !dead2 && [
        tip(side2, y(heat3), outside < 0 ? 90 : 270, colour2, 12),
        Math.abs(y(heat3) - y(heat3 + trend)) > 1 && line([[side2, y(heat3)], [side2, y(heat3 + trend)]], { width: 4, colour: "magenta" })
      ],
      value2(dead2 ? "---" : clamp(heat3, 0, 800).toFixed(0), x + outside * 80, 690, 52, "\xB0C", colour2)
    ];
  }
  function hydr(now) {
    const { main, standby: standby2, press, brakes: stored2, spoilersOnly, heat: heat3 } = hydraulics(now), flow = press ? "green" : "white";
    const heats = brakes(now), parked = on2(now.parking), beyond3 = spoilersOnly || !press ? "white" : "green";
    const psi = press > GOOD[0] && press < GOOD[1] ? "white" : "amber";
    const warm = band(heat3, [[100.1, "white"], [135.1, "amber"]], "red");
    const aux = on2(now.hydCover) ? {} : { dash: [10, 8] };
    const y = (share2) => 432 - clamp(share2, 0, 1) * 132;
    return [
      line([[104, 122], [104, 172], [400, 172], [400, 100]], { colour: beyond3 }),
      line([[264, 100], [264, 206]], { colour: beyond3 }),
      line([[264, 206], [264, 452]], { colour: flow }),
      line([[167, 246], [264, 246]], { colour: flow }),
      line([[264, 452], [264, 545]], { colour: main ? "green" : "white" }),
      line([[124, 545], [124, 452], [264, 452]], { colour: standby2 ? "green" : "white" }),
      // the auxiliary system's own reservoir and hand pump
      line([[420, 545], [420, 100]], aux),
      line([[420, 160], [582, 160], [582, 100]], aux),
      user("LDG GEAR\nFLAPS\nNWS", 104, 86, 126, 76),
      user("NORMAL\nBRAKES", 264, 74, 110, 52),
      user(`P-BRK
${parked ? "ON" : "OFF"}`, 418, 74, 110, 52),
      user("EMERG\nLDG GEAR", 582, 74, 126, 52),
      value2(stored2.toFixed(0), 264, 134, 64, "PSI", stored2 >= GOOD[0] && stored2 < GOOD[1] ? "white" : "amber"),
      on2(now.hydAccuLow) && note("ACCU PRSS LOW", 440, 134, "amber"),
      valve(264, 206, !spoilersOnly, "up", spoilersOnly ? "white" : "green", 26),
      user("ROLL\nSPOILER", 104, 246, 126, 52),
      words("PRSS", 232, 282),
      words("TEMP", 298, 282),
      box(253, 300, 22, 132, { width: 2, fill: "black" }),
      line([[264, 300], [264, 432]], { width: 2 }),
      [GOOD[0], GOOD[1]].map((limit2) => line([[253, y(limit2 / 4e3)], [264, y(limit2 / 4e3)]], { width: 2 })),
      [100, 135].map((limit2) => line([[264, y((limit2 + 60) / 220)], [275, y((limit2 + 60) / 220)]], { width: 2 })),
      tip(250, y(press / 4e3), 90, psi),
      tip(278, y((heat3 + 60) / 220), 270, warm),
      value2(press.toFixed(0), 142, 366, 64, "PSI", psi),
      value2(heat3.toFixed(0), 332, 366, 52, "\xB0C", warm),
      pumps(now),
      words("STBY", 124, 562),
      words("MAIN", 264, 562),
      words("AUX", 420, 562),
      users(now),
      line([[32, 588], [698, 588]], { width: 2 }),
      words("LH", 48, 608),
      words("RH", 682, 608),
      words("BRAKE TEMP", 365, 608),
      heats.some(hot) && note("BRK TEMP HIGH", 365, 638, "amber"),
      brake(152, heats[0], -1),
      brake(188, heats[1], 1),
      brake(522, heats[2], -1),
      brake(558, heats[3], 1)
    ];
  }

  // src/mfd/sys_ice.ts
  var ICE = 1;
  var shown = (part) => part > 1.5 ? "amber" : part > 0.5 ? "green" : void 0;
  function boot(x, y, wide, high2, part) {
    const [w, h, cut] = [wide / 2, high2 / 2, 6];
    return shape(
      [
        [x - w + cut, y - h],
        [x + w - cut, y - h],
        [x + w, y - h + cut],
        [x + w, y + h - cut],
        [x + w - cut, y + h],
        [x - w + cut, y + h],
        [x - w, y + h - cut],
        [x - w, y - h + cut]
      ],
      shown(part) ? { colour: shown(part), fill: shown(part) } : { fill: "black" }
    );
  }
  function panes(now) {
    const heats = pair2(now, "screenOff").map((off) => on2(off) ? 0 : 1);
    const front = told2(now) ? pair2(now, "frontPane") : heats, side2 = told2(now) ? pair2(now, "sidePane") : heats;
    return [-1, 1].map((way2, i) => {
      const at = (x, y) => [355 + way2 * x, y], how = (part) => shown(part) ? { colour: shown(part) } : {};
      return [
        shape([at(0, 98), at(50, 124), at(34, 164), at(0, 144)], how(front[i])),
        shape([at(54, 128), at(76, 206), at(46, 196), at(38, 168)], how(side2[i])),
        front[i] > 1.5 && note("FAIL", ...at(127, 106), "amber"),
        side2[i] > 1.5 && note("FAIL", ...at(127, 158), "amber")
      ];
    });
  }
  function iceProtect(now) {
    const cycle = Math.round(now.iceCycle), single = on2(now.iceSingle), runs2 = pair2(now, "burning"), y = 490, pipe = 588;
    const airfoil = single ? "SINGLE" : cycle < 1 ? "SLOW" : cycle > 1 ? "FAST" : "OFF";
    const valves = pair2(now, "bootsOff").map((off) => !on2(off)), air2 = [0, 1].map((i) => on2(runs2[i]) && valves[i]);
    const works2 = airfoil !== "OFF" && air2.some(Boolean), flow = works2 ? "green" : "white", ours2 = told2(now);
    const [outer, second2, third, middle, inner] = ours2 ? [now.boot1, now.boot2, now.boot3, now.boot4, now.boot5] : [works2, works2, works2, works2, works2].map(Number);
    const failed3 = on2(now.airfoilFail) && airfoil !== "OFF";
    const intakes = ours2 ? pair2(now, "intakeBoot") : [0, 1].map((i) => Number(on2(pair2(now, "intake")[i]) && on2(runs2[i])));
    return [
      words("LH", 48, 58),
      words("RH", 682, 58),
      (ours2 ? on2(now.detected) : now.ice > ICE || on2(now.iceTest)) && note("ICE DETECTED", 355, 68, "cyan"),
      on2(now.detectorFail) && note("ICE DETECTOR FAIL", 355, 42, "amber"),
      panes(now),
      words("WSHLD", 355, 214),
      words("PROP DE-ICER", 355, 268),
      words("ENGINE DE-ICER", 355, 326),
      words("AIRFOIL DE-ICER", 355, 402),
      note(failed3 ? airfoil + " FAIL" : airfoil, 355, 430, failed3 ? "amber" : "cyan", 84),
      line([[68, y], [650, y]], { colour: flow }),
      line([[355, y], [355, 706], [240, 706]], { colour: flow }),
      line([[355, 706], [470, 706]], { colour: flow }),
      line([[212, pipe], [498, pipe]], { colour: flow }),
      tip(340, pipe, 90, flow),
      tip(370, pipe, 270, flow),
      [0, 1].map((i) => {
        const way2 = i ? 1 : -1, x = (far2) => 355 + way2 * far2, side2 = i + 1;
        const intake = on2(now[`intake${side2}`]), heat3 = Math.round(now[`propHeat${side2}`]) !== 1;
        const bleed = on2(runs2[i]) ? "green" : "white", colour2 = valves[i] ? "green" : "white";
        return [
          on2(now[`propFail${side2}`]) ? note("FAIL", x(136), 268, "amber", 52) : note(heat3 ? "ON" : "OFF", x(136), 268, "cyan", 52),
          intakes[i] > 1.5 ? note("FAIL", x(66), 352, "amber", 52) : note(intake ? "ON" : "OFF", x(66), 352, "cyan", 52),
          line([[x(143), 370], [x(143), pipe], [x(300), pipe]], { colour: bleed }),
          boot(x(127), 350, 28, 56, intakes[i]),
          boot(x(159), 350, 28, 56, intakes[i]),
          boot(x(100), y, 64, 30, inner),
          boot(x(198), y, 64, 30, middle),
          boot(x(292), y, 64, 30, outer),
          words("BLEED", x(276), 556),
          tip(x(284), pipe, i ? 270 : 90, bleed),
          // without our systems the engines' air is taken to be weak at a standstill only
          ours2 && on2(now[`iceBlind${side2}`]) ? note("SENS FAIL", x(216), pipe, "amber") : (ours2 ? on2(now[`iceLow${side2}`]) : !on2(runs2[i])) && note("PRSS LOW", x(216), pipe, "amber"),
          ring(x(80), pipe, 24, { colour: colour2, fill: "black" }),
          words("SOV", x(80), pipe, { colour: colour2 }),
          // the outer half of one side fills with the inner half of the other: PDF page 448
          boot(x(58), 706, 52, 26, i ? second2 : third),
          boot(x(124), 706, 56, 26, i ? third : second2)
        ];
      }),
      boot(355, 650, 28, 52, second2),
      boot(355, 712, 28, 56, third)
    ];
  }

  // src/mfd/sys_maint.ts
  var left3 = { align: "left" };
  var ROW4 = 25;
  function heat2(now, chosen2) {
    brakes(now).forEach(({ heat: degrees2, dead: dead2 }, i) => {
      if (!dead2) chosen2.hottest[i] = Math.max(chosen2.hottest[i], degrees2);
    });
  }
  function lines(now, { limiter: limiter2 }) {
    const amber2 = (group, text2, there2) => there2 ? [{ group, text: text2, colour: "amber" }] : [];
    const sides3 = (group, text2, key, least) => pair2(now, key).reduce((all2, value3, i) => all2.concat(amber2(group, `${"LR"[i]} ${text2}`, value3 > least)), []);
    return [
      ...sides3("FUEL", "TRANSFER LOW", "transfer", 0.5),
      ...sides3("FUEL", "LP FILTER", "lpFilter", 0.5),
      ...amber2("FLIGHT CONTROLS", "RUDDER LIMIT FAIL", limiter2.told.text === "RUDDER LIMIT FAIL"),
      ...amber2("FLIGHT CONTROLS", "ELEV TRIM MOTOR FAIL", failed(now.trimMotor)),
      ...amber2("ELECTR", "TRU FAIL", truFails(now)),
      // a controller that does not work sends nothing on its data bus, and the pages go by the backup instruments
      ...amber2("CPCS", "BACKUP INSTRUMENTS", on2(now.cpcsFail)),
      // blue: AOM volume 2, PDF pages 121 and 128
      ...on2(now.cpcsFail) || on2(now.cpcsDiffers) ? [{ group: "CPCS", text: "AUTO CTRL MAINT", colour: "cyan" }] : [],
      ...amber2("OXYGEN", "QTY ACCURACY", on2(now.oxygenBlind)),
      ...sides3("ICE PROTECT", "SWDW TEMP", "sidePane", 1.5),
      ...sides3("ICE PROTECT", "FWDW TEMP", "frontPane", 1.5),
      ...now.hydProxi > 0.5 || on2(now.switchUnit) ? [{ group: "HYDRAULICS", text: "PROXI MAINT", colour: "green" }] : []
    ];
  }
  var News = class {
    constructor() {
      this.known = [];
      this.open = false;
    }
    /** What to tell, if anything: 1 for a new line, 0 when the page is opened. */
    step(found2, open4) {
      const texts = found2.map((one) => one.text), fresh = texts.some((one) => !this.known.includes(one));
      this.known = texts;
      if (open4 && !this.open) {
        this.open = true;
        return 0;
      }
      this.open = open4;
      return fresh && !open4 ? 1 : void 0;
    }
  };
  var BURNT2 = 400;
  function maintenance(now, chosen2) {
    const [outerLeft, innerLeft, innerRight, outerRight] = chosen2.hottest, found2 = lines(now, chosen2);
    const group = (title2, x, y) => [
      words(title2, x, y, left3),
      found2.filter((one) => one.group === title2).map(({ text: text2, colour: colour2 }, i) => words(text2, x, y + (i + 1) * ROW4, __spreadProps(__spreadValues({}, left3), { colour: colour2 })))
    ];
    return [
      group("FUEL", 44, 52),
      group("FLIGHT CONTROLS", 400, 52),
      group("ELECTR", 400, 176),
      group("CPCS", 44, 226),
      group("OXYGEN", 44, 326),
      group("ICE PROTECT", 44, 400),
      group("ENGINE", 400, 400),
      group("HYDRAULICS", 44, 540),
      words("MAX BRAKE TEMPERATURES", 44, 634, left3),
      [["L INB", innerLeft], ["L OUT", outerLeft], ["R INB", innerRight], ["R OUT", outerRight]].map(([name, degrees2], i) => [
        words(name, 44, 662 + i * 27, left3),
        // AOM volume 2, PDF page 715
        words(
          `${Math.max(0, Math.round(degrees2))} \xB0C`,
          210,
          662 + i * 27,
          { align: "right", colour: degrees2 >= BURNT2 ? "amber" : "white" }
        )
      ])
    ];
  }
  var bits = (value3) => Math.min(65535, Math.max(0, Math.round(value3))).toString(2).padStart(16, "0").replace(/(.{4})(?=.)/g, "$1 ");
  function sensors(now) {
    var _a, _b;
    const [one, two3] = [(_a = tanks(now, 1)) != null ? _a : split(0), (_b = tanks(now, 2)) != null ? _b : split(0)];
    const shut = (way2) => way2 > 1 ? 0 : 1;
    const doors2 = [now.door0, now.door1, now.door2, now.exit1, now.exit2].reduce((sum, way2, i) => sum + shut(way2) * 2 ** i, 0);
    const boxes = (labels, first) => labels.split(" ").map((label2, i) => [label2, i ? 1 : first]);
    const list2 = (title2, x, y, rows) => [
      words(`${title2}:
LBL`, x, y, left3),
      rows.map(([label2, value3], i) => [
        words(label2, x, y + (i + 2) * 24, left3),
        words(bits(value3), x + 50, y + (i + 2) * 24, __spreadProps(__spreadValues({}, left3), { narrow: 0.85 }))
      ])
    ];
    return [
      line([[366, 44], [366, 762]], { width: 2 }),
      list2("L FUEL QTY", 40, 52, [
        ["261", one.inner],
        ["262", one.outer],
        ["263", one.feeder],
        ["265", one.inner + one.outer + one.feeder],
        ["272", 8193],
        ["273", 1],
        ["275", 1]
      ]),
      list2("R FUEL QTY", 380, 52, [
        ["256", two3.inner],
        ["257", two3.outer],
        ["260", two3.feeder],
        ["264", two3.inner + two3.outer + two3.feeder],
        ["270", 1],
        ["271", 1]
      ]),
      list2("CPCS CONTROLLER", 40, 292, [["057", cabinOf(now).altitude]]),
      list2("GPWS", 380, 268, [["350", 987], ["351", 1]]),
      list2("L PROXI BOX", 40, 420, boxes("270 271 272 273 274 275 276 277 300 301", doors2)),
      list2("R PROXI BOX", 380, 420, boxes("270 271 272 273 274 275 276 277 300 301", doors2))
    ];
  }

  // src/mfd/systems.ts
  var DRAWN = {
    "FLIGHT CONTROL": flightControl,
    HYDR: hydr,
    ENGINE: engine4,
    FUEL: fuel,
    ELECTR: electr,
    ECS: ecs,
    "ICE PROTECT": iceProtect,
    "CPCS OXYGEN": cabin2,
    DOORS: doors,
    "SYS MAINT": maintenance,
    "SENSOR DATA": sensors,
    APU: apu
  };
  function system2(now, chosen2) {
    heat2(now, chosen2);
    chosen2.limiter.step(now, now.ias);
    if (chosen2.page === "SENSOR DATA" && !stands(now)) chosen2.page = void 0;
    return chosen2.page && DRAWN[chosen2.page](now, chosen2);
  }

  // src/mfd/second.ts
  var X4 = 365;
  var TOP4 = 130;
  var ROW5 = 27;
  function second(now) {
    const works2 = warner(now, 2), rows = works2 ? unpacked([now.second1, now.second2, now.second3]) : [];
    const wide = 270, high2 = 44 + SECOND * ROW5, left5 = X4 - wide / 2, foot2 = TOP4 + high2;
    return [
      box(left5, TOP4, wide, high2, { fill: "black", width: 2 }),
      words("FWC2 MSG", X4, TOP4 + 18),
      rows.map(({ text: text2, colour: colour2 }, i) => words(text2, X4, TOP4 + 46 + i * ROW5, { colour: colour2 })),
      !works2 && [
        line([[left5, TOP4], [left5 + wide, foot2]], { colour: "amber" }),
        line([[left5, foot2], [left5 + wide, TOP4]], { colour: "amber" })
      ]
    ];
  }

  // src/mfd/self_test.ts
  var FIGURES = 4;
  function tested2(now, { menu, held: held2, heldFor }) {
    if (menu !== "TEST" || held2 !== 4) return now;
    return heldFor < FIGURES ? __spreadProps(__spreadValues({}, now), {
      wpId: now.wpId || "TEST",
      wpDistance: 100,
      wpTime: 3600,
      groundSpeed: 250,
      gpsCdi: -63,
      cdi1: -51,
      cdi2: -51
    }) : __spreadProps(__spreadValues({}, now), { failHeading: 1, failNav: 1 });
  }

  // src/mfd/mfd.ts
  var BEARINGS2 = ["VOR", "ADF", "FMS", "OFF"];
  var Chosen = class {
    constructor(side2) {
      this.right = new Source(2);
      this.keys = [new Press(), new Press()];
      this.bearings = ["VOR", "VOR"];
      this.side = side2;
    }
    update(now) {
      this.right.update(now.vlKey, now.fmsKey, now.takeover === 2);
      [now.bearing1, now.bearing2].forEach((key, i) => {
        if (this.keys[i].pressed(key)) this.bearings[i] = BEARINGS2[(BEARINGS2.indexOf(this.bearings[i]) + 1) % 4];
      });
      const left5 = on2(now.gps) ? "FMS" : 1, right3 = this.right.nav, mine = this.side === 2;
      const preview = mine ? this.right.preview ? 2 : void 0 : left5 === "FMS" && on2(now.has1) && on2(now.loc1) ? 1 : void 0;
      return { nav: mine ? right3 : left5, preview, same: left5 === right3, bearings: this.bearings };
    }
  };
  var FORMATS2 = ["arc", "rose", "plan"];
  function opened(side2, first) {
    if (!first || !FORMATS2.includes(first)) return new Controls(side2, first);
    const controls = new Controls(side2);
    controls.chosen.format = first;
    return controls;
  }
  function mfd(side2, first) {
    return display({
      width: 730,
      height: 895,
      rate: 12,
      sources: sources2(side2),
      samples: SAMPLES2,
      power: [side2 === 2 ? "BUS_2:A28 DISPLAY:A28" : "ESS:A12 DISPLAY:A12", "supply"],
      dimmer: side2 === 2 ? "L:DO328_DIM_EFIS2" : "L:DO328_DIM_EFIS1",
      // the knobs of the reversionary controller: quick reference handbook, PDF pages 253 and 254
      stands: {
        variable: "L:DO328_SOURCE_MFD" + side2,
        places: side2 === 2 ? { 0: ["eicas", 1], 2: ["pfd", 2] } : { 0: ["pfd", 1], 2: ["eicas", 1] }
      },
      start: () => ({
        controls: opened(side2, first),
        panel: new Chosen(side2),
        clock: 0,
        news: new News(),
        teller: new Teller(side2)
      }),
      step(read4, memory, seconds) {
        const { now, drawn, airless, cold, systems } = sensed(read4, side2);
        const { controls, panel } = memory, { chosen: chosen2 } = controls;
        memory.clock = (memory.clock + seconds) % 3600;
        const send = controls.update(now, seconds), chosenThere = panel.update(now), menu = controls.picture(now);
        const parts = system2(now, chosen2), told4 = memory.news.step(lines(now, chosen2), chosen2.page === "SYS MAINT");
        if (told4 !== void 0) send.push(["L:DO328_SYSTEM_MAINT", "number", told4]);
        send.push(...memory.teller.orders(chosen2).map((one) => [...one]));
        chosen2.recorder.step(now, seconds);
        const { recorder: { last } } = chosen2, main = chosen2.menu === "MAIN 2/2" && !parts;
        const over = main && chosen2.second ? second(now) : main && chosen2.exceed && last && exceedance(last);
        return {
          send,
          menu,
          drawn,
          under: parts || !drawn ? void 0 : picture(now, chosen2).under,
          parts: parts && flat(parts),
          empty: !systems,
          over: over ? flat(over) : void 0,
          nav: parts ? void 0 : navigation(tested2(now, chosen2), chosen2, chosenThere, blink(memory.clock), airless || cold)
        };
      },
      draw(pen, { menu, drawn, parts, empty, nav, over }) {
        if (!drawn) {
          crossed(pen, 0, 0, 730, 895);
          return;
        }
        if (parts && empty) crossed(pen, 20, 20, 690, 740, "amber");
        else if (parts) paint(pen, parts);
        else if (nav) drawNavigation(pen, nav);
        if (over) paint(pen, over);
        drawMenu2(pen, menu);
      }
    });
  }

  // src/pfd/flash.ts
  var Flash = class {
    constructor(lasting2 = 5) {
      this.gone = 0;
      this.lasting = lasting2;
    }
    /** Whether it is lit now. */
    lit(active2, seconds) {
      if (!active2) {
        this.gone = 0;
        return false;
      }
      this.gone += seconds;
      return this.gone >= this.lasting || blink(this.gone);
    }
  };
  var Setting = class {
    constructor() {
      this.known = false;
    }
    /** `heard`: a display controller works. Without one nothing chosen is known: page 614. */
    read(value3, ground5, heard = true) {
      if (this.first === void 0) {
        this.first = value3;
        this.known = !ground5;
      }
      this.known || (this.known = value3 !== this.first);
      return this.known && heard ? value3 : void 0;
    }
  };
  function wheels(value3, turn2, from, count2) {
    const found2 = [];
    let carry = Math.max(0, (value3 % turn2 - from) / (turn2 - from)), rest = Math.floor(value3 / turn2);
    for (let i = 0; i < count2; i++) {
      const digit = rest % 10;
      found2.unshift({ digit, roll: carry });
      if (digit !== 9) carry = 0;
      rest = Math.floor(rest / 10);
    }
    return found2;
  }

  // src/pfd/altitude.ts
  var NEAR3 = 1e3;
  var HELD = 250;
  var RISING = 550;
  var Altitude = class {
    constructor() {
      this.setting = new Setting();
      this.reached = false;
      this.armed = false;
      // a minimum counts once the aircraft was 50 ft above it
      this.clock = 0;
    }
    /** `unit` is the air data computer in use, `fed` whether a radio altimeter works. */
    update(now, seconds, panel, unit2, fed2, slope3, declutter) {
      this.clock += seconds;
      const altitude = clamp(now[`altitude${unit2}`], -2e3, 6e4), size = Math.abs(altitude);
      const fail = now.failAltitude > 0.5;
      const up = (feet) => (feet - altitude) * ALTITUDE.foot, seen2 = TAPE.half / ALTITUDE.foot;
      const chosen2 = this.setting.read(now.selAltitude, now.ground > 0.5, panel.heard);
      const alert = this.alert(chosen2, altitude);
      const minimum2 = panel.minimum === "MDA" && !fail && !declutter ? panel.set.MDA : void 0;
      if (minimum2 === void 0 || altitude > minimum2 + 50) this.armed = minimum2 !== void 0;
      const baro = now[`baro${unit2}`], known = !fail && chosen2 !== void 0;
      return {
        fail,
        wheels: wheels(size, 100, 80, 3),
        last: altitude,
        sign: altitude < 0 ? "minus" : altitude < 1e4 ? "hatch" : "",
        marks: marks(altitude - seen2, altitude + seen2, 100).map((feet) => ({
          up: up(feet),
          long: feet % 500 === 0,
          label: feet % (feet < 1e4 ? 200 : 500) === 0 ? String(feet) : ""
        })),
        trend: clamp(now.vertical / 10 * ALTITUDE.foot, -TAPE.half, TAPE.half),
        // where it is in 6 seconds
        ground: fed2 && now.radio < RISING ? TAPE.half * (1 - clamp(now.radio, 0, RISING) / RISING) : 0,
        chosen: declutter ? void 0 : {
          text: known ? String(Math.round(chosen2)) : "-----",
          hatch: known && chosen2 < 1e4,
          colour: !known || alert === "left" ? "amber" : "cyan",
          boxed: known && alert === "near",
          lit: !known || alert !== "left" || blink(this.clock),
          up: known && !slope3 ? clamp(up(chosen2), -TAPE.half, TAPE.half) : void 0
        },
        minimum: minimum2 === void 0 || Math.abs(up(minimum2)) > TAPE.half ? void 0 : { up: up(minimum2), colour: this.armed && altitude <= minimum2 ? "amber" : "cyan" },
        below: this.armed && minimum2 !== void 0 && altitude <= minimum2,
        baro: panel.hecto ? String(Math.round(baro)) : (baro / 33.8639).toFixed(2) + "IN",
        metres: panel.hecto && !fail ? Math.round(altitude * 0.3048) + "M" : ""
      };
    }
    alert(chosen2, altitude) {
      if (chosen2 !== this.chosen) this.reached = false;
      this.chosen = chosen2;
      if (chosen2 === void 0) return "";
      const away2 = Math.abs(chosen2 - altitude);
      if (away2 <= HELD) this.reached = true;
      if (away2 > NEAR3) this.reached = false;
      return away2 > NEAR3 || away2 <= HELD ? "" : this.reached ? "left" : "near";
    }
  };
  function rung(feet) {
    const thousands = Math.min(3.5, Math.abs(feet) / 1e3);
    return Math.sign(feet) * (thousands < 1 ? 47 * thousands : 47 + 26 * (thousands - 1));
  }
  function climb(feet) {
    const size = Math.abs(feet), shown4 = size < 975 ? nearest(size, 50) : Math.min(9900, nearest(size, 100));
    return shown4 === 0 ? "0" : (shown4 < 1e3 ? feet < 0 ? "-" : "+" : "") + shown4;
  }
  function vertical(now, target, limiting = false) {
    const wanted = now.selVertical;
    const band3 = (low, high2, colour2) => high2 > low ? [{ low: rung(low), high: rung(high2), colour: colour2 }] : [];
    return {
      fail: now.failVertical > 0.5,
      up: rung(now.vertical),
      text: climb(now.vertical),
      // what the traffic warning wants: AOM volume 2, PDF pages 537 and 885
      bands: [...band3(now.redLow, now.redHigh, "red"), ...band3(now.greenLow, now.greenHigh, "green")],
      traffic: stateOf(now.trafficState),
      target: !target ? void 0 : {
        text: `VS${wanted < 0 ? "\u2193" : "\u2191"}${Math.min(9900, Math.abs(Math.round(wanted)))}`,
        up: rung(wanted),
        beyond: Math.abs(wanted) > 3500,
        colour: limiting ? "amber" : "cyan"
      }
    };
  }

  // src/pfd/attitude.ts
  var MARKERS = [
    { letter: "O", colour: "cyan", rate: 2 },
    { letter: "M", colour: "amber", rate: 3 },
    { letter: "I", colour: "white", rate: 6 }
  ];
  var steep = (pitch, bank) => Math.abs(bank) > 65 || pitch > 30 || pitch < -20;
  var height = (feet) => Math.max(0, nearest(feet, feet < 200 ? 5 : 10));
  var Attitude = class {
    constructor() {
      this.glide = new Flash();
      this.ground = new Flash();
      this.armed = false;
      // the decision height counts once it was left behind
      this.clock = 0;
    }
    update(now, seconds, panel, mode3, below, fed2) {
      this.clock += seconds;
      const pitch = clamp(-now.pitch, -90, 90), bank = between(0, -now.bank), declutter = steep(pitch, bank);
      const fail = now.failAttitude > 0.5, radio4 = height(now.radio), set = panel.set.DH;
      const decision = panel.minimum === "DH" && fed2 ? set : void 0;
      const shown4 = now.radio <= 2500 && !declutter;
      if (decision === void 0 || radio4 > decision + 50) this.armed = decision !== void 0;
      const low = this.armed && decision !== void 0 && radio4 <= decision;
      const amber2 = (text2) => ({ text: text2, colour: "amber" });
      const near = this.armed && decision !== void 0 && !low && radio4 <= decision + 50;
      const marker = declutter ? void 0 : MARKERS[Math.round(now.marker) - 1];
      return {
        pitch,
        bank,
        fail,
        declutter,
        slip: clamp(now.slip / 127, -1, 1),
        single: now.cross < 0.5,
        // without a mode in roll the single cue stays level with the aircraft: estimate
        bars: mode3.bars && !declutter && !fail ? {
          up: clamp(mode3.command.pitch - pitch, -20, 20),
          roll: mode3.bars === "both",
          right: mode3.bars === "both" ? clamp(between(bank, mode3.command.bank), -30, 30) : 0
        } : void 0,
        // a failed radio altimeter: PDF page 550
        radio: !fed2 ? declutter ? void 0 : amber2("RA") : !shown4 || near && !blink(this.clock) ? void 0 : low ? amber2(String(radio4)) : { text: String(radio4), colour: "green" },
        minimum: declutter ? void 0 : minimum(panel, now.radio, low, below),
        alert: low && shown4 ? "DH" : below && !declutter ? "MDA" : "",
        marker: marker && this.clock * marker.rate % 1 < 0.6 ? marker : void 0,
        // the ground proximity warning, systems/core/src/ground_proximity.rs. Both words have the same place: PDF pages
        // 517 and 550. The red one stays in a steep attitude: estimate
        glide: this.glide.lit(!declutter && now.belowGlide > 0.5, seconds),
        // the stick pusher, page 550; it matters most in a steep attitude, so it stays there: estimate
        pushes: now.pushes > 0,
        ground: this.ground.lit(now.groundWarning > 0.5, seconds)
      };
    }
  };
  function minimum(panel, radio4, low, below) {
    const value3 = panel.set[panel.minimum], label2 = panel.minimum;
    if (value3 === void 0) return { text: label2 === "DH" ? "----" : "-----", label: label2, colour: "amber" };
    if (label2 === "DH" ? radio4 > 2500 && panel.sinceSet > 5 : value3 < 20) return void 0;
    return { text: String(value3), label: label2, colour: low || below ? "amber" : "cyan" };
  }

  // src/pfd/compass.ts
  var ROSE3 = 130;
  var ARC3 = 62;
  var NAMES3 = { 0: "N", 90: "E", 180: "S", 270: "W" };
  var Compass = class {
    constructor() {
      this.setting = new Setting();
      this.clock = 0;
    }
    update(now, seconds, panel, side2, sources9) {
      this.clock += seconds;
      const nose = circle(now.heading), fail = now.failHeading > 0.5, reach = panel.arc ? ARC3 : ROSE3;
      const angle2 = (direction) => between(nose, direction);
      const main = guide(now, panel.nav), preview = panel.preview ? radio(now, side2 === 2 ? 2 : 1) : void 0;
      const bug2 = this.setting.read(panel.own ? now.selHeading : now.crossHeading, now.ground > 0.5, panel.heard);
      const lost = fail || !main.ok && main.fms || !main.fms && !panel.heard;
      const turning = preview !== void 0 && panel.sinceCourse < 15;
      const colour2 = panel.same || main.nav === 3 - side2 ? "amber" : main.fms ? "magenta" : "green";
      const soon = main.fms && now.wpTime > 0 && now.wpTime < 60;
      return {
        fail,
        reach,
        source: sources9.heading,
        screens: sources9.screens,
        nose,
        labels: marksOf(nose, reach),
        bug: fail || bug2 === void 0 ? void 0 : seen(angle2(bug2), reach),
        bugText: fail || bug2 === void 0 ? "---" : heading(bug2),
        course: lost ? void 0 : __spreadProps(__spreadValues({}, pointer2(main, angle2, reach)), { colour: colour2 }),
        preview: fail || !(preview == null ? void 0 : preview.ok) ? void 0 : pointer2(preview, angle2, reach),
        courseLabel: main.fms && !turning ? "DTK" : "CRS",
        courseText: lost ? "---" : heading(turning ? preview.course : main.course),
        courseColour: lost ? "amber" : turning ? "white" : colour2,
        name: { text: main.word, colour: main.ok ? colour2 : "red" },
        previewName: preview && { text: preview.word, colour: preview.ok ? "white" : "red" },
        distance: main.distance === void 0 ? "---NM" : `${main.distance.toFixed(main.distance < 99.95 ? 1 : 0)}NM`,
        distanceColour: main.distance === void 0 ? "amber" : colour2,
        held: main.held,
        ident: soon && !blink(this.clock) ? "" : main.ident.slice(0, 6),
        approach: main.fms && main.ok && now.gpsApproach > 0.5,
        track: fail || now.groundSpeed < 20 ? void 0 : seen(angle2(now.track), reach),
        bearings: panel.bearings.map((kind, i) => bearing(now, kind, i, fail, angle2))
      };
    }
  };
  var seen = (angle2, reach) => ({ angle: angle2, off: Math.abs(angle2) <= reach ? 0 : Math.sign(angle2) });
  function marksOf(nose, reach) {
    var _a;
    const found2 = [];
    for (let mark2 = 0; mark2 < 360; mark2 += 30) {
      const angle2 = between(nose, mark2);
      if (Math.abs(angle2) <= reach) found2.push({ angle: angle2, text: (_a = NAMES3[mark2]) != null ? _a : String(mark2 / 10) });
    }
    return found2;
  }
  function pointer2(from, angle2, reach) {
    return __spreadProps(__spreadValues({}, seen(angle2(from.course), reach)), { lateral: from.ok ? from.lateral : void 0, to: from.to });
  }
  function bearing(now, kind, which, fail, angle2) {
    if (kind === "OFF") return void 0;
    if (kind === "FMS") return { name: "FMS", angle: fail || now.wpId === "" ? void 0 : angle2(now.wpBearing) };
    if (kind === "ADF") {
      const unit3 = which === 1 && now.adfTwo > 0.5 ? 2 : 1;
      const ok = now[`adfSignal${unit3}`] > 0 && !(now.failAdf > 0.5) && !fail;
      return { name: "ADF" + unit3, angle: ok ? angle2(now[`adf${unit3}`]) : void 0 };
    }
    const unit2 = which === 1 ? 2 : 1, from = radio(now, unit2);
    return { name: "VOR" + unit2, angle: from.ok && !from.loc && !fail ? angle2(now[`radial${unit2}`] + 180) : void 0 };
  }

  // src/pfd/deviation.ts
  function deviations(primary, preview, nose, colour2, vnav) {
    var _a;
    const beam = primary.loc ? primary : (preview == null ? void 0 : preview.loc) ? preview : void 0;
    const tint = beam === primary ? colour2 : "grey";
    const back = beam !== void 0 && Math.abs(between(nose, beam.course)) > 92 ? -1 : 1;
    const path = (_a = vnav == null ? void 0 : vnav.path) != null ? _a : primary.fms ? primary.slope : void 0;
    return {
      lateral: beam && { at: beam.ok ? beam.lateral * back : void 0, colour: tint },
      slope: beam || path !== void 0 ? {
        beam: beam == null ? void 0 : beam.slope,
        colour: tint,
        path,
        vta: !!(vnav == null ? void 0 : vnav.vta),
        failed: beam === primary && beam.slope === void 0 && back === 1
        // GS in red
      } : void 0
    };
  }

  // src/pfd/draw_speed.ts
  var { left: L, right: R2 } = SPEED;
  var { top: top2, bottom, middle: Y2, half } = TAPE;
  var HIGH5 = bottom - top2;
  var WINDOW = [
    [L + 4, Y2 - 19],
    [84, Y2 - 19],
    [84, Y2 - 46],
    [109, Y2 - 46],
    [109, Y2 + 46],
    [84, Y2 + 46],
    [84, Y2 + 19],
    [L + 4, Y2 + 19]
  ];
  function drawWheel(pen, { digit, roll }, x, y, size, colour2, blank = false) {
    const step = size * 1.4;
    if (!blank) pen.text(digit, x, y + roll * step, { size, colour: colour2 });
    if (roll > 0) pen.text((digit + 1) % 10, x, y + (roll - 1) * step, { size, colour: colour2 });
  }
  function drawBug(pen, x, up, way2, colour2) {
    const y = Y2 - up, a = up >= half ? 0 : -10, b = up <= -half ? 0 : 10;
    pen.shape([[x, y], [x + 17 * way2, y + a], [x + 17 * way2, y + b]], { fill: colour2, colour: colour2, width: 1.5 });
  }
  function drawTarget(pen, x, up, way2) {
    const y = Y2 - up, a = up >= half ? 0 : -10, b = up <= -half ? 0 : 10;
    pen.shape([[x, y], [x + 17 * way2, y + a], [x + 17 * way2, y + b]], { colour: "magenta", width: 2 });
  }
  function bugs(pen, tape2) {
    const { bugColour: colour2 } = tape2;
    for (const { up, label: label2, aside } of tape2.bugs) {
      const y2 = Y2 - up, x = R2 + 16 + aside * 17;
      pen.line([[R2 + 3, y2], [x, y2]], { colour: colour2 });
      pen.line([[x, y2 - 6], [x, y2 + 6]], { colour: colour2 });
      pen.text(label2, x + 6, y2, { colour: colour2, size: 14, align: "left", narrow: 0.9 });
    }
    if (tape2.reference === void 0) return;
    const y = Y2 - tape2.reference;
    pen.line([
      [R2 + 16, y - 13],
      [R2 + 4, y - 13],
      [R2 + 4, y - 7],
      [R2 + 12, y],
      [R2 + 4, y + 7],
      [R2 + 4, y + 13],
      [R2 + 16, y + 13]
    ], { colour: tape2.referenceColour });
  }
  function inside3(pen, tape2) {
    for (const { up, label: label2 } of tape2.marks) {
      pen.line([[R2 - 13, Y2 - up], [R2, Y2 - up]], { width: 2.5 });
      pen.text(label2, R2 - 19, Y2 - up, { size: 18, align: "right", narrow: 0.95 });
    }
    if (tape2.over !== void 0) pen.box(R2 - 9, top2, 9, half - tape2.over, { fill: "red", bare: true });
    if (tape2.under !== void 0) pen.box(R2 - 9, Y2 - tape2.under, 9, half + tape2.under, { fill: "red", bare: true });
    if (tape2.reference !== void 0) {
      pen.line([[L, Y2 - tape2.reference], [R2, Y2 - tape2.reference]], { colour: tape2.referenceColour, width: 2.5 });
    }
  }
  function drawSpeed(pen, tape2, fms4) {
    pen.box(L, top2, R2 - L, HIGH5, { fill: "tape", bare: true });
    if (!tape2.fail) pen.window(L, top2, R2 - L + 2, HIGH5, () => inside3(pen, tape2));
    pen.line([[L, top2], [R2, top2], [R2, bottom], [L, bottom]], { width: 2.5 });
    pen.shape(WINDOW, { fill: "black", width: 2.5 });
    pen.line([[R2 - 7, Y2], [R2 + 16, Y2]], { width: 2.5 });
    if (tape2.fail) crossed(pen, L, top2, R2 - L, HIGH5);
    else {
      pen.inside(WINDOW, () => {
        tape2.wheels.forEach((wheel, i) => drawWheel(pen, wheel, 51 + i * 21, Y2, 27, tape2.colour, i === 0 && !wheel.digit));
        const whole = Math.floor(tape2.last);
        for (let i = -1; i <= 2; i++) {
          pen.text((whole + i + 10) % 10, 96.5, Y2 - (whole + i - tape2.last) * 34, { size: 27, colour: tape2.colour });
        }
      });
      if (Math.abs(tape2.trend) > 3) pen.line([[R2 + 6, Y2], [R2 + 6, Y2 - tape2.trend]], { colour: "magenta", width: 5 });
      bugs(pen, tape2);
      if (fms4 !== void 0) drawTarget(pen, R2 + 3, fms4, 1);
    }
    if (tape2.chosen) {
      pen.text(tape2.chosen.text, (L + R2) / 2, 80, { colour: tape2.chosen.colour, size: 20 });
      if (tape2.chosen.up !== void 0) drawBug(pen, R2 + 3, tape2.chosen.up, 1, tape2.chosen.colour);
    }
    pen.text(tape2.foot.text, (L + R2) / 2, 502, { colour: tape2.foot.colour, size: 18, narrow: 0.95 });
  }

  // src/pfd/draw_altitude.ts
  var { left: L2, right: R3 } = ALTITUDE;
  var { top: top3, bottom: bottom2, middle: Y3 } = TAPE;
  var HIGH6 = bottom2 - top3;
  var WINDOW2 = [
    [L2 + 9, Y3 - 18],
    [662, Y3 - 18],
    [662, Y3 - 34],
    [R3 - 2, Y3 - 34],
    [R3 - 2, Y3 + 34],
    [662, Y3 + 34],
    [662, Y3 + 18],
    [L2 + 9, Y3 + 18]
  ];
  function hatch(pen, x, y, size, colour2) {
    const wide = size * 0.56, high2 = size;
    pen.box(x - wide / 2, y - high2 / 2, wide, high2, { colour: colour2, width: 1.5 });
    for (const at of [-0.3, 0, 0.3]) {
      pen.line([[x - wide / 2, y + high2 * (at + 0.18)], [x + wide / 2, y + high2 * (at - 0.18)]], { colour: colour2, width: 1.5 });
    }
  }
  function inside4(pen, tape2) {
    if (tape2.ground) pen.box(L2, bottom2 - tape2.ground, R3 - L2, tape2.ground, { fill: "ground", bare: true });
    for (const { up, long: long2, label: label2 } of tape2.marks) {
      pen.line([[L2, Y3 - up], [L2 + (long2 ? 20 : 14), Y3 - up]], { width: long2 ? 4 : 2.5 });
      pen.text(label2, R3 - 5, Y3 - up, { size: 18, align: "right", narrow: 0.95 });
    }
    if (tape2.minimum) pen.line([[L2, Y3 - tape2.minimum.up], [R3, Y3 - tape2.minimum.up]], { colour: tape2.minimum.colour });
  }
  function figures(pen, tape2) {
    tape2.wheels.forEach((wheel, i) => {
      const blank = i === 0 && wheel.digit === 0 || i === 1 && !tape2.wheels[0].digit && !wheel.digit;
      if (i || tape2.sign !== "hatch") drawWheel(pen, wheel, L2 + 21 + i * 17.5, Y3, 22, "white", blank);
    });
    if (tape2.sign === "hatch") hatch(pen, L2 + 20, Y3, 21, "white");
    if (tape2.sign === "minus") pen.text("-", L2 + 20, Y3, { size: 22 });
    const step = Math.floor(tape2.last / 20);
    for (let i = -1; i <= 2; i++) {
      const feet = (step + i) * 20, figure3 = String(Math.abs(feet) % 100).padStart(2, "0");
      pen.text(figure3, 682, Y3 - (feet - tape2.last) * 1.15, { size: 17, narrow: 0.95 });
    }
  }
  function drawAltitude(pen, tape2, fms4) {
    pen.box(L2, top3, R3 - L2, HIGH6, { fill: "tape", bare: true });
    if (!tape2.fail) pen.window(L2 - 2, top3, R3 - L2 + 2, HIGH6, () => inside4(pen, tape2));
    pen.line([[R3, top3], [L2, top3], [L2, bottom2], [R3, bottom2]], { width: 2.5 });
    pen.shape(WINDOW2, { fill: "black", width: 2.5 });
    pen.line([[L2 - 18, Y3], [L2 + 9, Y3]], { width: 2.5 });
    if (tape2.fail) crossed(pen, L2, top3, R3 - L2, HIGH6);
    else {
      pen.inside(WINDOW2, () => figures(pen, tape2));
      if (Math.abs(tape2.trend) > 3) pen.line([[L2 - 6, Y3], [L2 - 6, Y3 - tape2.trend]], { colour: "magenta", width: 5 });
    }
    if (tape2.minimum) {
      const y = Y3 - tape2.minimum.up;
      pen.line([
        [L2 - 16, y - 13],
        [L2 - 4, y - 13],
        [L2 - 4, y - 7],
        [L2 - 12, y],
        [L2 - 4, y + 7],
        [L2 - 4, y + 13],
        [L2 - 16, y + 13]
      ], { colour: tape2.minimum.colour });
    }
    const chosen2 = tape2.chosen;
    if (chosen2 == null ? void 0 : chosen2.lit) {
      pen.text(chosen2.text, R3 - 6, 78, { colour: chosen2.colour, size: 20, align: "right" });
      if (chosen2.hatch) hatch(pen, R3 - 6 - chosen2.text.length * 16.2 - 7, 78, 19, chosen2.colour);
      if (chosen2.boxed) pen.box(L2 + 4, 64, R3 - L2 - 2, 28, { colour: chosen2.colour, width: 2 });
    }
    if ((chosen2 == null ? void 0 : chosen2.up) !== void 0) drawBug(pen, L2 - 3, chosen2.up, -1, chosen2.colour);
    if (fms4) {
      const wide = fms4.text.length * 11 + 8;
      pen.text(fms4.text, L2 - 8, top3 + 2, { colour: "magenta", size: 17, align: "right" });
      if (fms4.boxed) pen.box(L2 - 4 - wide, top3 - 11, wide, 26, { colour: "magenta", width: 2 });
      drawTarget(pen, L2 - 3, fms4.up, -1);
    }
    pen.text(tape2.baro, 650, 503, { colour: "cyan", size: 19 });
    pen.text(tape2.metres, 650, 530, { size: 19 });
  }
  var { left: left4, right: right2, middle: ZERO2, half: REACH } = VERTICAL;
  var PIVOT = { x: 766, y: ZERO2 };
  function drawVertical(pen, scale5) {
    pen.line([[right2, ZERO2 - REACH], [left4, ZERO2 - REACH], [left4, ZERO2 + REACH], [right2, ZERO2 + REACH]], { width: 2.5 });
    if (!scale5.fail) {
      for (const { low, high: high2, colour: colour3 } of scale5.bands) {
        pen.box(left4 + 1, ZERO2 - high2, 11, high2 - low, { fill: colour3, bare: true });
      }
      for (const way2 of [-1, 1]) {
        for (const feet of [500, 1e3, 2e3, 3e3]) {
          const y = ZERO2 - way2 * rung(feet), lean = way2 * rung(feet) * 0.1;
          pen.line([[left4, y], [left4 + (feet === 500 ? 8 : 13), y + lean * (feet === 500 ? 0.6 : 1)]], { width: 2.5 });
          if (feet !== 500) pen.text(feet / 1e3, left4 + 23, y + lean * 1.6, { size: 15 });
        }
      }
      pen.line([[left4, ZERO2], [left4 + 14, ZERO2]], { width: 2.5 });
      pen.window(left4 - 6, ZERO2 - REACH, right2 - left4 + 6, 2 * REACH, () => pen.line([[left4 - 4, ZERO2 - scale5.up], [PIVOT.x, PIVOT.y]], { width: 4 }));
      if (scale5.target && !scale5.target.beyond) {
        const y = ZERO2 - scale5.target.up;
        pen.line([[left4 - 20, y + scale5.target.up * -0.1], [left4 + 10, y]], { colour: scale5.target.colour, width: 4.5 });
      }
    }
    pen.box(643, ZERO2 - 14, right2 - 643, 28, { fill: "black", width: 2.5 });
    if (scale5.fail) crossed(pen, left4, ZERO2 - REACH, right2 - left4, 2 * REACH);
    else pen.text(scale5.text, right2 - 5, ZERO2, { size: 17, align: "right", narrow: 0.92 });
    const { text: text2, colour: colour2 } = scale5.traffic;
    if (text2) pen.text(text2 === "TA ONLY" ? text2 : "TCAS " + text2, 658, ZERO2 + REACH + 20, { size: 14, colour: colour2 });
    if (!scale5.target) return;
    pen.text(scale5.target.text, 658, ZERO2 - REACH - 17, { colour: scale5.target.colour, size: 17 });
  }

  // src/pfd/draw_ball.ts
  var { x: X5, y: Y4, r: R4, degree: DEGREE2 } = BALL;
  var PITCH2 = [2.5, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90];
  var CHEVRONS = [45, 65, -35, -50, -65];
  function ladder(pen, { pitch, bank, radio: radio4 }) {
    const turn2 = bank * Math.PI / 180, down3 = 122 * Math.cos(turn2) - pitch * DEGREE2, aside = -122 * Math.sin(turn2);
    const free2 = (x, y, half2) => !radio4 || Math.abs(y - down3) > 21 || Math.abs(x - aside) > half2 + 34;
    for (const mark2 of PITCH2) {
      for (const degrees2 of [mark2, -mark2]) {
        const y = -degrees2 * DEGREE2;
        if (Math.abs(degrees2 - pitch) > 27) continue;
        const half2 = mark2 % 10 === 0 ? 38 : mark2 % 5 === 0 ? 20 : 10;
        if (free2(0, y, half2)) pen.line([[-half2, y], [half2, y]], { width: 2.5 });
        if (mark2 % 10) continue;
        for (const x of [-58, 58]) if (free2(x, y, 10)) pen.text(mark2, x, y, { size: 17, narrow: 0.9 });
      }
    }
    for (const degrees2 of CHEVRONS) {
      if (Math.abs(degrees2 - pitch) > 32) continue;
      const y = -degrees2 * DEGREE2, way2 = degrees2 > 0 ? 1 : -1;
      pen.line([[-34, y - 14 * way2], [0, y + 20 * way2], [34, y - 14 * way2]], { colour: "red", width: 7 });
    }
  }
  function rollScale(pen, lowBank) {
    for (const mark2 of [10, 20, 30, 60]) {
      for (const angle2 of mark2 === 30 ? [29.2, 30.8, -29.2, -30.8] : [mark2, -mark2]) {
        pen.line([polar(X5, Y4, angle2, R4), polar(X5, Y4, angle2, R4 + (mark2 === 30 ? 15 : 9))], { width: 2.5 });
      }
    }
    for (const angle2 of [45, -45]) {
      pen.at(...polar(X5, Y4, angle2, R4 + 2), angle2, () => pen.shape([[0, 0], [-8, -14], [8, -14]], { width: 2.5 }));
    }
    if (lowBank) pen.arc(X5, Y4, R4 + 14, -17, 17, { colour: "green", width: 4 });
    pen.shape([[X5, Y4 - R4 - 1], [X5 - 11, Y4 - R4 - 18], [X5 + 11, Y4 - R4 - 18]], { width: 2.5, fill: "black" });
  }
  function rollPointer(pen, bank, slip) {
    pen.at(X5, Y4, -bank, () => {
      pen.shape([[0, -R4 + 4], [-19, -R4 + 34], [19, -R4 + 34]], { fill: "white", width: 1.5 });
      pen.box(-5 + slip * 34, -R4 + 18, 10, 14, { fill: "black", width: 2 });
    });
  }
  function crossBars(pen, { up, right: right3, roll }) {
    const x = X5 + clamp(right3 * 3, -95, 95), y = Y4 - up * DEGREE2;
    if (roll) pen.line([[x, Y4 - 104], [x, Y4 + 104]], { colour: "magenta", width: 4 });
    pen.line([[X5 - 104, y], [X5 + 104, y]], { colour: "magenta", width: 4 });
  }
  function singleCue(pen, up, right3) {
    pen.at(X5, Y4 - up * DEGREE2, clamp(right3, -30, 30), () => {
      for (const way2 of [-1, 1]) {
        pen.shape(
          [[8 * way2, -1], [122 * way2, 20], [122 * way2, 34], [44 * way2, 15]],
          { fill: "magenta", colour: "black", width: 1 }
        );
      }
    });
  }
  var WING = (way2) => [
    [X5 + 34 * way2, Y4 - 4],
    [X5 + 104 * way2, Y4 - 4],
    [X5 + 104 * way2, Y4 + 4],
    [X5 + 42 * way2, Y4 + 4],
    [X5 + 42 * way2, Y4 + 26],
    [X5 + 34 * way2, Y4 + 26]
  ];
  var LEFT3 = WING(-1);
  var RIGHT3 = WING(1);
  function aircraft2(pen, single) {
    if (!single) {
      for (const wing of [LEFT3, RIGHT3]) pen.shape(wing, { fill: "black", colour: "yellow", width: 2.5 });
      pen.box(X5 - 4, Y4 - 4, 8, 8, { fill: "black", colour: "yellow", width: 2 });
      return;
    }
    pen.shape(
      [[X5, Y4], [X5 - 78, Y4 + 20], [X5 - 26, Y4 + 17], [X5, Y4 + 10], [X5 + 26, Y4 + 17], [X5 + 78, Y4 + 20]],
      { fill: "black", colour: "yellow", width: 2.5 }
    );
    for (const way2 of [-1, 1]) pen.box(X5 + way2 * (FLAT2 - 9) - 9, Y4 - 5, 18, 10, { fill: "black", width: 2 });
  }
  function drawBall(pen, ball2, lowBank) {
    pen.inside(OUTLINE, () => {
      if (ball2.fail) pen.box(X5 - R4, Y4 - R4, 2 * R4, 2 * R4, { fill: "cyan", bare: true });
      else {
        pen.at(X5, Y4, -ball2.bank, () => {
          const horizon = ball2.pitch * DEGREE2;
          pen.box(-300, -900 + horizon, 600, 900, { fill: "sky", bare: true });
          pen.box(-300, horizon, 600, 900, { fill: "ground", bare: true });
          pen.line([[-300, horizon], [300, horizon]], { width: 2.5 });
          pen.at(0, horizon, 0, () => ladder(pen, ball2));
        });
        rollPointer(pen, ball2.bank, ball2.slip);
      }
    });
    pen.shape(OUTLINE, { width: 3 });
    rollScale(pen, lowBank && !ball2.declutter);
    if (ball2.bars && ball2.single) singleCue(pen, ball2.bars.up, ball2.bars.right);
    aircraft2(pen, ball2.single);
    if (ball2.bars && !ball2.single) crossBars(pen, ball2.bars);
  }

  // src/pfd/draw_compass.ts
  var { x: X6, y: Y5, r: R5, dot: DOT2 } = ROSE2;
  var TIP = R5 - 50;
  function scale3(pen, rose2) {
    const first = Math.ceil((rose2.nose - rose2.reach) / 5) * 5;
    for (let mark2 = first; mark2 <= rose2.nose + rose2.reach; mark2 += 5) {
      const angle2 = mark2 - rose2.nose;
      pen.line([polar(X6, Y5, angle2, R5), polar(X6, Y5, angle2, R5 - (mark2 % 10 ? 13 : 20))], { width: 2.5 });
    }
    if (rose2.fail) return;
    for (const { angle: angle2, text: text2 } of rose2.labels) {
      pen.at(...polar(X6, Y5, angle2, R5 - 34), angle2, () => pen.text(text2, 0, 0, { size: 17 }));
    }
  }
  function bug(pen, at, reach) {
    if (at.off) {
      offScale(pen, at.off, reach, R5 + 11, "cyan");
      return;
    }
    pen.at(X6, Y5, at.angle, () => {
      for (const way2 of [-1, 1]) {
        pen.shape(
          [[2 * way2, -R5 - 3], [15 * way2, -R5 - 3], [15 * way2, -R5 - 17], [8 * way2, -R5 - 17]],
          { fill: "cyan", bare: true }
        );
      }
    });
  }
  function offScale(pen, way2, reach, far2, colour2) {
    pen.at(...polar(X6, Y5, way2 * (reach + 2), far2), way2 * reach, () => {
      pen.line([[-9 * way2, 0], [9 * way2, 0]], { colour: colour2, width: 3.5 });
      pen.line([[2 * way2, -7], [10 * way2, 0], [2 * way2, 7]], { colour: colour2, width: 3.5 });
    });
  }
  function course3(pen, at, reach, colour2, thin) {
    const width = thin ? 2.5 : 8, fill = thin ? void 0 : colour2;
    if (at.off && reach < 90) offScale(pen, at.off, reach, R5 - 30, colour2);
    pen.at(X6, Y5, at.angle, () => {
      pen.line([[0, -TIP], [0, -72]], { colour: colour2, width });
      pen.shape([[0, -TIP + 10], [-13, -TIP + 34], [13, -TIP + 34]], { colour: colour2, fill: fill != null ? fill : "black", width: 2.5 });
      pen.line([[0, 72], [0, TIP]], { colour: colour2, width });
      if (at.lateral === void 0) return;
      pen.line([[at.lateral * DOT2, -58], [at.lateral * DOT2, 58]], { colour: colour2, width });
    });
  }
  function deviation(pen, at) {
    pen.at(X6, Y5, at.angle, () => {
      for (const dot of [-2, -1, 1, 2]) pen.arc(dot * DOT2, 0, 5, 0, 360, { width: 2.5 });
      if (at.to) pen.shape([[0, -52 * at.to], [-12, -32 * at.to], [12, -32 * at.to]], { fill: "white", bare: true });
    });
  }
  function bearings(pen, rose2) {
    rose2.bearings.forEach((one, i) => {
      if ((one == null ? void 0 : one.angle) === void 0) return;
      const ring2 = i === 0, colour2 = ring2 ? "cyan" : "white", how = { colour: colour2, width: 2.5 };
      pen.at(X6, Y5, one.angle, () => {
        pen.line([[0, -TIP], [0, -TIP + 14]], how);
        if (ring2) {
          pen.arc(0, -TIP + 25, 11, 0, 360, how);
          pen.line([[0, -TIP + 36], [0, -56]], how);
          pen.line([[0, 56], [0, TIP]], how);
        } else {
          pen.shape([[0, -TIP + 13], [11, -TIP + 27], [0, -TIP + 41], [-11, -TIP + 27]], how);
          for (const x of [-9, 9]) pen.line([[x, -TIP + 31], [x, -52]], how);
          pen.line([[-9, 52], [-9, TIP - 14], [9, TIP - 14], [9, 52]], how);
          pen.line([[0, TIP - 14], [0, TIP]], how);
        }
      });
    });
  }
  function aircraft3(pen) {
    pen.line([[X6, Y5 - 19], [X6, Y5 + 20]], { width: 5 });
    pen.line([[X6 - 22, Y5 + 4], [X6, Y5 - 7], [X6 + 22, Y5 + 4]], { width: 4 });
    pen.line([[X6 - 9, Y5 + 20], [X6, Y5 + 15], [X6 + 9, Y5 + 20]], { width: 3.5 });
  }
  function names(pen, rose2) {
    pen.text("HDG", 66, 582, { colour: "cyan", size: 19 });
    pen.text(rose2.bugText, 66, 610, { colour: rose2.bugText[0] === "-" ? "amber" : "cyan", size: 19 });
    if (rose2.bearings[0]) {
      pen.arc(48, 706, 10, 0, 360, { colour: "cyan" });
      pen.text(rose2.bearings[0].name, 66, 706, { colour: "cyan", size: 17, align: "left" });
    }
    if (rose2.bearings[1]) {
      pen.shape([[48, 728], [59, 741], [48, 754], [37, 741]]);
      pen.text(rose2.bearings[1].name, 66, 741, { size: 17, align: "left" });
    }
    pen.text(rose2.courseLabel, 66, 824, { colour: rose2.courseColour, size: 19 });
    pen.text(rose2.courseText, 66, 852, { colour: rose2.courseColour, size: 19 });
    pen.text(rose2.name.text, 186, 552, { colour: rose2.name.colour, size: 20 });
    if (rose2.previewName) pen.text(rose2.previewName.text, 186, 580, { colour: rose2.previewName.colour, size: 18 });
    pen.text(rose2.distance, 522, 552, { colour: rose2.distanceColour, size: 18 });
    if (rose2.held) pen.text("H", 578, 552, { colour: "amber", size: 18 });
    pen.text(rose2.ident, 522, 578, { colour: rose2.distanceColour, size: 18 });
    if (rose2.approach) pen.text("APP", 142, 652, { colour: "magenta", size: 17 });
    pen.text(rose2.source, 350, 526, { colour: rose2.source === "TEST" ? "red" : "amber", size: 15 });
    if (rose2.screens) boxed(pen, rose2.screens, 262, 526, "amber", 15);
  }
  function radar(pen, { tested: tested4, range: range2, words: words3 }) {
    if (tested4) testPattern(pen, X6, Y5, R5, tested4);
    if (range2 !== void 0) {
      pen.arc(X6, Y5, R5 / 2, -75, 75, { width: 2 });
      for (const way2 of [-1, 1]) pen.text(String(range2), X6 + way2 * (R5 / 2 + 34), Y5 - 22, { size: 15 });
    }
    words3.forEach(({ text: text2, colour: colour2 }, i) => pen.text(text2, 560, 612 + 26 * i, { colour: colour2, size: 17 }));
  }
  function drawCompass(pen, rose2, tested4, sees) {
    radar(pen, sees);
    scale3(pen, rose2);
    if (rose2.course) deviation(pen, rose2.course);
    bearings(pen, rose2);
    if (rose2.preview) course3(pen, rose2.preview, rose2.reach, "grey", true);
    if (rose2.course) course3(pen, rose2.course, rose2.reach, rose2.course.colour, false);
    aircraft3(pen);
    if (rose2.bug) bug(pen, rose2.bug, rose2.reach);
    if (rose2.track && !rose2.track.off) {
      pen.at(X6, Y5, rose2.track.angle, () => pen.text("T", 0, -R5 - 12, { colour: "magenta", size: 16 }));
    }
    pen.shape([[X6, Y5 - R5 + 1], [X6 - 11, Y5 - R5 - 17], [X6 + 11, Y5 - R5 - 17]], { width: 2.5 });
    pen.line([[X6, Y5 - R5], [X6, Y5 - R5 + 24]], { width: 2.5 });
    if (rose2.fail) boxed(pen, tested4 ? "HDG\nTEST" : "HDG\nFAIL", X6, Y5 - 84, tested4 ? "amber" : "red", 21);
    names(pen, rose2);
  }

  // src/pfd/words.ts
  var LATERAL = ["", "ROL", "HDG", "VOR", "*VOR", "OS", "*OS", "LOC", "BC", "LNAV", "AZ"];
  var VERTICAL2 = [
    "",
    "PIT",
    "VS",
    "FLCH",
    "ASEL",
    "ALT",
    "GS",
    "GP",
    "T/O",
    "GA",
    "VFLCH",
    "VASEL",
    "VALT",
    "VPTH",
    "VNAV",
    "AL-GS",
    "AL-GP",
    "AL-VN"
  ];
  var word = (words3, number4) => {
    var _a;
    return (_a = words3[Math.round(number4)]) != null ? _a : "";
  };

  // src/pfd/ours.ts
  var on4 = (value3) => value3 > 0.5;
  var CAPTURED = 5;
  var ARROWS = ["\u2190", "\u2192", "\u2190\u2192"];
  var Ours = class {
    constructor() {
      this.warned = 0;
    }
    // seconds since the autopilot went off
    update(now, seconds) {
      var _a;
      const lateral = word(LATERAL, now.flownLateral), vertical2 = word(VERTICAL2, now.flownVertical);
      const lit2 = (age) => age >= CAPTURED || blink(age);
      const flown = Math.round(now.autopilot), warning2 = on4(now.warning);
      this.warned = warning2 ? this.warned + seconds : 0;
      const off = warning2 && this.warned % 0.5 < 0.25 ? "off" : void 0;
      const shown4 = vertical2 === "T/O" || vertical2 === "GA" || !on4(now.directorOff) ? Math.round(now.bars) : 0;
      return {
        armedLateral: word(LATERAL, now.lateralArmed),
        lateral: lit2(now.lateralAge) ? lateral : "",
        vertical: lit2(now.verticalAge) ? vertical2 : "",
        armedVertical: word(VERTICAL2, now.verticalArmed),
        active: lateral !== "",
        vs: vertical2 === "VS",
        slope: vertical2 === "GS" || vertical2 === "GP",
        autopilot: flown === 1 ? "on" : flown === 2 ? "tcs" : off,
        arrow: lateral ? (_a = ARROWS[Math.round(now.couple)]) != null ? _a : "" : "",
        bars: shown4 === 0 ? void 0 : shown4 === 1 ? "pitch" : "both",
        command: { pitch: now.wantedPitch, bank: now.wantedBank },
        lowBank: on4(now.lowBank),
        limiting: on4(now.limiting),
        categoryTwo: on4(now.categoryTwo),
        fail: on4(now.directorFail)
      };
    }
  };

  // src/pfd/modes.ts
  var on5 = (value3) => value3 > 0.5;
  var NONE = { armedLateral: "", lateral: "", vertical: "", armedVertical: "" };
  function modes(now, takeoff2) {
    if (!on5(now.ap) && !on5(now.fd)) return NONE;
    const course6 = on5(now.gps) ? "LNAV" : radio(now, 1).loc ? "LOC" : "VOR", path = on5(now.gps) ? "VPTH" : "GS";
    const wanted = on5(now.bcMode) ? "BC" : on5(now.navMode) || on5(now.appMode) ? course6 : "";
    const heading2 = on5(now.hdgMode);
    const vertical2 = on5(now.gsActive) ? path : takeoff2 ? takeoff2 : on5(now.altMode) ? on5(now.altArm) ? "ASEL" : "ALT" : on5(now.flchMode) ? "FLCH" : on5(now.vsMode) ? "VS" : "PIT";
    const level2 = on5(now.altArm) && vertical2 !== "ASEL", slope3 = on5(now.gsArm) && vertical2 !== path;
    return {
      armedLateral: heading2 ? wanted : "",
      lateral: heading2 ? "HDG" : wanted || "ROL",
      vertical: vertical2,
      armedVertical: slope3 ? path === "GS" ? level2 ? "AL-GS" : "GS" : level2 ? "AL-VN" : "VNAV" : level2 ? "ASEL" : ""
    };
  }
  var Guidance = class {
    constructor() {
      this.last = NONE;
      this.flashes = [new Flash(), new Flash()];
      this.captured = [false, false];
      this.takeoff = "";
      this.engaged = false;
      this.sinceOff = Infinity;
      this.ours = new Ours();
    }
    update(now, seconds) {
      if (on5(now.guided)) return this.ours.update(now, seconds);
      if (!on5(now.takeoff)) this.takeoff = "";
      else this.takeoff || (this.takeoff = on5(now.ground) ? "T/O" : "GA");
      const shown4 = modes(now, this.takeoff), last = this.last;
      if (shown4.lateral !== last.lateral) this.captured[0] = last.armedLateral === shown4.lateral;
      if (shown4.vertical !== last.vertical) {
        this.captured[1] = last.vertical !== "" && (shown4.vertical === "ASEL" || shown4.vertical === "GS" || shown4.vertical === "VPTH");
      }
      this.last = shown4;
      const lit2 = this.captured.map((yes, i) => !yes || this.flashes[i].lit(true, seconds));
      this.captured.forEach((yes, i) => {
        if (!yes) this.flashes[i].lit(false, seconds);
      });
      const engaged = on5(now.ap);
      this.sinceOff = this.engaged && !engaged ? 0 : this.sinceOff + seconds;
      this.engaged = engaged;
      const one = radio(now, 1), two3 = radio(now, 2);
      const shows = !on5(now.directorOff) || shown4.vertical === "T/O" || shown4.vertical === "GA";
      const dual2 = shown4.lateral === "LOC" && shown4.vertical === "GS" && two3.ok && two3.loc && one.ident === two3.ident;
      return __spreadProps(__spreadValues({}, shown4), {
        lateral: lit2[0] ? shown4.lateral : "",
        vertical: lit2[1] ? shown4.vertical : "",
        active: shown4.lateral !== "",
        vs: shown4.vertical === "VS",
        slope: shown4.vertical === "GS",
        // a normal disconnection: red, flashing for 2 seconds; how it was disconnected is not known here
        autopilot: engaged ? "on" : this.sinceOff < 2 && this.sinceOff % 0.5 < 0.25 ? "off" : void 0,
        arrow: !shown4.lateral ? "" : dual2 ? "\u2190\u2192" : on5(now.couple) ? "\u2192" : "\u2190",
        bars: on5(now.fd) && shows ? bars(shown4) : void 0,
        command: { pitch: -now.fdPitch, bank: -now.fdBank },
        // the simulator counts both the other way round
        lowBank: now.maxBank > 0 && now.maxBank < 18,
        // the reduced limit is 17 degrees
        limiting: false,
        categoryTwo: false,
        fail: false
        // it does not tell
      });
    }
  };
  var bars = ({ lateral, vertical: vertical2 }) => lateral && lateral !== "ROL" ? "both" : vertical2 && vertical2 !== "PIT" ? "pitch" : void 0;

  // src/pfd/radar.ts
  var OPEN2 = 45;
  var SECTOR2 = 30;
  function word2(now, asks, lit2) {
    const { wxrState: state } = now;
    if (state === RADAR.ready && asks) {
      return now.ground > 0.5 ? { text: lit2 ? "TX" : "", colour: "amber" } : { text: "TX", colour: "cyan" };
    }
    if (state === RADAR.off || state === RADAR.failed) return { text: "WX", colour: "amber" };
    return { text: "SBY", colour: state === RADAR.forced && asks ? "amber" : "cyan" };
  }
  var Weather = class {
    constructor() {
      this.clock = 0;
    }
    update(now, seconds, arc2) {
      var _a;
      this.clock += seconds;
      if (!arc2) return { words: [], range: void 0 };
      const mode3 = (_a = MODES[now.wxrMode]) != null ? _a : "STBY", target = now.wxrTarget > 0.5, react = now.wxrReact > 0.5;
      const words3 = [word2(now, mode3 !== "STBY", blink(this.clock))], range2 = now.wxrRange / 2;
      if (target && mode3 === "WX") words3.push({ text: "T", colour: "green" });
      if (now.wxrState !== RADAR.ready || mode3 === "STBY" || now.failHeading > 0.5) return { words: words3, range: range2 };
      const open4 = now.wxrSector > 0.5 ? SECTOR2 : OPEN2;
      if (mode3 === "TEST") return { words: words3, range: range2, tested: { react, target, open: open4 } };
      return { words: words3, range: range2, under: {
        ground: mode3 === "GMAP",
        x: ROSE2.x,
        y: ROSE2.y,
        radius: ROSE2.r,
        miles: now.wxrRange,
        open: open4,
        gain: now.wxrGain < 0 ? void 0 : now.wxrGain,
        lat: now.lat,
        lon: now.lon,
        heading: now.trueHeading,
        tilt: now.wxrTilt,
        altitude: now.trueAltitude
      } };
    }
  };

  // src/pfd/sensed.ts
  var NEEDED3 = [
    "adc",
    "adcWrong",
    "ahrsMain",
    "ahrsAux",
    "ahrs",
    "ahrsWrong",
    "iac",
    "sg",
    "dauA",
    "dauB",
    "control",
    "radar",
    "radarWrong",
    "nav",
    "navWrong",
    "dme",
    "adf",
    "engineApart",
    "probe"
  ];
  var UNITS2 = __spreadValues(__spreadValues(__spreadValues(__spreadValues({}, units(...NEEDED3)), REVERSION), HOLD), PROBES);
  var WHOLE3 = __spreadValues(__spreadValues(__spreadValues(__spreadValues({}, working(...NEEDED3)), NORMAL), FREE), OPEN);
  var LATERAL2 = WRONG.lateral / 2.5 * 127;
  var SLOPE = WRONG.slope / 2 * 119;
  var either2 = (one, broken2) => one > 0.5 || broken2 ? 1 : 0;
  function sensed2(read4, side2) {
    var _a, _b, _c, _d;
    const air2 = unit(turned(read4, "sourceAdc"), side2), turn2 = unit(turned(read4, "sourceAtt"), side2);
    const own11 = side2 === 2 ? 2 : 1, cross = own11 === 1 ? 2 : 1;
    const airGone = !works(read4, "adc", air2), turnGone = !attitude(read4, turn2);
    const speed = works(read4, "adcWrong", air2) ? 0 : WRONG.speed, tilt = !works(read4, "ahrsWrong", turn2);
    const high2 = [1, 2].map((n) => works(read4, "adcWrong", n) ? 0 : WRONG.altitude);
    const probe = probed(read4, air2), off = [1, 2].map((n) => {
      var _a2, _b2;
      return (_b2 = (_a2 = probed(read4, n)) == null ? void 0 : _a2.off) != null ? _b2 : 0;
    });
    const radar2 = works(read4, "radar", own11) ? own11 : cross, fed2 = works(read4, "radar", radar2);
    const radio4 = [1, 2].map((n) => {
      const lives = works(read4, "nav", n), wrong2 = !works(read4, "navWrong", n);
      return {
        has: lives ? read4[`has${n}`] : 0,
        dme: measured2(read4, n, lives && read4[`has${n}`] > 0.5),
        cdi: read4[`cdi${n}`] + (wrong2 ? LATERAL2 : 0),
        gsi: read4[`gsi${n}`] + (wrong2 ? SLOPE : 0),
        adfSignal: works(read4, "adf", n) ? read4[`adfSignal${n}`] : 0
      };
    });
    const now = __spreadProps(__spreadValues({}, read4), {
      failSpeed: either2(read4.failSpeed, airGone),
      failAltitude: either2(read4.failAltitude, airGone),
      failVertical: either2(read4.failVertical, airGone),
      failAttitude: either2(read4.failAttitude, turnGone),
      failHeading: either2(read4.failHeading, turnGone),
      ias: ((_a = probe == null ? void 0 : probe.ias) != null ? _a : read4.ias) + speed,
      mach: works(read4, "probe", air2) ? (_b = probe == null ? void 0 : probe.mach) != null ? _b : read4.mach : NaN,
      altitude1: read4.altitude1 + high2[0] + off[0],
      altitude2: read4.altitude2 + high2[1] + off[1],
      vertical: (probe == null ? void 0 : probe.still) ? 0 : read4.vertical,
      // the simulator counts nose down and left wing down as positive
      pitch: read4.pitch - (tilt ? WRONG.pitch : 0),
      bank: read4.bank - (tilt ? WRONG.bank : 0),
      heading: read4.heading + (tilt ? WRONG.heading : 0),
      radio: measured(read4, radar2, read4.radio),
      has1: radio4[0].has,
      has2: radio4[1].has,
      hasDme1: radio4[0].dme === void 0 ? 0 : 1,
      hasDme2: radio4[1].dme === void 0 ? 0 : 1,
      dme1: (_c = radio4[0].dme) != null ? _c : 0,
      dme2: (_d = radio4[1].dme) != null ? _d : 0,
      cdi1: radio4[0].cdi,
      cdi2: radio4[1].cdi,
      gsi1: radio4[0].gsi,
      gsi2: radio4[1].gsi,
      adfSignal1: radio4[0].adfSignal,
      adfSignal2: radio4[1].adfSignal
    });
    return { now, air: air2, turn: turn2, fed: fed2, radar: radar2, drawn: generator(read4, unit(turned(read4, "sourceSg"), side2)) };
  }
  function shown2({ now, air: air2, turn: turn2, fed: fed2, radar: radar2 }, primary) {
    const level2 = now.failAttitude > 0.5, dark2 = now.failSpeed > 0.5 || now.failPitot > 0.5;
    const beam = primary.ok && primary.loc;
    return {
      units: ["A" + air2, "T" + turn2, "N" + primary.nav, "R" + radar2],
      pitch: level2 ? void 0 : -now.pitch,
      bank: level2 ? void 0 : -now.bank,
      heading: now.failHeading > 0.5 ? void 0 : now.heading,
      speed: dark2 ? void 0 : now.ias,
      altitude: now.failAltitude > 0.5 ? void 0 : now[`altitude${air2}`],
      lateral: beam ? primary.lateral : void 0,
      slope: beam ? primary.slope : void 0,
      height: fed2 && now.radio <= 2500 ? now.radio : void 0
    };
  }
  var FROM = { IAS: 0, ALT: 0, ATT: 1, HDG: 1, LOC: 2, GS: 2, RA: 3 };
  var STAY = ["ATT", "IAS", "ALT"];
  var Comparison = class {
    constructor() {
      this.flashes = /* @__PURE__ */ new Map();
    }
    update(read4, mine, others2, declutter, seconds) {
      const found2 = apart(mine, others2), all2 = Object.keys(found2);
      const there2 = all2.filter((key) => found2[key] && mine.units[FROM[key]] !== others2.units[FROM[key]]);
      if ([1, 2].some((n) => !works(read4, "engineApart", n) && acquired(read4, n) && works(read4, "dauA", n) && works(read4, "dauB", n))) there2.push("ENG");
      if (read4.warningsApart > 0.5) there2.push("FWC");
      return [...all2, "ENG", "FWC"].filter((key) => {
        var _a;
        const flash = (_a = this.flashes.get(key)) != null ? _a : new Flash();
        this.flashes.set(key, flash);
        return flash.lit(there2.includes(key) && (!declutter || STAY.includes(key)), seconds);
      });
    }
  };

  // src/pfd/samples.ts
  var number2 = (words3, word3) => words3.indexOf(word3);
  var IDLE2 = __spreadProps(__spreadValues({
    pitch: 0,
    bank: 0,
    slip: 0,
    heading: 0,
    track: 0,
    groundSpeed: 0,
    ias: 0,
    mach: 0,
    vertical: 0,
    radio: 0,
    ground: 1,
    gear: 1,
    alpha: 0,
    stall: 16,
    flaps: 0,
    marker: 0,
    feeder1: 187,
    feeder2: 187,
    hornLeft: 0,
    hornRight: 0,
    lowFail1: 0,
    lowFail2: 0,
    failSpeed: 0,
    failPitot: 0,
    failAltitude: 0,
    failVertical: 0,
    failAttitude: 0,
    failHeading: 0,
    failNav: 0,
    failAdf: 0,
    ap: 0,
    fd: 0,
    fdPitch: 0,
    fdBank: 0,
    hdgMode: 0,
    navMode: 0,
    appMode: 0,
    bcMode: 0,
    takeoff: 0,
    flchMode: 0,
    vsMode: 0,
    altMode: 0,
    altArm: 0,
    gsArm: 0,
    gsActive: 0,
    maxBank: 27,
    selSpeed: 0,
    selHeading: 0,
    selAltitude: 0,
    selVertical: 0,
    couple: 0,
    cross: 1,
    directorOff: 0,
    guided: 0,
    autopilot: 0,
    warning: 0,
    flownLateral: 0,
    lateralArmed: 0,
    flownVertical: 0,
    verticalArmed: 0,
    lateralAge: 99,
    verticalAge: 99,
    bars: 0,
    wantedPitch: 0,
    wantedBank: 0,
    lowBank: 0,
    limiting: 0,
    categoryTwo: 0,
    directorFail: 0,
    vnavOn: 0,
    vnavClimb: 0,
    vnavFall: 0,
    vnavPath: 0,
    vnavSink: 0,
    vnavSpeed: 0,
    v1: 0,
    vr: 0,
    v2: 0,
    vfsc: 0,
    vsec: 0,
    vcl: 0,
    vc: 0,
    vlr: 0,
    ve: 0,
    vref: 0,
    vflo: 0,
    rating: 0,
    flapsWanted: 0,
    gps: 0,
    wpId: "",
    wpDistance: 0,
    wpBearing: 0,
    wpTrack: 0,
    wpTime: 0,
    gpsCdi: 0,
    gpsGsi: 0,
    gpsApproach: 0,
    adfTwo: 0,
    altitude1: 0,
    altitude2: 0,
    baro1: 1013.25,
    baro2: 1013.25,
    has1: 0,
    has2: 0,
    loc1: 0,
    loc2: 0,
    slope1: 0,
    slope2: 0,
    flag1: 0,
    flag2: 0,
    cdi1: 0,
    cdi2: 0,
    gsi1: 0,
    gsi2: 0,
    obs1: 0,
    obs2: 0,
    radial1: 0,
    radial2: 0,
    to1: 0,
    to2: 0,
    hasDme1: 0,
    hasDme2: 0,
    dme1: 0,
    dme2: 0,
    ident1: "",
    ident2: "",
    frequency1: 113.2,
    frequency2: 114.7,
    adf1: 0,
    adf2: 0,
    adfSignal1: 0,
    adfSignal2: 0
  }, WHOLE3), {
    crossHeading: 0,
    minimumRing: 0,
    minimumKnob: 0,
    minimumPush: 0,
    baroRing: 0,
    format: 0,
    bearing1: 0,
    bearing2: 0,
    vlKey: 0,
    fmsKey: 0,
    takeover: 0,
    test1: 0,
    test2: 0,
    groundWarning: 0,
    pushes: 0,
    belowGlide: 0,
    warningsApart: 0,
    trafficState: 2,
    redLow: 0,
    redHigh: 0,
    greenLow: 0,
    greenHigh: 0,
    lat: 48,
    lon: 11,
    trueHeading: 0,
    trueAltitude: 21e3,
    wxrState: 3,
    wxrMode: 0,
    wxrRange: 50,
    wxrTilt: 0,
    wxrGain: -1,
    wxrSector: 0,
    wxrTarget: 0,
    wxrReact: 1
  });
  var cruise2 = __spreadProps(__spreadValues({}, IDLE2), {
    ground: 0,
    gear: 0,
    radio: 17400,
    ap: 1,
    fd: 1,
    pitch: -1.5,
    fdPitch: -1.6,
    alpha: 1.2,
    heading: 262,
    track: 257,
    groundSpeed: 268,
    ias: 210,
    mach: 0.45,
    vertical: 20,
    altitude1: 19020,
    altitude2: 19020,
    selAltitude: 19e3,
    selSpeed: 210,
    selHeading: 265,
    hdgMode: 1,
    navMode: 1,
    altMode: 1,
    vc: 220,
    has1: 1,
    obs1: 250,
    radial1: 77,
    to1: 1,
    cdi1: 80,
    hasDme1: 1,
    dme1: 53.8,
    ident1: "ALP",
    has2: 1,
    obs2: 250,
    radial2: 141,
    to2: 2,
    cdi2: -30,
    hasDme2: 1,
    dme2: 31.2,
    ident2: "BRN"
  });
  var approach = __spreadProps(__spreadValues({}, IDLE2), {
    ground: 0,
    radio: 640,
    ap: 1,
    fd: 1,
    pitch: 0.6,
    bank: -2,
    fdPitch: 1,
    fdBank: -1,
    alpha: 5,
    flaps: 20,
    heading: 191,
    track: 194,
    groundSpeed: 121,
    ias: 124,
    mach: 0.19,
    vertical: -650,
    altitude1: 1984,
    altitude2: 1984,
    baro1: 1006,
    baro2: 1006,
    selAltitude: 4e3,
    selSpeed: 120,
    selHeading: 185,
    navMode: 1,
    appMode: 1,
    gsActive: 1,
    vref: 115,
    vflo: 140,
    rating: 4,
    flapsWanted: 20,
    minimumPush: 1,
    marker: 1,
    has1: 1,
    loc1: 1,
    slope1: 1,
    flag1: 1,
    frequency1: 109.5,
    obs1: 194,
    cdi1: 14,
    gsi1: -20,
    hasDme1: 1,
    dme1: 1.9,
    ident1: "IAL",
    has2: 1,
    obs2: 210,
    radial2: 338,
    to2: 1,
    hasDme2: 1,
    dme2: 14.4,
    ident2: "BRN",
    frequency2: 114.7,
    adfSignal1: 1,
    adf1: 201
  });
  var limited = __spreadProps(__spreadValues({}, cruise2), {
    guided: 1,
    autopilot: 2,
    flownLateral: number2(LATERAL, "HDG"),
    lateralArmed: number2(LATERAL, "VOR"),
    flownVertical: number2(VERTICAL2, "VS"),
    verticalArmed: number2(VERTICAL2, "ASEL"),
    bars: 2,
    wantedPitch: -2.5,
    wantedBank: -17,
    bank: 12,
    lowBank: 1,
    limiting: 1,
    selAltitude: 8e3,
    selVertical: -3e3,
    vertical: -2300,
    ias: 262,
    selSpeed: 262,
    mach: 0.49,
    pitch: 2,
    couple: 1,
    altitude1: 15480,
    altitude2: 15480
  });
  var dual = __spreadProps(__spreadValues({}, approach), {
    guided: 1,
    autopilot: 1,
    flownLateral: number2(LATERAL, "LOC"),
    flownVertical: number2(VERTICAL2, "GS"),
    bars: 2,
    wantedPitch: -0.4,
    wantedBank: 0.5,
    categoryTwo: 1,
    couple: 2,
    has2: 1,
    loc2: 1,
    slope2: 1,
    flag2: 1,
    ident2: "IAL",
    frequency2: 109.5
  });
  var ground2 = __spreadProps(__spreadValues({}, IDLE2), {
    radio: 2,
    altitude1: 1486,
    altitude2: 1486,
    heading: 75,
    baro1: 1019,
    baro2: 1019
  });
  var takeoff = __spreadProps(__spreadValues({}, IDLE2), {
    ias: 87,
    radio: 2,
    altitude1: 1120,
    altitude2: 1120,
    heading: 8,
    track: 8,
    groundSpeed: 88,
    fd: 1,
    takeoff: 1,
    hdgMode: 1,
    fdPitch: -8,
    slip: 15,
    v1: 111,
    vr: 113,
    v2: 118,
    vfsc: 132,
    has1: 1,
    obs1: 120,
    radial1: 271,
    to1: 1,
    cdi1: 90,
    hasDme1: 1,
    dme1: 1.9,
    ident1: "ALP",
    flaps: 12,
    cross: 0,
    rating: 1,
    flapsWanted: 12
  });
  var flapless = __spreadProps(__spreadValues({}, takeoff), { flaps: 0 });
  var arc = __spreadProps(__spreadValues({}, IDLE2), {
    ground: 0,
    gear: 0,
    radio: 5200,
    ap: 1,
    fd: 1,
    pitch: -5,
    bank: 14,
    fdPitch: -6.5,
    fdBank: 20,
    alpha: 3,
    heading: 60,
    track: 64,
    groundSpeed: 190,
    ias: 180,
    mach: 0.31,
    vertical: 1500,
    altitude1: 6320,
    altitude2: 6320,
    selAltitude: 7e3,
    selSpeed: 200,
    selHeading: 160,
    navMode: 1,
    flchMode: 1,
    altArm: 1,
    vcl: 180,
    vsec: 172,
    gps: 1,
    wpId: "KORAX",
    wpDistance: 6.1,
    wpBearing: 71,
    wpTrack: 73,
    wpTime: 200,
    gpsCdi: 25,
    format: 1,
    has1: 1,
    loc1: 1,
    frequency1: 110.3,
    obs1: 107,
    cdi1: -90,
    slope1: 1,
    flag1: 1,
    gsi1: 100,
    ident1: "IAL",
    maxBank: 17,
    cross: 0,
    wxrMode: 1,
    wxrTarget: 1
  });
  var descent = __spreadProps(__spreadValues({}, IDLE2), {
    ground: 0,
    gear: 0,
    radio: 2140,
    ap: 1,
    fd: 1,
    pitch: 2,
    fdPitch: 2.5,
    alpha: 3,
    heading: 154,
    track: 157,
    groundSpeed: 160,
    ias: 150,
    mach: 0.24,
    vertical: -900,
    altitude1: 2680,
    altitude2: 2950,
    baro2: 1023.5,
    selAltitude: 2e3,
    selSpeed: 132,
    selHeading: 154,
    hdgMode: 1,
    appMode: 1,
    vsMode: 1,
    selVertical: -1e3,
    altArm: 1,
    gsArm: 1,
    vref: 115,
    vflo: 140,
    vsec: 132,
    has1: 1,
    loc1: 1,
    slope1: 1,
    flag1: 1,
    frequency1: 109.5,
    obs1: 194,
    cdi1: 127,
    gsi1: -119,
    hasDme1: 1,
    dme1: 13.4,
    ident1: "IAL",
    fmsKey: 1,
    wpId: "KORAX",
    wpDistance: 8.2,
    wpBearing: 171,
    wpTrack: 170,
    wpTime: 220,
    gpsApproach: 1,
    gpsGsi: -40,
    bearing1: 1,
    adfSignal1: 1,
    adf1: 205,
    bearing2: 1
  });
  var failed2 = __spreadProps(__spreadValues({}, IDLE2), {
    ground: 0,
    radio: 1430,
    ias: 160,
    altitude1: 5e3,
    altitude2: 5e3,
    fd: 1,
    hdgMode: 1,
    failSpeed: 1,
    failAltitude: 1,
    failVertical: 1,
    failAttitude: 1,
    failHeading: 1,
    radarFed1: 0,
    radarFed2: 0,
    frequency1: 109.5,
    sourceSg: 2,
    sourceAtt: 2
  });
  var units2 = __spreadProps(__spreadValues({}, approach), { adcFail1: 1, ahrsFail1: 1, controlFail1: 1, radarFail1: 1, radarFail2: 1 });
  var wrong = __spreadProps(__spreadValues({}, approach), {
    adcWrongFail2: 1,
    ahrsWrongFail2: 1,
    radarWrongFail2: 1,
    navWrongFail2: 1,
    engineApartFail1: 1,
    warningsApart: 1,
    has2: 1,
    loc2: 1,
    slope2: 1,
    flag2: 1,
    frequency2: 109.5,
    obs2: 194,
    cdi2: 14,
    gsi2: -20,
    ident2: "IAL"
  });
  var crossed2 = __spreadProps(__spreadValues({}, approach), { sgFail1: 1, iacFed2: 0 });
  var upset = __spreadProps(__spreadValues({}, IDLE2), {
    ground: 0,
    gear: 0,
    radio: 1900,
    pitch: -33,
    bank: 48,
    slip: -70,
    heading: 300,
    track: 290,
    groundSpeed: 90,
    ias: 98,
    mach: 0.15,
    vertical: 4200,
    altitude1: 9930,
    altitude2: 9600,
    alpha: 14,
    selAltitude: 9e3,
    vsMode: 1,
    ap: 1
  });
  var avoiding = __spreadProps(__spreadValues({}, cruise2), { redLow: -9900, redHigh: 1500, greenLow: 1500, greenHigh: 2e3 });
  var SAMPLES3 = {
    cruise: cruise2,
    approach,
    ground: ground2,
    takeoff,
    flapless,
    arc,
    descent,
    failed: failed2,
    upset,
    limited,
    dual,
    units: units2,
    wrong,
    crossed: crossed2,
    avoiding
  };

  // src/pfd/self_test.ts
  var RADIO = 1;
  var UNITS3 = 2;
  var SCREENS2 = 4;
  var FIGURES2 = 4;
  var CLIMB = 50;
  var TREND = 40;
  var COURSE = -51;
  var OTHERS2 = -63;
  var SelfTest = class {
    constructor() {
      this.key = 0;
      this.time = 0;
    }
    update(now, seconds, side2) {
      const own11 = side2 === 2 ? now.test2 : now.test1, other = side2 === 2 ? now.test1 : now.test2;
      const key = own11 > 0.5 ? own11 : other === SCREENS2 ? other : 0;
      this.time = key === this.key ? this.time + seconds : 0;
      this.key = key;
      return {
        now: this.values(now),
        trend: key !== UNITS3 ? void 0 : this.time < FIGURES2 ? -TREND : TREND,
        units: key === UNITS3,
        screens: key === SCREENS2,
        radio: own11 === RADIO || other === RADIO
      };
    }
    values(now) {
      const early = this.time < FIGURES2;
      switch (this.key) {
        case RADIO:
          return __spreadProps(__spreadValues({}, now), { radio: Math.min(100, Math.max(0, now.radio) + this.time * CLIMB) });
        case UNITS3:
          return __spreadProps(__spreadValues({}, now), {
            failAttitude: 1,
            failHeading: 1,
            ias: early ? 100 : 275,
            altitude1: 1e3,
            altitude2: 1e3,
            vertical: 5e3
          });
        case SCREENS2:
          return early ? __spreadProps(__spreadValues({}, now), {
            wpId: now.wpId || "TEST",
            wpDistance: 100,
            wpTime: 3600,
            groundSpeed: 250,
            gpsCdi: OTHERS2,
            cdi1: COURSE,
            cdi2: COURSE,
            gsi1: OTHERS2,
            gsi2: OTHERS2,
            has1: 1,
            has2: 1,
            loc1: 1,
            loc2: 1,
            slope1: 1,
            slope2: 1,
            flag1: 1,
            flag2: 1,
            hasDme1: 1,
            hasDme2: 1,
            dme1: 100,
            dme2: 100
          }) : __spreadProps(__spreadValues({}, now), { failSpeed: 1, failAltitude: 1, failVertical: 1, failAttitude: 1, failHeading: 1, failNav: 1 });
        default:
          return now;
      }
    }
  };

  // src/pfd/sources.ts
  function both4(key, name, unit2) {
    return { [key + 1]: [name + ":1", unit2], [key + 2]: [name + ":2", unit2] };
  }
  var SPEEDS2 = {
    v1: ["L:DO328_V1", "number"],
    vr: ["L:DO328_VR", "number"],
    v2: ["L:DO328_V2", "number"],
    vfsc: ["L:DO328_VFSC", "number"],
    vsec: ["L:DO328_VSEC", "number"],
    vcl: ["L:DO328_VCL", "number"],
    vc: ["L:DO328_VC", "number"],
    vlr: ["L:DO328_VLRNG", "number"],
    ve: ["L:DO328_VSTD", "number"],
    vref: ["L:DO328_VREF", "number"],
    vflo: ["L:DO328_VFLO", "number"],
    // the part of the flight that is chosen there, and the flaps that belong to it: eicas/refs.ts
    rating: ["L:DO328_REF_RATING", "number"],
    flapsWanted: ["L:DO328_REF_FLAPS", "number"]
  };
  var GUIDANCE = {
    ap: ["AUTOPILOT MASTER", "bool"],
    fd: ["AUTOPILOT FLIGHT DIRECTOR ACTIVE", "bool"],
    fdPitch: ["AUTOPILOT FLIGHT DIRECTOR PITCH", "degrees"],
    fdBank: ["AUTOPILOT FLIGHT DIRECTOR BANK", "degrees"],
    hdgMode: ["AUTOPILOT HEADING LOCK", "bool"],
    navMode: ["AUTOPILOT NAV1 LOCK", "bool"],
    appMode: ["AUTOPILOT APPROACH HOLD", "bool"],
    bcMode: ["AUTOPILOT BACKCOURSE HOLD", "bool"],
    takeoff: ["AUTOPILOT TAKEOFF POWER ACTIVE", "bool"],
    flchMode: ["AUTOPILOT FLIGHT LEVEL CHANGE", "bool"],
    vsMode: ["AUTOPILOT VERTICAL HOLD", "bool"],
    altMode: ["AUTOPILOT ALTITUDE LOCK", "bool"],
    altArm: ["AUTOPILOT ALTITUDE ARM", "bool"],
    gsArm: ["AUTOPILOT GLIDESLOPE ARM", "bool"],
    gsActive: ["AUTOPILOT GLIDESLOPE ACTIVE", "bool"],
    maxBank: ["AUTOPILOT MAX BANK", "degrees"],
    selSpeed: guided("FGC_IAS", "AUTOPILOT AIRSPEED HOLD VAR", "knots"),
    selAltitude: guided("ALT_SELECT", "AUTOPILOT ALTITUDE LOCK VAR", "feet"),
    selVertical: guided("FGC_VS", "AUTOPILOT VERTICAL HOLD VAR", "feet per minute"),
    couple: guided("FGC_COUPLED", "L:DO328_CPL", "number"),
    cross: ["L:DO328_FD_CROSS", "number"],
    directorOff: ["L:DO328_FD_OFF", "number"]
    // both are set in the menu of the other screen
  };
  var OURS = {
    guided: [GUIDES, "number"],
    autopilot: ["L:DO328_FGC_AP", "number"],
    warning: ["L:DO328_FGC_AP_WARNING", "number"],
    flownLateral: ["L:DO328_FGC_LATERAL", "number"],
    lateralArmed: ["L:DO328_FGC_LATERAL_ARMED", "number"],
    flownVertical: ["L:DO328_FGC_VERTICAL", "number"],
    verticalArmed: ["L:DO328_FGC_VERTICAL_ARMED", "number"],
    lateralAge: ["L:DO328_FGC_LATERAL_AGE", "number"],
    verticalAge: ["L:DO328_FGC_VERTICAL_AGE", "number"],
    bars: ["L:DO328_FGC_BARS", "number"],
    wantedPitch: ["L:DO328_FGC_PITCH", "number"],
    wantedBank: ["L:DO328_FGC_BANK", "number"],
    lowBank: ["L:DO328_FGC_LOW_BANK", "number"],
    limiting: ["L:DO328_FGC_LIMITING", "number"],
    categoryTwo: ["L:DO328_FGC_CAT2", "number"],
    directorFail: ["L:DO328_FGC_FD_FAIL", "number"]
  };
  var PROFILE2 = {
    vnavOn: [VNAV.on, "number"],
    vnavClimb: [VNAV.climb, "number"],
    vnavFall: [VNAV.fall, "number"],
    vnavPath: [VNAV.path, "number"],
    vnavSink: [VNAV.sink, "number"],
    vnavSpeed: [VNAV.speed, "number"]
  };
  var FLIGHT2 = {
    pitch: ["PLANE PITCH DEGREES", "degrees"],
    bank: ["PLANE BANK DEGREES", "degrees"],
    slip: ["TURN COORDINATOR BALL", "position 128"],
    heading: ["PLANE HEADING DEGREES MAGNETIC", "degrees"],
    track: ["GPS GROUND MAGNETIC TRACK", "degrees"],
    groundSpeed: ["GPS GROUND SPEED", "knots"],
    ias: ["AIRSPEED INDICATED", "knots"],
    mach: ["AIRSPEED MACH", "mach"],
    vertical: ["VERTICAL SPEED", "feet per minute"],
    radio: ["RADIO HEIGHT", "feet"],
    ground: ["SIM ON GROUND", "bool"],
    gear: ["GEAR HANDLE POSITION", "percent over 100"],
    alpha: ["INCIDENCE ALPHA", "degrees"],
    stall: ["STALL ALPHA", "degrees"],
    flaps: ["TRAILING EDGE FLAPS LEFT ANGLE", "degrees"],
    marker: ["MARKER BEACON STATE", "enum"],
    feeder1: tank("feeder", 1, "pounds"),
    feeder2: tank("feeder", 2, "pounds"),
    hornLeft: ["L:DO328_ICE_HORNS_LH", "number"],
    hornRight: ["L:DO328_ICE_HORNS_RH", "number"],
    lowFail1: result("LOW_#_FAIL", 1),
    lowFail2: result("LOW_#_FAIL", 2),
    failSpeed: ["PARTIAL PANEL AIRSPEED", "enum"],
    failPitot: ["PARTIAL PANEL PITOT", "enum"],
    failAltitude: ["PARTIAL PANEL ALTIMETER", "enum"],
    failVertical: ["PARTIAL PANEL VERTICAL VELOCITY", "enum"],
    failAttitude: ["PARTIAL PANEL ATTITUDE", "enum"],
    failHeading: ["PARTIAL PANEL HEADING", "enum"],
    failNav: ["PARTIAL PANEL NAV", "enum"],
    failAdf: ["PARTIAL PANEL ADF", "enum"]
  };
  var GPS = {
    gps: ["GPS DRIVES NAV1", "bool"],
    wpId: ["GPS WP NEXT ID", "string"],
    wpDistance: ["GPS WP DISTANCE", "nautical miles"],
    wpBearing: ["GPS WP BEARING", "degrees"],
    wpTrack: ["GPS WP DESIRED TRACK", "degrees"],
    wpTime: ["GPS WP ETE", "seconds"],
    gpsCdi: ["GPS CDI NEEDLE", "number"],
    gpsGsi: ["GPS GSI NEEDLE", "number"],
    gpsApproach: ["GPS IS APPROACH ACTIVE", "bool"],
    adfTwo: ["ADF AVAILABLE:2", "bool"]
  };
  function sources3(side2) {
    const place2 = side2 === 2 ? "R" : "L";
    return __spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, FLIGHT2), GUIDANCE), OURS), PROFILE2), SPEEDS2), GPS), both4("altitude", "INDICATED ALTITUDE", "feet")), both4("baro", "KOHLSMAN SETTING MB", "millibars")), both4("has", "NAV HAS NAV", "bool")), both4("loc", "NAV HAS LOCALIZER", "bool")), both4("slope", "NAV HAS GLIDE SLOPE", "bool")), both4("flag", "NAV GS FLAG", "bool")), both4("cdi", "NAV CDI", "number")), both4("gsi", "NAV GSI", "number")), both4("obs", "NAV OBS", "degrees")), both4("radial", "NAV RADIAL", "degrees")), both4("to", "NAV TOFROM", "enum")), both4("hasDme", "NAV HAS DME", "bool")), both4("dme", "NAV DME", "nautical miles")), both4("ident", "NAV IDENT", "string")), both4("frequency", "NAV ACTIVE FREQUENCY", "MHz")), both4("adf", "ADF RADIAL MAG", "degrees")), both4("adfSignal", "ADF SIGNAL", "number")), told3(side2)), {
      lat: ["PLANE LATITUDE", "degrees"],
      lon: ["PLANE LONGITUDE", "degrees"],
      trueHeading: ["PLANE HEADING DEGREES TRUE", "degrees"],
      trueAltitude: ["PLANE ALTITUDE", "feet"]
    }), UNITS2), {
      // with the source knobs of the pedestal
      selHeading: guided(`HDG_BUG_${place2}`, "AUTOPILOT HEADING LOCK DIR", "degrees"),
      // the other pilot's, for when the own display controller has failed
      crossHeading: guided(`HDG_BUG_${side2 === 2 ? "L" : "R"}`, "AUTOPILOT HEADING LOCK DIR", "degrees"),
      // this pilot's half of the guidance panel, and the first officer's keys for both screens: see panel.ts
      minimumRing: [`L:DO328_DH_MDA_${place2}_OUTER`, "number"],
      minimumKnob: [`L:DO328_DH_MDA_${place2}`, "number"],
      minimumPush: [`L:DO328_DH_MDA_${place2}_PUSH`, "number"],
      baroRing: [`L:DO328_BARO_${place2}_OUTER`, "number"],
      format: [`L:DO328_FMT_${place2}`, "number"],
      bearing1: [`L:DO328_BRG_1_${place2}`, "number"],
      bearing2: [`L:DO328_BRG_2_${place2}`, "number"],
      test1: ["L:DO328_TEST_MFD1", "number"],
      test2: ["L:DO328_TEST_MFD2", "number"],
      // see self_test.ts
      vlKey: ["L:DO328_V_L_R", "number"],
      fmsKey: ["L:DO328_FMS_R", "number"],
      takeover: ["L:DO328_FGC_NAV_TAKEOVER", "number"],
      pushes: ["L:DO328_PUSHER", "number"],
      warningsApart: ["L:DO328_FWC_APART", "number"],
      // from the EICAS screen
      groundWarning: ["L:DO328_GPWS_WARNING", "number"],
      belowGlide: ["L:DO328_GPWS_BELOW_GLIDE", "number"],
      trafficState: ["L:DO328_TCAS_STATE", "number"],
      redLow: ["L:DO328_TCAS_RED_LOW", "number"],
      redHigh: ["L:DO328_TCAS_RED_HIGH", "number"],
      greenLow: ["L:DO328_TCAS_GREEN_LOW", "number"],
      greenHigh: ["L:DO328_TCAS_GREEN_HIGH", "number"]
    });
  }

  // src/pfd/speed.ts
  var VMO = 270;
  var MMO = 0.59;
  var VLG = 200;
  var LESS = { vmo: 225, mmo: 0.49, feeder: 170 };
  var HORNS = 10;
  var CLIMBED2 = 400;
  var LONG4 = 20;
  var TAKEOFF = ratingNumber("T/O");
  var CLIMB2 = ratingNumber("CLB");
  var LANDING = ratingNumber("LDG");
  var STAY2 = ["2", "FSC"];
  var LOWEST = 30;
  var MARGIN = 1.07;
  var BUGS = [
    ["1", "v1"],
    ["R", "vr"],
    ["2", "v2"],
    ["FSC", "vfsc"],
    ["SEC", "vsec"],
    ["CL", "vcl"],
    ["C", "vc"],
    ["LR", "vlr"],
    ["S", "ve"],
    ["FLO", "vflo"]
  ];
  function highest(ias, mach, gear, less = false) {
    const [vmo, mmo] = less ? [LESS.vmo, LESS.mmo] : [VMO, MMO], byMach = mach > 0.2 ? ias / mach * mmo : vmo;
    return Math.min(vmo, byMach, gear > 0.5 ? VLG : vmo);
  }
  var starved = (now) => now.lowFail1 > 0.5 && now.feeder1 < LESS.feeder || now.lowFail2 > 0.5 && now.feeder2 < LESS.feeder;
  function pulled(now) {
    if (now.failSpeed > 0.5 || now.failPitot > 0.5) return [];
    const most = Math.floor(highest(now.ias, now.mach, 0, starved(now)));
    if (now.selSpeed <= most) return [];
    return [[now.guided > 0.5 ? "L:DO328_IAS_SELECT" : "K:AP_SPD_VAR_SET", "number", most]];
  }
  function shaker(ias, alpha, stall, flaps3) {
    const none = -2.7 - 0.3 * clamp(flaps3, 0, 40);
    return stall > none ? clamp(MARGIN * ias * Math.sqrt(clamp((alpha - none) / (stall - none), 0, 1.5)), 0, 300) : 0;
  }
  var Speed = class {
    constructor() {
      this.rate = 0;
      // knots a second
      this.low = 0;
      this.machShown = false;
      this.air = 0;
      // of a take-off that has not reached 400 ft
      this.setting = new Setting();
    }
    update(now, seconds, declutter, limiting = false, heard = true) {
      const ground5 = now.ground > 0.5, ias = clamp(now.ias, LOWEST, 500);
      const fail = now.failSpeed > 0.5 || now.failPitot > 0.5;
      if (seconds > 0 && this.last !== void 0) {
        this.rate = follow(this.rate, (ias - this.last) / seconds, seconds, 1.5);
      }
      this.last = ias;
      const lost = !ground5 && Number.isNaN(now.mach);
      this.machShown = now.mach > 0.35 || this.machShown && now.mach >= 0.3;
      const sooner = now.hornLeft > 0.5 || now.hornRight > 0.5 ? HORNS : 0;
      const guess = ground5 || ias < 50 ? 0 : shaker(ias, now.alpha, now.stall, now.flaps) + sooner;
      this.low = this.low && guess ? follow(this.low, guess, seconds, 1) : guess;
      const limit2 = highest(ias, now.mach, now.gear, starved(now)), low = this.low;
      const trend = Math.abs(this.rate) > 0.1 ? this.rate * 10 : 0;
      const colour2 = ias >= limit2 || ias <= low ? "red" : ias + trend > limit2 + 1 || ias + trend < low - 1 ? "amber" : "white";
      const up = (speed) => (speed - ias) * SPEED.knot, seen2 = TAPE.half / SPEED.knot;
      const chosen2 = this.setting.read(now.selSpeed, ground5, heard), rating2 = Math.round(now.rating);
      this.air = ground5 ? 0 : this.air + seconds;
      if (!ground5 && rating2 === TAKEOFF) this.kept = { v2: now.v2, vfsc: now.vfsc };
      else if (ground5 || now.radio >= CLIMBED2 || rating2 !== CLIMB2) this.kept = void 0;
      const wrong2 = Math.abs(now.flaps - now.flapsWanted) > 0.5;
      const early = ground5 || this.air < LONG4 && now.radio < CLIMBED2;
      const speeds = rating2 === TAKEOFF && early && wrong2 ? "amber" : "green";
      return {
        fail,
        colour: colour2,
        wheels: wheels(ias, 10, 9, 2),
        last: ias % 10,
        marks: marks(Math.max(0, ias - seen2), ias + seen2, 10).map((speed) => ({
          up: up(speed),
          label: speed >= LOWEST && (speed <= 200 || speed % 20 === 0) ? String(speed) : ""
        })),
        trend: clamp(trend * SPEED.knot, -TAPE.half, TAPE.half),
        over: limit2 < ias + seen2 ? Math.max(-TAPE.half, up(limit2)) : void 0,
        under: low > Math.max(0, ias - seen2) ? Math.min(TAPE.half, up(low)) : void 0,
        chosen: declutter ? void 0 : {
          text: fail || chosen2 === void 0 ? "---" : String(Math.round(chosen2)),
          colour: fail || chosen2 === void 0 || limiting ? "amber" : "cyan",
          up: fail || chosen2 === void 0 ? void 0 : clamp(up(chosen2), -TAPE.half, TAPE.half)
        },
        bugs: declutter || fail ? [] : bugs2(this.kept ? __spreadValues(__spreadProps(__spreadValues({}, now), { vcl: 0 }), this.kept) : now, ias, up).filter((one) => !this.kept || STAY2.includes(one.label)),
        bugColour: speeds,
        reference: !declutter && !fail && now.vref > 0 && Math.abs(up(now.vref)) < TAPE.half ? up(now.vref) : void 0,
        referenceColour: rating2 === LANDING && wrong2 ? "amber" : "green",
        foot: foot(now, ias + seen2, ground5, this.machShown, fail || lost, colour2, speeds)
      };
    }
  };
  function bugs2(now, ias, up) {
    const found2 = BUGS.map(([label2, key]) => ({ label: label2, speed: now[key], up: up(now[key]), aside: 0 })).filter((one) => one.speed > 0 && Math.abs(one.up) < TAPE.half && !((one.label === "1" || one.label === "R") && ias > one.speed + 2)).sort((a, b) => a.up - b.up);
    for (let i = 1; i < found2.length; i++) {
      if (found2[i].up - found2[i - 1].up < 17) found2[i].aside = (found2[i - 1].aside + 1) % 3;
    }
    return found2;
  }
  function foot(now, top4, ground5, mach, fail, colour2, speeds) {
    if (fail) return { text: "-.--", colour: "amber" };
    if (mach) return { text: now.mach.toFixed(2), colour: colour2 };
    if (!ground5) return { text: "", colour: colour2 };
    if (!(now.v1 > 0 && now.vr > 0 && now.v2 > 0)) return { text: "VSPD", colour: "amber" };
    return { text: now.v1 > top4 ? `V1=${Math.round(now.v1)}` : "", colour: speeds };
  }

  // src/pfd/vnav.ts
  var FLOWN2 = ["VFLCH", "VASEL", "VALT", "VPTH"];
  var FULL3 = 500;
  var COMING = 1e3;
  var ON = 100;
  var ALERT2 = 60;
  var Vnav = class {
    constructor() {
      this.clock = 0;
    }
    // seconds of VTA, which flashes: PDF page 927
    /** `unit` is the air data computer in use, `source` whether the FMS is this screen's source of navigation. */
    update(now, seconds, unit2, source, declutter) {
      const mode3 = now.guided > 0.5 ? word(VERTICAL2, now.flownVertical) : "", flies = FLOWN2.includes(mode3);
      const profile2 = now.vnavOn > 0.5, measured3 = profile2 && !(now.failAltitude > 0.5);
      const altitude = now[`altitude${unit2}`], under2 = now.vnavPath - altitude;
      const closes = now.vnavSink + (now.failVertical > 0.5 ? 0 : now.vertical);
      const alert = measured3 && flies && mode3 !== "VPTH" && now.vnavFall < altitude - ON && under2 > 0 && under2 <= closes / 60 * ALERT2;
      this.clock = alert ? this.clock + seconds : 0;
      const shows = measured3 && (source || flies) && (mode3 === "VPTH" || alert || under2 < COMING);
      const marked = flies && profile2 && !declutter;
      return {
        path: shows ? dots(altitude - now.vnavPath, FULL3, 2) : void 0,
        vta: alert && blink(this.clock),
        altitude: marked && measured3 ? makesFor(now, mode3, altitude) : void 0,
        speed: marked && now.vnavSpeed > 0 && !(now.failSpeed > 0.5 || now.failPitot > 0.5) ? clamp((now.vnavSpeed - clamp(now.ias, 30, 500)) * SPEED.knot, -TAPE.half, TAPE.half) : void 0
      };
    }
  };
  function makesFor(now, mode3, altitude) {
    const { vnavClimb: climb2, vnavFall: fall, selAltitude: selected } = now;
    const down3 = mode3 === "VPTH" || selected < altitude - ON || !(selected > altitude + ON) && Math.abs(altitude - fall) < Math.abs(altitude - climb2);
    const feet = down3 ? fall : climb2, away2 = Math.abs(feet - altitude);
    return {
      text: String(Math.round(feet)),
      up: clamp((feet - altitude) * ALTITUDE.foot, -TAPE.half, TAPE.half),
      boxed: away2 <= NEAR3 && away2 > HELD
    };
  }

  // src/pfd/pfd.ts
  var named2 = (name, knob) => knob === 1 ? "" : name + (knob || 1);
  function pfd(side2) {
    return display({
      width: 730,
      height: 895,
      rate: 20,
      sources: sources3(side2),
      samples: SAMPLES3,
      power: [side2 === 2 ? "BUS_2:A27 DISPLAY:A27" : "ESS:A11 DISPLAY:A11", "supply"],
      dimmer: side2 === 2 ? "L:DO328_DIM_EFIS2_INNER" : "L:DO328_DIM_EFIS1_INNER",
      start: () => ({
        panel: new Panel(side2),
        guidance: new Guidance(),
        attitude: new Attitude(),
        speed: new Speed(),
        altitude: new Altitude(),
        compass: new Compass(),
        radar: new Weather(),
        test: new SelfTest(),
        comparison: new Comparison(),
        vnav: new Vnav()
      }),
      step(read4, memory, seconds) {
        var _a;
        const { panel } = memory, units3 = sensed2(read4, side2), other = sensed2(read4, 3 - side2);
        const test2 = memory.test.update(units3.now, seconds, side2), { now } = test2;
        const [air2, attitude2, screens] = ["sourceAdc", "sourceAtt", "sourceSg"].map((knob) => turned(read4, knob));
        panel.update(now, seconds);
        const mode3 = memory.guidance.update(now, seconds), primary = guide(now, panel.nav);
        const preview = panel.preview ? radio(now, side2 === 2 ? 2 : 1) : void 0;
        const declutter = steep(-now.pitch, now.bank);
        const altitude = memory.altitude.update(
          now,
          seconds,
          panel,
          units3.air,
          units3.fed,
          mode3.slope,
          declutter
        );
        const rose2 = memory.compass.update(
          now,
          seconds,
          panel,
          side2,
          { heading: test2.screens ? "TEST" : named2("HDG", attitude2), screens: named2("SG", screens) }
        );
        const radar2 = memory.radar.update(now, seconds, panel.arc);
        const speed = memory.speed.update(now, seconds, declutter, mode3.limiting, panel.heard);
        const vnav = memory.vnav.update(now, seconds, units3.air, primary.fms, declutter);
        const ball2 = memory.attitude.update(now, seconds, panel, mode3, altitude.below, units3.fed);
        const apart3 = memory.comparison.update(
          read4,
          shown2(__spreadProps(__spreadValues({}, units3), { now }), primary),
          shown2(other, guide(other.now, panel.cross)),
          declutter,
          seconds
        );
        return {
          drawn: units3.drawn,
          apart: apart3,
          mode: mode3,
          altitude,
          rose: rose2,
          test: test2,
          speed: __spreadProps(__spreadValues({}, speed), { trend: (_a = test2.trend) != null ? _a : speed.trend }),
          send: [...panel.orders(), ...pulled(units3.now)],
          radar: radar2,
          under: units3.drawn ? radar2.under : void 0,
          ball: ball2,
          vnav,
          vertical: vertical(now, mode3.vs && !declutter, mode3.limiting),
          deviations: declutter ? void 0 : deviations(primary, preview, rose2.nose, rose2.name.colour, vnav),
          sources: { attitude: named2("ATT", attitude2), air: named2("ADC", air2) }
        };
      },
      draw(pen, shown4) {
        if (!shown4.drawn) {
          crossed(pen, 0, 0, 730, 895);
          return;
        }
        drawBall(pen, shown4.ball, shown4.mode.lowBank);
        if (!shown4.ball.declutter) drawModes(pen, shown4.mode, shown4.ball.fail);
        drawAround(pen, shown4.ball, shown4.mode, shown4.sources, shown4.test.units);
        if (shown4.deviations) drawDeviations(pen, shown4.deviations);
        drawSpeed(pen, shown4.speed, shown4.vnav.speed);
        drawAltitude(pen, shown4.altitude, shown4.vnav.altitude);
        drawVertical(pen, shown4.vertical);
        drawCompass(pen, shown4.rose, shown4.test.units, shown4.radar);
        drawApart(pen, shown4.test.radio ? [...shown4.apart, "RA"] : shown4.apart);
      }
    });
  }

  // src/small/altimeter_draw.ts
  var X7 = 240;
  var Y6 = 160;
  var OUTER = 131;
  var TENS = [143, 107, 40, 40];
  var THOUSANDS = [185, 95, 30, 64];
  var HUNDREDS = [217, 107, 70, 40];
  var STEP5 = 34;
  var KNOT = 4.35;
  function drawAltimeter(pen, face2) {
    scale4(pen);
    counter2(pen, face2);
    pressure(pen, face2);
    pen.line([[40, 303], [440, 303]], { width: 4 });
    tape(pen, face2.speed);
    pen.at(X7, Y6, face2.pointer, () => {
      pen.shape(
        [[-3.5, 34], [-3.5, -88], [-9, -88], [0, -126], [9, -88], [3.5, -88], [3.5, 34]],
        { fill: "white", colour: "black", width: 1.5 }
      );
      pen.arc(0, 0, 9, 0, 360, { fill: "dark", bare: true });
    });
  }
  function scale4(pen) {
    for (const mark2 of marks(0, 49, 1)) {
      const whole = mark2 % 5 === 0, long2 = whole ? 24 : 16, angle2 = mark2 * 7.2;
      pen.line([polar(X7, Y6, angle2, OUTER - long2), polar(X7, Y6, angle2, OUTER)], { width: whole ? 4 : 2.5 });
      if (whole) pen.text(mark2 / 5, ...polar(X7, Y6, angle2, OUTER - 40), { size: 19, width: 3 });
    }
    pen.text("ALT", X7, Y6 + 52, { size: 15 });
  }
  function figures2(pen, { digit, roll }, x, size) {
    for (const next of [-1, 0, 1, 2]) {
      pen.text((digit + next + 10) % 10, x, 127 + (roll - next) * STEP5, { size, width: 3.5 });
    }
  }
  function counter2(pen, { drums, low, below }) {
    const [tens, thousands, hundreds] = drums;
    pen.window(...TENS, () => {
      pen.box(TENS[0], TENS[1], TENS[2], TENS[3], { fill: "black", bare: true });
      if (below) pen.text("NEG", TENS[0] + 20, 127, { size: 12, colour: "red", width: 2.5 });
      else if (!low) figures2(pen, tens, TENS[0] + 20, 24);
      else {
        for (const at of marks(0, 72, 8)) pen.line([[TENS[0] + at - 40, 147], [TENS[0] + at, 107]], { width: 2.5 });
      }
    });
    for (const [place2, shown4, x] of [[THOUSANDS, thousands, 200], [HUNDREDS, hundreds, 231]]) {
      pen.window(...place2, () => {
        pen.box(...place2, { fill: "black", bare: true });
        figures2(pen, shown4, x, 24);
        if (place2 === HUNDREDS) pen.text("00", 264, 127, { size: 24, width: 3.5 });
      });
    }
    for (const place2 of [TENS, THOUSANDS, HUNDREDS]) pen.box(...place2, { width: 2.5 });
  }
  function pressure(pen, { millibars, inches }) {
    for (const [name, figure3, x] of [["MB", millibars, 78], ["IN HG", inches, 402]]) {
      pen.text(name, x, 226, { size: 15 });
      pen.text(figure3, x, 256, { size: 20, width: 3.5 });
    }
  }
  function tape(pen, speed) {
    pen.window(118, 340, 244, 72, () => {
      for (const knots of marks(TAPE2[0], TAPE2[1], 2)) {
        const x = 240 + (knots - speed) * KNOT, tall = knots % 20 ? knots % 10 ? 8 : 13 : 26;
        if (Math.abs(x - 240) > 160) continue;
        pen.line([[x, 406 - tall], [x, 406]], { width: knots % 20 ? 2.5 : 4 });
        if (knots % 20 === 0) pen.text(knots, x, 359, { size: 20, width: 3.5 });
      }
    });
    pen.shape([[240, 412], [231, 446], [249, 446]], { fill: "white", bare: true });
    pen.text("IAS", 186, 430, { size: 15 });
    pen.text("KNOTS", 304, 430, { size: 15 });
  }

  // src/small/altimeter.ts
  var sources4 = __spreadValues({
    altitude: ["INDICATED ALTITUDE:3", "feet"],
    baro: ["KOHLSMAN SETTING MB:3", "millibars"],
    speed: ["AIRSPEED INDICATED", "knots"]
  }, PROBES);
  var ground3 = __spreadValues({ altitude: 240, baro: 1013.25, speed: 0 }, OPEN);
  var INCHES = 0.02953;
  var TAPE2 = [40, 300];
  function drum(feet, worth, always = false) {
    const at = feet / worth, whole = Math.floor(at), rest = at - whole;
    return { digit: (whole % 10 + 10) % 10, roll: always ? rest : clamp(rest * 10 - 9, 0, 1) };
  }
  function altimeter(_side) {
    return display({
      width: 480,
      height: 480,
      rate: 20,
      sources: sources4,
      dimmer: "L:DO328_DIM_STBY",
      samples: {
        ground: ground3,
        cruise: __spreadProps(__spreadValues({}, ground3), { altitude: 17520, speed: 214 }),
        climb: __spreadProps(__spreadValues({}, ground3), { altitude: 9965, baro: 998, speed: 163 }),
        below: __spreadProps(__spreadValues({}, ground3), { altitude: -120, baro: 1030, speed: 95 })
      },
      start: () => ({}),
      step: (now) => {
        var _a, _b;
        const probe = probed(now, 3), altitude = now.altitude + ((_a = probe == null ? void 0 : probe.off) != null ? _a : 0);
        return {
          // 0 at the top and one turn for 1,000 ft
          pointer: (altitude % 1e3 + 1e3) % 1e3 * 0.36,
          drums: [drum(altitude, 1e4), drum(altitude, 1e3), drum(altitude, 100, true)],
          below: altitude < 0,
          low: altitude < 9900,
          millibars: String(Math.round(now.baro)).padStart(4, "0"),
          inches: (now.baro * INCHES).toFixed(2),
          speed: clamp((_b = probe == null ? void 0 : probe.ias) != null ? _b : now.speed, ...TAPE2)
        };
      },
      draw: drawAltimeter
    });
  }

  // src/small/clearance_digits.ts
  var LIT2 = {
    0: "abcdef",
    1: "bc",
    2: "abged",
    3: "abgcd",
    4: "fgbc",
    5: "afgcd",
    6: "afgedc",
    7: "abc",
    8: "abcdefg",
    9: "abfgcd",
    "-": "g",
    E: "afged",
    r: "eg"
  };
  var BARS = {
    a: [0, 0, 1, 0],
    b: [1, 0, 1, 1],
    c: [1, 1, 1, 2],
    d: [0, 2, 1, 2],
    e: [0, 1, 0, 2],
    f: [0, 0, 0, 1],
    g: [0, 1, 1, 1]
  };
  function figures3(pen, row2, x, y, how) {
    var _a;
    const { wide, high: high2, pitch, thick: thick2, colour: colour2 = "white", lean = 0 } = how, half2 = thick2 / 2;
    let middle = x;
    const place2 = (u, v) => [middle + u - lean * v / high2, y + v];
    for (const letter2 of row2) {
      if (letter2 === ".") {
        const u = wide / 2 - pitch + (pitch - wide) / 2, v = high2 / 2;
        const dot = [[-half2, -thick2], [half2, -thick2], [half2, 0], [-half2, 0]];
        pen.shape(dot.map(([a, b]) => place2(u + a, v + b + half2)), { fill: colour2, bare: true });
        continue;
      }
      for (const bar of (_a = LIT2[letter2]) != null ? _a : "") {
        const [u0, v0, u1, v1] = BARS[bar], flat2 = v0 === v1, gap = thick2 * 0.12;
        const [a, b] = [(u0 - 0.5) * wide, (v0 - 1) * high2 / 2], [c, d] = [(u1 - 0.5) * wide, (v1 - 1) * high2 / 2];
        const [left5, right3, top4, foot2] = [a - half2, a + half2, b - half2, b + half2];
        const outline2 = flat2 ? [[a + gap, b], [right3, top4], [c - half2, top4], [c - gap, b], [c - half2, foot2], [right3, foot2]] : [[a, b + gap], [right3, foot2], [right3, d - half2], [a, d - gap], [left5, d - half2], [left5, foot2]];
        pen.shape(outline2.map(([u, v]) => place2(u, v)), { fill: colour2, bare: true });
      }
      middle += pitch;
    }
  }

  // src/small/rmu_tuning.ts
  var every = (step) => Array.from({ length: 1e3 / step }, (_, i) => i * step);
  var COM = { low: 118, high: 136, parts: every(25) };
  var COM_NARROW = { low: 118, high: 136, parts: every(5).filter((part) => part % 25 !== 20) };
  var NAV = { low: 108, high: 117, parts: every(50) };
  var ADF = { low: 100, high: 1749.5, outer: 10, inner: 0.5 };
  var round = (place2, count2) => (place2 % count2 + count2) % count2;
  function tuned(band3, mhz, outer, inner) {
    const khz = Math.round(mhz * 1e3), whole = Math.floor(khz / 1e3), rest = khz - whole * 1e3;
    let place2 = 0;
    band3.parts.forEach((part, i) => {
      if (Math.abs(part - rest) < Math.abs(band3.parts[place2] - rest)) place2 = i;
    });
    const count2 = band3.high - band3.low + 1;
    const start = Math.min(band3.high, Math.max(band3.low, whole));
    return band3.low + round(start - band3.low + outer, count2) + band3.parts[round(place2 + inner, band3.parts.length)] / 1e3;
  }
  function tunedAdf(khz, outer, inner) {
    const count2 = (ADF.high - ADF.low) / ADF.inner + 1, start = Math.min(ADF.high, Math.max(ADF.low, khz));
    const place2 = Math.round((start - ADF.low + outer * ADF.outer) / ADF.inner) + inner;
    return ADF.low + round(place2, count2) * ADF.inner;
  }
  function codeAfter(code3, outer, inner) {
    const pair3 = (value3, clicks) => {
      const n = round(Math.floor(value3 / 10) % 8 * 8 + value3 % 10 % 8 + clicks, 64);
      return Math.floor(n / 8) * 10 + n % 8;
    };
    const now = Math.min(7777, Math.max(0, Math.round(code3)));
    return pair3(Math.floor(now / 100), outer) * 100 + pair3(now % 100, inner);
  }
  var packed2 = (value3) => parseInt(String(Math.max(0, Math.round(value3))), 16);

  // src/small/clearance.ts
  var sources5 = __spreadValues({
    com: ["COM ACTIVE FREQUENCY:1", "MHz"],
    nav: ["NAV ACTIVE FREQUENCY:1", "MHz"],
    audio: ["L:DO328_CLEARANCE_NAV_AUDIO", "number"],
    squelch: ["L:DO328_COM1_SQUELCH", "number"],
    emergency: ["L:DO328_CLEARANCE_EMRG", "number"],
    swap: ["L:DO328_CLEARANCE_SWAP", "number"],
    sq: ["L:DO328_CLEARANCE_SQ", "number"],
    navKey: ["L:DO328_CLEARANCE_NAV", "number"],
    modes: ["L:DO328_CLEARANCE_MODE", "number"],
    outer: ["L:DO328_CLEARANCE_TUNE_OUTER", "number"],
    inner: ["L:DO328_CLEARANCE_TUNE", "number"]
  }, units("com", "nav"));
  var sample = __spreadValues({
    com: 121.7,
    nav: 113.5,
    audio: 0,
    squelch: 0,
    emergency: 0,
    swap: 0,
    sq: 0,
    navKey: 0,
    modes: 0,
    outer: 0,
    inner: 0
  }, working("com", "nav"));
  var written = (mhz) => mhz >= 100 && mhz < 1e3 ? (Math.floor(mhz * 100 + 1e-3) / 100).toFixed(2) : "---.--";
  function clearance(_side) {
    return display({
      width: 500,
      height: 240,
      rate: 10,
      sources: sources5,
      power: ["ESS:B19 COM1_HOT", "supply"],
      samples: { day: sample, audio: __spreadProps(__spreadValues({}, sample), { audio: 1, squelch: 1, com: 127.25, emergency: 1 }) },
      start: () => ({
        nav: false,
        swap: new Press(),
        sq: new Press(),
        navKey: new Press(),
        modes: new Turn(1),
        outer: new Turn(1),
        inner: new Turn(1)
      }),
      step(now, memory) {
        const send = [];
        if (memory.swap.pressed(now.swap)) memory.nav = !memory.nav;
        if (memory.sq.pressed(now.sq)) send.push(["L:DO328_COM1_SQUELCH", "number", now.squelch > 0.5 ? 0 : 1]);
        if (memory.navKey.pressed(now.navKey)) send.push(["L:DO328_CLEARANCE_NAV_AUDIO", "number", now.audio > 0.5 ? 0 : 1]);
        if (memory.modes.clicks(now.modes) % 2) {
          send.push(["L:DO328_CLEARANCE_EMRG", "number", now.emergency > 0.5 ? 0 : 1]);
        }
        const com = works(now, "com", 1), nav = works(now, "nav", 1);
        const outer = memory.outer.clicks(now.outer), inner = memory.inner.clicks(now.inner);
        if ((outer || inner) && (memory.nav ? nav : com)) {
          const mhz = memory.nav ? tuned(NAV, now.nav, outer, inner) : tuned(COM, now.com, outer, inner);
          send.push([memory.nav ? "K:NAV1_RADIO_SET_HZ" : "K:COM_RADIO_SET_HZ", "Hz", Math.round(mhz * 1e6)]);
        }
        return {
          com: written(com ? now.com : 0),
          nav: written(nav ? now.nav : 0),
          cursor: memory.nav ? 1 : 0,
          emergency: now.emergency > 0.5,
          audio: now.audio > 0.5,
          squelch: now.squelch > 0.5,
          send
        };
      },
      draw: drawClearance
    });
  }
  function drawClearance(pen, picture2) {
    const small = { size: 20, align: "left", width: 3, narrow: 0.95 };
    const figure3 = { wide: 33, high: 58, pitch: 68, thick: 7, lean: 6 };
    pen.text("1", 16, 24, small);
    pen.text("COM", 16, 72, small);
    pen.text("NAV", 16, 186, small);
    const y = picture2.cursor ? 186 : 72;
    pen.shape([[92, y - 15], [92, y + 15], [120, y]], { fill: "white", bare: true });
    figures3(pen, picture2.com, 143, 72, figure3);
    figures3(pen, picture2.nav, 143, 186, figure3);
    if (picture2.audio) pen.text("NAV AUDIO", 16, 130, __spreadProps(__spreadValues({}, small), { size: 17 }));
    if (picture2.squelch) pen.text("SQ", 392, 130, __spreadProps(__spreadValues({}, small), { size: 17 }));
    if (picture2.emergency) pen.text("E\nM\nR\nG", 466, 66, { size: 23, width: 3 });
  }

  // src/small/clock.ts
  var MODES2 = ["LT", "UTC", "FLIGHT", "SW", "DC", "DATE"];
  var LT = 0;
  var UTC = 1;
  var FLIGHT3 = 2;
  var SW = 3;
  var DC2 = 4;
  var DATE = 5;
  var HOUR = 3600;
  var DAY = 24 * HOUR;
  var MOST5 = 100 * HOUR;
  var HOLD3 = 1.5;
  var ALARM = 60;
  var PARTS = [HOUR, 60, 1];
  var ROUND = [100, 60, 60];
  function begin() {
    return {
      mode: UTC,
      ahead: void 0,
      hours: false,
      flight: 0,
      watch: 0,
      watching: false,
      // the down counter: seconds left, whether it runs, up after zero, the part being set, the alarm's seconds
      left: 0,
      counting: false,
      up: false,
      part: -1,
      alarm: 0,
      held: 0,
      taken: false,
      told: void 0,
      keys: [new Press(), new Press(), new Press()]
    };
  }
  function clock(side2) {
    const place2 = side2 === 2 ? "R" : "L";
    const sources9 = {
      time: ["E:ZULU TIME", "seconds"],
      local: ["E:LOCAL TIME", "seconds"],
      month: ["E:ZULU MONTH OF YEAR", "number"],
      day: ["E:ZULU DAY OF MONTH", "number"],
      year: ["E:ZULU YEAR", "number"],
      ground: ["SIM ON GROUND", "bool"],
      mode: [`L:DO328_CLOCK_MODE_${place2}`, "number"],
      start: [`L:DO328_CLOCK_START_${place2}`, "number"],
      reset: [`L:DO328_CLOCK_RESET_${place2}`, "number"]
    };
    const day = {
      time: 51753,
      local: 58953,
      month: 6,
      day: 14,
      year: 2026,
      ground: 1,
      mode: 0,
      start: 0,
      reset: 0
    };
    return display({
      width: 440,
      height: 220,
      rate: 10,
      sources: sources9,
      power: [side2 === 2 ? "NON_ESS_2:WALL_R_N1" : "EMERG:A04", "supply"],
      samples: { day },
      start: begin,
      step(now, memory, seconds) {
        var _a;
        const [mode3, start, reset] = memory.keys.map((key, i) => key.pressed([now.mode, now.start, now.reset][i]));
        (_a = memory.ahead) != null ? _a : memory.ahead = Math.round((now.local - now.time) / HOUR);
        if (now.ground < 0.5) memory.flight += seconds;
        if (memory.watching) memory.watch = (memory.watch + seconds) % MOST5;
        count(memory, seconds);
        if (mode3 && !memory.hours && memory.part < 0) memory.mode = (memory.mode + 1) % MODES2.length;
        const go = start && memory.alarm <= 0;
        if (start) memory.alarm = 0;
        if (memory.mode === LT) {
          if (reset) memory.hours = !memory.hours;
          else if (go && memory.hours) memory.ahead += 1;
        } else if (memory.mode === FLIGHT3) {
          if (reset && now.ground > 0.5) memory.flight = 0;
        } else if (memory.mode === SW) {
          if (go) memory.watching = !memory.watching;
          if (reset) memory.watch = 0;
        }
        if (memory.mode === DC2) setDown(memory, go, reset, now, seconds);
        const rings = memory.alarm > 0, send = [];
        if (rings !== memory.told) send.push([`L:DO328_CLOCK_ALARM_${place2}`, "number", rings ? 1 : 0]);
        memory.told = rings;
        return __spreadProps(__spreadValues({ mode: memory.mode }, face(memory, now)), { send });
      },
      draw(pen, { mode: mode3, parts, dots: dots3 }) {
        parts.forEach((part, i) => pen.text(
          part,
          [84, 232, 370][i],
          92,
          { size: i < 2 ? 82 : 56, width: i < 2 ? 9 : 7, narrow: 0.8 }
        ));
        for (const y of dots3 ? [72, 112] : []) pen.arc(158, y, 5, 0, 360, { fill: "white", bare: true });
        pen.text(MODES2[mode3], 38 + mode3 * 73, 190, { size: 20, width: 3.5 });
      }
    });
  }
  function count(memory, seconds) {
    memory.alarm = Math.max(0, memory.alarm - seconds);
    if (!memory.counting) return;
    memory.left += memory.up ? seconds : -seconds;
    if (memory.left > 0) return;
    [memory.left, memory.up, memory.alarm] = [-memory.left, true, ALARM];
  }
  function setDown(memory, go, reset, now, seconds) {
    if (memory.part >= 0) {
      const part = PARTS[memory.part], round2 = ROUND[memory.part] * part;
      if (go) memory.left += memory.left % round2 + part >= round2 ? part - round2 : part;
      if (reset) memory.part = memory.part < 2 ? memory.part + 1 : -1;
      memory.held = 0;
      memory.taken = true;
      return;
    }
    const down3 = now.reset > 0.5;
    memory.held = down3 ? memory.held + seconds : 0;
    if (!down3) memory.taken = false;
    if (down3 && !memory.taken && (memory.held > HOLD3 || now.start > 0.5)) {
      Object.assign(memory, { part: 0, left: 0, counting: false, up: false });
    } else if (reset) {
      Object.assign(memory, { left: 0, counting: false, up: false });
    } else if (go) {
      memory.counting = !memory.counting;
      memory.up || (memory.up = memory.left <= 0);
    }
  }
  function face(memory, now) {
    var _a;
    if (memory.mode === DATE) {
      return { parts: [now.month, now.day, now.year % 100].map((one) => digits(one, 2)), dots: false };
    }
    const shown4 = [now.time + ((_a = memory.ahead) != null ? _a : 0) * HOUR + DAY * 2, now.time, memory.flight, memory.watch, memory.left][memory.mode];
    const time = memory.mode <= UTC ? shown4 % DAY : shown4;
    const only2 = memory.mode === LT && memory.hours ? 0 : memory.mode === DC2 ? memory.part : -1;
    const dark2 = memory.mode === DC2 && memory.alarm > 0 && memory.alarm * 4 % 2 >= 1;
    const parts = [time / HOUR, time / 60 % 60, time % 60].map((one, i) => dark2 || only2 >= 0 && only2 !== i ? "" : digits(Math.floor(one), 2));
    return { parts, dots: !dark2 && only2 < 0 };
  }

  // src/kit/facilities.ts
  var PROCEDURES = 7;
  var START3 = 2;
  var COME = 6;
  var keyOf = (icao2) => [icao2 == null ? void 0 : icao2.type, (icao2 == null ? void 0 : icao2.type) === "A" ? "" : icao2 == null ? void 0 : icao2.region, icao2 == null ? void 0 : icao2.airport, icao2 == null ? void 0 : icao2.ident].map((one) => String(one != null ? one : "").trim()).join("|");
  var Facilities = class {
    constructor(made2, unit2 = 1e3) {
      // milliseconds in a second; less in tests
      this.kept = /* @__PURE__ */ new Map();
      this.awaited = /* @__PURE__ */ new Map();
      this.made = made2;
      this.unit = unit2;
    }
    /** The place, or undefined. A place that did not come is asked for again the next time. */
    load(icao2) {
      const key = keyOf(icao2);
      if (!(icao2 == null ? void 0 : icao2.ident)) return Promise.resolve(void 0);
      let asked = this.kept.get(key);
      if (!asked) {
        asked = this.ask(icao2, key).then((place2) => place2, () => void 0).then((place2) => {
          this.awaited.delete(key);
          if (!place2) this.kept.delete(key);
          return place2;
        });
        this.kept.set(key, asked);
      }
      return asked;
    }
    async ask(icao2, key) {
      var _a;
      const listener2 = await ((_a = this.ready) != null ? _a : this.ready = this.start());
      return new Promise((done, failed3) => {
        this.awaited.set(key, done);
        setTimeout(() => done(void 0), COME * this.unit);
        (icao2.type === "A" ? listener2.call("LOAD_AIRPORT_FROM_STRUCT", icao2, PROCEDURES) : listener2.call("LOAD_INTERSECTION_FROM_STRUCT", icao2)).then((there2) => {
          if (!there2) done(void 0);
        }, failed3);
      });
    }
    async start() {
      try {
        const listener2 = await this.made(), heard = (place2) => {
          var _a;
          return (_a = this.awaited.get(keyOf(place2 == null ? void 0 : place2.icaoStruct))) == null ? void 0 : _a(place2);
        };
        listener2.on("SendAirport", heard);
        listener2.on("SendIntersection", heard);
        await new Promise((done) => setTimeout(done, START3 * this.unit));
        return listener2;
      } catch (wrong2) {
        this.ready = void 0;
        throw wrong2;
      }
    }
  };

  // src/small/fms_page.ts
  var COLUMNS2 = 24;

  // src/small/fms_plan.ts
  var TURN3 = Math.PI / 180;

  // src/small/fms_perf.ts
  var LEVELS = [
    { feet: 17e3, minutes: [103, 283], light: [2380, 6250], heavy: [2430, 6370] },
    { feet: 25e3, minutes: [105, 285], light: [2040, 5120], heavy: [2140, 5340] },
    { feet: 31e3, minutes: [107, 287], light: [1900, 4590], heavy: [2040, 4910] }
  ];
  var SHORT = 500;
  var LONG5 = 1400;
  var CRUISE2 = (LONG5 - SHORT) / (LEVELS[0].minutes[1] - LEVELS[0].minutes[0]) * 60;

  // src/kit/planned.ts
  var AIRWAY = 120;
  var FEET2 = 3.28084;
  var KINDS = ["", "GPS", "VOR", "NDB", "ILS", "LOC", "SDF", "LDA", "VORDME", "NDBDME", "RNAV", "BLOC"];
  var list = (value3) => Array.isArray(value3) ? value3 : [];
  var text = (value3) => String(value3 != null ? value3 : "").trim();
  var named3 = (all2, name) => text(name) ? list(all2).find((one) => text(one == null ? void 0 : one.name) === text(name)) : void 0;
  var placed = (one) => Number.isFinite(one == null ? void 0 : one.lat) && Number.isFinite(one == null ? void 0 : one.lon) && Math.abs(one.lat) <= 90 && Math.abs(one.lon) <= 180 && (one.lat !== 0 || one.lon !== 0);
  var LETTERS3 = ["", "L", "R", "C", "W", "A", "B"];
  var letter = (value3) => {
    var _a;
    return (_a = LETTERS3[Number(text(value3) || 0)]) != null ? _a : text(value3).toUpperCase().replace("NONE", "").charAt(0);
  };
  function runs(one, runway) {
    var _a;
    return Number(one == null ? void 0 : one.runwayNumber) === Number(runway == null ? void 0 : runway.number) && letter((_a = one == null ? void 0 : one.runwayDesignation) != null ? _a : one == null ? void 0 : one.runwayDesignator) === letter(runway == null ? void 0 : runway.designator);
  }
  var LIMITS4 = { 1: "at", 2: "above", 3: "below", 4: "above" };
  var Found = class {
    constructor(from) {
      this.fixes = [];
      this.whole = true;
      this.from = from;
    }
    add(place2, ident, icao2, more = {}) {
      this.last = icao2;
      if (!placed(place2)) return;
      const before = this.fixes[this.fixes.length - 1], { lat, lon } = place2;
      if (before && before.ident === ident && course(before, { lat, lon }).distance < 0.5) {
        this.fixes[this.fixes.length - 1] = __spreadValues(__spreadValues({}, before), more);
      } else this.fixes.push(__spreadValues({ ident, lat, lon }, more));
    }
    async look(icao2, more) {
      const place2 = await this.from.load(icao2);
      this.last = icao2;
      if (!placed(place2)) this.whole = false;
      else this.add(place2, text(icao2 == null ? void 0 : icao2.ident), icao2, more);
      return place2;
    }
    /** The legs of a procedure that end at a place. Courses, turns and climbs to a height have none and are left out, and
     * so are runways, which are the airport on this scale. */
    async legs(legs2) {
      for (const leg2 of list(legs2)) {
        const icao2 = leg2 == null ? void 0 : leg2.fixIcaoStruct, limit2 = LIMITS4[leg2 == null ? void 0 : leg2.altDesc], feet = Math.round((leg2 == null ? void 0 : leg2.altitude1) * FEET2);
        if (!text(icao2 == null ? void 0 : icao2.ident) || icao2.type === "R" || icao2.type === "A") continue;
        await this.look(icao2, limit2 && feet > 0 ? { feet, limit: limit2 } : {});
      }
    }
    /** The places of an airway between the last place and `to`, which is not added. */
    async airway(via2, to) {
      var _a;
      const from = this.last, goal = keyOf(to);
      if (!via2 || !from) return;
      for (const way2 of ["nextIcaoStruct", "prevIcaoStruct"]) {
        const passed = [], seen2 = /* @__PURE__ */ new Set([keyOf(from)]);
        let at = await this.from.load(from);
        for (let i = 0; i < AIRWAY && at; i++) {
          const next = (_a = named3(at.routes, via2)) == null ? void 0 : _a[way2], key = keyOf(next);
          if (key === goal) {
            for (const one of passed) this.add(one, text(one.icaoStruct.ident), one.icaoStruct);
            return;
          }
          if (!text(next == null ? void 0 : next.ident) || seen2.has(key)) break;
          seen2.add(key);
          at = await this.from.load(next);
          if (at) passed.push(at);
        }
      }
    }
  };
  async function enroute(found2, leg2, from) {
    var _a, _b;
    const icao2 = leg2 == null ? void 0 : leg2.fixIcao, { altitude: height2, isFlightLevel } = (_a = leg2 == null ? void 0 : leg2.altitude) != null ? _a : {};
    const feet = Number(height2) * (isFlightLevel && height2 < 1e3 ? 100 : 1);
    const more = feet > 0 ? { feet, limit: "at" } : {}, ident = text(icao2 == null ? void 0 : icao2.ident) || text(leg2 == null ? void 0 : leg2.name);
    if (leg2 == null ? void 0 : leg2.hasLatLon) return found2.add(leg2, ident || "WPT", void 0, more);
    if (leg2 == null ? void 0 : leg2.hasPointBearingDistance) {
      const at = await from.load(leg2.referenceIcao);
      if (!placed(at)) {
        found2.whole = false;
        return;
      }
      return found2.add(
        beyond(at, Number(leg2.bearing), Number(leg2.distance)),
        ident || text((_b = leg2.referenceIcao) == null ? void 0 : _b.ident),
        void 0,
        more
      );
    }
    if (!text(icao2 == null ? void 0 : icao2.ident)) return;
    await found2.airway(text(leg2.via), icao2);
    await found2.look(icao2, more);
  }
  async function resolve(route, from) {
    var _a, _b, _c, _d, _e, _f, _g;
    const found2 = new Found(from), { departureRunway, destinationRunway, approach: approach2 } = route != null ? route : {};
    if (text((_a = route == null ? void 0 : route.departureAirport) == null ? void 0 : _a.ident)) {
      const airport = await found2.look(route.departureAirport), out = named3(airport == null ? void 0 : airport.departures, route.departure);
      await found2.legs((_b = list(out == null ? void 0 : out.runwayTransitions).find((one) => runs(one, departureRunway))) == null ? void 0 : _b.legs);
      await found2.legs(out == null ? void 0 : out.commonLegs);
      await found2.legs((_c = named3(out == null ? void 0 : out.enRouteTransitions, route.departureTransition)) == null ? void 0 : _c.legs);
    }
    for (const leg2 of list(route == null ? void 0 : route.enroute)) await enroute(found2, leg2, from);
    if (text((_d = route == null ? void 0 : route.destinationAirport) == null ? void 0 : _d.ident)) {
      const airport = await from.load(route.destinationAirport), arrival = named3(airport == null ? void 0 : airport.arrivals, route.arrival);
      await found2.legs((_e = named3(arrival == null ? void 0 : arrival.enRouteTransitions, route.arrivalTransition)) == null ? void 0 : _e.legs);
      await found2.legs(arrival == null ? void 0 : arrival.commonLegs);
      await found2.legs((_f = list(arrival == null ? void 0 : arrival.runwayTransitions).find((one) => runs(one, destinationRunway))) == null ? void 0 : _f.legs);
      const kind = text(approach2 == null ? void 0 : approach2.type).toUpperCase(), last = kind && list(airport == null ? void 0 : airport.approaches).find((one) => KINDS[Number(one == null ? void 0 : one.approachType)] === kind && runs(one, approach2.runway) && text(one == null ? void 0 : one.approachSuffix) === text(approach2.suffix));
      if (last) {
        await found2.legs((_g = named3(last.transitions, route.approachTransition)) == null ? void 0 : _g.legs);
        await found2.legs(last.finalLegs);
      }
      await found2.look(route.destinationAirport);
    }
    return found2;
  }
  function planned(ask2, from) {
    let known = "", fixes = [];
    return async () => {
      var _a;
      const route = await ask2(), now = (_a = JSON.stringify(route)) != null ? _a : "";
      if (now !== known) {
        const found2 = await resolve(route, from);
        fixes = found2.fixes;
        known = found2.whole ? now : "";
      }
      return fixes;
    };
  }

  // src/small/fms_draw.ts
  var LEFT4 = 34;
  var WIDE = (800 - 2 * LEFT4) / COLUMNS2;

  // src/small/fms_cdu.ts
  var ROWS3 = 14;
  var PAGE = [1, 2, 3, 4, 5, 6, 7, 9];
  var INDEX = [1, 3, 4, 5, 6, 7, 8, 9];
  var INKS = {
    white: "w",
    green: "g",
    amber: "a",
    orange: "a",
    cyan: "c",
    magenta: "m",
    red: "r",
    yellow: "y",
    blue: "o",
    grey: "e"
  };
  var GLYPHS = { "\u25C0": "\u2190", "\u25B6": "\u2192", "\u25A1": "\u2610" };
  function screen(page, pad, alert) {
    const cells = Array.from({ length: ROWS3 * COLUMNS2 }, () => []);
    const write = (row2, { at, words: words3, colour: colour2, small, inverse }) => {
      [...words3].forEach((letter2, i) => {
        var _a, _b;
        const column = at + i;
        if (column < 0 || column >= COLUMNS2 || letter2 === " " && !inverse) return;
        cells[(row2 - 1) * COLUMNS2 + column] = [
          (_a = GLYPHS[letter2]) != null ? _a : letter2,
          (_b = INKS[colour2]) != null ? _b : "w",
          small ? 1 : 0,
          inverse ? 1 : 0
        ];
      });
    };
    if (page) {
      const down3 = page.index ? INDEX : PAGE;
      for (const piece of page.pieces) write(down3[piece.row - 1], piece);
      const plain2 = { small: false, inverse: false };
      write(ROWS3, __spreadProps(__spreadValues({}, plain2), { at: 0, words: "[", colour: "white" }));
      write(ROWS3, __spreadProps(__spreadValues({}, plain2), { at: COLUMNS2 - 1, words: "]", colour: "white" }));
      write(ROWS3, __spreadProps(__spreadValues({}, plain2), { at: 1, words: pad, colour: alert ? "amber" : "white" }));
    }
    return JSON.stringify({ Target: "Display", Data: cells });
  }
  var DARK = screen(void 0, "", false);

  // src/small/rmu_sources.ts
  var number3 = (name) => [name, "number"];
  var engine5 = (name, otherwise, unit2, n) => ours(`ENG_${name}_${n === 1 ? "LH" : "RH"}`, `${otherwise}:${n}`, unit2);
  var EACH3 = {
    com: (n) => [`COM ACTIVE FREQUENCY:${n}`, "MHz"],
    comNext: (n) => [`COM STANDBY FREQUENCY:${n}`, "MHz"],
    comThere: (n) => [`COM AVAILABLE:${n}`, "bool"],
    spacing: (n) => [`COM SPACING MODE:${n}`, "enum"],
    squelch: (n) => number3(`L:DO328_COM${n}_SQUELCH`),
    nav: (n) => [`NAV ACTIVE FREQUENCY:${n}`, "MHz"],
    navNext: (n) => [`NAV STANDBY FREQUENCY:${n}`, "MHz"],
    navThere: (n) => [`NAV AVAILABLE:${n}`, "bool"],
    hasNav: (n) => [`NAV HAS NAV:${n}`, "bool"],
    hasDme: (n) => [`NAV HAS DME:${n}`, "bool"],
    localizer: (n) => [`NAV HAS LOCALIZER:${n}`, "bool"],
    slope: (n) => [`NAV HAS GLIDE SLOPE:${n}`, "bool"],
    dme: (n) => [`NAV DME:${n}`, "nautical miles"],
    radial: (n) => [`NAV RADIAL:${n}`, "degrees"],
    course: (n) => [`NAV OBS:${n}`, "degrees"],
    toFrom: (n) => [`NAV TOFROM:${n}`, "enum"],
    cdi: (n) => number3(`NAV CDI:${n}`),
    gsi: (n) => number3(`NAV GSI:${n}`),
    adf: (n) => [`ADF ACTIVE FREQUENCY:${n}`, "kHz"],
    adfThere: (n) => [`ADF AVAILABLE:${n}`, "bool"],
    adfSignal: (n) => number3(`ADF SIGNAL:${n}`),
    beacon: (n) => [`ADF RADIAL MAG:${n}`, "degrees"],
    tq: (n) => engine5("TORQUE", "TURB ENG MAX TORQUE PERCENT", "percent", n),
    np: (n) => [`PROP MAX RPM PERCENT:${n}`, "percent"],
    itt: (n) => engine5("ITT", "TURB ENG ITT", "celsius", n),
    // The gas generator of the model is this engine's NH.
    nh: (n) => engine5("NH", "TURB ENG N1", "percent", n),
    fuel: (n) => quantity(n, "kilograms"),
    fuelShown: (n) => result("QTY_#_SHOWN", n),
    // 0 gauged, 1 calculated, 2 none
    igniting: (n) => [`TURB ENG IS IGNITING:${n}`, "bool"],
    flow: (n) => burn(n, "kilograms per hour"),
    oilHeat: (n) => engine5("OIL_HEAT", "GENERAL ENG OIL TEMPERATURE", "celsius", n),
    oilPress: (n) => engine5("OIL_PRESS", "GENERAL ENG OIL PRESSURE", "psi", n),
    batteryFail: (n) => [`L:DO328_ELEC_BAT_${n}_FAIL`, "number"],
    // systems/sim/src/writes.rs
    // the vanes that measure the angle of attack: PDF pages 290 and 295
    vaneFed: (n) => [n === 1 ? "ESS:A19" : "NON_ESS_2:WALL_R_N5", "supply"],
    vaneFail: (n) => [`L:DO328_FAIL_AOA_${n === 1 ? "LH" : "RH"}`, "number"]
  };
  var UNITS4 = [
    "ahrsMain",
    "ahrsAux",
    "ahrs",
    "ahrsWrong",
    "iac",
    "sg",
    "dauA",
    "dauB",
    "nav",
    "navWrong",
    "dme",
    "adf",
    "com",
    "atc"
  ];
  var ONCE = __spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues({
    code: ["TRANSPONDER CODE:1", "number"],
    state: ["TRANSPONDER STATE:1", "enum"],
    ident: ["TRANSPONDER IDENT:1", "bool"],
    flight: ["ATC ID", "string"],
    altitude: ["PRESSURE ALTITUDE", "feet"],
    ground: ["SIM ON GROUND", "bool"],
    heading: ["HEADING INDICATOR", "degrees"],
    marker: ["MARKER BEACON STATE", "enum"]
  }, CABIN), {
    cabinManual: number3("L:DO328_PRESS_AUTO_MAN"),
    cabinFail: number3("L:DO328_CPCS_AUTO_FAIL"),
    standbyPitot: ["PITOT HEAT SWITCH:3", "enum"],
    standbyPitotFail: number3("L:DO328_ICE_PITOT_STBY_FAIL")
  }), units(...UNITS4)), REVERSION), HOLD), {
    failHeading: ["PARTIAL PANEL HEADING", "enum"],
    ias: ["AIRSPEED INDICATED", "knots"]
  }), LIMITER), {
    // the engine screen, and the knobs that let an MFD stand in for it: eicas/eicas.ts, mfd/mfd.ts
    eicasFed: ["ESS:A13 DISPLAY:A13", "supply"],
    standIn1: number3("L:DO328_SOURCE_MFD1"),
    standIn2: number3("L:DO328_SOURCE_MFD2"),
    // Ours, shared by both units, the clearance head and whoever shows the traffic.
    emergency: ["L:DO328_CLEARANCE_EMRG", "number"],
    tcas: ["L:DO328_TCAS_MODE", "number"],
    // Each unit has its own, for the MFD of its side: PDF page 882.
    view: ["L:DO328_TCAS_VIEW_1", "number"],
    absolute: ["L:DO328_TCAS_ABSOLUTE_1", "number"],
    // the failure of this unit
    broken: ["L:DO328_FAIL_RMU_1", "number"]
  });
  var KEYS5 = [
    "L1",
    "L2",
    "L3",
    "L4",
    "L5",
    "L6",
    "R1",
    "R2",
    "R3",
    "R4",
    "R5",
    "R6",
    "SQ",
    "DIM",
    "1_2",
    "STO",
    "PGE",
    "TST",
    "DME"
  ];
  function sourcesOf(side2) {
    const found2 = __spreadProps(__spreadValues({}, ONCE), { broken: number3(`L:DO328_FAIL_RMU_${side2 === 2 ? 2 : 1}`) });
    for (const [key, make] of Object.entries(EACH3)) for (const n of [1, 2]) found2[key + n] = make(n);
    for (const key of ["view", "absolute"]) {
      found2[key] = number3(`L:DO328_TCAS_${key.toUpperCase()}_${side2 === 2 ? 2 : 1}`);
    }
    for (const key of [...KEYS5, "TUNE_OUTER", "TUNE"]) found2[key] = number3(`L:DO328_RMU${side2 === 2 ? 2 : 1}_${key}`);
    return found2;
  }
  var of2 = (now, key, n) => now[`${key}${n}`];
  var there = (now, kind, n) => of2(now, `${kind}There`, n) > 0.5 && works(now, kind, n);
  function sample2(changed = {}) {
    const both5 = (key, first, second2 = first) => ({ [`${key}1`]: first, [`${key}2`]: second2 });
    const quiet = { TUNE_OUTER: 0, TUNE: 0 };
    for (const key of KEYS5) quiet[key] = 0;
    return __spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, quiet), both5("com", 121.7, 119.1)), both5("comNext", 126.35, 135.725)), both5("comThere", 1)), both5("spacing", 0)), both5("squelch", 0)), both5("nav", 110.4, 114.3)), both5("navNext", 109.6, 113.5)), both5("navThere", 1)), both5("hasNav", 1)), both5("hasDme", 1)), both5("localizer", 0)), both5("slope", 0)), both5("dme", 57.2)), both5("radial", 191)), both5("course", 5)), both5("toFrom", 1)), both5("cdi", 25)), both5("gsi", 0)), both5("adf", 278, 429.5)), both5("adfThere", 1)), both5("adfSignal", 60)), both5("beacon", 330)), both5("tq", 85.2, 84.7)), both5("np", 99.8)), both5("itt", 745, 740)), both5("nh", 98, 97.8)), both5("fuel", 1450, 1440)), both5("fuelShown", 0)), both5("igniting", 0)), both5("flow", 600, 610)), both5("oilHeat", 85, 84)), both5("oilPress", 61)), both5("batteryFail", 0)), both5("vaneFed", 1)), both5("vaneFail", 0)), {
      failHeading: 0,
      ias: 210
    }), LIMITING), working(...UNITS4)), NORMAL), FREE), {
      eicasFed: 1,
      standIn1: 1,
      standIn2: 1,
      code: 1200,
      state: 4,
      ident: 0,
      flight: "DO 328",
      altitude: 1730,
      ground: 0,
      heading: 358,
      marker: 0,
      systems: 0,
      cabinAltitude: 5e3,
      cabinRate: 0,
      cabinPressure: 5.5,
      ownAltitude: 0,
      ownRate: 0,
      ownPressure: 0,
      cabinManual: 0,
      cabinFail: 0,
      standbyPitot: 1,
      standbyPitotFail: 0,
      emergency: 0,
      tcas: 2,
      view: 0,
      absolute: 0,
      broken: 0
    }), changed);
  }
  var SAMPLES4 = {
    flight: sample2(),
    narrow: sample2({
      spacing1: 1,
      spacing2: 1,
      com1: 132.205,
      comNext1: 121.785,
      comNext2: 124.055,
      squelch1: 1,
      ident: 1,
      state: 4,
      tcas: 1
    }),
    // The simulator's aeroplane may have no second radios: this is how unit 2 then looks.
    alone: sample2({ comThere2: 0, navThere2: 0, adfThere2: 0, state: 1, tcas: 0 }),
    // COM 1, NAV 1, ADF 1 and transponder 1 have failed or have no power
    held: sample2({ hold1: 113.7, heldThere1: 1, heldDme1: 21.4 }),
    dead: sample2({ comFail1: 1, navFed1: 0, adfFail1: 1, atcFed1: 0 }),
    // The page key and a key of the page menu at once: the page behind it.
    menu: sample2({ PGE: 1 }),
    memory: sample2({ PGE: 1, L2: 1, R5: 1 }),
    traffic: sample2({ PGE: 1, L4: 1 }),
    navigation: sample2({ PGE: 1, R2: 1 }),
    approach: sample2({
      PGE: 1,
      R2: 1,
      localizer1: 1,
      slope1: 1,
      nav1: 110.3,
      course1: 2,
      gsi1: 30,
      marker: 2,
      dme1: 5.2
    }),
    astray: sample2({ PGE: 1, R2: 1, failHeading: 1 }),
    units: sample2({ PGE: 1, R2: 1, ahrsFail1: 1, navFed1: 0, adfFed1: 0 }),
    silent: sample2({ PGE: 1, R3: 1, dauAFail1: 1, dauBFed1: 0 }),
    engine: sample2({ PGE: 1, R3: 1, igniting1: 1 }),
    engine2: sample2({
      PGE: 1,
      R4: 1,
      batteryFail1: 1,
      standbyPitot: 0,
      vaneFed2: 0,
      tq1: 104,
      oilPress2: 38,
      itt1: 810
    }),
    setup: sample2({ PGE: 1, R6: 1, ground: 1 })
  };

  // src/small/rmu_send.ts
  var hertz = (mhz) => Math.round(mhz * 1e6);
  var own10 = (name, value3) => [`L:DO328_${name}`, "number", value3];
  var band2 = (now, kind, n) => kind === "nav" ? NAV : of2(now, "spacing", n) > 0.5 ? COM_NARROW : COM;
  function free(now, kind, n) {
    return there(now, kind, n) && !(kind !== "adf" && n === 1 && now.emergency > 0.5);
  }
  function preset2(now, kind, n, mhz) {
    if (!free(now, kind, n)) return [];
    const event = kind === "nav" ? `NAV${n}_STBY_SET_HZ` : n === 1 ? "COM_STBY_RADIO_SET_HZ" : "COM2_STBY_RADIO_SET_HZ";
    return [[`K:${event}`, "Hz", hertz(mhz)]];
  }
  function active(now, kind, n, mhz) {
    if (!free(now, kind, n)) return [];
    const event = kind === "nav" ? `NAV${n}_RADIO_SET_HZ` : n === 1 ? "COM_RADIO_SET_HZ" : "COM2_RADIO_SET_HZ";
    return [[`K:${event}`, "Hz", hertz(mhz)]];
  }
  var swap = (now, kind, n) => free(now, kind, n) ? [[`K:${kind.toUpperCase()}${n}_RADIO_SWAP`, "number", 1]] : [];
  var adf = (now, n, khz) => free(now, "adf", n) ? [[n === 1 ? "K:ADF_COMPLETE_SET" : "K:ADF2_COMPLETE_SET", "Frequency ADF BCD32", packed2(khz * 1e4)]] : [];
  var code = (value3) => [["K:XPNDR_SET", "Frequency BCD16", packed2(value3)]];
  var spacing = (n) => [[`K:COM_${n}_SPACING_MODE_SWITCH`, "number", 1]];
  var course4 = (n, degrees2) => [[`K:VOR${n}_SET`, "number", degrees2]];
  var squelch = (now, n) => [own10(`COM${n}_SQUELCH`, of2(now, "squelch", n) > 0.5 ? 0 : 1)];
  var absolute = (n, on6) => [own10("TCAS_ABSOLUTE_" + n, on6 ? 1 : 0)];
  var view = (now, n, clicks) => [own10("TCAS_VIEW_" + n, round(Math.round(now.view) + clicks, 3))];
  var MODES3 = ["STANDBY", "ATC ON", "ATC ALT", "TA ONLY", "TA/RA"];
  var STATES3 = [1, 3, 4, 4, 4];
  var TRAFFIC = [0, 0, 0, 1, 2];
  function modeOf(now) {
    if (now.state < 2.5 || now.state > 5.5) return 0;
    if (now.state < 3.5) return 1;
    return now.tcas > 1.5 ? 4 : now.tcas > 0.5 ? 3 : 2;
  }
  var mode2 = (wanted) => [["TRANSPONDER STATE:1", "enum", STATES3[wanted]], own10("TCAS_MODE", TRAFFIC[wanted])];
  var answers = (now, memory) => works(now, "atc", memory.radio("code"));
  function turn(now, memory, outer, inner) {
    const { cursor: cursor2 } = memory;
    switch (cursor2) {
      case "com":
      case "nav": {
        const n = memory.radio(cursor2);
        return preset2(now, cursor2, n, tuned(band2(now, cursor2, n), of2(now, `${cursor2}Next`, n), outer, inner));
      }
      case "comName":
      case "navName": {
        const kind = cursor2 === "comName" ? "com" : "nav", n = memory.radio(kind);
        if (kind === "nav" && held(now, n)) {
          return works(now, "dme", n) ? holding2(n, tuned(NAV, now[`hold${n}`], outer, inner)) : [];
        }
        const known = memory.stored[kind].filter((one) => one !== void 0);
        if (!known.length) return [];
        const at = known.findIndex((one) => Math.abs(one - of2(now, `${kind}Next`, n)) < 5e-4);
        return preset2(now, kind, n, known[at < 0 ? 0 : round(at + outer + inner, known.length)]);
      }
      case "adf": {
        const n = memory.radio("adf");
        return adf(now, n, tunedAdf(of2(now, "adf", n) || ADF.low, outer, inner));
      }
      case "adfMode":
        memory.adfMode = round(memory.adfMode + outer + inner, 4);
        return [];
      case "code":
        return answers(now, memory) ? code(codeAfter(now.code, outer, inner)) : [];
      case "mode": {
        const at = answers(now, memory) ? modeOf(now) : 0;
        return at ? mode2(Math.min(4, Math.max(1, at + outer + inner))) : [];
      }
      case "altitude":
        return absolute(memory.side, !(now.absolute > 0.5));
      case "view":
        return view(now, memory.side, outer + inner);
      default:
        return [];
    }
  }

  // src/small/fms_steer.ts
  var TURN4 = 11.26 * Math.tan(23 * Math.PI / 180) * 6076;

  // src/kit/shelf.ts
  var simShelf = (key) => ({
    read: () => typeof GetStoredData === "function" ? GetStoredData(key) || null : null,
    write: (words3) => {
      if (typeof SetStoredData === "function") SetStoredData(key, words3);
    }
  });

  // src/small/fms_paper.ts
  var icao = (type, ident, airport = "") => ({ type, region: type === "A" ? "" : "LS", airport, ident });
  var spot = (type, ident, lat, lon, more = {}) => __spreadValues({ icaoStruct: icao(type, ident), lat, lon }, more);
  var legs = (...words3) => words3.map((one) => {
    const [ident, altDesc = 0, altitude1 = 0, speedRestriction = 0] = typeof one === "string" ? [one] : one;
    if (ident.startsWith("<")) return {
      type: 2,
      fixIcaoStruct: icao("", ""),
      altDesc: 2,
      altitude1: Number(ident.slice(1))
    };
    const runway = /^RW(.*)@(.*)$/.exec(ident);
    return { type: 18, altDesc, altitude1, speedRestriction, fixIcaoStruct: runway ? icao(
      "R",
      "RW" + runway[1],
      runway[2]
    ) : icao(ident.length === 3 ? "V" : "W", ident) };
  });
  var way = (runwayNumber, ...words3) => ({ runwayNumber, runwayDesignation: 0, legs: legs(...words3) });
  var via = (name, ...words3) => ({ name, legs: legs(...words3) });
  var AIRPORTS = [
    spot("A", "LSZB", 46.91, 7.5, {
      length: 1,
      course: 140,
      runways: ["RW14", "RW32"],
      arrivals: [],
      approaches: [],
      departures: [
        {
          name: "BERN1A",
          runwayTransitions: [way(14, "<1200", "SIDRW")],
          commonLegs: legs(["BEXIT", 2, 2133.6]),
          enRouteTransitions: [via("FRI", "FRI"), via("WIL", "WIL")]
        },
        { name: "WEST2B", runwayTransitions: [way(32, "TURN1")], commonLegs: legs("BWEST"), enRouteTransitions: [] }
      ]
    }),
    spot("A", "LSGG", 46.24, 6.11, {
      length: 2.1,
      course: 224,
      runways: ["RW04", "RW22"],
      departures: [],
      arrivals: [
        {
          name: "SPR1R",
          runwayTransitions: [],
          commonLegs: legs("SPR", ["LAKE1", 3, 3048, 220]),
          enRouteTransitions: [via("FRI", "FRI"), via("MILPA", "MILPA")]
        },
        { name: "SOUTH3", runwayTransitions: [way(4, "PASSY")], commonLegs: legs("LAKE1"), enRouteTransitions: [] }
      ],
      approaches: [
        {
          approachType: 4,
          approachSuffix: "",
          runwayNumber: 22,
          runwayDesignator: 0,
          transitions: [via("LAKE1", "LAKE1", ["GG512", 1, 2133.6])],
          finalLegs: legs(["GG512", 1, 2133.6], ["GG505", 1, 1219.2], "RW22@LSGG"),
          missedLegs: legs("<1800", "PASSY")
        },
        {
          approachType: 10,
          approachSuffix: "Y",
          runwayNumber: 22,
          runwayDesignator: 0,
          transitions: [],
          finalLegs: legs("GG510", "RW22@LSGG"),
          missedLegs: []
        },
        {
          approachType: 2,
          approachSuffix: "A",
          runwayNumber: 0,
          runwayDesignator: 0,
          transitions: [],
          finalLegs: legs("PASSY"),
          missedLegs: []
        }
      ]
    }),
    spot("A", "LFLL", 45.72, 5.08, {
      length: 2.2,
      course: 355,
      runways: ["RW17", "RW35"],
      departures: [],
      arrivals: [],
      approaches: []
    })
  ];
  var PLACES2 = [
    spot("V", "FRI", 46.78, 7.22),
    spot("V", "WIL", 47.18, 7.91),
    spot("V", "SPR", 46.47, 6.45),
    spot("V", "TRA", 47.69, 8.44),
    spot("V", "TRA", 40, 9),
    spot("V", "KPT", 47.75, 10.35),
    spot(
      "V",
      "GVA",
      46.25,
      6.13
    ),
    spot("W", "SIDRW", 46.85, 7.6),
    spot("W", "BEXIT", 46.8, 7.45),
    spot("W", "TURN1", 47, 7.4),
    spot("W", "BWEST", 46.95, 7.1),
    spot("W", "ROMOM", 46.7, 7),
    spot("W", "MILPA", 46.6, 6.8),
    spot("W", "LAUSA", 46.55, 6.65),
    spot("W", "LAKE1", 46.42, 6.35),
    spot("W", "PASSY", 46.1, 5.9),
    spot("W", "GG512", 46.37, 6.27),
    spot("W", "GG505", 46.3, 6.18),
    spot("W", "GG510", 46.35, 6.23)
  ];

  // src/small/fms_sources.ts
  var MORE2 = ["PERF", "NAV", "PREV", "NEXT", "FPL", "PROG", "DIR", "DEL", "CLR"];
  var LINES2 = ["LINE_L1", "LINE_L2", "LINE_L3", "LINE_L4", "LINE_R1", "LINE_R2", "LINE_R3", "LINE_R4"];
  var LETTERS4 = [
    ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("").map((one) => [one, one]),
    ["POINT", "."],
    ["SLASH", "/"],
    ["PLUS_MINUS", "-"]
  ];
  var ALL = [...LINES2, ...MORE2, ...LETTERS4.map((one) => one[0])];
  var VALUES2 = __spreadValues({
    route: ["FLIGHT PLAN", "route"],
    plan: ["GPS IS ACTIVE FLIGHT PLAN", "bool"],
    index: ["GPS FLIGHT PLAN WP INDEX", "number"],
    next: ["GPS WP NEXT ID", "string"],
    previous: ["GPS WP PREV ID", "string"],
    distance: ["GPS WP DISTANCE", "nautical miles"],
    track: ["GPS WP DESIRED TRACK", "degrees"],
    height: ["GPS WP NEXT ALT", "feet"],
    aside: ["GPS WP CROSS TRK", "nautical miles"],
    ete: ["GPS ETE", "seconds"],
    speed: ["GPS GROUND SPEED", "knots"],
    course: ["GPS GROUND MAGNETIC TRACK", "degrees"],
    lat: ["GPS POSITION LAT", "degrees"],
    lon: ["GPS POSITION LON", "degrees"],
    magvar: ["MAGVAR", "degrees"],
    time: ["E:ZULU TIME", "seconds"],
    ground: ["SIM ON GROUND", "bool"],
    fuel: ["FUEL TOTAL QUANTITY WEIGHT", "kilograms"],
    weight: ["TOTAL WEIGHT", "kilograms"],
    flow1: burn(1, "kilograms per hour"),
    flow2: burn(2, "kilograms per hour"),
    cas: ["AIRSPEED INDICATED", "knots"],
    mach: ["AIRSPEED MACH", "mach"],
    tas: ["AIRSPEED TRUE", "knots"],
    altitude: ["INDICATED ALTITUDE", "feet"],
    climb: ["VERTICAL SPEED", "feet per minute"],
    wanted: ["AUTOPILOT ALTITUDE LOCK VAR:1", "feet"],
    wantedSpeed: ["AUTOPILOT AIRSPEED HOLD VAR", "knots"],
    landing: ["L:DO328_LAND_ELEV", "number"],
    flaps: ["FLAPS HANDLE INDEX", "number"],
    cursor: [CURSOR.count, "number"],
    cursorLat: [CURSOR.lat, "number"],
    cursorLon: [CURSOR.lon, "number"],
    tail: ["ATC ID", "string"],
    sat: ["AMBIENT TEMPERATURE", "celsius"],
    standard: ["STANDARD ATM TEMPERATURE", "celsius"],
    wind: ["AMBIENT WIND DIRECTION", "degrees"],
    windSpeed: ["AMBIENT WIND VELOCITY", "knots"],
    nav1: ["NAV ACTIVE FREQUENCY:1", "MHz"],
    navNext1: ["NAV STANDBY FREQUENCY:1", "MHz"],
    nav2: ["NAV ACTIVE FREQUENCY:2", "MHz"],
    navNext2: ["NAV STANDBY FREQUENCY:2", "MHz"],
    navThere1: ["NAV AVAILABLE:1", "bool"],
    navThere2: ["NAV AVAILABLE:2", "bool"],
    ident1: ["NAV IDENT:1", "string"],
    ident2: ["NAV IDENT:2", "string"],
    emergency: ["L:DO328_CLEARANCE_EMRG", "number"]
  }, units("probe"));
  var ROUTE = [
    { ident: "EDMO", lat: 48.08, lon: 11.28 },
    { ident: "KPT", lat: 47.75, lon: 10.35 },
    { ident: "TRA", lat: 47.69, lon: 8.44 },
    { ident: "WIL", lat: 47.18, lon: 7.91, feet: 12e3, limit: "above" },
    { ident: "FRI", lat: 46.78, lon: 7.22 },
    { ident: "SPR", lat: 46.47, lon: 6.45, feet: 7e3, limit: "at" },
    { ident: "LSGG", lat: 46.24, lon: 6.11 }
  ];
  function sample3(changed = {}) {
    const quiet = {};
    for (const key of ALL) quiet[key] = 0;
    return __spreadValues(__spreadValues(__spreadProps(__spreadValues({}, quiet), {
      route: ROUTE,
      plan: 1,
      index: 2,
      next: "TRA",
      previous: "KPT",
      distance: 39,
      track: 266,
      height: 14e3,
      aside: 0.1,
      ete: 2310,
      speed: 286,
      course: 266,
      lat: 47.722,
      lon: 9.4,
      magvar: 3,
      time: 51753,
      ground: 0,
      fuel: 1840,
      weight: 12650,
      flow1: 290,
      flow2: 292,
      cas: 230,
      mach: 0.46,
      tas: 291,
      altitude: 14e3,
      climb: 0,
      wanted: 14e3,
      wantedSpeed: 230,
      landing: 1400,
      flaps: 0,
      cursor: 0,
      cursorLat: 0,
      cursorLon: 0,
      tail: "HB-AEE",
      sat: -12,
      standard: -12.7,
      wind: 250,
      windSpeed: 14,
      nav1: 109.6,
      navNext1: 110.9,
      nav2: 114.3,
      navNext2: 113.9,
      navThere1: 1,
      navThere2: 1,
      ident1: "KPT",
      ident2: "TRA",
      emergency: 0
    }), working("probe")), changed);
  }
  var SAMPLES5 = {
    plan: sample3(),
    empty: sample3({ route: [], plan: 0, next: "", previous: "", ground: 1, speed: 0 }),
    /** The plan is on the flight bag only: the simulator's GPS knows none. */
    bag: sample3({ plan: 0, index: 0, next: "", previous: "", distance: 0, track: 0, height: 0, aside: 0 }),
    progress: sample3({ PROG: 1 }),
    direct: sample3({ DIR: 1 }),
    index: sample3({ NAV: 1 }),
    perf: sample3({ PERF: 1 }),
    progress2: sample3({ PROG: 1, NEXT: 1, altitude: 9e3, climb: 1200 }),
    progress3: sample3({ PROG: 1, PREV: 1 }),
    index2: sample3({ NAV: 1, NEXT: 1 }),
    perf2: sample3({ PERF: 1, NEXT: 1 }),
    tune: sample3({ NAV: 1, LINE_R4: 1 }),
    sensors: sample3({ NAV: 1, LINE_L4: 1 }),
    ident: sample3({ NAV: 1, NEXT: 1, LINE_L2: 1 }),
    summary: sample3({ NAV: 1, NEXT: 1, LINE_R4: 1 }),
    weights: sample3({ PERF: 1, LINE_L1: 1 }),
    cruise: sample3({ PERF: 1, LINE_R1: 1 }),
    fuel: sample3({ PERF: 1, NEXT: 1, LINE_L3: 1 }),
    air: sample3({ PROG: 1, NEXT: 1, LINE_L4: 1 }),
    refused: sample3({ NAV: 1, LINE_L1: 1 }),
    last: sample3({ NEXT: 1 })
  };

  // src/small/fms.ts
  var WRITES = new Map(LETTERS4);

  // src/small/landing.ts
  var LOWEST2 = -1500;
  var HIGHEST2 = 14e3;
  var STEP6 = 100;
  var HOLD5 = 1;
  var sources6 = {
    set: ["L:DO328_PRESS_ELV_SET", "number"],
    manual: ["L:DO328_PRESS_AUTO_MAN", "number"],
    // what was sent last: the window comes back with it after a loss of power, as our systems still use it (estimate)
    given: ["L:DO328_LAND_ELEV_SET", "number"],
    elevation: ["L:DO328_LAND_ELEV", "number"]
  };
  var idle = { set: HOLD5, manual: 0, given: 0, elevation: 0 };
  function steps(memory, way2, seconds) {
    if (!way2) {
      memory.held = memory.rest = 0;
      return 0;
    }
    if (!memory.held) {
      memory.held = 1e-6;
      return way2;
    }
    memory.rest += seconds * (memory.held < 5 ? 200 : 1e3) / STEP6;
    memory.held += seconds;
    const whole = Math.floor(memory.rest + 1e-6);
    memory.rest -= whole;
    return way2 * whole;
  }
  function landing(_side) {
    return display({
      width: 390,
      height: 80,
      rate: 5,
      sources: sources6,
      power: ["BUS_1:D05 BUS_2:REAR_X6", "supply"],
      samples: { unset: idle, set: __spreadProps(__spreadValues({}, idle), { set: 2 }), manual: __spreadProps(__spreadValues({}, idle), { manual: 1 }) },
      start: () => ({ feet: void 0, held: 0, rest: 0, ready: false }),
      step(now, memory, seconds) {
        var _a;
        if (memory.feet === void 0 && now.given > 0.5) memory.feet = clamp(now.elevation, LOWEST2, HIGHEST2);
        const way2 = now.set > 1.5 ? 1 : now.set < 0.5 ? -1 : 0;
        memory.ready || (memory.ready = way2 >= 0);
        const moved = memory.ready && !(now.manual > 0.5) ? steps(memory, way2, seconds) : 0;
        const send = [];
        if (moved) {
          memory.feet = clamp(((_a = memory.feet) != null ? _a : 0) + moved * STEP6, LOWEST2, HIGHEST2);
          send.push(["L:DO328_LAND_ELEV", "number", memory.feet], ["L:DO328_LAND_ELEV_SET", "number", 1]);
        }
        const words3 = now.manual > 0.5 ? "" : memory.feet === void 0 ? "-----" : String(memory.feet).padStart(5);
        return { words: words3, send };
      },
      draw(pen, { words: words3 }) {
        figures3(pen, words3, 59, 40, { wide: 34, high: 52, pitch: 68, thick: 7, lean: 7 });
      }
    });
  }

  // src/small/rmu_watch.ts
  var BOTH = [1, 2];
  var KEYS6 = ["tq", "np", "itt", "nh", "oilHeat", "oilPress"];
  var Watch = class {
    constructor() {
      this.colours = [];
      this.cautions = [];
      /** A caution has come since the second engine page was last open: MSG flashes. That the page answers it is an
       * estimate. */
      this.news = false;
      this.held = new Held();
      this.limiter = new Limiter();
    }
    step(now, seconds, page) {
      const sides3 = BOTH.map((n) => {
        const side2 = { sync: 0 };
        for (const key of KEYS6) side2[key] = of2(now, key, n);
        return side2;
      });
      this.colours = sides3.map((one, i) => ({
        tq: torque(one, this.held, String(i), seconds).colour,
        np: propeller(one, sides3[1 - i]).colour,
        itt: heat(one, this.held, String(i), seconds).colour,
        nh: generator2(one).colour,
        oilHeat: oilHeat(one, this.held, String(i), seconds).colour,
        oilPress: oilPress(one, this.held, String(i), seconds).colour
      }));
      const { text: text2, colour: colour2 } = this.limiter.step(now, now.ias), before = this.cautions;
      this.cautions = [
        ...now.cabinFail > 0.5 ? ["CPCS AUTO FAIL"] : [],
        ...now.standbyPitot > 0.5 && !(now.standbyPitotFail > 0.5) ? [] : ["PITOT S HEAT FAIL"],
        ...BOTH.filter((n) => of2(now, "vaneFed", n) < 0.5 || failed(of2(now, "vaneFail", n))).map((n) => `${"LR"[n - 1]} AOA FAIL`),
        ...BOTH.filter((n) => of2(now, "batteryFail", n) > 0.5).map((n) => `BATT ${n} FAIL`),
        ...text2 === "RUDDER LIMITED" && colour2 === "amber" ? [text2] : []
      ];
      this.news = page !== "engine2" && (this.news || this.cautions.some((one) => !before.includes(one)));
      return this;
    }
  };
  function dark(now) {
    const alone = failed(now.reversionFail) || now.standIn1 !== 2 && now.standIn2 !== 0;
    return now.eicasFed < 0.5 && alone || !generator(now, unit(turned(now, "sourceSg"), 1)) || BOTH.some((n) => !acquired(now, n));
  }

  // src/small/rmu_engine.ts
  var BOTH2 = [1, 2];
  function row(name, now, key, places, step = 0.1 ** places, colours = ["white", "white"]) {
    const [left5, right3] = BOTH2.map((n) => clamp(of2(now, key, n), -999, 9999));
    const write = (value3) => (Math.round(value3 / step) * step).toFixed(places);
    return { name, left: write(left5), right: write(right3), leftColour: colours[0], rightColour: colours[1] };
  }
  function fuel2(now) {
    const known = row("FQ", now, "fuel", 0, 10), [one, two3] = BOTH2.map((n) => of2(now, "fuelShown", n));
    const told4 = (text2, shown4) => shown4 === NOTHING ? "----" : text2 + (shown4 ? "C" : "");
    const colour2 = (shown4) => shown4 ? "amber" : "white";
    return __spreadProps(__spreadValues({}, known), {
      left: told4(known.left, one),
      right: told4(known.right, two3),
      leftColour: colour2(one),
      rightColour: colour2(two3)
    });
  }
  function enginesOf(now, sheet, watch = new Watch().step(now, 0), clock2 = 0) {
    const { cautions, news } = watch, coloured = (key) => watch.colours.map((one) => one[key]);
    const torque2 = BOTH2.map((n) => clamp(of2(now, "tq", n), 0, 120));
    const { altitude, pressure: pressure2 } = cabinOf(now), byHand = now.cabinManual > 0.5;
    const cabin3 = byHand ? "-----" : String(Math.round(clamp(altitude, -9990, 99990) / 10) * 10);
    const rows = sheet === 1 ? [
      row("NP", now, "np", 1, 0.1, coloured("np")),
      row("ITT", now, "itt", 0, 1, coloured("itt")),
      row("NH", now, "nh", 1, 0.1, coloured("nh")),
      fuel2(now),
      {
        name: "ALT DP",
        left: cabin3,
        right: byHand ? "----" : clamp(pressure2, -9, 99).toFixed(2),
        leftColour: "white",
        rightColour: "white"
      }
    ] : [
      row("FF", now, "flow", 0, 10),
      row("OIL TEMP", now, "oilHeat", 0, 1, coloured("oilHeat")),
      row("OIL PRS", now, "oilPress", 0, 1, coloured("oilPress"))
    ];
    const [left5, right3] = BOTH2.map((n) => works(now, "dauA", n) || works(now, "dauB", n));
    const told4 = rows.map((one) => one.name === "ALT DP" ? one : __spreadValues(__spreadValues(__spreadValues({}, one), left5 ? {} : { left: "---", leftColour: "amber" }), right3 ? {} : { right: "---", rightColour: "amber" }));
    return {
      page: "engine",
      sheet,
      rows: told4,
      torque: torque2,
      known: [left5, right3],
      cautions,
      torqueColours: coloured("tq"),
      message: cautions.length > 0 && (!news || blink(clock2)),
      igniting: [left5, right3].map((there2, i) => there2 && of2(now, "igniting", BOTH2[i]) > 0.5)
    };
  }
  var FOOT3 = 226;
  var TOP5 = 66;
  var high = (value3) => FOOT3 - (FOOT3 - TOP5) * value3 / 120;
  function drawEngines2(pen, picture2) {
    const { sheet, rows, torque: torque2, known, torqueColours, message, igniting, cautions } = picture2, size = 27, narrow = 0.88;
    const start = sheet === 1 ? 282 : 78;
    rows.forEach(({ name, left: left5, right: right3, leftColour, rightColour }, i) => {
      const y = start + i * 64;
      pen.text(left5, 26, y, { size, narrow, align: "left", colour: leftColour });
      pen.text(name, 252, y, { size, narrow, colour: "cyan" });
      pen.text(right3, 478, y, { size, narrow, align: "right", colour: rightColour });
    });
    if (sheet === 1) {
      torque2.forEach((value3, i) => {
        const x = i ? 412 : 72, way2 = i ? 1 : -1, edge = i ? x + 20 : x;
        pen.box(x, high(100), 20, FOOT3 - high(100), { fill: "green", bare: true });
        pen.box(x, TOP5, 20, high(100) - TOP5 - 3, { fill: "red", bare: true });
        const y = high(value3);
        if (known[i]) pen.shape(
          [[edge + way2 * 4, y], [edge + way2 * 30, y - 11], [edge + way2 * 30, y + 11]],
          { fill: "white", bare: true }
        );
        pen.text(
          known[i] ? value3.toFixed(1) : "---",
          i ? 396 : 108,
          146,
          { size, narrow, align: i ? "right" : "left", colour: known[i] ? torqueColours[i] : "amber" }
        );
        if (igniting[i]) pen.text("IGN", i ? 422 : 82, 34, { size: 22, narrow });
      });
      pen.text("TQ", 252, 146, { size, narrow, colour: "cyan" });
      if (message) pen.text("MSG", 252, 612, { size, narrow, colour: "amber" });
    } else {
      cautions.forEach((words3, i) => pen.text(words3, 26, 284 + i * 44, { size, narrow, align: "left", colour: "amber" }));
    }
    pen.text(`PAGE ${sheet === 1 ? 2 : 1}`, 26, 654, { size: 22, narrow, align: "left" });
  }

  // src/small/rmu_navigation.ts
  var MARKERS2 = [
    { words: "OM", colour: "cyan" },
    { words: "MM", colour: "yellow" },
    { words: "IM", colour: "white" }
  ];
  function navigationOf(now, memory) {
    const n = 1, lost = now.failHeading > 0.5 || !attitude(now, n), { nav, adf: adf2 } = memory.tuning;
    const there2 = there(now, "nav", n), heard = there2 && of2(now, "hasNav", n) > 0.5;
    const adfThere = there(now, "adf", n), localizer2 = heard && of2(now, "localizer", n) > 0.5;
    const miles = measured2(now, n, there2), to = of2(now, "toFrom", n), khz = of2(now, "adf", n), mhz = of2(now, "nav", n);
    return {
      page: "navigation",
      cursor: memory.cursor,
      lost,
      heading: circle(now.heading + (works(now, "ahrsWrong", n) ? 0 : WRONG.heading)),
      foreign: { nav: nav.foreign, adf: adf2.foreign },
      nav: there2 && mhz > 0 && mhz < 1e3 ? mhz.toFixed(2) : "---.--",
      adf: adfThere && khz >= 0 && khz < 1e4 ? khz.toFixed(1) : "---.-",
      course: circle(of2(now, "course", n)),
      localizer: localizer2,
      /** The way to each station. A localizer gives none. */
      vor: heard && !localizer2 && !lost ? circle(of2(now, "radial", n) + 180) : void 0,
      beacon: !lost && adfThere && of2(now, "adfSignal", n) > 0 ? circle(of2(now, "beacon", n)) : void 0,
      aside: heard ? clamp(of2(now, "cdi", n) / 127, -1, 1) : void 0,
      slope: localizer2 && of2(now, "slope", n) > 0.5 ? clamp(of2(now, "gsi", n) / 119, -1, 1) : void 0,
      way: !heard || localizer2 ? "" : to > 0.5 && to < 1.5 ? "TO" : to > 1.5 && to < 2.5 ? "FR" : "",
      dme: miles === void 0 ? "---.-" : clamp(miles, 0, 999.9).toFixed(1),
      held: held(now, n),
      marker: MARKERS2[Math.round(now.marker) - 1]
    };
  }
  var X8 = 252;
  var Y7 = 492;
  var FAR2 = 300;
  var HALF = 45;
  var missed = (value3, colour2) => value3 === void 0 ? "amber" : colour2;
  var bearing2 = (value3) => value3 === void 0 ? "---" : heading(value3);
  function drawNavigation2(pen, picture2) {
    compass(pen, picture2.heading, picture2.lost);
    pointer3(pen, picture2, picture2.vor, "cyan", 0);
    pointer3(pen, picture2, picture2.beacon, "white", 1);
    course5(pen, picture2);
    if (picture2.localizer) slope2(pen, picture2.slope);
    const label2 = { size: 20, narrow: 0.9 }, value3 = { size: 24, narrow: 0.85 };
    const missing = (words3, colour2 = "white") => words3.includes("-") ? "amber" : colour2;
    const tuned2 = (words3, foreign2) => foreign2 ? "amber" : missing(words3);
    const { nav, adf: adf2, foreign, cursor: cursor2 } = picture2, toward = picture2.lost ? "---" : heading(picture2.course) + "\xB0";
    corner(pen, 8, 14, "NAV", nav, tuned2(nav, foreign.nav), cursor2 === "nav");
    corner(pen, 370, 14, "ADF", adf2, tuned2(adf2, foreign.adf), cursor2 === "adf");
    corner(pen, 8, 596, "CRS", toward, missing(toward, "green"), cursor2 === "course");
    corner(pen, 370, 596, "DME", picture2.dme, missing(picture2.dme, "white"), false);
    if (picture2.held) pen.text("H", 480, 614, { size: 20, narrow: 0.9, colour: "amber" });
    if (!picture2.localizer) {
      pen.text(bearing2(picture2.vor) + "\xB0", 20, 394, __spreadProps(__spreadValues({}, value3), { align: "left", colour: missed(picture2.vor, "cyan") }));
      pen.arc(27, 426, 7, 0, 360, { colour: "cyan" });
      pen.text("VOR", 46, 426, __spreadProps(__spreadValues({}, label2), { align: "left", colour: "cyan" }));
    }
    pen.text(bearing2(picture2.beacon) + "\xB0", 20, 476, __spreadProps(__spreadValues({}, value3), { align: "left", colour: missed(picture2.beacon, "white") }));
    pen.shape([[27, 498], [36, 508], [27, 518], [18, 508]]);
    pen.text("ADF", 46, 508, __spreadProps(__spreadValues({}, label2), { align: "left" }));
    if (picture2.way) pen.text(picture2.way, 172, 646, { size: 24, colour: "green" });
    if (picture2.marker) pen.text(picture2.marker.words, 332, 646, { size: 24, colour: picture2.marker.colour });
  }
  function corner(pen, x, y, name, value3, colour2, boxed2) {
    pen.text(name, x + 63, y + 18, { size: 20, narrow: 0.9 });
    pen.text(value3, x + 63, y + 54, { size: 26, narrow: 0.82, colour: colour2 });
    if (boxed2) pen.box(x, y + 34, 126, 40, { colour: "yellow", width: 4 });
  }
  function compass(pen, now, lost) {
    var _a;
    pen.shape([[214, 20], [290, 20], [290, 62], [X8, 88], [214, 62]]);
    if (lost) {
      pen.text("HDG", X8, 268, { size: 28, colour: "red" });
      pen.text("FAIL", X8, 306, { size: 28, colour: "red" });
    } else pen.text(heading(now), X8, 43, { size: 24, narrow: 0.9 });
    pen.shape([[X8, 186], [X8 - 9, 168], [X8 + 9, 168]], { fill: "white", bare: true });
    pen.arc(X8, Y7, FAR2, -HALF, HALF);
    for (const at of marks(now - HALF, now + HALF, 5)) {
      const turn2 = at - now, long2 = at % 10 ? 9 : 17;
      pen.line([polar(X8, Y7, turn2, FAR2), polar(X8, Y7, turn2, FAR2 - long2)]);
      if (at % 30 || Math.abs(turn2) > HALF - 3) continue;
      const words3 = (_a = { 0: "N", 9: "E", 18: "S", 27: "W" }[circle(at) / 10]) != null ? _a : String(circle(at) / 10);
      pen.at(...polar(X8, Y7, turn2, FAR2 - 36), turn2, () => pen.text(words3, 0, 0, { size: 22 }));
    }
  }
  function pointer3(pen, { heading: now }, at, colour2, row2) {
    if (at === void 0) return;
    const turn2 = between(now, at);
    if (Math.abs(turn2) <= HALF) {
      const [x2, y2] = polar(X8, Y7, turn2, FAR2 + 13);
      if (row2) pen.shape([[x2, y2 - 12], [x2 + 10, y2], [x2, y2 + 12], [x2 - 10, y2]], { colour: colour2, fill: "tube" });
      else pen.arc(x2, y2, 9, 0, 360, { colour: colour2, fill: "tube" });
      return;
    }
    const way2 = Math.sign(turn2), x = X8 + way2 * 224, y = 168 + row2 * 30;
    for (const more of row2 ? [0, 9] : [0]) {
      pen.line([[x - way2 * (12 + more), y - 9], [x - way2 * more, y], [x - way2 * (12 + more), y + 9]], { colour: colour2 });
    }
  }
  function course5(pen, picture2) {
    pen.at(X8, Y7, picture2.lost ? 0 : between(picture2.heading, picture2.course), () => {
      const how = { colour: "green", width: 5 };
      if (!picture2.lost) {
        pen.line([[0, -86], [0, -196]], how);
        pen.shape([[0, -238], [-13, -196], [13, -196]], __spreadProps(__spreadValues({}, how), { fill: "green", width: 2 }));
        pen.line([[0, 86], [0, 128]], how);
      }
      for (const x of [-96, -48, 48, 96]) pen.arc(x, 0, 5);
      if (picture2.lost) return;
      if (picture2.aside === void 0) {
        pen.line([[-30, -74], [30, -24]], { colour: "red", width: 5 });
        pen.line([[30, -74], [-30, -24]], { colour: "red", width: 5 });
      } else pen.line([[picture2.aside * 96, -80], [picture2.aside * 96, 80]], how);
    });
    pen.line([[X8, Y7 - 20], [X8, Y7 + 24]], { width: 5 });
    pen.line([[X8 - 22, Y7 + 2], [X8 + 22, Y7 + 2]], { width: 5 });
    pen.line([[X8 - 10, Y7 + 22], [X8 + 10, Y7 + 22]], { width: 4 });
  }
  function slope2(pen, aside) {
    for (const y2 of [-96, -48, 48, 96]) pen.arc(462, 420 + y2, 5);
    pen.line([[448, 420], [476, 420]], { width: 4 });
    if (aside === void 0) {
      pen.line([[446, 396], [478, 444]], { colour: "red", width: 5 });
      pen.line([[478, 396], [446, 444]], { colour: "red", width: 5 });
      return;
    }
    const y = 420 + aside * 96;
    pen.shape([[450, y], [434, y - 10], [434, y + 10]], { colour: "green", fill: "green" });
  }

  // src/small/rmu_draw.ts
  function drawRmu(pen, picture2) {
    pen.cover(504, 688, "tube");
    if (picture2.page === "radios") drawRadios(pen, picture2);
    else if (picture2.page === "navigation") drawNavigation2(pen, picture2);
    else if (picture2.page === "engine") drawEngines2(pen, picture2);
    else drawList(pen, picture2);
    if (picture2.light < 1) pen.cover(504, 688, "black", 1 - picture2.light);
  }
  var LEFT5 = 20;
  var MIDDLE4 = 252;
  var RIGHT4 = 484;
  var TOP6 = 30;
  var SECOND2 = 284;
  var THIRD = 474;
  var FOOT4 = 654;
  var COM2 = (LEFT5 + MIDDLE4) / 2;
  var NAV2 = (MIDDLE4 + RIGHT4) / 2;
  var PLACES3 = {
    com: [COM2, 176, 104, 33],
    comName: [COM2, 230, 104, 18],
    nav: [NAV2, 176, 104, 33],
    navName: [NAV2, 230, 104, 18],
    code: [COM2, 338, 80, 33],
    mode: [COM2, 394, 104, 20],
    altitude: [COM2, 522, 104, 23],
    view: [COM2, 592, 104, 23],
    adf: [NAV2, 338, 104, 33],
    adfMode: [NAV2, 394, 70, 20]
  };
  function drawRadios(pen, picture2) {
    const { com, nav, atc, adf: adf2, tcas, test: test2, cursor: cursor2 } = picture2;
    pen.box(LEFT5, TOP6, RIGHT4 - LEFT5, FOOT4 - TOP6, { width: 4 });
    pen.line([[MIDDLE4, TOP6], [MIDDLE4, FOOT4]], { width: 4 });
    for (const y2 of [SECOND2, THIRD]) pen.line([[LEFT5, y2], [RIGHT4, y2]], { width: 4 });
    title(pen, LEFT5, TOP6, com.title, com.cross);
    title(pen, MIDDLE4, TOP6, nav.title, nav.cross);
    title(pen, LEFT5, SECOND2, "ATC/TCAS", atc.cross);
    title(pen, MIDDLE4, SECOND2, adf2.title, adf2.cross);
    if (tcas) title(pen, LEFT5, THIRD, "TCAS DSPY 1", false);
    pen.box(222, SECOND2 - 13, 16, 26, { fill: atc.ident ? "yellow" : "tube", width: 3 });
    for (const [x2, box3, name] of [[COM2, com, "com"], [NAV2, nav, "nav"]]) {
      if ((test2 == null ? void 0 : test2.box) === name) tested3(pen, x2, 100, test2.done);
      else big(pen, x2, 100, box3.active, box3.cross ? "amber" : "white");
      big(pen, x2, 176, box3.preset, box3.cross ? "amber" : "cyan");
      pen.text(box3.name, "squelch" in box3 && box3.squelch ? x2 + 26 : x2, 230, { size: 18, narrow: 0.9 });
      if (box3.squelch) pen.text("SQ", x2 - 98, 230, { size: 18, align: "left", colour: "green" });
    }
    if ((test2 == null ? void 0 : test2.box) === "code") tested3(pen, COM2, 338, test2.done);
    else big(pen, COM2, 338, atc.code, atc.cross ? "amber" : "white");
    pen.text(atc.mode, COM2, 394, { size: 24, narrow: 0.88, colour: "green" });
    pen.text(atc.ident ? "ID" : atc.flight, COM2, 440, { size: 18, narrow: 0.9, colour: atc.ident ? "yellow" : "white" });
    if ((test2 == null ? void 0 : test2.box) === "adf") tested3(pen, NAV2, 338, test2.done);
    else big(pen, NAV2, 338, adf2.active, adf2.cross ? "amber" : "white");
    pen.text(adf2.mode, NAV2, 394, { size: 24, narrow: 0.88, colour: "green" });
    if (tcas) {
      const how = { size: 26, narrow: 0.88, align: "left" };
      pen.text("ALT:", 42, 522, how);
      pen.text(tcas.altitude, 126, 522, __spreadProps(__spreadValues({}, how), { colour: "green" }));
      pen.text(tcas.view, 42, 592, __spreadProps(__spreadValues({}, how), { colour: "green" }));
    }
    if (cursor2 === "course") return;
    const [x, y, wide, high2] = PLACES3[cursor2];
    pen.box(x - wide, y - high2, wide * 2, high2 * 2, { colour: "yellow", width: 5 });
  }
  function title(pen, x, y, words3, cross) {
    const how = { size: 20, narrow: 0.88 }, long2 = Pen.long(words3, how.size, how.narrow);
    pen.box(x + 12, y - 12, long2 + 14, 24, { fill: "tube", bare: true });
    pen.text(words3, x + 19, y, __spreadProps(__spreadValues({}, how), { align: "left", colour: cross ? "magenta" : "white" }));
  }
  function big(pen, x, y, words3, colour2) {
    const colourNow = words3.includes("-") ? "amber" : colour2;
    pen.text(words3, x, y, { size: 42, narrow: words3.length > 6 ? 0.76 : 0.88, width: 5, colour: colourNow });
  }
  var tested3 = (pen, x, y, done) => pen.text(done ? "PASS" : "TEST", x, y, { size: 34, width: 4, colour: done ? "green" : "amber" });
  function drawList(pen, { title: name, items, line: line2 }) {
    const size = 25, long2 = Pen.long(name, size, 0.9);
    pen.text(name, 252, 42, { size, narrow: 0.9 });
    pen.line([[252 - long2 / 2 - 8, 64], [252 + long2 / 2 + 8, 64]]);
    if (line2) {
      pen.line([[20, 172], [484, 172]]);
      pen.box(252 - 84, 158, 168, 28, { fill: "tube", bare: true });
      pen.text(line2, 252, 172, { size: 20, narrow: 0.9 });
    }
    for (const { key, words: words3, value: value3, colour: colour2 = "white", size: high2 = 22, boxed: boxed2 } of items) {
      const right3 = key[0] === "R", y = 128 + (Number(key[1]) - 1) * 96, how = { size: 22, narrow: 0.88 };
      const rows = words3.split("\n"), first = y - (rows.length - 1) * 16.5;
      if (value3 === void 0) {
        pen.text(words3, right3 ? 484 : 20, first, __spreadProps(__spreadValues({}, how), { align: right3 ? "right" : "left" }));
        continue;
      }
      const left5 = right3 ? 276 : 20, from = words3 ? left5 + Pen.long(words3, 22, 0.88) + 12 : left5;
      pen.text(words3, left5, y, __spreadProps(__spreadValues({}, how), { align: "left" }));
      pen.text(value3, high2 > 22 ? left5 + 38 : from, y, { size: high2, narrow: 0.84, align: "left", colour: colour2 });
      if (boxed2) pen.box(left5 + 30, y - 26, 178, 52, { colour: "yellow", width: 4 });
    }
  }

  // src/small/rmu_memory.ts
  var SLOTS2 = 12;
  var Memory = class {
    constructor(side2) {
      this.page = "radios";
      this.cursor = "com";
      /** Which boxes show the radio of the other side. */
      this.cross = { com: false, nav: false, adf: false, code: false };
      this.stored = { com: [], nav: [] };
      this.adfMode = 0;
      /** The memory page: the boxed place, the first of the six places on show. */
      this.slot = 0;
      this.first = 0;
      this.dimming = false;
      this.light = 100;
      /** A held DME shows its channel as the TACAN sees it, not as a frequency. */
      this.tacan = false;
      this.manualTraffic = false;
      this.flightShown = true;
      this.trafficShown = true;
      this.clock = 0;
      /** Seconds since a key or knob was moved, since the altitudes became absolute, and that the test key is held. */
      this.idle = 0;
      this.absolute = 0;
      this.testing = 0;
      this.watch = new Watch();
      /** The engine page is up because the engine screen went dark. */
      this.automatic = false;
      /** The navigation page: the frequencies as last seen, seconds since this unit tuned them, and whether somebody else
       * has changed them since the page was opened. */
      this.tuning = {
        nav: { last: void 0, own: Infinity, foreign: false },
        adf: { last: void 0, own: Infinity, foreign: false }
      };
      /** The last mode of the transponder other than standby. */
      this.mode = 4;
      this.keys = {};
      this.held = {};
      this.outer = new Turn(1);
      this.inner = new Turn(1);
      /** The words on the shelf as last written, so that they are written once for each change. */
      this.saved = "";
      this.side = side2;
      for (const key of KEYS5) this.keys[key] = new Press();
    }
    /** The memories as words. */
    kept() {
      return JSON.stringify({ com: this.stored.com, nav: this.stored.nav, code: this.code, adf: this.adf });
    }
    /** Takes the memories from the words; what cannot be read stays empty. */
    restore(words3) {
      let all2 = {};
      try {
        all2 = Object(JSON.parse(words3 != null ? words3 : "{}"));
      } catch (e) {
      }
      const number4 = (value3, low, high2) => typeof value3 === "number" && value3 >= low && value3 <= high2 ? value3 : void 0;
      for (const [kind, low, high2] of [["com", 118, 137], ["nav", 108, 118]]) {
        const list2 = Array.isArray(all2[kind]) ? all2[kind] : [];
        list2.slice(0, SLOTS2).forEach((one, i) => {
          const mhz = number4(one, low, high2);
          if (mhz !== void 0) this.stored[kind][i] = mhz;
        });
      }
      this.code = number4(all2.code, 0, 7777);
      this.adf = number4(all2.adf, 100, 1750);
      this.saved = this.kept();
    }
    /** What the hands did since the last picture. The page key counts before the line keys. `long` are the keys that have
     * just been held for two seconds. */
    hands(now, seconds) {
      this.clock = (this.clock + seconds) % 3600;
      const order = ["PGE", ...KEYS5.filter((key) => key !== "PGE")];
      const pressed = order.filter((key) => this.keys[key].pressed(now[key]));
      const long2 = KEYS5.filter((key) => {
        var _a;
        const before = (_a = this.held[key]) != null ? _a : 0, after = now[key] > 0.5 ? before + seconds : 0;
        this.held[key] = after;
        return before < 2 && after >= 2;
      });
      const outer = this.outer.clicks(now.TUNE_OUTER), inner = this.inner.clicks(now.TUNE);
      this.idle = pressed.length || outer || inner ? 0 : this.idle + seconds;
      this.testing = now.TST > 0.5 ? this.testing + seconds : 0;
      return { pressed, long: long2, outer, inner };
    }
    /** The number of the radio that a box shows. */
    radio(box3) {
      return this.cross[box3] ? this.side === 1 ? 2 : 1 : this.side;
    }
    /** The place of a frequency among the stored ones, or -1. */
    place(kind, mhz) {
      return this.stored[kind].findIndex((one) => one !== void 0 && Math.abs(one - mhz) < 5e-4);
    }
    /** The first empty place, or -1. */
    empty(kind) {
      for (let i = 0; i < SLOTS2; i++) if (this.stored[kind][i] === void 0) return i;
      return -1;
    }
  };

  // src/small/rmu_logic.ts
  var BOXES = {
    L2: ["com", "comName"],
    R2: ["nav", "navName"],
    L3: ["code"],
    L4: ["mode"],
    L5: ["altitude"],
    L6: ["view"],
    R3: ["adf"],
    R4: ["adfMode"]
  };
  var MENU = {
    L1: "radios",
    L2: "com",
    L3: "nav",
    L4: "traffic",
    L6: "radios",
    R2: "navigation",
    R3: "engine1",
    R4: "engine2",
    R6: "setup"
  };
  var BACK = 20;
  var ABSOLUTE = 25;
  var ARRIVES = 2;
  function hands(now, memory, seconds) {
    const { pressed, long: long2, outer, inner } = memory.hands(now, seconds), orders = [];
    for (const key of pressed) orders.push(...push(key, now, memory));
    for (const key of long2) orders.push(...hold(key, now, memory));
    if (outer || inner) {
      if (memory.dimming) memory.light = clamp(memory.light + (outer + inner) * 5, 0, 100);
      else orders.push(...knobs(now, memory, outer, inner));
    }
    if (memory.idle > BACK) {
      memory.dimming = false;
      if (memory.page === "engine2") memory.page = "engine1";
      if (memory.page === "navigation") memory.cursor = "course";
    }
    automatic(now, memory);
    listen(now, memory, seconds);
    memory.watch.step(now, seconds, memory.page);
    memory.absolute = now.absolute > 0.5 ? memory.absolute + seconds : 0;
    if (memory.absolute > ABSOLUTE) {
      memory.absolute = 0;
      orders.push(...absolute(memory.side, false));
    }
    if (modeOf(now)) memory.mode = modeOf(now);
    return orders;
  }
  function automatic(now, memory) {
    const wanted = memory.side === 2 && dark(now), engines2 = memory.page === "engine1" || memory.page === "engine2";
    if (wanted && (!memory.automatic || memory.idle > BACK) && !engines2) open3(memory, "engine1");
    if (!wanted && memory.automatic && engines2) open3(memory, "radios");
    memory.automatic = wanted;
  }
  function listen(now, memory, seconds) {
    for (const kind of ["nav", "adf"]) {
      const one = memory.tuning[kind], value3 = of2(now, kind, 1), { last = value3 } = one;
      one.own += seconds;
      if (memory.page !== "navigation" || one.own <= ARRIVES) one.foreign = false;
      else if (Math.abs(value3 - last) > 5e-4) one.foreign = true;
      one.last = value3;
    }
  }
  function open3(memory, page) {
    memory.page = page;
    memory.slot = memory.first = 0;
    memory.cursor = page === "navigation" ? "course" : "com";
  }
  function push(key, now, memory) {
    if (key === "DIM") {
      memory.dimming = !memory.dimming;
      return [];
    }
    memory.dimming = false;
    if (key === "PGE") {
      open3(memory, memory.page === "radios" ? "menu" : "radios");
      return [];
    }
    if (key === "SQ") return squelch(now, memory.radio("com"));
    switch (memory.page) {
      case "radios":
        return radios(key, now, memory);
      case "menu": {
        const page = MENU[key];
        if (page) open3(memory, page);
        return [];
      }
      case "com":
      case "nav":
        return stored(key, now, memory, memory.page);
      case "navigation": {
        const field = { L1: "nav", R1: "adf", L6: "course" }[key];
        if (field) memory.cursor = field;
        return [];
      }
      case "traffic":
        if (key === "L1") return absolute(memory.side, !(now.absolute > 0.5));
        if (key === "L2") memory.manualTraffic = !memory.manualTraffic;
        break;
      case "setup":
        if (key === "L2") memory.trafficShown = !memory.trafficShown;
        if (key === "L3") memory.flightShown = !memory.flightShown;
        break;
      case "engine1":
      case "engine2":
        if (key === "L6") memory.page = memory.page === "engine1" ? "engine2" : "engine1";
        return [];
    }
    if (key === "L6") open3(memory, "radios");
    return [];
  }
  function radios(key, now, memory) {
    const { cursor: cursor2 } = memory, kind = cursor2.startsWith("nav") ? "nav" : "com";
    if (key === "L1") return swap(now, "com", memory.radio("com"));
    if (key === "R1") return swap(now, "nav", memory.radio("nav"));
    if (key === "1_2") {
      const box3 = cursor2.startsWith("adf") ? "adf" : /^(com|nav)/.test(cursor2) ? kind : "code";
      if (box3 !== "code" || modeOf(now) || !answers(now, memory)) memory.cross[box3] = !memory.cross[box3];
    }
    if (key === "STO" && /^(com|nav)/.test(cursor2)) {
      const mhz = of2(now, `${kind}Next`, memory.radio(kind)), place2 = memory.empty(kind);
      if (place2 >= 0 && memory.place(kind, mhz) < 0) memory.stored[kind][place2] = mhz;
    }
    if (key === "DME") return distance(now, memory);
    const boxes = BOXES[key];
    if (!boxes || !memory.trafficShown && (key === "L5" || key === "L6")) return [];
    const at = boxes.indexOf(cursor2);
    memory.cursor = boxes[(at + 1) % boxes.length];
    if (at < 0) return [];
    if (key === "L4" && !answers(now, memory)) return [];
    if (key === "L4") return mode2(modeOf(now) ? 0 : memory.mode);
    if (key === "L5") return absolute(memory.side, !(now.absolute > 0.5));
    if (key === "L6") return view(now, memory.side, 1);
    if (key === "R4") memory.adfMode = (memory.adfMode + 1) % 4;
    return [];
  }
  function distance(now, memory) {
    const n = memory.radio("nav"), mhz = of2(now, "nav", n);
    if (!works(now, "dme", n) || !held(now, n) && !(mhz > 0)) return [];
    memory.tacan = held(now, n) && !memory.tacan;
    return !held(now, n) ? holding2(n, mhz) : memory.tacan ? [] : holding2(n, 0);
  }
  function hold(key, now, memory) {
    if (memory.page !== "radios") return [];
    const n = memory.radio("adf");
    if (key === "STO" && memory.cursor === "code") memory.code = now.code;
    if (key === "STO" && memory.cursor === "adf") memory.adf = of2(now, "adf", n);
    if (key === "L3" && memory.code !== void 0 && answers(now, memory)) return code(memory.code);
    if (key === "R3" && memory.adf !== void 0) return adf(now, n, memory.adf);
    return [];
  }
  function knobs(now, memory, outer, inner) {
    if (memory.page === "radios") return turn(now, memory, outer, inner);
    if (memory.page === "com" || memory.page === "nav") {
      memory.slot = clamp(memory.slot + outer + inner, 0, SLOTS2 - 1);
      memory.first = memory.slot < 6 ? 0 : 6;
      return [];
    }
    if (memory.page !== "navigation") return [];
    const n = 1;
    if (memory.cursor === "nav" || memory.cursor === "adf") memory.tuning[memory.cursor].own = 0;
    if (memory.cursor === "nav") {
      return active(now, "nav", n, tuned(band2(now, "nav", n), of2(now, "nav", n), outer, inner));
    }
    if (memory.cursor === "adf") return adf(now, n, tunedAdf(of2(now, "adf", n), outer, inner));
    return there(now, "nav", n) ? course4(n, circle(Math.round(of2(now, "course", n)) + outer * 10 + inner)) : [];
  }
  function stored(key, now, memory, kind) {
    const list2 = memory.stored[kind], n = memory.radio(kind), place2 = ["L2", "L3", "L4", "R2", "R3", "R4"].indexOf(key);
    if (place2 >= 0) memory.slot = memory.first + place2;
    const boxed2 = list2[memory.slot];
    switch (key) {
      case "L1":
        return boxed2 === void 0 ? [] : active(now, kind, n, boxed2);
      case "R1":
        return kind === "com" && free(now, "com", n) ? spacing(n) : [];
      case "L5":
        memory.slot = memory.first = memory.first ? 0 : 6;
        break;
      case "L6":
        open3(memory, "radios");
        break;
      case "R5":
        list2.length = Math.max(list2.length, memory.slot);
        list2.splice(memory.slot, 0, of2(now, `${kind}Next`, n));
        list2.length = Math.min(list2.length, SLOTS2);
        break;
      case "R6":
        delete list2[memory.slot];
        break;
    }
    return [];
  }

  // src/small/rmu_picture.ts
  var VIEWS2 = ["NORMAL", "ABOVE", "BELOW"];
  var ADF_MODES = ["ADF", "ANT", "BFO", "VOICE"];
  var TESTS2 = { com: 2, nav: 20, adf: 6, code: 6 };
  var written3 = (mhz, narrow = false) => {
    const cut = Math.floor(mhz * (narrow ? 1e3 : 100) + 0.01) / (narrow ? 1e3 : 100);
    return mhz >= 100 && mhz < 1e3 ? cut.toFixed(narrow ? 3 : 2) : narrow ? "---.---" : "---.--";
  };
  var plain = (words3) => words3.toUpperCase().replace(/[^A-Z0-9 -]/g, "").slice(0, 8);
  function radio3(now, memory, kind) {
    const n = memory.radio(kind), there2 = there(now, kind, n);
    const narrow = kind === "com" && of2(now, "spacing", n) > 0.5, next = of2(now, `${kind}Next`, n);
    const place2 = memory.place(kind, next), empty = memory.empty(kind);
    const held2 = kind === "nav" && works(now, "dme", n) ? now[`hold${n}`] : 0;
    return {
      title: `${kind.toUpperCase()} ${n}`,
      cross: memory.cross[kind],
      active: there2 ? written3(of2(now, kind, n), narrow) : narrow ? "---.---" : "---.--",
      preset: there2 ? written3(next, narrow) : narrow ? "---.---" : "---.--",
      name: held2 ? `DME H ${memory.tacan ? channel2(held2) : written3(held2)}` : !there2 ? "" : place2 >= 0 ? `MEMORY ${place2 + 1}` : `TEMP ${empty < 0 ? SLOTS2 : empty + 1}`,
      squelch: kind === "com" && of2(now, "squelch", n) > 0.5
    };
  }
  function radiosOf(now, memory) {
    var _a, _b;
    const n = memory.radio("adf"), mode3 = modeOf(now), answer = answers(now, memory), { cursor: cursor2 } = memory;
    const box3 = (_b = (_a = /^(com|nav|adf)/.exec(cursor2)) == null ? void 0 : _a[0]) != null ? _b : "code";
    return {
      page: "radios",
      com: radio3(now, memory, "com"),
      nav: radio3(now, memory, "nav"),
      cursor: cursor2,
      atc: {
        cross: memory.cross.code,
        ident: answer && now.ident > 0.5,
        code: answer ? String(Math.min(7777, Math.max(0, Math.round(now.code)))).padStart(4, "0") : "----",
        mode: !answer ? "" : mode3 ? `${memory.radio("code")} ${MODES3[mode3]}` : MODES3[0],
        flight: memory.flightShown ? plain(now.flight) : ""
      },
      adf: {
        title: `ADF ${n}`,
        cross: memory.cross.adf,
        mode: ADF_MODES[memory.adfMode],
        active: there(now, "adf", n) && of2(now, "adf", n) < 1e4 ? of2(now, "adf", n).toFixed(1) : "---.-"
      },
      tcas: memory.trafficShown ? {
        altitude: now.absolute > 0.5 ? "FL" : "REL",
        view: VIEWS2[Math.min(2, Math.max(0, Math.round(now.view)))]
      } : void 0,
      /** The box under test, and whether the test is done. */
      test: memory.testing > 0 ? { box: box3, done: memory.testing >= TESTS2[box3] } : void 0
    };
  }
  var MENU2 = [
    { key: "L1", words: "RADIO PAGE" },
    { key: "L2", words: "COM MEMORY" },
    { key: "L3", words: "NAV MEMORY" },
    { key: "L4", words: "ATC/TCAS" },
    { key: "L6", words: "RETURN" },
    { key: "R2", words: "NAVIGATION" },
    { key: "R3", words: "ENGINE PG1" },
    { key: "R4", words: "ENGINE PG2" },
    { key: "R6", words: "SETUP" }
  ];
  function memories(now, memory, kind) {
    const n = memory.radio(kind), narrow = kind === "com" && of2(now, "spacing", n) > 0.5;
    const places = ["L2", "L3", "L4", "R2", "R3", "R4"].map((key, i) => {
      const slot = memory.first + i, mhz = memory.stored[kind][slot];
      return {
        key,
        words: String(slot + 1),
        value: mhz === void 0 ? "" : written3(mhz, narrow),
        size: 30,
        colour: "cyan",
        boxed: slot === memory.slot
      };
    });
    const there2 = there(now, kind, n);
    return [
      { key: "L1", words: "", value: there2 ? written3(of2(now, kind, n), narrow) : "---.--", size: 36, colour: "white" },
      ...kind === "com" ? [{ key: "R1", words: "BANDWIDTH\nSELECT" }] : [],
      ...places,
      { key: "L5", words: "MORE" },
      { key: "L6", words: "RETURN" },
      { key: "R5", words: "INSERT" },
      { key: "R6", words: "DELETE" }
    ];
  }
  function pictureOf(now, memory) {
    const { page } = memory;
    const list2 = (title2, items, line2 = "") => ({ page: "list", title: title2, items, line: line2 });
    switch (page) {
      case "radios":
        return radiosOf(now, memory);
      case "navigation":
        return navigationOf(now, memory);
      case "engine1":
      case "engine2":
        return enginesOf(now, page === "engine1" ? 1 : 2, memory.watch, memory.clock);
      case "menu":
        return list2(`SYSTEM ${memory.side} PAGE MENU`, MENU2);
      case "com":
      case "nav": {
        const n = memory.radio(page), narrow = of2(now, "spacing", n) > 0.5 ? "NARROW" : "WIDE";
        return list2(page === "com" ? `COM ${n} ${narrow}` : `NAV ${n}`, memories(now, memory, page), "MEMORIES");
      }
      case "traffic":
        return list2("ATC/TCAS CONTROL", [
          { key: "L1", words: "INTRUDER ALTITUDE:", value: now.absolute > 0.5 ? "FL" : "REL", colour: "green" },
          { key: "L2", words: "TA DISPLAY:", value: memory.manualTraffic ? "MANUAL" : "AUTO", colour: "green" },
          { key: "L3", words: "FLIGHT ID:", value: plain(now.flight), colour: "green" },
          {
            key: "L5",
            words: `ATC ALTITUDE ${memory.radio("code")}:`,
            colour: "green",
            value: String(Math.min(99999, Math.max(-2e3, Math.round(now.altitude / 10) * 10)))
          },
          { key: "L6", words: "RETURN TO\nRADIOS" }
        ]);
      case "setup":
        return list2("RMU SETUP", [
          { key: "L2", words: "TCAS DISPLAY:", value: memory.trafficShown ? "ENABLED" : "DISABLED", colour: "green" },
          { key: "L3", words: "ATC FLIGHT ID:", value: memory.flightShown ? "ENABLED" : "DISABLED", colour: "green" },
          { key: "L6", words: "RETURN TO\nRADIOS" }
        ]);
    }
  }

  // src/small/rmu.ts
  function rmu(side2, shelf = simShelf(`DO328_RMU_MEMORY_${side2 === 2 ? 2 : 1}`)) {
    const fresh = (of3) => {
      const memory = new Memory(of3);
      memory.restore(shelf.read());
      return memory;
    };
    return display({
      width: 504,
      height: 688,
      rate: 15,
      sources: sourcesOf(side2),
      samples: SAMPLES4,
      power: [side2 === 2 ? "BUS_2:REAR_U1 ESS:A24" : "BUS_1:A07 ESS:A23", "supply"],
      start: () => fresh(side2 === 2 ? 2 : 1),
      step(now, memory, seconds) {
        if (failed(now.broken)) {
          Object.assign(memory, fresh(memory.side));
          return __spreadProps(__spreadValues({}, pictureOf(now, memory)), { light: 0, send: [] });
        }
        const send = hands(now, memory, seconds);
        const words3 = memory.kept();
        if (words3 !== memory.saved) shelf.write(memory.saved = words3);
        return __spreadProps(__spreadValues({}, pictureOf(now, memory)), { light: 0.15 + 0.85 * memory.light / 100, send });
      },
      draw: drawRmu
    });
  }

  // src/small/standby_draw.ts
  var MIDDLE5 = 240;
  var BALL2 = 160;
  var DEGREE3 = 5.4;
  var SCALE = [
    [10, 13, 6],
    [20, 13, 6],
    [30, 25, 10],
    [60, 22, 10],
    [90, 22, 10]
  ];
  function drawStandby(pen, { up, turn: turn2, flag }) {
    const round2 = Array.from({ length: 72 }, (_, i) => polar(MIDDLE5, MIDDLE5, i * 5, BALL2));
    pen.inside(round2, () => {
      pen.cover(480, 480, "sky");
      pen.cover(480, 480, "cyan", 0.42);
      pen.at(MIDDLE5, MIDDLE5, turn2, () => {
        ball(pen, up);
        pointer4(pen);
      });
    });
    pen.arc(MIDDLE5, MIDDLE5, BALL2 + 1, 0, 360, { colour: "dark", width: 3 });
    for (const [angle2, long2, width] of SCALE) {
      for (const at of [-angle2, angle2]) {
        pen.line([polar(MIDDLE5, MIDDLE5, at, BALL2 + 9), polar(MIDDLE5, MIDDLE5, at, BALL2 + 9 + long2)], { width });
      }
    }
    pen.shape([[MIDDLE5, 80], [MIDDLE5 - 15, 44], [MIDDLE5 + 15, 44]], { fill: "white", bare: true });
    if (flag) warning(pen);
  }
  function ball(pen, up) {
    const down3 = (pitch) => (up - pitch) * DEGREE3;
    pen.box(-BALL2 * 2, down3(0), BALL2 * 4, 1e3, { fill: "ground", bare: true });
    pen.line([[-BALL2 * 2, down3(0)], [BALL2 * 2, down3(0)]], { width: 7 });
    for (const pitch of marks(-85, 85, 5)) {
      const y = down3(pitch), colour2 = pitch > 0 ? "black" : "white";
      if (!pitch || Math.abs(y) > BALL2 + 12) continue;
      const half2 = pitch % 10 ? 18 : 48;
      pen.line([[-half2, y], [half2, y]], { colour: colour2, width: 3.5 });
      if (pitch % 10) continue;
      for (const x of [-72, 72]) pen.text(Math.abs(pitch), x, y, { size: 18, colour: colour2, width: 3.5 });
    }
  }
  function pointer4(pen) {
    pen.shape([[0, -BALL2], [-22, -BALL2 + 40], [22, -BALL2 + 40]], { fill: "black", bare: true });
    pen.shape([[0, -BALL2 + 5], [-14, -BALL2 + 34], [14, -BALL2 + 34]], { fill: "white", bare: true });
  }
  function warning(pen) {
    pen.at(402, 192, 10, () => {
      pen.shape(
        [[-5, -52], [7, -52], [16, 12], [16, 40], [8, 50], [-8, 50], [-16, 40], [-16, 12]],
        { fill: "red", bare: true }
      );
      pen.at(0, 6, 90, () => pen.text("OFF", 0, 0, { size: 15, colour: "black", width: 3 }));
    });
  }

  // src/small/standby.ts
  var sources7 = {
    pitch: ["PLANE PITCH DEGREES", "degrees"],
    bank: ["PLANE BANK DEGREES", "degrees"],
    caged: ["ATTITUDE CAGE", "bool"],
    power: ["EMERG:A01", "supply"]
  };
  var level = { pitch: 0, bank: 0, caged: 0, power: 1 };
  var RUN_DOWN = 180;
  var RUN_UP = 20;
  var FALLEN = { up: -12, turn: 38 };
  function standby(_side) {
    return display({
      width: 480,
      height: 480,
      rate: 20,
      sources: sources7,
      dimmer: "L:DO328_DIM_STBY",
      // no `power` of its own: a painted ball is seen without it too
      samples: {
        level,
        banked: __spreadProps(__spreadValues({}, level), { pitch: -8, bank: -25 }),
        descent: __spreadProps(__spreadValues({}, level), { pitch: 12, bank: 10 }),
        caged: __spreadProps(__spreadValues({}, level), { pitch: -5, bank: 15, caged: 1 })
      },
      start: () => ({ spin: void 0 }),
      step(now, memory, seconds) {
        var _a;
        const powered2 = now.power > 0.5, caged = now.caged > 0.5;
        (_a = memory.spin) != null ? _a : memory.spin = powered2 ? 1 : 0;
        memory.spin = clamp(memory.spin + (powered2 ? seconds / RUN_UP : -seconds / RUN_DOWN), 0, 1);
        const up = caged ? 0 : clamp(0 - now.pitch, -90, 90), turn2 = caged ? 0 : clamp(now.bank, -180, 180);
        const fall = caged ? 0 : clamp(1 - memory.spin * 2, 0, 1);
        return {
          up: up + (FALLEN.up - up) * fall,
          turn: turn2 + (FALLEN.turn - turn2) * fall,
          flag: caged || !powered2 || memory.spin < 0.9
        };
      },
      draw: drawStandby
    });
  }

  // src/small/volts.ts
  var sources8 = {
    first: ["L:DO328_DC_MAIN_1_VOLTS", "number"],
    second: ["L:DO328_DC_MAIN_2_VOLTS", "number"]
  };
  function volts2(_side) {
    return display({
      width: 720,
      height: 140,
      rate: 2,
      sources: sources8,
      power: ["MAIN_1 MAIN_2", "supply"],
      samples: { flight: { first: 28.02, second: 27.96 }, battery: { first: 24.4, second: 24.4 } },
      start: () => ({}),
      step: (now) => ({ windows: [now.first, now.second].map((one) => clamp(one, 0, 99.9).toFixed(1).padStart(4)) }),
      draw(pen, { windows }) {
        pen.cover(720, 140, "white", 0.62);
        pen.cover(720, 140, "green", 0.16);
        windows.forEach((words3, i) => figures3(pen, words3, 92 + i * 364, 70, { wide: 46, high: 88, pitch: 84, thick: 13, colour: "black", lean: 9 }));
        pen.box(352, 0, 16, 140, { fill: "black", bare: true });
      }
    });
  }

  // src/displays.ts
  var TOGETHER = { altimeter, clearance, clock, eicas, landing, mfd, pfd, rmu, standby, volts: volts2 };

  // src/kit/mirror.ts
  var WAIT2 = 5;
  var Mirror = class {
    constructor(url, open4) {
      this.tried = -Infinity;
      this.sent = "";
      this.url = url;
      this.open = open4;
    }
    /** `now` in seconds. */
    show(words3, now) {
      if (!this.socket || this.socket.readyState > 1) {
        if (now - this.tried < WAIT2) return;
        [this.tried, this.sent] = [now, ""];
        try {
          this.socket = this.open(this.url);
        } catch (e) {
          this.socket = void 0;
          return;
        }
      }
      if (this.socket.readyState !== 1 || words3 === this.sent) return;
      this.socket.send(words3);
      this.sent = words3;
    }
  };

  // src/kit/saved.ts
  var SAVED = [
    "AILERON_TRIM_RESET_GUARD",
    "AIR_AVIONIC_FAN",
    "AIR_BLEED_APU",
    "AIR_CABIN",
    "AIR_COCKPIT",
    "AIR_EFIS_FAN",
    "AIR_FLOW_MODE",
    "AIR_PACK_LH",
    "AIR_PACK_RH",
    "AIR_RECIRC",
    "AIR_TEMP_CABIN",
    "AIR_TEMP_COCKPIT",
    "AIR_XBLEED",
    "ANNUNCIATOR_BRIGHTNESS",
    "ANTI_SKID",
    "APU_MASTER",
    "ARM_REST_L_LEFT",
    "ARM_REST_L_RIGHT",
    "ARM_REST_R_LEFT",
    "ARM_REST_R_RIGHT",
    "BREAKER_A01",
    "BREAKER_A02",
    "BREAKER_A03",
    "BREAKER_A04",
    "BREAKER_A05",
    "BREAKER_A06",
    "BREAKER_A07",
    "BREAKER_A08",
    "BREAKER_A09",
    "BREAKER_A10",
    "BREAKER_A11",
    "BREAKER_A12",
    "BREAKER_A13",
    "BREAKER_A14",
    "BREAKER_A15",
    "BREAKER_A16",
    "BREAKER_A17",
    "BREAKER_A18",
    "BREAKER_A19",
    "BREAKER_A20",
    "BREAKER_A21",
    "BREAKER_A22",
    "BREAKER_A23",
    "BREAKER_A24",
    "BREAKER_A25",
    "BREAKER_A27",
    "BREAKER_A28",
    "BREAKER_B01",
    "BREAKER_B02",
    "BREAKER_B03",
    "BREAKER_B04",
    "BREAKER_B05",
    "BREAKER_B06",
    "BREAKER_B07",
    "BREAKER_B09",
    "BREAKER_B10",
    "BREAKER_B11",
    "BREAKER_B12",
    "BREAKER_B14",
    "BREAKER_B18",
    "BREAKER_B19",
    "BREAKER_B20",
    "BREAKER_B21",
    "BREAKER_B22",
    "BREAKER_B23",
    "BREAKER_B25",
    "BREAKER_B26",
    "BREAKER_B27",
    "BREAKER_B28",
    "BREAKER_C01",
    "BREAKER_C02",
    "BREAKER_C03",
    "BREAKER_C04",
    "BREAKER_C05",
    "BREAKER_C06",
    "BREAKER_C07",
    "BREAKER_C08",
    "BREAKER_C09",
    "BREAKER_C10",
    "BREAKER_C11",
    "BREAKER_C13",
    "BREAKER_C14",
    "BREAKER_C15",
    "BREAKER_C16",
    "BREAKER_C17",
    "BREAKER_C18",
    "BREAKER_C19",
    "BREAKER_C20",
    "BREAKER_C21",
    "BREAKER_C22",
    "BREAKER_C23",
    "BREAKER_C24",
    "BREAKER_C25",
    "BREAKER_C26",
    "BREAKER_C27",
    "BREAKER_C28",
    "BREAKER_D01",
    "BREAKER_D02",
    "BREAKER_D03",
    "BREAKER_D05",
    "BREAKER_D06",
    "BREAKER_D07",
    "BREAKER_D08",
    "BREAKER_D09",
    "BREAKER_D10",
    "BREAKER_D11",
    "BREAKER_D12",
    "BREAKER_D13",
    "BREAKER_D14",
    "BREAKER_D15",
    "BREAKER_D16",
    "BREAKER_D17",
    "BREAKER_D18",
    "BREAKER_D19",
    "BREAKER_D20",
    "BREAKER_D21",
    "BREAKER_D22",
    "BREAKER_D23",
    "BREAKER_D24",
    "BREAKER_D25",
    "BREAKER_D26",
    "BREAKER_D27",
    "BREAKER_D28",
    "BREAKER_E01",
    "BREAKER_E02",
    "BREAKER_E03",
    "BREAKER_E04",
    "BREAKER_E05",
    "BREAKER_E06",
    "BREAKER_E07",
    "BREAKER_E08",
    "BREAKER_E09",
    "BREAKER_E10",
    "BREAKER_E11",
    "BREAKER_E12",
    "BREAKER_E13",
    "BREAKER_E14",
    "BREAKER_E15",
    "BREAKER_E16",
    "BREAKER_E17",
    "BREAKER_E18",
    "BREAKER_E19",
    "BREAKER_E20",
    "BREAKER_E21",
    "BREAKER_E22",
    "BREAKER_E23",
    "BREAKER_E24",
    "BREAKER_E25",
    "BREAKER_E27",
    "BREAKER_E28",
    "BREAKER_REAR_S1",
    "BREAKER_REAR_S2",
    "BREAKER_REAR_S5",
    "BREAKER_REAR_S7",
    "BREAKER_REAR_T1",
    "BREAKER_REAR_T2",
    "BREAKER_REAR_T5",
    "BREAKER_REAR_T6",
    "BREAKER_REAR_U1",
    "BREAKER_REAR_U2",
    "BREAKER_REAR_U3",
    "BREAKER_REAR_U5",
    "BREAKER_REAR_V1",
    "BREAKER_REAR_V2",
    "BREAKER_REAR_V3",
    "BREAKER_REAR_V4",
    "BREAKER_REAR_V5",
    "BREAKER_REAR_V7",
    "BREAKER_REAR_V8",
    "BREAKER_REAR_W1",
    "BREAKER_REAR_W3",
    "BREAKER_REAR_W5",
    "BREAKER_REAR_W6",
    "BREAKER_REAR_W7",
    "BREAKER_REAR_W8",
    "BREAKER_REAR_X1",
    "BREAKER_REAR_X2",
    "BREAKER_REAR_X3",
    "BREAKER_REAR_X4",
    "BREAKER_REAR_X5",
    "BREAKER_REAR_X6",
    "BREAKER_REAR_Y1",
    "BREAKER_REAR_Y2",
    "BREAKER_REAR_Y3",
    "BREAKER_REAR_Y4",
    "BREAKER_REAR_Y5",
    "BREAKER_REAR_Y6",
    "BREAKER_REAR_Z1",
    "BREAKER_REAR_Z2",
    "BREAKER_REAR_Z4",
    "BREAKER_REAR_Z6",
    "BREAKER_REAR_Z8",
    "BREAKER_WALL_L_F1",
    "BREAKER_WALL_L_F2",
    "BREAKER_WALL_L_F5",
    "BREAKER_WALL_L_F6",
    "BREAKER_WALL_L_F7",
    "BREAKER_WALL_L_G6",
    "BREAKER_WALL_L_G9",
    "BREAKER_WALL_L_I1",
    "BREAKER_WALL_L_I2",
    "BREAKER_WALL_L_K1",
    "BREAKER_WALL_L_K2",
    "BREAKER_WALL_L_K3",
    "BREAKER_WALL_L_K4",
    "BREAKER_WALL_L_K5",
    "BREAKER_WALL_L_K6",
    "BREAKER_WALL_L_K7",
    "BREAKER_WALL_L_K8",
    "BREAKER_WALL_L_K9",
    "BREAKER_WALL_L_L1",
    "BREAKER_WALL_L_L2",
    "BREAKER_WALL_L_L3",
    "BREAKER_WALL_L_L5",
    "BREAKER_WALL_R_M7",
    "BREAKER_WALL_R_M9",
    "BREAKER_WALL_R_N1",
    "BREAKER_WALL_R_N2",
    "BREAKER_WALL_R_N3",
    "BREAKER_WALL_R_N5",
    "BREAKER_WALL_R_N8",
    "BREAKER_WALL_R_N9",
    "BREAKER_WALL_R_O2",
    "BREAKER_WALL_R_O4",
    "BREAKER_WALL_R_P1",
    "BREAKER_WALL_R_P2",
    "BREAKER_WALL_R_P3",
    "BREAKER_WALL_R_P5",
    "BREAKER_WALL_R_Q1",
    "BREAKER_WALL_R_Q3",
    "BREAKER_WALL_R_Q4",
    "BREAKER_WALL_R_Q5",
    "BREAKER_WALL_R_Q6",
    "BREAKER_WALL_R_Q7",
    "BREAKER_WALL_R_Q9",
    "BREAKER_WALL_R_R1",
    "BREAKER_WALL_R_R2",
    "BREAKER_WALL_R_R3",
    "BREAKER_WALL_R_R4",
    "BREAKER_WALL_R_R5",
    "BREAKER_WALL_R_R6",
    "BREAKER_WALL_R_R7",
    "BREAKER_WALL_R_R8",
    "BREAKER_WALL_R_R9",
    "COLD_CROSS",
    "COM1_HOT",
    "DIM_EFIS1",
    "DIM_EFIS1_INNER",
    "DIM_EFIS2",
    "DIM_EFIS2_INNER",
    "DIM_EICAS",
    "DIM_STBY",
    "ECU_LH",
    "ECU_RH",
    "ELEC_AC_TIE",
    "ELEC_ALT_LH",
    "ELEC_ALT_RH",
    "ELEC_DC_TIE",
    "ELEC_GEN_APU",
    "ELEC_INV_1",
    "ELEC_INV_2",
    "ELEC_NON_ESS_1",
    "ELEC_NON_ESS_2",
    "ELEC_TRU",
    "ELEC_TRU_GUARD",
    "ELEVATOR_TRIM_RESET_GUARD",
    "EMERGENCY_LIGHTS",
    "ENGINE_TRIM_LH",
    "ENGINE_TRIM_RH",
    "FEATHER_AUTO",
    "FEATHER_LH_GUARD",
    "FEATHER_RH_GUARD",
    "FIRE_APU_GUARD",
    "FIRE_LH_GUARD",
    "FIRE_RH_GUARD",
    "FLAPS_OVERRIDE",
    "FMS1_BRT",
    "FUEL_ELPMP_AUTO_LH",
    "FUEL_ELPMP_AUTO_RH",
    "FUEL_ELPMP_LH",
    "FUEL_ELPMP_RH",
    "FUEL_JETPMP_LH",
    "FUEL_JETPMP_RH",
    "FUEL_XFEED",
    "GEAR_LOCK_RELEASE",
    "GS_CNCL_L",
    "GS_CNCL_R",
    "HEADPHONE_L",
    "HEADPHONE_R",
    "HYD_MAIN",
    "HYD_STBY_PUMP",
    "HYD_VALVE",
    "HYD_VALVE_GUARD",
    "ICE_BLEED_LH",
    "ICE_BLEED_RH",
    "ICE_HORNS_LH",
    "ICE_HORNS_RH",
    "ID_VOICE_L",
    "ID_VOICE_R",
    "MARKER_L",
    "MARKER_MUTE_L",
    "MARKER_MUTE_R",
    "MARKER_R",
    "MIC_MASK_L",
    "MIC_MASK_R",
    "NWS",
    "OXY_DROP_OUT",
    "OXY_DROP_OUT_GUARD",
    "OXY_PAX_SUPPLY",
    "OXY_PAX_SUPPLY_GUARD",
    "PRESS_AUTO_MAN",
    "PRESS_CAB_DUMP_GUARD",
    "PROP_OVERSPEED_TEST_GUARD",
    "RUDDER_LIMIT",
    "SIDETONE_L",
    "SIDETONE_R",
    "SIGN_NO_SMOKING",
    "SIGN_SEAT_BELT",
    "SOURCE_ADC",
    "SOURCE_ATT_HDG",
    "SOURCE_DAU",
    "SOURCE_MFD1",
    "SOURCE_MFD2",
    "SOURCE_SG",
    "SPEAKER_L",
    "SPEAKER_R",
    "STICK_PUSHER",
    "TEST_COVER_L",
    "TEST_COVER_R",
    "VOL_ADF1_L",
    "VOL_ADF1_R",
    "VOL_ADF2_L",
    "VOL_ADF2_R",
    "VOL_AUX_L",
    "VOL_AUX_R",
    "VOL_DME_L",
    "VOL_DME_R",
    "VOL_HF_L",
    "VOL_HF_R",
    "VOL_INT_L",
    "VOL_INT_R",
    "VOL_MLS_L",
    "VOL_MLS_R",
    "VOL_NAV1_L",
    "VOL_NAV1_R",
    "VOL_NAV2_L",
    "VOL_NAV2_R",
    "VOL_VHF1_L",
    "VOL_VHF1_R",
    "VOL_VHF2_L",
    "VOL_VHF2_R",
    "WIPER_LH",
    "WIPER_RH"
  ];
  var SWITCHED = [
    { variable: "A:LIGHT NAV", event: "NAV_LIGHTS_SET" },
    { variable: "A:LIGHT BEACON", event: "BEACON_LIGHTS_SET" },
    { variable: "A:LIGHT STROBE", event: "STROBES_SET" },
    { variable: "A:LIGHT TAXI", event: "TAXI_LIGHTS_SET" },
    { variable: "A:LIGHT WING", event: "WING_LIGHTS_SET" },
    { variable: "A:LIGHT LOGO", event: "LOGO_LIGHTS_SET" },
    { variable: "A:ELECTRICAL MASTER BATTERY:1", event: "TOGGLE_MASTER_BATTERY", index: 1 },
    { variable: "A:ELECTRICAL MASTER BATTERY:2", event: "TOGGLE_MASTER_BATTERY", index: 2 },
    { variable: "A:ELECTRICAL GENERATOR SWITCH:1" },
    { variable: "A:ELECTRICAL GENERATOR SWITCH:2" }
  ];
  var TANKS2 = [1, 2, 3, 4, 5, 6].map((n) => "A:FUELSYSTEM TANK QUANTITY:" + n);
  var FAULTS2 = [
    "GEN_LH",
    "GEN_RH",
    "GCU_LH",
    "GCU_RH",
    "GEN_HOT_LH",
    "GEN_HOT_RH",
    "BAT_1",
    "BAT_2",
    "BAT_HOT_1",
    "BAT_HOT_2",
    "ALT_LH",
    "ALT_RH",
    "INV_1",
    "INV_2",
    "TRU",
    "SHORT_MAIN_1",
    "SHORT_MAIN_2",
    "SHORT_BUS_1",
    "SHORT_BUS_2",
    "SHORT_ESS",
    "ESS_FEED",
    "DC_TIE",
    "HYD_MAIN_PUMP",
    "HYD_STBY_PUMP",
    "HYD_REGULATOR",
    "HYD_SENSOR",
    "HYD_LEAK",
    "HYD_AUX_LEAK",
    "HYD_PRIO_VALVE",
    "HYD_PRIO_CLOSES",
    "PROXI_A",
    "PROXI_B",
    "PROXI_C",
    "PROXI_LOCK",
    "PROXI_WOW",
    "PROXI_BYPASS",
    "PSEU",
    "WOW_1",
    "WOW_2",
    "GEAR_VALVE",
    "GEAR_UPLOCK",
    "FLAP_JAM",
    "FLAP_CTRL",
    "ANTI_SKID",
    "NWS",
    "NWS_BYPASS",
    "NWS_PWR_UP",
    "BRAKE_PROBE_1",
    "BRAKE_PROBE_2",
    "BRAKE_PROBE_3",
    "BRAKE_PROBE_4",
    "PARK_BRAKE_LEAK",
    "ENG_FLAMEOUT_LH",
    "ENG_FLAMEOUT_RH",
    "ENG_HOT_START_LH",
    "ENG_HOT_START_RH",
    "ENG_HUNG_START_LH",
    "ENG_HUNG_START_RH",
    "ECU_LH",
    "ECU_RH",
    "ENG_OIL_LH",
    "ENG_OIL_RH",
    "PROP_FEATHER_LH",
    "PROP_FEATHER_RH",
    "PROP_LEVER_LH",
    "PROP_LEVER_RH",
    "PROP_FEATHERS_LH",
    "PROP_FEATHERS_RH",
    "ENG_SURGE_LH",
    "ENG_SURGE_RH",
    "PROP_OIL_LH",
    "PROP_OIL_RH",
    "PROP_OVERSPEED_LH",
    "PROP_OVERSPEED_RH",
    "PROP_LOW_PITCH_LH",
    "PROP_LOW_PITCH_RH",
    "JETPMP_LH",
    "JETPMP_RH",
    "ELPMP_LH",
    "ELPMP_RH",
    "ELPMP_AUTO_LH",
    "ELPMP_AUTO_RH",
    "FUEL_TRANSFER_LH",
    "FUEL_TRANSFER_RH",
    "FUEL_QTY_LH",
    "FUEL_QTY_RH",
    "FUEL_SENSOR_LH",
    "FUEL_SENSOR_RH",
    "FUEL_LOW_LH",
    "FUEL_LOW_RH",
    "FUEL_SOV_LH",
    "FUEL_SOV_RH",
    "FUEL_XFEED",
    "ELPMP_ON_LH",
    "ELPMP_ON_RH",
    "JETPMP_ON_LH",
    "JETPMP_ON_RH",
    "FUEL_LEAK_WING_LH",
    "FUEL_LEAK_WING_RH",
    "FUEL_LEAK_ENG_LH",
    "FUEL_LEAK_ENG_RH",
    "FUEL_CONTAMIN_LH",
    "FUEL_CONTAMIN_RH",
    "FUEL_FILTER_LH",
    "FUEL_FILTER_RH",
    "FUEL_LP_FILTER_LH",
    "FUEL_LP_FILTER_RH",
    "BLEED_HP_LH",
    "BLEED_HP_RH",
    "BLEED_SOV_LH",
    "BLEED_SOV_RH",
    "BLEED_REG_LH",
    "BLEED_REG_RH",
    "BLEED_LEAK_LH",
    "BLEED_LEAK_RH",
    "BLEED_CROSS",
    "PACK_LH",
    "PACK_RH",
    "FAN_EFIS",
    "FAN_AVIONIC",
    "CPCS_AUTO",
    "OUTFLOW_REAR",
    "OUTFLOW_FRONT",
    "HULL",
    "BOOT_WING",
    "BOOT_INTAKE_LH",
    "BOOT_INTAKE_RH",
    "HEAT_PROP_LH",
    "HEAT_PROP_RH",
    "HEAT_HORN_LH",
    "HEAT_HORN_RH",
    "HEAT_WINDSHIELD_LH",
    "HEAT_WINDSHIELD_RH",
    "HEAT_PITOT_LH",
    "HEAT_PITOT_RH",
    "HEAT_PITOT_STBY",
    "ICE_DETECTOR",
    "OXYGEN_LEAK",
    "MASK_SWITCH",
    "GPWS",
    "TCAS",
    "FGC",
    "FGC_DATA",
    "AP_SERVO_AIL",
    "AP_SERVO_ELEV",
    "YD_SERVO",
    "RUDDER_LIMIT",
    "RUDDER_LIMIT_STUCK",
    "DOOR_SWITCH",
    "APU_OIL",
    "APU_OVERSPEED",
    "APU_HOT_START",
    "APU_NO_LIGHT",
    "APU_FIRE",
    "FIRE_ENG_LH",
    "FIRE_ENG_RH",
    "FIRE_SHORT_LH",
    "FIRE_SHORT_RH",
    "FIRE_SHORT_APU",
    "FIRE_OPEN_LH",
    "FIRE_OPEN_RH",
    "FIRE_OPEN_APU",
    "BOTTLE_LH_1",
    "BOTTLE_LH_2",
    "BOTTLE_RH_1",
    "BOTTLE_RH_2",
    "BOTTLE_APU",
    "FUEL_SOV_APU",
    "GEN_APU",
    "GEN_APU_HOT",
    "BLEED_SOV_APU",
    "BLEED_LEAK_APU",
    "SMOKE_LAV",
    "SMOKE_CARGO",
    "FIRE_LAV",
    "FIRE_CARGO",
    "SMOKE_LAV_DET",
    "SMOKE_CARGO_DET",
    "ADC_1",
    "ADC_2",
    "PITOT_LH",
    "PITOT_RH",
    "PITOT_STBY",
    "STATIC_LH",
    "STATIC_RH",
    "STATIC_STBY",
    "ADC_WRONG_1",
    "ADC_WRONG_2",
    "AHRS_1",
    "AHRS_2",
    "AHRS_WRONG_1",
    "AHRS_WRONG_2",
    "RAD_ALT_1",
    "RAD_ALT_2",
    "RAD_ALT_WRONG_1",
    "RAD_ALT_WRONG_2",
    "NAV_WRONG_1",
    "NAV_WRONG_2",
    "DAU_1A",
    "DAU_1B",
    "DAU_2A",
    "DAU_2B",
    "DAU_DIFF_ENG_LH",
    "DAU_DIFF_ENG_RH",
    "DAU_DIFF_FUEL_LH",
    "DAU_DIFF_FUEL_RH",
    "DAU_DIFF_TRIM",
    "DAU_DIFF_AIR",
    "TAT_PROBE_1",
    "TAT_PROBE_2",
    "WXR",
    "IAC_1",
    "IAC_2",
    "SG_1",
    "SG_2",
    "FWC_1",
    "FWC_2",
    "FWC_DIFF",
    "DISP_CTRL_1",
    "DISP_CTRL_2",
    "REV_CTRL",
    "JAM_AILERON",
    "JAM_ELEVATOR",
    "JAM_RUDDER",
    "TRIM_AILERON",
    "TRIM_ELEVATOR",
    "TRIM_RUDDER",
    "TRIM_ELEV_ASYM",
    "TRIM_SPEED",
    "SPOILER_RUN_LH",
    "SPOILER_RUN_RH",
    "SPOILER_JAM_LH",
    "SPOILER_JAM_RH",
    "AOA_LH",
    "AOA_RH",
    "SHAKER_LH",
    "SHAKER_RH",
    "PUSHER",
    "PUSHER_RESET",
    "PUSHER_ICE",
    "AOA_DIFF",
    "COM_1",
    "COM_2",
    "NAV_1",
    "NAV_2",
    "ADF_1",
    "ADF_2",
    "DME_1",
    "DME_2",
    "ATC_1",
    "ATC_2",
    "RMU_1",
    "RMU_2",
    "AUDIO_1",
    "AUDIO_2"
  ];

  // src/kit/state.ts
  var SETTLE = 8;
  var VERSION = 1;
  var gone2 = (value3) => value3 === 1 || value3 === 2;
  var KEPT = [
    ...SAVED.map((name) => ["L:DO328_" + name, "number"]),
    ...SWITCHED.map((one) => [one.variable, "bool"]),
    ...TANKS2.map((name) => [name, "gallons"])
  ];
  var Keeper = class {
    constructor(sim, shelf = simShelf) {
      this.restored = false;
      this.saved = "";
      this.sim = sim;
      this.shelf = shelf;
    }
    number(name, unit2 = "number") {
      return Number(this.sim.read(name, unit2)) || 0;
    }
    /** Whether the player wants failed parts to stay failed. */
    failures() {
      return this.number("L:DO328_STATE_FAILURES") > 0.5;
    }
    /** Once a second is often enough. */
    step() {
      var _a;
      if (!this.sim.flying()) return;
      const time = this.number("E:SIMULATION TIME", "seconds");
      (_a = this.began) != null ? _a : this.began = time;
      const forget = this.number("L:DO328_STATE_FORGET") > 0.5, off = this.number("L:DO328_STATE_OFF") > 0.5;
      if (!forget && (off || time - this.began < SETTLE)) return;
      const shelf = this.shelf("DO328_STATE:" + (String(this.sim.read("A:LIVERY NAME", "string") || "") || "default"));
      if (forget) {
        if (this.saved !== "forgotten") shelf.write("");
        this.saved = "forgotten";
        return;
      }
      if (!this.restored) {
        this.restored = true;
        const cold = this.number("SIM ON GROUND", "bool") > 0.5 && [1, 2].every((n) => this.number("GENERAL ENG COMBUSTION:" + n, "bool") < 0.5);
        if (cold) {
          this.restore(shelf.read());
          return;
        }
      }
      const values = {};
      for (const [name, unit2] of KEPT) values[name] = this.number(name, unit2);
      if (this.failures()) for (const name of FAULTS2) {
        const value3 = this.number("L:DO328_FAIL_" + name);
        if (gone2(value3)) values["L:DO328_FAIL_" + name] = value3;
      }
      const words3 = JSON.stringify({ version: VERSION, values });
      if (words3 !== this.saved) shelf.write(this.saved = words3);
    }
    /** Puts back what the words hold; what cannot be read stays as it is. */
    restore(words3) {
      let all2 = {};
      try {
        const record = Object(JSON.parse(words3 || "{}"));
        if (record.version === VERSION) all2 = Object(record.values);
      } catch (e) {
      }
      const differs = (name, unit2) => {
        const value3 = all2[name];
        return typeof value3 === "number" && Number.isFinite(value3) && value3 !== this.number(name, unit2) ? value3 : void 0;
      };
      for (const name of SAVED) {
        const value3 = differs("L:DO328_" + name, "number");
        if (value3 !== void 0) this.sim.write("L:DO328_" + name, value3);
      }
      if (this.failures()) for (const name of FAULTS2) {
        const value3 = all2["L:DO328_FAIL_" + name];
        if (gone2(value3)) this.sim.write("L:DO328_FAIL_" + name, value3);
      }
      for (const name of TANKS2) {
        const value3 = differs(name, "gallons");
        if (value3 !== void 0) this.sim.write(name, value3, "gallons");
      }
      for (const { variable, event, index } of SWITCHED) {
        const value3 = differs(variable, "bool");
        if (value3 !== void 0) this.sim.write(event ? "K:" + event : variable, event ? index != null ? index : value3 : value3);
      }
    }
  };

  // src/kit/terrain/inflate.ts
  var LENGTH = [
    3,
    4,
    5,
    6,
    7,
    8,
    9,
    10,
    11,
    13,
    15,
    17,
    19,
    23,
    27,
    31,
    35,
    43,
    51,
    59,
    67,
    83,
    99,
    115,
    131,
    163,
    195,
    227,
    258
  ];
  var LENGTH_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DISTANCE = [
    1,
    2,
    3,
    4,
    5,
    7,
    9,
    13,
    17,
    25,
    33,
    49,
    65,
    97,
    129,
    193,
    257,
    385,
    513,
    769,
    1025,
    1537,
    2049,
    3073,
    4097,
    6145,
    8193,
    12289,
    16385,
    24577
  ];
  var DISTANCE_EXTRA = [
    0,
    0,
    0,
    0,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    6,
    7,
    7,
    8,
    8,
    9,
    9,
    10,
    10,
    11,
    11,
    12,
    12,
    13,
    13
  ];
  var ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function code2(lengths) {
    const count2 = new Array(16).fill(0), next = new Array(16).fill(0);
    let bits2 = 0;
    for (let i = 0; i < lengths.length; i++) {
      count2[lengths[i]]++;
      bits2 = Math.max(bits2, lengths[i]);
    }
    count2[0] = 0;
    for (let long2 = 1; long2 <= bits2; long2++) next[long2] = next[long2 - 1] + count2[long2 - 1] << 1;
    const map2 = new Int32Array(1 << bits2);
    for (let symbol = 0; symbol < lengths.length; symbol++) {
      const long2 = lengths[symbol];
      if (!long2) continue;
      let forward = next[long2]++, back = 0;
      for (let i = 0; i < long2; i++, forward >>= 1) back = back << 1 | forward & 1;
      for (let at = back; at < map2.length; at += 1 << long2) map2[at] = symbol << 4 | long2;
    }
    return { bits: bits2, map: map2 };
  }
  var FIXED = code2(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8));
  var FIXED_DISTANCE = code2(new Array(30).fill(5));
  function inflate(data, size) {
    const out = new Uint8Array(size);
    let at = 0, held2 = 0, bits2 = 0, made2 = 0;
    const wrong2 = () => new Error("deflate: the file is damaged");
    const fill = (wanted) => {
      for (; bits2 < wanted && at < data.length; bits2 += 8) held2 |= data[at++] << bits2;
    };
    const take = (wanted) => {
      fill(wanted);
      if (bits2 < wanted) throw wrong2();
      const value3 = held2 & (1 << wanted) - 1;
      held2 >>>= wanted;
      bits2 -= wanted;
      return value3;
    };
    const decode = ({ bits: most, map: map2 }) => {
      fill(most);
      const entry = map2[held2 & (1 << most) - 1], long2 = entry & 15;
      if (!long2 || long2 > bits2) throw wrong2();
      held2 >>>= long2;
      bits2 -= long2;
      return entry >> 4;
    };
    const put = (value3) => {
      if (made2 >= size) throw wrong2();
      out[made2++] = value3;
    };
    const own11 = () => {
      const symbols = take(5) + 257, distances = take(5) + 1, named4 = take(4) + 4, of3 = new Array(19).fill(0);
      for (let i = 0; i < named4; i++) of3[ORDER[i]] = take(3);
      const namer = code2(of3), lengths = [];
      while (lengths.length < symbols + distances) {
        const one = decode(namer);
        if (one < 16) lengths.push(one);
        else {
          const value3 = one === 16 ? lengths[lengths.length - 1] : 0;
          const times = one === 16 ? 3 + take(2) : one === 17 ? 3 + take(3) : 11 + take(7);
          for (let i = 0; i < times; i++) lengths.push(value3);
        }
      }
      return [code2(lengths.slice(0, symbols)), code2(lengths.slice(symbols))];
    };
    for (let last = 0; !last; ) {
      last = take(1);
      const kind = take(2);
      if (kind === 0) {
        at -= bits2 >> 3;
        held2 = bits2 = 0;
        const long2 = data[at] | data[at + 1] << 8;
        if (at + 4 + long2 > data.length || made2 + long2 > size) throw wrong2();
        out.set(data.subarray(at + 4, at + 4 + long2), made2);
        at += 4 + long2;
        made2 += long2;
        continue;
      }
      if (kind === 3) throw wrong2();
      const [symbols, distances] = kind === 1 ? [FIXED, FIXED_DISTANCE] : own11();
      for (; ; ) {
        const symbol = decode(symbols);
        if (symbol < 256) put(symbol);
        else if (symbol === 256) break;
        else {
          const long2 = LENGTH[symbol - 257] + take(LENGTH_EXTRA[symbol - 257]), far2 = decode(distances);
          const back = made2 - DISTANCE[far2] - take(DISTANCE_EXTRA[far2]);
          if (back < 0 || made2 + long2 > size) throw wrong2();
          for (let i = 0; i < long2; i++) out[made2 + i] = out[back + i];
          made2 += long2;
        }
      }
    }
    if (made2 !== size) throw wrong2();
    return out;
  }

  // src/kit/terrain/ground.ts
  var AT_ONCE = 2;
  var TRIES = 3;
  function unpack2(data, wide) {
    const size = wide * wide, plain2 = inflate(data, 3 * size), heights2 = new Int16Array(size);
    for (let at = 0, height2 = 0; at < size; at++) {
      if (at % wide === 0) height2 = 0;
      height2 += plain2[at] << 8 | plain2[size + at];
      heights2[at] = height2;
    }
    return { heights: heights2, kinds: plain2.slice(2 * size), used: 0 };
  }
  var two2 = (value3, digits2) => String(Math.abs(value3)).padStart(digits2, "0");
  var Ground = class {
    constructor(load, most = 48) {
      // null: there is none
      this.asked = false;
      this.kept = /* @__PURE__ */ new Map();
      // null: asked for, not there yet
      this.refused = /* @__PURE__ */ new Map();
      // tries that failed, by tile
      this.coming = 0;
      this.clock = 0;
      this.load = load;
      this.most = most;
    }
    /** Whether the terrain is there: unknown until the index has come or not. */
    get there() {
      return this.index === void 0 ? void 0 : this.index !== null;
    }
    /** What is at a place; undefined while that is not yet loaded. */
    at(lat, lon) {
      const index = this.index;
      if (!index) {
        this.ask();
        return void 0;
      }
      const per = index.samples / index.side, round2 = 360 * per, last = 180 * per - 1;
      const x = ((lon + 180) % 360 + 360) % 360 * per - 0.5, y = (90 - lat) * per - 0.5;
      const left5 = Math.floor(x), top4 = Math.floor(y), right3 = x - left5, down3 = y - top4;
      let height2 = 0, land2 = 0, water = 0, town = 0, missing = false;
      for (let corner2 = 0; corner2 < 4; corner2++) {
        const share2 = (corner2 & 1 ? right3 : 1 - right3) * (corner2 & 2 ? down3 : 1 - down3);
        if (share2 <= 0) continue;
        const column = (left5 + (corner2 & 1) + round2) % round2, row2 = Math.min(last, Math.max(0, top4 + (corner2 >> 1)));
        const across = Math.floor(column / index.samples), from = 180 / index.side - 1 - Math.floor(row2 / index.samples);
        const key = from * (360 / index.side) + across;
        if (index.tiles[key] !== "1") {
          water += share2;
          continue;
        }
        const tile = this.tile(key, from, across, index);
        if (!tile) {
          missing = true;
          continue;
        }
        const at = row2 % index.samples * index.samples + column % index.samples, kind = tile.kinds[at];
        if (kind === 0) {
          water += share2;
          continue;
        }
        height2 += share2 * tile.heights[at] * index.step;
        land2 += share2;
        if (kind === 2) town += share2;
      }
      return missing ? void 0 : { height: land2 ? height2 / land2 : 0, water, town };
    }
    tile(key, row2, column, { side: side2, samples }) {
      const kept = this.kept.get(key);
      if (kept) {
        kept.used = ++this.clock;
        return kept;
      }
      if (kept === null || this.coming >= AT_ONCE) return void 0;
      const lat = row2 * side2 - 90, lon = column * side2 - 180;
      const file2 = `${lat < 0 ? "S" : "N"}${two2(lat, 2)}${lon < 0 ? "W" : "E"}${two2(lon, 3)}.bin`;
      this.kept.set(key, null);
      this.coming++;
      this.load(file2).then((data) => {
        const tile = unpack2(data, samples);
        tile.used = ++this.clock;
        this.keep(key, tile);
      }).catch((wrong2) => {
        var _a;
        console.warn(`DO328 radar: ${file2}: ${wrong2}`);
        const tries = ((_a = this.refused.get(key)) != null ? _a : 0) + 1;
        this.refused.set(key, tries);
        if (tries < TRIES) this.kept.delete(key);
        else this.index = null;
      }).then(() => {
        this.coming--;
      });
      return void 0;
    }
    keep(key, tile) {
      const held2 = [...this.kept].filter((one) => one[1] !== null);
      if (held2.length >= this.most) {
        this.kept.delete(held2.reduce((old, one) => one[1].used < old[1].used ? one : old)[0]);
      }
      this.kept.set(key, tile);
    }
    ask() {
      if (this.asked || this.index === null) return;
      this.asked = true;
      this.load("index.json").then((data) => {
        let text2 = "";
        for (let i = 0; i < data.length; i++) text2 += String.fromCharCode(data[i]);
        this.index = JSON.parse(text2);
      }).catch((wrong2) => {
        this.index = null;
        console.warn("DO328 radar: no terrain, so the simulator's map: " + wrong2);
      });
    }
  };

  // src/kit/terrain/echo.ts
  var BINS = 160;
  var BEAM2 = 7.9;
  var EARTH = 6371e3 * 4 / 3;
  var LAND = -16;
  var ROUGH = 10;
  var TOWN = -3;
  var WATER = -35;
  var SHOWN3 = { ground: { from: [-33, -24, -15], even: 60 }, weather: { from: [-28, -20, -13], even: 30 } };
  var GAIN3 = 20;
  var RAYS = [[-BEAM2 / 4, 0.25], [0, 0.5], [BEAM2 / 4, 0.25]];
  var METRES2 = 1852;
  var TURN5 = Math.PI / 180;
  var ratio = (decibels) => 10 ** (decibels / 10);
  function grain(step, seed) {
    let mixed = Math.imul(step + 1, 2654435761) ^ Math.imul(seed + 7, 2246822507);
    mixed = Math.imul(mixed ^ mixed >>> 15, 739982445);
    return ((mixed ^ mixed >>> 13) >>> 0) / 2147483648 - 1;
  }
  function ray(ground5, from, bearing3, step, tilt, weight, power) {
    const north = Math.cos(bearing3 * TURN5) / (60 * METRES2), east = Math.sin(bearing3 * TURN5) / (60 * METRES2);
    let horizon = -Math.PI / 2, before, whole = true;
    for (let bin = 0; bin < BINS; bin++) {
      const far2 = (bin + 0.5) * step, lat = from.lat + far2 * north;
      const spot2 = ground5.at(lat, from.lon + far2 * east / Math.max(0.05, Math.cos((from.lat + lat) / 2 * TURN5)));
      if (!spot2) {
        whole = false;
        continue;
      }
      const { water, town } = spot2, wet = water >= 0.5;
      const height2 = wet ? before != null ? before : 0 : spot2.height, slope3 = Math.atan((height2 - (before != null ? before : height2)) / step);
      if (!wet) before = height2;
      const angle2 = Math.atan((height2 - far2 * far2 / (2 * EARTH) - from.altitude) / far2);
      if (angle2 <= horizon) continue;
      horizon = angle2;
      const grazing = slope3 - angle2 - far2 / EARTH;
      if (grazing <= 0) continue;
      const off = (angle2 / TURN5 - tilt) / BEAM2;
      const land2 = (1 - town) * ratio(LAND + Math.min(ROUGH, Math.abs(slope3) / TURN5)) + town * ratio(TOWN);
      power[bin] += weight * ((1 - water) * land2 + water * ratio(WATER)) * Math.sin(grazing) * ratio(-24.08 * off * off);
    }
    return whole;
  }
  function echo(ground5, from, bearing3, range2, antenna, seed) {
    const power = new Float32Array(BINS), step = range2 / BINS;
    let whole = true;
    for (const [aside, weight] of RAYS) {
      whole = ray(ground5, from, bearing3 + aside, step, antenna.tilt, weight, power) && whole;
    }
    if (!whole) return void 0;
    const { from: colours, even } = antenna.weather ? SHOWN3.weather : SHOWN3.ground;
    const gain = antenna.gain === void 0 ? 0 : (antenna.gain - 50) / 50 * GAIN3;
    return Uint8Array.from(power, (value3, bin) => {
      if (value3 <= 0) return 0;
      const miles = (bin + 0.5) * step / METRES2;
      const level2 = 10 * Math.log10(value3) + gain - (miles > even ? 30 * Math.log10(miles / even) : 0) + (seed === void 0 ? 0 : 3 * grain(bin, seed));
      return level2 >= colours[2] ? 3 : level2 >= colours[1] ? 2 : level2 >= colours[0] ? 1 : 0;
    });
  }

  // src/kit/terrain/sweep.ts
  var LINE2 = 1;
  var RATE = 24;
  var Sweep = class {
    constructor() {
      this.step = 0;
      // the next line, from the left edge
      this.way = 1;
      this.sweep = 0;
      this.part = 0;
    }
    // of a line, left over from the last time
    /** The lines that the antenna has passed in so many seconds, `open` degrees to each side. */
    next(seconds, open4) {
      const lines2 = 2 * open4 / LINE2, due = [];
      this.part += seconds * RATE / LINE2;
      this.step = Math.min(this.step, lines2 - 1);
      for (; this.part >= 1 - 1e-9; this.part--) {
        due.push({ angle: (this.step + 0.5) * LINE2 - open4, sweep: this.sweep });
        this.step += this.way;
        if (this.step < 0 || this.step >= lines2) {
          this.way = -this.way;
          this.step += this.way;
          this.sweep++;
        }
      }
      return due;
    }
  };

  // src/kit/terrain/paint.ts
  var OVER2 = 0.15;
  var TURN6 = Math.PI / 180;
  function paintLine(on6, middle, radius2, angle2, levels, colours, ground5) {
    const from = (angle2 - LINE2 / 2 - OVER2 - 90) * TURN6, to = (angle2 + LINE2 / 2 + OVER2 - 90) * TURN6;
    const slice = (near, far2) => {
      on6.beginPath();
      on6.arc(middle, middle, far2, from, to);
      on6.arc(middle, middle, near, to, from, true);
      on6.closePath();
      on6.fill();
    };
    if (ground5 === void 0) on6.globalCompositeOperation = "destination-out";
    on6.fillStyle = ground5 != null ? ground5 : "#000000";
    slice(0, radius2);
    on6.globalCompositeOperation = "source-over";
    for (let start = 0, at = 1; at <= levels.length; at++) {
      if (at < levels.length && levels[at] === levels[start]) continue;
      if (levels[start]) {
        on6.fillStyle = colours[levels[start] - 1];
        slice(start * radius2 / levels.length, at * radius2 / levels.length);
      }
      start = at;
    }
  }

  // src/kit/terrain/scope.ts
  var GROUND3 = [COLOURS.cyan, COLOURS.yellow, COLOURS.magenta];
  var WEATHER = [COLOURS.green, COLOURS.yellow, COLOURS.red];
  var METRES3 = 1852;
  var FEET3 = 0.3048;
  var TerrainScope = class {
    constructor(ground5) {
      this.sweep = new Sweep();
      this.told = "";
      this.ground = ground5;
    }
    /** Brings the picture `seconds` further, or hides it. The screen's size is in its drawing units, of which each takes
     * `dots` of the screen: the canvas has that many, for the simulator draws a canvas at its own size and does not
     * stretch it to its place. True when our picture stands for the simulator's. */
    show(beam, make, wide, high2, seconds, dots3 = 1) {
      var _a;
      if (beam && this.ground.there !== true) this.ground.at(beam.lat, beam.lon);
      if (!beam || this.ground.there !== true) {
        if (this.sheet) this.sheet.style.display = "none";
        this.told = "";
        return !!(beam == null ? void 0 : beam.ground) && this.ground.there === void 0;
      }
      const { x, y, radius: radius2, miles, open: open4, lat, lon, heading: heading2, gain, tilt, altitude } = beam, weather = !beam.ground;
      const sheet = (_a = this.sheet) != null ? _a : this.sheet = make(), on6 = sheet.getContext("2d");
      if (!on6) return false;
      const wanted = [weather, miles, open4, radius2, dots3].join(), middle = Math.round(radius2 * dots3);
      if (wanted !== this.told) {
        this.told = wanted;
        sheet.width = sheet.height = middle * 2;
        on6.clearRect(0, 0, middle * 2, middle * 2);
        this.sweep = new Sweep();
      }
      const share2 = (part, all2) => `${part / all2 * 100}%`;
      Object.assign(sheet.style, {
        display: "",
        position: "absolute",
        left: share2(x - radius2, wide),
        top: share2(y - radius2, high2),
        width: share2(radius2 * 2, wide),
        height: share2(radius2 * 2, high2)
      });
      const from = { lat, lon, altitude: altitude * FEET3 };
      for (const { angle: angle2, sweep } of this.sweep.next(seconds, open4)) {
        const levels = echo(
          this.ground,
          from,
          heading2 + angle2,
          miles * METRES3,
          { tilt, gain, weather },
          sweep * 512 + Math.round(angle2)
        );
        if (levels) {
          paintLine(on6, middle, middle, angle2, levels, weather ? WEATHER : GROUND3, weather ? void 0 : COLOURS.black);
        }
      }
      sheet.style.opacity = sheet.style.opacity === "1" ? "0.999" : "1";
      return !weather;
    }
  };

  // src/kit/sim.ts
  function listener(name) {
    let made2;
    return () => made2 != null ? made2 : made2 = new Promise((done) => {
      const one = RegisterViewListener(name, () => setTimeout(() => done(one), 0), true);
      setTimeout(() => done(one), 2e3);
    }).catch((wrong2) => {
      made2 = void 0;
      throw wrong2;
    });
  }
  var ROUTES = listener("JS_LISTENER_PLANNEDROUTE");
  var [PLANS, PLACES4, TRAFFIC2, MAPS] = ["FLIGHTPLAN", "FACILITY", "AIR_TRAFFIC", "MAPS"].map((one) => listener("JS_LISTENER_" + one));
  var routeOf = (unit2) => new Route([
    ...unit2 ? [] : [{
      number: 1,
      name: "GET_EFB_ROUTE",
      ask: planned(async () => (await ROUTES()).call("GET_EFB_ROUTE"), new Facilities(PLACES4))
    }],
    { number: 2, name: "GET_FLIGHTPLAN", ask: async () => read3(await (await PLANS()).call("GET_FLIGHTPLAN")) }
  ]);
  var KEYS7 = listener("JS_LISTENER_KEYEVENT");
  var TOGA = "AUTO_THROTTLE_TO_GA";
  var PRESSED2 = "L:DO328_GA_PRESSED";
  async function hearToga() {
    await KEYS7();
    Coherent.on("keyIntercepted", (key) => {
      if (key === TOGA) void SimVar.SetSimVarValue(PRESSED2, "number", figure2(PRESSED2, "number") + 1);
    });
    await Coherent.call("INTERCEPT_KEY_EVENT", TOGA, 0);
  }
  var TERRAIN = "/Pages/VCockpit/Instruments/Do328/terrain/";
  function file(name) {
    return new Promise((done, failed3) => {
      const asked = new XMLHttpRequest(), none = () => failed3(new Error("not read: " + name));
      asked.open("GET", TERRAIN + name);
      asked.responseType = "arraybuffer";
      asked.onload = () => {
        var _a;
        return ((_a = asked.response) == null ? void 0 : _a.byteLength) && asked.status !== 404 ? done(new Uint8Array(asked.response)) : none();
      };
      asked.onerror = none;
      asked.send();
    });
  }
  var ground4;
  var SELDOM = 0.5;
  var seldom = ([name, unit2]) => unit2 === "supply" || /^L:DO328_(FAIL_|TCAS_\d)/.test(name);
  var feels = (name, index) => name === "mfd" && index === 1;
  var keeps = (name) => name === "volts";
  var LONGEST3 = 1;
  function clean(value3, unit2) {
    if (unit2 === "string") return typeof value3 === "string" ? value3 : "";
    const number4 = Number(value3);
    return Number.isFinite(number4) ? number4 : 0;
  }
  var figure2 = (...one) => Number(ask(one));
  function ask([name, unit2, instead], led = false) {
    if (led && LED[name]) {
      const value3 = clean(SimVar.GetSimVarValue(LED[name], "number"), "number");
      return unit2 === "string" ? unpack(Number(value3)) : value3;
    }
    if (unit2 === "supply") return fed(name, figure2);
    const guidance = unit2 === "guidance";
    if ((instead == null ? void 0 : instead.length) && !(guidance ? figure2(GUIDES, "number") > 0 : running(figure2))) {
      return instead.reduce((sum, one) => sum + figure2(...one), 0);
    }
    return clean(SimVar.GetSimVarValue(name, guidance ? "number" : unit2), unit2);
  }
  var SENSOR = ["GLASSCOCKPIT AUTOMATIC BRIGHTNESS", "number"];
  var DARK2 = 0.1;
  var HALF2 = 50;
  var within = (part) => Math.min(1, Math.max(0, part));
  var brightness = (dimmer, sensor = 1) => (0.1 + 0.9 * Math.sqrt(within(dimmer / 100))) * (DARK2 + (1 - DARK2) * within(sensor) ** 2);
  function paint2(canvas, shown4, picture2, light = 1) {
    const on6 = canvas.getContext("2d");
    if (!on6) return;
    on6.setTransform(canvas.width / shown4.width, 0, 0, canvas.height / shown4.height, 0, 0);
    const pen = new Pen(on6);
    pen.cover(shown4.width, shown4.height);
    if (light <= 0) return;
    const { under: under2 } = picture2 != null ? picture2 : {};
    if (under2) pen.cut(under2.x, under2.y, under2.radius, under2.open);
    on6.save();
    shown4.draw(pen, picture2);
    on6.restore();
    if (light < 1) pen.cover(shown4.width, shown4.height, "black", 1 - light);
  }
  function show(canvas) {
    canvas.style.opacity = canvas.style.opacity === "1" ? "0.999" : "1";
  }
  function register(name, all2) {
    class Screen extends BaseInstrument {
      constructor() {
        super(...arguments);
        this.last = 0;
        this.flown = new Flown();
        this.told = "";
        this.kept = {};
        // what is read seldom, and when it was
        this.keptAt = 0;
        this.hears = false;
        this.keeperAt = 0;
        this.feeler = new Feeler(TRAFFIC2);
        this.blank = "";
      }
      get templateID() {
        return "DO328_" + name.toUpperCase();
      }
      Update() {
        var _a, _b, _c, _d, _e, _f;
        super.Update();
        const canvas = this.querySelector("canvas:not(.radar)"), now = Date.now() / 1e3;
        if (feels(name, Number((_a = this.urlConfig) == null ? void 0 : _a.index) || 1)) {
          if (!this.hears) {
            this.hears = true;
            void hearToga();
          }
          void this.feeler.update(now, (...one) => figure2(...one), (...one) => void SimVar.SetSimVarValue(...one));
        }
        if (keeps(name) && now - this.keeperAt >= 1) {
          this.keeperAt = now;
          (_b = this.keeper) != null ? _b : this.keeper = new Keeper({
            read: (variable, unit2) => clean(SimVar.GetSimVarValue(variable, unit2), unit2),
            write: (variable, value3, unit2 = "number") => void SimVar.SetSimVarValue(variable, unit2, value3),
            // the simulator marks the page "loading", then "briefing", then "ingame"
            flying: () => {
              var _a2;
              return ((_a2 = document.body.getAttribute("gamestate")) != null ? _a2 : "ingame") === "ingame";
            }
          });
          this.keeper.step();
        }
        if (!canvas) return;
        const own11 = (_d = this.own) != null ? _d : this.own = all2[name](Number((_c = this.urlConfig) == null ? void 0 : _c.index) || 1), gone3 = now - this.last;
        if (gone3 >= 0 && gone3 < 1 / own11.rate) return;
        this.last = now;
        const shown4 = this.choose(own11);
        const seconds = gone3 > 0 && gone3 < LONGEST3 ? gone3 : 0;
        if (own11.power && !ask(own11.power)) {
          this.memory = void 0;
          if (own11.dark) this.order(own11.dark(this.values(own11, seconds), seconds));
          this.radar(canvas, shown4, void 0, seconds);
          paint2(canvas, shown4, void 0, 0);
          show(canvas);
          (_e = this.mirror) == null ? void 0 : _e.show(this.blank, now);
          return;
        }
        (_f = this.memory) != null ? _f : this.memory = shown4.start();
        const picture2 = shown4.step(this.values(shown4, seconds), this.memory, seconds);
        const { send = [] } = picture2 != null ? picture2 : {};
        if (shown4 === own11 || shown4.power && !ask(shown4.power)) this.order(send);
        this.radar(canvas, shown4, picture2 == null ? void 0 : picture2.under, seconds);
        this.outside(picture2 == null ? void 0 : picture2.mirror, now);
        const dimmer = own11.dimmer ? Number(ask([own11.dimmer, "number"])) : HALF2;
        paint2(canvas, shown4, picture2, brightness(dimmer, figure2(...SENSOR)));
        show(canvas);
      }
      /** The same screen on a device of the player's desk. */
      outside(shown4, now) {
        var _a;
        if (!shown4) return;
        (_a = this.mirror) != null ? _a : this.mirror = new Mirror(shown4.url, (url) => new WebSocket(url));
        this.blank = shown4.dark;
        this.mirror.show(shown4.words, now);
      }
      /** The radar's picture, beneath the canvas: our terrain on a canvas of its own, and the simulator's map in an
       * image beneath that, for its rain, or for the ground where we have no terrain. */
      radar(canvas, { width, height: height2 }, beam, seconds) {
        var _a, _b, _c, _d;
        const place2 = (made2, before) => canvas.parentNode.insertBefore(made2, before);
        if (beam) (_a = this.terrain) != null ? _a : this.terrain = new TerrainScope(ground4 != null ? ground4 : ground4 = new Ground(file));
        const ours2 = (_b = this.terrain) == null ? void 0 : _b.show(beam, () => {
          const sheet = document.createElement("canvas");
          sheet.className = "radar";
          return place2(sheet, canvas);
        }, width, height2, seconds, canvas.width / width);
        const map2 = ours2 ? void 0 : beam;
        if (!map2 && !this.scope) return;
        (_d = this.scope) != null ? _d : this.scope = new Scope(
          `DO328_${name.toUpperCase()}_${Number((_c = this.urlConfig) == null ? void 0 : _c.index) || 1}`,
          MAPS,
          (...all3) => Coherent.call(...all3)
        );
        this.scope.show(
          map2,
          () => {
            var _a2;
            return place2(document.createElement("img"), (_a2 = canvas.parentNode.firstChild) != null ? _a2 : canvas);
          },
          width,
          height2,
          this.last
        );
      }
      values(shown4, seconds) {
        var _a, _b, _c;
        const values = {}, led = !shown4.dark && leads(figure2);
        if (Math.abs(this.last - this.keptAt) >= SELDOM) {
          this.kept = {};
          this.keptAt = this.last;
        }
        for (const key of Object.keys(shown4.sources)) {
          const source = shown4.sources[key];
          values[key] = source[1] === "route" ? this.plan(seconds, !!shown4.dark) : seldom(source) ? (_c = (_a = this.kept)[_b = source[0]]) != null ? _c : _a[_b] = ask(source) : ask(source, led);
        }
        return values;
      }
      order(send) {
        for (const [order, unit2, value3] of send) SimVar.SetSimVarValue(order, unit2, value3);
      }
      /** The display that the knob asks for. Without our systems the knobs do not stand where they rest. */
      choose(own11) {
        var _a, _b;
        if (!own11.stands || !running(figure2)) return (_a = this.shown) != null ? _a : this.shown = own11;
        const place2 = failed(figure2("L:DO328_FAIL_REV_CTRL", "number")) ? 1 : Math.round(figure2(own11.stands.variable, "number"));
        if (this.shown && place2 === this.place) return this.shown;
        const [other, side2] = (_b = own11.stands.places[place2]) != null ? _b : [];
        this.place = place2;
        this.memory = void 0;
        return this.shown = other && side2 ? all2[other](side2) : own11;
      }
      /** The flight plan: that of our flight management unit if it has one, but for the unit itself. Which source gave
       * it, and how many places, is to be seen from outside: two variables for each screen, and a line on the console
       * when that changes. */
      plan(seconds, unit2) {
        var _a, _b;
        const flown = unit2 ? void 0 : this.flown.read(figure2), own11 = (_a = this.route) != null ? _a : this.route = routeOf(unit2);
        const asked = flown ? { name: "flight management unit", source: 3 } : own11;
        const fixes = flown != null ? flown : own11.update(seconds), said = `${asked.name}, ${fixes.length} places`;
        if (said !== this.told) {
          const screen2 = `${name.toUpperCase()}_${Number((_b = this.urlConfig) == null ? void 0 : _b.index) || 1}`;
          this.told = said;
          console.info(`DO328 ${screen2} flight plan: ${said}`);
          SimVar.SetSimVarValue("L:DO328_ROUTE_SOURCE_" + screen2, "number", asked.source);
          SimVar.SetSimVarValue("L:DO328_ROUTE_PLACES_" + screen2, "number", fixes.length);
        }
        return fixes;
      }
    }
    registerInstrument("do328-" + name, Screen);
  }

  // <stdin>
  register("altimeter", TOGETHER);
})();
