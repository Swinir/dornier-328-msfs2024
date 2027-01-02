"""The numbers of the config files that are worked out, each with the data sheet names it uses and, for an
estimate, how it was made. tools/make_package.py puts both in the comment of the line that holds the number.

A template asks for one as {=name}. Lengths are in ft, as the .cfg files want them: z is forward of the datum,
x is right of it, y is above it. The datum is the type certificate's: on the centre line, ahead of the nose
and below the fuselage. What nobody found is a guess, named here once (the constants) and replaced when a source
turns up: add the number to data/do328-110.json and take it from there.
"""
import math

M = 1 / 0.3048  # ft in a metre
KG = 1 / 0.45359237  # lb in a kg
SLUG_FT2 = 1 / 1.3558179483  # slug ft2 in a kg m2
KT = 1852 / 3600  # m/s in a knot
RHO, G = 1.225, 9.80665  # sea level air density in kg/m3, gravity in m/s2
PSF = 47.880259  # Pa in a pound per square foot

ORIGIN = 0.25  # of the MAC: where the model's origin is along the fuselage, at the height of its centre line
WALL = 0.12  # m, fuselage wall on each side of the cabin
BELLY = 0.72  # m, from the ground to the fuselage's underside
EYE = 2.5  # m, from the nose to the pilots' heads
EMPTY_CG = 0.25  # of the MAC: where the empty aircraft balances
CG_HEIGHT = 0.30  # m above the fuselage centre line, for the high wing and the engines
SPINNER = 0.45  # m, from the spinner's tip to the propeller's plane
INNER_WING = 0.35  # of the half span has a constant chord
TAIL_TRAILS = (0.375, 1.6)  # m, how far ahead of the tail's end the trailing edges of tailplane and fin start
GYRATION = {"roll": 0.24, "pitch": 0.36, "yaw": 0.42}  # radii of gyration over half the span, length, their mean
CREW = 85  # kg
# As the legs of the 3D model (tools/blender/gear/sizes.py), so that its wheels stand on the ground:
TRAVEL = {"nose": 0.72, "main": 0.81}  # ft that a leg gives under the aircraft at rest
NOSE_DOWN = 0.062  # m that the ground under the nose wheels is nearer to the centre line than under the main ones
# Measured on the 3D model of tools/blender/: m behind the nose and above the ground of the wing tip's underside, and
# m above the ground of the belly between the main wheels, in the middle and this far out.
WING_TIP = (9.36, 3.18)
BELLY_MIDDLE, BELLY_SIDE, BELLY_SIDE_OUT = 0.345, 0.65, 1.2

MODEL = ("the model's origin is taken at %d %% MAC on the fuselage centre line; the model of #6 must agree"
         % (ORIGIN * 100))
HEIGHT = ("fuselage taken as the cabin's width + 2 x %.2f m of wall, its underside %.2f m above the ground"
          % (WALL, BELLY))
GEAR = "main wheels placed from photos: gear.main_wheels_behind_nose"
MOI = ("radii of gyration %(roll).2f x half span (roll), %(pitch).2f x half length (pitch), %(yaw).2f x their mean "
       "(yaw), about Roskam's figures for twin turboprops" % GYRATION)
TAIL = "its trailing edge at the root taken from photos, %.2f m ahead of the tail's end"
ENGINE = "propeller's plane %.2f m behind the spinner's tip, which is placed from photos" % SPINNER
SPRING = "; legs give %(nose).2f ft (nose) and %(main).2f ft (main) at rest, from photos" % TRAVEL
SLOPE = "aircraft at rest %.3f m nearer to the ground at the nose wheels, from photos" % NOSE_DOWN
TANK = "fuel taken to lie at 40 % MAC, in the wing"
SHAPE = "measured on the 3D model, whose shape is from photos"
# The middle of each tank as a share of the half span: the tanks as wide as the FUEL page draws them (AOM volume 2, PDF
# page 593), the outermost ending at 80 %.
TANKS = {"inner": ("fuel.tank_inner_wing", 0.18), "outer": ("fuel.tank_outer_wing", 0.47),
         "feeder": ("fuel.tank_feeder", 0.70)}
