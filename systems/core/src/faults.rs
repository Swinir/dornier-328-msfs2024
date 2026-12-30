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
    /// The left engine's fuel filter is blocked.
    FuelFilter1 = "FUEL_FILTER_LH",
    /// The right one's.
    FuelFilter2 = "FUEL_FILTER_RH",
}

/// The failures present now.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct Faults(u128);

impl Faults {
    /// Whether this one is there.
    pub fn has(self, fault: Fault) -> bool {
        self.0 & (1u128 << fault as u32) != 0
    }

    /// Makes it come or go.
    pub fn set(&mut self, fault: Fault, there: bool) {
        self.0 = self.0 & !(1u128 << fault as u32) | u128::from(there) << fault as u32;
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
