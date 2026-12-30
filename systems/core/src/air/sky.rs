//! Pressure and altitude, and the flow of air through a hole. Pressures are in pascal, altitudes in feet.

/// Pascal of one pound per square inch.
pub const PSI: f64 = 6894.757;
/// Pascal at sea level in the standard atmosphere.
pub const SEA: f64 = 101_325.0;
/// Kelvin at 0 degrees Celsius.
pub const ZERO: f64 = 273.15;
/// Gas constant of air, joule per kilogram and kelvin.
pub const GAS: f64 = 287.05;

/// The standard atmosphere's pressure at an altitude. The formula of the lower atmosphere, good up to 36,000 ft.
pub fn pressure(feet: f64) -> f64 {
    SEA * (1.0 - 6.875_585_6e-6 * feet).max(0.01).powf(5.255_88)
}

/// The altitude at which the standard atmosphere has this pressure.
pub fn altitude(pascal: f64) -> f64 {
    (1.0 - (pascal.max(1.0) / SEA).powf(1.0 / 5.255_88)) / 6.875_585_6e-6
}

/// Kilograms a second through a hole of so many square metres; less than 0 when the air comes from the other side.
pub fn flow(area: f64, inside: f64, outside: f64, celsius: f64) -> f64 {
    let (high, low, way) = if inside >= outside { (inside, outside, 1.0) } else { (outside, inside, -1.0) };
    // under 0.528 of the pressure the air goes at the speed of sound and no faster: gas dynamics
    let ratio = (low / high.max(1.0)).max(0.528);
    let speed = 7.0 * (ratio.powf(2.0 / 1.4) - ratio.powf(2.4 / 1.4));
    way * area * high / (GAS * (celsius + ZERO)).sqrt() * speed.max(0.0).sqrt()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_atmosphere_is_the_standard_one() {
        assert!((pressure(8000.0) / PSI - 10.92).abs() < 0.01);
        assert!((pressure(31000.0) / PSI - 4.17).abs() < 0.01);
        assert!((altitude(pressure(5325.0)) - 5325.0).abs() < 0.01);
    }

    #[test]
    fn air_goes_to_the_lower_pressure_and_not_faster_than_sound() {
        assert_eq!(flow(0.01, SEA, SEA, 15.0), 0.0);
        assert!(flow(0.01, SEA, 0.9 * SEA, 15.0) > 0.0 && flow(0.01, 0.9 * SEA, SEA, 15.0) < 0.0);
        assert_eq!(flow(0.01, SEA, 0.5 * SEA, 15.0), flow(0.01, SEA, 0.1 * SEA, 15.0));
    }
}
