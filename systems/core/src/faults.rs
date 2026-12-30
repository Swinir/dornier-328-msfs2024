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
    /// The relay between the main buses does not close.
    Tie = "DC_TIE",
    /// The left engine's high pressure bleed valve stays open.
    BleedHigh1 = "BLEED_HP_LH",
    /// The right one's.
    BleedHigh2 = "BLEED_HP_RH",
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
}

/// The failures present now.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct Faults(u128);

impl Faults {
    /// Whether this one is there.
    pub fn has(self, fault: Fault) -> bool {
        self.0 & (1 << fault as u32) != 0
    }

    /// Makes it come or go.
    pub fn set(&mut self, fault: Fault, there: bool) {
        self.0 = self.0 & !(1 << fault as u32) | u128::from(there) << fault as u32;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_is_on_its_own() {
        assert!(Fault::ALL.len() <= 128);
        for &one in Fault::ALL {
            let mut faults = Faults::default();
            faults.set(one, true);
            assert_eq!(Fault::ALL.iter().filter(|&&other| faults.has(other)).count(), 1, "{}", one.name());
            faults.set(one, false);
            assert_eq!(faults, Faults::default());
        }
    }
}
