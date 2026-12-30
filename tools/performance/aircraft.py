"""The aircraft as flight_model.cfg and engines.cfg describe it: lift, drag, power, thrust and fuel flow.

    aircraft = Aircraft(cfg.read(flight_model), cfg.read(engines), assumptions)

Every number comes from the two files. A key that is not there has the default that the SDK's pages give:
https://docs.flightsimulator.com/msfs2024/retail/content-configuration/cfg-files/engines.cfg/ and flight_model.cfg/.
What neither file nor page gives is an assumption, from data/performance-targets.json. SI units come out.
"""
import functools
import math

from . import air

FT_LB = 1.3558179483  # Nm
SLUG_FT3 = 515.378819  # kg/m3
HP = 745.699872  # W
# The SDK's default density_on_torque_table: density in slug/ft3 : part of the torque.
TORQUE_BY_DENSITY = [(0.000225, 0), (0.000587, 0.8), (0.000739, 0.83), (0.000891, 0.89), (0.001144, 0.93),
                     (0.001268, 0.970), (0.001496, 1), (0.001756, 1.025), (0.002049, 1.050), (0.002377, 1)]
PSFC = 0.55  # lb/hp/h, the SDK's default of PowerSpecificFuelConsumption


def along(table, x):
    """The value of a curve at x: straight between its points, level beyond its ends."""
    if x <= table[0][0]:
        return table[0][1]
    for (x0, y0), (x1, y1) in zip(table, table[1:]):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return table[-1][1]


def bisect(rises, low, high, steps=60):
    """Where a function that rises from low to high is zero."""
    for _ in range(steps):
        middle = (low + high) / 2
        low, high = (low, middle) if rises(middle) > 0 else (middle, high)
    return (low + high) / 2


