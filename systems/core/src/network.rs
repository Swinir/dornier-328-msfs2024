//! Solves a direct current circuit: buses, the links between them, what feeds them and what they feed.
//!
//! Every part is a straight line between volts and amperes, or one of two: a battery gives below one voltage and takes
//! above another, a diode lets current through one way. The solver guesses which line each part is on, solves the
//! circuit, and repeats until the guess holds.

/// Keeps a bus that nothing is connected to at 0 V.
const LEAK: f64 = 1e-6;
const PASSES: usize = 30;

/// Something with a voltage of its own on a bus: a generator, a battery, a motor.
#[derive(Debug, Clone, Copy)]
pub struct Source {
    /// The bus.
    pub at: usize,
    /// It gives current while the bus is below this many volts.
    pub give: f64,
    /// It takes current while the bus is above this many volts.
    pub take: f64,
    /// Amperes for each volt of difference.
    pub conductance: f64,
    /// The most amperes it gives.
    pub most: f64,
}

#[derive(Debug, Clone, Copy)]
struct Link {
    from: usize,
    to: usize,
    conductance: f64,
    one_way: bool,
}

#[derive(Debug, Clone, Copy, PartialEq)]
enum State {
    Giving,
    Limited,
    Idle,
    Taking,
}

/// A circuit with `N` buses, built anew for each step.
#[derive(Debug, Clone)]
pub struct Network<const N: usize> {
    loads: [f64; N],
    links: Vec<Link>,
    sources: Vec<Source>,
}

/// The circuit's state.
#[derive(Debug, Clone)]
pub struct Solved<const N: usize> {
    /// The voltage of each bus.
    pub volts: [f64; N],
    /// The amperes through each link, in the order they were added, from the first bus to the second.
    pub links: Vec<f64>,
    /// The amperes each source gives, in the order they were added. Less than 0: it takes them.
    pub sources: Vec<f64>,
    /// The amperes that the loads of each bus take.
    pub loads: [f64; N],
}

impl<const N: usize> Default for Network<N> {
    fn default() -> Self {
        Network { loads: [LEAK; N], links: Vec::new(), sources: Vec::new() }
    }
}

impl<const N: usize> Network<N> {
    /// Adds what takes `amps` at `volts` and less at less.
    pub fn load(&mut self, at: usize, amps: f64, volts: f64) {
        self.loads[at] += amps / volts;
    }

    /// Joins two buses and returns the number of the link.
    pub fn link(&mut self, from: usize, to: usize, ohms: f64) -> usize {
        self.links.push(Link { from, to, conductance: 1.0 / ohms, one_way: false });
        self.links.len() - 1
    }

    /// Joins two buses with a diode.
    pub fn diode(&mut self, from: usize, to: usize, ohms: f64) {
        self.links.push(Link { from, to, conductance: 1.0 / ohms, one_way: true });
    }

    /// Adds a source and returns its number.
    pub fn source(&mut self, source: Source) -> usize {
        self.sources.push(source);
        self.sources.len() - 1
    }

    /// Finds the voltages and currents.
    pub fn solve(&self) -> Solved<N> {
        let mut states = vec![State::Giving; self.sources.len()];
        let mut open = vec![true; self.links.len()];
        let mut volts = [0.0; N];
        for _ in 0..PASSES {
            volts = self.pass(&states, &open);
            let next =
                self.sources.iter().zip(&states).map(|(source, state)| match (state, source.state(volts[source.at])) {
                    // one that gave its most into too little: its own voltage is the next guess, not nothing
                    (State::Limited, State::Idle | State::Taking) => State::Giving,
                    (_, next) => next,
                });
            let next: Vec<_> = next.collect();
            let ways: Vec<_> =
                self.links.iter().map(|link| !link.one_way || volts[link.from] > volts[link.to]).collect();
            if next == states && ways == open {
                break;
            }
            (states, open) = (next, ways);
        }
        let links = self
            .links
            .iter()
            .zip(&open)
            .map(|(link, &open)| if open { (volts[link.from] - volts[link.to]) * link.conductance } else { 0.0 });
        let sources = self.sources.iter().map(|source| source.amps(volts[source.at]));
        let loads = std::array::from_fn(|bus| self.loads[bus] * volts[bus]);
        Solved { links: links.collect(), sources: sources.collect(), loads, volts }
    }

