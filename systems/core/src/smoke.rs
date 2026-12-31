//! Smoke and fire in the two rooms that nobody watches: the lavatory and the baggage compartment. Their detectors, the
//! extinguisher in the lavatory's waste bin, and the air that takes the smoke away.
//!
//! Sources: quick reference handbook, PDF pages 68 to 77; AOM volume 1, page 206, and volume 2, pages 294, 647 and 651.
//! The aircraft's panels have no button for the extinguisher of the baggage compartment, which some have, so a fire there
//! burns on: the crew can only land. The manuals give no times; all numbers here are estimates.
use crate::electrics::Bus;
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// The rooms.
pub const ROOMS: usize = 2;
const LAVATORY: usize = 0;
const BAGGAGE: usize = 1;

const SMOKES: [Fault; ROOMS] = [Fault::SmokeLavatory, Fault::SmokeBaggage];
const BURNS: [Fault; ROOMS] = [Fault::FireLavatory, Fault::FireBaggage];
const BLIND: [Fault; ROOMS] = [Fault::DetectorLavatory, Fault::DetectorBaggage];

/// Seconds in which a source fills its room for two thirds.
const FILLS: f64 = 40.0;
/// Seconds in which fresh air takes two thirds of the smoke out of the lavatory, at one kilogram a second; and how much
/// better it goes with CAB DUMP and without the recirculation, which brings the smoke back.
const CLEARS: (f64, f64, f64) = (80.0, 2.0, 1.4);
/// Those of a room that has no air of its own.
const STANDS: f64 = 1200.0;
/// How thick the smoke is when its detector finds it, and when it no longer does.
const FOUND: (f64, f64) = (0.3, 0.2);
/// Seconds after which a fire is hot enough for the red word, and that the waste bin's extinguisher needs.
const HOT: f64 = 25.0;
const BIN: f64 = 10.0;
/// Seconds after the message in which the flight attendant has found the source in the lavatory and put it out.
const HELP: f64 = 150.0;

/// What the air systems do.
#[derive(Debug, Default, Clone, Copy)]
pub struct Inputs {
    /// Kilograms of fresh air a second from both packs.
    pub fresh: f64,
    /// The recirculation fans run.
    pub mixing: bool,
    /// CAB DUMP.
    pub dump: bool,
}

/// One room.
#[derive(Debug, Default, Clone, Copy)]
pub struct Room {
    /// The smoke in it, 0 to 1.
    pub haze: f64,
    /// SMOKE LAV or SMOKE CARGO.
    pub smoke: bool,
    /// LAV FIRE or CARG FIRE.
    pub fire: bool,
    /// Its detector does not work: SMOKE LAV FAIL or SMOKE CARGO FAIL.
    pub blind: bool,
    burning: f64,
    known: f64,
    /// The source has been put out, until the failure is mended.
    out: bool,
}

/// Both.
#[derive(Debug, Default, Clone)]
pub struct Smoke {
    /// Lavatory and baggage compartment.
    pub rooms: [Room; ROOMS],
    /// The extinguisher in the waste bin is empty.
    pub spent: bool,
}

