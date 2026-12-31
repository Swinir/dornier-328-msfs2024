//! Scenes from the manual, AOM volume 2, PDF pages 931 to 957.
use super::*;
use crate::electrics::breakers::Pulled;
use crate::electrics::{Bus, Electrics};

/// The oxygen after some minutes at a cabin altitude.
fn after(
    mut now: Oxygen,
    inputs: &Inputs,
    (alive, breaker, fault): (bool, Option<&'static str>, Option<Fault>),
    minutes: f64,
) -> Oxygen {
    let (mut electrics, mut pulled, mut faults) = (Electrics::default(), Pulled::default(), Faults::default());
    electrics.volts[Bus::Bus1 as usize] = if alive { 28.0 } else { 0.0 };
    breaker.into_iter().for_each(|place| pulled.pull(place));
    fault.into_iter().for_each(|fault| faults.set(fault, true));
    for _ in 0..(minutes * 600.0) as u32 {
        now.step(inputs, Power { electrics: &electrics, pulled: &pulled }, faults, 0.1);
    }
    now
}

const WELL: (bool, Option<&str>, Option<Fault>) = (true, None, None);

fn at(cabin: f64) -> Inputs {
    Inputs { cabin, ..Default::default() }
}

/// PDF page 953: 13,800 ft on the way up, 10,000 ft on the way down.
#[test]
fn the_masks_fall_by_themselves() {
    let quiet = after(Oxygen::default(), &at(12_900.0), WELL, 5.0);
    assert!(!quiet.flows && !quiet.fallen && quiet.percent() == 100.0);
    let high = after(quiet, &at(14_600.0), WELL, 1.0);
    assert!(high.flows && high.lines == [70.0, 70.0]);
    let lower = after(high, &at(11_000.0), WELL, 1.0);
    assert!(lower.flows);
    let low = after(lower, &at(9_900.0), WELL, 1.0);
    assert!(!low.flows && low.fallen && low.lines[1] == 0.0);
}

#[test]
fn the_switches_go_before_the_altitude() {
    let hand = Inputs { drop: true, ..at(5_000.0) };
    assert!(after(Oxygen::default(), &hand, WELL, 0.1).flows);
    let broken = (true, None, Some(Fault::MaskSwitch));
    assert!(!after(Oxygen::default(), &at(15_000.0), broken, 0.1).flows);
    assert!(after(Oxygen::default(), &Inputs { drop: true, ..at(15_000.0) }, broken, 0.1).flows);
    assert!(!after(Oxygen::default(), &Inputs { shut: true, ..hand.clone() }, WELL, 0.1).flows);
    assert!(!after(Oxygen::default(), &hand, (true, Some("E5"), None), 0.1).flows);
    assert!(!after(Oxygen::default(), &hand, (false, None, None), 0.1).flows);
}

/// QRH, PDF page 219: percent of a bottle of 115 cubic feet in an hour for both pilots, so 1.4 to 2.4 litres a minute
/// for each.
#[test]
fn two_pilots_breathe_little() {
    let rows = [(15_000.0, 5.0), (20_000.0, 6.0), (25_000.0, 7.0), (30_000.0, 8.0), (31_000.0, 9.0)];
    for (cabin, percent) in rows {
        // without the passengers' masks
        let both = after(Oxygen::default(), &Inputs { pilots: 2.0, shut: true, ..at(cabin) }, WELL, 60.0);
        let litres = 2180.0 - both.litres;
        assert!((litres / 3256.0 * 100.0 - percent).abs() < 0.1, "{cabin}: {litres}");
    }
}

/// The first table of the same page: percent of the same bottle for a descent at 1,000 and at 2,000 feet a minute. What
/// the slow one needs more, without the reserve of 34 % on top, is what everybody breathes in the added minutes.
#[test]
fn the_masks_need_what_the_handbook_gives_for_a_descent() {
    for (from, slow, quick) in [(31_000.0, 74.0, 48.0), (25_000.0, 50.0, 35.0), (20_000.0, 33.0, 26.0)] {
        let used = |rate: f64| {
            let (mut now, mut cabin) = (Oxygen::default(), from);
            while cabin > 10_000.0 {
                now = after(now, &Inputs { pilots: 2.0, ..at(cabin) }, WELL, 0.1);
                cabin -= rate * 0.1;
            }
            (2180.0 - now.litres) / 3256.0 * 100.0
        };
        let more = used(1000.0) - used(2000.0);
        assert!((more - (slow - quick) / 1.34).abs() < 1.0, "{from}: {more}");
    }
}

/// The bottle is enough for the descent and some minutes more, and its lines get weak at the end.
#[test]
fn the_bottle_empties() {
    let some = after(Oxygen::default(), &at(14_500.0), WELL, 20.0);
    assert!(some.little() && some.percent() > 60.0 && some.weak() == [false; 2], "{}", some.percent());
    let empty = after(some, &at(14_500.0), WELL, 60.0);
    assert!(empty.weak() == [true; 2] && empty.percent() < 5.0);
    let lower = after(empty, &at(13_900.0), WELL, 0.1);
    assert!(lower.flows && lower.weak() == [true, false], "QRH, PDF page 220: silent under 14,000 ft");
    let few = Oxygen { litres: 2180.0 * 0.19, ..Oxygen::default() };
    assert_eq!(after(few, &at(5_000.0), WELL, 0.1).weak(), [true, false], "QRH, PDF page 220: under 20 %");
    let leak = after(Oxygen::default(), &at(5_000.0), (true, None, Some(Fault::OxygenLeak)), 40.0);
    assert!(leak.weak() == [true, false]);
}
