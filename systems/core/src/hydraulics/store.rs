//! Oil under pressure: an accumulator with the pipes beside it.

/// Gas behind a piston and the pipes that lead to it. Its pressure follows from the oil in it.
#[derive(Debug, Clone)]
pub struct Store {
    /// Litres of oil in it.
    pub oil: f64,
    /// Pressure of the gas while no oil is in, psi.
    gas: f64,
    /// Litres that the gas has then.
    room: f64,
    /// Litres that the pipes take for each psi.
    pipes: f64,
}

impl Store {
    /// An empty one.
    pub const fn new(gas: f64, room: f64, pipes: f64) -> Self {
        Store { oil: 0.0, gas, room, pipes }
    }

    /// The same one with as much oil as this pressure puts in.
    pub fn at(mut self, psi: f64) -> Self {
        self.oil = self.holds(psi);
        self
    }

    /// Litres in it at a pressure. The gas keeps its temperature: Boyle's law.
    pub fn holds(&self, psi: f64) -> f64 {
        self.pipes * psi + if psi > self.gas { self.room * (1.0 - self.gas / psi) } else { 0.0 }
    }

    /// Its pressure now, psi.
    pub fn psi(&self) -> f64 {
        if self.oil <= self.pipes * self.gas {
            return self.oil / self.pipes;
        }
        // from holds(): pipes p^2 + (room - oil) p - room gas = 0
        let half = (self.room - self.oil) / 2.0;
        ((half * half + self.pipes * self.room * self.gas).sqrt() - half) / self.pipes
    }

    /// Takes oil out, as much as there is, and says how much it was.
    pub fn take(&mut self, litres: f64) -> f64 {
        let taken = litres.clamp(0.0, self.oil);
        self.oil -= taken;
        taken
    }

    /// Litres a second that come in from `psi` through a hole that lets `width` litres a second through for each root
    /// of a psi. No more than makes the pressures equal within `seconds`; less than 0 when it flows back.
    pub fn draws(&self, psi: f64, width: f64, seconds: f64) -> f64 {
        let (now, missing) = (self.psi(), (self.holds(psi) - self.oil) / seconds);
        let flow = width * (psi - now).abs().sqrt();
        if psi > now { flow.min(missing) } else { (-flow).max(missing) }
    }
}