    /// The voltages if every part is on the given line: Kirchhoff's current law for each bus, by elimination.
    fn pass(&self, states: &[State], open: &[bool]) -> [f64; N] {
        let (mut matrix, mut right) = ([[0.0; N]; N], [0.0; N]);
        for (bus, load) in self.loads.iter().enumerate() {
            matrix[bus][bus] = *load;
        }
        for (link, _) in self.links.iter().zip(open).filter(|(_, open)| **open) {
            matrix[link.from][link.from] += link.conductance;
            matrix[link.to][link.to] += link.conductance;
            matrix[link.from][link.to] -= link.conductance;
            matrix[link.to][link.from] -= link.conductance;
        }
        for (source, state) in self.sources.iter().zip(states) {
            let volts = match state {
                State::Giving => source.give,
                State::Taking => source.take,
                State::Limited => {
                    right[source.at] += source.most;
                    continue;
                }
                State::Idle => continue,
            };
            if volts.is_finite() {
                matrix[source.at][source.at] += source.conductance;
                right[source.at] += volts * source.conductance;
            }
        }
        for pivot in 0..N {
            let (above, below) = matrix.split_at_mut(pivot + 1);
            for (row, line) in below.iter_mut().enumerate() {
                let part = line[pivot] / above[pivot][pivot];
                if part != 0.0 {
                    line.iter_mut().zip(&above[pivot]).for_each(|(value, upper)| *value -= part * upper);
                    right[pivot + 1 + row] -= part * right[pivot];
                }
            }
        }
        let mut volts = [0.0; N];
        for row in (0..N).rev() {
            let known: f64 = (row + 1..N).map(|column| matrix[row][column] * volts[column]).sum();
            volts[row] = (right[row] - known) / matrix[row][row];
        }
        volts
    }
}

impl Source {
    /// One that only gives.
    pub fn giving(at: usize, give: f64, ohms: f64, most: f64) -> Self {
        Source { at, give, take: f64::INFINITY, conductance: 1.0 / ohms, most }
    }

    fn state(&self, volts: f64) -> State {
        match (self.give - volts) * self.conductance {
            amps if amps > self.most => State::Limited,
            amps if amps > 0.0 => State::Giving,
            _ if volts > self.take => State::Taking,
            _ => State::Idle,
        }
    }

    fn amps(&self, volts: f64) -> f64 {
        match self.state(volts) {
            State::Giving => (self.give - volts) * self.conductance,
            State::Limited => self.most,
            State::Idle => 0.0,
            State::Taking => (self.take - volts) * self.conductance,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const GENERATOR: Source = Source { at: 0, give: 28.0, take: f64::INFINITY, conductance: 100.0, most: 400.0 };
    const BATTERY: Source = Source { at: 1, give: 24.0, take: 26.0, conductance: 50.0, most: f64::INFINITY };

    fn near(one: f64, other: f64) {
        assert!((one - other).abs() < 1e-3, "{one} is not {other}");
    }

    #[test]
    fn a_source_drops_under_load() {
        let mut net = Network::<1>::default();
        net.source(GENERATOR);
        net.load(0, 100.0, 27.0);
        let now = net.solve();
        near(now.volts[0], 27.0);
        near(now.sources[0], 100.0);
    }

    /// The first guess has the batteries take so much that the generator seems to be at its limit.
    #[test]
    fn a_small_generator_finds_its_place_between_two_batteries() {
        let mut net = Network::<1>::default();
        net.source(Source { at: 0, give: 28.5, take: f64::INFINITY, conductance: 1000.0, most: 600.0 });
        (0..2).for_each(|_| _ = net.source(Source { at: 0, give: 25.8, take: 28.5, conductance: 83.0, ..BATTERY }));
        net.load(0, 200.0, 28.0);
        let now = net.solve();
        assert!((28.2..28.5).contains(&now.volts[0]), "{}", now.volts[0]);
        near(now.sources.iter().sum(), now.loads[0]);
    }

    #[test]
    fn currents_add_up_at_each_bus() {
        let mut net = Network::<2>::default();
        net.source(GENERATOR);
        net.source(BATTERY);
        net.link(0, 1, 0.01);
        net.load(0, 60.0, 28.0);
        net.load(1, 30.0, 28.0);
        let now = net.solve();
        assert!(now.sources[1] < 0.0, "the battery is charged");
        near(now.sources[0], now.links[0] + now.volts[0] * 60.0 / 28.0);
        near(now.links[0] + now.sources[1], now.volts[1] * 30.0 / 28.0);
        near(now.loads[1], now.volts[1] * 30.0 / 28.0);
    }

    #[test]
    fn a_generator_gives_no_more_than_it_can() {
        let mut net = Network::<1>::default();
        net.source(GENERATOR);
        net.load(0, 2800.0, 28.0);
        let now = net.solve();
        near(now.sources[0], 400.0);
        near(now.volts[0], 4.0);
    }

    #[test]
    fn a_diode_lets_nothing_back() {
        let mut net = Network::<2>::default();
        net.source(BATTERY);
        net.diode(0, 1, 0.01);
        net.load(0, 10.0, 28.0);
        near(net.solve().volts[0], 0.0);
        net.source(GENERATOR);
        assert!(net.solve().volts[1] > 26.0);
    }

    #[test]
    fn a_bus_without_a_source_is_dead() {
        let now = Network::<3>::default().solve();
        assert_eq!(now.volts, [0.0; 3]);
    }
}
