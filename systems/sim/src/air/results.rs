//! What air, ice protection and oxygen tell the screens, the lamps and the other systems: `L:DO328_...` without that
//! beginning, and its value. A sign is 0 or 1.
use do328_core::ice::boots::Boot;

use super::Found;
use crate::reads::SIDES;

fn sign(there: bool) -> f64 {
    f64::from(u8::from(there))
}

/// 0 nothing, 1 it works, 2 it has failed.
fn part(works: bool, failed: bool) -> f64 {
    if failed { 2.0 } else { sign(works) }
}

/// All of them, always in the same order.
pub fn results(now: &Found) -> Vec<(String, f64)> {
    let mut all = Vec::with_capacity(100);
    air(now, &mut all);
    ice(now, &mut all);
    let (oxygen, weak) = (&now.oxygen, now.oxygen.weak());
    all.extend([
        ("OXY_PERCENT".into(), oxygen.percent()),
        ("OXY_PAX_FLOW".into(), sign(oxygen.flows)),
        ("OXY_MASKS_OUT".into(), sign(oxygen.fallen)),
        ("OXY_CREW_LOW".into(), sign(weak[0])),
        ("OXY_PAX_LOW".into(), sign(weak[1])),
        ("OXY_QTY_LOW".into(), sign(oxygen.little() && !now.gauge_failed)),
        ("OXY_QTY_FAIL".into(), sign(now.gauge_failed)),
        // the lamp's name: the cell OXYGEN of the panel with its only word
        ("WARN_OXYGEN_OXYGEN".into(), sign(weak[0] || weak[1])),
    ]);
    all
}

fn air(now: &Found, all: &mut Vec<(String, f64)>) {
    let (bleed, packs, cabin) = (&now.air.bleed, &now.air.packs, &now.air.cabin);
    let (control, backup) = (&now.air.control, &now.air.backup);
    for (i, side) in SIDES.into_iter().enumerate() {
        let pack = &packs.packs[i];
        all.extend([
            (format!("BLEED_{side}_PSI"), bleed.ducts[i].pressure),
            (format!("BLEED_{side}_HEAT"), bleed.ducts[i].heat),
            (format!("BLEED_{side}_FLOW"), bleed.taken[i]),
            (format!("BLEED_{side}_LEAK"), sign(bleed.leak[i])),
            (format!("BLEED_{side}_OVHT"), sign(bleed.overheat[i])),
            (format!("BLEED_{side}_OVPRSS"), sign(bleed.overpressure[i])),
            (format!("BLEED_{side}_HP"), part(bleed.high[i].open(), bleed.high[i].failed())),
            (format!("BLEED_{side}_MAIN"), part(bleed.main[i].open(), bleed.main[i].failed())),
            (format!("PACK_{side}_OPEN"), sign(pack.valve.open())),
            (format!("PACK_{side}_FLOW"), pack.flow),
            (format!("PACK_{side}_OVHT"), sign(pack.overheat)),
            (format!("PACK_{side}_NO_APU"), sign(pack.starved)),
            (format!("PACK_{side}_FAN_FAIL"), sign(pack.fan_failed)),
            (format!("PACK_{side}_HEAT"), pack.compressor),
        ]);
    }
    all.extend([
        ("BLEED_CROSS".into(), part(bleed.cross.open(), bleed.cross.failed())),
        ("REC_FAN_FAIL".into(), sign(packs.mixing_failed[0] || packs.mixing_failed[1])),
        // the words in the buttons of the fans
        ("AIR_EFIS_FAN_FAIL".into(), sign(packs.cooling_failed[0])),
        ("AIR_AVIONIC_FAN_FAIL".into(), sign(packs.cooling_failed[1])),
        // for the tablet: the APU's air is in the ducts, the recirculation fans that run, the air from the packs
        ("BLEED_APU".into(), sign(bleed.apu)),
        ("BLEED_APU_FLOW".into(), bleed.apu_taken),
        ("BLEED_APU_VALVE".into(), part(bleed.apu_valve.open(), bleed.apu_valve.failed())),
        // for the messages of the screens
        ("BLEED_APU_LEAK".into(), sign(bleed.apu_leak)),
        ("BLEED_APU_OPEN".into(), sign(bleed.apu_open)),
        ("FAN_REAR_RUNS".into(), sign(packs.mixing[0])),
        ("FAN_FRONT_RUNS".into(), sign(packs.mixing[1])),
        ("CABIN_SUPPLY_TEMP".into(), now.air.rooms.supply[0]),
        ("COCKPIT_SUPPLY_TEMP".into(), now.air.rooms.supply[1]),
        ("CABIN_TEMP".into(), now.air.rooms.heat[0]),
        ("COCKPIT_TEMP".into(), now.air.rooms.heat[1]),
        // a dead controller leaves the backup sensor to tell the altitude: estimate
        ("CABIN_ALT".into(), if control.works { cabin.altitude() } else { backup.told[0] }),
        ("CABIN_RATE".into(), if control.works { cabin.rate } else { backup.told[1] }),
        ("CABIN_PSI".into(), cabin.difference),
        // for the tablet: the true height, where the one above is what a sensor without power says
        ("CABIN_HEIGHT".into(), cabin.altitude()),
        ("OUTFLOW_REAR".into(), cabin.valves[0] * 100.0),
        ("OUTFLOW_FRONT".into(), cabin.valves[1] * 100.0),
        ("CPCS_AUTO_FAIL".into(), sign(!control.works)),
        ("CPCS_MISCOMPARE".into(), sign(backup.differs)),
        ("WARN_CAB_ALT_CAB_ALT".into(), sign(backup.warns)),
    ]);
}

