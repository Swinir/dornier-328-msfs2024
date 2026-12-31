//! What only the tablet app shows of the electrics (tablet/src/pages/electrics/), as variables of ours like those of
//! `writes.rs`: where each relay and fuse stands, the amperes between the parts, and which buses are alive. The app
//! works nothing out by itself.
use do328_core::electrics::breakers::{self, Line};
use do328_core::electrics::{Bus, Electrics, Feed, Inputs};

use crate::reads::SIDES;
use crate::vars::{Own, Vars};
use crate::writes::BUSES;

/// Buses behind a fuse of the control unit, in its order.
const FUSED: [&str; 5] = ["BUS_1", "BUS_2", "NON_ESS_1", "NON_ESS_2", "ESS"];
/// Buses with a power pack of their own.
const PACKS: [&str; 2] = ["EMERG", "BACKUP"];

/// The variables that the tablet reads, in the order of [`results`].
pub struct Tablet(Vec<Own>);

impl Tablet {
    /// Makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let names = results(&Electrics::default(), &Inputs::default());
        Tablet(names.iter().map(|(name, _)| vars.own(&format!("DO328_{name}"))).collect())
    }

    /// Sends the state.
    pub fn send(&self, vars: &mut impl Vars, now: &Electrics, inputs: &Inputs) {
        for (&own, (_, value)) in self.0.iter().zip(results(now, inputs)) {
            vars.set_own(own, value);
        }
    }
}

