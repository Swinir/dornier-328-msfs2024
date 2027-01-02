/** Every failure that the systems know (systems/core/src/faults.rs), sorted for the page. One row is one kind of part;
 * its buttons are the left and the right one, or whatever there is of it. A test compares the names with the core's. */
export interface Row { readonly name: string; readonly parts: readonly (readonly [word: string, fault: string])[] }
export interface Group { readonly id: string; readonly name: string; readonly rows: readonly Row[] }

const one = (name: string, fault: string, word = "Fail"): Row => ({ name, parts: [[word, fault]] });
const sides = (name: string, fault: string): Row =>
  ({ name, parts: [["Left", fault + "_LH"], ["Right", fault + "_RH"]] });
const numbers = (name: string, fault: string): Row => ({ name, parts: [["1", fault + "_1"], ["2", fault + "_2"]] });

export const GROUPS: readonly Group[] = [
  { id: "electrics", name: "Electrics", rows: [
    sides("Generator dead", "GEN"), sides("Generator voltage too high", "GCU"),
    sides("Generator hot", "GEN_HOT"), numbers("Battery cut off", "BAT"),
    numbers("Battery hot", "BAT_HOT"), sides("Alternator dead", "ALT"), numbers("Inverter dead", "INV"),
    one("Rectifier (TRU) dead", "TRU"), numbers("Short on DC main bus", "SHORT_MAIN"),
    numbers("Short on DC bus", "SHORT_BUS"), one("Short on essential bus", "SHORT_ESS"),
    one("Essential bus cut off", "ESS_FEED"), one("Bus tie stays open", "DC_TIE")] },
  { id: "fuel", name: "Fuel", rows: [
    sides("Jet pump dead", "JETPMP"), sides("Electric pump dead", "ELPMP"),
    sides("Jet pump stays on", "JETPMP_ON"), sides("Electric pump stays on", "ELPMP_ON"),
    sides("Electric pump, no AUTO", "ELPMP_AUTO"), sides("Transfer pumps dead", "FUEL_TRANSFER"),
    sides("Quantity gauge dead", "FUEL_QTY"), sides("Quantity sensor broken", "FUEL_SENSOR"),
    sides("Low level sensors dead", "FUEL_LOW"), sides("Shut-off valve stuck", "FUEL_SOV"),
    sides("Water in the fuel", "FUEL_CONTAMIN"), sides("Fuel filter blocked", "FUEL_FILTER"),
    sides("LP fuel filter blocked", "FUEL_LP_FILTER"),
    one("Crossfeed valve stuck", "FUEL_XFEED"),
    sides("Leak in the wing", "FUEL_LEAK_WING"), sides("Leak at the engine", "FUEL_LEAK_ENG")] },
  { id: "hydraulics", name: "Hydraulics", rows: [
    { name: "Pump dead", parts: [["Main", "HYD_MAIN_PUMP"], ["Standby", "HYD_STBY_PUMP"]] },
    one("Pressure too high", "HYD_REGULATOR"), one("Pressure sensor dead", "HYD_SENSOR"),
    { name: "Oil leak", parts: [["Main", "HYD_LEAK"], ["Auxiliary", "HYD_AUX_LEAK"]] },
    { name: "Priority valve", parts: [["Stuck", "HYD_PRIO_VALVE"], ["Closes", "HYD_PRIO_CLOSES"]] },
    { name: "Reservoir switch", parts: [["A", "PROXI_A"], ["B", "PROXI_B"], ["C", "PROXI_C"]] },
    { name: "Gear switch", parts: [["Lock", "PROXI_LOCK"], ["Weight", "PROXI_WOW"], ["Bypass", "PROXI_BYPASS"]] },
    one("Proximity switch unit dead", "PSEU"), numbers("Weight on wheels stays", "WOW"),
    one("Gear valve stuck", "GEAR_VALVE"), one("Gear uplock signal wrong", "GEAR_UPLOCK"),
    one("Right flap stuck", "FLAP_JAM"), one("Flap control unit dead", "FLAP_CTRL"),
    one("Anti-skid dead", "ANTI_SKID"), one("Nose wheel steering dead", "NWS"),
    { name: "Steering", parts: [["Bypass shut", "NWS_BYPASS"], ["No start", "NWS_PWR_UP"]] },
    { name: "Brake heat probe", parts: [["Left out", "BRAKE_PROBE_1"], ["Left in", "BRAKE_PROBE_2"],
      ["Right in", "BRAKE_PROBE_3"], ["Right out", "BRAKE_PROBE_4"]] },
    one("Parking brake leaks", "PARK_BRAKE_LEAK")] },
  { id: "air", name: "Air", rows: [
    sides("High pressure bleed open", "BLEED_HP"), sides("Bleed valve stuck", "BLEED_SOV"),
    sides("Bleed pressure too high", "BLEED_REG"), sides("Bleed duct leaks", "BLEED_LEAK"),
    one("Crossbleed valve stuck", "BLEED_CROSS"), sides("Pack stuck", "PACK"),
    { name: "Fan dead", parts: [["Screens", "FAN_EFIS"], ["Avionics", "FAN_AVIONIC"]] },
    one("Automatic pressure control", "CPCS_AUTO"),
    { name: "Outflow valve stuck", parts: [["Rear", "OUTFLOW_REAR"], ["Front", "OUTFLOW_FRONT"]] },
    one("Hole in the cabin", "HULL"), one("Oxygen leaks", "OXYGEN_LEAK"), one("Masks do not fall", "MASK_SWITCH"),
    one("Door switch broken", "DOOR_SWITCH")] },
  { id: "ice", name: "Ice", rows: [
    one("Wing boots do not fill", "BOOT_WING"), sides("Intake boots do not fill", "BOOT_INTAKE"),
    sides("Propeller heat dead", "HEAT_PROP"), sides("Horn heat dead", "HEAT_HORN"),
    sides("Windshield heat dead", "HEAT_WINDSHIELD"),
    { name: "Pitot heat dead", parts: [["Left", "HEAT_PITOT_LH"], ["Right", "HEAT_PITOT_RH"],
      ["Standby", "HEAT_PITOT_STBY"]] },
    one("Ice detector dead", "ICE_DETECTOR")] },
  { id: "engines", name: "Engines", rows: [
    sides("Flames out", "ENG_FLAMEOUT"), sides("Hot start", "ENG_HOT_START"), sides("Hung start", "ENG_HUNG_START"),
    sides("Electronic control dead", "ECU"), sides("Loses its oil", "ENG_OIL"),
    sides("Propeller does not feather", "PROP_FEATHER"), sides("Lever does not feather", "PROP_LEVER"),
    sides("Propeller feathers by itself", "PROP_FEATHERS"),
    sides("Surges with power", "ENG_SURGE"), sides("Propeller loses its oil", "PROP_OIL"),
    sides("Propeller runs too fast", "PROP_OVERSPEED"), sides("Blades below flight idle", "PROP_LOW_PITCH")] },
  { id: "apu", name: "APU", rows: [
    one("Does not light", "APU_NO_LIGHT"), one("Hot start", "APU_HOT_START"), one("Runs too fast", "APU_OVERSPEED"),
    one("Loses its oil", "APU_OIL"), one("Fuel valve stuck", "FUEL_SOV_APU"),
    { name: "Generator", parts: [["Dead", "GEN_APU"], ["Hot", "GEN_APU_HOT"]] },
    { name: "Bleed air", parts: [["Stuck", "BLEED_SOV_APU"], ["Leaks", "BLEED_LEAK_APU"]] }] },
  { id: "fire", name: "Fire", rows: [
    { name: "Fire", parts: [["Left", "FIRE_ENG_LH"], ["Right", "FIRE_ENG_RH"], ["APU", "APU_FIRE"]] },
    { name: "Detection, short circuit", parts: [["Left", "FIRE_SHORT_LH"], ["Right", "FIRE_SHORT_RH"],
      ["APU", "FIRE_SHORT_APU"]] },
    { name: "Detection, broken loop", parts: [["Left", "FIRE_OPEN_LH"], ["Right", "FIRE_OPEN_RH"],
      ["APU", "FIRE_OPEN_APU"]] },
    { name: "Left extinguisher leaked", parts: [["1", "BOTTLE_LH_1"], ["2", "BOTTLE_LH_2"]] },
    { name: "Right extinguisher leaked", parts: [["1", "BOTTLE_RH_1"], ["2", "BOTTLE_RH_2"]] },
    one("APU extinguisher leaked", "BOTTLE_APU", "Empty"),
    { name: "Lavatory", parts: [["Smoke", "SMOKE_LAV"], ["Fire", "FIRE_LAV"]] },
    { name: "Baggage", parts: [["Smoke", "SMOKE_CARGO"], ["Fire", "FIRE_CARGO"]] },
    { name: "Smoke detector dead", parts: [["Lavatory", "SMOKE_LAV_DET"], ["Baggage", "SMOKE_CARGO_DET"]] }] },
  { id: "autopilot", name: "Controls", rows: [
    { name: "Guidance computer", parts: [["Dead", "FGC"], ["Tells nothing", "FGC_DATA"]] },
    { name: "Servo dead", parts: [["Aileron", "AP_SERVO_AIL"], ["Elevator", "AP_SERVO_ELEV"]] },
    one("Yaw damper servo dead", "YD_SERVO"),
    { name: "Rudder limiter", parts: [["Dead", "RUDDER_LIMIT"], ["Stuck", "RUDDER_LIMIT_STUCK"]] },
    { name: "Jammed", parts: [["Aileron", "JAM_AILERON"], ["Elevator", "JAM_ELEVATOR"], ["Rudder", "JAM_RUDDER"]] },
    { name: "Normal trim dead", parts: [["Aileron", "TRIM_AILERON"], ["Elevator", "TRIM_ELEVATOR"],
      ["Rudder", "TRIM_RUDDER"]] },
    { name: "Elevator trim", parts: [["Right tab stuck", "TRIM_ELEV_ASYM"], ["Speed stays", "TRIM_SPEED"]] },
    sides("Roll spoiler runs out", "SPOILER_RUN"), sides("Roll spoiler stuck", "SPOILER_JAM"),
    sides("Angle of attack vane dead", "AOA"), one("Angle of attack vanes disagree", "AOA_DIFF"),
    sides("Stick shaker dead", "SHAKER"), one("Stick pusher dead", "PUSHER"),
    one("Stick pusher does not reset", "PUSHER_RESET"), one("Stick pusher keeps clean angle", "PUSHER_ICE"),
    one("Ground proximity dead", "GPWS"), one("Traffic warning dead", "TCAS")] },
  { id: "radios", name: "Radios", rows: [
    numbers("COM dead", "COM"), numbers("NAV dead", "NAV"), numbers("ADF dead", "ADF"), numbers("DME dead", "DME"),
    numbers("Transponder dead", "ATC"), numbers("Radio unit (RMU) dead", "RMU"),
    { name: "Audio panel dead", parts: [["Left", "AUDIO_1"], ["Right", "AUDIO_2"]] }] },
  { id: "avionics", name: "Avionics", rows: [
    numbers("Air data computer dead", "ADC"), numbers("Air data wrong", "ADC_WRONG"),
    sides("Pitot probe blocked", "PITOT"), sides("Static port blocked", "STATIC"),
    { name: "Standby blocked", parts: [["Pitot", "PITOT_STBY"], ["Static", "STATIC_STBY"]] },
    numbers("Attitude unit dead", "AHRS"), numbers("Attitude and heading wrong", "AHRS_WRONG"),
    numbers("Radio altimeter dead", "RAD_ALT"), numbers("Radio altimeter wrong", "RAD_ALT_WRONG"),
    numbers("Localizer and slope wrong", "NAV_WRONG"),
    { name: "Data unit", parts: [["1A", "DAU_1A"], ["1B", "DAU_1B"], ["2A", "DAU_2A"], ["2B", "DAU_2B"]] },
    sides("Data differ: engine", "DAU_DIFF_ENG"),
    { name: "Data differ: fuel, trim", parts: [["Left", "DAU_DIFF_FUEL_LH"], ["Right", "DAU_DIFF_FUEL_RH"],
      ["Trim", "DAU_DIFF_TRIM"]] },
    one("Data differ: cabin, oxygen", "DAU_DIFF_AIR"), numbers("Air temperature sensor dead", "TAT_PROBE"),
    numbers("Avionics computer dead", "IAC"), numbers("Symbol generator dead", "SG"),
    numbers("Warning computer dead", "FWC"), one("Warning computers disagree", "FWC_DIFF"),
    one("Weather radar dead", "WXR"),
    { name: "Display panel dead", parts: [["1", "DISP_CTRL_1"], ["2", "DISP_CTRL_2"], ["Knobs", "REV_CTRL"]] }] },
];
/** Those of one group. The tablet's old browser has no flatMap. */
export const faultsOf = ({ rows }: Group): readonly string[] =>
  rows.reduce<readonly string[]>((all, { parts }) => [...all, ...parts.map(([, fault]) => fault)], []);
export const FAULTS: readonly string[] =
  GROUPS.reduce<readonly string[]>((all, group) => [...all, ...faultsOf(group)], []);
