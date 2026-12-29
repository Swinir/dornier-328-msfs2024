"""Quarter-turn fasteners, screws, circuit breakers and lamps: the small round things on every plate."""
from blender.panels import paints
from blender.panels.solids import block, lathe, tube


def dzus(turn=20.0, rim=paints.BLUE):
    """A quarter-turn fastener: a painted cup with a slotted metal stud. 9.5 mm over the cup (photos 035, 036)."""
    cup = lathe([(0.0048, 0.0), (0.0048, 0.0018), (0.0041, 0.0028), (0.0034, 0.0028), (0.0031, 0.0018)], rim, 14, False)
    stud = lathe([(0.0031, 0.0018), (0.0027, 0.0036), (0.0014, 0.0043)], paints.METAL, 14)
    slot = block(0.0048, 0.0007, 0.0, 0.0003, paints.KNOB).turned("Z", turn).moved(z=0.0041)
    return cup + stud + slot


def screw(size=0.0028, turn=35.0):
    """A small round-headed screw."""
    head = lathe([(size, 0.0), (size, 0.0005), (size * 0.6, 0.0011)], paints.METAL, 10)
    return head + block(size * 1.5, size * 0.28, 0.0, 0.0002, paints.KNOB).turned("Z", turn).moved(z=0.0011)


def breaker_base(plain=False):
    """The part of a circuit breaker that stays: a hexagon nut and its collar; `plain` ones, behind the seats, have
    the nut alone."""
    if plain:
        return lathe([(0.0068, 0.0), (0.0061, 0.0026)], paints.KNOB, 6)
    nut = lathe([(0.0068, 0.0), (0.0068, 0.0020), (0.0061, 0.0026)], paints.KNOB, 6)
    return nut + lathe([(0.0050, 0.0026), (0.0050, 0.0042)], paints.METAL, 10)


def breaker_button(sides=10):
    """The button that pops out: a white shank under a black cap."""
    shank = lathe([(0.0030, -0.0060), (0.0030, 0.0062)], paints.WHITE, sides - 2, False)
    cap = lathe([(0.0042, 0.0062), (0.0042, 0.0100), (0.0034, 0.0110)], paints.KNOB, sides)
    return shank + cap


def breaker_blank():
    """The plug of a place without a breaker."""
    return lathe([(0.0050, 0.0), (0.0044, 0.0010)], paints.KNOB, 8)


def breaker_collar():
    """The white collar of a breaker that is pulled to save the batteries."""
    return lathe([(0.0088, 0.0), (0.0088, 0.0016), (0.0080, 0.0022), (0.0070, 0.0022)], paints.WHITE, 16, False)


def lamp(radius, paint, rim=paints.METAL):
    """A round light with a domed lens in a rim. Returns the rim and the lens."""
    edge = lathe([(radius * 1.25, 0.0), (radius * 1.25, 0.0014), (radius, 0.0020), (radius, 0.0012)], rim, 16, False)
    dome = lathe([(radius, 0.0008), (radius * 0.92, 0.0026), (radius * 0.55, 0.0040)], paint, 16)
    return edge, dome


def meter(radius):
    """The rim of a round meter and its dark face."""
    return lathe([(radius, 0.0), (radius, 0.0040), (radius * 0.90, 0.0052), (radius * 0.80, 0.0046),
                  (radius * 0.80, 0.0003)], paints.KNOB, 20)


def sensor():
    """The small round window of a light sensor, which dims a screen."""
    return lathe([(0.0022, 0.0), (0.0022, 0.0008), (0.0015, 0.0010), (0.0015, 0.0004)],
                 [paints.METAL, paints.METAL, paints.LEGEND, paints.LEGEND], 12)


def socket(radius=0.0050):
    """A headphone socket."""
    return lathe([(radius, 0.0), (radius, 0.0018), (radius * 0.6, 0.0022), (radius * 0.6, 0.0004)],
                 [paints.METAL, paints.METAL, paints.KNOB, paints.KNOB], 14)


def microphone(radius=0.0160):
    """The round grille of a microphone or loudspeaker."""
    edge = lathe([(radius, 0.0), (radius, 0.0018), (radius * 0.9, 0.0024), (radius * 0.86, 0.0010)], paints.KNOB, 20)
    bars = [tube([(-radius * reach, y * radius, 0.0014), (radius * reach, y * radius, 0.0014)], 0.0006, paints.GREY, 4)
            for y, reach in ((-0.6, 0.55), (-0.3, 0.78), (0.0, 0.84), (0.3, 0.78), (0.6, 0.55))]
    for one in bars:
        edge = edge + one
    return edge
