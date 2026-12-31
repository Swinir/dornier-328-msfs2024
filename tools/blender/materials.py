"""Every material of the aircraft by name. A part names a material; what it looks like in the sim is decided here
and in the texture scripts, so all parts change together.

Each has: kind (what the exporter writes), colour, metal and roughness for pictures made in Blender. Kinds:
  paint   the livery sheets: its texture coordinates come from paint.py
  strip   a picture that is laid out for its own faces
  tile    a repeating texture: texture coordinates are metres, made by kit.box_uv when a part gives none
  decal   lies on another surface: see decals.py
  glass, windscreen, light, screen, plain
"""
MATERIALS = {
    # outside
    "PAINT_BODY": ("paint", (0.86, 0.87, 0.88), 0.0, 0.28),
    "PAINT_WINGS": ("paint", (0.86, 0.87, 0.88), 0.0, 0.30),
    "PAINT_WHITE": ("tile", (0.82, 0.82, 0.80), 0.0, 0.32),
    "PAINT_GREY": ("tile", (0.36, 0.40, 0.42), 0.0, 0.42),
    "PRIMER": ("tile", (0.42, 0.45, 0.30), 0.0, 0.60),
    "BARE_METAL": ("tile", (0.62, 0.63, 0.64), 1.0, 0.35),
    "STEEL": ("tile", (0.52, 0.52, 0.53), 1.0, 0.34),
    "CHROME": ("tile", (0.80, 0.81, 0.83), 1.0, 0.12),
    "CADMIUM": ("tile", (0.62, 0.54, 0.32), 1.0, 0.40),
    "EXHAUST": ("tile", (0.22, 0.213, 0.205), 1.0, 0.50),      # dark grey metal: photo 2315835, sootier on 005
    "BRONZE": ("tile", (0.17, 0.12, 0.08), 1.0, 0.42),          # window rails (fl_22167141133), APU outlet (013)
    "RUBBER": ("tile", (0.022, 0.022, 0.024), 0.0, 0.82),
    "TYRE": ("strip", (0.022, 0.022, 0.024), 0.0, 0.82),
    "TOUCHED": ("strip", (0.05, 0.08, 0.15), 0.0, 0.40),       # all that hands hold: textures/touched.py
    "DEICE_BOOT": ("tile", (0.015, 0.015, 0.016), 0.0, 0.45),
    "PROPELLER": ("tile", (0.035, 0.037, 0.040), 0.0, 0.42),
    "BLACK": ("tile", (0.018, 0.018, 0.020), 0.0, 0.50),
    "RED": ("tile", (0.60, 0.02, 0.02), 0.0, 0.45),
    "ORANGE": ("tile", (0.75, 0.22, 0.02), 0.0, 0.55),
    "WINDSCREEN": ("windscreen", (0.75, 0.80, 0.80), 0.0, 0.02),
    "CABIN_WINDOW": ("windscreen", (0.60, 0.66, 0.68), 0.0, 0.03),
    "LAMP_GLASS": ("glass", (0.92, 0.94, 0.96), 0.0, 0.03),
    "LAMP_GLASS_RED": ("glass", (0.20, 0.009, 0.007), 0.0, 0.05),  # deep: overhead photo, beacon on 090
    "LAMP_GLASS_GREEN": ("glass", (0.02, 0.50, 0.12), 0.0, 0.05),
    "REFLECTOR": ("tile", (0.90, 0.90, 0.90), 1.0, 0.06),
    "LIGHT_WHITE": ("light", (1.0, 0.95, 0.86), 0.0, 0.40),
    "LIGHT_RED": ("light", (1.0, 0.05, 0.03), 0.0, 0.40),
    "LIGHT_GREEN": ("light", (0.05, 1.0, 0.25), 0.0, 0.40),
    # cockpit and cabin
    "PANEL": ("tile", (0.23, 0.25, 0.27), 0.0, 0.55),
    "PANEL_BLUE": ("tile", (0.031, 0.053, 0.115), 0.0, 0.50),  # measured against white in photos of six aircraft
    "YOKE_BLUE": ("tile", (0.026, 0.072, 0.200), 0.0, 0.40),   # yokes and columns: stronger, smoother
    "PANEL_DARK": ("tile", (0.035, 0.037, 0.040), 0.0, 0.60),
    "TRIM_LIGHT": ("tile", (0.55, 0.55, 0.52), 0.0, 0.62),
    "TRIM_TURQUOISE": ("tile", (0.37, 0.46, 0.46), 0.0, 0.58),
    "LINE_YELLOW": ("tile", (0.75, 0.42, 0.01), 0.0, 0.50),
    "LINE_GREEN": ("tile", (0.02, 0.36, 0.08), 0.0, 0.50),
    "LINE_BLUE": ("tile", (0.10, 0.40, 0.68), 0.0, 0.50),
    "LINE_RED": ("tile", (0.62, 0.07, 0.025), 0.0, 0.50),
    "COPPER": ("tile", (0.55, 0.27, 0.16), 1.0, 0.35),
    "LEVER_GREY": ("tile", (0.080, 0.104, 0.122), 0.0, 0.36),
    "PLASTIC_BLACK": ("tile", (0.020, 0.020, 0.022), 0.0, 0.38),
    "PLASTIC_GREY": ("tile", (0.20, 0.21, 0.22), 0.0, 0.45),
    "PLASTIC_TEAL": ("tile", (0.012, 0.105, 0.135), 0.0, 0.42),
    "PLASTIC_WHITE": ("tile", (0.75, 0.75, 0.72), 0.0, 0.42),
    "GLARESHIELD": ("tile", (0.018, 0.018, 0.019), 0.0, 0.88),
    "FABRIC": ("tile", (0.10, 0.122, 0.16), 0.0, 0.92),
    "SHEEPSKIN": ("tile", (0.36, 0.38, 0.40), 0.0, 0.98),
    "LEATHER": ("tile", (0.105, 0.115, 0.135), 0.0, 0.48),
    "BELT": ("tile", (0.05, 0.05, 0.055), 0.0, 0.75),
    "CARPET": ("tile", (0.038, 0.040, 0.050), 0.0, 0.97),
    "SCREEN_GLASS": ("glass", (0.02, 0.02, 0.025), 0.0, 0.08),
    # lying on other surfaces
    "DECAL_RIVETS": ("decal", (0.60, 0.60, 0.60), 0.0, 0.40),
    "DECAL_LABELS": ("decal", (0.05, 0.05, 0.05), 0.0, 0.45),
    "DECAL_COCKPIT": ("decal", (0.90, 0.90, 0.88), 0.0, 0.50),
    "DECAL_DIRT": ("decal", (0.06, 0.05, 0.04), 0.0, 0.85),
    "DECAL_WORN_BODY": ("decal", (0.07, 0.06, 0.06), 0.0, 0.55),     # the dirt over PAINT_BODY, in any livery
    "DECAL_WORN_WINGS": ("decal", (0.07, 0.06, 0.06), 0.0, 0.55),    # and over PAINT_WINGS
    "DECAL_REGISTRATION": ("decal", (1.0, 1.0, 1.0), 0.0, 0.10),           # the sim writes on it; numbers of its documentation
}
# The five main screens and the small ones: the sim draws on them, so each is a material of its own.
SCREENS = ("PFD1", "MFD1", "EICAS", "MFD2", "PFD2", "RMU1", "RMU2", "STANDBY", "ALTIMETER", "GUIDANCE", "CLOCK1",
           "CLOCK2", "FMS1", "CLEARANCE", "VOLTS", "LANDING", "OUTBOARD")
for _name in SCREENS:
    MATERIALS["SCREEN_" + _name] = ("screen", (0.01, 0.01, 0.012), 0.0, 0.20)
# How opaque coloured lamp glass is; clear glass has the value of its user.
LENS_ALPHA = {"LAMP_GLASS_RED": 0.45, "LAMP_GLASS_GREEN": 0.45}