fn ice(now: &Found, all: &mut Vec<(String, f64)>) {
    let (ice, heaters, boots) = (&now.ice, &now.ice.heaters, &now.ice.boots);
    let filled = |boot: &Boot| part(boot.full(), boot.failed);
    all.extend(boots.sections.iter().enumerate().map(|(i, boot)| (format!("ICE_BOOT_{}", i + 1), filled(boot))));
    for (i, side) in SIDES.into_iter().enumerate() {
        all.extend([
            (format!("ICE_BOOT_INTAKE_{side}"), part(boots.intakes[i].full(), ice.intake_failed(i))),
            (format!("ICE_AIR_{side}_PSI"), boots.supply[i]),
            (format!("ICE_AIR_{side}_LOW"), sign(ice.weak[i])),
            (format!("ICE_AIR_{side}_SENS_FAIL"), sign(ice.blind[i])),
            (format!("ICE_PROP_{side}_BLADES"), f64::from(heaters.blades[i])),
            (format!("ICE_PROP_{side}_FAIL"), sign(heaters.propeller_failed[i])),
            (format!("ICE_HORNS_{side}_FAIL"), sign(heaters.horn_failed[i])),
            // a button warms the pane in front of it and the side window across
            (format!("ICE_WINDSHIELD_{side}_FAIL"), sign(heaters.front_failed[i] || heaters.side_failed[1 - i])),
            (format!("ICE_PANE_FRONT_{side}"), part(heaters.front[i], heaters.front_failed[i])),
            (format!("ICE_PANE_SIDE_{side}"), part(heaters.side[i], heaters.side_failed[i])),
            (format!("ICE_PITOT_{side}_FAIL"), sign(heaters.pitot_failed[i])),
            (format!("ICE_PROBES_{side}_FAIL"), sign(heaters.pitot_failed[i] || heaters.vane_failed[i])),
        ]);
    }
    all.extend([
        ("ICE_AIRFOIL_FAIL".into(), sign(ice.airfoil_failed())),
        ("ICE_PITOT_STBY_FAIL".into(), sign(heaters.pitot_failed[2])),
        ("ICE_TAT_FAIL".into(), sign(heaters.thermometer_failed)),
        ("ICE_PROBE_STBY_FAIL".into(), sign(heaters.pitot_failed[2] || heaters.thermometer_failed)),
        // the words in the button of the detector
        ("ICE_DETECTOR_TEST_ICE".into(), sign(ice.detector.ice)),
        ("ICE_DETECTOR_TEST_FAIL".into(), sign(ice.detector.failed)),
    ]);
}