SPREAD = "%d %% of the half span, by the drawing of the FUEL page, with the tanks taken to end at 80 %%"


def mac(g, part):
    """Station, in m behind the datum, of this part of the mean aerodynamic chord."""
    return g("geometry.mac_leading_edge_station") + part * g("geometry.mac_length")


def centre(g):
    return g("geometry.datum_below_fuselage_centreline")


def top(g):
    return centre(g) + g("cabin.max_width") / 2 + WALL


def ground(g):
    return centre(g) - g("cabin.max_width") / 2 - WALL - BELLY


def nose(g):
    return g("geometry.nose_station")


def tail_end(g):
    return nose(g) + g("geometry.length")


def root_chord(g):
    """Constant over the inner wing, then tapering: area = span x root chord x (inner + outer x mean taper)."""
    outer = (1 - INNER_WING) * (1 + g("geometry.wing_taper_ratio_outer")) / 2
    return g("geometry.wing_area") / (g("geometry.wingspan") * (INNER_WING + outer))


def main_wheels(g):
    return nose(g) + g("gear.main_wheels_behind_nose")


def fin_span(g):
    return math.sqrt(g("geometry.vertical_tail_aspect_ratio") * g("geometry.vertical_tail_area"))


def moi(g, axis):
    lengths = {"roll": g("geometry.wingspan") / 2, "pitch": g("geometry.length") / 2,
               "yaw": (g("geometry.wingspan") + g("geometry.length")) / 4}
    return g("weights.empty") * (GYRATION[axis] * lengths[axis]) ** 2 * SLUG_FT2


def lift(g, speed):
    """Lift coefficient that carries the max take-off weight at this speed, at sea level."""
    pressure = RHO / 2 * (g(speed) * KT) ** 2
    return g("weights.max_takeoff") * G / (pressure * g("geometry.wing_area"))


def lift_table(g):
    """Angle of attack in rad : lift coefficient. A straight line up to 90 % of the most, then the stall."""
    most, ratio = lift(g, "performance.stall_speed_clean_mtow"), g("geometry.aspect_ratio")
    slope = 2 * math.pi * ratio / (2 + math.sqrt(4 + ratio ** 2))  # Helmbold, for a straight wing
    points = [(-math.pi, 0), (-0.35, -0.5 * most), ((-0.7 * most - 0.25) / slope, -0.7 * most), (0, 0.25),
              ((0.9 * most - 0.25) / slope, 0.9 * most), ((0.9 * most - 0.25) / slope + 0.05, most),
              ((0.9 * most - 0.25) / slope + 0.12, 0.75 * most), (0.9, 0.6 * most), (math.pi, 0)]
    return ", ".join("%.3f:%.3f" % point for point in points)


TAB_SHARE = 0.7  # of the rudder's travel that is left once the spring tab is locked
RUDDER = ("full travel while the spring tab helps; %d %% when it locks, a guess; faster than that the travel falls with "
          "the dynamic pressure, as it does for a pilot who pushes no harder" % (TAB_SHARE * 100))


def rudder_travel(g):
    """Dynamic pressure in psf : the share of the rudder's travel that the pilot gets."""
    def pressure(knots):
        return RHO / 2 * (knots * KT) ** 2 / PSF

    helps, locked, most = (g(name) for name in
                           ("controls.rudder_tab_helps_below", "controls.rudder_limiter_speed", "limits.vmo"))
    points = [(0, 1), (pressure(helps), 1)]
    points += [(pressure(knots), TAB_SHARE * (locked / knots) ** 2) for knots in (locked, 200, most)]
    return ", ".join("%.1f:%.2f" % point for point in points)


def torque_table(g):
    """Gas generator speed in % : part of the full torque, through ground idle and 100 %."""
    idle = (g("engine.nh_ground_idle"), g("engine.torque_ground_idle") / 100)
    return "0:0, %g:%g, 100:1, %g:%g" % (idle + (g("engine.nh_max"), g("engine.nh_max") / 100))


