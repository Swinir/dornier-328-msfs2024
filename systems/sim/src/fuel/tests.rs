use super::*;
use crate::vars::Fake;
use do328_core::electrics::Bus;
use do328_core::faults::Fault;

/// A simulator in cruise, with 100 gallons in each inner and outer tank and full feeders.
fn cruise() -> Fake {
    let mut sim = Fake::default();
    for (name, value) in [
        ("TURB ENG N1", 95.0),
        ("ENG FUEL FLOW PPH", 700.0),
        ("GENERAL ENG FUEL USED SINCE START", 0.0),
        ("GENERAL ENG COMBUSTION", 1.0),
    ] {
        sim.given.extend((1..=2).map(|n| (format!("{name}:{n}"), value)));
    }
    sim.given.extend((1..=6).map(|n| (format!("FUELSYSTEM TANK QUANTITY:{n}"), if n > 4 { 28.0 } else { 100.0 })));
    sim.given.extend((1..=4).map(|n| (format!("FUELSYSTEM PUMP SWITCH:{n}"), 1.0)));
    sim.given.extend((1..=5).map(|n| (format!("FUELSYSTEM VALVE SWITCH:{n}"), 0.0)));
    sim.given.insert("FUEL WEIGHT PER GALLON".into(), 6.7);
    sim.given.insert("SIM ON GROUND".into(), 0.0);
    sim.given.insert("AMBIENT TEMPERATURE".into(), 0.0);
    sim.own.insert("DO328_FUEL_XFEED".into(), 1.0);
    sim.own.insert("DO328_REFUEL_QTY".into(), 1.0);
    sim.own.extend(["L", "R"].map(|side| (format!("DO328_CONDITION_{side}"), 76.7)));
    sim
}

struct Aircraft {
    link: Link,
    now: Electrics,
    pulled: Pulled,
    faults: Faults,
}

impl Aircraft {
    fn new(sim: &mut Fake) -> Self {
        let mut now = Electrics::default();
        for bus in [Bus::Hot1, Bus::Hot2, Bus::Essential, Bus::Bus1, Bus::Bus2] {
            now.volts[bus as usize] = 28.0;
        }
        Aircraft { link: Link::new(sim), now, pulled: Pulled::default(), faults: Faults::default() }
    }

    fn run(&mut self, sim: &mut Fake, seconds: u32) {
        (0..seconds * 20).for_each(|_| self.link.steps(sim, 1, &self.now, &self.pulled, self.faults));
    }
}

/// Which of the simulator's pumps 3 and 4 run, and which valves 1 to 5 are open.
fn state(sim: &Fake) -> (Vec<u32>, Vec<u32>) {
    let on = |name: &str, numbers: std::ops::RangeInclusive<u32>| {
        numbers.filter(|n| sim.given[&format!("FUELSYSTEM {name} SWITCH:{n}")] > 0.5).collect()
    };
    (on("PUMP", 3..=4), on("VALVE", 1..=5))
}

#[test]
fn the_simulator_s_pumps_and_valves_follow_the_core() {
    let mut sim = cruise();
    let mut aircraft = Aircraft::new(&mut sim);
    aircraft.run(&mut sim, 8);
    assert_eq!(state(&sim), (vec![], vec![1, 2, 3, 4]));
    let told = sim.told;
    aircraft.run(&mut sim, 8);
    assert_eq!(sim.told, told, "what is right is left alone");
    sim.own.insert("DO328_FUEL_XFEED".into(), 0.0);
    aircraft.run(&mut sim, 8);
    assert_eq!(state(&sim), (vec![4], vec![2, 3, 4, 5]));
    assert_eq!((sim.own["DO328_FUEL_XFEED_FLOW_LEVEL"], sim.own["DO328_FUEL_XFEED_FLOW_BAR"]), (1.0, 0.0));
    sim.own.insert("DO328_FUEL_XFEED".into(), 1.0);
    sim.own.insert("DO328_CONDITION_L".into(), 0.0);
    sim.own.insert("DO328_FIRE_RH".into(), 1.0);
    aircraft.run(&mut sim, 8);
    assert_eq!(state(&sim), (vec![], vec![1, 2]));
    assert_eq!((sim.own["DO328_FUEL_FLOW_LH_BAR"], sim.own["DO328_FUEL_FLOW_LH_LEVEL"]), (0.0, 1.0));
}

