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

ORIGIN = 0.25  # of the MAC: where the model's origin is along the fuselage, at the height of its centre line
WALL = 0.12  # m, fuselage wall on each side of the cabin
BELLY = 0.70  # m, from the ground to the fuselage's underside
WING_AT = 0.44  # of the length: how far behind the nose 25 % of the MAC lies
MAIN_GEAR = 0.55  # of the MAC: where the main wheels stand
EMPTY_CG = 0.25  # of the MAC: where the empty aircraft balances
CG_HEIGHT = 0.30  # m above the fuselage centre line, for the high wing and the engines
SPINNER, PROP_GAP, NACELLE_DROP = 0.30, 0.50, 0.38  # m
INNER_WING = 0.35  # of the half span has a constant chord
GYRATION = {"roll": 0.24, "pitch": 0.36, "yaw": 0.42}  # radii of gyration over half the span, length, their mean
TAIL_VOLUME = (1.0, 0.08)  # tailplane area x arm / (wing area x MAC), fin area x arm / (wing area x span)
CREW = 85  # kg
TRAVEL = {"nose": 0.4, "main": 0.5}  # ft that a leg gives under the aircraft at rest

MODEL = ("the model's origin is taken at %d %% MAC on the fuselage centre line; the model of #6 must agree"
         % (ORIGIN * 100))
HEIGHT = ("fuselage taken as the cabin's width + 2 x %.2f m of wall, its underside %.2f m above the ground"
          % (WALL, BELLY))
NOSE = "25 %% MAC taken at %d %% of the length behind the nose" % (WING_AT * 100)
GEAR = ("main wheels put at %d %% MAC, behind the aft CG limit, about 8 %% of the weight on the nose wheel"
        % (MAIN_GEAR * 100))
MOI = ("radii of gyration %(roll).2f x half span (roll), %(pitch).2f x half length (pitch), %(yaw).2f x their mean "
       "(yaw), about Roskam's figures for twin turboprops" % GYRATION)
TAIL = "tail volume %s, common for a turboprop airliner"
ENGINE = ("propeller put the engine's length + %.2f m of spinner ahead of the wing, its tips %.2f m from the "
          "fuselage, its axis %.2f m below the fuselage's top" % (SPINNER, PROP_GAP, NACELLE_DROP))
SPRING = "; legs taken to give %(nose).1f ft (nose) and %(main).1f ft (main) at rest" % TRAVEL
TANK = "fuel taken to lie at 40 % MAC and 30 % of the half span, in the wing"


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
    return mac(g, 0.25) - WING_AT * g("geometry.length")


def tail_end(g):
    return nose(g) + g("geometry.length")


def root_chord(g):
    """Constant over the inner wing, then tapering: area = span x root chord x (inner + outer x mean taper)."""
    outer = (1 - INNER_WING) * (1 + g("geometry.wing_taper_ratio_outer")) / 2
    return g("geometry.wing_area") / (g("geometry.wingspan") * (INNER_WING + outer))


def tail_h_area(g):
    arm = tail_end(g) - 1.0 - mac(g, 0.25)
    return TAIL_VOLUME[0] * g("geometry.wing_area") * g("geometry.mac_length") / arm


