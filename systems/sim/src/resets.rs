//! The resets of the quick reference handbook: a failure whose `L:DO328_FAIL_...` stands at 2 goes away when the crew
//! puts the right switch out and in again. One at 1 stays, whatever the crew does.
use crate::vars::{Given, Own, Vars};

/// A switch: one of the simulator's, with its number, or one of ours, `L:DO328_<NAME>`.
enum Switch {
    Theirs(&'static str, u32),
    Ours(&'static str),
}
use Switch::{Ours, Theirs};

/// From and to which value the switch counts as out: 0 for the simulator's, lit for our buttons.
const OFF: [f64; 2] = [-0.5, 0.5];
const LIT: [f64; 2] = [0.5, 1.5];
/// FUEL OFF on the way of a condition lever.
const FUEL_OFF: [f64; 2] = [-1.0, do328_core::engines::levers::CUT_OFF];
/// OFF of the crossfeed selector, whose places count 0, 1 and 2.
const MIDDLE: [f64; 2] = LIT;

/// Each switch, where it is out, the failures that it clears and the PDF page of the handbook.
const RESETS: [(Switch, [f64; 2], &[&str], u32); 21] = [
    (Theirs("ELECTRICAL GENERATOR SWITCH", 1), OFF, &["GEN_LH", "GCU_LH"], 90),
    (Theirs("ELECTRICAL GENERATOR SWITCH", 2), OFF, &["GEN_RH", "GCU_RH"], 90),
    (Ours("ELEC_GEN_APU"), LIT, &["GEN_APU"], 58),
    // MASTER is out while it is dark; the start after an automatic shutdown or a hot start
    (Ours("APU_MASTER"), OFF, &["APU_OIL", "APU_OVERSPEED", "APU_HOT_START", "APU_NO_LIGHT"], 56),
    (Ours("ELEC_ALT_LH"), LIT, &["ALT_LH"], 91),
    (Ours("ELEC_ALT_RH"), LIT, &["ALT_RH"], 91),
    (Ours("ELEC_INV_1"), LIT, &["INV_1"], 107),
    (Ours("ELEC_INV_2"), LIT, &["INV_2"], 107),
    (Ours("ELEC_DC_TIE"), LIT, &["ESS_FEED"], 93),
    (Ours("ECU_LH"), LIT, &["ECU_LH"], 33),
    (Ours("ECU_RH"), LIT, &["ECU_RH"], 33),
    // an engine whose fire has gone out may be started again; the page for the shut-off valve is 142
    (Ours("CONDITION_L"), FUEL_OFF, &["ENG_FLAMEOUT_LH", "FUEL_SOV_LH"], 31),
    (Ours("CONDITION_R"), FUEL_OFF, &["ENG_FLAMEOUT_RH", "FUEL_SOV_RH"], 31),
    // the button of the steering is the one for the anti-skid too, page 188; 205 and 209 for its other two
    (Ours("NWS"), LIT, &["NWS", "ANTI_SKID", "NWS_BYPASS", "NWS_PWR_UP"], 207),
    (Ours("FUEL_XFEED"), MIDDLE, &["FUEL_XFEED"], 139),
    (Ours("FUEL_ELPMP_AUTO_LH"), LIT, &["ELPMP_AUTO_LH"], 146),
    (Ours("FUEL_ELPMP_AUTO_RH"), LIT, &["ELPMP_AUTO_RH"], 146),
    (Theirs("BLEED AIR ENGINE", 1), OFF, &["BLEED_SOV_LH", "BLEED_REG_LH"], 222),
    (Theirs("BLEED AIR ENGINE", 2), OFF, &["BLEED_SOV_RH", "BLEED_REG_RH"], 222),
    (Ours("AIR_PACK_LH"), LIT, &["PACK_LH"], 224),
    (Ours("AIR_PACK_RH"), LIT, &["PACK_RH"], 224),
];

enum Found {
    Theirs(Option<Given>),
    Ours(Own),
}

/// One switch and what it clears.
struct Reset {
    switch: Found,
    out: [f64; 2],
    clears: Vec<Own>,
    was_out: bool,
}

/// The link.
pub struct Resets(Vec<Reset>);

impl Resets {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        let one = |(switch, out, clears, _page): &(Switch, [f64; 2], &[&str], u32)| Reset {
            switch: match switch {
                Theirs(name, number) => Found::Theirs(vars.given(name, "bool", Some(*number))),
                Ours(name) => Found::Ours(vars.own(&format!("DO328_{name}"))),
            },
            out: *out,
            clears: clears.iter().map(|name| vars.own(&format!("DO328_FAIL_{name}"))).collect(),
            was_out: false,
        };
        Resets(RESETS.iter().map(one).collect())
    }

    /// Clears what may be cleared, at the moment in which its switch comes in again.
    pub fn step(&mut self, vars: &mut impl Vars) {
        for reset in &mut self.0 {
            let place = match reset.switch {
                Found::Theirs(None) => continue,
                Found::Theirs(Some(given)) => vars.given_value(given),
                Found::Ours(own) => vars.own_value(own),
            };
            let out = (reset.out[0]..reset.out[1]).contains(&place);
            if std::mem::replace(&mut reset.was_out, out) && !out {
                for &fault in &reset.clears {
                    if vars.own_value(fault) > 1.5 {
                        vars.set_own(fault, 0.0);
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::vars::Fake;
    use do328_core::faults::Fault;

    /// Moves a switch out and in again; gives what is left of a failure that began at `there`.
    fn cycled(row: &(Switch, [f64; 2], &[&str], u32), fault: &str, there: f64) -> f64 {
        let mut sim = Fake::default();
        let fault = format!("DO328_FAIL_{fault}");
        sim.own.insert(fault.clone(), there);
        let put = |sim: &mut Fake, value: f64| match row.0 {
            Theirs(name, number) => sim.given.insert(format!("{name}:{number}"), value),
            Ours(name) => sim.own.insert(format!("DO328_{name}"), value),
        };
        let (out, back) = ((row.1[0] + row.1[1]) / 2.0, if row.1 == LIT { 0.0 } else { row.1[1] + 0.5 });
        put(&mut sim, back);
        let mut resets = Resets::new(&mut sim);
        for value in [back, out, out] {
            put(&mut sim, value);
            resets.step(&mut sim);
            assert_eq!(sim.own[&fault], there, "only its coming in again clears it");
        }
        put(&mut sim, back);
        resets.step(&mut sim);
        sim.own[&fault]
    }

    #[test]
    fn out_and_in_clears_what_may_be_cleared_and_nothing_else() {
        let known: Vec<_> = Fault::ALL.iter().map(|fault| fault.name()).collect();
        for row in &RESETS {
            for fault in row.2 {
                assert!(known.contains(fault), "{fault}");
                assert_eq!((cycled(row, fault, 2.0), cycled(row, fault, 1.0)), (0.0, 1.0), "{fault}");
            }
        }
    }
}