/// Every result with its name, always in the same order.
fn results(now: &Electrics, inputs: &Inputs) -> Vec<(String, f64)> {
    let is = |state: bool| f64::from(u8::from(state));
    let (relays, flows) = (&now.control, &now.flows);
    let out = |line| breakers::ALL.iter().filter(|one| one.line == line && inputs.pulled.has(one.place)).count() as f64;
    let mut all: Vec<(String, f64)> = Vec::new();
    for (bus, name) in BUSES {
        all.extend([
            (format!("DC_{name}_LIVE"), is(now.live(bus))),
            (format!("DC_{name}_LOAD_AMPS"), flows.loads[bus as usize]),
            (format!("DC_{name}_BREAKERS_OUT"), out(Line::Direct(bus))),
        ]);
    }
    for (i, name) in FUSED.into_iter().enumerate() {
        all.push((format!("DC_{name}_FEED_AMPS"), flows.fuses[i]));
        all.push((format!("DC_{name}_FUSE_BLOWN"), is(relays.blown[i])));
    }
    for (i, name) in PACKS.into_iter().enumerate() {
        all.push((format!("PACK_{name}_AMPS"), flows.packs[i]));
        all.push((format!("PACK_{name}_CHARGE"), now.packs[i].charge * 100.0));
    }
    for (i, side) in SIDES.into_iter().enumerate() {
        let n = i + 1;
        all.extend([
            (format!("GEN_{side}_TRIPPED"), is(now.generators[i].tripped)),
            (format!("GEN_{side}_STARTING"), is(now.generators[i].starting)),
            (format!("DC_MAIN_{n}_CUT_OFF"), is(relays.isolated[i])),
            (format!("DC_NON_ESS_{n}_CLOSED"), is(relays.extra[i])),
            // the ground unit pushes both alternators off their buses
            (format!("ALT_{side}_CLOSED"), is(now.ac.alternators[i] && !now.ac.external)),
            (format!("INV_{n}_AMPS"), flows.inverters[i]),
            (format!("INV_BUS_{n}_BREAKERS_OUT"), out(Line::Inverter(i))),
        ]);
    }
    let essential = match relays.essential {
        Feed::Main1 => 1.0,
        Feed::Main2 => 2.0,
        Feed::Nothing => 3.0,
    };
    let hydraulic = match breakers::hydraulic(&inputs.pulled, |bus| now.live(bus)) {
        Some(Bus::Bus1) => 1.0,
        Some(_) => 2.0,
        None => 0.0,
    };
    all.extend(
        [
            // 1 and 2: that main bus; 3: the transformer rectifier unit
            ("DC_ESS_FEED", essential),
            // 1: DC bus 1; 2: the essential bus; 0: both breakers are out
            ("DC_HYD_SUB_FEED", hydraulic),
            // the lit words of the TIE button go dark with their breaker, the relay does not
            ("DC_TIE_CLOSED", is(relays.tie)),
            ("DC_TIE_AMPS", flows.tie),
            ("EXT_DC_AMPS", flows.external),
            ("TRU_AMPS", flows.rectifier),
            // a bus whose own inverter is out hangs on the other
            ("INV_TIE_CLOSED", is(now.ac.inverters[0] != now.ac.inverters[1])),
        ]
        .map(|(name, value)| (name.into(), value)),
    );
    all
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::vars::Fake;
    use do328_core::clock::STEP;
    use do328_core::electrics::ac::Rectifier;
    use do328_core::faults::{Fault, Faults};

    /// In the air with both engines running, after `change`, as the tablet reads it.
    fn shown(change: impl Fn(&mut Inputs), fault: Option<Fault>) -> impl Fn(&str) -> f64 {
        let mut inputs = Inputs {
            battery: [true; 2],
            generator: [true; 2],
            extra: [true; 2],
            alternator: [true; 2],
            inverter: [true; 2],
            speed: [95.0; 2],
            propeller: [83.0; 2],
            ..Default::default()
        };
        change(&mut inputs);
        let mut faults = Faults::default();
        fault.into_iter().for_each(|fault| faults.set(fault, true));
        let (mut now, mut sim) = (Electrics::default(), Fake::default());
        let tablet = Tablet::new(&mut sim);
        (0..200).for_each(|_| now.step(&inputs, faults, STEP));
        tablet.send(&mut sim, &now, &inputs);
        move |name| sim.own[&format!("DO328_{name}")]
    }

    #[test]
    fn in_cruise_each_side_stands_alone() {
        let now = shown(|_| (), None);
        for name in ["MAIN_1", "MAIN_2", "NON_ESS_1", "ESS", "EMERG", "BACKUP", "HYD_SUB"] {
            assert_eq!(now(&format!("DC_{name}_LIVE")), 1.0, "{name}");
            assert!(name.starts_with("MAIN") || now(&format!("DC_{name}_LOAD_AMPS")) > 0.5, "{name}");
        }
        assert_eq!((now("DC_ESS_FEED"), now("DC_HYD_SUB_FEED"), now("DC_TIE_CLOSED")), (1.0, 2.0, 0.0));
        assert_eq!((now("DC_NON_ESS_2_CLOSED"), now("ALT_LH_CLOSED"), now("INV_TIE_CLOSED")), (1.0, 1.0, 0.0));
        assert!(now("DC_ESS_FEED_AMPS") > 50.0 && now("PACK_BACKUP_CHARGE") > 99.0);
    }

    #[test]
    fn relays_and_fuses_tell_of_a_failure() {
        let now = shown(|_| (), Some(Fault::Generator1));
        assert_eq!((now("GEN_LH_TRIPPED"), now("DC_NON_ESS_1_CLOSED"), now("DC_ESS_FEED")), (1.0, 0.0, 2.0));
        let now = shown(|_| (), Some(Fault::ShortBus2));
        assert_eq!((now("DC_BUS_2_FUSE_BLOWN"), now("DC_BUS_2_LIVE"), now("DC_BUS_2_FEED_AMPS")), (1.0, 0.0, 0.0));
        let now = shown(|_| (), Some(Fault::ShortMain1));
        assert_eq!((now("DC_MAIN_1_CUT_OFF"), now("DC_MAIN_2_CUT_OFF")), (1.0, 0.0));
    }

    #[test]
    fn the_rectifier_and_the_inverters_show_their_ways() {
        let now = shown(|inputs| (inputs.rectifier, inputs.inverter[0]) = (Rectifier::Left, false), None);
        assert_eq!((now("DC_ESS_FEED"), now("INV_TIE_CLOSED"), now("INV_1_AMPS")), (3.0, 1.0, 0.0));
        assert!(now("TRU_AMPS") > 50.0 && now("INV_2_AMPS") > 8.0);
    }

    #[test]
    fn pulled_breakers_are_counted_on_their_bus() {
        let now = shown(|inputs| inputs.pulled = ["C7", "D8", "D10", "A20"].into_iter().collect(), None);
        assert_eq!((now("DC_BUS_1_BREAKERS_OUT"), now("DC_ESS_BREAKERS_OUT")), (2.0, 2.0));
        assert_eq!((now("DC_BUS_2_BREAKERS_OUT"), now("DC_HYD_SUB_FEED")), (0.0, 0.0));
        let now = shown(|inputs| inputs.pulled = ["W5", "X4", "S1", "S7", "T5"].into_iter().collect(), None);
        assert_eq!((now("DC_BUS_2_BREAKERS_OUT"), now("DC_NON_ESS_2_BREAKERS_OUT")), (1.0, 1.0));
        assert_eq!((now("INV_BUS_1_BREAKERS_OUT"), now("INV_BUS_2_BREAKERS_OUT")), (2.0, 1.0));
    }
}
