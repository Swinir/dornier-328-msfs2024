// Written by tablet/tools/build.mjs. Do not edit by hand.
"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value2) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value: value2 }) : obj[key] = value2;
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
      ["BUS_2", "U1", "RMU2 PRI(A24)", "5", "BREAKER_REAR_U1"],
      ["BUS_2", "U2", "AUDIO 2", "2", "BREAKER_REAR_U2"],
      ["BUS_2", "U3", "GPWS IND", "1", "BREAKER_REAR_U3"],
      ["BUS_2", "U5", "ACCEL", "1", "BREAKER_REAR_U5"],
      ["BUS_2", "V1", "ANTI COLL LTS", "3", "BREAKER_REAR_V1"],
      ["BUS_2", "V2", "STROBE LTS", "5", "BREAKER_REAR_V2"],
      ["BUS_2", "V3", "WING INSP LTS", "10", "BREAKER_REAR_V3"],
      ["BUS_2", "V4", "BOARD LTS", "5", "BREAKER_REAR_V4"],
      ["BUS_2", "V5", "DIMMER PRI(D3)", "15", "BREAKER_REAR_V5"],
      ["BUS_2", "V7", "PROXI B", "5", "BREAKER_REAR_V7"],
      ["BUS_2", "V8", "PROXI D", "5", "BREAKER_REAR_V8"],
      ["BUS_2", "W1", "ENG TQ RH PRI(D24)", "3", "BREAKER_REAR_W1"],
      ["BUS_2", "W3", "A-SKID SEC(C3)", "5", "BREAKER_REAR_W3"],
      ["BUS_2", "W5", "WS HEAT FRONT RH", "2", "BREAKER_REAR_W5"],
      ["BUS_2", "W6", "STBY PITOT HEAT", "10", "BREAKER_REAR_W6"],
      ["BUS_2", "W7", "WIPER RH", "10", "BREAKER_REAR_W7"],
      ["BUS_2", "W8", "EL-HORN RH", "2", "BREAKER_REAR_W8"],
      ["BUS_2", "X1", "ECS PACK RH", "2", "BREAKER_REAR_X1"],
      ["BUS_2", "X3", "X-BLEED PRI(E16)", "2", "BREAKER_REAR_X3"],
      ["BUS_2", "X5", "ENG BLEED RH", "5", "BREAKER_REAR_X5"],
      ["BUS_2", "X6", "CAB PRSS AUX(D5)", "3", "BREAKER_REAR_X6"],
      ["BUS_2", "Y1", "APU START", "3", "BREAKER_REAR_Y1"],
      ["BUS_2", "Y2", "APU ECU", "10", "BREAKER_REAR_Y2"],
      ["BUS_2", "Y3", "APU GCU", "10", "BREAKER_REAR_Y3"],
      ["BUS_2", "Y4", "APU PWR", "5", "BREAKER_REAR_Y4"],
      ["BUS_2", "Y5", "APU BLEED", "2", "BREAKER_REAR_Y5"],
      ["BUS_2", "Y6", "APU BLEED LEAK DET", "1", "BREAKER_REAR_Y6"],
      ["BUS_2", "Z1", "AC EXT", "5", "BREAKER_REAR_Z1"],
      ["BUS_2", "Z2", "GCU 1", "10", "BREAKER_REAR_Z2"],
      ["BUS_2", "Z4", "WATER WASTE", "3", "BREAKER_REAR_Z4"],
      ["BUS_2", "Z6", "REFUEL LH", "3", "BREAKER_REAR_Z6"],
      ["BUS_2", "Z8", "SMOKE DET LAVAT", "1", "BREAKER_REAR_Z8"],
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
      ["NON_ESS_2", "R9", "AOA HEAT RH", "10", "BREAKER_WALL_R_R9"],
      ["NON_ESS_2", "X2", "FLOW MODE AUX(E3)", "2", "BREAKER_REAR_X2"],
      ["NON_ESS_2", "X4", "CKPT TEMP CTL", "2", "BREAKER_REAR_X4"],
      ["INV_BUS_1", "S1", "ELV TRIM IND LH", "1", "BREAKER_REAR_S1"],
      ["INV_BUS_1", "S2", "AIL TRIM IND", "1", "BREAKER_REAR_S2"],
      ["INV_BUS_1", "S5", "GPWS", "1", "BREAKER_REAR_S5"],
      ["INV_BUS_1", "S7", "TCAS", "2", "BREAKER_REAR_S7"],
      ["INV_BUS_2", "T1", "ELV TRIM IND RH", "1", "BREAKER_REAR_T1"],
      ["INV_BUS_2", "T2", "RUDDER TRIM IND", "1", "BREAKER_REAR_T2"],
      ["INV_BUS_2", "T5", "FDR", "1", "BREAKER_REAR_T5"],
      ["INV_BUS_2", "T6", "CVR", "1", "BREAKER_REAR_T6"]
    ]
  };

  // src/kit/scheme.ts
  function subjects(scheme) {
    const found2 = [...scheme.parts];
    for (const { contact: contact2 } of scheme.wires) if (contact2) found2.push(contact2);
    return found2;
  }
  var on = (value2) => value2 > 0.5;
  var plain = (value2, places = 0) => value2.toFixed(places).replace(/^-(0(\.0+)?)$/, "$1");
  var volts = (value2) => plain(value2, 1) + " V";
  var mains = (value2) => plain(value2) + " V";
  var amps = (value2) => plain(value2) + " A";
  var percent = (value2) => plain(value2) + " %";
  var degrees = (value2) => plain(value2) + " \xB0C";
  var hertz = (value2) => plain(value2) + " Hz";
  var kilos = (value2) => plain(value2) + " kg";
  var hourly = (value2) => plain(value2) + " kg/h";
  var psi = (value2) => plain(value2) + " psi";
  var fine = (value2) => plain(value2, 1) + " psi";
  var feet = (value2) => plain(value2) + " ft";
  var angle = (value2) => plain(value2) + "\xB0";
  var yes = (value2) => on(value2) ? "Yes" : "No";

  // src/kit/breakers.ts
  var find = (place) => {
    const one2 = breakers_default.breakers.find((one3) => one3[1] === place);
    if (!one2) throw new Error("no circuit breaker " + place);
    return one2;
  };
  var amperes = (place) => find(place)[3];
  var isOut = (place) => (now2) => on(now2(find(place)[4]));
  var powered = (...places) => (now2) => places.some((place) => !isOut(place)(now2) && on(now2(`DC_${find(place)[0]}_LIVE`)));
  var plugs = (...places) => places.map((place) => ["Breaker " + place, (now2) => isOut(place)(now2) ? "Pulled" : "In"]);
  var ofBus = (bus2) => breakers_default.breakers.filter((one2) => one2[0] === bus2);

  // src/kit/geometry.ts
  var WIDE = 0.86;
  var HIGH = 0.56;
  var LEAST = 70;
  var MOST = 100;
  var cell = (scheme, sheet2) => [sheet2.wide / scheme.columns, sheet2.high / scheme.rows];
  function spot(scheme, sheet2, [column2, row5]) {
    const [wide, high] = cell(scheme, sheet2);
    return [(column2 + 0.5) * wide, (row5 + 0.5) * high];
  }
  function box(scheme, sheet2, part4) {
    var _a;
    const [wide, high] = cell(scheme, sheet2), [column2, row5] = part4.at;
    const [from, to] = (_a = part4.span) != null ? _a : [column2 - WIDE / 2, column2 + WIDE / 2];
    const tall = Math.min(MOST, Math.max(LEAST, HIGH * high));
    return { x: (from + 0.5) * wide, y: (row5 + 0.5) * high - tall / 2, wide: (to - from) * wide, high: tall };
  }
  function edge({ x: x2, y: y2, wide, high }, inside, next) {
    if (Math.abs(next[0] - inside[0]) < 1) return [inside[0], next[1] > inside[1] ? y2 + high : y2];
    return [next[0] > inside[0] ? x2 + wide : x2, inside[1]];
  }
  function way(scheme, sheet2, wire2) {
    const spots = wire2.way.map((place) => spot(scheme, sheet2, place));
    const at = (id) => box(scheme, sheet2, scheme.parts.find((part4) => part4.id === id));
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

  // src/kit/letters.ts
  var WIDTHS = {
    250: "ijlI.,' ",
    340: "frt-\xB0",
    510: "ckszvxy",
    560: "abdeghnopquJFELTZ0123456789",
    640: "ABCDPRSUVXYK",
    710: "GHNOQ%w",
    880: "mMW"
  };
  var long = (text, size2) => [...text].reduce((sum, one2) => {
    var _a, _b;
    return sum + Number((_b = (_a = Object.entries(WIDTHS).find(([, letters]) => letters.includes(one2))) == null ? void 0 : _a[0]) != null ? _b : 600);
  }, 0) / 1e3 * size2;
  var fitting = (text, size2, room2) => Math.min(size2, Math.floor(size2 * room2 / long(text, size2)));

  // src/kit/tree.ts
  function flat(children, into = []) {
    for (const child of children) {
      if (Array.isArray(child)) flat(child, into);
      else if (child || child === "") into.push(child);
    }
    return into;
  }
  function h(tag, attributes = {}, ...children) {
    const kept4 = {};
    for (const [name, value2] of Object.entries(attributes)) {
      if (value2 !== void 0 && value2 !== false) kept4[name] = String(value2);
    }
    return { tag, attributes: kept4, children: flat(children) };
  }
  var SVG = "http://www.w3.org/2000/svg";
  function make(node, inside) {
    if (typeof node === "string") return document.createTextNode(node);
    const drawn = node.tag === "svg" || inside.namespaceURI === SVG;
    const made = drawn ? document.createElementNS(SVG, node.tag) : document.createElement(node.tag);
    for (const [name, value2] of Object.entries(node.attributes)) made.setAttribute(name, value2);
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
    for (const [name, value2] of Object.entries(next.attributes)) {
      if (old.attributes[name] !== value2) target.setAttribute(name, value2);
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
  var NAME = 23;
  var points = (spots) => spots.map(([x2, y2]) => `${x2.toFixed(1)},${y2.toFixed(1)}`).join(" ");
  var line = (from, to, kind) => h("polyline", { points: points([from, to]), class: kind });
  var size = (pixels) => `width:${pixels}px;height:${pixels}px`;
  function mark(power, fault, x2, y2) {
    if (fault) {
      return h(
        "g",
        { class: "fault" },
        h("polygon", { points: points([[x2, y2 - 11], [x2 + 12, y2 + 10], [x2 - 12, y2 + 10]]) }),
        h("rect", { x: x2 - 1.5, y: y2 - 4, width: 3, height: 7, class: "cut" }),
        h("rect", { x: x2 - 1.5, y: y2 + 5, width: 3, height: 3, class: "cut" })
      );
    }
    if (power === "dead") return h("rect", { x: x2 - 8, y: y2 - 2, width: 16, height: 4, class: "dead" });
    return h("circle", { cx: x2, cy: y2, r: power === "live" ? 8 : 6.5, class: power });
  }
  var sign = (count2, x2, y2) => h(
    "g",
    { class: "pulled" },
    h("rect", { x: x2 - 32, y: y2 - 9, width: 12, height: 7 }),
    h("rect", { x: x2 - 29, y: y2 - 2, width: 6, height: 9 }),
    h("text", { x: x2 - 14, y: y2 + 7 }, String(count2))
  );
  function part(one2, { x: x2, y: y2, wide, high }, now2, blind, picked) {
    var _a, _b;
    const seen = blind ? { power: "dead", values: ["-"] } : one2.read(now2);
    const { power, fault, values } = seen, count2 = blind ? 0 : (_b = (_a = one2.pulled) == null ? void 0 : _a.call(one2, now2)) != null ? _b : 0, top = y2 + high * 0.42, low = y2 + high * 0.84;
    return h(
      "g",
      {
        "data-press": one2.id,
        class: `part ${one2.kind} ${power}${fault ? " fault" : ""}${picked ? " picked" : ""}`
      },
      h("rect", { x: x2, y: y2, width: wide, height: high, rx: one2.kind === "source" ? 14 : 3, class: "body" }),
      one2.kind === "bus" && h("rect", { x: x2, y: y2, width: wide, height: 8, class: "bar" }),
      h("text", {
        x: x2 + 12,
        y: top,
        class: "name",
        style: `font-size:${fitting(one2.name, NAME, wide - 44)}px`
      }, one2.name),
      !blind && mark(power, !!fault, x2 + wide - 20, top - 8),
      count2 > 0 && sign(count2, x2 + wide - 34, top - 8),
      fault ? h("text", { x: x2 + 12, y: low, class: "value" }, fault) : values.map((value2, i) => h("text", { x: i ? x2 + wide - 12 : x2 + 12, y: low, class: i ? "value right" : "value" }, value2))
    );
  }
  function valve(place, open2) {
    const [x2, y2] = place(0, 0);
    return [
      h("circle", { cx: x2, cy: y2, r: 14, class: "body" }),
      open2 ? line(place(-14, 0), place(14, 0), "blade") : line(place(0, -14), place(0, 14), "blade")
    ];
  }
  function contact(one2, corners, power, now2, blind, picked) {
    var _a, _b, _c;
    const { at: [x2, y2], long: long2, level } = middle(corners, (_a = one2.leg) != null ? _a : 0), HALF = Math.min(LONG, long2 / 2 - SEEN);
    const closed = !blind && one2.passes(now2);
    const place = (along, aside) => level ? [x2 + along, y2 + aside] : [x2 + aside, y2 + along];
    if (blind) {
      return h(
        "g",
        { "data-press": one2.id, class: "contact" + (picked ? " picked" : "") },
        h("rect", { x: x2 - REACH, y: y2 - REACH, width: 2 * REACH, height: 2 * REACH, class: "reach" }),
        [-HALF, HALF].map((along) => h("circle", { cx: place(along, 0)[0], cy: place(along, 0)[1], r: 4, class: "gone" }))
      );
    }
    const broken2 = (_c = (_b = one2.fault) == null ? void 0 : _b.call(one2, now2)) != null ? _c : one2.kind === "fuse" && !closed;
    const state2 = `${closed ? "passes" : "stops"} ${broken2 ? "fault" : closed ? power : ""}`.trim();
    const kind = `contact ${one2.kind} ${state2}${picked ? " picked" : ""}`;
    const size2 = (long3, thick) => level ? { width: long3, height: thick } : { width: thick, height: long3 };
    const [left, top] = level ? [x2 - HALF, y2 - 9] : [x2 - 9, y2 - HALF];
    return h(
      "g",
      { "data-press": one2.id, class: kind },
      h("rect", { x: x2 - REACH, y: y2 - REACH, width: 2 * REACH, height: 2 * REACH, class: "reach" }),
      line(place(-HALF, 0), place(HALF, 0), "gap"),
      one2.kind === "valve" ? valve(place, closed) : one2.kind === "fuse" ? [
        h("rect", __spreadProps(__spreadValues({ x: left, y: top }, size2(2 * HALF, 18)), { rx: 4, class: "body" })),
        closed ? line(place(-HALF, 0), place(HALF, 0), "blade") : [line(place(-HALF, 0), place(-7, 0), "blade"), line(place(7, 0), place(HALF, 0), "blade")]
      ] : [
        line(place(-HALF + 2, 0), closed ? place(HALF - 2, 0) : place(HALF - 4, -18), "blade"),
        [-HALF, HALF].map((along) => h(
          "circle",
          { cx: place(along, 0)[0], cy: place(along, 0)[1], r: 5, class: "post" }
        )),
        one2.kind === "breaker" && h(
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
  function halves([from, to], one2, passes, flows) {
    if (flows) {
      const full = (end) => end === "dead" ? "dead" : "ready";
      if (!passes) return [full(from), full(to)];
      const state2 = from === "live" && to === "live" ? "live" : full(from);
      return [state2, state2];
    }
    const better = from === "live" || to === "live" ? "live" : "dead";
    return !one2.contact ? [from, from] : passes ? [better, better] : [from, to];
  }
  function wire(one2, scheme, sheet2, power, now2, blind, open2) {
    var _a, _b;
    const corners = way(scheme, sheet2, one2), ends = [power(one2.from), power(one2.to)];
    const closed = one2.contact ? !blind && one2.contact.passes(now2) : true;
    const [first, second] = halves(ends, one2, closed, scheme.flows);
    const leg = (_b = (_a = one2.contact) == null ? void 0 : _a.leg) != null ? _b : 0, at = middle(corners, leg).at;
    const half = (spots, state2) => h(
      "polyline",
      { points: points(spots), class: "wire " + state2 }
    );
    const lines = !one2.contact ? [half(corners, first)] : [half([...corners.slice(0, leg + 1), at], first), half([at, ...corners.slice(leg + 1)], second)];
    return { live: closed && first === "live", lines: h("g", {}, lines), contact: one2.contact && contact(one2.contact, corners, first, now2, blind, open2 === one2.contact.id) };
  }
  function picture(scheme, sheet2, now2, blind, open2) {
    const power = (id) => blind ? "dead" : scheme.parts.find((one2) => one2.id === id).read(now2).power;
    const wires7 = scheme.wires.map((one2) => wire(one2, scheme, sheet2, power, now2, blind, open2));
    const order3 = [...wires7].sort((one2, other) => Number(one2.live) - Number(other.live));
    return h(
      "svg",
      {
        class: "scheme",
        viewBox: `0 0 ${sheet2.wide} ${sheet2.high}`,
        width: sheet2.wide,
        height: sheet2.high,
        style: `width:${sheet2.wide}px;height:${sheet2.high}px`
      },
      order3.map((one2) => one2.lines),
      wires7.map((one2) => one2.contact),
      scheme.parts.map((one2) => part(one2, box(scheme, sheet2, one2), now2, blind, open2 === one2.id))
    );
  }

  // src/kit/details.ts
  var NAMED = 6;
  function breakers(bus2, now2) {
    const mine = ofBus(bus2), out = mine.filter((one2) => on(now2(one2[4])));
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
  var details = (one2, now2, blind, left) => h(
    "div",
    { class: "details " + (left ? "left" : "right") },
    h(
      "div",
      { class: "head" },
      h("h2", {}, one2.name),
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
    h("p", {}, one2.about),
    one2.rows.map(([label, value2]) => h(
      "div",
      { class: "row" },
      h("span", { class: "grow" }, label),
      h("span", { class: "number" }, blind ? "-" : value2(now2))
    )),
    one2.breakers && !blind && breakers(one2.breakers, now2)
  );

  // src/pages/aircraft.ts
  var DIRT = "DO328_DIRT";
  var PEDALS = "DO328_PEDALS_REAL";
  var STATE_OFF = "DO328_STATE_OFF";
  var STATE_FAILURES = "DO328_STATE_FAILURES";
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
        STREAKS.map(([i, long2, wide, dark]) => h("path", {
          class: "streak",
          "fill-opacity": dark,
          transform: `translate(${rivets[i]} 70)`,
          d: `M${-wide} 0 L${wide} 0 Q${wide} ${long2 / 2} 0 ${long2} Q${-wide} ${long2 / 2} ${-wide} 0 Z`
        })),
        h("path", { d: "M0 54 L400 54 L400 63 L0 65 Z", class: "streak", "fill-opacity": 0.25 })
      ],
      h("polyline", { points: "0,58 400,58", class: "seam" }),
      rivets.map((x2) => h("circle", { cx: x2, cy: 70, r: 3.5, class: "rivet" }))
    );
  }
  var COLUMNS = [["L", "Captain's column"], ["R", "First officer's column"]];
  var away = (side, now2) => now2("YOKE_HIDDEN_" + side) > 0.5;
  function column(name, now2) {
    const one2 = COLUMNS.find(([side]) => "column-" + side === name);
    if (!one2) return [];
    return [{ variable: "L:DO328_YOKE_HIDDEN_" + one2[0], unit: "number", value: away(one2[0], now2) ? 0 : 1 }];
  }
  var pedals = (now2) => [{ variable: "L:" + PEDALS, unit: "number", value: now2("PEDALS_REAL") > 0.5 ? 0 : 1 }];
  function state(name, now2) {
    if (name === "forget") return [{ variable: "L:DO328_STATE_FORGET", unit: "number", value: 1 }];
    const [variable, short2] = name === "state" ? [STATE_OFF, "STATE_OFF"] : [STATE_FAILURES, "STATE_FAILURES"];
    return [{ variable: "L:" + variable, unit: "number", value: now2(short2) > 0.5 ? 0 : 1 }];
  }
  function kept(now2, asked) {
    const on3 = !(now2("STATE_OFF") > 0.5), broken2 = now2("STATE_FAILURES") > 0.5, forgotten = now2("STATE_FORGET") > 0.5;
    return h(
      "div",
      { class: "pair" },
      h(
        "div",
        { class: "choice" + (on3 ? " chosen" : ""), role: "button", "aria-pressed": String(on3), "data-press": "state" },
        h("div", { class: "line" }, h("h2", {}, "Keep switches and breakers"), h(
          "span",
          { class: "tick" },
          on3 ? "On" : "Off"
        ))
      ),
      h(
        "div",
        {
          class: "choice" + (broken2 ? " chosen" : ""),
          role: "button",
          "aria-pressed": String(broken2),
          "data-press": "state-failures"
        },
        h("div", { class: "line" }, h("h2", {}, "Keep failed parts"), h("span", { class: "tick" }, broken2 ? "On" : "Off"))
      ),
      h(
        "div",
        { class: "choice", role: "button", "data-press": "forget" },
        h("div", { class: "line" }, h("h2", {}, "Reset this livery"), h(
          "span",
          { class: "tick" },
          forgotten ? "Done: the next flight starts as new" : asked ? "Tap again to reset" : "Reset"
        ))
      )
    );
  }
  var aircraft = (chosen, now2, asked = false) => h(
    "div",
    { class: "choices" },
    h("p", {}, "How the outside of the aircraft looks. The tablet keeps your choice for the next flights."),
    h("div", { class: "pair" }, CHOICES.map(({ dirt, name, about }) => h(
      "div",
      {
        class: "choice" + (dirt === chosen ? " chosen" : ""),
        role: "button",
        "aria-pressed": String(dirt === chosen),
        "data-press": "dirt" + dirt
      },
      skin(dirt),
      h(
        "div",
        { class: "line" },
        h("h2", {}, name),
        dirt === chosen && h("span", { class: "tick" }, h(
          "svg",
          { viewBox: "0 0 24 24", style: size(28) },
          h("polyline", { points: "4,13 10,19 20,6" })
        ), "Chosen")
      ),
      h("p", {}, about)
    ))),
    h("p", { class: "columns" }, "A column can go out of the way of the screens. The controls work all the same."),
    h("div", { class: "pair" }, COLUMNS.map(([side, name]) => h(
      "div",
      {
        class: "choice" + (away(side, now2) ? " chosen" : ""),
        role: "button",
        "aria-pressed": String(away(side, now2)),
        "data-press": "column-" + side
      },
      h(
        "div",
        { class: "line" },
        h("h2", {}, name),
        h("span", { class: "tick" }, away(side, now2) ? "Hidden" : "Shown")
      )
    ))),
    h("p", { class: "columns" }, "On the ground: without an axis for the tiller, leave the pedals working it."),
    h(
      "div",
      { class: "pair" },
      h(
        "div",
        {
          class: "choice" + (now2("PEDALS_REAL") > 0.5 ? "" : " chosen"),
          role: "button",
          "aria-pressed": String(!(now2("PEDALS_REAL") > 0.5)),
          "data-press": "pedals"
        },
        h(
          "div",
          { class: "line" },
          h("h2", {}, "Rudder pedals work the tiller"),
          h("span", { class: "tick" }, now2("PEDALS_REAL") > 0.5 ? "Off: 10 degrees" : "On: 60 degrees")
        )
      ),
      h(
        "div",
        { class: "choice", role: "button", "data-press": "lever-open" },
        h("div", { class: "line" }, h("h2", {}, "Hardware power levers"), h("span", { class: "tick" }, "Calibrate"))
      )
    ),
    h("p", { class: "columns" }, "A flight that starts cold on the ground has the cockpit as this livery left it."),
    kept(now2, asked)
  );

  // src/pages/autopilot.ts
  var OURS = "DO328_AP_OURS";
  var BY_EVENT = "DO328_AP_BY_EVENT";
  var FLOWN = {
    FLOWN_PITCH: ["PLANE PITCH DEGREES", "degrees"],
    FLOWN_BANK: ["PLANE BANK DEGREES", "degrees"]
  };
  var CHOICES2 = [
    { ours: 0, name: "The simulator's", about: "Flown in the simulator since version 0.1. It can follow the route." },
    { ours: 1, name: "The Dornier's", about: "Modes and limits of the real one. New, and little flown yet. NAV flies the route of the flight management unit, not yet its heights." }
  ];
  var WAYS = [[0, "As a variable"], [1, "By an event"]];
  var STATES = ["Off", "On", "Pilot steers"];
  function choose(name) {
    var _a;
    const [, what, value2] = (_a = /^auto-(ours|way)-([01])$/.exec(name)) != null ? _a : [];
    if (!what) return [];
    return [{ variable: "L:" + (what === "ours" ? OURS : BY_EVENT), unit: "number", value: Number(value2) }];
  }
  function angle2(value2, more, less) {
    const size2 = Math.abs(value2).toFixed(1);
    return size2 === "0.0" ? "0.0\xB0" : `${size2}\xB0 ${value2 > 0 ? more : less}`;
  }
  var row = (name, asked, flown) => h(
    "div",
    { class: "sum" },
    h("span", { class: "grow" }, name),
    h("span", { class: "most" }, asked),
    h("span", { class: "most" }, flown)
  );
  function autopilot(now2) {
    var _a;
    const ours = now2("AP_OURS") > 0.5 ? 1 : 0, way2 = now2("AP_BY_EVENT") > 0.5 ? 1 : 0;
    const state2 = (_a = STATES[Math.round(now2("FGC_AP"))]) != null ? _a : STATES[0], flies = state2 === STATES[1];
    const asks = (value2, more, less) => flies ? angle2(value2, more, less) : "\u2013";
    return h(
      "div",
      { class: "choices" },
      h("p", {}, "Who flies while the autopilot is on. A change takes it off. The tablet keeps your choice."),
      h("div", { class: "pair" }, CHOICES2.map((one2) => h(
        "div",
        {
          class: "choice" + (one2.ours === ours ? " chosen" : ""),
          role: "button",
          "aria-pressed": String(one2.ours === ours),
          "data-press": "auto-ours-" + one2.ours
        },
        h(
          "div",
          { class: "line first" },
          h("h2", {}, one2.name),
          one2.ours === ours && h("span", { class: "tick" }, "Chosen")
        ),
        h("p", {}, one2.about)
      ))),
      ours === 1 && h(
        "div",
        { class: "follows" },
        h(
          "div",
          { class: "sum head" },
          h("span", { class: "grow" }, "Autopilot: " + state2),
          h("span", { class: "most" }, "Asked for"),
          h("span", { class: "most" }, "Flown")
        ),
        row("Pitch", asks(now2("FGC_PITCH"), "up", "down"), angle2(-now2("FLOWN_PITCH"), "up", "down")),
        row("Bank", asks(now2("FGC_BANK"), "right", "left"), angle2(-now2("FLOWN_BANK"), "right", "left")),
        h(
          "div",
          { class: "chips" },
          h("span", { class: "says wide" }, "How the simulator is told the pitch"),
          WAYS.map(([value2, name]) => h("div", {
            class: "chip" + (value2 === way2 ? " chosen" : ""),
            role: "button",
            "aria-pressed": String(value2 === way2),
            "data-press": "auto-way-" + value2
          }, name))
        ),
        h("p", {}, "Try the other way when the nose does not go where it is asked to.")
      )
    );
  }

  // src/simbrief.ts
  var LONGEST = 8;
  var address = (pilot) => `https://www.simbrief.com/api/xml.fetcher.php?userid=${pilot.replace(/\D/g, "")}&json=1`;
  var POUNDS = { lbs: 1, kgs: 2.20462 };
  var part2 = (of, name) => {
    const found2 = typeof of === "object" && of ? of[name] : void 0;
    return typeof found2 === "object" && found2 ? found2 : {};
  };
  var number = (value2) => typeof value2 === "number" || typeof value2 === "string" && value2.trim() !== "" ? Number(value2) : NaN;
  var word = (value2) => typeof value2 === "string" || typeof value2 === "number" ? String(value2).trim().slice(0, 12) : "";
  function read(answer) {
    var _a, _b, _c;
    const weights = part2(answer, "weights"), general = part2(answer, "general");
    const status = String((_a = part2(answer, "fetch").status) != null ? _a : "");
    if (/unknown user/i.test(status)) return "SimBrief does not know this Pilot ID.";
    if (status && status !== "Success") return "SimBrief says: " + status.replace(/^error:\s*/i, "").slice(0, 80);
    const pounds = POUNDS[word(part2(answer, "params").units).toLowerCase()];
    const people = number((_b = weights.pax_count_actual) != null ? _b : weights.pax_count), dry = number(weights.est_zfw);
    const cargo = number(weights.cargo) * pounds, fuel3 = number(part2(answer, "fuel").plan_ramp) * pounds;
    if (![people, cargo, fuel3].every((value2) => value2 >= 0 && value2 < 1e6)) {
      return "The answer of SimBrief has no passengers, baggage or fuel that this page can read.";
    }
    const made = number(part2(answer, "params").time_generated);
    return {
      flight: word(general.icao_airline) + word(general.flight_number),
      from: word(part2(answer, "origin").icao_code),
      to: word(part2(answer, "destination").icao_code),
      type: word((_c = part2(answer, "aircraft").icaocode) != null ? _c : part2(answer, "aircraft").icao_code),
      made: made > 0 ? made : 0,
      people: Math.round(people),
      cargo,
      fuel: fuel3,
      dry: dry > 0 ? dry * pounds : 0
    };
  }

  // src/pages/ground_plan.ts
  var WIDE2 = 250;
  var HIGH2 = 236;
  var both = (half) => [...half, ...[...half].reverse().map(([x2, y2]) => [-x2, y2])].map((spot3) => spot3.join(",")).join(" ");
  var BODY = "M0 0 C5 3 10 14 12 32 L12 145 C11 172 5 196 0 210 C-5 196 -11 172 -12 145 L-12 32 C-10 14 -5 3 0 0 Z";
  var WING = both([[0, 77], [41, 77], [93, 83], [105, 94], [104, 97], [35, 100], [0, 100]]);
  var TAIL = both([[0, 192], [30, 198], [34, 206], [33, 209], [0, 209]]);
  var NACELLE = "M-4 52 L4 52 L6 64 L6 96 L3 112 L-3 112 L-6 96 L-6 64 Z";
  var DOORS = [["door0", -1, 40, 8], ["door1", -1, 143, 10], ["door2", 1, 126, 7]];
  var VEHICLES = [
    ["power", -46, 20, 20, 26, [[-36, 25], [-10, 25]]],
    ["fuel", 80, 40, 22, 52, [[74, 66], [66, 80]]],
    ["baggage", -50, 143, 50, 14, [[-25, 143], [-13, 143]]],
    ["catering", 46, 126, 50, 20, [[21, 126], [13, 126]]],
    ["tug", 0, -16, 16, 18, [[0, -7], [0, 16]]]
  ];
  function plan(state2, high) {
    return h(
      "svg",
      {
        class: "plan",
        viewBox: `${-WIDE2 / 2} -28 ${WIDE2} ${HIGH2 + 6}`,
        style: `width:${Math.round(high * WIDE2 / (HIGH2 + 6))}px;height:${high}px`
      },
      h("polygon", { points: TAIL, class: "skin" }),
      h("path", { d: BODY, class: "skin" }),
      h("polygon", { points: WING, class: "skin" }),
      [-1, 1].map((side) => h(
        "g",
        { transform: `translate(${side * 35.4} 0)` },
        h("path", { d: NACELLE, class: "skin" }),
        h("path", { d: "M-18 54.5 L18 54.5", class: "blades" })
      )),
      h("path", { d: "M-7 19 Q0 13 7 19 L6 24 Q0 20 -6 24 Z", class: "glass" }),
      VEHICLES.map(([id, x2, y2, wide, long2, [from, to]]) => {
        const { power } = state2(id);
        return h(
          "g",
          { class: "vehicle " + power },
          h("polyline", { points: `${from.join(",")} ${to.join(",")}`, class: "line" }),
          h("rect", { x: x2 - wide / 2, y: y2 - long2 / 2, width: wide, height: long2, rx: 3 })
        );
      }),
      DOORS.map(([id, side, back, long2]) => {
        const { power } = state2(id), out = side * (power === "dead" ? 11 : 15);
        return h("rect", {
          x: Math.min(out, out + side * 3),
          y: back - long2 / 2,
          width: 3,
          height: long2,
          class: "door " + power
        });
      })
    );
  }

  // src/pages/ground.ts
  var GIVEN = {
    GROUND_DOOR_0: ["A:INTERACTIVE POINT OPEN:0", "percent"],
    GROUND_DOOR_GOAL_0: ["A:INTERACTIVE POINT GOAL:0", "percent"],
    GROUND_DOOR_1: ["A:INTERACTIVE POINT OPEN:1", "percent"],
    GROUND_DOOR_GOAL_1: ["A:INTERACTIVE POINT GOAL:1", "percent"],
    GROUND_DOOR_2: ["A:INTERACTIVE POINT OPEN:2", "percent"],
    GROUND_DOOR_GOAL_2: ["A:INTERACTIVE POINT GOAL:2", "percent"],
    GROUND_POWER_THERE: ["A:EXTERNAL POWER AVAILABLE:1", "bool"],
    GROUND_POWER_ON: ["A:EXTERNAL POWER ON:1", "bool"],
    GROUND_TUG_THERE: ["A:PUSHBACK AVAILABLE", "bool"],
    GROUND_TUG_ATTACHED: ["A:PUSHBACK ATTACHED", "bool"],
    GROUND_STANDS: ["A:SIM ON GROUND", "bool"],
    GROUND_SPEED: ["A:GROUND VELOCITY", "knots"],
    GROUND_BRAKE: ["A:BRAKE PARKING POSITION", "bool"],
    GROUND_ENGINE_1: ["A:GENERAL ENG COMBUSTION:1", "bool"],
    GROUND_ENGINE_2: ["A:GENERAL ENG COMBUSTION:2", "bool"],
    GROUND_TIME: ["E:SIMULATION TIME", "seconds"]
  };
  var FADES = 120;
  var STILL = 1;
  var parked = (now2) => now2("GROUND_STANDS") > 0 && now2("GROUND_SPEED") < STILL;
  function door(n, name, about) {
    const open2 = (now2) => now2(`GROUND_DOOR_${n}`), goal = (now2) => now2(`GROUND_DOOR_GOAL_${n}`) > 50;
    return {
      id: "door" + n,
      name,
      about,
      button: (now2) => goal(now2) ? "Close" : "Open",
      state: (now2) => goal(now2) ? open2(now2) > 99 ? { power: "live", word: "Open" } : { power: "ready", word: "Opening" } : open2(now2) < 1 ? { power: "dead", word: "Shut" } : { power: "ready", word: "Closing" },
      order: (now2) => ({ variable: `A:INTERACTIVE POINT GOAL:${n}`, unit: "percent", value: goal(now2) ? 0 : 100 })
    };
  }
  var AWAY = { power: "dead", word: "Not called" };
  function vehicle(id, name, about, event, state2 = () => AWAY, button5 = () => "Call") {
    return { id, name, about, state: state2, button: button5, order: () => ({ variable: "K:" + event, unit: "number", value: 1 }) };
  }
  var DOORS2 = [
    door(0, "Passenger door", "Front left, with its own stairs"),
    door(1, "Baggage door", "Rear left"),
    door(2, "Service door", "Rear right")
  ];
  var VEHICLES2 = [
    vehicle(
      "power",
      "Ground power",
      "At the socket on the nose, left",
      "REQUEST_POWER_SUPPLY",
      (now2) => now2("GROUND_POWER_ON") ? { power: "live", word: "Feeds the aircraft" } : now2("GROUND_POWER_THERE") ? { power: "ready", word: "Ready to switch on" } : AWAY
    ),
    vehicle("fuel", "Fuel truck", "At the lid under the right wing", "REQUEST_FUEL_KEY"),
    vehicle("baggage", "Baggage loader", "At the baggage door", "REQUEST_LUGGAGE"),
    vehicle("catering", "Catering", "At the service door", "REQUEST_CATERING"),
    vehicle(
      "tug",
      "Tug",
      "At the nose wheels",
      "TOGGLE_PUSHBACK",
      (now2) => now2("GROUND_TUG_ATTACHED") ? { power: "live", word: "Attached" } : now2("GROUND_TUG_THERE") ? { power: "ready", word: "At this stand" } : { power: "dead", word: "Not here" },
      (now2) => now2("GROUND_TUG_ATTACHED") ? "Stop" : "Push back"
    )
  ];
  var THINGS = [...DOORS2, ...VEHICLES2];
  function stateOf(one2, now2, called) {
    const state2 = one2.state(now2), gone = now2("GROUND_TIME") - called[one2.id];
    return state2.power === "dead" && gone >= 0 && gone < FADES ? { power: "ready", word: "Called" } : state2;
  }
  function allowed(one2, now2) {
    if (one2.id === "power" && now2("GROUND_POWER_THERE")) return false;
    return parked(now2) || ["Close", "Stop"].includes(one2.button(now2));
  }
  function order(name, now2) {
    const one2 = THINGS.find(({ id }) => "do-" + id === name);
    return one2 && allowed(one2, now2) ? one2.order(now2) : void 0;
  }
  function row2(one2, now2, called) {
    const { power, word: word2 } = stateOf(one2, now2, called), may = allowed(one2, now2);
    return h(
      "div",
      { class: "thing" },
      h(
        "svg",
        { viewBox: "-14 -14 28 28", style: "width:32px;height:32px" },
        mark(power, false, 0, 0)
      ),
      h("div", { class: "what" }, h("strong", {}, one2.name), h("span", {}, one2.about)),
      h("div", { class: "word " + power }, word2),
      h("div", {
        class: "do" + (may ? "" : " off"),
        role: "button",
        "aria-disabled": String(!may),
        "data-press": may && "do-" + one2.id
      }, one2.button(now2))
    );
  }
  function notes(now2) {
    const left = now2("GROUND_ENGINE_1") > 0, right = now2("GROUND_ENGINE_2") > 0, brake = now2("GROUND_BRAKE") > 0;
    return [
      parked(now2) ? ["Aircraft stands", false] : [now2("GROUND_STANDS") ? "Aircraft moves" : "Aircraft flies", true],
      [left && right ? "Both engines run" : left ? "Left engine runs" : right ? "Right engine runs" : "Engines stopped", left || right],
      [brake ? "Parking brake set" : "Parking brake off", !brake && !now2("GROUND_TUG_ATTACHED")]
    ];
  }
  function ground(room2, now2, called) {
    const state2 = (id) => stateOf(THINGS.find((one2) => one2.id === id), now2, called);
    return h(
      "div",
      { class: "ground" },
      h(
        "div",
        { class: "apron" },
        plan(state2, room2.wide > room2.high ? 560 : 500),
        h("div", { class: "notes" }, notes(now2).map(([text, warns]) => h(
          "div",
          {},
          h("svg", { viewBox: "-14 -14 28 28", style: "width:28px;height:28px" }, mark("live", warns, 0, 0)),
          text
        )))
      ),
      h(
        "div",
        { class: "things" },
        h("h3", {}, "Doors"),
        DOORS2.map((one2) => row2(one2, now2, called)),
        h("h3", {}, "Vehicles"),
        VEHICLES2.map((one2) => row2(one2, now2, called))
      )
    );
  }

  // src/pages/loading.json
  var loading_default = {
    about: "Written by tools/make_tablet_loading.py. Pounds, feet aft of the datum, gallons, percent of chord.",
    empty: 19665,
    empty_arm: 32.44,
    chord: 6.6831,
    chord_from: 30.7677,
    passenger: 189,
    limits: {
      zero_fuel: 27800,
      ramp: 31019,
      takeoff: 30843,
      landing: 29167,
      least: 20723
    },
    forward: [
      [
        20723,
        16
      ],
      [
        23616,
        16
      ],
      [
        27800,
        20.2
      ],
      [
        29167,
        21.3
      ],
      [
        30843,
        22.5
      ],
      [
        31019,
        22.7
      ]
    ],
    aft: 40,
    stations: [
      {
        station: 1,
        name: "Pilot",
        arm: 13.12
      },
      {
        station: 2,
        name: "Copilot",
        arm: 13.12
      },
      {
        station: 3,
        name: "Jump seat",
        arm: 15.2
      },
      {
        station: 4,
        name: "Rows 1 and 2",
        arm: 20.3,
        seats: 5
      },
      {
        station: 5,
        name: "Rows 3 and 4",
        arm: 25.7,
        seats: 6
      },
      {
        station: 6,
        name: "Rows 5 to 8",
        arm: 33.2,
        seats: 12
      },
      {
        station: 7,
        name: "Rows 9 to 11",
        arm: 42.1,
        seats: 7
      },
      {
        station: 8,
        name: "Row 12",
        arm: 48.5,
        seats: 2
      },
      {
        station: 9,
        name: "Front baggage",
        arm: 51.7,
        most: 882
      },
      {
        station: 10,
        name: "Rear baggage",
        arm: 55.6,
        most: 772
      }
    ],
    tanks: [
      {
        tank: 1,
        name: "LeftInner",
        gallons: 328.6,
        arm: 33.44
      },
      {
        tank: 2,
        name: "RightInner",
        gallons: 328.6,
        arm: 33.44
      },
      {
        tank: 3,
        name: "LeftOuter",
        gallons: 210.1,
        arm: 33.44
      },
      {
        tank: 4,
        name: "RightOuter",
        gallons: 210.1,
        arm: 33.44
      },
      {
        tank: 5,
        name: "LeftFeeder",
        gallons: 28.2,
        arm: 33.44
      },
      {
        tank: 6,
        name: "RightFeeder",
        gallons: 28.2,
        arm: 33.44
      }
    ]
  };

  // src/pages/load_picture.ts
  var WIDE3 = 560;
  var HIGH3 = 330;
  var LEFT = 86;
  var FOOT = 40;
  var TOP = 12;
  var RIGHT = 14;
  var PERCENT = [10, 45];
  var POUNDS2 = [19e3, 32e3];
  var x = (at) => LEFT + (at - PERCENT[0]) / (PERCENT[1] - PERCENT[0]) * (WIDE3 - LEFT - RIGHT);
  var y = (weight) => HIGH3 - FOOT - (weight - POUNDS2[0]) / (POUNDS2[1] - POUNDS2[0]) * (HIGH3 - FOOT - TOP);
  var kept2 = (value2, low, high) => Math.min(Math.max(value2, low), high);
  var spot2 = ({ weight, at }) => [x(kept2(at, ...PERCENT)), y(kept2(weight, ...POUNDS2))].map((value2) => Math.round(value2 * 10) / 10);
  function envelope(dry, full, high) {
    const { forward: forward2, aft, limits } = loading_default, takeoff = limits.takeoff;
    const inside = forward2.filter(([pounds]) => pounds <= takeoff);
    const field = [...inside.map(([weight, at]) => [at, weight]), [aft, takeoff], [aft, inside[0][0]]].map(([at, weight]) => spot2({ weight, at }).join(",")).join(" ");
    const [from, to] = [spot2(dry), spot2(full)];
    return h(
      "svg",
      {
        class: "envelope",
        viewBox: `0 0 ${WIDE3} ${HIGH3}`,
        style: `width:${Math.round(high * WIDE3 / HIGH3)}px;height:${high}px`
      },
      [2e4, 24e3, 28e3, 32e3].map((weight) => [
        h("path", { class: "grid", d: `M${LEFT} ${y(weight)} H${WIDE3 - RIGHT}` }),
        h("text", { x: LEFT - 8, y: y(weight) + 6, class: "right" }, String(weight / 1e3) + ",000")
      ]),
      [10, 20, 30, 40].map((at) => [
        h("path", { class: "grid", d: `M${x(at)} ${TOP} V${HIGH3 - FOOT}` }),
        h("text", { x: x(at), y: HIGH3 - 14, class: "middle" }, at + " %")
      ]),
      h("polygon", { points: field, class: "field" }),
      h("path", { class: "limit", d: `M${x(forward2[0][1])} ${y(limits.zero_fuel)} H${x(aft)}` }),
      h("polyline", { points: `${from.join(",")} ${to.join(",")}`, class: "burn" }),
      h("circle", { cx: from[0], cy: from[1], r: 7, class: "dry" }),
      h("circle", { cx: to[0], cy: to[1], r: 9, class: "full" })
    );
  }

  // src/pages/load.ts
  var STATIONS = loading_default.stations;
  var { tanks: TANKS, limits: LIMITS, passenger: EACH } = loading_default;
  var ROWS = STATIONS.filter(({ seats }) => seats);
  var HOLDS = STATIONS.filter(({ most }) => most);
  var SEATS = ROWS.reduce((sum, { seats }) => sum + seats, 0);
  var BAGS = 100;
  var FUEL = 500;
  var DENSITY = 6.7;
  var FILLS = ["Feeder", "Outer", "Inner"];
  var LOADED = __spreadValues(__spreadValues({
    LOAD_DENSITY: ["A:FUEL WEIGHT PER GALLON", "pounds"]
  }, named(STATIONS.map(({ station: n }) => ["LOAD_" + n, "A:PAYLOAD STATION WEIGHT:" + n, "pounds"]))), named(TANKS.map(({ tank: n }) => ["LOAD_TANK_" + n, "A:FUELSYSTEM TANK QUANTITY:" + n, "gallons"])));
  function named(rows) {
    const all = {};
    for (const [name, variable, unit] of rows) all[name] = [variable, unit];
    return all;
  }
  var density = (now2) => now2("LOAD_DENSITY") || DENSITY;
  var on2 = (now2, { station }) => now2("LOAD_" + station);
  var sitting = (now2, row5) => Math.round(on2(now2, row5) / EACH);
  var fuel = (now2) => TANKS.reduce((sum, { tank }) => sum + now2("LOAD_TANK_" + tank), 0) * density(now2);
  var mostFuel = (now2) => TANKS.reduce((sum, { gallons }) => sum + gallons, 0) * density(now2);
  function balance(now2) {
    const items = [[loading_default.empty, loading_default.empty_arm], ...STATIONS.map((one2) => [on2(now2, one2), one2.arm])];
    const all = [...items, ...TANKS.map(({ tank, arm }) => [now2("LOAD_TANK_" + tank) * density(now2), arm])];
    const of = (parts4) => {
      const weight = parts4.reduce((sum, [pounds]) => sum + pounds, 0);
      const arm = parts4.reduce((sum, [pounds, back]) => sum + pounds * back, 0) / weight;
      return { weight, at: 100 * (arm - loading_default.chord_from) / loading_default.chord };
    };
    return { dry: of(items), full: of(all) };
  }
  function forward(weight) {
    const corners = loading_default.forward, i = corners.findIndex(([pounds]) => pounds >= weight);
    if (i < 1) return corners[i < 0 ? corners.length - 1 : 0][1];
    const [[light, low], [heavy, high]] = [corners[i - 1], corners[i]];
    return low + (high - low) * (weight - light) / (heavy - light);
  }
  var said = (pounds) => String(Math.round(pounds)).replace(/\B(?=(\d{3})+$)/g, ",") + " lb";
  function wrong(now2) {
    const { dry, full } = balance(now2), found2 = [];
    const over = (is2, most, what) => {
      if (is2 > most + 0.5) found2.push(`${said(is2 - most)} over the ${what}`);
    };
    over(dry.weight, LIMITS.zero_fuel, "zero fuel weight");
    over(full.weight, LIMITS.takeoff, "take-off weight");
    HOLDS.forEach((hold) => over(on2(now2, hold), hold.most, `limit of the ${hold.name.toLowerCase()}`));
    if (full.weight < LIMITS.least) found2.push(`${said(LIMITS.least - full.weight)} under the least weight for flight`);
    for (const [one2, when] of [[dry, "without fuel"], [full, "with fuel"]]) {
      if (one2.at < forward(one2.weight)) found2.push("Too heavy in front " + when);
      if (one2.at > loading_default.aft) found2.push("Too heavy behind " + when);
    }
    return found2;
  }
  function seated(count2) {
    const seats = ROWS.map((row5) => row5.seats), all = seats.map((many) => Math.floor(many * count2 / SEATS));
    const rest = () => count2 - all.reduce((sum, many) => sum + many, 0);
    for (const i of [2, 1, 3, 0, 4]) while (rest() > 0 && all[i] < seats[i]) all[i]++;
    return all;
  }
  function filled(pounds, now2) {
    let rest = Math.min(Math.max(pounds, 0), mostFuel(now2)) / density(now2) / 2;
    const each = {};
    for (const kind of FILLS) {
      each[kind] = Math.min(rest, TANKS.find(({ name }) => name === "Left" + kind).gallons);
      rest -= each[kind];
    }
    return TANKS.map(({ name }) => each[name.replace(/^(Left|Right)/, "")]);
  }
  var weigh = ({ station }, value2) => ({ variable: "A:PAYLOAD STATION WEIGHT:" + station, unit: "pounds", value: Math.max(value2, 0) });
  var seat = (count2) => seated(count2).map((many, i) => weigh(ROWS[i], many * EACH));
  var pump = (pounds, now2) => filled(pounds, now2).map((value2, i) => ({ variable: "A:FUELSYSTEM TANK QUANTITY:" + TANKS[i].tank, unit: "gallons", value: value2 }));
  function load(name, now2) {
    var _a;
    const [, kind, what] = (_a = /^load-([a-z]+)([-+\d]*)$/.exec(name)) != null ? _a : [];
    if (!kind || !parked(now2)) return [];
    if (kind === "all") return seat(Math.round(SEATS * Number(what) / 2));
    if (kind === "fuel") return pump(mostFuel(now2) * Number(what) / 4, now2);
    const more = what[0] === "+" ? 1 : -1, one2 = STATIONS.find(({ station }) => station === Number(what.slice(1)));
    if (kind === "tank") return pump(Math.round(fuel(now2) / FUEL + more) * FUEL, now2);
    if (kind !== "station" || !one2) return [];
    return [one2.seats ? weigh(one2, Math.min(sitting(now2, one2) + more, one2.seats) * EACH) : weigh(one2, Math.min(Math.round(on2(now2, one2) / BAGS + more) * BAGS, one2.most))];
  }
  var CABIN = HOLDS.reduce((sum, { most }) => sum + most, 0);
  function unfit({ people, cargo, fuel: fuel3 }, now2) {
    if (people > SEATS) return `${people} passengers are too many: there are ${SEATS} seats.`;
    if (cargo > CABIN + 0.5) return `The baggage is ${said(cargo - CABIN)} more than both parts may hold.`;
    const most = mostFuel(now2);
    return fuel3 > most + 1 ? `The fuel is ${said(fuel3 - most)} more than the tanks hold.` : "";
  }
  function carry(plan2, now2) {
    let rest = plan2.cargo;
    const bags = HOLDS.map((hold) => {
      const here = Math.min(rest, hold.most);
      rest -= here;
      return weigh(hold, here);
    });
    return [...seat(Math.min(plan2.people, SEATS)), ...bags, ...pump(plan2.fuel, now2)];
  }
  function dryWith(plan2, now2) {
    const loaded = {};
    for (const { variable, value: value2 } of carry(plan2, now2)) loaded[variable.replace(/^.*WEIGHT:/, "LOAD_")] = value2;
    return balance((name) => {
      var _a;
      return (_a = loaded[name]) != null ? _a : now2(name);
    }).dry.weight;
  }
  function row3(name, value2, id, may) {
    const button5 = (sign2, allowed2) => h(
      "div",
      {
        class: "step" + (allowed2 ? "" : " off"),
        role: "button",
        "aria-disabled": String(!allowed2),
        "data-press": allowed2 && `load-${id.replace("*", sign2)}`
      },
      sign2 === "+" ? "+" : "\u2212"
    );
    return h(
      "div",
      { class: "loaded" },
      h("div", { class: "what" }, name),
      button5("-", may[0]),
      h("div", { class: "value" }, value2),
      button5("+", may[1])
    );
  }
  var quick = (names, id, free, first) => h(
    "div",
    { class: "quick" },
    names.map((name, i) => h("div", {
      class: "chip" + (free ? "" : " off"),
      role: "button",
      "aria-disabled": String(!free),
      "data-press": free && `load-${id}${i + first}`
    }, name))
  );
  function sheet(lying, now2, instead) {
    const free = parked(now2), { dry, full } = balance(now2), bad = wrong(now2), kerosene = fuel(now2);
    const people = ROWS.reduce((sum, one2) => sum + sitting(now2, one2), 0);
    const line5 = (name, is2, most, fault) => h(
      "div",
      { class: "sum" + (fault ? " fault" : "") },
      h("span", { class: "grow" }, name),
      h("span", {}, is2),
      h("span", { class: "most" }, most)
    );
    const land = full.weight - LIMITS.landing;
    return h(
      "div",
      { class: "load" },
      instead != null ? instead : h(
        "div",
        { class: "goods" },
        h(
          "div",
          { class: "head" },
          h("h3", {}, `Passengers: ${people} of ${SEATS}`),
          quick(["None", "Half", "Full"], "all", free, 0)
        ),
        ROWS.map((one2) => row3(
          one2.name,
          `${sitting(now2, one2)} of ${one2.seats}`,
          "station*" + one2.station,
          [free && sitting(now2, one2) > 0, free && sitting(now2, one2) < one2.seats]
        )),
        h("div", { class: "head" }, h("h3", {}, "Baggage")),
        HOLDS.map((one2) => row3(
          one2.name.replace(" baggage", " part"),
          said(on2(now2, one2)),
          "station*" + one2.station,
          [free && on2(now2, one2) > 0, free && on2(now2, one2) < one2.most]
        )),
        h("div", { class: "head" }, h("h3", {}, "Fuel"), quick(["\xBC", "\xBD", "\xBE", "Full"], "fuel", free, 1)),
        row3("Both wings", said(kerosene), "tank*", [free && kerosene > 0, free && kerosene < mostFuel(now2) - 1])
      ),
      h(
        "div",
        { class: "result" },
        envelope(dry, full, lying ? 330 : 290),
        line5("Without fuel", said(dry.weight), "of " + said(LIMITS.zero_fuel), dry.weight > LIMITS.zero_fuel),
        line5("Take-off", said(full.weight), "of " + said(LIMITS.takeoff), full.weight > LIMITS.takeoff),
        line5(
          "Balance",
          `${full.at.toFixed(1)} %`,
          `${forward(full.weight).toFixed(1)} to ${loading_default.aft} %`,
          full.at < forward(full.weight) || full.at > loading_default.aft
        ),
        h(
          "div",
          { class: "verdict" + (bad.length ? " fault" : "") },
          bad.length ? bad.slice(0, 5).map((text) => h("div", {}, text)) : land > 0 ? `Inside the limits. Burn ${said(land)} before landing.` : "Inside the limits."
        ),
        !free && h("p", {}, "Loading needs a parked aircraft."),
        !instead && h("div", { class: "chip wide", role: "button", "data-press": "brief-open" }, "Load from SimBrief")
      )
    );
  }

  // src/pages/brief.ts
  var NOBODY = { pilot: () => "", keep: () => void 0, ask: () => Promise.reject(new Error("nobody")) };
  var APART = 300;
  var Brief = class {
    constructor(desk2) {
      this.step = "shut";
      this.pilot = "";
      this.why = "";
      this.asked = 0;
      this.desk = desk2;
    }
    press(name, now2) {
      const key = name.slice("brief-".length);
      if (key === "open") {
        this.pilot = this.desk.pilot();
        if (this.pilot) void this.get();
        else this.step = "number";
      } else if (key === "close") this.shut();
      else if (key === "number") this.step = "number";
      else if (key === "get") void this.get();
      else if (key === "back") this.pilot = this.pilot.slice(0, -1);
      else if (/^\d$/.test(key) && this.step === "number") this.pilot = (this.pilot + key).slice(0, LONGEST);
      else if (key === "load" && this.plan && this.step === "plan" && parked(now2) && !unfit(this.plan, now2)) {
        this.shut();
        return carry(this.plan, now2);
      }
      return [];
    }
    shut() {
      this.step = "shut";
      this.asked++;
    }
    /** Asks for the plan. An answer that comes after another tap does not count. */
    async get() {
      if (!this.pilot) return;
      const mine = ++this.asked;
      this.step = "waits";
      let found2;
      try {
        found2 = read(await this.desk.ask(this.pilot));
      } catch (e) {
        found2 = "No answer from SimBrief. Is this computer online?";
      }
      if (mine !== this.asked) return;
      if (typeof found2 === "string") [this.step, this.why] = ["failed", found2];
      else {
        [this.step, this.plan] = ["plan", found2];
        this.desk.keep(this.pilot);
      }
    }
    view(now2) {
      const body = this.step === "plan" ? found(this.plan, now2) : this.step === "number" ? keys(this.pilot) : [
        h("p", {}, this.step === "waits" ? "Asking SimBrief for the latest plan\u2026" : this.why),
        this.step === "failed" && h("div", { class: "quick" }, chip("Try again", "get"), OTHER)
      ];
      return h(
        "div",
        { class: "goods brief" },
        h("div", { class: "head" }, h("h3", {}, "Load from SimBrief"), chip("Close", "close")),
        body
      );
    }
  };
  var chip = (name, id, may = true) => h("div", {
    class: "chip" + (may ? "" : " off"),
    role: "button",
    "aria-disabled": String(!may),
    "data-press": may && "brief-" + id
  }, name);
  var OTHER = chip("Other Pilot ID", "number");
  function keys(pilot) {
    const key = (name, id = name, look = "") => h("div", {
      class: "key" + look,
      role: "button",
      "aria-disabled": String(!id),
      "data-press": id && "brief-" + id
    }, name);
    return [
      h("p", {}, "Your SimBrief Pilot ID. It stands in SimBrief's account settings, and is kept on this computer."),
      h("div", { class: "number" }, pilot || "\u2013"),
      h(
        "div",
        { class: "keys" },
        ["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((name) => key(name)),
        key("Delete", "back"),
        key("0"),
        key("Get plan", pilot && "get", pilot ? " go" : " off")
      )
    ];
  }
  function doubt(plan2, now2) {
    const apart = plan2.dry ? dryWith(plan2, now2) - plan2.dry : 0;
    return unfit(plan2, now2) || (Math.abs(apart) <= APART ? "" : `Without fuel this aircraft is ${said(Math.abs(apart))} ${apart > 0 ? "heavier" : "lighter"} than in the plan. Check the empty weight in SimBrief.`);
  }
  function found(plan2, now2) {
    const line5 = (name, value2) => h("div", { class: "sum" }, h("span", { class: "grow" }, name), h("span", {}, value2));
    const word2 = doubt(plan2, now2), made = new Date(plan2.made * 1e3).toISOString().slice(0, 16).replace("T", " ");
    return [
      line5(plan2.flight || "Flight", `${plan2.from || "?"} to ${plan2.to || "?"}`),
      line5("Made", plan2.made ? made + " UTC" : "?"),
      line5("Planned for the type", plan2.type || "?"),
      line5("Passengers", String(plan2.people)),
      line5("Baggage and freight", said(plan2.cargo)),
      line5("Fuel", said(plan2.fuel)),
      word2 !== "" && h("div", { class: "verdict fault" }, word2),
      h(
        "div",
        { class: "quick" },
        chip("Load it", "load", !unfit(plan2, now2) && parked(now2)),
        chip("Get again", "get"),
        OTHER
      )
    ];
  }

  // src/pages/failure_list.ts
  var one = (name, fault, word2 = "Fail") => ({ name, parts: [[word2, fault]] });
  var sides = (name, fault) => ({ name, parts: [["Left", fault + "_LH"], ["Right", fault + "_RH"]] });
  var numbers = (name, fault) => ({ name, parts: [["1", fault + "_1"], ["2", fault + "_2"]] });
  var GROUPS = [
    { id: "electrics", name: "Electrics", rows: [
      sides("Generator dead", "GEN"),
      sides("Generator voltage too high", "GCU"),
      sides("Generator hot", "GEN_HOT"),
      numbers("Battery cut off", "BAT"),
      numbers("Battery hot", "BAT_HOT"),
      sides("Alternator dead", "ALT"),
      numbers("Inverter dead", "INV"),
      one("Rectifier (TRU) dead", "TRU"),
      numbers("Short on DC main bus", "SHORT_MAIN"),
      numbers("Short on DC bus", "SHORT_BUS"),
      one("Short on essential bus", "SHORT_ESS"),
      one("Essential bus cut off", "ESS_FEED"),
      one("Bus tie stays open", "DC_TIE")
    ] },
    { id: "fuel", name: "Fuel", rows: [
      sides("Jet pump dead", "JETPMP"),
      sides("Electric pump dead", "ELPMP"),
      sides("Jet pump stays on", "JETPMP_ON"),
      sides("Electric pump stays on", "ELPMP_ON"),
      sides("Electric pump, no AUTO", "ELPMP_AUTO"),
      sides("Transfer pumps dead", "FUEL_TRANSFER"),
      sides("Quantity gauge dead", "FUEL_QTY"),
      sides("Quantity sensor broken", "FUEL_SENSOR"),
      sides("Low level sensors dead", "FUEL_LOW"),
      sides("Shut-off valve stuck", "FUEL_SOV"),
      sides("Water in the fuel", "FUEL_CONTAMIN"),
      sides("Fuel filter blocked", "FUEL_FILTER"),
      sides("LP fuel filter blocked", "FUEL_LP_FILTER"),
      one("Crossfeed valve stuck", "FUEL_XFEED"),
      sides("Leak in the wing", "FUEL_LEAK_WING"),
      sides("Leak at the engine", "FUEL_LEAK_ENG")
    ] },
    { id: "hydraulics", name: "Hydraulics", rows: [
      { name: "Pump dead", parts: [["Main", "HYD_MAIN_PUMP"], ["Standby", "HYD_STBY_PUMP"]] },
      one("Pressure too high", "HYD_REGULATOR"),
      one("Pressure sensor dead", "HYD_SENSOR"),
      { name: "Oil leak", parts: [["Main", "HYD_LEAK"], ["Auxiliary", "HYD_AUX_LEAK"]] },
      { name: "Priority valve", parts: [["Stuck", "HYD_PRIO_VALVE"], ["Closes", "HYD_PRIO_CLOSES"]] },
      { name: "Reservoir switch", parts: [["A", "PROXI_A"], ["B", "PROXI_B"], ["C", "PROXI_C"]] },
      { name: "Gear switch", parts: [["Lock", "PROXI_LOCK"], ["Weight", "PROXI_WOW"], ["Bypass", "PROXI_BYPASS"]] },
      one("Proximity switch unit dead", "PSEU"),
      numbers("Weight on wheels stays", "WOW"),
      one("Gear valve stuck", "GEAR_VALVE"),
      one("Gear uplock signal wrong", "GEAR_UPLOCK"),
      one("Right flap stuck", "FLAP_JAM"),
      one("Flap control unit dead", "FLAP_CTRL"),
      one("Anti-skid dead", "ANTI_SKID"),
      one("Nose wheel steering dead", "NWS"),
      { name: "Steering", parts: [["Bypass shut", "NWS_BYPASS"], ["No start", "NWS_PWR_UP"]] },
      { name: "Brake heat probe", parts: [
        ["Left out", "BRAKE_PROBE_1"],
        ["Left in", "BRAKE_PROBE_2"],
        ["Right in", "BRAKE_PROBE_3"],
        ["Right out", "BRAKE_PROBE_4"]
      ] },
      one("Parking brake leaks", "PARK_BRAKE_LEAK")
    ] },
    { id: "air", name: "Air", rows: [
      sides("High pressure bleed open", "BLEED_HP"),
      sides("Bleed valve stuck", "BLEED_SOV"),
      sides("Bleed pressure too high", "BLEED_REG"),
      sides("Bleed duct leaks", "BLEED_LEAK"),
      one("Crossbleed valve stuck", "BLEED_CROSS"),
      sides("Pack stuck", "PACK"),
      { name: "Fan dead", parts: [["Screens", "FAN_EFIS"], ["Avionics", "FAN_AVIONIC"]] },
      one("Automatic pressure control", "CPCS_AUTO"),
      { name: "Outflow valve stuck", parts: [["Rear", "OUTFLOW_REAR"], ["Front", "OUTFLOW_FRONT"]] },
      one("Hole in the cabin", "HULL"),
      one("Oxygen leaks", "OXYGEN_LEAK"),
      one("Masks do not fall", "MASK_SWITCH"),
      one("Door switch broken", "DOOR_SWITCH")
    ] },
    { id: "ice", name: "Ice", rows: [
      one("Wing boots do not fill", "BOOT_WING"),
      sides("Intake boots do not fill", "BOOT_INTAKE"),
      sides("Propeller heat dead", "HEAT_PROP"),
      sides("Horn heat dead", "HEAT_HORN"),
      sides("Windshield heat dead", "HEAT_WINDSHIELD"),
      { name: "Pitot heat dead", parts: [
        ["Left", "HEAT_PITOT_LH"],
        ["Right", "HEAT_PITOT_RH"],
        ["Standby", "HEAT_PITOT_STBY"]
      ] },
      one("Ice detector dead", "ICE_DETECTOR")
    ] },
    { id: "engines", name: "Engines", rows: [
      sides("Flames out", "ENG_FLAMEOUT"),
      sides("Hot start", "ENG_HOT_START"),
      sides("Hung start", "ENG_HUNG_START"),
      sides("Electronic control dead", "ECU"),
      sides("Loses its oil", "ENG_OIL"),
      sides("Propeller does not feather", "PROP_FEATHER"),
      sides("Lever does not feather", "PROP_LEVER"),
      sides("Propeller feathers by itself", "PROP_FEATHERS"),
      sides("Surges with power", "ENG_SURGE"),
      sides("Propeller loses its oil", "PROP_OIL"),
      sides("Propeller runs too fast", "PROP_OVERSPEED"),
      sides("Blades below flight idle", "PROP_LOW_PITCH")
    ] },
    { id: "apu", name: "APU", rows: [
      one("Does not light", "APU_NO_LIGHT"),
      one("Hot start", "APU_HOT_START"),
      one("Runs too fast", "APU_OVERSPEED"),
      one("Loses its oil", "APU_OIL"),
      one("Fuel valve stuck", "FUEL_SOV_APU"),
      { name: "Generator", parts: [["Dead", "GEN_APU"], ["Hot", "GEN_APU_HOT"]] },
      { name: "Bleed air", parts: [["Stuck", "BLEED_SOV_APU"], ["Leaks", "BLEED_LEAK_APU"]] }
    ] },
    { id: "fire", name: "Fire", rows: [
      { name: "Fire", parts: [["Left", "FIRE_ENG_LH"], ["Right", "FIRE_ENG_RH"], ["APU", "APU_FIRE"]] },
      { name: "Detection, short circuit", parts: [
        ["Left", "FIRE_SHORT_LH"],
        ["Right", "FIRE_SHORT_RH"],
        ["APU", "FIRE_SHORT_APU"]
      ] },
      { name: "Detection, broken loop", parts: [
        ["Left", "FIRE_OPEN_LH"],
        ["Right", "FIRE_OPEN_RH"],
        ["APU", "FIRE_OPEN_APU"]
      ] },
      { name: "Left extinguisher leaked", parts: [["1", "BOTTLE_LH_1"], ["2", "BOTTLE_LH_2"]] },
      { name: "Right extinguisher leaked", parts: [["1", "BOTTLE_RH_1"], ["2", "BOTTLE_RH_2"]] },
      one("APU extinguisher leaked", "BOTTLE_APU", "Empty"),
      { name: "Lavatory", parts: [["Smoke", "SMOKE_LAV"], ["Fire", "FIRE_LAV"]] },
      { name: "Baggage", parts: [["Smoke", "SMOKE_CARGO"], ["Fire", "FIRE_CARGO"]] },
      { name: "Smoke detector dead", parts: [["Lavatory", "SMOKE_LAV_DET"], ["Baggage", "SMOKE_CARGO_DET"]] }
    ] },
    { id: "autopilot", name: "Controls", rows: [
      { name: "Guidance computer", parts: [["Dead", "FGC"], ["Tells nothing", "FGC_DATA"]] },
      { name: "Servo dead", parts: [["Aileron", "AP_SERVO_AIL"], ["Elevator", "AP_SERVO_ELEV"]] },
      one("Yaw damper servo dead", "YD_SERVO"),
      { name: "Rudder limiter", parts: [["Dead", "RUDDER_LIMIT"], ["Stuck", "RUDDER_LIMIT_STUCK"]] },
      { name: "Jammed", parts: [["Aileron", "JAM_AILERON"], ["Elevator", "JAM_ELEVATOR"], ["Rudder", "JAM_RUDDER"]] },
      { name: "Normal trim dead", parts: [
        ["Aileron", "TRIM_AILERON"],
        ["Elevator", "TRIM_ELEVATOR"],
        ["Rudder", "TRIM_RUDDER"]
      ] },
      { name: "Elevator trim", parts: [["Right tab stuck", "TRIM_ELEV_ASYM"], ["Speed stays", "TRIM_SPEED"]] },
      sides("Roll spoiler runs out", "SPOILER_RUN"),
      sides("Roll spoiler stuck", "SPOILER_JAM"),
      sides("Angle of attack vane dead", "AOA"),
      one("Angle of attack vanes disagree", "AOA_DIFF"),
      sides("Stick shaker dead", "SHAKER"),
      one("Stick pusher dead", "PUSHER"),
      one("Stick pusher does not reset", "PUSHER_RESET"),
      one("Stick pusher keeps clean angle", "PUSHER_ICE"),
      one("Ground proximity dead", "GPWS"),
      one("Traffic warning dead", "TCAS")
    ] },
    { id: "radios", name: "Radios", rows: [
      numbers("COM dead", "COM"),
      numbers("NAV dead", "NAV"),
      numbers("ADF dead", "ADF"),
      numbers("DME dead", "DME"),
      numbers("Transponder dead", "ATC"),
      numbers("Radio unit (RMU) dead", "RMU"),
      { name: "Audio panel dead", parts: [["Left", "AUDIO_1"], ["Right", "AUDIO_2"]] }
    ] },
    { id: "avionics", name: "Avionics", rows: [
      numbers("Air data computer dead", "ADC"),
      numbers("Air data wrong", "ADC_WRONG"),
      sides("Pitot probe blocked", "PITOT"),
      sides("Static port blocked", "STATIC"),
      { name: "Standby blocked", parts: [["Pitot", "PITOT_STBY"], ["Static", "STATIC_STBY"]] },
      numbers("Attitude unit dead", "AHRS"),
      numbers("Attitude and heading wrong", "AHRS_WRONG"),
      numbers("Radio altimeter dead", "RAD_ALT"),
      numbers("Radio altimeter wrong", "RAD_ALT_WRONG"),
      numbers("Localizer and slope wrong", "NAV_WRONG"),
      { name: "Data unit", parts: [["1A", "DAU_1A"], ["1B", "DAU_1B"], ["2A", "DAU_2A"], ["2B", "DAU_2B"]] },
      sides("Data differ: engine", "DAU_DIFF_ENG"),
      { name: "Data differ: fuel, trim", parts: [
        ["Left", "DAU_DIFF_FUEL_LH"],
        ["Right", "DAU_DIFF_FUEL_RH"],
        ["Trim", "DAU_DIFF_TRIM"]
      ] },
      one("Data differ: cabin, oxygen", "DAU_DIFF_AIR"),
      numbers("Air temperature sensor dead", "TAT_PROBE"),
      numbers("Avionics computer dead", "IAC"),
      numbers("Symbol generator dead", "SG"),
      numbers("Warning computer dead", "FWC"),
      one("Warning computers disagree", "FWC_DIFF"),
      one("Weather radar dead", "WXR"),
      { name: "Display panel dead", parts: [["1", "DISP_CTRL_1"], ["2", "DISP_CTRL_2"], ["Knobs", "REV_CTRL"]] }
    ] }
  ];
  var faultsOf = ({ rows }) => rows.reduce((all, { parts: parts4 }) => [...all, ...parts4.map(([, fault]) => fault)], []);
  var FAULTS = GROUPS.reduce((all, group) => [...all, ...faultsOf(group)], []);

  // src/pages/failures.ts
  var RATE = "DO328_FAIL_RATE";
  var MOMENTS = [
    { value: 2, name: "Now", waits: "" },
    { value: 3, name: "In 5 min", waits: "in 5 min" },
    { value: 4, name: "Take-off, 90 kt", waits: "at 90 kt" },
    { value: 5, name: "1,000 ft", waits: "at 1,000 ft" },
    { value: 6, name: "10,000 ft", waits: "at 10,000 ft" }
  ];
  var RATES = [[0, "Off"], [0.1, "1 in 10 h"], [1, "1 an hour"], [5, "5 an hour"]];
  var FIRST = { group: GROUPS[0].id, moment: 0 };
  var value = (now2, fault) => Math.round(now2("FAIL_" + fault));
  var broken = (now2, fault) => [1, 2].includes(value(now2, fault));
  var set = (fault, to) => ({ variable: "L:DO328_FAIL_" + fault, unit: "number", value: to });
  function pick(name, now2, choice2) {
    var _a;
    const [, kind, what] = (_a = /^fail-(\w+?)-(\w+)$/.exec(name)) != null ? _a : [];
    if (kind === "group") return [__spreadProps(__spreadValues({}, choice2), { group: what }), []];
    if (kind === "when") return [__spreadProps(__spreadValues({}, choice2), { moment: Number(what) }), []];
    if (kind === "rate") return [choice2, [{ variable: "L:" + RATE, unit: "number", value: RATES[Number(what)][0] }]];
    if (kind === "all") return [choice2, FAULTS.filter((fault) => value(now2, fault)).map((fault) => set(fault, 0))];
    if (kind === "part") return [choice2, [set(what, value(now2, what) ? 0 : MOMENTS[choice2.moment].value)]];
    return [choice2, []];
  }
  var chip2 = (name, press2, chosen, mark2) => h("div", {
    class: "chip" + (chosen ? " chosen" : ""),
    role: "button",
    "aria-pressed": String(chosen),
    "data-press": press2
  }, name, mark2);
  function part3(word2, fault, now2) {
    const is2 = value(now2, fault), fails = broken(now2, fault), plan2 = MOMENTS.find((one2) => one2.waits && one2.value === is2);
    return h(
      "div",
      {
        class: "part" + (fails ? " fault" : plan2 ? " waits" : ""),
        role: "button",
        "aria-pressed": String(is2 > 0),
        "data-press": "fail-part-" + fault
      },
      h("strong", {}, word2),
      h("span", {}, fails ? "failed" : plan2 ? plan2.waits : "works")
    );
  }
  var row4 = (one2, now2) => h(
    "div",
    { class: "failure" },
    h("div", { class: "what" }, one2.name),
    one2.parts.map(([word2, fault]) => part3(word2, fault, now2))
  );
  function count(group, now2) {
    const many = faultsOf(group).filter((fault) => broken(now2, fault)).length;
    return many > 0 && h("span", { class: "count" }, String(many));
  }
  function failures(lying, now2, choice2) {
    const group = GROUPS.find((one2) => one2.id === choice2.group), any = FAULTS.some((fault) => value(now2, fault) > 0);
    const half = lying ? Math.ceil(group.rows.length / 2) : group.rows.length, rate = now2("FAIL_RATE");
    return h(
      "div",
      { class: "failures" },
      h(
        "div",
        { class: "chips" },
        h("span", { class: "says" }, "A tap fails it"),
        MOMENTS.map((one2, i) => chip2(one2.name, "fail-when-" + i, i === choice2.moment))
      ),
      h(
        "div",
        { class: "chips" },
        h("span", { class: "says" }, "By chance"),
        RATES.map(([many, name], i) => chip2(name, "fail-rate-" + i, Math.abs(many - rate) < 0.01)),
        h("div", {
          class: "chip mend" + (any ? "" : " off"),
          role: "button",
          "aria-disabled": String(!any),
          "data-press": any && "fail-all-parts"
        }, "Repair all")
      ),
      h("div", { class: "chips groups" }, GROUPS.map((one2) => chip2(one2.name, "fail-group-" + one2.id, one2 === group, count(one2, now2)))),
      [group.rows.slice(0, half), group.rows.slice(half)].map((rows) => rows.length > 0 && h("div", { class: "half" }, rows.map((one2) => row4(one2, now2))))
    );
  }

  // src/pages/refuel.ts
  var WAYS2 = ["Off", "To LH", "To RH"];
  var PUSH = 1;
  var ROW = 76;
  function transfer(name) {
    const way2 = Number(name.slice("xfer-".length));
    return [
      { variable: "L:DO328_REFUEL_MASTER", unit: "number", value: way2 ? 1 : 0 },
      { variable: "L:DO328_REFUEL_TRANSFER", unit: "number", value: way2 }
    ];
  }
  function says(way2, now2) {
    if (!way2) return "The left wing's pump fills the right one, and the right one's the left.";
    const [from, to] = way2 === 1 ? ["RH", "LH"] : ["LH", "RH"];
    return now2(`FUEL_ELPMP_${from}_PRSS`) > PUSH ? `${from} to ${to}, about half a kilogram a second.` : `Switch on the ${from} electric pump.`;
  }
  function refuelRow(now2) {
    if (!parked(now2)) return void 0;
    const way2 = Math.round(now2("REFUEL_TRANSFER"));
    return h(
      "div",
      { class: "chips refuel" },
      h("span", { class: "says" }, "Move fuel"),
      WAYS2.map((words, i) => h("div", {
        class: "chip" + (i === way2 ? " chosen" : ""),
        role: "button",
        "data-press": "xfer-" + i
      }, words)),
      h("span", { class: "hint" }, says(way2, now2))
    );
  }

  // src/pages/levers.ts
  var PLACES = [
    ["REV", 1, "Full reverse"],
    ["GI", 2, "Ground idle"],
    ["FI", 4, "Flight idle"],
    ["MAX", 8, "Full power"]
  ];
  var NEEDED = 2 | 4 | 8;
  var SIDES = [[1, "Left lever"], [2, "Right lever"]];
  var LEVERS_GIVEN = {
    LEVER_1_IS: ["GENERAL ENG THROTTLE LEVER POSITION:1", "percent"],
    LEVER_2_IS: ["GENERAL ENG THROTTLE LEVER POSITION:2", "percent"]
  };
  var KEPT_LEVERS = kept3();
  function kept3() {
    const all = { "L:DO328_LEVER_CAL": "do328.lever.on" };
    for (const [n] of SIDES) {
      for (const what of ["HAS", "REV", "GI", "FI", "MAX"]) all[`L:DO328_LEVER_${n}_${what}`] = `do328.lever.${n}.${what}`;
    }
    return all;
  }
  var order2 = (name, value2) => ({ variable: "L:DO328_" + name, unit: "number", value: value2 });
  function press(name, now2) {
    var _a;
    if (name === "lever-on") return [order2("LEVER_CAL", now2("LEVER_CAL") > 0.5 ? 0 : 1)];
    if (name === "lever-reset") return [order2("LEVER_CAL", 0), order2("LEVER_1_HAS", 0), order2("LEVER_2_HAS", 0)];
    const [, n, what] = (_a = /^lever-([12])-(\w+)$/.exec(name)) != null ? _a : [];
    const place = PLACES.find(([id]) => id === what);
    if (!place || !(now2(`LEVER_${n}_HEARD`) > 0.5)) return [];
    return [
      order2(`LEVER_${n}_${what}`, now2(`LEVER_${n}_RAW`)),
      order2(`LEVER_${n}_HAS`, now2(`LEVER_${n}_HAS`) | place[1])
    ];
  }
  function wrong2(n, now2) {
    const has = now2(`LEVER_${n}_HAS`);
    if ((has & NEEDED) !== NEEDED) return "Set ground idle, flight idle and full power.";
    const at = PLACES.filter(([, bit]) => has & bit).map(([place]) => now2(`LEVER_${n}_${place}`));
    const way2 = Math.sign(now2(`LEVER_${n}_MAX`) - now2(`LEVER_${n}_GI`));
    return at.every((one2, i) => i === 0 || (one2 - at[i - 1]) * way2 > 0) ? void 0 : "The places are out of order: set them again.";
  }
  var button = (name, words, set2) => h(
    "div",
    { class: "chip" + (set2 ? " chosen" : ""), role: "button", "aria-pressed": String(set2), "data-press": name },
    words
  );
  function levers(now2) {
    const on3 = now2("LEVER_CAL") > 0.5;
    return h(
      "div",
      { class: "choices levers" },
      h("div", { class: "chips" }, button("lever-close", "Back", false), button(
        "lever-on",
        on3 ? "Calibration on" : "Calibration off",
        on3
      ), button("lever-reset", "Reset", false)),
      h("p", {}, "For hardware power levers. Hold your lever at a place and tap it; without reverse leave that one out. While it is on, your levers place the aircraft's."),
      h("div", { class: "pair" }, SIDES.map(([n, name]) => {
        var _a;
        return h(
          "div",
          { class: "choice" },
          h("div", { class: "line first" }, h("h2", {}, name)),
          h("p", {}, now2(`LEVER_${n}_HEARD`) > 0.5 ? `Your lever: ${Math.round(now2(`LEVER_${n}_RAW`))}` : "Move the lever: nothing heard from it yet."),
          h("div", { class: "chips" }, PLACES.map(([place, bit, words]) => button(`lever-${n}-${place}`, words, (now2(`LEVER_${n}_HAS`) & bit) > 0))),
          h("p", {}, (_a = wrong2(n, now2)) != null ? _a : `Aircraft lever: ${Math.round(now2(`LEVER_${n}_IS`))} %`)
        );
      }))
    );
  }

  // src/kit/sides.ts
  var SIDES2 = ["LH", "RH"];
  var WORDS = ["left", "right"];
  var mirror = (side) => (column2) => side ? 4 - column2 : column2;
  var mirrored = (side, ...places) => places.map(([column2, row5]) => [mirror(side)(column2), row5]);
  var spanned = (side, from, to) => side ? [4 - to, 4 - from] : [from, to];
  var both2 = (make3) => [...make3(0), ...make3(1)];

  // src/pages/air.ts
  var PUSH2 = 1;
  var FLOWS = 5e-3;
  var KILOS = 0.45359237;
  var FAILED = 2;
  var is = (value2) => Math.round(value2);
  var minute = (value2) => (value2 * 60).toFixed(1) + " kg/min";
  var button2 = (name) => (now2) => on(now2(name)) ? "OFF" : "In";
  var valve2 = (id, name, about, variable, rows = [], leg = 0) => ({
    id,
    name,
    about,
    leg,
    kind: "valve",
    passes: (now2) => is(now2(variable)) === 1,
    fault: (now2) => is(now2(variable)) === FAILED,
    rows: [["Position", (now2) => {
      var _a;
      return (_a = ["Shut", "Open", "Failed"][is(now2(variable))]) != null ? _a : "Shut";
    }], ...rows]
  });
  function supply(side) {
    const name = SIDES2[side], at = mirror(side), bleed = "BLEED_" + name, pack2 = "PACK_" + name;
    return [
      {
        id: "engine" + side,
        name: "Engine " + name,
        kind: "source",
        at: [at(0), 0],
        about: `The ${WORDS[side]} engine gives air from its low pressure port. When it turns slowly, a valve opens the high pressure port.`,
        read: (now2) => ({
          power: is(now2(bleed + "_MAIN")) === 1 ? "live" : "dead",
          values: [is(now2(bleed + "_MAIN")) !== 1 ? "Shut" : is(now2(bleed + "_HP")) === 1 ? "High port" : "Low port"],
          fault: on(now2(bleed + "_OVHT")) ? "Too hot" : on(now2(bleed + "_OVPRSS")) ? "Too much" : is(now2(bleed + "_HP")) === FAILED ? "HP valve" : void 0
        }),
        rows: [
          ["Gives", (now2) => minute(now2(bleed + "_FLOW"))],
          ["High pressure valve", (now2) => {
            var _a;
            return (_a = ["Shut", "Open", "Failed"][is(now2(bleed + "_HP"))]) != null ? _a : "Shut";
          }]
        ]
      },
      {
        id: "duct" + side,
        name: "Duct " + name,
        kind: "bus",
        at: [at(0.5), 1],
        span: spanned(side, -0.43, 1.43),
        about: "The hot air on its way. A loop beside it feels a leak.",
        read: (now2) => ({
          power: now2(bleed + "_PSI") > PUSH2 ? "live" : "dead",
          values: [fine(now2(bleed + "_PSI")), degrees(now2(bleed + "_HEAT"))],
          fault: on(now2(bleed + "_LEAK")) ? "Leak" : void 0
        }),
        rows: [
          ["Pressure", (now2) => fine(now2(bleed + "_PSI"))],
          ["Temperature", (now2) => degrees(now2(bleed + "_HEAT"))],
          ...plugs(side ? "E17" : "E15")
        ]
      },
      {
        id: "pack" + side,
        name: "Pack " + name,
        kind: "unit",
        at: [at(1), 2],
        about: "Cools the air: a heat exchanger, then a compressor and a turbine. On the ground a fan cools the exchanger.",
        read: (now2) => ({
          power: now2(pack2 + "_FLOW") > FLOWS ? "live" : "dead",
          values: [now2(pack2 + "_FLOW") > FLOWS ? minute(now2(pack2 + "_FLOW")) : "Off"],
          fault: on(now2(pack2 + "_OVHT")) ? "Too hot" : on(now2(pack2 + "_FAN_FAIL")) ? "Fan stands" : void 0
        }),
        rows: [
          ["Flow", (now2) => minute(now2(pack2 + "_FLOW"))],
          ["Compressor", (now2) => degrees(now2(pack2 + "_HEAT"))],
          ["Its button", button2("AIR_" + pack2)],
          ...plugs(...side ? ["X1", "R2"] : ["E2", "L2"])
        ]
      }
    ];
  }
  function room(side) {
    const [name, key, fan, valve4, place, off] = side ? ["Cockpit", "COCKPIT", "FRONT", "OUTFLOW_FRONT", "R1", "fwd"] : ["Cabin", "CABIN", "REAR", "OUTFLOW_REAR", "L3", "aft"], at = mirror(side);
    return [
      {
        id: "room" + side,
        name,
        kind: "unit",
        at: [at(1), 3],
        about: side ? "Gets its air from the right pack; what is too much for it goes to the cabin." : "Gets its air from both packs.",
        read: (now2) => ({
          power: now2("PACK_LH_FLOW") + now2("PACK_RH_FLOW") > FLOWS ? "live" : "dead",
          values: [degrees(now2(key + "_TEMP"))]
        }),
        rows: [["Inside", (now2) => degrees(now2(key + "_TEMP"))], ["Air from the pack", (now2) => degrees(now2(key + "_SUPPLY_TEMP"))]]
      },
      {
        id: "fan" + side,
        name: (side ? "Front" : "Rear") + " fan",
        kind: "unit",
        at: [at(0), 3],
        about: "Moves the air round inside, so that the packs need less.",
        read: (now2) => ({
          power: on(now2(`FAN_${fan}_RUNS`)) ? "live" : "dead",
          values: [on(now2(`FAN_${fan}_RUNS`)) ? "Runs" : powered(place)(now2) ? "Off" : "No power"],
          fault: !on(now2(`FAN_${fan}_RUNS`)) && on(now2("REC_FAN_FAIL")) && powered(place)(now2) ? "Stands" : void 0
        }),
        rows: [["Runs", (now2) => yes(now2(`FAN_${fan}_RUNS`))], ["RECIRC button", button2("AIR_RECIRC")], ...plugs(place)]
      },
      {
        id: "outflow" + side,
        name: "Outflow " + off,
        kind: "unit",
        at: [at(1), 4],
        about: side ? "The crew moves it with the knob when the automatic control is off." : "The automatic control holds the cabin's pressure with it.",
        read: (now2) => ({ power: now2(valve4) > 0.5 ? "live" : "dead", values: [percent(now2(valve4))] }),
        rows: [["Open", (now2) => percent(now2(valve4))]]
      }
    ];
  }
  var controlled = powered("D5", "X6");
  var middle2 = [
    {
      id: "apu",
      name: "APU",
      kind: "source",
      at: [2, 0],
      about: "The auxiliary power unit in the tail: a small turbine that gives air and electricity while the engines stand.",
      read: (now2) => {
        const state2 = is(now2("APU_STATE")), ready = on(now2("APU_START_READY"));
        return {
          power: on(now2("BLEED_APU")) ? "live" : ready ? "ready" : "dead",
          values: [percent(now2("APU_SPEED")), ...state2 ? [degrees(now2("APU_EGT"))] : []],
          fault: on(now2("APU_BURNS")) ? "Fire" : on(now2("APU_MASTER_FAIL")) ? "Shut itself down" : void 0
        };
      },
      rows: [
        ["State", (now2) => {
          var _a;
          return (_a = ["Off", "Starts", "Runs", "Runs down"][is(now2("APU_STATE"))]) != null ? _a : "Off";
        }],
        ["Speed", (now2) => percent(now2("APU_SPEED"))],
        ["Exhaust gas", (now2) => degrees(now2("APU_EGT"))],
        ["Burns", (now2) => hourly(now2("APU_FLOW") * KILOS)],
        ["Fuel valve", (now2) => {
          var _a;
          return (_a = ["Shut", "Open", "Failed"][is(now2("APU_FUEL_SOV"))]) != null ? _a : "Shut";
        }],
        ["Its air is in the ducts", (now2) => yes(now2("BLEED_APU"))],
        ["Gives", (now2) => minute(now2("BLEED_APU_FLOW"))],
        ...plugs("Y2", "Y4")
      ]
    },
    {
      id: "pressure",
      name: "Cabin pressure",
      kind: "bus",
      at: [2, 5],
      span: [0.57, 3.43],
      about: "The height that the air inside is like, and how much more it presses than the air outside.",
      read: (now2) => ({
        power: now2("CABIN_PSI") > 0.05 ? "live" : "ready",
        values: [feet(now2("CABIN_HEIGHT")), fine(now2("CABIN_PSI"))],
        fault: on(now2("WARN_CAB_ALT_CAB_ALT")) ? "Cabin too high, " + feet(now2("CABIN_HEIGHT")) : on(now2("CPCS_AUTO_FAIL")) && controlled(now2) ? "Automatic control failed" : void 0
      }),
      rows: [
        ["Cabin height", (now2) => feet(now2("CABIN_HEIGHT"))],
        ["On the screens", (now2) => feet(now2("CABIN_ALT"))],
        ["Climbs", (now2) => feet(now2("CABIN_RATE")) + "/min"],
        ["Over the outside", (now2) => fine(now2("CABIN_PSI"))],
        ["Control", (now2) => on(now2("PRESS_AUTO_MAN")) ? "MAN" : on(now2("CPCS_AUTO_FAIL")) ? "AUTO, failed" : "AUTO"],
        ["Both sensors agree", (now2) => on(now2("CPCS_MISCOMPARE")) ? "No" : "Yes"],
        ...plugs("D5", "X6", "D26")
      ]
    }
  ];
  var wires = (side) => {
    const name = SIDES2[side], places = (...way2) => mirrored(side, ...way2);
    return [
      { from: "engine" + side, to: "duct" + side, way: places([0, 0], [0, 1]), contact: valve2(
        "main" + side,
        "Main bleed valve " + name,
        "Lets the engine's air into the duct and holds its pressure down. Heat or too much pressure shuts it.",
        `BLEED_${name}_MAIN`,
        plugs(side ? "X5" : "E1")
      ) },
      { from: "duct" + side, to: "pack" + side, way: places([1, 1], [1, 2]), contact: valve2(
        "packValve" + side,
        "Pack valve " + name,
        "Sets how much air the pack takes.",
        `PACK_${name}_OPEN`,
        plugs("E3", "X2")
      ) },
      { from: "pack" + side, to: "room" + side, way: places([1, 2], [1, 3]) },
      { from: "fan" + side, to: "room" + side, way: places([0, 3], [1, 3]) },
      { from: "room" + side, to: "outflow" + side, way: places([1, 3], [1, 4]) },
      { from: "outflow" + side, to: "pressure", way: places([1, 4], [1, 5]) }
    ];
  };
  var air = {
    columns: 5,
    rows: 6,
    flows: true,
    words: ["Flows", "Ready", "Off"],
    parts: [...both2((side) => [...supply(side), ...room(side)]), ...middle2],
    wires: [
      ...both2(wires),
      { from: "pack1", to: "room0", way: [[2.72, 2], [2.72, 2.5], [1.28, 2.5], [1.28, 3]] },
      { from: "duct0", to: "duct1", way: [[0.5, 1], [3.5, 1]], contact: valve2(
        "cross",
        "Crossbleed valve",
        "Joins both ducts, so that one engine can feed both packs.",
        "BLEED_CROSS",
        plugs("X3", "E16")
      ) },
      {
        from: "apu",
        to: "duct1",
        way: [[2.28, 0], [2.28, 0.5], [2.72, 0.5], [2.72, 1]],
        contact: valve2("apuValve", "APU bleed valve", "Lets the unit's air into the right duct with BLEED APU in and the unit up to speed.", "BLEED_APU_VALVE", [
          ["Its duct", (now2) => on(now2("BLEED_APU_LEAK")) ? "Leaks" : "Tight"],
          ...plugs("Y5", "Y6")
        ], 1)
      }
    ]
  };

  // src/pages/electrics/direct.ts
  var ACROSS = [[-0.43, 0.37], [0.43, 1.29], [1.35, 1.97], [2.03, 2.65], [2.71, 3.57], [3.63, 4.43]];
  var flow = (one2) => amps(Math.abs(one2)) + (one2 > 0.5 ? " out" : one2 < -0.5 ? " in" : "");
  var short = (one2) => one2 < -0.5 ? flow(one2) : amps(one2);
  function generator(side) {
    const name = SIDES2[side], main2 = side + 1;
    return {
      id: "gen" + main2,
      name: "GEN " + name,
      kind: "source",
      at: [side * 4, 0],
      span: ACROSS[side * 5],
      about: `Turns the ${side ? "right" : "left"} engine for its start, then feeds main bus ${main2}. It joins the bus by itself once the engine is fast enough.`,
      read: (now2) => on(now2(`GEN_${name}_STARTING`)) ? { power: "live", values: ["Start", amps(Math.abs(now2(`GEN_${name}_AMPS`)))] } : on(now2(`GEN_${name}_ONLINE`)) ? {
        power: "live",
        values: [volts(now2(`DC_MAIN_${main2}_VOLTS`)), amps(now2(`GEN_${name}_AMPS`))],
        fault: on(now2(`GEN_${name}_OVHT`)) ? "Too hot" : void 0
      } : { power: "dead", values: ["Off"], fault: on(now2(`GEN_${name}_TRIPPED`)) ? "Tripped" : void 0 },
      rows: [
        ["Current", (now2) => amps(now2(`GEN_${name}_AMPS`))],
        ["On its bus", (now2) => yes(now2(`GEN_${name}_ONLINE`))],
        ["Turns its engine", (now2) => yes(now2(`GEN_${name}_STARTING`))],
        ["Winding", (now2) => degrees(now2(`GEN_${name}_HEAT`))],
        ["Tripped", (now2) => on(now2(`GEN_${name}_TRIPPED`)) ? "Yes, push its button out and in" : "No"]
      ]
    };
  }
  function battery(number2) {
    const heat = `WARN_${number2 === 1 ? "L" : "R"}_OIL_PRS_LOWER_BAT${number2}_OVHT`, bat = "BAT_" + number2;
    return {
      id: "bat" + number2,
      name: "BAT " + number2,
      kind: "source",
      at: [number2 * 2 - 1, 0],
      span: ACROSS[number2 === 1 ? 1 : 4],
      about: `Feeds main bus ${number2} while no generator does, and is charged by it afterwards.`,
      read: (now2) => ({
        power: on(now2(bat + "_CLOSED")) ? "live" : on(now2(`DC_HOT_${number2}_LIVE`)) ? "ready" : "dead",
        values: [volts(now2(`DC_HOT_${number2}_VOLTS`)), ...on(now2(bat + "_CLOSED")) ? [short(now2(bat + "_AMPS"))] : []],
        fault: on(now2(heat)) ? "Too hot" : on(now2(`ELEC_${bat}_FAIL`)) ? "Cut off" : void 0
      }),
      rows: [
        ["Voltage", (now2) => volts(now2(`DC_HOT_${number2}_VOLTS`))],
        ["Current", (now2) => flow(now2(bat + "_AMPS"))],
        ["Charge left", (now2) => percent(now2(bat + "_CHARGE"))],
        ["Temperature", (now2) => degrees(now2(bat + "_HEAT"))]
      ]
    };
  }
  var ground2 = {
    id: "extDc",
    name: "EXT DC",
    kind: "source",
    at: [1.66, 0],
    span: ACROSS[2],
    about: "The ground unit. While it feeds the aircraft, it joins both main buses and takes the batteries off.",
    read: (now2) => on(now2("ELEC_EXT_DC_ON")) ? { power: "live", values: [amps(now2("EXT_DC_AMPS"))] } : on(now2("ELEC_EXT_DC_AVAIL")) ? { power: "ready", values: ["Ready"] } : { power: "dead", values: ["No plug"] },
    rows: [
      ["Plugged in", (now2) => yes(now2("ELEC_EXT_DC_ON") + now2("ELEC_EXT_DC_AVAIL"))],
      ["Current", (now2) => amps(now2("EXT_DC_AMPS"))]
    ]
  };
  var STATES2 = ["Off", "Starts", "Runs", "Runs down"];
  var auxiliary = {
    id: "apu",
    name: "APU",
    kind: "source",
    at: [2.34, 0],
    span: ACROSS[3],
    about: "The generator of the auxiliary power unit in the tail. It turns the unit for its start. Then, with GEN APU in, it feeds the main bus whose engine generator is missing.",
    read: (now2) => on(now2("GEN_APU_STARTING")) || on(now2("GEN_APU_ONLINE")) ? { power: "live", values: [on(now2("GEN_APU_STARTING")) ? "Start" : amps(now2("GEN_APU_AMPS"))] } : {
      power: on(now2("APU_START_READY")) ? "ready" : "dead",
      values: [on(now2("APU_START_READY")) ? "Ready" : "Off"],
      fault: on(now2("GEN_APU_OVHT")) ? "Too hot" : on(now2("GEN_APU_TRIPPED")) ? "Tripped" : void 0
    },
    rows: [
      ["The unit", (now2) => {
        var _a;
        return (_a = STATES2[now2("APU_STATE")]) != null ? _a : STATES2[0];
      }],
      ["Its speed", (now2) => percent(now2("APU_SPEED"))],
      ["Current", (now2) => amps(now2("GEN_APU_AMPS"))],
      ["Feeds", (now2) => {
        var _a;
        return (_a = FEEDS[now2("GEN_APU_BUS")]) != null ? _a : FEEDS[0];
      }],
      ["Tripped", (now2) => on(now2("GEN_APU_TRIPPED")) ? "Yes, push its button out and in" : "No"],
      ...plugs("Y1", "Y2", "Y3")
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
  var main = (number2) => bus({
    id: "main" + number2,
    key: "MAIN_" + number2,
    name: "Main bus " + number2,
    at: [number2 === 1 ? 0.7 : 3.3, 1],
    span: number2 === 1 ? [-0.43, 1.8] : [2.2, 4.43],
    about: "Joins the generator and the battery of its side with the buses below. The control unit cuts it off when it has a short circuit.",
    fault: (now2) => on(now2(`DC_MAIN_${number2}_CUT_OFF`)) ? "Cut off" : void 0
  });
  var pack = (key) => [
    ["Its own pack gives", (now2) => amps(Math.max(0, now2(`PACK_${key}_AMPS`)))],
    ["Charge of the pack", (now2) => percent(now2(`PACK_${key}_CHARGE`))]
  ];
  var FEEDS = ["Nothing", "Main bus 1", "Main bus 2", "TRU"];
  var WAYS3 = ["Nothing", "Bus 1", "Essential bus"];
  var parts = [
    generator(0),
    battery(1),
    ground2,
    auxiliary,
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
        return (_a = WAYS3[now2("DC_HYD_SUB_FEED")]) != null ? _a : WAYS3[0];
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
    passes: (now2) => on(now2(variable)),
    rows: [["Position", (now2) => on(now2(variable)) ? "Closed" : "Open"], ...more]
  });
  var fuse = (id, key, name) => ({
    id,
    name,
    kind: "fuse",
    about: "150 A. Only a mechanic replaces it.",
    passes: (now2) => !on(now2(`DC_${key}_FUSE_BLOWN`)),
    rows: [
      ["State", (now2) => on(now2(`DC_${key}_FUSE_BLOWN`)) ? "Blown" : "Good"],
      ["Current", (now2) => amps(now2(`DC_${key}_FEED_AMPS`))]
    ]
  });
  function breaker(id, place, name, leg = 0) {
    const out = isOut(place);
    return {
      id,
      name,
      leg,
      kind: "breaker",
      about: `Circuit breaker ${place}, ${amperes(place)} A.`,
      passes: (now2) => !out(now2),
      rows: [["Position", (now2) => out(now2) ? "Pulled" : "In"]]
    };
  }
  var choice = (id, name, about, variable, way2, leg = 0) => ({
    id,
    name,
    about,
    leg,
    kind: "relay",
    passes: (now2) => Math.round(now2(variable)) === way2,
    rows: [["Position", (now2) => Math.round(now2(variable)) === way2 ? "Closed" : "Open"]]
  });
  var LINE = "Joins the generator to its bus once it gives the right voltage.";
  var AUXILIARY = "Closes with GEN APU in and the unit up to speed, on a main bus that no engine generator feeds.";
  var BETTER = "The control unit hangs the essential bus on the better main bus.";
  var wires2 = [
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
      way: [[1.45, 0], [1.45, 1]],
      contact: relay("extRelay", "Ground power relay", "Closes with the EXT DC button in.", "ELEC_EXT_DC_ON")
    },
    {
      from: "apu",
      to: "main1",
      way: [[2.15, 0], [2.15, 0.5], [1.75, 0.5], [1.75, 1]],
      contact: choice("apuRelay1", "APU generator to main bus 1", AUXILIARY, "GEN_APU_BUS", 1, 1)
    },
    {
      from: "apu",
      to: "main2",
      way: [[2.5, 0], [2.5, 1]],
      contact: choice("apuRelay2", "APU generator to main bus 2", AUXILIARY, "GEN_APU_BUS", 2)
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
  var mainsBus = (number2) => ({
    id: "ac" + number2,
    name: "AC bus " + number2,
    kind: "bus",
    at: [number2 * 2 - 2, 5],
    about: "115 V, with a frequency that follows the propellers: about 400 Hz in the cruise.",
    read: (now2) => ({
      power: on(now2(`AC_BUS_${number2}_VOLTS`)) ? "live" : "dead",
      values: [mains(now2(`AC_BUS_${number2}_VOLTS`))]
    }),
    rows: [["Voltage", (now2) => mains(now2(`AC_BUS_${number2}_VOLTS`))]]
  });
  var inverter = (number2) => ({
    id: "inv" + number2,
    name: "INV " + number2,
    kind: "unit",
    at: [number2 + 2, 4],
    about: `Makes alternating current of 400 Hz from the ${number2 === 1 ? "essential bus" : "non-essential bus 2"}.`,
    read: (now2) => on(now2(`INV_${number2}_ONLINE`)) ? { power: "live", values: ["On", amps(now2(`INV_${number2}_AMPS`))] } : { power: "dead", values: ["Off"], fault: on(now2(`ELEC_INV_${number2}_FAIL`)) ? "No output" : void 0 },
    rows: [
      ["Takes", (now2) => amps(now2(`INV_${number2}_AMPS`))],
      ["Its button shows", (now2) => on(now2(`ELEC_INV_${number2}_OFF`)) ? "OFF" : on(now2(`ELEC_INV_${number2}_FAIL`)) ? "FAIL" : "No light"]
    ]
  });
  var inverterBus = (number2) => ({
    id: "invBus" + number2,
    name: "Inv bus " + number2,
    kind: "bus",
    at: [number2 + 2, 5],
    span: number2 === 1 ? [2.57, 3.34] : [3.66, 4.43],
    about: "Two buses in one frame, 115 V and 26 V, for instruments and avionics.",
    breakers: "INV_BUS_" + number2,
    pulled: (now2) => now2(`INV_BUS_${number2}_BREAKERS_OUT`),
    read: (now2) => ({
      power: on(now2(`INV_BUS_${number2}_VOLTS`)) ? "live" : "dead",
      values: [mains(now2(`INV_BUS_${number2}_VOLTS`)), mains(now2(`INV_BUS_${number2}_LOW_VOLTS`))]
    }),
    rows: [
      ["High voltage", (now2) => mains(now2(`INV_BUS_${number2}_VOLTS`))],
      ["Low voltage", (now2) => mains(now2(`INV_BUS_${number2}_LOW_VOLTS`))]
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
      read: (now2) => on(now2("ELEC_EXT_AC_ON")) ? { power: "live", values: ["On"] } : on(now2("ELEC_EXT_AC_AVAIL")) ? { power: "ready", values: ["Ready"] } : { power: "dead", values: ["No plug"] },
      rows: [["Feeds the buses", (now2) => on(now2("ELEC_EXT_AC_ON")) ? "Yes" : "No"], ...plugs("Z1")]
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
    passes: (now2) => Math.round(now2(variable)) === wanted,
    rows: [["Position", (now2) => Math.round(now2(variable)) === wanted ? "Closed" : "Open"]]
  });
  var PICK = "The TRU switch picks the alternator that feeds the unit.";
  var wires3 = [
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
    wires: [...wires2, ...wires3],
    words: ["Live", "Ready", "No power"]
  };

  // src/pages/engines.ts
  var TURNS = 1;
  var AWAKE = 25;
  var SELECTOR = [["START", "OFF", "VENT"], ["VENT", "OFF", "START"]];
  var button3 = (name, pushed, out) => (now2) => on(now2(name)) ? pushed : out;
  function engine(side) {
    const name = SIDES2[side], at = mirror(side), of = (key) => (now2) => now2(`ENG_${key}_${name}`);
    const feeds = side ? ["R4", "D21"] : ["I1", "D15"];
    const [nh, np, torque, itt, blade] = [of("NH"), of("NP"), of("TORQUE"), of("ITT"), of("BLADE")];
    const [oil, heat, level, governor] = [of("OIL_PRESS"), of("OIL_HEAT"), of("OIL_LEVEL"), of("PROP_PRESS")];
    const burns = (now2) => on(of("BURNS")(now2)), ecu = `ENG_ECU_${name}_WORKS`;
    const burn = (now2) => now2(`FUEL_BURN_${name}_KGH`);
    return [
      {
        id: "starter" + side,
        name: "Starter " + name,
        kind: "source",
        at: [at(0), 0],
        about: "The generator, used as a motor, turns the engine until it runs by itself.",
        read: (now2) => on(now2(`ENGINE_START_${name}_START`)) ? { power: "live", values: ["Turns"] } : { power: "dead", values: ["Off"] },
        rows: [
          ["Selector", (now2) => {
            var _a;
            return (_a = SELECTOR[side][Math.round(now2("START_SELECTOR_" + name))]) != null ? _a : "OFF";
          }],
          ...plugs(side ? "D19" : "D17")
        ]
      },
      {
        id: "spark" + side,
        name: "Ignition " + name,
        kind: "source",
        at: [at(1), 0],
        about: "Two igniters light the fuel.",
        read: (now2) => on(of("IGNITING")(now2)) ? { power: "live", values: ["Sparks"] } : { power: "dead", values: ["Off"] },
        rows: [["Sparks", (now2) => yes(of("IGNITING")(now2))], ...plugs(side ? "D20" : "D16")]
      },
      {
        id: "core" + side,
        name: "Gas generator " + name,
        kind: "bus",
        at: [at(0.5), 1],
        span: spanned(side, -0.43, 1.43),
        about: `The ${WORDS[side]} engine's compressors, its flame and the turbines that drive them. NH is the speed of the inner shaft, ITT the heat between the turbines.`,
        read: (now2) => ({
          power: burns(now2) ? "live" : nh(now2) > TURNS ? "ready" : "dead",
          values: ["NH " + percent(nh(now2)), degrees(itt(now2))]
        }),
        rows: [["NH", (now2) => percent(nh(now2))], ["ITT", (now2) => degrees(itt(now2))], ["Fuel burns", (now2) => burns(now2) ? "Yes" : "No"]]
      },
      {
        id: "control" + side,
        name: "ECU " + name,
        kind: "unit",
        at: [at(0), 2],
        about: "The electronic control sets the fuel. Without it the mechanical one does, and the crew must look after the limits.",
        read: (now2) => ({
          power: on(now2(ecu)) ? "live" : "dead",
          values: [on(now2(ecu)) ? "Works" : on(now2("ECU_" + name)) ? "MAN" : "Off"],
          fault: on(now2(`ECU_${name}_FAIL`)) && !on(now2("ECU_" + name)) && powered(...feeds)(now2) && nh(now2) > AWAKE ? "Failed" : void 0
        }),
        rows: [["Its button", button3("ECU_" + name, "MAN", "AUTO")], ...plugs(...feeds)]
      },
      {
        id: "flow" + side,
        name: "Fuel " + name,
        kind: "unit",
        at: [at(1), 2],
        about: "What the engine burns.",
        read: (now2) => burn(now2) > TURNS ? { power: "live", values: [hourly(burn(now2))] } : { power: "dead", values: ["None"] },
        rows: [["Burns", (now2) => hourly(burn(now2))], ["Whole wing, by its gauge", (now2) => now2(`FUEL_QTY_${name}_KG`).toFixed(0) + " kg"]]
      },
      {
        id: "gears" + side,
        name: "Gearbox " + name,
        kind: "bus",
        at: [at(0.5), 3],
        span: spanned(side, -0.43, 1.43),
        about: "The power turbine drives the propeller through it. The torque tells the power.",
        read: (now2) => ({
          power: torque(now2) > TURNS ? "live" : np(now2) > TURNS ? "ready" : "dead",
          values: ["Torque " + percent(torque(now2)), "NP " + percent(np(now2))]
        }),
        rows: [["Torque", (now2) => percent(torque(now2))], ["Propeller, NP", (now2) => percent(np(now2))]]
      },
      {
        id: "propeller" + side,
        name: "Prop " + name,
        kind: "unit",
        at: [at(1), 4],
        about: "Six blades that turn in the hub. A governor holds the speed with oil; without oil they go into the wind.",
        read: (now2) => ({
          power: np(now2) > TURNS ? "live" : "dead",
          values: [on(of("FEATHERED")(now2)) ? "Feathered" : angle(blade(now2))],
          fault: on(of("PROP_LOW")(now2)) ? "Oil low" : void 0
        }),
        rows: [
          ["Blades at", (now2) => angle(blade(now2))],
          ["Feathered", (now2) => yes(of("FEATHERED")(now2))],
          ["Governor's oil", (now2) => psi(governor(now2))],
          ["MAN FEATHER", button3("FEATHER_" + name, "In", "Out")],
          ...plugs(side ? "D22" : "D14")
        ]
      },
      {
        id: "pump" + side,
        name: "Aux pump " + name,
        kind: "unit",
        at: [at(0), 4],
        about: "An electric pump that turns the blades into the wind when the engine gives no oil.",
        read: (now2) => on(of("PROP_PUMP")(now2)) ? { power: "live", values: ["Runs"] } : { power: "dead", values: ["Off"] },
        rows: [["Runs", (now2) => yes(of("PROP_PUMP")(now2))]]
      },
      {
        id: "oil" + side,
        name: "Oil " + name,
        kind: "unit",
        at: [at(0.5), 5],
        about: "For engine, gearbox and propeller.",
        read: (now2) => ({
          power: oil(now2) > TURNS ? "live" : "dead",
          values: [psi(oil(now2)), degrees(heat(now2))]
        }),
        rows: [
          ["Pressure", (now2) => psi(oil(now2))],
          ["Temperature", (now2) => degrees(heat(now2))],
          ["Level", (now2) => percent(level(now2))]
        ]
      }
    ];
  }
  var middle3 = [
    {
      id: "sync",
      name: "Prop sync",
      kind: "unit",
      at: [2, 3],
      about: "The synchrophaser holds both propellers at one speed and brings their blades into step, which makes the cabin quieter.",
      read: (now2) => on(now2("ENG_SYNC")) ? { power: "live", values: ["In step"] } : { power: "dead", values: ["Off"] },
      rows: [["In step", (now2) => yes(now2("ENG_SYNC"))], ...plugs("D18")]
    },
    {
      id: "autofeather",
      name: "Autofeather",
      kind: "unit",
      at: [2, 4],
      about: "For take-off: when one engine loses its power, it feathers that propeller by itself, and never both.",
      read: (now2) => on(now2("FEATHER_AUTO_ARM")) ? { power: "live", values: ["Armed"] } : { power: "dead", values: [on(now2("FEATHER_AUTO")) ? "On" : "Off"] },
      rows: [["Armed", (now2) => yes(now2("FEATHER_AUTO_ARM"))], ["Its button", button3("FEATHER_AUTO", "In", "OFF")]]
    }
  ];
  var wires4 = (side) => {
    const link = (from, to, ...way2) => ({ from: from + side, to: to + side, way: mirrored(side, ...way2) });
    return [
      link("starter", "core", [0, 0], [0, 1]),
      link("spark", "core", [1, 0], [1, 1]),
      link("control", "core", [0, 2], [0, 1]),
      link("flow", "core", [1, 2], [1, 1]),
      link("core", "gears", [0.5, 1], [0.5, 3]),
      link("gears", "propeller", [1, 3], [1, 4]),
      link("pump", "propeller", [0, 4], [1, 4]),
      link("oil", "gears", [0.5, 5], [0.5, 3]),
      { from: "autofeather", to: "propeller" + side, way: mirrored(side, [2, 4], [1, 4]) }
    ];
  };
  var engines = {
    columns: 5,
    rows: 6,
    flows: true,
    words: ["Works", "Turns", "Off"],
    parts: [...both2(engine), ...middle3],
    wires: both2(wires4)
  };

  // src/pages/fuel.ts
  var SOME = 0.5;
  var PUSH3 = 1;
  var BURNS = 1;
  var TURNS2 = 50;
  var SHOWN = ["Gauged", "Counted down", "Nothing"];
  var SELECTOR2 = ["LH", "OFF", "RH"];
  var pushes = (side) => (now2) => now2(`FUEL_JETPMP_${side}_PRSS`) > PUSH3 || now2(`FUEL_ELPMP_${side}_PRSS`) > PUSH3;
  function tanks(side) {
    const name = SIDES2[side], at = mirror(side), full = (kind) => `FUEL_TANK_${name}_${kind}_KG`;
    const tank = (id, kind, place, about, low) => ({
      id: id + side,
      name: `${kind[0]}${kind.slice(1).toLowerCase()} ${name}`,
      kind: "source",
      at: [at(place), low ? 1 : 0],
      about,
      read: (now2) => {
        const there = now2(full(kind));
        return {
          power: there < SOME ? "dead" : pushes(name)(now2) ? "live" : "ready",
          values: [kilos(there)],
          fault: low && on(now2(low)) ? "Low, " + kilos(there) : void 0
        };
      },
      rows: [
        ["In this tank", (now2) => kilos(now2(full(kind)))],
        ["Whole wing, by its gauge", (now2) => kilos(now2(`FUEL_QTY_${name}_KG`))],
        ["Temperature", (now2) => degrees(now2(`FUEL_TANK_${name}_TEMP`))]
      ]
    });
    return [
      tank("inner", "INNER", 1, `The largest tank of the ${WORDS[side]} wing. It runs into the outer one.`),
      tank("outer", "OUTER", 0, "It runs into the feeder tank at the wing's end."),
      tank(
        "feeder",
        "FEEDER",
        0.5,
        "Both pumps stand in it. The other two tanks keep it full.",
        `FUEL_FEEDER_LOW_${name}`
      )
    ];
  }
  function pumps(side) {
    const name = SIDES2[side], at = mirror(side), jet = "FUEL_JETPMP_" + name, electric = "FUEL_ELPMP_" + name;
    const fed = powered(side ? "C25" : "C14");
    const pump2 = (id, words, place, about, variable, off, rows, failed) => ({
      id: id + side,
      name: `${words} ${name}`,
      kind: "unit",
      at: [at(place), 2],
      about,
      read: (now2) => now2(variable + "_PRSS") > PUSH3 ? { power: "live", values: [fine(now2(variable + "_PRSS"))], fault: failed(now2) } : { power: "dead", values: [off(now2)], fault: failed(now2) },
      rows: [["Pressure", (now2) => fine(now2(variable + "_PRSS"))], ...rows]
    });
    return [
      pump2(
        "jet",
        "Jet pump",
        0,
        `A stream from the ${WORDS[side]} engine's own pump drives it, so it works as long as the engine turns.`,
        jet,
        (now2) => now2("ENG_NH_" + name) > TURNS2 ? "Off" : "Engine off",
        [["Its button", (now2) => on(now2(jet)) ? "OFF" : "In"], ...plugs(side ? "C24" : "C15")],
        (now2) => on(now2(jet + "_FAIL")) && now2("ENG_NH_" + name) > TURNS2 ? "No pressure" : void 0
      ),
      pump2(
        "electric",
        "El. pump",
        1,
        "For the start, for crossfeed, and when the jet pump is weak. AUTO switches it on by itself.",
        electric,
        (now2) => fed(now2) ? "Off" : "No power",
        [
          ["Switched on", (now2) => yes(now2(electric + "_RUNS"))],
          ["By hand", (now2) => yes(now2(electric))],
          ["AUTO", (now2) => on(now2("FUEL_ELPMP_AUTO_" + name)) ? "OFF" : "In"],
          ...plugs(side ? "C25" : "C14")
        ],
        (now2) => !fed(now2) ? void 0 : on(now2(electric + "_RUNS")) && now2(electric + "_PRSS") <= PUSH3 || on(now2(electric + "_FAIL")) ? "No pressure" : on(now2(`FUEL_ELPMP_AUTO_${name}_FAIL`)) ? "AUTO failed" : void 0
      )
    ];
  }
  function line2(side) {
    const name = SIDES2[side], at = mirror(side), pipe = `FUEL_PIPE_${name}_PSI`, burn = `FUEL_BURN_${name}_KGH`;
    return [
      {
        id: "pipe" + side,
        name: "Feed line " + name,
        kind: "bus",
        at: [at(0.5), 3],
        span: spanned(side, -0.43, 1.43),
        about: "What both pumps push into. A heater keeps ice out of the fuel.",
        read: (now2) => ({
          power: now2(pipe) > PUSH3 ? "live" : "dead",
          values: [fine(now2(pipe)), degrees(now2(`FUEL_FEED_${name}_TEMP`))]
        }),
        rows: [
          ["Pressure", (now2) => fine(now2(pipe))],
          ["Behind the heater", (now2) => degrees(now2(`FUEL_FEED_${name}_TEMP`))]
        ]
      },
      {
        id: "engine" + side,
        name: "Engine " + name,
        kind: "unit",
        at: [at(0.5), 4],
        about: "It needs 5 psi at its inlet. With less it lives for a moment on what stands in the line.",
        read: (now2) => ({
          power: now2(burn) > BURNS ? "live" : now2(`FUEL_PRSS_${name}`) > PUSH3 ? "ready" : "dead",
          values: [now2(burn) > BURNS ? hourly(now2(burn)) : "Off"],
          fault: on(now2(`FUEL_FLOW_${name}_BAR`)) && on(now2("FUEL_PRSS_LOW_" + name)) ? "Low pressure" : on(now2("FUEL_FILTER_" + name)) || on(now2("FUEL_LP_FILTER_" + name)) ? "Filter blocked" : void 0
        }),
        rows: [
          ["Burns", (now2) => hourly(now2(burn))],
          ["Pressure at the inlet", (now2) => fine(now2("FUEL_PRSS_" + name))],
          ["HP filter", (now2) => on(now2("FUEL_FILTER_" + name)) ? "Blocked, passed by" : "Clear"],
          ["LP filter", (now2) => on(now2("FUEL_LP_FILTER_" + name)) ? "Blocked" : "Clear"]
        ]
      }
    ];
  }
  var gauge = (side) => [
    [side, (now2) => kilos(now2(`FUEL_QTY_${side}_KG`))],
    [side + " is", (now2) => {
      var _a;
      return (_a = SHOWN[Math.round(now2(`FUEL_QTY_${side}_SHOWN`))]) != null ? _a : SHOWN[0];
    }]
  ];
  var middle4 = [
    {
      id: "gauges",
      name: "Gauges",
      kind: "unit",
      at: [2, 0],
      about: "What the screens show for each wing. When a gauge fails, the crew can enter a figure, and the fuel burnt is taken off it.",
      read: (now2) => ({
        power: "ready",
        values: [now2("FUEL_QTY_LH_KG").toFixed(0), kilos(now2("FUEL_QTY_RH_KG"))],
        fault: SIDES2.some((side) => on(now2(`FUEL_QTY_${side}_FAIL`))) ? "Gauge failed" : void 0
      }),
      rows: both2((side) => gauge(SIDES2[side]))
    },
    {
      id: "refuel",
      name: "Refuelling",
      kind: "source",
      at: [2, 1],
      about: "The truck's hose at the right wing. Each valve shuts by itself at half of the chosen amount.",
      read: (now2) => SIDES2.some((side) => on(now2(`FUEL_REFUEL_${side}_OPEN`))) ? { power: "live", values: ["To " + kilos(now2("FUEL_PRESEL_KG"))] } : { power: "dead", values: ["Off"] },
      rows: [
        ["Chosen amount", (now2) => kilos(now2("FUEL_PRESEL_KG"))],
        ["LH takes no more", (now2) => yes(now2("FUEL_REFUEL_LH_HIGH"))],
        ["RH takes no more", (now2) => yes(now2("FUEL_REFUEL_RH_HIGH"))]
      ]
    }
  ];
  var valve3 = (id, name, about, passes, fault, rows = []) => ({
    id,
    name,
    about,
    kind: "valve",
    passes: (now2) => on(now2(passes)),
    fault: (now2) => !!fault && on(now2(fault)),
    rows: [["Position", (now2) => on(now2(passes)) ? "Open" : "Shut"], ...rows]
  });
  var wires5 = (side) => {
    const name = SIDES2[side], places = (...way2) => mirrored(side, ...way2);
    return [
      { from: "inner" + side, to: "outer" + side, way: places([1, 0], [0, 0]) },
      { from: "outer" + side, to: "feeder" + side, way: places([0.25, 0], [0.25, 1]) },
      { from: "feeder" + side, to: "jet" + side, way: places([0.25, 1], [0.25, 2]) },
      { from: "feeder" + side, to: "electric" + side, way: places([0.75, 1], [0.75, 2]) },
      { from: "jet" + side, to: "pipe" + side, way: places([0, 2], [0, 3]) },
      { from: "electric" + side, to: "pipe" + side, way: places([1, 2], [1, 3]) },
      {
        from: "pipe" + side,
        to: "engine" + side,
        way: places([0.5, 3], [0.5, 4]),
        contact: valve3("shutOff" + side, "Shut-off valve " + name, "The condition lever opens and shuts it; the fire button shuts it too.", `FUEL_FLOW_${name}_BAR`, `FUEL_SOV_${name}_FAIL`, plugs(side ? "C23" : "C16"))
      },
      {
        from: "refuel",
        to: "feeder" + side,
        way: places([2, 1], [0.5, 1]),
        contact: valve3(
          "refuelValve" + side,
          "Refuelling valve " + name,
          "Fuel fills the feeder first, then the outer and the inner tank.",
          `FUEL_REFUEL_${name}_OPEN`,
          void 0,
          plugs(side ? "C1" : "Z6")
        )
      }
    ];
  };
  var fuel2 = {
    columns: 5,
    rows: 5,
    flows: true,
    words: ["Flows", "Full", "Off or empty"],
    parts: [...both2((side) => [...tanks(side), ...pumps(side), ...line2(side)]), ...middle4],
    wires: [...both2(wires5), {
      from: "pipe0",
      to: "pipe1",
      way: [[0.5, 3], [3.5, 3]],
      contact: valve3(
        "crossfeed",
        "Crossfeed valve",
        "Open, one side's pumps can feed both engines. The selector names the engine that is to be fed by the other side.",
        "FUEL_XFEED_FLOW_LEVEL",
        "FUEL_XFEED_FAIL",
        [["Selector", (now2) => {
          var _a;
          return (_a = SELECTOR2[Math.round(now2("FUEL_XFEED"))]) != null ? _a : "OFF";
        }], ...plugs("C13", "C26")]
      )
    }]
  };

  // src/pages/hydraulics.ts
  var PRESSED = 300;
  var SOME2 = 1;
  var REASONS = ["Off", "On demand", "By hand", "Low level"];
  var KNOB = ["OFF", "AUTO", "MAN"];
  var VALVE = ["ALL", "AUTO", "ROLL"];
  var LEVER = ["OFF", "MAX", "PARK"];
  var pressed2 = (name) => (now2) => now2(name) > PRESSED;
  var line3 = pressed2("HYD_LINE_PSI");
  var gear = pressed2("HYD_GEAR_PSI");
  var open = (now2) => !on(now2("HYD_ROLL_ONLY"));
  var button4 = (name) => (now2) => on(now2(name)) ? "OFF" : "In";
  function reservoir(id, name, at, level, about, used, fault, more = []) {
    return {
      id,
      name,
      kind: "source",
      at,
      about,
      read: (now2) => ({
        power: now2(level) < SOME2 ? "dead" : used(now2) ? "live" : "ready",
        values: [percent(now2(level))],
        fault: fault(now2)
      }),
      rows: [["Level", (now2) => percent(now2(level))], ...more]
    };
  }
  var user = (id, name, at, about, live, values, rows, fault = () => void 0) => ({
    id,
    name,
    kind: "unit",
    at,
    about,
    rows,
    read: (now2) => ({ power: live(now2) ? "live" : "dead", values: values(now2), fault: fault(now2) })
  });
  var flap = (side) => (now2) => angle(now2("HYD_FLAP_" + side));
  var LEGS = [["Nose", "HYD_LEG_NOSE"], ["Left", "HYD_LEG_LH"], ["Right", "HYD_LEG_RH"]];
  function legs(now2) {
    const out = LEGS.map(([, name]) => now2(name));
    return out.every((one2) => one2 > 99.5) ? "Down" : out.every((one2) => one2 < 0.5) ? "Up" : "On the way";
  }
  var parts3 = [
    reservoir(
      "main",
      "Main tank",
      [1, 0],
      "HYD_MAIN_LEVEL",
      "The oil of the whole system.",
      (now2) => on(now2("HYD_MAIN_RUNS")),
      (now2) => on(now2("HYD_MAIN_QTY_LOW")) ? "Low, " + percent(now2("HYD_MAIN_LEVEL")) : void 0,
      [
        ["Oil temperature", (now2) => degrees(now2("HYD_HEAT"))],
        ["Its sensor", (now2) => on(now2("HYD_MAIN_QTY_FAIL")) ? "Failed" : "Good"]
      ]
    ),
    reservoir("standby", "Stby tank", [3, 0], "HYD_STBY_LEVEL", "Oil that a leak elsewhere cannot take: it is kept for the standby pump.", (now2) => now2("HYD_STBY_RUNS") > 0.5, () => void 0),
    {
      id: "mainPump",
      name: "Main pump",
      kind: "unit",
      at: [1, 1],
      about: "An electric pump on the alternating current, so it needs an alternator or the ground unit.",
      read: (now2) => ({
        power: on(now2("HYD_MAIN_RUNS")) ? "live" : "dead",
        values: [on(now2("HYD_MAIN_RUNS")) ? "Runs" : "Off"],
        fault: on(now2("HYD_MAIN_PMP_FAIL")) ? "Failed" : void 0
      }),
      rows: [["Runs", (now2) => yes(now2("HYD_MAIN_RUNS"))], ["Its button", button4("HYD_MAIN")]]
    },
    {
      id: "standbyPump",
      name: "Stby pump",
      kind: "unit",
      at: [3, 1],
      about: "A small pump on direct current. At AUTO it helps when the pressure falls under 1,958 psi.",
      read: (now2) => {
        var _a;
        return {
          power: now2("HYD_STBY_RUNS") > 0.5 ? "live" : "dead",
          values: [(_a = REASONS[Math.round(now2("HYD_STBY_RUNS"))]) != null ? _a : REASONS[0]],
          fault: on(now2("HYD_STBY_FAIL")) ? "Failed" : void 0
        };
      },
      rows: [
        ["Runs", (now2) => {
          var _a;
          return (_a = REASONS[Math.round(now2("HYD_STBY_RUNS"))]) != null ? _a : REASONS[0];
        }],
        ["Its knob", (now2) => {
          var _a;
          return (_a = KNOB[Math.round(now2("HYD_STBY_PUMP"))]) != null ? _a : KNOB[0];
        }],
        ...plugs("D7", "D9")
      ]
    },
    {
      id: "line",
      name: "System pressure",
      kind: "bus",
      at: [2, 2],
      span: [-0.43, 4.43],
      about: "The line behind the pumps. The gauge in the cockpit shows nothing when it has no power; this does.",
      read: (now2) => ({
        power: line3(now2) ? "live" : "dead",
        values: [psi(now2("HYD_LINE_PSI")), degrees(now2("HYD_HEAT"))],
        fault: on(now2("HYD_PRSS_HIGH")) ? "Too high, " + psi(now2("HYD_LINE_PSI")) : void 0
      }),
      rows: [
        ["Pressure", (now2) => psi(now2("HYD_LINE_PSI"))],
        ["On the gauge", (now2) => psi(now2("HYD_PSI"))],
        ["Oil temperature", (now2) => degrees(now2("HYD_HEAT"))],
        ["PRSS LOW told", (now2) => yes(now2("HYD_PRSS_LOW"))],
        ...plugs("D11")
      ]
    },
    user(
      "spoilers",
      "Spoilers",
      [0, 3],
      "The roll spoilers help the ailerons. They keep their oil when the priority valve cuts off everything else.",
      line3,
      (now2) => ["L " + percent(now2("SPOILER_L")), "R " + percent(now2("SPOILER_R"))],
      [["Left one out", (now2) => percent(now2("SPOILER_L"))], ["Right one out", (now2) => percent(now2("SPOILER_R"))]]
    ),
    user(
      "flaps",
      "Flaps",
      [1, 3],
      "Electronics move them with oil and stop them when both sides differ.",
      (now2) => line3(now2) && open(now2),
      (now2) => [flap("LH")(now2), ...powered("B14")(now2) ? [] : ["No power"]],
      [["Left side", flap("LH")], ["Right side", flap("RH")], ...plugs("B14")],
      (now2) => on(now2("FLAP_ASYM")) ? "Sides differ" : on(now2("FLAP_CTRL_FAIL")) && powered("B14")(now2) ? "Failed" : void 0
    ),
    user(
      "brakes",
      "Brakes",
      [2, 3],
      "The pedals' brakes, with an accumulator that lasts for a few more uses.",
      pressed2("HYD_NORMAL_PSI"),
      (now2) => [psi(now2("HYD_NORMAL_PSI"))],
      [
        ["Accumulator", (now2) => psi(now2("HYD_NORMAL_PSI"))],
        ["On the gauge", (now2) => psi(now2("HYD_BRAKE_PSI"))],
        ["Anti-skid", (now2) => on(now2("ANTI_SKID_FAIL")) ? "Failed" : on(now2("ANTI_SKID_INOP")) ? "Off" : "Works"],
        ...plugs("C2", "C3", "W3")
      ],
      (now2) => on(now2("ANTI_SKID_FAIL")) && powered("C3", "W3")(now2) ? "Anti-skid" : void 0
    ),
    {
      id: "gearLine",
      name: "Gear line",
      kind: "bus",
      at: [3.5, 3],
      span: [2.57, 4.43],
      about: "Behind the sensing valve, with the main accumulator.",
      read: (now2) => ({ power: gear(now2) ? "live" : "dead", values: [psi(now2("HYD_GEAR_PSI"))] }),
      rows: [["Pressure", (now2) => psi(now2("HYD_GEAR_PSI"))]]
    },
    user(
      "legs",
      "Gear",
      [3, 4],
      "Oil moves the legs both ways. Without it the crew lets them fall and pushes them home with the hand pump.",
      gear,
      (now2) => [legs(now2)],
      [
        ...LEGS.map(([word2, name]) => [word2 + " leg out", (now2) => percent(now2(name))]),
        ["Uplock", (now2) => on(now2("GEAR_UPLOCK_FAIL")) ? "Failed" : "Good"],
        ...plugs("C10", "C11")
      ],
      (now2) => on(now2("GEAR_UPLOCK_FAIL")) ? "Uplock failed" : void 0
    ),
    user(
      "steering",
      "Steering",
      [4, 4],
      "Turns the nose wheel. It comes in after the nose wheel has touched down.",
      (now2) => gear(now2) && now2("HYD_STEERING") > SOME2,
      (now2) => [now2("HYD_STEERING") > SOME2 ? percent(now2("HYD_STEERING")) : powered("C4")(now2) ? "Free" : "No power"],
      [["Authority", (now2) => percent(now2("HYD_STEERING"))], ["Its button", button4("NWS")], ...plugs("C4")],
      (now2) => on(now2("NWS_FAIL")) && powered("C4")(now2) ? "Failed" : void 0
    ),
    reservoir(
      "aux",
      "Hand tank",
      [0, 5],
      "HYD_AUX_LEVEL",
      "The small tank of the hand pump and of the parking brake.",
      () => false,
      (now2) => on(now2("HYD_AUX_QTY_LOW")) ? "Low, " + percent(now2("HYD_AUX_LEVEL")) : void 0,
      [["Its sensor", (now2) => on(now2("HYD_AUX_QTY_FAIL")) ? "Failed" : "Good"]]
    ),
    {
      id: "handPump",
      name: "Hand pump",
      kind: "unit",
      at: [1, 5],
      about: "Under its cover on the cockpit floor. It charges the parking brake or pushes the gear home.",
      read: (now2) => on(now2("HYD_COVER_OPEN")) ? { power: "ready", values: ["Cover open"] } : { power: "dead", values: ["Stowed"] },
      rows: [["Cover", (now2) => on(now2("HYD_COVER_OPEN")) ? "Open" : "Shut"]]
    },
    {
      id: "park",
      name: "Park brake",
      kind: "unit",
      at: [3.5, 5],
      about: "The lever brakes all wheels from an accumulator of its own.",
      read: (now2) => ({
        power: now2("HYD_PARK_PSI") > PRESSED ? on(now2("BRAKE")) ? "live" : "ready" : "dead",
        values: [psi(now2("HYD_PARK_PSI"))],
        fault: on(now2("HYD_ACCU_LOW")) ? "Low, " + psi(now2("HYD_PARK_PSI")) : void 0
      }),
      rows: [
        ["Accumulator", (now2) => psi(now2("HYD_PARK_PSI"))],
        ["Lever", (now2) => {
          var _a;
          return (_a = LEVER[Math.round(now2("BRAKE"))]) != null ? _a : LEVER[0];
        }]
      ]
    }
  ];
  var priority = (id) => ({
    id,
    name: "Priority valve",
    kind: "valve",
    passes: open,
    about: "At AUTO it shuts when the main tank is nearly empty. What is left is then for the roll spoilers alone.",
    rows: [
      ["Position", (now2) => open(now2) ? "Open to all" : "Roll spoilers only"],
      ["Its switch", (now2) => {
        var _a;
        return (_a = VALVE[Math.round(now2("HYD_VALVE"))]) != null ? _a : VALVE[0];
      }]
    ]
  });
  var wires6 = [
    { from: "main", to: "mainPump", way: [[1, 0], [1, 1]] },
    { from: "standby", to: "standbyPump", way: [[3, 0], [3, 1]] },
    { from: "mainPump", to: "line", way: [[1, 1], [1, 2]] },
    { from: "standbyPump", to: "line", way: [[3, 1], [3, 2]] },
    { from: "line", to: "spoilers", way: [[0, 2], [0, 3]] },
    { from: "line", to: "flaps", way: [[1, 2], [1, 3]], contact: priority("priorityFlaps") },
    { from: "line", to: "brakes", way: [[2, 2], [2, 3]], contact: priority("priorityBrakes") },
    { from: "line", to: "gearLine", way: [[3.5, 2], [3.5, 3]], contact: {
      id: "sensing",
      name: "Sensing valve",
      kind: "valve",
      passes: (now2) => on(now2("HYD_SENSING_OPEN")),
      about: "Shuts when the pressure falls, so that gear and steering cannot take it from flaps, brakes and roll spoilers.",
      rows: [["Position", (now2) => on(now2("HYD_SENSING_OPEN")) ? "Open" : "Shut"]]
    } },
    { from: "gearLine", to: "legs", way: [[3, 3], [3, 4]] },
    { from: "gearLine", to: "steering", way: [[4, 3], [4, 4]] },
    { from: "gearLine", to: "park", way: [[3.5, 3], [3.5, 5]] },
    { from: "aux", to: "handPump", way: [[0, 5], [1, 5]] },
    { from: "handPump", to: "park", way: [[1, 5], [3.5, 5]] },
    { from: "handPump", to: "legs", way: [[1.28, 5], [1.28, 4], [3, 4]] }
  ];
  var hydraulics = {
    columns: 5,
    rows: 6,
    flows: true,
    words: ["Pressure", "Ready", "No pressure"],
    parts: parts3,
    wires: wires6
  };

  // src/pages/index.ts
  var PAGES = [
    { id: "electrics", name: "Electrics", icon: ["M13 2 L5 14 L11 14 L10 22 L19 9 L13 9 Z"], scheme: electrics },
    {
      id: "fuel",
      name: "Fuel",
      icon: ["M12 3 C16 9 18 12 18 15 A6 6 0 0 1 6 15 C6 12 8 9 12 3 Z"],
      scheme: fuel2
    },
    {
      id: "hydraulics",
      name: "Hydraulics",
      icon: ["M7 3 L17 3 L17 12 L7 12 Z", "M12 12 L12 21", "M8 21 L16 21", "M7 8 L17 8"],
      scheme: hydraulics
    },
    {
      id: "air",
      name: "Air",
      icon: ["M3 9 L14 9 A3 3 0 1 0 11 6", "M3 14 L18 14 A3 3 0 1 1 15 17"],
      scheme: air
    },
    {
      id: "engines",
      name: "Engines",
      icon: ["M12 9 A3 3 0 1 0 12 15 A3 3 0 1 0 12 9", "M12 9 L12 2", "M12 15 L12 22", "M9 12 L2 12", "M15 12 L22 12"],
      scheme: engines
    },
    {
      id: "autopilot",
      name: "Autopilot",
      icon: ["M12 4 A8 8 0 1 0 12 20 A8 8 0 1 0 12 4", "M4 12 L9 12", "M15 12 L20 12", "M12 12 L12 7"]
    },
    {
      id: "ground",
      name: "Ground",
      icon: ["M3 8 L14 8 L14 17 L3 17 Z", "M14 11 L18 11 L21 14 L21 17 L14 17", "M7 17 L7 20", "M17 17 L17 20"]
    },
    { id: "load", name: "Load", icon: ["M8 9 L16 9 L20 21 L4 21 Z", "M12 3 A3 3 0 1 0 12 9 A3 3 0 1 0 12 3"] },
    {
      id: "runway",
      name: "Runway",
      icon: ["M8 3 L4 21", "M16 3 L20 21", "M12 4 L12 8", "M12 11 L12 14", "M12 17 L12 21"]
    },
    { id: "failures", name: "Failures", icon: ["M12 3 L22 20 L2 20 Z", "M12 9 L12 14", "M12 16.8 L12 17.4"] },
    { id: "aircraft", name: "Aircraft", icon: ["M12 2 L12 22", "M3 12 L21 12", "M8 20 L16 20"] }
  ];

  // ../avionics/src/kit/torque.ts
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
  function between(values, place) {
    const i = Math.min(Math.max(Math.floor(place), 0), values.length - 2);
    return values[i] + (values[i + 1] - values[i]) * (place - i);
  }
  function takeOffTorque(feet2, celsius, packs = true) {
    const place = Math.min(Math.max(feet2, 0), ROWS2[ROWS2.length - 1][0]) / (ROWS2[1][0] - ROWS2[0][0]);
    const all = between(ROWS2.map(([, first, torques]) => between(torques, (celsius - first) / STEP)), place);
    return Math.min(all * (packs ? 1 : PACKS), 100);
  }

  // ../avionics/src/kit/vref.ts
  var SLOWEST = 101;
  var FLAPS_20 = 8;
  var vref = (kilos2, flaps) => Math.round(Math.max(SLOWEST, 109 + (kilos2 - 13200) * 8 / 2200) + (flaps === 20 ? FLAPS_20 : 0));

  // src/runway.ts
  var POUNDS3 = 2.20462;
  var MOST2 = { takeoff: 30843, landing: 29167, least: 20723 };
  function read2(line5, at, held = false) {
    let i = line5.findIndex(([place]) => place >= at);
    if (held && (i === 0 || i < 0)) return line5[i < 0 ? line5.length - 1 : 0][1];
    i = i < 1 ? i < 0 ? line5.length - 1 : 1 : i;
    const [[a, low], [b, high]] = [line5[i - 1], line5[i]];
    return low + (high - low) * (at - a) / (b - a);
  }
  var FLAPLESS = 25;
  var SAFE = 116;
  var reference = (pounds, flaps) => vref(pounds / POUNDS3, flaps);
  var flapless = (pounds) => reference(pounds, 20) + FLAPLESS;
  function speeds(pounds) {
    const kilos2 = pounds / POUNDS3, v2 = Math.round(Math.max(SAFE, 119 + (kilos2 - 11710) * 14 / 2280));
    return { v1: v2 - 7, vr: v2 - 2, v2, vsec: Math.round(read2([[10500, 122], [13990, 137]], kilos2, true)) };
  }
  function density2(feet2, celsius) {
    return (1 - 68756e-10 * feet2) ** 5.2559 * 288.15 / (celsius + 273.15);
  }
  var HELD = 24740;
  function takeOff(pounds, field, packs) {
    const { height, celsius, wind, slope } = field, light = Math.min(pounds / HELD, 1);
    const air2 = density2(height, celsius) ** -1.55 * (takeOffTorque(height, celsius, packs) / 100) ** -0.64;
    return 1090 * (Math.max(pounds, HELD) / MOST2.takeoff) ** 1.8 * light * air2 * (1 + 0.0154 * slope) * (wind > 0 ? 1 - 4e-3 * wind : 1 - 0.0195 * wind);
  }
  var climbs = (field, packs) => Math.min(MOST2.takeoff, 30721 * (takeOffTorque(field.height, field.celsius, packs) / 80.5) ** 1.04);
  function heaviest(field, packs) {
    let [light, heavy] = [MOST2.least, MOST2.takeoff];
    if (takeOff(light, field, packs) > field.length) return 0;
    if (takeOff(heavy, field, packs) <= field.length) return heavy;
    while (heavy - light > 1) {
      const middle5 = (light + heavy) / 2;
      if (takeOff(middle5, field, packs) > field.length) heavy = middle5;
      else light = middle5;
    }
    return light;
  }
  var DRY = {
    20: [
      [[10, 640], [11.25, 655], [13.6, 738]],
      [[10, 659], [11.1, 672], [13.6, 768]],
      [[10, 678], [10.85, 690], [13.6, 801]],
      [[10, 698], [10.42, 704], [13.6, 835]],
      [[10, 710], [13.6, 872]],
      [[10, 739], [13.6, 915]],
      [[10, 771], [13.25, 937], [13.6, 962]],
      [[10, 805], [12.75, 955], [13.2, 981], [13.6, 1013]]
    ],
    32: [
      [[10, 608], [11.2, 624], [13.6, 713]],
      [[10, 627], [11, 642], [13.6, 743]],
      [[10, 647], [10.7, 657], [13.6, 777]],
      [[10, 662], [10.42, 672], [13.6, 813]],
      [[10, 682], [13.6, 850]],
      [[10, 714], [13.6, 890]],
      [[10, 746], [13.6, 934]],
      [[10, 782], [13.6, 981]]
    ]
  };
  var ICE = {
    20: [
      [[10, 698], [13.6, 870]],
      [[10, 727], [13.6, 910]],
      [[10, 758], [13.6, 952]],
      [[10, 791], [13.6, 998]],
      [[10, 826], [13.2, 1020], [13.6, 1052]],
      [[10, 864], [13.1, 1065], [13.6, 1112]],
      [[10, 906], [12.9, 1111], [13.6, 1181]],
      [[10, 951], [12.5, 1137], [13.1, 1202]]
    ],
    32: [
      [[10, 657], [13.6, 835]],
      [[10, 686], [13.6, 874]],
      [[10, 717], [13.6, 917]],
      [[10, 751], [13.6, 963]],
      [[10, 787], [13.6, 1013]],
      [[10, 827], [13.6, 1067]],
      [[10, 869], [13.6, 1126]],
      [[10, 914], [13.6, 1192]]
    ]
  };
  var BEHIND = {
    20: [[600, 118], [700, 128], [800, 141], [900, 168], [1e3, 199]],
    32: [[600, 132], [700, 143], [800, 152], [900, 160], [1e3, 170]]
  };
  var AHEAD = {
    20: [[600, 107], [700, 117], [800, 124], [900, 134], [1e3, 146]],
    32: [[600, 120], [700, 128], [800, 136], [900, 145], [1e3, 149]]
  };
  var DOWN = [[600, 21], [700, 25], [800, 30], [900, 36], [1e3, 42]];
  var UP = [[600, 19], [700, 23], [800, 28], [900, 32], [1e3, 37]];
  function landing(pounds, field, flaps, iced = false) {
    const lines = (iced ? ICE : DRY)[flaps], tonnes = pounds / POUNDS3 / 1e3;
    const level = Math.min(Math.max(field.height, 0) / 2e3, lines.length - 1), low = Math.min(Math.floor(level), 6);
    const near = read2(lines[low], tonnes), still = near + (read2(lines[low + 1], tonnes) - near) * (level - low);
    const { wind, slope } = field;
    const blown3 = still + (wind < 0 ? read2(BEHIND[flaps], still) * -wind / 10 : -read2(AHEAD[flaps], still) * wind / 30);
    return blown3 + (slope < 0 ? read2(DOWN, blown3) * -slope / 2 : -read2(UP, blown3) * slope / 2);
  }
  var planned = (metres2, wet, rule) => metres2 * 100 / rule * (wet ? 1.15 : 1);
  var TROUBLES = [
    { name: "None", page: 0, more: 0, times: { 20: 1, 32: 1 } },
    { name: "Anti-skid off", page: 188, more: 0, times: { 20: 1.1, 32: 1.3 } },
    { name: "Anti-skid and steering off", page: 168, more: 0, times: { 20: 1.15, 32: 1.35 } },
    { name: "All hydraulics lost", page: 191, more: 10, times: { 20: 1.25, 32: 1.45 } },
    { name: "Aileron disconnect", page: 115, more: 10, times: { 20: 1, 32: 1 } },
    { name: "Elevator disconnect", page: 116, more: 20, times: { 20: 1.1, 32: 0 } },
    { name: "Flaps uneven, 12 to 20", page: 121, more: 15, times: { 20: 1.1, 32: 0 } },
    { name: "No flaps", page: 122, more: FLAPLESS, times: { 20: 1.25, 32: 0 } },
    { name: "Pusher does not reset", page: 125, more: 20, times: { 20: 1.2, 32: 1.2 } },
    { name: "Fuel uneven", page: 152, more: 0, times: { 20: 1.2, 32: 0 }, least: 120 }
  ];

  // src/pages/runway.ts
  var AROUND = {
    AIR_HEIGHT: ["A:PRESSURE ALTITUDE", "feet"],
    AIR_CELSIUS: ["A:AMBIENT TEMPERATURE", "celsius"],
    AIR_WIND: ["A:AMBIENT WIND VELOCITY", "knots"],
    AIR_WIND_FROM: ["A:AMBIENT WIND DIRECTION", "degrees"],
    AIR_HEADING: ["A:PLANE HEADING DEGREES TRUE", "degrees"]
  };
  var STEPS = {
    weight: [200, 20800, MOST2.takeoff],
    length: [100, 500, 5e3],
    height: [500, 0, 14e3],
    celsius: [2, -46, 50],
    wind: [5, -10, 50],
    slope: [0.5, -2, 2],
    trouble: [1, 0, TROUBLES.length - 1]
  };
  var START = { length: 2e3, slope: 0, trouble: 0 };
  var NAMES = {
    weight: "Weight",
    length: "Runway length",
    height: "Pressure height",
    celsius: "Temperature",
    wind: "Wind",
    slope: "Slope",
    trouble: "Failure"
  };
  var whole = (value2, step) => Math.round(value2 / step) * step;
  var metres = (value2) => String(Math.round(value2)).replace(/\B(?=(\d{3})+$)/g, ",") + " m";
  var Runway = class {
    constructor() {
      this.kind = "takeoff";
      this.set = __spreadValues({}, START);
      this.flaps = 32;
      this.packs = true;
      this.wet = false;
      this.iced = false;
      this.rule = 60;
    }
    /** Takes a tap; none of them tells the simulator anything. */
    press(name, now2) {
      var _a;
      const [, key, sign2] = (_a = /^run-([a-z]+)([-+\d]*)$/.exec(name)) != null ? _a : [];
      if (key === "takeoff" || key === "landing") this.kind = key;
      else if (key === "now") this.set = __spreadProps(__spreadValues({}, START), { length: this.set.length });
      else if (key === "flaps") this.flaps = sign2 === "20" ? 20 : 32;
      else if (key === "rule") this.rule = sign2 === "70" ? 70 : 60;
      else if (key === "packs") this.packs = !this.packs;
      else if (key === "wet") this.wet = !this.wet;
      else if (key === "ice") this.iced = !this.iced;
      else if (key in STEPS && sign2) {
        const what = key, [step, least, most] = STEPS[what], is2 = this.value(what, now2);
        const next = sign2 === "+" ? Math.floor(is2 / step + 1e-6) + 1 : Math.ceil(is2 / step - 1e-6) - 1;
        this.set[what] = Math.min(Math.max(next * step, least), most);
      }
    }
    value(what, now2) {
      const given = this.set[what], [, least, most] = STEPS[what];
      if (given !== void 0) return given;
      const inside = (value2) => Math.min(Math.max(value2, least), most);
      const here = parked(now2), height = here ? now2("AIR_HEIGHT") : 0;
      if (what === "weight") return Math.max(balance(now2).full.weight, least);
      if (what === "height") return inside(whole(height, 100));
      if (what === "celsius") return inside(here ? Math.round(now2("AIR_CELSIUS")) : 15);
      const ahead = now2("AIR_WIND") * Math.cos((now2("AIR_WIND_FROM") - now2("AIR_HEADING")) * Math.PI / 180);
      return what === "wind" && here ? Math.min(whole(ahead, 1), most) : 0;
    }
    field(now2) {
      return {
        length: this.value("length", now2),
        height: this.value("height", now2),
        celsius: this.value("celsius", now2),
        wind: this.value("wind", now2),
        slope: this.value("slope", now2),
        wet: this.wet
      };
    }
    word(what, now2) {
      const value2 = this.value(what, now2);
      if (what === "weight") return said(value2);
      if (what === "length") return metres(value2);
      if (what === "height") return Math.round(value2) + " ft";
      if (what === "celsius") return value2 + " \xB0C";
      if (what === "wind") return value2 === 0 ? "None" : `${Math.abs(value2)} kt ${value2 > 0 ? "ahead" : "behind"}`;
      if (what === "slope") return value2 === 0 ? "Level" : `${Math.abs(value2)} % ${value2 > 0 ? "up" : "down"}`;
      return TROUBLES[value2].name;
    }
    row(what, now2) {
      const [, least, most] = STEPS[what], is2 = this.value(what, now2);
      const button5 = (sign2, may) => h("div", {
        class: "step" + (may ? "" : " off"),
        role: "button",
        "aria-disabled": String(!may),
        "data-press": may && `run-${what}${sign2}`
      }, sign2 === "+" ? "+" : "\u2212");
      return h(
        "div",
        { class: "loaded wide" },
        h("div", { class: "what" }, NAMES[what]),
        button5("-", is2 > least),
        h("div", { class: "value" }, this.word(what, now2)),
        button5("+", is2 < most)
      );
    }
    view(now2) {
      const flying = this.kind === "takeoff", field = this.field(now2), weight = this.value("weight", now2);
      const rows = ["weight", "length", "height", "celsius", "wind", "slope"];
      return h(
        "div",
        { class: "load runway" },
        h(
          "div",
          { class: "goods" },
          h("div", { class: "head" }, h(
            "div",
            { class: "quick" },
            chip3("Take-off", "takeoff", flying),
            chip3("Landing", "landing", !flying)
          ), h("h3", {}), chip3("As it is now", "now")),
          rows.filter((what) => flying || what !== "celsius").map((what) => this.row(what, now2)),
          !flying && this.row("trouble", now2),
          h("div", { class: "head" }, h("h3", {}, flying ? "Flaps 12" : "Flaps"), h(
            "div",
            { class: "quick" },
            flying ? chip3("Packs on", "packs", this.packs) : [
              chip3("20", "flaps20", this.flaps === 20),
              chip3("32", "flaps32", this.flaps === 32),
              chip3("Wet", "wet", this.wet),
              chip3("Ice", "ice", this.iced)
            ]
          ))
        ),
        h("div", { class: "result" }, flying ? this.leaving(weight, field) : this.coming(weight, field))
      );
    }
    leaving(weight, field) {
      const { v1, vr, v2, vsec } = speeds(weight), needs = takeOff(weight, field, this.packs);
      const most = heaviest(field, this.packs), climb = climbs(field, this.packs), bad = [...blown2(field)];
      if (weight > MOST2.takeoff + 0.5) bad.push(`${said(weight - MOST2.takeoff)} over the take-off weight.`);
      if (needs > field.length) bad.push(`The runway is ${metres(needs - field.length)} too short.`);
      if (weight > climb + 0.5) bad.push(`${said(weight - climb)} too heavy to climb on one engine.`);
      return [
        big([["V1", v1], ["VR", vr], ["V2", v2]]),
        line4("One engine, best climb (VSEC)", vsec + " kt"),
        line4("Back to land, flaps 20", reference(weight, 20) + " kt"),
        line4("Torque", takeOffTorque(field.height, field.celsius, this.packs).toFixed(1) + " %"),
        bar(needs, field.length),
        line4("Needs", metres(needs), needs > field.length),
        line4("Most for this runway", most ? said(most) : "Too short"),
        line4("Most to climb on one engine", said(climb), weight > climb + 0.5),
        verdict(bad, `${metres(field.length - needs)} to spare.`),
        ABOUT
      ];
    }
    coming(weight, field) {
      var _a;
      const trouble = TROUBLES[this.value("trouble", () => 0)], times = trouble.times[this.flaps];
      const bad = [...blown2(field)];
      if (!times) {
        return [verdict([`With "${trouble.name.toLowerCase()}" the handbook lands with flaps 20.`], "")];
      }
      const speed = Math.max(reference(weight, this.flaps) + trouble.more, (_a = trouble.least) != null ? _a : 0);
      const best = landing(weight, field, this.flaps, this.iced) * times, plan2 = planned(best, field.wet, this.rule);
      if (weight > MOST2.landing) bad.push(`${said(weight - MOST2.landing)} over the landing weight.`);
      if (best * (field.wet ? 1.15 : 1) > field.length) bad.push("The runway is too short.");
      else if (plan2 > field.length) bad.push(`${metres(plan2 - field.length)} short of the margin.`);
      return [
        big([[trouble.more || trouble.least ? "Speed" : "VREF", speed], ["Flapless", flapless(weight)]]),
        this.iced && line4("Ice", "Fly faster: see the flight manual", true),
        bar(best, field.length, plan2),
        line4("At best, dry", metres(best)),
        line4(
          "With the margin",
          metres(plan2),
          plan2 > field.length
        ),
        h("div", { class: "head" }, h("h3", {}, "May use of the runway"), h(
          "div",
          { class: "quick" },
          chip3("60 %", "rule60", this.rule === 60),
          chip3("70 %", "rule70", this.rule === 70)
        )),
        verdict(bad, `${metres(field.length - plan2)} to spare.`),
        CHART
      ];
    }
  };
  var TAILWIND = 10;
  var blown2 = ({ wind }) => wind < -TAILWIND ? [`${TAILWIND} kt behind is the most to take off or land with.`] : [];
  var ABOUT = h("p", {}, "For the simulator only. Take-off figures are estimates.");
  var CHART = h("p", {}, "For the simulator only. Both engines in full reverse, no ground spoilers.");
  var chip3 = (name, id, chosen = false) => h("div", {
    class: "chip" + (chosen ? " chosen" : ""),
    role: "button",
    "aria-pressed": String(chosen),
    "data-press": "run-" + id
  }, name);
  var line4 = (name, value2, fault = false) => h("div", { class: "sum" + (fault ? " fault" : "") }, h("span", { class: "grow" }, name), h("span", {}, value2));
  var big = (all) => h(
    "div",
    { class: "speeds" },
    all.map(([name, value2]) => h("div", {}, h("span", {}, name), h("strong", {}, String(value2))))
  );
  var verdict = (bad, good) => h(
    "div",
    { class: "verdict" + (bad.length ? " fault" : "") },
    bad.length ? bad.map((text) => h("div", {}, text)) : good
  );
  function bar(used, length, margin = used) {
    const all = Math.max(length, margin), part4 = (value2) => (100 * value2 / all).toFixed(1) + "%";
    return h(
      "div",
      { class: "strip" },
      h("div", { class: "length", style: `width:${part4(length)}` }),
      h("div", { class: "margin" + (margin > length ? " fault" : ""), style: `width:${part4(margin)}` }),
      h("div", { class: "used" + (used > length ? " fault" : ""), style: `width:${part4(used)}` })
    );
  }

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
  var LEGEND = ["live", "ready", "dead", "fault"];
  var icon = (paths) => h("svg", { viewBox: "0 0 24 24", style: size(38) }, paths.map((d) => h("path", { d })));
  var Frame = class {
    constructor(desk2 = NOBODY) {
      this.dirt = 0;
      /** The page Aircraft shows the calibration of the levers. */
      this.calibrating = false;
      /** The reset of a livery has been tapped once, and waits for the second tap. */
      this.asked = false;
      this.page = PAGES[0];
      this.choice = FIRST;
      this.called = {};
      this.runway = new Runway();
      this.brief = new Brief(desk2);
    }
    /** Takes a tap on what is called `name`. Gives what the simulator is to be told. */
    press(name, now2) {
      const sure = this.asked;
      this.asked = name === "forget" && !sure;
      if (name === "state" || name === "state-failures" || name === "forget" && sure) return state(name, now2);
      if (name === "forget") return [];
      const page = PAGES.find((one2) => "page-" + one2.id === name);
      if (page) [this.page, this.open] = [page, void 0];
      else if (name.startsWith("dirt")) {
        this.dirt = name === "dirt1" ? 1 : 0;
        return [{ variable: "L:" + DIRT, unit: "number", value: this.dirt }];
      } else if (name.startsWith("column-")) return column(name, now2);
      else if (name === "pedals") return pedals(now2);
      else if (name === "lever-open" || name === "lever-close") this.calibrating = name === "lever-open";
      else if (name.startsWith("lever-")) return press(name, now2);
      else if (name.startsWith("auto-")) return choose(name);
      else if (name.startsWith("fail-")) {
        const [choice2, orders] = pick(name, now2, this.choice);
        this.choice = choice2;
        return orders;
      } else if (name.startsWith("load-")) return load(name, now2);
      else if (name.startsWith("xfer-")) return transfer(name);
      else if (name.startsWith("brief-")) return this.brief.press(name, now2);
      else if (name.startsWith("run-")) this.runway.press(name, now2);
      else if (name.startsWith("do-")) {
        const given = order(name, now2);
        if (given) this.called[name.slice(3)] = now2("GROUND_TIME");
        return given ? [given] : [];
      } else this.open = name === "close" || name === this.open ? void 0 : name;
      return [];
    }
    /** The app on a glass of this many pixels. */
    view(wide, high, now2, pulse) {
      const lying = wide >= high, scale = wide / (lying ? LYING : STANDING), notice = this.page.scheme && NOTICES[pulse];
      const sheet2 = { wide: Math.round(wide / scale), high: Math.round(high / scale) };
      const room2 = {
        wide: sheet2.wide - (lying ? RAIL : 0),
        high: sheet2.high - BAR - DOCK - HEAD - (lying ? 0 : BUTTONS) - (notice ? NOTICE : 0)
      };
      return h(
        "div",
        {
          class: "do328 " + (lying ? "lying" : "standing"),
          style: `width:${sheet2.wide}px;height:${sheet2.high}px;transform:scale(${scale.toFixed(4)})`
        },
        h("div", { class: "nav" }, PAGES.map((one2) => h(
          "div",
          { class: "tab" + (one2 === this.page ? " here" : ""), role: "button", "data-press": "page-" + one2.id },
          icon(one2.icon),
          h("span", {}, one2.name)
        ))),
        h(
          "div",
          { class: "main" },
          h("div", { class: "title" }, h("h1", {}, this.page.name), this.page.scheme && h(
            "div",
            { class: "legend" },
            LEGEND.map((kind, i) => {
              var _a;
              return h("span", {}, h(
                "svg",
                { viewBox: "-14 -14 28 28", style: size(28) },
                mark(kind === "fault" ? "live" : kind, kind === "fault", 0, 0)
              ), (_a = this.page.scheme.words[i]) != null ? _a : "Fault");
            })
          )),
          notice && h("div", { class: "notice " + pulse }, h(
            "svg",
            { viewBox: "-16 -16 32 32", style: size(44) },
            mark("ready", pulse === "never", 0, 0)
          ), h("div", {}, h("strong", {}, notice[0]), h("span", {}, notice[1]))),
          h("div", { class: "page", style: `height:${room2.high}px` }, this.inside(room2, now2, pulse === "never"))
        )
      );
    }
    inside(room2, now2, blind) {
      const { scheme } = this.page;
      if (this.page.id === "failures") return [failures(room2.wide > room2.high, now2, this.choice)];
      if (this.page.id === "autopilot") return [autopilot(now2)];
      if (this.page.id === "runway") return [this.runway.view(now2)];
      if (this.page.id === "load") {
        return [sheet(room2.wide > room2.high, now2, this.brief.step === "shut" ? void 0 : this.brief.view(now2))];
      }
      if (this.page.id === "ground") return [ground(room2, now2, this.called)];
      if (!scheme) return [this.calibrating ? levers(now2) : aircraft(this.dirt, now2, this.asked)];
      const row5 = this.page.id === "fuel" ? refuelRow(now2) : void 0;
      const high = room2.high - (row5 ? ROW : 0);
      return [picture(scheme, { wide: room2.wide, high }, now2, blind, this.open), row5, this.told(scheme, now2, blind)];
    }
    /** The details stand on the side away from what was tapped. */
    told(scheme, now2, blind) {
      const one2 = subjects(scheme).find((subject) => subject.id === this.open);
      if (!one2) return void 0;
      const wire2 = scheme.wires.find(({ contact: contact2 }) => contact2 === one2);
      const column2 = wire2 ? wire2.way[wire2.way.length - 1][0] : scheme.parts.find((part4) => part4 === one2).at[0];
      return details(one2, now2, blind, column2 > (scheme.columns - 1) / 2);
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
    constructor(glass, now2, give2, desk2) {
      this.alive = new Alive();
      this.last = -EVERY;
      this.frame = new Frame(desk2);
      [this.glass, this.now, this.shown] = [glass, now2, new Shown(glass)];
      glass.addEventListener("click", (event) => {
        const name = pressed(event.target);
        if (!name) return;
        this.frame.press(name, now2).forEach(give2);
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
  var KEPT = __spreadValues({
    ["L:" + DIRT]: "do328.dirt",
    ["L:" + RATE]: "do328.failures",
    ["L:" + OURS]: "do328.autopilot",
    ["L:" + BY_EVENT]: "do328.pitch",
    ["L:" + PEDALS]: "do328.pedals",
    ["L:" + STATE_OFF]: "do328.state",
    ["L:" + STATE_FAILURES]: "do328.state-failures"
  }, KEPT_LEVERS);
  var now = (name) => {
    var _a, _b, _c, _d, _e;
    const [variable, unit] = (_e = (_d = (_c = (_b = (_a = GIVEN[name]) != null ? _a : LOADED[name]) != null ? _b : AROUND[name]) != null ? _c : FLOWN[name]) != null ? _d : LEVERS_GIVEN[name]) != null ? _e : ["L:DO328_" + name, "number"];
    return SimVar.GetSimVarValue(variable, unit) || 0;
  };
  var storedDirt = () => GetStoredData(KEPT["L:" + DIRT]) === "1" ? 1 : 0;
  function setDirt(dirt) {
    void SimVar.SetSimVarValue("L:" + DIRT, "number", dirt);
  }
  function setKept() {
    setDirt(storedDirt());
    for (const one2 of [
      "L:" + RATE,
      "L:" + OURS,
      "L:" + BY_EVENT,
      "L:" + PEDALS,
      "L:" + STATE_OFF,
      "L:" + STATE_FAILURES,
      ...Object.keys(KEPT_LEVERS)
    ]) {
      void SimVar.SetSimVarValue(one2, "number", Number(GetStoredData(KEPT[one2])) || 0);
    }
  }
  function give({ variable, unit, value: value2 }) {
    if (KEPT[variable]) SetStoredData(KEPT[variable], String(value2));
    void SimVar.SetSimVarValue(variable, unit, value2);
  }
  var PATIENCE2 = 2e4;
  var PILOT = "do328.simbrief";
  var desk = {
    pilot: () => (GetStoredData(PILOT) || "").replace(/\D/g, ""),
    keep: (pilot) => {
      SetStoredData(PILOT, pilot);
    },
    // an unknown number comes with status 400, and its reason in the answer as always
    ask: (pilot) => Promise.race([
      fetch(address(pilot)).then((answer) => answer.json()),
      new Promise((_, late) => {
        setTimeout(() => late(new Error("late")), PATIENCE2);
      })
    ])
  };

  // src/app.ts
  var NAME2 = "Do328Systems";
  var HOME = `coui://html_ui/efb_ui/efb_apps/${NAME2}/`;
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
        this.screen = new Screen(this.glass.instance, now, give, desk);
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
        this.internalName = NAME2;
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
      /** The choices of the last flight count even when nobody opens the app. */
      async install() {
        setKept();
        await window.EFB_API.loadCss(HOME + NAME2 + ".css");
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