class Aircraft:
    def __init__(self, flight, engines, assumed):
        self.flight, self.engines, self.assumed = flight, engines, assumed
        if self.engine("PROPELLER", "prop_uselegacytables", 0):
            raise ValueError("%s sets prop_uselegacytables: this check does not read the propeller's tables yet"
                             % engines.name)
        self.area = self.need("AIRPLANE_GEOMETRY", "wing_area") * air.FT ** 2
        self.ratio = (self.need("AIRPLANE_GEOMETRY", "wing_span") * air.FT) ** 2 / self.area
        self.lift_table = flight.table("AERODYNAMICS", "lift_coef_aoa_table")
        self.mach_drag = flight.table("AERODYNAMICS", "drag_coef_zero_lift_mach_tab") or [(0, 0)]
        self.count = len(engines.numbered("GENERALENGINEDATA", "Engine"))
        self.diameter = self.need("PROPELLER", "propeller_diameter", engines) * air.FT
        self.disc = math.pi * self.diameter ** 2 / 4

    @functools.cache
    def need(self, section, key, config=None):
        """A number that must be there."""
        config = config or self.flight
        found = config.number(section, key)
        if found is None:
            raise ValueError("%s: [%s] has no %s" % (config.name, section, key))
        return found

    @functools.cache
    def tuned(self, key):
        """One of the scalars of [FLIGHT_TUNING]: 1 when it is not there."""
        found = self.flight.number("FLIGHT_TUNING", key)
        return 1 if found is None else found

    @functools.cache
    def engine(self, section, key, default):
        found = self.engines.number(section, key)
        return default if found is None else found

    @functools.cache
    def curve(self, section, key):
        """A table of engines.cfg, or [] when it is not there."""
        return self.engines.table(section, key)

    # lift and drag

    @functools.cache
    def flaps(self, angle, what):
        """How much of the flaps' full `what` (lift or drag) acts at this angle in deg, by the SDK's formula."""
        total = 0
        for _, section in self.flight.numbered_sections("FLAPS"):
            scalar = self.flight.number(section.name, what + "_scalar")
            positions = [[float(item) for item in text.split(",")[:4]]
                         for _, text in self.flight.numbered(section.name, "flaps-position")]
            at = next((position for position in positions if position[0] == angle), None)
            if at is None:
                raise ValueError("%s: [%s] has no position of %g deg" % (self.flight.name, section.name, angle))
            total += (1 if scalar is None else scalar) * math.radians(angle) * at[{"drag": 2, "lift": 3}[what]]
        return total

    def lift_at(self, angle, flaps=0):
        """Lift coefficient at an angle of attack in rad."""
        return (along(self.lift_table, angle) * self.tuned("cruise_lift_scalar")
                + self.need("AERODYNAMICS", "lift_coef_flaps") * self.flaps(flaps, "lift"))

    def most_lift(self, flaps=0):
        return max(self.lift_at(angle, flaps) for angle, _ in self.lift_table)

    def drag_at(self, lift, mach=0.0, flaps=0, gear=False):
        """Drag coefficient for a lift coefficient: CD0 + K (CL - CL0)^2, as the SDK's page says the sim aims at."""
        share = self.flaps(flaps, "drag")
        def between(clean, full):
            return clean + (full - clean) * min(1, share)
        induced = between(self.tuned("induced_drag_scalar"), self.tuned("flap_induced_drag_scalar"))
        least = between(self.need("AERODYNAMICS", "lift_coef_at_drag_zero"),
                        self.need("AERODYNAMICS", "lift_coef_at_drag_zero_flaps"))
        oswald = self.need("AIRPLANE_GEOMETRY", "oswald_efficiency_factor")
        return (self.need("AERODYNAMICS", "drag_coef_zero_lift") * self.tuned("parasite_drag_scalar")
                + along(self.mach_drag, mach) + self.need("AERODYNAMICS", "drag_coef_flaps") * share
                + (self.need("AERODYNAMICS", "drag_coef_gear") if gear else 0)
                + induced * (lift - least) ** 2 / (math.pi * self.ratio * oswald))

    # the engines, each one of them

    def torque(self, height, rpm):
        """Nm at the propeller shaft with the power lever fully forward, by the SDK's formula for turboprops."""
        section = "TURBINEENGINEDATA"
        by_density = self.curve(section, "density_on_torque_table") or TORQUE_BY_DENSITY
        by_rpm = self.curve(section, "RPM_on_TP_torque_table") or [(1, 1)]
        by_n1 = self.curve("TURBOPROP_ENGINE", "n1_to_shaft_torque_table")
        full = (self.need("TURBOPROP_ENGINE", "maximum_torque", self.engines)
                * self.engine("TURBOPROP_ENGINE", "power_scalar", 1))
        turned = (full * along(by_n1, self.engine(section, "high_n1", 100))
                  * along(by_density, air.density(height) / SLUG_FT3) * along(by_rpm, rpm))
        return FT_LB * min(turned, self.engine("TURBOPROP_ENGINE", "torque_automatic_limit", math.inf))

    def power(self, height, rpm, most=1.0):
        """Shaft power in W, with the crew holding the torque at or under `most` of the file's 100 %."""
        full = FT_LB * self.need("TURBOPROP_ENGINE", "maximum_torque", self.engines)
        return min(self.torque(height, rpm), most * full) * rpm * 2 * math.pi / 60

    def blades(self, speed, rpm):
        """The part of the power that the blades do not lose. See the assumptions."""
        advance = speed / (rpm / 60 * self.diameter)
        return along([(0, self.assumed["blades_static"]),
                      (self.assumed["blades_best_from"], self.assumed["blades_best"])], advance)

    def thrust(self, power, speed, height, rpm):
        """N from this shaft power: the ideal propeller of momentum theory with the blades' losses taken off."""
        used, mass = power * self.blades(speed, rpm), 2 * air.density(height) * self.disc
        # thrust = mass (speed + added) added, and used power = thrust (speed + added): by Newton's method, from above
        added = (used / mass) ** (1 / 3)
        for _ in range(8 if used else 0):
            through = speed + added
            added -= (through ** 2 * added - used / mass) / (through * (through + 2 * added))
        return self.engine("PROPELLER", "thrust_scalar", 1) * mass * (speed + added) * added

    def fuel_flow(self, power, height):
        """kg/h for this shaft power."""
        section = "TURBINEENGINEDATA"
        by_density = self.curve(section, "density_on_FF_table") or [(1, 1)]
        rate = self.assumed["psfc"]
        if self.engine(section, "use_old_fuelflow_simvar", 0):
            rate = self.engine("TURBOPROP_ENGINE", "PowerSpecificFuelConsumption", PSFC)
        return (rate * air.LB * power / HP * along(by_density, air.density(height) / SLUG_FT3)
                * self.engine("GENERALENGINEDATA", "fuel_flow_scalar", 1))