def tail_v_area(g):
    arm = tail_end(g) - 3.0 - mac(g, 0.25)
    return TAIL_VOLUME[1] * g("geometry.wing_area") * g("geometry.wingspan") / arm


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
    "crew_z": (lambda g: -(mac(g, MAIN_GEAR) - g("gear.cockpit_to_main_gear")) * M, GEAR),
    "main_z": (lambda g: -mac(g, MAIN_GEAR) * M, GEAR),
    "nose_z": (lambda g: -(mac(g, MAIN_GEAR) - g("gear.wheelbase")) * M, GEAR),
    "main_x": (lambda g: g("gear.track") / 2 * M, None),
    "main_y": (lambda g: ground(g) * M - TRAVEL["main"], HEIGHT + SPRING),
    "nose_y": (lambda g: ground(g) * M - TRAVEL["nose"], HEIGHT + SPRING),
    "main_travel": (lambda g: TRAVEL["main"], SPRING[2:]),
    "nose_travel": (lambda g: TRAVEL["nose"], SPRING[2:]),
    "belly_y": (lambda g: (ground(g) + BELLY) * M, HEIGHT),
    "nose_tip_z": (lambda g: -nose(g) * M, NOSE),
    "tail_z": (lambda g: -tail_end(g) * M, NOSE),
    "tail_y": (lambda g: (ground(g) + math.tan(math.radians(g("limits.touchdown_pitch_max")))
                          * (tail_end(g) - mac(g, MAIN_GEAR))) * M, "tail's end put where it meets the ground at "
               "the pitch of a tail strike"),
    "main_radius": (lambda g: g("gear.main_tyre_diameter") / 2 * M, None),
    "nose_radius": (lambda g: g("gear.nose_tyre_diameter") / 2 * M, None),
    "cg_height": (lambda g: (centre(g) + CG_HEIGHT - ground(g)) * M, HEIGHT),
    "root_chord": (lambda g: root_chord(g) * M, "constant chord over the inner %d %% of the half span, then the "
                   "outer wing's taper, so that the area is the wing's" % (INNER_WING * 100)),
    "top_y": (lambda g: top(g) * M, HEIGHT + "; wing and fin stand on it"),
    "htail_area": (lambda g: tail_h_area(g) * M ** 2, TAIL % TAIL_VOLUME[0]),
    "htail_z": (lambda g: -(tail_end(g) - 1.5) * M, NOSE + "; tailplane from 1.5 m ahead of the tail's end"),
    "htail_y": (lambda g: (ground(g) + g("geometry.height")) * M, HEIGHT + "; tailplane at the top of the tail"),
    "vtail_area": (lambda g: tail_v_area(g) * M ** 2, TAIL % TAIL_VOLUME[1]),
    "vtail_span": (lambda g: (ground(g) + g("geometry.height") - top(g)) * M,
                   HEIGHT + "; fin from there to the top of the tail"),
    "vtail_z": (lambda g: -(tail_end(g) - 4.5) * M, NOSE + "; fin from 4.5 m ahead of the tail's end"),
    "elevator_area": (lambda g: 0.30 * tail_h_area(g) * M ** 2, "30 % of the tailplane, a common share"),
    "rudder_area": (lambda g: 0.35 * tail_v_area(g) * M ** 2, "35 % of the fin, a common share"),
    "aileron_area": (lambda g: 0.05 * g("geometry.wing_area") * M ** 2, "5 % of the wing, a common share"),
    "fuselage_z": (lambda g: -(nose(g) + g("geometry.length") / 2) * M, NOSE),
    "engine_z": (lambda g: -(mac(g, 0) - g("engine.length") - SPINNER) * M, ENGINE),
    "engine_x": (lambda g: (top(g) - centre(g) + PROP_GAP + g("propeller.diameter") / 2) * M, ENGINE),
    "engine_y": (lambda g: (top(g) - NACELLE_DROP) * M, ENGINE),
    "tank_gal": (lambda g: g("fuel.tanks_per_wing_total") / g("fuel.density") / 3.785411784, None),
    "tank_z": (lambda g: -mac(g, 0.40) * M, TANK),
    "tank_x": (lambda g: 0.30 * g("geometry.wingspan") / 2 * M, TANK),
    "lift_table": (lift_table, "most lift carries the max take-off weight at the clean stall speed; slope "
                   "is Helmbold's for the aspect ratio; 0.25 at no angle of attack and the shape past the stall "
                   "are guesses"),
    "lift_flaps": (lambda g: lift(g, "performance.stall_speed_flaps_32_mtow")
                   - lift(g, "performance.stall_speed_clean_mtow"), None),
    "flap_scalar": (lambda g: 1 / math.radians(g("controls.flaps_position_3")), None),
    "rated_n2": (lambda g: g("propeller.rpm_100_percent") * g("engine.gearbox_ratio"), None),
    "min_gov_rpm": (lambda g: g("propeller.np_min_governing") / 100 * g("propeller.rpm_100_percent"), None),
    "torque_table": (torque_table, None),
    "prop_moi": (lambda g: 0.7 * g("propeller.blades") * (g("propeller.diameter") / 2 * M) ** 3,
                 "the SDK's default formula, 0.7 x blades x (radius in ft) cubed"),
    "generator_kva": (lambda g: g("systems.dc_voltage") * g("systems.dc_generator_current") / 1000, None),
}