#[test]
fn an_engine_without_pumps_gets_what_it_sucks_in_the_simulator_too() {
    let mut sim = cruise();
    let mut aircraft = Aircraft::new(&mut sim);
    aircraft.faults.set(Fault::JetPump2, true);
    aircraft.pulled.pull("C25");
    aircraft.run(&mut sim, 8);
    // valve 2 is behind the pump that the simulator's right engine drives
    assert_eq!(state(&sim), (vec![], vec![1, 2, 3, 4]));
    assert_eq!((sim.own["DO328_FUEL_ELPMP_RH_FAIL"], sim.own["DO328_FUEL_JETPMP_RH_FAIL"]), (1.0, 1.0));
    assert_eq!((sim.own["DO328_FUEL_PRSS_RH"], sim.own["DO328_FUEL_PRSS_LOW_LH"]), (0.0, 0.0));
    sim.given.insert("ENG FUEL FLOW PPH:2".into(), 1100.0);
    aircraft.run(&mut sim, 8);
    assert_eq!(state(&sim), (vec![], vec![1, 3, 4]), "too much for its own pump");
}

#[test]
fn levers_that_are_not_there_yet_do_not_stop_a_running_engine() {
    let mut sim = cruise();
    sim.own.extend(["L", "R"].map(|side| (format!("DO328_CONDITION_{side}"), 0.0)));
    let mut aircraft = Aircraft::new(&mut sim);
    aircraft.run(&mut sim, 4);
    assert_eq!(state(&sim).1, [1, 2, 3, 4]);
    aircraft.run(&mut sim, 5);
    assert_eq!(state(&sim).1, [1, 2]);
}

#[test]
fn without_a_leak_only_refuelling_writes_into_the_tanks() {
    let mut sim = cruise();
    let mut aircraft = Aircraft::new(&mut sim);
    aircraft.run(&mut sim, 8);
    assert_eq!(sim.set, 0);
    let pounds = (100.0 + 100.0 + 28.0) * 6.7;
    assert!((sim.own["DO328_FUEL_QTY_LH_LB"] - pounds).abs() < 0.1);
    sim.given.insert("SIM ON GROUND".into(), 1.0);
    sim.own.insert("DO328_REFUEL_QTY".into(), 2.0);
    aircraft.run(&mut sim, 40);
    assert!((sim.own["DO328_FUEL_PRESEL_KG"] - 4000.0 / reads::POUNDS).abs() < 1.0);
    sim.own.insert("DO328_REFUEL_QTY".into(), 1.0);
    for name in ["MASTER", "TRUCK", "VALVE_LH", "VALVE_RH"] {
        sim.own.insert(format!("DO328_REFUEL_{name}"), 1.0);
    }
    aircraft.run(&mut sim, 120);
    let sum: f64 = (1..=6).map(|n| sim.given[&format!("FUELSYSTEM TANK QUANTITY:{n}")] * 6.7).sum();
    assert!((sum - 4000.0).abs() < 20.0, "{sum}");
    assert!(sim.given["FUELSYSTEM TANK QUANTITY:3"] > 170.0 && sim.given["FUELSYSTEM TANK QUANTITY:1"] < 110.0);
}

#[test]
fn a_leak_empties_one_wing_in_flight() {
    let mut sim = cruise();
    let mut aircraft = Aircraft::new(&mut sim);
    aircraft.faults.set(Fault::WingLeak2, true);
    aircraft.run(&mut sim, 60);
    let gallons = |sim: &Fake, n: u32| sim.given[&format!("FUELSYSTEM TANK QUANTITY:{n}")];
    assert!((gallons(&sim, 2) - (100.0 - 48.0 / 6.7)).abs() < 0.1, "{}", gallons(&sim, 2));
    assert_eq!([1, 3, 4, 5, 6].map(|n| gallons(&sim, n)), [100.0, 100.0, 100.0, 28.0, 28.0]);
}

#[test]
fn a_figure_set_by_hand_counts_down() {
    let mut sim = cruise();
    let mut aircraft = Aircraft::new(&mut sim);
    aircraft.faults.set(Fault::Gauge1, true);
    aircraft.run(&mut sim, 1);
    assert_eq!(sim.own["DO328_FUEL_QTY_LH_SHOWN"], 2.0);
    sim.own.insert("DO328_FUEL_COUNTED_LH".into(), 900.0);
    sim.given.insert("GENERAL ENG FUEL USED SINCE START:1".into(), 100.0 * reads::POUNDS);
    aircraft.run(&mut sim, 1);
    assert_eq!(sim.own["DO328_FUEL_QTY_LH_SHOWN"], 1.0);
    assert!((sim.own["DO328_FUEL_QTY_LH_KG"] - 800.0).abs() < 0.01);
}
