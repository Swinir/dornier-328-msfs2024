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

/// QRH, PDF page 219: percent of the bottle in an hour for both pilots.
#[test]
fn two_pilots_breathe_little() {
    for (cabin, percent) in [(15_000.0, 5.0), (20_000.0, 6.0), (25_000.0, 7.0), (30_000.0, 8.0)] {
        // without the passengers' masks
        let both = after(Oxygen::default(), &Inputs { pilots: 2.0, shut: true, ..at(cabin) }, WELL, 60.0);
        assert!((100.0 - both.percent() - percent).abs() < 0.1, "{cabin}: {}", both.percent());
    }
}

/// The bottle is enough for the descent and some minutes more, and its lines get weak at the end.
#[test]
fn the_bottle_empties() {
    let some = after(Oxygen::default(), &at(14_500.0), WELL, 10.0);
    assert!(some.little() && some.percent() > 30.0 && some.weak() == [false; 2], "{}", some.percent());
    let empty = after(some, &at(14_500.0), WELL, 30.0);
    assert!(empty.weak() == [true; 2] && empty.percent() < 5.0);
    let few = Oxygen { litres: 2180.0 * 0.19, ..Oxygen::default() };
    assert_eq!(after(few, &at(5_000.0), WELL, 0.1).weak(), [true, false], "QRH, PDF page 220: under 20 %");
    let leak = after(Oxygen::default(), &at(5_000.0), (true, None, Some(Fault::OxygenLeak)), 40.0);
    assert!(leak.weak() == [true, false]);
}