impl Smoke {
    /// One step.
    pub fn step(&mut self, inputs: Inputs, power: Power, faults: Faults, seconds: f64) {
        // no list of breakers has a detector of the baggage compartment: its bus is an estimate
        let fed = [power.fed("Z8"), power.electrics.live(Bus::Bus2)];
        let (clears, dumps, unmixed) = CLEARS;
        let better = if inputs.dump { dumps } else { 1.0 } * if inputs.mixing { 1.0 } else { unmixed };
        let leaves = [(clears / (inputs.fresh * better).max(1e-3)).min(STANDS), STANDS];
        for i in 0..ROOMS {
            let room = &mut self.rooms[i];
            let burns = faults.has(BURNS[i]);
            let source = burns || faults.has(SMOKES[i]);
            room.out &= source;
            let source = source && !room.out;
            let burns = burns && source;
            let (goal, constant) = if source { (1.0, FILLS) } else { (0.0, leaves[i]) };
            room.haze += (goal - room.haze) * (seconds / constant).min(1.0);
            room.blind = !fed[i] || faults.has(BLIND[i]);
            let thick = room.haze > if room.smoke { FOUND.1 } else { FOUND.0 };
            room.smoke = thick && !room.blind;
            room.burning = if burns { room.burning + seconds } else { 0.0 };
            // the waste bin feels its own heat; in the baggage compartment the smoke detector tells the fire, and goes on
            // while there is smoke: page 68
            room.fire = match i {
                LAVATORY => room.burning > HOT,
                _ => room.smoke && (room.fire || room.burning > HOT),
            };
            room.known = if source && (room.smoke || room.fire) { room.known + seconds } else { 0.0 };
        }
        let lavatory = &mut self.rooms[LAVATORY];
        let quenched = !self.spent && lavatory.burning > HOT + BIN;
        self.spent |= quenched;
        if quenched || lavatory.known > HELP {
            (lavatory.out, lavatory.fire) = (true, false);
        }
        // a new bin when all is mended
        self.spent &= faults.has(BURNS[LAVATORY]);
        debug_assert!(!self.rooms[BAGGAGE].out);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::clock::STEP;
    use crate::electrics::breakers::Pulled;
    use crate::electrics::{self, Electrics};

    struct Scene {
        now: Smoke,
        electrics: Electrics,
        pulled: Pulled,
        faults: Faults,
        air: Inputs,
    }

    impl Scene {
        fn new() -> Self {
            let mut electrics = Electrics::default();
            let given = electrics::Inputs { battery: [true; 2], extra: [true; 2], ..Default::default() };
            (0..40).for_each(|_| electrics.step(&given, Faults::default(), STEP));
            let air = Inputs { fresh: 0.34, mixing: true, dump: false };
            Scene { now: Smoke::default(), electrics, pulled: Pulled::default(), faults: Faults::default(), air }
        }

        fn with(mut self, change: impl FnOnce(&mut Scene)) -> Self {
            change(&mut self);
            self
        }

        fn run(mut self, seconds: f64) -> Self {
            for _ in 0..(seconds / STEP) as u32 {
                let power = Power { electrics: &self.electrics, pulled: &self.pulled };
                self.now.step(self.air, power, self.faults, STEP);
            }
            self
        }

        fn fails(self, fault: Fault) -> Self {
            self.with(|scene| scene.faults.set(fault, true))
        }

        /// Smoke and fire of a room.
        fn seen(&self, room: usize) -> (bool, bool) {
            (self.now.rooms[room].smoke, self.now.rooms[room].fire)
        }
    }

    #[test]
    fn a_quiet_flight_tells_nothing() {
        let scene = Scene::new().run(60.0);
        assert_eq!([scene.seen(0), scene.seen(1)], [(false, false); 2]);
        assert!(!scene.now.rooms.iter().any(|room| room.blind));
    }

    #[test]
    fn the_waste_bin_puts_its_fire_out_once() {
        let scene = Scene::new().fails(Fault::FireLavatory).run(20.0);
        assert_eq!(scene.seen(0), (true, false));
        let scene = scene.run(10.0);
        assert_eq!(scene.seen(0), (true, true));
        let scene = scene.run(10.0);
        assert_eq!(scene.seen(0), (true, false), "the smoke stays for a while");
        assert!(scene.now.spent);
        let scene = scene.run(1800.0);
        assert_eq!(scene.seen(0), (false, false), "it does not come again");
    }

    #[test]
    fn smoke_in_the_lavatory_goes_faster_with_more_fresh_air() {
        let lasts = |air: Inputs| {
            let mut scene = Scene::new().fails(Fault::SmokeLavatory).run(180.0).with(|scene| scene.air = air);
            assert!(scene.now.rooms[0].out);
            let mut seconds = 0.0;
            while scene.seen(0).0 {
                scene = scene.run(1.0);
                seconds += 1.0;
            }
            seconds
        };
        let usual = lasts(Inputs { fresh: 0.34, mixing: true, dump: false });
        let high = lasts(Inputs { fresh: 0.5, mixing: false, dump: false });
        let dump = lasts(Inputs { fresh: 0.5, mixing: false, dump: true });
        assert!(usual > 1.5 * high && high > 1.5 * dump, "{usual} {high} {dump}");
    }

    #[test]
    fn a_fire_in_the_baggage_compartment_burns_on() {
        let scene = Scene::new().fails(Fault::SmokeBaggage).run(600.0);
        assert_eq!(scene.seen(1), (true, false));
        let scene = Scene::new().fails(Fault::FireBaggage).run(600.0);
        assert_eq!((scene.seen(1), scene.seen(0)), ((true, true), (false, false)));
        // the word stays while there is smoke
        let scene = scene.with(|scene| scene.faults = Faults::default()).run(60.0);
        assert_eq!(scene.seen(1), (true, true));
        assert_eq!(scene.run(3600.0).seen(1), (false, false));
    }

    #[test]
    fn a_dead_detector_says_so_and_finds_nothing() {
        for (i, detector) in BLIND.into_iter().enumerate() {
            let scene = Scene::new().fails(detector).fails(SMOKES[i]).run(120.0);
            assert!(scene.now.rooms[i].blind && !scene.now.rooms[1 - i].blind);
            assert_eq!(scene.seen(i), (false, false));
        }
        assert!(Scene::new().with(|scene| scene.pulled.pull("Z8")).run(1.0).now.rooms[0].blind);
        // the bin needs no detector and no power
        let scene = Scene::new().with(|scene| scene.pulled.pull("Z8")).fails(Fault::FireLavatory).run(30.0);
        assert_eq!(scene.seen(0), (false, true));
    }
}
