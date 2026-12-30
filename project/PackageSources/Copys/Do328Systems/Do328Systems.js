// Written by tablet/tools/build.mjs. Do not edit by hand.
"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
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

  // src/pages/electrics/breakers.json
  var breakers_default = {
    about: "Written by tools/make_tablet_breakers.py. Bus, place, name, amperes, variable.",
    breakers: [
      ["EMERG", "A1", "STBY ATT", "2", "BREAKER_A01"],
      ["EMERG", "A2", "STBY ALT/ASI", "2", "BREAKER_A02"],
      ["EMERG", "A3", "STBY INST LTS", "2", "BREAKER_A03"],
      ["EMERG", "A4", "CLOCK 1", "1", "BREAKER_A04"],
      ["BUS_1", "A5", "EM PWR", "15", "BREAKER_A05"],
      ["BUS_1", "A6", "GCU 2", "10", "BREAKER_A06"],
      ["BUS_1", "A7", "RMU1 PRI(A23)", "5", "BREAKER_A07"],
      ["BUS_1", "A8", "DAU CH 1B", "1", "BREAKER_A08"],
      ["BUS_1", "B1", "COM 2", "10", "BREAKER_B01"],
      ["BUS_1", "B2", "ADF 1", "2", "BREAKER_B02"],
      ["BUS_1", "B3", "AUDIO 3", "2", "BREAKER_B03"],
      ["BUS_1", "B4", "FMS CDU", "5", "BREAKER_B04"],
      ["BUS_1", "B5", "STBY RUD LIMIT(B12)", "5", "BREAKER_B05"],
      ["BUS_1", "B6", "STBY AIL TRIM(B10)", "3", "BREAKER_B06"],
      ["BUS_1", "B7", "STBY ELEV TRIM(B9)", "3", "BREAKER_B07"],
      ["BUS_1", "C1", "REFUEL RH", "3", "BREAKER_C01"],
      ["BUS_1", "C2", "BRAKE PRSS IND", "3", "BREAKER_C02"],
      ["BUS_1", "C3", "A-SKID PRI(W3)", "5", "BREAKER_C03"],
      ["BUS_1", "C4", "NWS", "5", "BREAKER_C04"],
      ["BUS_1", "C5", "AP SERVO", "7.5", "BREAKER_C05"],
      ["BUS_1", "C6", "YD SERVO", "3", "BREAKER_C06"],
      ["BUS_1", "C7", "NAV LTS", "3", "BREAKER_C07"],
      ["BUS_1", "C8", "WARN PANEL PRI(C9)", "3", "BREAKER_C08"],
      ["BUS_1", "D1", "LDG LTS LH1", "3", "BREAKER_D01"],
      ["BUS_1", "D2", "LDG LTS LH2", "20", "BREAKER_D02"],
      ["BUS_1", "D3", "DIMMER AUX(V5)", "15", "BREAKER_D03"],
      ["BUS_1", "D5", "CAB PRSS PRI(X6)", "3", "BREAKER_D05"],
      ["BUS_1", "D6", "ENG TQ LH PRI(D12)", "3", "BREAKER_D06"],
      ["BUS_1", "D7", "HYD STBY PMP MAN", "3", "BREAKER_D07"],
      ["BUS_1", "D8", "HYD SUB BUS1", "7.5", "BREAKER_D08"],
      ["BUS_1", "E1", "ENG BLEED LH", "5", "BREAKER_E01"],
      ["BUS_1", "E2", "ECS PACK LH", "2", "BREAKER_E02"],
      ["BUS_1", "E5", "OXYG", "3", "BREAKER_E05"],
      ["BUS_1", "E6", "ICE PROT AIRF CYCLE", "2", "BREAKER_E06"],
      ["BUS_1", "E7", "WIPER LH", "10", "BREAKER_E07"],
      ["BUS_1", "E8", "WS HEAT SIDE LH", "2", "BREAKER_E08"],
      ["BUS_1", "E25", "WS HEAT SIDE RH", "2", "BREAKER_E25"],
      ["ESS", "A9", "DAU CH 1A", "1", "BREAKER_A09"],
      ["ESS", "A10", "DAU CH 2A", "1", "BREAKER_A10"],
      ["ESS", "A11", "PFD 1", "15", "BREAKER_A11"],
      ["ESS", "A12", "MFD 1", "15", "BREAKER_A12"],
      ["ESS", "A13", "EICAS", "15", "BREAKER_A13"],
      ["ESS", "A14", "IAC 1", "10", "BREAKER_A14"],
      ["ESS", "A15", "ADC 1", "1", "BREAKER_A15"],
      ["ESS", "A16", "FD/AP&DISP CTL1", "3", "BREAKER_A16"],
      ["ESS", "A17", "TONE GEN1", "1", "BREAKER_A17"],
      ["ESS", "A18", "BACK-UP BATT", "15", "BREAKER_A18"],
      ["ESS", "A19", "AOA/STALL WARN LH", "3", "BREAKER_A19"],
      ["ESS", "A20", "DC TIE IND", "3", "BREAKER_A20"],
      ["ESS", "A21", "TRU", "7.5", "BREAKER_A21"],
      ["ESS", "A22", "INV 1", "15", "BREAKER_A22"],
      ["ESS", "A23", "RMU1 AUX(A7)", "5", "BREAKER_A23"],
      ["ESS", "A24", "RMU2 AUX(U1)", "5", "BREAKER_A24"],
      ["ESS", "A25", "AHRS 1 AUX(F1)", "5", "BREAKER_A25"],
      ["ESS", "B9", "ELEV TRIM(B7)", "3", "BREAKER_B09"],
      ["ESS", "B10", "AIL TRIM(B6)", "3", "BREAKER_B10"],
      ["ESS", "B11", "RUDDER TRIM", "3", "BREAKER_B11"],
      ["ESS", "B12", "RUDDER LIMIT(B5)", "5", "BREAKER_B12"],
      ["ESS", "B14", "FLAPS", "7.5", "BREAKER_B14"],
      ["ESS", "B18", "RAD ALT 1", "2", "BREAKER_B18"],
      ["ESS", "B19", "CLR DLY HEAD", "1", "BREAKER_B19"],
      ["ESS", "B20", "NAV 1", "5", "BREAKER_B20"],
      ["ESS", "B21", "DME 1", "2", "BREAKER_B21"],
      ["ESS", "B22", "ATC 1", "5", "BREAKER_B22"],
      ["ESS", "B23", "COM 1", "10", "BREAKER_B23"],
      ["ESS", "B25", "PAX ADDRESS", "7.5", "BREAKER_B25"],
      ["ESS", "B26", "AUDIO 1", "2", "BREAKER_B26"],
      ["ESS", "C9", "WARN PANEL AUX(C8)", "3", "BREAKER_C09"],
      ["ESS", "C10", "GEAR RETRACT", "3", "BREAKER_C10"],
      ["ESS", "C11", "GEAR EXTEND", "3", "BREAKER_C11"],
      ["ESS", "C13", "FUEL XFEED LH", "3", "BREAKER_C13"],
      ["ESS", "C14", "ELPMP LH", "15", "BREAKER_C14"],
      ["ESS", "C15", "JETPMP LH", "2", "BREAKER_C15"],
      ["ESS", "C16", "FUEL SOV LH", "1", "BREAKER_C16"],
      ["ESS", "C17", "FIRE DET LH", "3", "BREAKER_C17"],
      ["ESS", "C18", "FIRE BOT LH", "3", "BREAKER_C18"],
      ["ESS", "C19", "APU FIRE DET", "3", "BREAKER_C19"],
      ["ESS", "C20", "APU FIRE BOT", "2", "BREAKER_C20"],
      ["ESS", "C21", "FIRE DET RH", "3", "BREAKER_C21"],
      ["ESS", "C22", "FIRE BOT RH", "3", "BREAKER_C22"],
      ["ESS", "C23", "FUEL SOV RH", "1", "BREAKER_C23"],
      ["ESS", "C24", "JETPMP RH", "2", "BREAKER_C24"],
      ["ESS", "C25", "ELPMP RH", "15", "BREAKER_C25"],
      ["ESS", "C26", "FUEL XFEED RH", "3", "BREAKER_C26"],
      ["ESS", "D9", "HYD STBY PMP AUTO", "3", "BREAKER_D09"],
      ["ESS", "D10", "HYD SUB ESS", "7.5", "BREAKER_D10"],
      ["ESS", "D11", "HYD PRSS IND", "3", "BREAKER_D11"],
      ["ESS", "D12", "ENG TQ LH AUX(D6)", "3", "BREAKER_D12"],
      ["ESS", "D13", "OIL PRSS LH", "1", "BREAKER_D13"],
      ["ESS", "D14", "FEATHER LH", "3", "BREAKER_D14"],
      ["ESS", "D15", "ECU LH AUX(I1)", "3", "BREAKER_D15"],
      ["ESS", "D16", "IGN LH", "5", "BREAKER_D16"],
      ["ESS", "D17", "START LH", "5", "BREAKER_D17"],
      ["ESS", "D18", "PROP SYNC", "5", "BREAKER_D18"],
      ["ESS", "D19", "START RH", "5", "BREAKER_D19"],
      ["ESS", "D20", "IGN RH", "5", "BREAKER_D20"],
      ["ESS", "D21", "ECU RH AUX(R4)", "3", "BREAKER_D21"],
      ["ESS", "D22", "FEATHER RH", "3", "BREAKER_D22"],
      ["ESS", "D23", "OIL PRSS RH", "1", "BREAKER_D23"],
      ["ESS", "D24", "ENG TQ RH AUX(W1)", "3", "BREAKER_D24"],
      ["ESS", "D25", "CAB PRSS DUMP", "3", "BREAKER_D25"],
      ["ESS", "D26", "CAB PRSS BACKUP", "1", "BREAKER_D26"],
      ["ESS", "E3", "FLOW MODE PRI(X2)", "2", "BREAKER_E03"],
      ["ESS", "E4", "CAB TEMP CTL", "2", "BREAKER_E04"],
      ["ESS", "E9", "ICE PROT PROP LH", "2", "BREAKER_E09"],
      ["ESS", "E10", "ICE PROT INTAKE LH", "2", "BREAKER_E10"],
      ["ESS", "E11", "AOA HEAT LH", "10", "BREAKER_E11"],
      ["ESS", "E12", "EL-HORN LH RUD-HORN", "2", "BREAKER_E12"],
      ["ESS", "E13", "PITOT HEAT LH", "10", "BREAKER_E13"],
      ["ESS", "E14", "DE ICE PRSS LH", "2", "BREAKER_E14"],
      ["ESS", "E15", "BLEED LEAK DET LH", "1", "BREAKER_E15"],
      ["ESS", "E16", "XBLEED AUX(X3)", "2", "BREAKER_E16"],
      ["ESS", "E17", "BLEED LEAK DET RH", "1", "BREAKER_E17"],
      ["ESS", "E18", "DE ICE PRSS RH", "2", "BREAKER_E18"],
      ["ESS", "E19", "ICE DET", "2", "BREAKER_E19"],
      ["ESS", "E20", "ICE PROT AIRF SGL", "2", "BREAKER_E20"],
      ["ESS", "E21", "PROXI A", "5", "BREAKER_E21"],
      ["ESS", "E22", "PROXI C", "5", "BREAKER_E22"],
      ["ESS", "E23", "TAT HEAT", "15", "BREAKER_E23"],
      ["ESS", "E24", "WS HEAT FRONT LH", "2", "BREAKER_E24"],
      ["ESS", "E27", "ICE PROT INTAKE RH", "2", "BREAKER_E27"],
      ["ESS", "E28", "ICE PROT PROP RH", "2", "BREAKER_E28"],
      ["BUS_2", "A27", "PFD 2", "15", "BREAKER_A27"],
      ["BUS_2", "A28", "MFD 2", "15", "BREAKER_A28"],
      ["BUS_2", "B27", "IAC 2", "10", "BREAKER_B27"],
      ["BUS_2", "B28", "ADC 2", "1", "BREAKER_B28"],
      ["BUS_2", "C27", "DAU CH 2B", "1", "BREAKER_C27"],
      ["BUS_2", "C28", "AHRS 2 PRI(F2)", "5", "BREAKER_C28"],
      ["BUS_2", "D27", "LDG LTS RH1", "3", "BREAKER_D27"],
      ["BUS_2", "D28", "LDG LTS RH2", "20", "BREAKER_D28"],
      ["NON_ESS_1", "F1", "AHRS1 PRI(A25)", "5", "BREAKER_WALL_L_F1"],
      ["NON_ESS_1", "F2", "AHRS2 AUX(C28)", "5", "BREAKER_WALL_L_F2"],
      ["NON_ESS_1", "F5", "WX RDR", "7.5", "BREAKER_WALL_L_F5"],
      ["NON_ESS_1", "F6", "DATA LOAD", "1", "BREAKER_WALL_L_F6"],
      ["NON_ESS_1", "F7", "NON ESS 1 IND", "3", "BREAKER_WALL_L_F7"],
      ["NON_ESS_1", "G6", "GPS 1", "1", "BREAKER_WALL_L_G6"],
      ["NON_ESS_1", "G9", "RAD ALT1", "2", "BREAKER_WALL_L_G9"],
      ["NON_ESS_1", "I1", "ECU LH PRI(D15)", "3", "BREAKER_WALL_L_I1"],
      ["NON_ESS_1", "I2", "PROP OVSP TEST LH", "2", "BREAKER_WALL_L_I2"],
      ["NON_ESS_1", "K1", "EM ECS LTS PRI(Q1)", "5", "BREAKER_WALL_L_K1"],
      ["NON_ESS_1", "K2", "TAXI LTS LH", "7.5", "BREAKER_WALL_L_K2"],
      ["NON_ESS_1", "K3", "COCKPIT READ LTS", "3", "BREAKER_WALL_L_K3"],
      ["NON_ESS_1", "K4", "PAX READ LTS LH", "10", "BREAKER_WALL_L_K4"],
      ["NON_ESS_1", "K5", "CAB LTS DIM CTL", "3", "BREAKER_WALL_L_K5"],
      ["NON_ESS_1", "K6", "CAB LTS CENT", "15", "BREAKER_WALL_L_K6"],
      ["NON_ESS_1", "K7", "CAB LTS LH-RH", "15", "BREAKER_WALL_L_K7"],
      ["NON_ESS_1", "K8", "PAX SIGNS", "3", "BREAKER_WALL_L_K8"],
      ["NON_ESS_1", "K9", "LAVAT SIGNS", "3", "BREAKER_WALL_L_K9"],
      ["NON_ESS_1", "L1", "EFIS FAN", "10", "BREAKER_WALL_L_L1"],
      ["NON_ESS_1", "L2", "HX FAN LH", "2", "BREAKER_WALL_L_L2"],
      ["NON_ESS_1", "L3", "REC FAN AFT", "1", "BREAKER_WALL_L_L3"],
      ["NON_ESS_1", "L5", "ECS AIR DIST VLV", "2", "BREAKER_WALL_L_L5"],
      ["NON_ESS_2", "M7", "NON ESS 2 IND", "3", "BREAKER_WALL_R_M7"],
      ["NON_ESS_2", "M9", "INV 2", "15", "BREAKER_WALL_R_M9"],
      ["NON_ESS_2", "N1", "CLOCK2", "1", "BREAKER_WALL_R_N1"],
      ["NON_ESS_2", "N2", "TON GEN2", "1", "BREAKER_WALL_R_N2"],
      ["NON_ESS_2", "N3", "DISP CTL2", "1", "BREAKER_WALL_R_N3"],
      ["NON_ESS_2", "N5", "AOA/STALL WARN RH", "3", "BREAKER_WALL_R_N5"],
      ["NON_ESS_2", "N8", "PUSHER PWR", "20", "BREAKER_WALL_R_N8"],
      ["NON_ESS_2", "N9", "PUSHER CTL", "3", "BREAKER_WALL_R_N9"],
      ["NON_ESS_2", "O2", "ATC2", "2", "BREAKER_WALL_R_O2"],
      ["NON_ESS_2", "O4", "ENT-MENT", "2", "BREAKER_WALL_R_O4"],
      ["NON_ESS_2", "P1", "NAV2", "5", "BREAKER_WALL_R_P1"],
      ["NON_ESS_2", "P2", "DME2", "2", "BREAKER_WALL_R_P2"],
      ["NON_ESS_2", "P3", "ADF2", "2", "BREAKER_WALL_R_P3"],
      ["NON_ESS_2", "P5", "RAD ALT2", "2", "BREAKER_WALL_R_P5"],
      ["NON_ESS_2", "Q1", "EM ECS LTS AUX(K1)", "5", "BREAKER_WALL_R_Q1"],
      ["NON_ESS_2", "Q3", "TAXI LTS RH", "7.5", "BREAKER_WALL_R_Q3"],
      ["NON_ESS_2", "Q4", "LOGO LTS", "10", "BREAKER_WALL_R_Q4"],
      ["NON_ESS_2", "Q5", "SERVICE LTS", "3", "BREAKER_WALL_R_Q5"],
      ["NON_ESS_2", "Q6", "CKPT CONS LTS", "3", "BREAKER_WALL_R_Q6"],
      ["NON_ESS_2", "Q7", "OBSERV LTS", "3", "BREAKER_WALL_R_Q7"],
      ["NON_ESS_2", "Q9", "PAX READ LTS RH", "15", "BREAKER_WALL_R_Q9"],
      ["NON_ESS_2", "R1", "REC FAN FNT", "1", "BREAKER_WALL_R_R1"],
      ["NON_ESS_2", "R2", "HX FAN RH", "2", "BREAKER_WALL_R_R2"],
      ["NON_ESS_2", "R3", "AVIONIC FAN", "1", "BREAKER_WALL_R_R3"],
      ["NON_ESS_2", "R4", "ECU RH PRI(D21)", "3", "BREAKER_WALL_R_R4"],
      ["NON_ESS_2", "R5", "PROP OVSP TEST RH", "2", "BREAKER_WALL_R_R5"],
      ["NON_ESS_2", "R6", "GALLEY EQUIP", "3", "BREAKER_WALL_R_R6"],
      ["NON_ESS_2", "R7", "GALLEY PWR", "15", "BREAKER_WALL_R_R7"],
      ["NON_ESS_2", "R8", "PITOT HEAT RH", "10", "BREAKER_WALL_R_R8"],
      ["NON_ESS_2", "R9", "AOA HEAT RH", "10", "BREAKER_WALL_R_R9"]
    ]
  };

  // src/kit/geometry.ts
  var WIDE = 0.86;
  var HIGH = 0.56;
  var LEAST = 70;
  var MOST = 100;
  var cell = (scheme, sheet) => [sheet.wide / scheme.columns, sheet.high / scheme.rows];
  function spot(scheme, sheet, [column, row]) {
    const [wide, high] = cell(scheme, sheet);
    return [(column + 0.5) * wide, (row + 0.5) * high];
  }
  function box(scheme, sheet, part2) {
    var _a;
    const [wide, high] = cell(scheme, sheet), [column, row] = part2.at;
    const [from, to] = (_a = part2.span) != null ? _a : [column - WIDE / 2, column + WIDE / 2];
    const tall = Math.min(MOST, Math.max(LEAST, HIGH * high));
    return { x: (from + 0.5) * wide, y: (row + 0.5) * high - tall / 2, wide: (to - from) * wide, high: tall };
  }
  function edge({ x, y, wide, high }, inside, next) {
    if (Math.abs(next[0] - inside[0]) < 1) return [inside[0], next[1] > inside[1] ? y + high : y];
    return [next[0] > inside[0] ? x + wide : x, inside[1]];
  }
  function way(scheme, sheet, wire2) {
    const spots = wire2.way.map((place) => spot(scheme, sheet, place));
    const at = (id) => box(scheme, sheet, scheme.parts.find((part2) => part2.id === id));
    const last = spots.length - 1, first = edge(at(wire2.from), spots[0], spots[1]);
    const end = edge(at(wire2.to), spots[last], spots[last - 1]);
    return [first, ...spots.slice(1, last), end];
  }
  function middle(corners, leg) {
    const [from, to] = [corners[leg], corners[leg + 1]];
    return {
      at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
      level: Math.abs(from[1] - to[1]) < 1,
      long: Math.abs(from[0] - to[0]) + Math.abs(from[1] - to[1])
    };
  }

  // src/kit/tree.ts
  function flat(children, into = []) {
    for (const child of children) {
      if (Array.isArray(child)) flat(child, into);
      else if (child || child === "") into.push(child);
    }
    return into;
  }
  function h(tag, attributes = {}, ...children) {
    const kept = {};
    for (const [name, value] of Object.entries(attributes)) {
      if (value !== void 0 && value !== false) kept[name] = String(value);
    }
    return { tag, attributes: kept, children: flat(children) };
  }
  var SVG = "http://www.w3.org/2000/svg";
  function make(node, inside) {
    if (typeof node === "string") return document.createTextNode(node);
    const drawn = node.tag === "svg" || inside.namespaceURI === SVG;
    const made = drawn ? document.createElementNS(SVG, node.tag) : document.createElement(node.tag);
    for (const [name, value] of Object.entries(node.attributes)) made.setAttribute(name, value);
    for (const child of node.children) made.appendChild(make(child, made));
    return made;
  }
  function change(parent, element, old, next) {
    if (typeof old === "string" || typeof next === "string" || old.tag !== next.tag) {
      if (old === next) return;
      if (typeof old === "string" && typeof next === "string") element.nodeValue = next;
      else parent.replaceChild(make(next, parent), element);
      return;
    }
    const target = element;
    for (const name of Object.keys(old.attributes)) if (!(name in next.attributes)) target.removeAttribute(name);
    for (const [name, value] of Object.entries(next.attributes)) {
      if (old.attributes[name] !== value) target.setAttribute(name, value);
    }
    const shared = Math.min(old.children.length, next.children.length);
    while (target.childNodes.length > next.children.length) target.removeChild(target.lastChild);
    for (let i = 0; i < shared; i++) change(target, target.childNodes[i], old.children[i], next.children[i]);
    for (const child of next.children.slice(shared)) target.appendChild(make(child, target));
  }
  var Shown = class {
    constructor(place) {
      this.place = place;
    }
    show(next) {
      if (this.last) change(this.place, this.place.firstChild, this.last, next);
      else this.place.appendChild(make(next, this.place));
      this.last = next;
    }
  };
  function pressed(target) {
    var _a;
    for (let at = target; at; at = at.parentNode) {
      const name = (_a = at.getAttribute) == null ? void 0 : _a.call(at, "data-press");
      if (name) return name;
    }
    return void 0;
  }

  // src/kit/draw.ts
  var LONG = 19;
  var SEEN = 4;
  var REACH = 32;
  var points = (spots) => spots.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  var line = (from, to, kind) => h("polyline", { points: points([from, to]), class: kind });
  var size = (pixels) => `width:${pixels}px;height:${pixels}px`;
  function mark(power, fault, x, y) {
    if (fault) {
      return h(
        "g",
        { class: "fault" },
        h("polygon", { points: points([[x, y - 11], [x + 12, y + 10], [x - 12, y + 10]]) }),
        h("rect", { x: x - 1.5, y: y - 4, width: 3, height: 7, class: "cut" }),
        h("rect", { x: x - 1.5, y: y + 5, width: 3, height: 3, class: "cut" })
      );
    }
    if (power === "dead") return h("rect", { x: x - 8, y: y - 2, width: 16, height: 4, class: "dead" });
    return h("circle", { cx: x, cy: y, r: power === "live" ? 8 : 6.5, class: power });
  }
  var sign = (count, x, y) => h(
    "g",
    { class: "pulled" },
    h("rect", { x: x - 32, y: y - 9, width: 12, height: 7 }),
    h("rect", { x: x - 29, y: y - 2, width: 6, height: 9 }),
    h("text", { x: x - 14, y: y + 7 }, String(count))
  );
  function part(one, { x, y, wide, high }, now2, blind, picked) {
    var _a, _b;
    const seen = blind ? { power: "dead", values: ["-"] } : one.read(now2);
    const { power, fault, values } = seen, count = blind ? 0 : (_b = (_a = one.pulled) == null ? void 0 : _a.call(one, now2)) != null ? _b : 0, top = y + high * 0.42, low = y + high * 0.84;
    return h(
      "g",
      {
        "data-press": one.id,
        class: `part ${one.kind} ${power}${fault ? " fault" : ""}${picked ? " picked" : ""}`
      },
      h("rect", { x, y, width: wide, height: high, rx: one.kind === "source" ? 14 : 3, class: "body" }),
      one.kind === "bus" && h("rect", { x, y, width: wide, height: 8, class: "bar" }),
      h("text", { x: x + 12, y: top, class: "name" }, one.name),
      !blind && mark(power, !!fault, x + wide - 20, top - 8),
      count > 0 && sign(count, x + wide - 34, top - 8),
      fault ? h("text", { x: x + 12, y: low, class: "value" }, fault) : values.map((value, i) => h("text", { x: i ? x + wide - 12 : x + 12, y: low, class: i ? "value right" : "value" }, value))
    );
  }
  function contact(one, corners, power, now2, blind, picked) {
    var _a;
    const { at: [x, y], long, level } = middle(corners, (_a = one.leg) != null ? _a : 0), HALF = Math.min(LONG, long / 2 - SEEN);
    const closed = !blind && one.closed(now2);
    const place = (along, aside) => level ? [x + along, y + aside] : [x + aside, y + along];
    if (blind) {
      return h(
        "g",
        { "data-press": one.id, class: "contact" + (picked ? " picked" : "") },
        h("rect", { x: x - REACH, y: y - REACH, width: 2 * REACH, height: 2 * REACH, class: "reach" }),
        [-HALF, HALF].map((along) => h("circle", { cx: place(along, 0)[0], cy: place(along, 0)[1], r: 4, class: "gone" }))
      );
    }
    const broken = one.kind === "fuse" && !closed;
    const state = closed ? "closed " + power : broken ? "fault" : "open";
    const kind = `contact ${one.kind} ${state}${picked ? " picked" : ""}`;
    const size2 = (long2, thick) => level ? { width: long2, height: thick } : { width: thick, height: long2 };
    const [left, top] = level ? [x - HALF, y - 9] : [x - 9, y - HALF];
    return h(
      "g",
      { "data-press": one.id, class: kind },
      h("rect", { x: x - REACH, y: y - REACH, width: 2 * REACH, height: 2 * REACH, class: "reach" }),
      line(place(-HALF, 0), place(HALF, 0), "gap"),
      one.kind === "fuse" ? [
        h("rect", __spreadProps(__spreadValues({ x: left, y: top }, size2(2 * HALF, 18)), { rx: 4, class: "body" })),
        closed ? line(place(-HALF, 0), place(HALF, 0), "blade") : [line(place(-HALF, 0), place(-7, 0), "blade"), line(place(7, 0), place(HALF, 0), "blade")]
      ] : [
        line(place(-HALF + 2, 0), closed ? place(HALF - 2, 0) : place(HALF - 4, -18), "blade"),
        [-HALF, HALF].map((along) => h(
          "circle",
          { cx: place(along, 0)[0], cy: place(along, 0)[1], r: 5, class: "post" }
        )),
        one.kind === "breaker" && h(
          "circle",
          {
            cx: place(0, closed ? 0 : -10)[0],
            cy: place(0, closed ? 0 : -10)[1],
            r: 8,
            class: "knob"
          }
        )
      ]
    );
  }
  function wire(one, scheme, sheet, power, now2, blind, open) {
    var _a, _b;
    const corners = way(scheme, sheet, one), ends = [power(one.from), power(one.to)];
    const closed = one.contact ? !blind && one.contact.closed(now2) : true;
    const both = ends.includes("live") ? "live" : "dead";
    const leg = (_b = (_a = one.contact) == null ? void 0 : _a.leg) != null ? _b : 0, at = middle(corners, leg).at;
    const half = (spots, state) => h(
      "polyline",
      { points: points(spots), class: "wire " + state }
    );
    const lines = !one.contact ? [half(corners, ends[0])] : [
      half([...corners.slice(0, leg + 1), at], closed ? both : ends[0]),
      half([at, ...corners.slice(leg + 1)], closed ? both : ends[1])
    ];
    return { live: closed && both === "live", lines: h("g", {}, lines), contact: one.contact && contact(one.contact, corners, both, now2, blind, open === one.contact.id) };
  }
  function picture(scheme, sheet, now2, blind, open) {
    const power = (id) => blind ? "dead" : scheme.parts.find((one) => one.id === id).read(now2).power;
    const wires3 = scheme.wires.map((one) => wire(one, scheme, sheet, power, now2, blind, open));
    const order = [...wires3].sort((one, other) => Number(one.live) - Number(other.live));
    return h(
      "svg",
      {
        class: "scheme",
        viewBox: `0 0 ${sheet.wide} ${sheet.high}`,
        width: sheet.wide,
        height: sheet.high
      },
      order.map((one) => one.lines),
      wires3.map((one) => one.contact),
      scheme.parts.map((one) => part(one, box(scheme, sheet, one), now2, blind, open === one.id))
    );
  }

  // src/kit/scheme.ts
  function subjects(scheme) {
    const found = [...scheme.parts];
    for (const { contact: contact2 } of scheme.wires) if (contact2) found.push(contact2);
    return found;
  }
  var on = (value) => value > 0.5;
  var plain = (value, places = 0) => value.toFixed(places).replace(/^-(0(\.0+)?)$/, "$1");
  var volts = (value) => plain(value, 1) + " V";
  var mains = (value) => plain(value) + " V";
  var amps = (value) => plain(value) + " A";
  var percent = (value) => plain(value) + " %";
  var degrees = (value) => plain(value) + " \xB0C";
  var hertz = (value) => plain(value) + " Hz";

  // src/kit/details.ts
  var NAMED = 6;
  function breakers(bus2, now2) {
    const mine = breakers_default.breakers.filter((one) => one[0] === bus2), out = mine.filter((one) => on(now2(one[4])));
    if (!mine.length) return void 0;
    return h(
      "div",
      { class: "breakers" },
      h("h3", {}, "Circuit breakers"),
      h("p", {}, out.length ? `${out.length} of ${mine.length} pulled:` : `All ${mine.length} are in.`),
      out.slice(0, NAMED).map(([, place, name, size2]) => h(
        "div",
        { class: "row" },
        h("span", { class: "place" }, place),
        h("span", { class: "grow" }, name),
        h("span", {}, size2 + " A")
      )),
      out.length > NAMED && h("p", {}, `and ${out.length - NAMED} more`)
    );
  }
  var details = (one, now2, blind, left) => h(
    "div",
    { class: "details " + (left ? "left" : "right") },
    h(
      "div",
      { class: "head" },
      h("h2", {}, one.name),
      h(
        "div",
        { class: "close", role: "button", "aria-label": "Close", "data-press": "close" },
        h(
          "svg",
          { viewBox: "0 0 24 24", style: size(30) },
          h("polyline", { points: "4,4 20,20" }),
          h("polyline", { points: "20,4 4,20" })
        )
      )
    ),
    h("p", {}, one.about),
    one.rows.map(([label, value]) => h(
      "div",
      { class: "row" },
      h("span", { class: "grow" }, label),
      h("span", { class: "number" }, blind ? "-" : value(now2))
    )),
    one.breakers && !blind && breakers(one.breakers, now2)
  );

  // src/pages/aircraft.ts
  var DIRT = "DO328_DIRT";
  var CHOICES = [
    { dirt: 0, name: "Clean", about: "Washed not long ago" },
    { dirt: 1, name: "Dirty", about: "Soot, oil and dust from daily work" }
  ];
  var STREAKS = [
    [0, 70, 5, 0.35],
    [1, 26, 3, 0.25],
    [3, 104, 7, 0.55],
    [4, 48, 4, 0.3],
    [6, 88, 5, 0.4],
    [7, 34, 9, 0.5],
    [8, 60, 3, 0.25]
  ];
  function skin(dirt) {
    const rivets = [40, 80, 120, 160, 200, 240, 280, 320, 360];
    return h(
      "svg",
      { viewBox: "0 0 400 200", width: 400, height: 200, class: "skin" },
      h("rect", { x: 0, y: 0, width: 400, height: 200, class: "paint" }),
      dirt === 1 && [
        h("path", { d: "M0 142 Q120 118 210 136 T400 108 L400 200 L0 200 Z", class: "dust" }),
        STREAKS.map(([i, long, wide, dark]) => h("path", {
          class: "streak",
          "fill-opacity": dark,
          transform: `translate(${rivets[i]} 70)`,
          d: `M${-wide} 0 L${wide} 0 Q${wide} ${long / 2} 0 ${long} Q${-wide} ${long / 2} ${-wide} 0 Z`
        })),
        h("path", { d: "M0 54 L400 54 L400 63 L0 65 Z", class: "streak", "fill-opacity": 0.25 })
      ],
      h("polyline", { points: "0,58 400,58", class: "seam" }),
      rivets.map((x) => h("circle", { cx: x, cy: 70, r: 3.5, class: "rivet" }))
    );
  }
  var aircraft = (now2) => h(
    "div",
    { class: "choices" },
    h("p", {}, "How the outside of the aircraft looks. The tablet keeps your choice for the next flights."),
    h("div", { class: "pair" }, CHOICES.map(({ dirt, name, about }) => h("div", {
      class: "choice" + (dirt === now2 ? " chosen" : ""),
      role: "button",
      "aria-pressed": String(dirt === now2),
      "data-press": "dirt" + dirt
    }, skin(dirt), h(
      "div",
      { class: "line" },
      h("h2", {}, name),
      dirt === now2 && h("span", { class: "tick" }, h(
        "svg",
        { viewBox: "0 0 24 24", style: size(28) },
        h("polyline", { points: "4,13 10,19 20,6" })
      ), "Chosen")
    ), h("p", {}, about))))
  );

  // src/pages/electrics/direct.ts
  var SIDES = ["LH", "RH"];
  var flow = (one) => amps(Math.abs(one)) + (one > 0.5 ? " out" : one < -0.5 ? " in" : "");
  var short = (one) => one < -0.5 ? flow(one) : amps(one);
  var yes = (value) => on(value) ? "Yes" : "No";
  function generator(side) {
    const name = SIDES[side], main2 = side + 1;
    return {
      id: "gen" + main2,
      name: "GEN " + name,
      kind: "source",
      at: [side * 4, 0],
      about: `Turns the ${side ? "right" : "left"} engine for its start, then feeds main bus ${main2}. It joins the bus by itself once the engine is fast enough.`,
      read: (now2) => on(now2(`GEN_${name}_STARTING`)) ? { power: "live", values: ["Start", amps(Math.abs(now2(`GEN_${name}_AMPS`)))] } : on(now2(`GEN_${name}_ONLINE`)) ? { power: "live", values: [volts(now2(`DC_MAIN_${main2}_VOLTS`)), amps(now2(`GEN_${name}_AMPS`))] } : { power: "dead", values: ["Off"], fault: on(now2(`GEN_${name}_TRIPPED`)) ? "Tripped" : on(now2(`ELEC_GEN_${name}_FAIL`)) ? "Failed" : void 0 },
      rows: [
        ["Current", (now2) => amps(now2(`GEN_${name}_AMPS`))],
        ["On its bus", (now2) => yes(now2(`GEN_${name}_ONLINE`))],
        ["Turns its engine", (now2) => yes(now2(`GEN_${name}_STARTING`))],
        ["Tripped", (now2) => on(now2(`GEN_${name}_TRIPPED`)) ? "Yes, push its button out and in" : "No"]
      ]
    };
  }
  function battery(number) {
    const heat = `WARN_${number === 1 ? "L" : "R"}_OIL_PRS_LOWER_BAT${number}_OVHT`, bat = "BAT_" + number;
    return {
      id: "bat" + number,
      name: "BAT " + number,
      kind: "source",
      at: [number * 2 - 1, 0],
      about: `Feeds main bus ${number} while no generator does, and is charged by it afterwards.`,
      read: (now2) => ({
        power: on(now2(bat + "_CLOSED")) ? "live" : on(now2(`DC_HOT_${number}_LIVE`)) ? "ready" : "dead",
        values: [volts(now2(`DC_HOT_${number}_VOLTS`)), ...on(now2(bat + "_CLOSED")) ? [short(now2(bat + "_AMPS"))] : []],
        fault: on(now2(heat)) ? "Too hot" : on(now2(`ELEC_${bat}_FAIL`)) ? "Cut off" : void 0
      }),
      rows: [
        ["Voltage", (now2) => volts(now2(`DC_HOT_${number}_VOLTS`))],
        ["Current", (now2) => flow(now2(bat + "_AMPS"))],
        ["Charge left", (now2) => percent(now2(bat + "_CHARGE"))],
        ["Temperature", (now2) => degrees(now2(bat + "_HEAT"))]
      ]
    };
  }
  var ground = {
    id: "extDc",
    name: "EXT DC",
    kind: "source",
    at: [2, 0],
    about: "The ground unit. While it feeds the aircraft, it joins both main buses and takes the batteries off.",
    read: (now2) => on(now2("ELEC_EXT_DC_ON")) ? { power: "live", values: [volts(now2("DC_MAIN_1_VOLTS")), amps(now2("EXT_DC_AMPS"))] } : on(now2("ELEC_EXT_DC_AVAIL")) ? { power: "ready", values: ["Ready"] } : { power: "dead", values: ["Unplugged"] },
    rows: [
      ["Plugged in", (now2) => yes(now2("ELEC_EXT_DC_ON") + now2("ELEC_EXT_DC_AVAIL"))],
      ["Current", (now2) => amps(now2("EXT_DC_AMPS"))]
    ]
  };
  function bus({ id, key, name, at, about, span, fault, more = [] }) {
    const top = key.startsWith("MAIN");
    return {
      id,
      name,
      kind: "bus",
      at,
      span,
      about,
      breakers: key,
      pulled: (now2) => now2(`DC_${key}_BREAKERS_OUT`),
      read: (now2) => ({
        power: on(now2(`DC_${key}_LIVE`)) ? "live" : "dead",
        fault: fault == null ? void 0 : fault(now2),
        values: top ? [volts(now2(`DC_${key}_VOLTS`))] : [volts(now2(`DC_${key}_VOLTS`)), amps(now2(`DC_${key}_LOAD_AMPS`))]
      }),
      rows: [
        ["Voltage", (now2) => volts(now2(`DC_${key}_VOLTS`))],
        ...top ? [] : [["Its consumers take", (now2) => amps(now2(`DC_${key}_LOAD_AMPS`))]],
        ...more
      ]
    };
  }
  var blown = (key) => (now2) => on(now2(`DC_${key}_FUSE_BLOWN`)) ? "Fuse blown" : void 0;
  var main = (number) => bus({
    id: "main" + number,
    key: "MAIN_" + number,
    name: "Main bus " + number,
    at: [number === 1 ? 0.7 : 3.3, 1],
    span: number === 1 ? [-0.43, 1.8] : [2.2, 4.43],
    about: "Joins the generator and the battery of its side with the buses below. The control unit cuts it off when it has a short circuit.",
    fault: (now2) => on(now2(`DC_MAIN_${number}_CUT_OFF`)) ? "Cut off" : void 0
  });
  var pack = (key) => [
    ["Its own pack gives", (now2) => amps(Math.max(0, now2(`PACK_${key}_AMPS`)))],
    ["Charge of the pack", (now2) => percent(now2(`PACK_${key}_CHARGE`))]
  ];
  var FEEDS = ["Nothing", "Main bus 1", "Main bus 2", "TRU"];
  var WAYS = ["Nothing", "Bus 1", "Essential bus"];
  var parts = [
    generator(0),
    battery(1),
    ground,
    battery(2),
    generator(1),
    main(1),
    main(2),
    bus({
      id: "extra1",
      key: "NON_ESS_1",
      name: "Non-ess 1",
      at: [0, 2],
      fault: blown("NON_ESS_1"),
      about: "For what can be missed: cabin lights, fans and the like. It needs a generator or the ground unit."
    }),
    bus({
      id: "bus1",
      key: "BUS_1",
      name: "Bus 1",
      at: [1, 2],
      fault: blown("BUS_1"),
      about: "The left side's own consumers."
    }),
    bus({
      id: "essential",
      key: "ESS",
      name: "Essential",
      at: [2, 2],
      fault: blown("ESS"),
      about: "What the flight needs. It hangs on the better of the two main buses, or on the TRU.",
      more: [["Fed by", (now2) => {
        var _a;
        return (_a = FEEDS[now2("DC_ESS_FEED")]) != null ? _a : FEEDS[0];
      }]]
    }),
    bus({
      id: "bus2",
      key: "BUS_2",
      name: "Bus 2",
      at: [3, 2],
      fault: blown("BUS_2"),
      about: "The right side's own consumers."
    }),
    bus({
      id: "extra2",
      key: "NON_ESS_2",
      name: "Non-ess 2",
      at: [4, 2],
      fault: blown("NON_ESS_2"),
      about: "For what can be missed, and for inverter 2. It needs a generator or the ground unit."
    }),
    bus({
      id: "emergency",
      key: "EMERG",
      name: "Emergency",
      at: [0, 3],
      more: pack("EMERG"),
      about: "The standby instruments. When bus 1 is dead, a small battery pack of its own takes over."
    }),
    bus({
      id: "hydraulic",
      key: "HYD_SUB",
      name: "Hyd sub",
      at: [1, 3],
      about: "Controls of the hydraulics.",
      more: [["Fed by", (now2) => {
        var _a;
        return (_a = WAYS[now2("DC_HYD_SUB_FEED")]) != null ? _a : WAYS[0];
      }]]
    }),
    bus({
      id: "backup",
      key: "BACKUP",
      name: "Backup",
      at: [3, 3],
      more: pack("BACKUP"),
      about: "Keeps the control unit of the buses awake, with a small battery pack of its own."
    })
  ];
  var relay = (id, name, about, variable, more = []) => ({
    id,
    name,
    about,
    kind: "relay",
    closed: (now2) => on(now2(variable)),
    rows: [["Position", (now2) => on(now2(variable)) ? "Closed" : "Open"], ...more]
  });
  var fuse = (id, key, name) => ({
    id,
    name,
    kind: "fuse",
    about: "150 A. Only a mechanic replaces it.",
    closed: (now2) => !on(now2(`DC_${key}_FUSE_BLOWN`)),
    rows: [
      ["State", (now2) => on(now2(`DC_${key}_FUSE_BLOWN`)) ? "Blown" : "Good"],
      ["Current", (now2) => amps(now2(`DC_${key}_FEED_AMPS`))]
    ]
  });
  function breaker(id, place, name, leg = 0) {
    const [, , , size2, variable] = breakers_default.breakers.find((one) => one[1] === place);
    return {
      id,
      name,
      leg,
      kind: "breaker",
      about: `Circuit breaker ${place}, ${size2} A.`,
      closed: (now2) => !on(now2(variable)),
      rows: [["Position", (now2) => on(now2(variable)) ? "Pulled" : "In"]]
    };
  }
  var choice = (id, name, about, variable, way2, leg = 0) => ({
    id,
    name,
    about,
    leg,
    kind: "relay",
    closed: (now2) => Math.round(now2(variable)) === way2,
    rows: [["Position", (now2) => Math.round(now2(variable)) === way2 ? "Closed" : "Open"]]
  });
  var LINE = "Joins the generator to its bus once it gives the right voltage.";
  var BETTER = "The control unit hangs the essential bus on the better main bus.";
  var wires = [
    {
      from: "gen1",
      to: "main1",
      way: [[0, 0], [0, 1]],
      contact: relay("genRelay1", "Line relay, GEN LH", LINE, "GEN_LH_ONLINE")
    },
    {
      from: "bat1",
      to: "main1",
      way: [[1, 0], [1, 1]],
      contact: relay("batRelay1", "Battery relay 1", "Closes with the BAT 1 button in.", "BAT_1_CLOSED")
    },
    {
      from: "extDc",
      to: "main1",
      way: [[1.72, 0], [1.72, 1]],
      contact: relay("extRelay", "Ground power relay", "Closes with the EXT DC button in.", "ELEC_EXT_DC_ON")
    },
    {
      from: "bat2",
      to: "main2",
      way: [[3, 0], [3, 1]],
      contact: relay("batRelay2", "Battery relay 2", "Closes with the BAT 2 button in.", "BAT_2_CLOSED")
    },
    {
      from: "gen2",
      to: "main2",
      way: [[4, 0], [4, 1]],
      contact: relay("genRelay2", "Line relay, GEN RH", LINE, "GEN_RH_ONLINE")
    },
    {
      from: "main1",
      to: "main2",
      way: [[1.7, 1], [2.3, 1]],
      contact: relay(
        "tie",
        "DC tie",
        "Joins both main buses: on the batteries alone, on ground power, or with the TIE button in.",
        "DC_TIE_CLOSED",
        [["Current", (now2) => amps(Math.abs(now2("DC_TIE_AMPS")))]]
      )
    },
    { from: "main1", to: "extra1", way: [[0, 1], [0, 2]], contact: relay(
      "extraRelay1",
      "Relay of non-ess bus 1",
      "Opens when its side has no generator.",
      "DC_NON_ESS_1_CLOSED"
    ) },
    { from: "main1", to: "bus1", way: [[1, 1], [1, 2]], contact: fuse("fuse1", "BUS_1", "Fuse of bus 1") },
    {
      from: "main1",
      to: "essential",
      way: [[1.72, 1], [1.72, 2]],
      contact: choice("essential1", "Essential bus from main bus 1", BETTER, "DC_ESS_FEED", 1)
    },
    {
      from: "main2",
      to: "essential",
      way: [[2.28, 1], [2.28, 2]],
      contact: choice("essential2", "Essential bus from main bus 2", BETTER, "DC_ESS_FEED", 2)
    },
    { from: "main2", to: "bus2", way: [[3, 1], [3, 2]], contact: fuse("fuse2", "BUS_2", "Fuse of bus 2") },
    { from: "main2", to: "extra2", way: [[4, 1], [4, 2]], contact: relay(
      "extraRelay2",
      "Relay of non-ess bus 2",
      "Opens when its side has no generator.",
      "DC_NON_ESS_2_CLOSED"
    ) },
    {
      from: "bus1",
      to: "emergency",
      way: [[0.75, 2], [0.75, 2.5], [0, 2.5], [0, 3]],
      contact: breaker("a5", "A5", "Breaker of the emergency bus", 1)
    },
    { from: "bus1", to: "hydraulic", way: [[1, 2], [1, 3]], contact: choice(
      "hydraulic1",
      "Hydraulic sub-bus from bus 1",
      "Takes over when the essential bus is dead.",
      "DC_HYD_SUB_FEED",
      1
    ) },
    {
      from: "essential",
      to: "hydraulic",
      way: [[1.72, 2], [1.72, 2.5], [1.28, 2.5], [1.28, 3]],
      contact: choice(
        "hydraulic2",
        "Hydraulic sub-bus from the essential bus",
        "Its usual way.",
        "DC_HYD_SUB_FEED",
        2,
        1
      )
    },
    {
      from: "essential",
      to: "backup",
      way: [[2.28, 2], [2.28, 2.5], [3, 2.5], [3, 3]],
      contact: breaker("a18", "A18", "Breaker of the backup bus", 1)
    }
  ];

  // src/pages/electrics/alternating.ts
  var SIDES2 = ["LH", "RH"];
  var SWITCH = ["LH", "NORM", "RH"];
  function alternator(side) {
    const name = SIDES2[side];
    return {
      id: "alt" + (side + 1),
      name: "ALT " + name,
      kind: "source",
      at: [side * 2, 4],
      about: `Turned by the ${side ? "right" : "left"} propeller's gearbox, so its frequency follows the propeller.`,
      read: (now2) => on(now2(`ALT_${name}_ONLINE`)) ? { power: on(now2(`ALT_${name}_CLOSED`)) ? "live" : "ready", values: [hertz(now2(`ALT_${name}_HERTZ`))] } : { power: "dead", values: ["Off"] },
      rows: [
        ["Frequency", (now2) => hertz(now2(`ALT_${name}_HERTZ`))],
        ["Feeds its bus", (now2) => on(now2(`ALT_${name}_CLOSED`)) ? "Yes" : "No"],
        ["Its button shows", (now2) => on(now2(`ELEC_ALT_${name}_OFF`)) ? "OFF" : on(now2(`ELEC_ALT_${name}_FAIL`)) ? "FAIL" : "No light"]
      ]
    };
  }
  var mainsBus = (number) => ({
    id: "ac" + number,
    name: "AC bus " + number,
    kind: "bus",
    at: [number * 2 - 2, 5],
    about: "115 V, with a frequency that follows the propellers: about 400 Hz in the cruise.",
    read: (now2) => ({
      power: on(now2(`AC_BUS_${number}_VOLTS`)) ? "live" : "dead",
      values: [mains(now2(`AC_BUS_${number}_VOLTS`))]
    }),
    rows: [["Voltage", (now2) => mains(now2(`AC_BUS_${number}_VOLTS`))]]
  });
  var inverter = (number) => ({
    id: "inv" + number,
    name: "INV " + number,
    kind: "unit",
    at: [number + 2, 4],
    about: `Makes alternating current of 400 Hz from the ${number === 1 ? "essential bus" : "non-essential bus 2"}.`,
    read: (now2) => on(now2(`INV_${number}_ONLINE`)) ? { power: "live", values: ["On", amps(now2(`INV_${number}_AMPS`))] } : { power: "dead", values: ["Off"], fault: on(now2(`ELEC_INV_${number}_FAIL`)) ? "No output" : void 0 },
    rows: [
      ["Takes", (now2) => amps(now2(`INV_${number}_AMPS`))],
      ["Its button shows", (now2) => on(now2(`ELEC_INV_${number}_OFF`)) ? "OFF" : on(now2(`ELEC_INV_${number}_FAIL`)) ? "FAIL" : "No light"]
    ]
  });
  var inverterBus = (number) => ({
    id: "invBus" + number,
    name: "Inv bus " + number,
    kind: "bus",
    at: [number + 2, 5],
    span: number === 1 ? [2.57, 3.34] : [3.66, 4.43],
    about: "Two buses in one frame, 115 V and 26 V, for instruments and avionics.",
    read: (now2) => ({
      power: on(now2(`INV_BUS_${number}_VOLTS`)) ? "live" : "dead",
      values: [mains(now2(`INV_BUS_${number}_VOLTS`)), mains(now2(`INV_BUS_${number}_LOW_VOLTS`))]
    }),
    rows: [
      ["High voltage", (now2) => mains(now2(`INV_BUS_${number}_VOLTS`))],
      ["Low voltage", (now2) => mains(now2(`INV_BUS_${number}_LOW_VOLTS`))]
    ]
  });
  var parts2 = [
    {
      id: "tru",
      name: "TRU",
      kind: "unit",
      at: [2, 3],
      about: "The transformer rectifier unit. With both generators lost it feeds the essential bus from an alternator.",
      read: (now2) => on(now2("TRU_ONLINE")) ? { power: "live", values: ["On", amps(now2("TRU_AMPS"))] } : { power: "dead", values: ["Off"], fault: Math.round(now2("DC_ESS_FEED")) === 3 ? "No output" : void 0 },
      rows: [
        ["Switch", (now2) => {
          var _a;
          return (_a = SWITCH[Math.round(now2("ELEC_TRU"))]) != null ? _a : "NORM";
        }],
        ["Current", (now2) => amps(now2("TRU_AMPS"))]
      ]
    },
    alternator(0),
    {
      id: "extAc",
      name: "EXT AC",
      kind: "source",
      at: [1, 4],
      about: "The ground unit for alternating current. It feeds both buses, and only while the other ground unit is on.",
      read: (now2) => on(now2("ELEC_EXT_AC_ON")) ? { power: "live", values: ["On"] } : on(now2("ELEC_EXT_AC_AVAIL")) ? { power: "ready", values: ["Ready"] } : { power: "dead", values: ["Unplugged"] },
      rows: [["Feeds the buses", (now2) => on(now2("ELEC_EXT_AC_ON")) ? "Yes" : "No"]]
    },
    alternator(1),
    inverter(1),
    inverter(2),
    mainsBus(1),
    {
      id: "acTie",
      name: "AC tie",
      kind: "unit",
      at: [1, 5],
      about: "Joins both buses when only one has power, with the TIE button in. Two alternators never work on one bus.",
      read: (now2) => on(now2("ELEC_AC_TIE_LEVEL")) ? { power: "live", values: ["Closed"] } : { power: "dead", values: ["Open"] },
      rows: [["Position", (now2) => on(now2("ELEC_AC_TIE_LEVEL")) ? "Closed" : "Open"]]
    },
    mainsBus(2),
    inverterBus(1),
    inverterBus(2)
  ];
  var relay2 = (id, name, about, variable, wanted = 1, leg = 0) => ({
    id,
    name,
    about,
    leg,
    kind: "relay",
    closed: (now2) => Math.round(now2(variable)) === wanted,
    rows: [["Position", (now2) => Math.round(now2(variable)) === wanted ? "Closed" : "Open"]]
  });
  var PICK = "The TRU switch picks the alternator that feeds the unit.";
  var wires2 = [
    { from: "tru", to: "essential", way: [[2, 3], [2, 2]], contact: relay2(
      "truRelay",
      "Essential bus from the TRU",
      "Closes with the TRU switch out of NORM while the alternator works, and then the main buses let go.",
      "DC_ESS_FEED",
      3
    ) },
    {
      from: "alt1",
      to: "tru",
      way: [[0.28, 4], [0.28, 3.5], [1.72, 3.5], [1.72, 3]],
      contact: relay2("truLeft", "TRU switch, LH", PICK, "ELEC_TRU", 0, 1)
    },
    { from: "alt2", to: "tru", way: [[2, 4], [2, 3]], contact: relay2("truRight", "TRU switch, RH", PICK, "ELEC_TRU", 2) },
    {
      from: "alt1",
      to: "ac1",
      way: [[0, 4], [0, 5]],
      contact: relay2("altRelay1", "Line relay, ALT LH", "Joins the alternator to its bus.", "ALT_LH_CLOSED")
    },
    {
      from: "alt2",
      to: "ac2",
      way: [[2, 4], [2, 5]],
      contact: relay2("altRelay2", "Line relay, ALT RH", "Joins the alternator to its bus.", "ALT_RH_CLOSED")
    },
    {
      from: "extAc",
      to: "acTie",
      way: [[1, 4], [1, 5]],
      contact: relay2("extAcRelay", "Ground power relay, AC", "Closes with the EXT AC button in.", "ELEC_EXT_AC_ON")
    },
    { from: "ac1", to: "acTie", way: [[0, 5], [1, 5]] },
    { from: "ac2", to: "acTie", way: [[2, 5], [1, 5]] },
    {
      from: "essential",
      to: "inv1",
      way: [[2.28, 2], [2.28, 2.5], [2.5, 2.5], [2.5, 4], [3, 4]],
      contact: breaker("a22", "A22", "Breaker of inverter 1", 2)
    },
    { from: "extra2", to: "inv2", way: [[4, 2], [4, 4]], contact: breaker("m9", "M9", "Breaker of inverter 2") },
    { from: "inv1", to: "invBus1", way: [[3, 4], [3, 5]] },
    { from: "inv2", to: "invBus2", way: [[4, 4], [4, 5]] },
    { from: "invBus1", to: "invBus2", way: [[3, 5], [4, 5]], contact: relay2(
      "invTie",
      "Inverter bus tie",
      "Closes when only one inverter works, which then feeds both sides.",
      "INV_TIE_CLOSED"
    ) }
  ];

  // src/pages/electrics/index.ts
  var electrics = {
    columns: 5,
    rows: 6,
    parts: [...parts, ...parts2],
    wires: [...wires, ...wires2]
  };

  // src/pages/index.ts
  var PAGES = [
    { id: "electrics", name: "Electrics", icon: ["M13 2 L5 14 L11 14 L10 22 L19 9 L13 9 Z"], scheme: electrics },
    {
      id: "fuel",
      name: "Fuel",
      icon: ["M12 3 C16 9 18 12 18 15 A6 6 0 0 1 6 15 C6 12 8 9 12 3 Z"],
      waiting: "tanks, pumps, valves and the flow to each engine"
    },
    {
      id: "hydraulics",
      name: "Hydraulics",
      icon: ["M7 3 L17 3 L17 12 L7 12 Z", "M12 12 L12 21", "M8 21 L16 21", "M7 8 L17 8"],
      waiting: "pumps, pressures, and what they move"
    },
    {
      id: "air",
      name: "Air",
      icon: ["M3 9 L14 9 A3 3 0 1 0 11 6", "M3 14 L18 14 A3 3 0 1 1 15 17"],
      waiting: "bleed air, packs, cabin pressure and temperatures"
    },
    {
      id: "engines",
      name: "Engines",
      icon: ["M12 9 A3 3 0 1 0 12 15 A3 3 0 1 0 12 9", "M12 9 L12 2", "M12 15 L12 22", "M9 12 L2 12", "M15 12 L22 12"],
      waiting: "both engines, their control units and propellers"
    },
    { id: "aircraft", name: "Aircraft", icon: ["M12 2 L12 22", "M3 12 L21 12", "M8 20 L16 20"] }
  ];

  // src/frame.ts
  var LYING = 1400;
  var STANDING = 980;
  var BAR = 54;
  var DOCK = 80;
  var RAIL = 132;
  var BUTTONS = 104;
  var HEAD = 66;
  var NOTICE = 76;
  var NOTICES = {
    never: [
      "The aircraft's systems do not run",
      "So there are no values to show. The sim's console says why: search it for WASM."
    ],
    still: ["The values stand still", "The sim is paused, or the aircraft's systems have stopped."],
    running: void 0
  };
  var LEGEND = [["live", "Live"], ["ready", "Ready"], ["dead", "No power"], ["fault", "Fault"]];
  var icon = (paths) => h("svg", { viewBox: "0 0 24 24", style: size(38) }, paths.map((d) => h("path", { d })));
  var Frame = class {
    constructor() {
      this.dirt = 0;
      this.page = PAGES[0];
    }
    /** Takes a tap on what is called `name`. True when it was the choice of dirt. */
    press(name) {
      const page = PAGES.find((one) => "page-" + one.id === name);
      if (page) [this.page, this.open] = [page, void 0];
      else if (name.startsWith("dirt")) this.dirt = name === "dirt1" ? 1 : 0;
      else this.open = name === "close" || name === this.open ? void 0 : name;
      return name.startsWith("dirt");
    }
    /** The app on a glass of this many pixels. */
    view(wide, high, now2, pulse) {
      const lying = wide >= high, scale = wide / (lying ? LYING : STANDING), notice = this.page.scheme && NOTICES[pulse];
      const sheet = { wide: Math.round(wide / scale), high: Math.round(high / scale) };
      const room = {
        wide: sheet.wide - (lying ? RAIL : 0),
        high: sheet.high - BAR - DOCK - HEAD - (lying ? 0 : BUTTONS) - (notice ? NOTICE : 0)
      };
      return h(
        "div",
        {
          class: "do328 " + (lying ? "lying" : "standing"),
          style: `width:${sheet.wide}px;height:${sheet.high}px;transform:scale(${scale.toFixed(4)})`
        },
        h("div", { class: "nav" }, PAGES.map((one) => h(
          "div",
          { class: "tab" + (one === this.page ? " here" : ""), role: "button", "data-press": "page-" + one.id },
          icon(one.icon),
          h("span", {}, one.name)
        ))),
        h(
          "div",
          { class: "main" },
          h("div", { class: "title" }, h("h1", {}, this.page.name), this.page.scheme && h(
            "div",
            { class: "legend" },
            LEGEND.map(([kind, word]) => h("span", {}, h(
              "svg",
              { viewBox: "-14 -14 28 28", style: size(28) },
              mark(kind === "fault" ? "live" : kind, kind === "fault", 0, 0)
            ), word))
          )),
          notice && h("div", { class: "notice " + pulse }, h(
            "svg",
            { viewBox: "-16 -16 32 32", style: size(44) },
            mark("ready", pulse === "never", 0, 0)
          ), h("div", {}, h("strong", {}, notice[0]), h("span", {}, notice[1]))),
          h("div", { class: "page", style: `height:${room.high}px` }, this.inside(room, now2, pulse === "never"))
        )
      );
    }
    inside(room, now2, blind) {
      const { scheme, waiting, name } = this.page;
      if (waiting) return [h(
        "div",
        { class: "waiting" },
        h("h2", {}, `${name} is not connected yet`),
        h("p", {}, `This page will show ${waiting}.`)
      )];
      if (!scheme) return [aircraft(this.dirt)];
      return [picture(scheme, room, now2, blind, this.open), this.told(scheme, now2, blind)];
    }
    /** The details stand on the side away from what was tapped. */
    told(scheme, now2, blind) {
      const one = subjects(scheme).find((subject) => subject.id === this.open);
      if (!one) return void 0;
      const wire2 = scheme.wires.find(({ contact: contact2 }) => contact2 === one);
      const column = wire2 ? wire2.way[wire2.way.length - 1][0] : scheme.parts.find((part2) => part2 === one).at[0];
      return details(one, now2, blind, column > (scheme.columns - 1) / 2);
    }
  };

  // src/kit/alive.ts
  var PATIENCE = 3;
  var Alive = class {
    constructor() {
      this.steps = 0;
      this.quiet = 0;
    }
    /** The state, `seconds` after the last look. */
    look(steps, seconds) {
      this.quiet = steps === this.steps ? this.quiet + seconds : 0;
      this.steps = steps;
      return steps <= 0 ? "never" : this.quiet >= PATIENCE ? "still" : "running";
    }
  };

  // src/screen.ts
  var EVERY = 250;
  var Screen = class {
    constructor(glass, now2, chosen) {
      this.frame = new Frame();
      this.alive = new Alive();
      this.last = -EVERY;
      [this.glass, this.now, this.shown] = [glass, now2, new Shown(glass)];
      glass.addEventListener("click", (event) => {
        const name = pressed(event.target);
        if (!name) return;
        if (this.frame.press(name)) chosen(this.frame.dirt);
        this.draw(0);
      });
    }
    /** To be called often, with a clock in milliseconds. */
    tick(time) {
      const gone = time - this.last;
      if (gone >= 0 && gone < EVERY) return;
      this.last = time;
      this.draw(Math.min(Math.max(gone, 0), 2 * EVERY) / 1e3);
    }
    /** `seconds` since the last look. After a time in which nobody looked it counts as short. */
    draw(seconds) {
      const { clientWidth: wide, clientHeight: high } = this.glass;
      if (!wide || !high) return;
      this.shown.show(this.frame.view(wide, high, this.now, this.alive.look(this.now("SYSTEMS_STEPS"), seconds)));
    }
  };

  // src/sim.ts
  var KEY = "do328.dirt";
  var now = (name) => SimVar.GetSimVarValue("L:DO328_" + name, "number") || 0;
  var storedDirt = () => GetStoredData(KEY) === "1" ? 1 : 0;
  function keepDirt(dirt) {
    SetStoredData(KEY, String(dirt));
    setDirt(dirt);
  }
  function setDirt(dirt) {
    void SimVar.SetSimVarValue("L:" + DIRT, "number", dirt);
  }

  // src/app.ts
  var NAME = "Do328Systems";
  var HOME = `coui://html_ui/efb_ui/efb_apps/${NAME}/`;
  var MODELS = ["328"];
  var PAUSE = 100;
  var TRIES = 300;
  function make2({ DisplayComponent, FSComponent, Subject }) {
    class View extends DisplayComponent {
      constructor() {
        super(...arguments);
        this.pageKeyActions = /* @__PURE__ */ new Map();
        this.glass = FSComponent.createRef();
      }
      render() {
        return FSComponent.buildComponent("div", { ref: this.glass, class: "do328-glass" });
      }
      onAfterRender(node) {
        super.onAfterRender(node);
        this.screen = new Screen(this.glass.instance, now, keepDirt);
        this.onResume();
      }
      onOpen() {
        this.onResume();
      }
      onResume() {
        if (this.screen) setDirt(this.screen.frame.dirt = storedDirt());
      }
      onUpdate(time) {
        var _a;
        (_a = this.screen) == null ? void 0 : _a.tick(time);
      }
      onClose() {
      }
      onPause() {
      }
      handlePageKeyAction() {
        return false;
      }
      routeGamepadInteractionEvent() {
      }
    }
    return class App {
      constructor() {
        this.BootMode = 0;
        // cold: the page is made when somebody opens it
        this.SuspendMode = 0;
        // sleep: it is kept when somebody leaves it
        this.available = Subject.create(true);
        this.name = "Do 328 systems";
        this.internalName = NAME;
        this.icon = HOME + "icon.svg";
        this.compatibleAircraftModels = MODELS;
        this.favoriteIndex = -1;
        this.isReady = false;
      }
      async _install(props) {
        var _a;
        [this.bus, this.options, this.units] = [props.bus, props.options, props.unitsSettingManager];
        this.favoriteIndex = (_a = props.favoriteIndex) != null ? _a : -1;
        await this.install();
        this.isReady = true;
      }
      /** The choice of the last flight counts even when nobody opens the app. */
      async install() {
        setDirt(storedDirt());
        await window.EFB_API.loadCss(HOME + NAME + ".css");
      }
      get unitsSettingsManager() {
        return this.units;
      }
      render() {
        return FSComponent.buildComponent(View, { bus: this.bus });
      }
    };
  }
  function signIn(tries) {
    try {
      window.EFB_API.use(make2(window.msfssdk));
    } catch (error) {
      if (tries > 0) setTimeout(() => signIn(tries - 1), PAUSE);
      else console.error("Do 328: the tablet did not take the app", error);
    }
  }
  signIn(TRIES);
})();
