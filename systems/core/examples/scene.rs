//! Prints the electrics over time through a scene: from cold and dark to one lost generator.
//! Run in systems/: cargo run --example scene
use do328_core::clock::STEP;
use do328_core::electrics::{Bus, Electrics, Inputs};
use do328_core::faults::{Fault, Faults};

fn main() {
    let (mut now, mut faults) = (Electrics::default(), Faults::default());
    let mut inputs = Inputs {
        generator: [true; 2],
        extra: [true; 2],
        alternator: [true; 2],
        inverter: [true; 2],
        on_ground: true,
        outside: 15.0,
        ..Default::default()
    };
    println!("{:>5}  {:<22} main1 main2   ess  non1  non2 | gen1 gen2 | bat1 bat2 A | charge", "s", "");
    let mut words = "cold and dark";
    for second in 0..=180 {
        match second {
            10 => (words, inputs.battery) = ("batteries on", [true; 2]),
            20 => (words, inputs.start[0]) = ("start left", true),
            60 => (words, inputs.start[1]) = ("start right", true),
            100 => (words, inputs.on_ground) = ("flying", false),
            120 => {
                words = "left generator lost";
                faults.set(Fault::Generator1, true);
            }
            140 => (words, inputs.tie) = ("tie closed", true),
            _ => {}
        }
        for i in [0, 1] {
            // an engine that is turned comes up to its idle; the speeds are made up
            let goal = if inputs.start[i] { 70.0 } else { 0.0 };
            inputs.speed[i] += (goal - inputs.speed[i]) * 0.08;
            inputs.propeller[i] = if inputs.speed[i] > 60.0 { 70.0 } else { 0.0 };
        }
        for _ in 0..(1.0 / STEP) as u32 {
            now.step(&inputs, faults, STEP);
        }
        if second % 10 == 0 || (20..26).contains(&second) {
            let volts = [Bus::Main1, Bus::Main2, Bus::Essential, Bus::Extra1, Bus::Extra2].map(|bus| now.at(bus));
            let [a, b, c, d, e] = volts;
            println!(
                "{second:>5}  {words:<22} {a:5.1} {b:5.1} {c:5.1} {d:5.1} {e:5.1} | {:4.0} {:4.0} | {:4.0} {:4.0}   | {:3.0} %",
                now.generators[0].amps,
                now.generators[1].amps,
                now.amps[0],
                now.amps[1],
                now.batteries[0].charge * 100.0
            );
        }
    }
}