# name: (how it is worked out from g, which reads the data sheet; how it was estimated, None when it was not)
VALUES = {
    "datum_z": (lambda g: mac(g, ORIGIN) * M, MODEL),
    "datum_y": (lambda g: -centre(g) * M, MODEL),
    "centre_y": (lambda g: centre(g) * M, None),
    "cg_z": (lambda g: -mac(g, EMPTY_CG) * M, "empty aircraft taken to balance at %d %% MAC, inside the limits and "
             "near performance.test_flight_cg" % (EMPTY_CG * 100)),
    "cg_y": (lambda g: (centre(g) + CG_HEIGHT) * M, "%.2f m above the fuselage centre line, for the high wing and "
             "engines" % CG_HEIGHT),
    "cg_forward": (lambda g: g("cg.forward_limit_flight_light") / 100, None),
    "cg_aft": (lambda g: g("cg.aft_limit_flight") / 100, None),
    "moi_pitch": (lambda g: moi(g, "pitch"), MOI),
    "moi_roll": (lambda g: moi(g, "roll"), MOI),
    "moi_yaw": (lambda g: moi(g, "yaw"), MOI),
    "crew_lb": (lambda g: CREW * KG, "%d kg, the standard mass of a crew member in European rules" % CREW),
    "crew_z": (lambda g: -(nose(g) + EYE) * M, "pilots' heads taken %.1f m behind the nose, from photos of the "
               "cockpit" % EYE),
    "main_z": (lambda g: -main_wheels(g) * M, GEAR),
    "nose_z": (lambda g: -(main_wheels(g) - g("gear.wheelbase")) * M, GEAR),
    "main_x": (lambda g: g("gear.track") / 2 * M, None),
    "main_y": (lambda g: ground(g) * M - TRAVEL["main"], HEIGHT + SPRING),
    "nose_y": (lambda g: (ground(g) + NOSE_DOWN) * M - TRAVEL["nose"], HEIGHT + SPRING + "; " + SLOPE),
    "rest_pitch": (lambda g: -math.degrees(math.atan(NOSE_DOWN / g("gear.wheelbase"))), SLOPE),
    "main_travel": (lambda g: TRAVEL["main"], SPRING[2:]),
    "nose_travel": (lambda g: TRAVEL["nose"], SPRING[2:]),
    "belly_y": (lambda g: (ground(g) + BELLY) * M, HEIGHT),
    "nose_tip_z": (lambda g: -nose(g) * M, None),
    "tail_z": (lambda g: -tail_end(g) * M, None),
    "tail_y": (lambda g: (ground(g) + math.tan(math.radians(g("limits.tail_strike_pitch")))
                          * (tail_end(g) - main_wheels(g))) * M, "tail's end put where it meets the ground at "
               "the pitch of a tail strike"),
    "main_radius": (lambda g: g("gear.main_tyre_diameter") / 2 * M, None),
    "nose_radius": (lambda g: g("gear.nose_tyre_diameter") / 2 * M, None),
    "cg_height": (lambda g: (centre(g) + CG_HEIGHT - ground(g)) * M, HEIGHT),
    "root_chord": (lambda g: root_chord(g) * M, "constant chord over the inner %d %% of the half span, then the "
                   "outer wing's taper, so that the area is the wing's" % (INNER_WING * 100)),
    "top_y": (lambda g: top(g) * M, HEIGHT + "; the wing lies on it"),
    "htail_z": (lambda g: -(tail_end(g) - TAIL_TRAILS[0] - g("geometry.horizontal_tail_root_chord")) * M,
                TAIL % TAIL_TRAILS[0]),
    "htail_y": (lambda g: (ground(g) + g("geometry.horizontal_tail_height")) * M, HEIGHT),
    "vtail_span": (lambda g: fin_span(g) * M, None),
    "vtail_z": (lambda g: -(tail_end(g) - TAIL_TRAILS[1] - g("geometry.vertical_tail_root_chord")) * M,
                TAIL % TAIL_TRAILS[1]),
    "vtail_y": (lambda g: (ground(g) + g("geometry.height") - fin_span(g)) * M, HEIGHT + "; fin from its span below "
                "the top of the tail"),
    "elevator_area": (lambda g: 0.30 * g("geometry.horizontal_tail_area") * M ** 2, "30 % of the tailplane, a common "
                      "share"),
    "rudder_area": (lambda g: 0.35 * g("geometry.vertical_tail_area") * M ** 2, "35 % of the fin, a common share"),
    "aileron_area": (lambda g: 0.05 * g("geometry.wing_area") * M ** 2, "5 % of the wing, a common share"),
    "fuselage_z": (lambda g: -(nose(g) + g("geometry.length") / 2) * M, None),
    "engine_z": (lambda g: -(nose(g) + g("geometry.spinner_behind_nose") + SPINNER) * M, ENGINE),
    "engine_x": (lambda g: g("geometry.engine_axes_distance") / 2 * M, None),
    "engine_y": (lambda g: (ground(g) + g("geometry.propeller_ground_clearance") + g("propeller.diameter") / 2) * M,
                 HEIGHT),
    "prop_tip_y": (lambda g: (ground(g) + g("geometry.propeller_ground_clearance")) * M, HEIGHT),
    "tip_z": (lambda g: -(nose(g) + WING_TIP[0]) * M, SHAPE),
    "tip_x": (lambda g: g("geometry.wingspan") / 2 * M, None),
    "tip_y": (lambda g: (ground(g) + WING_TIP[1]) * M, SHAPE),
    "belly_middle_y": (lambda g: (ground(g) + BELLY_MIDDLE) * M, SHAPE),
    "belly_side_x": (lambda g: BELLY_SIDE_OUT * M, SHAPE),
    "belly_side_y": (lambda g: (ground(g) + BELLY_SIDE) * M, SHAPE),
    "tank_z": (lambda g: -mac(g, 0.40) * M, TANK),
    "lift_table": (lift_table, "most lift carries the max take-off weight at the clean stall speed; slope "
                   "is Helmbold's for the aspect ratio; 0.25 at no angle of attack and the shape past the stall "
                   "are guesses"),
    "lift_flaps": (lambda g: lift(g, "performance.stall_speed_flaps_32_mtow")
                   - lift(g, "performance.stall_speed_clean_mtow"), None),
    "flap_scalar": (lambda g: 1 / math.radians(g("controls.flaps_position_3")), None),
    "rated_n2": (lambda g: g("propeller.rpm_100_percent") * g("engine.gearbox_ratio"), None),
    "min_gov_rpm": (lambda g: g("propeller.np_min_governing") / 100 * g("propeller.rpm_100_percent"), None),
    "torque_table": (torque_table, None),
    "spoiler_start": (lambda g: math.radians(g("controls.roll_spoiler_aileron_threshold")), None),
    "spoiler_gain": (lambda g: g("controls.roll_spoiler_max") / g("controls.aileron_up"), "full spoiler at full "
                     "aileron, taking the gain to multiply the aileron's angle"),
    "rudder_travel": (rudder_travel, RUDDER),
    "full_fuel_flow": (lambda g: g("engine.sfc_takeoff") * g("engine.takeoff_power") / 0.45359237,
                       "the data sheet's consumption is a straight line through a table for the PW119C"),
    "generator_kva": (lambda g: g("systems.dc_voltage") * g("systems.dc_generator_current") / 1000, None),
    "apu_generator_kva": (lambda g: g("systems.dc_voltage") * g("systems.apu_generator_current") / 1000, None),
}
for _name, (_key, _share) in TANKS.items():
    VALUES["%s_gal" % _name] = (lambda g, key=_key: g(key) / g("fuel.density") / 3.785411784, None)
    VALUES["%s_x" % _name] = (lambda g, share=_share: share * g("geometry.wingspan") / 2 * M, SPREAD % (_share * 100))
