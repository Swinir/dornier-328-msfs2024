//! The systems of the aircraft: electrics, fuel, hydraulics, air, flight guidance and what depends on them.
//!
//! Nothing here knows the simulator. The same inputs always give the same results.
pub mod air;
pub mod apu;
pub mod audio;
pub mod cabin_lights;
pub mod calls;
pub mod clock;
pub mod controls;
pub mod electrics;
pub mod engines;
pub mod faults;
pub mod fire;
pub mod fuel;
pub mod ground_proximity;
pub mod guidance;
pub mod hydraulics;
pub mod ice;
pub mod network;
pub mod oxygen;
pub mod power;
pub mod probes;
pub mod radar;
pub mod radios;
pub mod smoke;
pub mod traffic;
pub mod trim_test;
pub mod warnings;
