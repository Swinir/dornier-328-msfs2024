//! The electricity that the hydraulics and their users get, by the breakers of the operating manual volume 2, PDF pages
//! 288 to 296.
use crate::electrics::breakers::Pulled;
use crate::electrics::{Bus, Electrics};

/// Volts under which a bus of alternating current has failed: AOM volume 2, PDF page 240.
const ALTERNATING: f64 = 98.0;

/// What has power.
#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct Supply {
    /// The main pump: AC bus 1, or bus 2 when that one fails. AOM volume 2, PDF page 409.
    pub main: bool,
    /// The hydraulic sub-bus: the standby pump and the priority valve. That the sub-bus carries the pump's motor too is
    /// an estimate.
    pub control: bool,
    /// The standby pump's order at AUTO, D9.
    pub auto: bool,
    /// At MAN, D7.
    pub manual: bool,
    /// The flap control unit, B14.
    pub flaps: bool,
    /// The coils of the gear's selector valve, C11 and C10.
    pub extend: bool,
    /// See [`Supply::extend`].
    pub retract: bool,
    /// Nose wheel steering, C4.
    pub steering: bool,
    /// The two feeds of the anti-skid system: C3 and W3.
    pub skid: [bool; 2],
    /// The gauges of the main and of the brakes' pressure: D11 and C2.
    pub gauges: [bool; 2],
    /// The proximity switches of the reservoirs: A and B in the main one, C in the auxiliary one.
    pub proxi: [bool; 3],
    /// The proximity switch unit, which lives as long as one of the breakers PROXI A to D has power. That D, V8, is only
    /// for the unit is an estimate.
    pub unit: bool,
}

impl Supply {
    /// What the electrics give now.
    pub fn of(electrics: &Electrics, pulled: &Pulled) -> Self {
        let on = |bus: Bus, breaker: &str| electrics.live(bus) && !pulled.has(breaker);
        let control = electrics.live(Bus::Hydraulic);
        let proxi = [on(Bus::Essential, "E21"), on(Bus::Bus2, "V7"), on(Bus::Essential, "E22")];
        Supply {
            main: electrics.ac.buses.iter().any(|&volts| volts > ALTERNATING),
            control,
            auto: control && on(Bus::Essential, "D9"),
            manual: control && on(Bus::Bus1, "D7"),
            flaps: on(Bus::Essential, "B14"),
            extend: on(Bus::Essential, "C11"),
            retract: on(Bus::Essential, "C10"),
            steering: on(Bus::Bus1, "C4"),
            skid: [on(Bus::Bus1, "C3"), on(Bus::Bus2, "W3")],
            gauges: [on(Bus::Essential, "D11"), on(Bus::Bus1, "C2")],
            proxi,
            unit: proxi.contains(&true) || on(Bus::Bus2, "V8"),
        }
    }
}
