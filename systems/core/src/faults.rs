//! What can fail. Every component has its failure from the start.

macro_rules! faults {
    ($($(#[$text:meta])* $fault:ident = $name:literal,)*) => {
        /// A failure of one component.
        #[derive(Debug, Clone, Copy, PartialEq, Eq)]
        pub enum Fault { $($(#[$text])* $fault,)* }

        impl Fault {
            /// All of them.
            pub const ALL: &[Fault] = &[$(Fault::$fault,)*];

            /// The name by which the simulator's side knows it.
            pub fn name(self) -> &'static str {
                match self { $(Fault::$fault => $name,)* }
            }
        }
    };
}

faults! {
    /// The left generator gives nothing.
    Generator1 = "GEN_LH",
    /// The right generator gives nothing.
    Generator2 = "GEN_RH",
    /// The left generator's regulator lets its voltage run up.
    Regulator1 = "GCU_LH",
    /// The right one's.
    Regulator2 = "GCU_RH",
    /// No air cools the left generator.
    GeneratorHeat1 = "GEN_HOT_LH",
    /// The right one.
    GeneratorHeat2 = "GEN_HOT_RH",
    /// Battery 1 is cut off.
    Battery1 = "BAT_1",
    /// Battery 2 is cut off.
    Battery2 = "BAT_2",
    /// Battery 1 runs hot.
    BatteryHeat1 = "BAT_HOT_1",
    /// Battery 2 runs hot.
    BatteryHeat2 = "BAT_HOT_2",
    /// The left alternator gives nothing.
    Alternator1 = "ALT_LH",
    /// The right one.
    Alternator2 = "ALT_RH",
    /// Inverter 1 gives nothing.
    Inverter1 = "INV_1",
    /// Inverter 2.
    Inverter2 = "INV_2",
    /// The transformer rectifier unit gives nothing.
    Rectifier = "TRU",
    /// A short circuit on DC main bus 1.
    ShortMain1 = "SHORT_MAIN_1",
    /// On DC main bus 2.
    ShortMain2 = "SHORT_MAIN_2",
    /// On DC bus 1.
    ShortBus1 = "SHORT_BUS_1",
    /// On DC bus 2.
    ShortBus2 = "SHORT_BUS_2",
    /// On the DC essential bus.
    ShortEssential = "SHORT_ESS",
    /// The feeder of the essential bus is cut; the bus itself is whole.
    EssentialFeed = "ESS_FEED",
    /// The relay between the main buses does not close.
    Tie = "DC_TIE",
    /// The hydraulic main pump gives nothing.
    HydMainPump = "HYD_MAIN_PUMP",
    /// The standby pump.
    HydStandbyPump = "HYD_STBY_PUMP",
    /// The main pump's regulator lets the pressure run up.
    HydRegulator = "HYD_REGULATOR",
    /// The sensor of the hydraulic pressure tells that there is none.
    HydSensor = "HYD_SENSOR",
    /// The main hydraulic system loses its oil.
    HydLeak = "HYD_LEAK",
    /// The auxiliary reservoir loses its oil.
    AuxLeak = "HYD_AUX_LEAK",
    /// The priority valve does not move.
    PriorityValve = "HYD_PRIO_VALVE",
    /// The priority valve closes by itself.
    PriorityCloses = "HYD_PRIO_CLOSES",
    /// Proximity switch A, in the main reservoir.
    ProxiA = "PROXI_A",
    /// B, in the main reservoir too.
    ProxiB = "PROXI_B",
    /// C, in the auxiliary reservoir.
    ProxiC = "PROXI_C",
    /// A proximity switch of the gear's uplocks and downlocks.
    ProxiLock = "PROXI_LOCK",
    /// One of those that tell the weight on the wheels.
    ProxiWeight = "PROXI_WOW",
    /// The one at the bypass valve of the steering.
    ProxiBypass = "PROXI_BYPASS",
    /// The unit that listens to all proximity switches is dead.
    ProximityUnit = "PSEU",
    /// System 1 of the weight on the wheels stays at what it tells now, the ground or the air.
    Weight1 = "WOW_1",
    /// System 2.
    Weight2 = "WOW_2",
    /// The gear's selector valve does not move.
    GearValve = "GEAR_VALVE",
    /// An uplock tells that it is locked while the gear is down.
    GearUplock = "GEAR_UPLOCK",
    /// The right flap stands still.
    FlapJam = "FLAP_JAM",
    /// The flap control unit.
    FlapControl = "FLAP_CTRL",
    /// The anti-skid system.
    AntiSkid = "ANTI_SKID",
    /// The nose wheel steering.
    Steering = "NWS",
    /// The bypass valve of the steering stays shut: the wheel cannot turn freely.
    SteeringBypass = "NWS_BYPASS",
    /// The steering's control unit does not pass its test when it gets power.
    SteeringStart = "NWS_PWR_UP",
    /// The probe of the left outer brake.
    BrakeProbe1 = "BRAKE_PROBE_1",
    /// Of the left inner one.
    BrakeProbe2 = "BRAKE_PROBE_2",
    /// Of the right inner one.
    BrakeProbe3 = "BRAKE_PROBE_3",
    /// Of the right outer one.
    BrakeProbe4 = "BRAKE_PROBE_4",
    /// The accumulator of the emergency and parking brake loses its pressure.
    ParkLeak = "PARK_BRAKE_LEAK",
    /// The left engine's fire goes out and does not stay lit.
    FlameOut1 = "ENG_FLAMEOUT_LH",
    /// The right one's.
    FlameOut2 = "ENG_FLAMEOUT_RH",
    /// The left engine gets too much fuel at its start.
    HotStart1 = "ENG_HOT_START_LH",
    /// The right one.
    HotStart2 = "ENG_HOT_START_RH",
    /// The left engine does not speed up to idle at its start.
    HungStart1 = "ENG_HUNG_START_LH",
    /// The right one.
    HungStart2 = "ENG_HUNG_START_RH",
    /// The left engine's electronic control fails.
    EngineControl1 = "ECU_LH",
    /// The right one's.
    EngineControl2 = "ECU_RH",
    /// The left engine loses its oil.
    OilLoss1 = "ENG_OIL_LH",
    /// The right one.
    OilLoss2 = "ENG_OIL_RH",
    /// The left propeller does not feather, whatever asks for it.
    Feathering1 = "PROP_FEATHER_LH",
    /// The right one.
    Feathering2 = "PROP_FEATHER_RH",
    /// The left condition lever no longer feathers its propeller; the button does.
    FeatherLever1 = "PROP_LEVER_LH",
    /// Nor does the right one.
    FeatherLever2 = "PROP_LEVER_RH",
    /// The left propeller feathers by itself.
    SelfFeather1 = "PROP_FEATHERS_LH",
    /// The right one.
    SelfFeather2 = "PROP_FEATHERS_RH",
    /// The left engine surges as long as it is asked for power.
    Surge1 = "ENG_SURGE_LH",
    /// The right one.
    Surge2 = "ENG_SURGE_RH",
    /// The left propeller's control unit gets no oil from the pump on the gearbox.
    PropellerOil1 = "PROP_OIL_LH",
    /// Nor does the right one.
    PropellerOil2 = "PROP_OIL_RH",
    /// Nothing governs the left propeller: its blades run finer until the pitch lock stops them.
    Overspeed1 = "PROP_OVERSPEED_LH",
    /// The right one.
    Overspeed2 = "PROP_OVERSPEED_RH",
    /// The flight idle stop does not hold the blades of the left propeller.
    LowPitch1 = "PROP_LOW_PITCH_LH",
    /// Nor those of the right one.
    LowPitch2 = "PROP_LOW_PITCH_RH",
    /// The left jet pump gives nothing.
    JetPump1 = "JETPMP_LH",
    /// The right one.
    JetPump2 = "JETPMP_RH",
    /// The left electric fuel pump gives nothing.
    ElectricPump1 = "ELPMP_LH",
    /// The right one.
    ElectricPump2 = "ELPMP_RH",
    /// AUTO does not start the left electric fuel pump.
    PumpAuto1 = "ELPMP_AUTO_LH",
    /// Nor the right one.
    PumpAuto2 = "ELPMP_AUTO_RH",
    /// The pumps between the tanks of the left wing stand still.
    Transfer1 = "FUEL_TRANSFER_LH",
    /// Those of the right wing.
    Transfer2 = "FUEL_TRANSFER_RH",
    /// The left fuel gauge does not answer.
    Gauge1 = "FUEL_QTY_LH",
    /// The right one.
    Gauge2 = "FUEL_QTY_RH",
    /// One sensor of the left fuel gauge is broken.
    Sensor1 = "FUEL_SENSOR_LH",
    /// One of the right one.
    Sensor2 = "FUEL_SENSOR_RH",
    /// The low level sensors of the left wing do not answer.
    LowSensor1 = "FUEL_LOW_LH",
    /// Those of the right wing.
    LowSensor2 = "FUEL_LOW_RH",
    /// The left fuel shut-off valve stays where it is.
    ShutOff1 = "FUEL_SOV_LH",
    /// The right one.
    ShutOff2 = "FUEL_SOV_RH",
    /// The fuel crossfeed valve stays where it is.
    Crossfeed = "FUEL_XFEED",
    /// The left electric fuel pump runs though it is switched off.
    ElectricStays1 = "ELPMP_ON_LH",
    /// The right one.
    ElectricStays2 = "ELPMP_ON_RH",
    /// The left jet pump runs though it is switched off.
    JetStays1 = "JETPMP_ON_LH",
    /// The right one.
    JetStays2 = "JETPMP_ON_RH",
    /// The tanks of the left wing leak.
    WingLeak1 = "FUEL_LEAK_WING_LH",
    /// Those of the right wing.
    WingLeak2 = "FUEL_LEAK_WING_RH",
    /// Fuel leaks in the left nacelle, behind the shut-off valve.
    NacelleLeak1 = "FUEL_LEAK_ENG_LH",
    /// In the right one.
    NacelleLeak2 = "FUEL_LEAK_ENG_RH",
    /// Water or mud in the tanks of the left wing.
    FuelDirty1 = "FUEL_CONTAMIN_LH",
    /// In those of the right wing.
    FuelDirty2 = "FUEL_CONTAMIN_RH",
    /// The left engine's fuel filter is blocked.
    FuelFilter1 = "FUEL_FILTER_LH",
    /// The right one's.
    FuelFilter2 = "FUEL_FILTER_RH",
    /// The left engine's low pressure fuel filter is blocked.
    LpFilter1 = "FUEL_LP_FILTER_LH",
    /// The right one's.
    LpFilter2 = "FUEL_LP_FILTER_RH",
    /// The left engine's high pressure bleed valve stays open.
    BleedHigh1 = "BLEED_HP_LH",
    /// The right one's.
    BleedHigh2 = "BLEED_HP_RH",
    /// The left main bleed valve stays where it is.
    BleedMain1 = "BLEED_SOV_LH",
    /// The right one.
    BleedMain2 = "BLEED_SOV_RH",
    /// The left main bleed valve no longer holds the pressure down.
    BleedRegulator1 = "BLEED_REG_LH",
    /// The right one.
    BleedRegulator2 = "BLEED_REG_RH",
    /// The left bleed air duct leaks.
    BleedLeak1 = "BLEED_LEAK_LH",
    /// The right one.
    BleedLeak2 = "BLEED_LEAK_RH",
    /// The crossbleed valve stays where it is.
    BleedCross = "BLEED_CROSS",
    /// The left pack's cold air unit is stuck.
    Pack1 = "PACK_LH",
    /// The right one's.
    Pack2 = "PACK_RH",
    /// The fan of the big screens stands still.
    FanScreens = "FAN_EFIS",
    /// The fan of the avionics.
    FanAvionics = "FAN_AVIONIC",
    /// The automatic cabin pressure controller gives up.
    CabinControl = "CPCS_AUTO",
    /// The rear outflow valve, the automatic one, stays where it is.
    OutflowRear = "OUTFLOW_REAR",
    /// The front outflow valve, the one for the hand.
    OutflowFront = "OUTFLOW_FRONT",
    /// A hole in the pressure cabin.
    Hull = "HULL",
    /// The boots in the middle of the wing do not fill.
    BootWing = "BOOT_WING",
    /// The boots of the left engine's intake do not fill.
    BootIntake1 = "BOOT_INTAKE_LH",
    /// Those of the right one.
    BootIntake2 = "BOOT_INTAKE_RH",
    /// The left propeller's heaters are broken.
    PropellerHeat1 = "HEAT_PROP_LH",
    /// The right one's.
    PropellerHeat2 = "HEAT_PROP_RH",
    /// The heaters of the left elevator horn and of the rudder horn.
    HornHeat1 = "HEAT_HORN_LH",
    /// The heater of the right elevator horn.
    HornHeat2 = "HEAT_HORN_RH",
    /// The heater of the left windshield.
    ScreenHeat1 = "HEAT_WINDSHIELD_LH",
    /// The heater of the right windshield.
    ScreenHeat2 = "HEAT_WINDSHIELD_RH",
    /// The heater of the left pitot probe.
    PitotHeat1 = "HEAT_PITOT_LH",
    /// The heater of the right one.
    PitotHeat2 = "HEAT_PITOT_RH",
    /// The heater of the standby one.
    PitotHeat3 = "HEAT_PITOT_STBY",
    /// The ice detector is broken.
    IceDetector = "ICE_DETECTOR",
    /// The oxygen bottle leaks.
    OxygenLeak = "OXYGEN_LEAK",
    /// The altitude switch does not let the passengers' masks fall.
    MaskSwitch = "MASK_SWITCH",
    /// The computer of the ground proximity warning.
    GroundProximity = "GPWS",
    /// The computer of the traffic warning.
    TrafficWarning = "TCAS",
    /// The flight guidance computer.
    Guidance = "FGC",
    /// The flight guidance computer flies, but tells the screens nothing.
    GuidanceData = "FGC_DATA",
    /// The autopilot's servo at the ailerons.
    ServoAileron = "AP_SERVO_AIL",
    /// The one at the elevator.
    ServoElevator = "AP_SERVO_ELEV",
    /// The yaw damper's servo.
    ServoRudder = "YD_SERVO",
    /// The rudder limiter's bolt stops halfway. The screens alone know the limiter: avionics/src/kit/limiter.ts.
    LimiterDead = "RUDDER_LIMIT",
    /// Its bolt stays where it is.
    LimiterStuck = "RUDDER_LIMIT_STUCK",
    /// A switch that tells whether a door is shut. For the screens alone, too.
    DoorSwitch = "DOOR_SWITCH",
    /// The auxiliary power unit has no oil pressure.
    ApuOil = "APU_OIL",
    /// Its governor lets it run too fast.
    ApuGovernor = "APU_OVERSPEED",
    /// It gets too much fuel at its start.
    ApuHotStart = "APU_HOT_START",
    /// Its fuel does not catch fire.
    ApuNoLight = "APU_NO_LIGHT",
    /// There is a fire round it.
    ApuFire = "APU_FIRE",
    /// The left engine is on fire.
    EngineFire1 = "FIRE_ENG_LH",
    /// The right one.
    EngineFire2 = "FIRE_ENG_RH",
    /// A short circuit in the left engine's fire detection: it tells itself, and no fire.
    LoopShort1 = "FIRE_SHORT_LH",
    /// In the right one's.
    LoopShort2 = "FIRE_SHORT_RH",
    /// In that of the auxiliary power unit.
    LoopShortApu = "FIRE_SHORT_APU",
    /// The left engine's fire detection has a break, which only its test finds.
    LoopOpen1 = "FIRE_OPEN_LH",
    /// The right one's.
    LoopOpen2 = "FIRE_OPEN_RH",
    /// That of the auxiliary power unit.
    LoopOpenApu = "FIRE_OPEN_APU",
    /// The left engine's first extinguisher has leaked.
    Bottle1Left = "BOTTLE_LH_1",
    /// Its second one.
    Bottle2Left = "BOTTLE_LH_2",
    /// The right engine's first.
    Bottle1Right = "BOTTLE_RH_1",
    /// Its second one.
    Bottle2Right = "BOTTLE_RH_2",
    /// That of the auxiliary power unit.
    BottleApu = "BOTTLE_APU",
    /// Its fuel shut-off valve stays where it is.
    ApuFuelValve = "FUEL_SOV_APU",
    /// Its generator gives nothing.
    ApuGenerator = "GEN_APU",
    /// Its generator runs hot.
    ApuGeneratorHeat = "GEN_APU_HOT",
    /// Its bleed valve stays where it is.
    ApuBleedValve = "BLEED_SOV_APU",
    /// Its bleed air duct leaks.
    ApuBleedLeak = "BLEED_LEAK_APU",
    /// Something smokes in the lavatory.
    SmokeLavatory = "SMOKE_LAV",
    /// Something smokes in the baggage compartment.
    SmokeBaggage = "SMOKE_CARGO",
    /// The lavatory's waste bin burns.
    FireLavatory = "FIRE_LAV",
    /// The baggage burns.
    FireBaggage = "FIRE_CARGO",
    /// The lavatory's smoke detector is dead.
    DetectorLavatory = "SMOKE_LAV_DET",
    /// That of the baggage compartment is.
    DetectorBaggage = "SMOKE_CARGO_DET",
    // From here on the avionics. The screens alone know their units: avionics/src/kit/health.ts.
    /// Air data computer 1 gives nothing.
    AirData1 = "ADC_1",
    /// Air data computer 2.
    AirData2 = "ADC_2",
    /// The left pitot probe is blocked.
    PitotBlocked1 = "PITOT_LH",
    /// The right one.
    PitotBlocked2 = "PITOT_RH",
    /// That of the standby instrument.
    PitotBlockedStandby = "PITOT_STBY",
    /// The static port of the left air data computer is blocked.
    StaticBlocked1 = "STATIC_LH",
    /// That of the right one.
    StaticBlocked2 = "STATIC_RH",
    /// That of the standby instrument.
    StaticBlockedStandby = "STATIC_STBY",
    /// Air data computer 1 gives a wrong speed and altitude.
    AirDataWrong1 = "ADC_WRONG_1",
    /// Air data computer 2.
    AirDataWrong2 = "ADC_WRONG_2",
    /// Attitude and heading unit 1 gives nothing.
    Attitude1 = "AHRS_1",
    /// Attitude and heading unit 2.
    Attitude2 = "AHRS_2",
    /// Attitude and heading unit 1 gives a wrong attitude and heading.
    AttitudeWrong1 = "AHRS_WRONG_1",
    /// Attitude and heading unit 2.
    AttitudeWrong2 = "AHRS_WRONG_2",
    /// Radio altimeter 1 gives nothing.
    RadioAltimeter1 = "RAD_ALT_1",
    /// Radio altimeter 2.
    RadioAltimeter2 = "RAD_ALT_2",
    /// Radio altimeter 1 gives a wrong height.
    RadioAltimeterWrong1 = "RAD_ALT_WRONG_1",
    /// Radio altimeter 2.
    RadioAltimeterWrong2 = "RAD_ALT_WRONG_2",
    /// Navigation receiver 1 gives a wrong localizer and glide slope.
    ReceiverWrong1 = "NAV_WRONG_1",
    /// Navigation receiver 2.
    ReceiverWrong2 = "NAV_WRONG_2",
    /// Channel A of data acquisition unit 1, which has the left engine.
    Acquisition1A = "DAU_1A",
    /// Its channel B.
    Acquisition1B = "DAU_1B",
    /// Channel A of data acquisition unit 2, which has the right engine.
    Acquisition2A = "DAU_2A",
    /// Its channel B.
    Acquisition2B = "DAU_2B",
    /// The two channels disagree on the left engine.
    EngineApart1 = "DAU_DIFF_ENG_LH",
    /// On the right one.
    EngineApart2 = "DAU_DIFF_ENG_RH",
    /// The two channels disagree on the fuel in the left wing.
    FuelApart1 = "DAU_DIFF_FUEL_LH",
    /// In the right one.
    FuelApart2 = "DAU_DIFF_FUEL_RH",
    /// The two channels disagree on the elevator trim.
    TrimApart = "DAU_DIFF_TRIM",
    /// The two channels disagree on the cabin pressure or the oxygen.
    AirApart = "DAU_DIFF_AIR",
    /// Sensor 1 of the double air temperature probe, for air data computer 1.
    TemperatureProbe1 = "TAT_PROBE_1",
    /// Sensor 2, for air data computer 2. Without both the oxygen's quantity is unknown too: sim/src/air.rs.
    TemperatureProbe2 = "TAT_PROBE_2",
    /// The weather radar in the nose.
    WeatherRadar = "WXR",
    /// Avionics computer 1, with its symbol generator, warning computer and bus controller.
    Computer1 = "IAC_1",
    /// Avionics computer 2.
    Computer2 = "IAC_2",
    /// Symbol generator 1.
    Symbols1 = "SG_1",
    /// Symbol generator 2.
    Symbols2 = "SG_2",
    /// Fault warning computer 1.
    Warnings1 = "FWC_1",
    /// Fault warning computer 2.
    Warnings2 = "FWC_2",
    /// The two disagree: the first one has lost its cautions, so the engine screen does not list them.
    WarningsApart = "FWC_DIFF",
    /// Display controller 1, the captain's.
    DisplayControl1 = "DISP_CTRL_1",
    /// Display controller 2, the first officer's.
    DisplayControl2 = "DISP_CTRL_2",
    /// The reversionary control panel: its knobs do nothing.
    Reversion = "REV_CTRL",
    /// The ailerons' controls are jammed.
    JamAileron = "JAM_AILERON",
    /// The elevators'.
    JamElevator = "JAM_ELEVATOR",
    /// The rudder's.
    JamRudder = "JAM_RUDDER",
    /// The normal trim of the ailerons does not move; the standby one does.
    TrimAileron = "TRIM_AILERON",
    /// That of the elevators.
    TrimElevator = "TRIM_ELEVATOR",
    /// The rudder's trim, which has no standby one.
    TrimRudder = "TRIM_RUDDER",
    /// The right elevator's trim tab stands still.
    TrimAsymmetry = "TRIM_ELEV_ASYM",
    /// The elevator's trim keeps the speed it has: fast under 200 kt, slow above.
    TrimSpeed = "TRIM_SPEED",
    /// The left roll spoiler runs out.
    SpoilerRuns1 = "SPOILER_RUN_LH",
    /// The right one.
    SpoilerRuns2 = "SPOILER_RUN_RH",
    /// The left roll spoiler stands still.
    SpoilerJam1 = "SPOILER_JAM_LH",
    /// The right one.
    SpoilerJam2 = "SPOILER_JAM_RH",
    /// The left vane for the angle of attack.
    Vane1 = "AOA_LH",
    /// The right one.
    Vane2 = "AOA_RH",
    /// The captain's stick shaker.
    Shaker1 = "SHAKER_LH",
    /// The first officer's.
    Shaker2 = "SHAKER_RH",
    /// The stick pusher.
    Pusher = "PUSHER",
    /// It does not come back after it has pushed.
    PusherReset = "PUSHER_RESET",
    /// It keeps its higher angle without ice, though the horns are heated. For the screens alone.
    PusherIce = "PUSHER_ICE",
    /// The two vanes for the angle of attack disagree.
    VanesApart = "AOA_DIFF",
    // the radios: radios.rs, and the screens
    /// VHF COM 1.
    Com1 = "COM_1",
    /// VHF COM 2.
    Com2 = "COM_2",
    /// VHF NAV 1, with its localizer and glide slope receivers.
    Nav1 = "NAV_1",
    /// VHF NAV 2.
    Nav2 = "NAV_2",
    /// ADF 1.
    Adf1 = "ADF_1",
    /// ADF 2.
    Adf2 = "ADF_2",
    /// DME 1.
    Dme1 = "DME_1",
    /// DME 2.
    Dme2 = "DME_2",
    /// Transponder 1.
    Atc1 = "ATC_1",
    /// Transponder 2.
    Atc2 = "ATC_2",
    /// Radio management unit 1: dark, and its keys do nothing. The screens alone know this one and the next.
    RadioUnit1 = "RMU_1",
    /// Radio management unit 2.
    RadioUnit2 = "RMU_2",
    /// The captain's audio panel: only its EMER key still works.
    Audio1 = "AUDIO_1",
    /// The first officer's audio panel.
    Audio2 = "AUDIO_2",
}

/// The failures present now.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct Faults([u64; 4]);

impl Faults {
    /// Whether this one is there.
    pub fn has(self, fault: Fault) -> bool {
        let at = fault as usize;
        self.0[at / 64] & (1 << (at % 64)) != 0
    }

    /// Makes it come or go.
    pub fn set(&mut self, fault: Fault, there: bool) {
        let (part, bit) = (&mut self.0[fault as usize / 64], fault as usize % 64);
        *part = *part & !(1 << bit) | u64::from(there) << bit;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_is_on_its_own() {
        assert!(Fault::ALL.len() <= 256);
        for &one in Fault::ALL {
            let mut faults = Faults::default();
            faults.set(one, true);
            assert_eq!(Fault::ALL.iter().filter(|&&other| faults.has(other)).count(), 1, "{}", one.name());
            faults.set(one, false);
            assert_eq!(faults, Faults::default());
        }
    }
}
