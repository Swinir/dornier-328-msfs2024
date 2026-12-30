//! What the probe does in each picture while it steers, and what it tells.
use super::*;

impl Probe {
    /// Moves the references towards the targets, as fast as our guidance will, and hands them over.
    pub(super) fn steer(&mut self, vars: &mut impl Vars, now: [f64; 2], seconds: f64) {
        for (i, limit) in [limits::PITCH, limits::BANK].into_iter().enumerate() {
            let target = vars.own_value(self.orders[PITCH + i]).clamp(-limit, limit);
            if (target - self.watches[i].target()).abs() > 0.01 {
                self.watches[i].ask(now[i], target);
            }
            self.watches[i].see(now[i], seconds);
            let rate = if i == 0 { limits::PITCH_RATE } else { limits::roll_rate(self.asks[1]) };
            self.asks[i] = limits::toward(self.asks[i], target, rate * seconds);
        }
        let turned = |one: usize| if vars.own_value(self.orders[one]) > 0.5 { 1.0 } else { -1.0 };
        let [pitch, bank] = [self.asks[0] * turned(TURN_PITCH), self.asks[1] * turned(TURN_BANK)];
        if self.way == VARIABLES || self.way == MANAGED {
            for hold in [PITCH_HOLD, BANK_HOLD] {
                if self.see(vars, hold) < 0.5 {
                    self.set(vars, hold, 1.0);
                }
            }
        }
        if self.way == EVENT {
            let share = (pitch / limits::PITCH * WHOLE).round() as i32;
            if self.sent != Some(share) {
                vars.event("AP_PITCH_REF_SET", &[share]);
                self.sent = Some(share);
            }
        } else {
            self.set(vars, PITCH_REF, pitch);
        }
        self.set(vars, BANK_REF, bank);
        let trim = vars.own_value(self.orders[TRIM]);
        if (trim - self.trim[1]).abs() > 0.001 {
            self.trim[1] = trim;
            self.set(vars, TRIM_IS, self.trim[0] + trim);
        }
    }

    /// Counts the pictures of each second. The slowest second counts from the start of a try.
    pub(super) fn count(&mut self, seconds: f64) {
        let (gone, pictures, last, slowest) = &mut self.pictures;
        (*gone, *pictures) = (*gone + seconds, *pictures + 1);
        if *gone >= 1.0 {
            *last = f64::from(*pictures) / *gone;
            *slowest = if self.way == 0 || *slowest == 0.0 { *last } else { slowest.min(*last) };
            (*gone, *pictures) = (0.0, 0);
        }
    }

    pub(super) fn tell(&self, vars: &mut impl Vars) {
        let ([p, b], away) = (&self.watches, self.see(vars, TRIM_IS) - self.trim[0] - self.trim[1]);
        let ([p0, p1, p2, p3], [b0, b1, b2, b3]) = (p.results(), b.results());
        let rest = [f64::from(self.end as u8), f64::from(self.others), if self.way == 0 { 0.0 } else { away }];
        let last = [self.pictures.2, self.pictures.3, self.asks[0], self.asks[1]];
        let all = [p0, p1, p2, p3, b0, b1, b2, b3].into_iter().chain(rest).chain(last);
        for (&own, value) in self.results.iter().zip(all) {
            vars.set_own(own, value);
        }
    }
}
