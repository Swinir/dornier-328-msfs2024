//! The drills of the quick reference handbook, a file for each chapter: something fails, the crew sees it, does the steps
//! with the switches, and it is cured or safe. They go through the whole module. What the screens make of the results is
//! tested in `avionics/`.
use crate::tests::Scene;

mod air;
mod controls;
mod electric;
mod engine;
mod fire;
mod fuel;
mod hydraulic;
mod ice;

/// A flight in which a drill is done. The names are those of our variables without `DO328_`; one with a space is the
/// simulator's.
struct Flight(Scene);

impl Flight {
    /// In cruise, all quiet, every switch where it belongs.
    fn cruise() -> Self {
        let scene = Scene::cruise().start().run(30.0);
        Flight(scene).set("HYD_VALVE", 1.0).set("START_SELECTOR_LH", 1.0).set("START_SELECTOR_RH", 1.0).wait(5.0)
    }

    /// A part breaks, and no switch mends it.
    fn breaks(self, name: &str) -> Self {
        self.set(&format!("FAIL_{name}"), 1.0).wait(5.0)
    }

    /// A part fails until it is reset.
    fn trips(self, name: &str) -> Self {
        self.set(&format!("FAIL_{name}"), 2.0).wait(5.0)
    }

    /// A step of the drill.
    fn set(self, name: &str, value: f64) -> Self {
        let change = [(name, value)];
        Flight(if name.contains(' ') { self.0.give(&change) } else { self.0.set(&change) }).wait(0.5)
    }

    fn wait(self, seconds: f64) -> Self {
        Flight(self.0.run(seconds))
    }

    fn value(&self, name: &str) -> f64 {
        self.0.own(name)
    }

    /// The crew looks: these are lit, or on.
    #[track_caller]
    fn lit(self, names: &[&str]) -> Self {
        let dark: Vec<_> = names.iter().filter(|name| self.value(name) < 0.5).collect();
        assert!(dark.is_empty(), "dark: {dark:?}");
        self
    }

    /// These are dark, or off.
    #[track_caller]
    fn dark(self, names: &[&str]) -> Self {
        let lit: Vec<_> = names.iter().filter(|name| self.value(name) > 0.5).collect();
        assert!(lit.is_empty(), "lit: {lit:?}");
        self
    }

    #[track_caller]
    fn above(self, name: &str, least: f64) -> Self {
        assert!(self.value(name) > least, "{name}: {}", self.value(name));
        self
    }

    #[track_caller]
    fn below(self, name: &str, most: f64) -> Self {
        assert!(self.value(name) < most, "{name}: {}", self.value(name));
        self
    }
}
