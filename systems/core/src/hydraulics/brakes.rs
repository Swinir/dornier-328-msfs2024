//! The wheel brakes: the normal ones by the pedals, and the emergency and parking brake by its lever. AOM volume 2, PDF
//! pages 703, 712, 723 to 726.
use super::heat::Heat;
use super::store::Store;
use super::supply::Supply;
use super::{Inputs, Levels};
use crate::faults::{Fault, Faults};

/// Litres that one side's pedal takes when it is pushed down, and that the lever takes. Estimates: the lever's
/// accumulator gives at least six full uses (PDF page 723).
const LITRES: (f64, f64) = (0.03, 0.07);
/// Pressures that brake as hard as the pilot asks, normal and by the lever; estimates.
const FULL: [f64; 2] = [1500.0, 850.0];
/// Under this the lever's accumulator may be too empty to be filled quickly, estimate near the gas's 798 psi.
const EMPTY: f64 = 850.0;
/// What the restrictor lets through, and the wide way while the lever is at MAX or PARK, litres a second for a root of a
/// psi: estimates for "slowly" and "quickly" on PDF page 416, and for the most 60 s at PARK of QRH, PDF page 162.
const FILL: [f64; 2] = [2.5e-5, 2e-3];
/// Without the anti-skid system a wheel stands still under brakes harder than this, above [`FAST`] knots and under it.
/// The handbook asks for light braking first and allows moderate braking under 80 kt, PDF page 188; the shares are
/// estimates.
const LOCKS: [f64; 2] = [0.45, 0.75];
const FAST: f64 = 80.0;
/// It turns again when the pilot asks for less than this, or when the aircraft is this slow in knots. Estimates.
const FREES: f64 = 0.35;
const SLOW: f64 = 10.0;
/// What a wheel that slides still brakes, of the most. Estimate; more than [`FREES`], as the pedal is read back from the
/// simulator after this has been set there.
const SLIDES: f64 = 0.5;

/// Both systems. The accumulators' gas has the pressures of AOM volume 2, PDF pages 410 and 416; its litres are estimates.
#[derive(Debug, Clone)]
pub struct Brakes {
    /// The accumulator of the normal brakes.
    pub normal: Store,
    /// That of the emergency and parking brake.
    pub park: Store,
    /// The wheels of each side slide, because nothing keeps them from standing still.
    pub locked: [bool; 2],
    /// What the brakes have warmed up to.
    pub heat: Heat,
    /// How much each side brakes by its pedal, 0 to 1.
    pub pedal: [f64; 2],
    /// How much all wheels brake by the lever, 0 to 1.
    pub lever: f64,
    /// The anti-skid system is switched on and has failed.
    pub skid_failed: bool,
    /// It is switched off or without any power.
    pub skid_off: bool,
    /// The aircraft stands, but the protection against brakes before the touchdown does not know it.
    pub withheld: bool,
    pushed: [f64; 2],
    /// How far the lever has filled the cylinders.
    pub pulled: f64,
    /// The wheels slide under the lever.
    dragged: bool,
}

impl Default for Brakes {
    /// Parked for some hours: the parking brake keeps its pressure.
    fn default() -> Self {
        Brakes {
            normal: Store::new(1015.0, 0.5, 2e-5),
            park: Store::new(798.0, 0.75, 2e-5).at(3000.0),
            locked: [false; 2],
            heat: Heat::cold(15.0),
            pedal: [0.0; 2],
            lever: 0.0,
            skid_failed: false,
            skid_off: true,
            withheld: false,
            pushed: [0.0; 2],
            pulled: 0.0,
            dragged: false,
        }
    }
}

