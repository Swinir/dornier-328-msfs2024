//! Which radios work: each has a bus, a circuit breaker and failures of its own. Buses and breakers are from the list in
//! AOM volume 2, PDF pages 288 to 296. The screens ask by themselves: avionics/src/kit/health.ts.
use crate::electrics::Bus;
use crate::faults::{Fault, Faults};
use crate::power::{DARK, Power};

/// The radios and the audio panels that have power and are whole, number 1 first.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct Radios {
    /// VHF COM.
    pub com: [bool; 2],
    /// VHF NAV: VOR, localizer, glide slope and marker beacons.
    pub nav: [bool; 2],
    /// Distance measuring equipment.
    pub dme: [bool; 2],
    /// Automatic direction finders.
    pub adf: [bool; 2],
    /// Transponders.
    pub atc: [bool; 2],
    /// Audio panels, the captain's first.
    pub audio: [bool; 2],
    /// The button COM 1 HOT gives current from battery 2.
    pub hot: bool,
    /// COM 1 lives by that button alone.
    pub com_by_hot: bool,
}

impl Radios {
    /// `button`: COM 1 HOT is lit. It joins COM 1, the clearance head and the first officer's audio panel to hot bus 2,
    /// by a breaker outside the cockpit: AOM volume 2, PDF pages 188 and 196.
    pub fn now(power: Power, faults: Faults, button: bool) -> Self {
        let hot = button && power.electrics.at(Bus::Hot2) >= DARK;
        let pair =
            |places: [&str; 2], broken: [Fault; 2]| [0, 1].map(|i| power.lit(places[i]) && !faults.has(broken[i]));
        let com = pair(["B23", "B1"], [Fault::Com1, Fault::Com2]);
        let audio = pair(["B26", "U2"], [Fault::Audio1, Fault::Audio2]);
        let com_by_hot = hot && !com[0] && !faults.has(Fault::Com1);
        Radios {
            com: [com[0] || com_by_hot, com[1]],
            nav: pair(["B20", "P1"], [Fault::Nav1, Fault::Nav2]),
            dme: pair(["B21", "P2"], [Fault::Dme1, Fault::Dme2]),
            adf: pair(["B2", "P3"], [Fault::Adf1, Fault::Adf2]),
            atc: pair(["B22", "O2"], [Fault::Atc1, Fault::Atc2]),
            audio: [audio[0], audio[1] || hot && !faults.has(Fault::Audio2)],
            hot,
            com_by_hot,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::electrics::Electrics;
    use crate::electrics::breakers::Pulled;

    fn now(alive: &[Bus], out: &[&'static str], broken: &[Fault], button: bool) -> Radios {
        let (mut electrics, mut faults) = (Electrics::default(), Faults::default());
        alive.iter().for_each(|&bus| electrics.volts[bus as usize] = 28.0);
        broken.iter().for_each(|&fault| faults.set(fault, true));
        let pulled: Pulled = out.iter().copied().collect();
        Radios::now(Power { electrics: &electrics, pulled: &pulled }, faults, button)
    }

    #[test]
    fn each_goes_with_its_bus_its_breaker_and_its_failure() {
        let all = [Bus::Bus1, Bus::Bus2, Bus::Extra2, Bus::Essential];
        let first = [true, false];
        let on = Radios { com: first, nav: first, dme: first, atc: first, audio: first, ..Default::default() };
        assert_eq!(now(&[Bus::Essential], &[], &[], false), on);
        assert_eq!(now(&all[..1], &[], &[], false), Radios { com: [false, true], adf: first, ..Default::default() });
        assert_eq!(now(&all, &["B23", "P1"], &[], false).com, [false, true]);
        assert_eq!(now(&all, &["B23", "P1"], &[], false).nav, first);
        let broken = now(&all, &[], &[Fault::Adf1, Fault::Dme2, Fault::Atc1, Fault::Audio1], false);
        assert_eq!(
            (broken.adf, broken.dme, broken.atc, broken.audio),
            ([false, true], first, [false, true], [false, true])
        );
    }

    #[test]
    fn the_hot_button_keeps_com_1_and_the_right_panel_alive() {
        let dark = [Bus::Hot1, Bus::Hot2];
        assert_eq!(now(&dark, &[], &[], false), Radios::default());
        let hot =
            Radios { com: [true, false], audio: [false, true], hot: true, com_by_hot: true, ..Default::default() };
        assert_eq!(now(&dark, &["B23", "U2"], &[], true), hot);
        assert_eq!(now(&dark, &[], &[Fault::Com1], true).com, [false, false]);
        assert_eq!(now(&dark[..1], &[], &[], true), Radios::default(), "battery 2 is empty");
        assert!(!now(&[Bus::Hot2, Bus::Essential], &[], &[], true).com_by_hot, "it has its own bus");
    }
}