impl Brakes {
    /// Follows pedals and lever. `line` is the line of the gear, `sensing` whether the valve to it is open, and `hand`
    /// the litres that the hand pump gives. `stands` is whether the aircraft is told to stand.
    pub fn step(
        &mut self,
        (inputs, supply, faults, stands): (&Inputs, &Supply, Faults, bool),
        (line, sensing): (&mut Store, bool),
        levels: &mut Levels,
        hand: f64,
        seconds: f64,
    ) {
        self.skid_off = !inputs.skid || supply.skid == [false; 2];
        self.skid_failed = !self.skid_off && (!supply.skid[0] || faults.has(Fault::AntiSkid));
        // the protection keeps the wheels free until both switches of both main wheels tell the ground: PDF page 723
        let free = !self.skid_off && !self.skid_failed && !stands;
        self.withheld = free && inputs.on_ground;
        for (pushed, want) in self.pushed.iter_mut().zip(inputs.pedals) {
            let want = if free { 0.0 } else { want.clamp(0.0, 1.0) };
            let oil = (want - *pushed) * LITRES.0;
            if oil > 0.0 {
                *pushed += self.normal.take(oil) / LITRES.0;
            } else {
                *pushed = want;
                levels.main -= oil;
            }
        }
        let strength = self.limit();
        self.pedal = self.pushed.map(|pushed| pushed * strength);
        let slides = (self.skid_off || self.skid_failed) && inputs.on_ground && inputs.rolling > SLOW;
        let most = LOCKS[usize::from(inputs.rolling < FAST)];
        for (locked, pedal) in self.locked.iter_mut().zip(&mut self.pedal) {
            *locked = slides && *pedal > if *locked { FREES } else { most };
            *pedal = if *locked { pedal.min(SLIDES) } else { *pedal };
        }

        let wide = inputs.brake >= 1.0 && self.park.psi() > EMPTY;
        if sensing && line.psi() > self.park.psi() {
            let oil = self.park.draws(line.psi(), if wide { FILL[1] } else { FILL[0] }, seconds) * seconds;
            self.park.oil += line.take(oil);
        }
        self.park.oil += hand;
        if faults.has(Fault::ParkLeak) {
            self.park.take(0.01 * seconds); // litres a second, estimate
        }
        let want = inputs.brake.clamp(0.0, 1.0);
        if want < self.pulled {
            levels.aux += (self.pulled - want) * LITRES.1;
            self.pulled = want;
        } else if self.pulled < want {
            self.pulled += self.park.take((want - self.pulled) * LITRES.1) / LITRES.1;
        }
        self.heat.dead = [Fault::BrakeProbe1, Fault::BrakeProbe2, Fault::BrakeProbe3, Fault::BrakeProbe4]
            .map(|probe| faults.has(probe));
        // no anti-skid on this system, PDF page 723: a hard pull locks the wheels as pedals without it do
        let pressed = self.pulled * (self.park.psi() / FULL[1]).min(1.0);
        self.dragged = inputs.on_ground && inputs.rolling > SLOW && pressed > if self.dragged { FREES } else { most };
        self.lever = if self.dragged { pressed.min(SLIDES) } else { pressed };
        self.locked = self.locked.map(|locked| locked || self.dragged);
    }

    /// The most that the pressure can brake now, 0 to 1.
    fn limit(&self) -> f64 {
        (self.normal.psi() / FULL[0]).min(1.0)
    }

    /// The most that each pedal can brake now, 0 to 1.
    pub fn limits(&self) -> [f64; 2] {
        let most = if self.withheld { 0.0 } else { self.limit() };
        self.locked.map(|locked| if locked { most.min(SLIDES) } else { most })
    }

    /// Warms and cools them; `out` is how far each main leg is out. A wheel that stands still does not warm its brake.
    pub fn warm(&mut self, inputs: &Inputs, out: [f64; 2], seconds: f64) {
        let turns = |i: usize| inputs.on_ground && !self.locked[i];
        let works = [0, 1].map(|i| if turns(i) { self.pedal[i].max(self.lever) } else { 0.0 });
        let wind = (inputs.airspeed, out.map(|out| out > 0.5));
        self.heat.step(works, inputs.rolling, wind, inputs.outside, seconds);
    }
}
