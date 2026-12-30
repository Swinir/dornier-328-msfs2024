"""Quarter-turn fasteners, screws, circuit breakers and lamps: the small round things on every plate."""
from blender.panels import paints
from blender.panels.solids import block, lathe, tube


def dzus(turn=20.0, rim=paints.BLUE):
    """A quarter-turn fastener: a painted cup with a slotted metal stud. 9.5 mm over the cup (photos 035, 036)."""
    cup = lathe([(0.0048, 0.0), (0.0048, 0.0018), (0.0041, 0.0028), (0.0034, 0.0028), (0.0031, 0.0018)], rim, 12, False)
    stud = lathe([(0.0031, 0.0018), (0.0027, 0.0036), (0.0014, 0.0043)], paints.METAL, 12)
    slot = block(0.0048, 0.0007, 0.0, 0.0003, paints.KNOB).turned("Z", turn).moved(z=0.0041)
    return cup + stud + slot


def screw(size=0.0028, turn=35.0):
    """A small round-headed screw."""
    head = lathe([(size, 0.0), (size, 0.0005), (size * 0.6, 0.0011)], paints.METAL, 10)
    return head + block(size * 1.5, size * 0.28, 0.0, 0.0002, paints.KNOB).turned("Z", turn).moved(z=0.0011)


def breaker_base(plain=False):
    """The part of a circuit breaker that stays: a grey metal nut and bush, 16 mm wide (photos of the ceiling); `plain`
    ones, behind the seats, have the nut alone."""
    if plain:
        return lathe([(0.0079, 0.0), (0.0072, 0.0024)], paints.METAL, 6)
    nut = lathe([(0.0079, 0.0), (0.0079, 0.0016), (0.0072, 0.0024)], paints.METAL, 6)
    return nut + lathe([(0.0060, 0.0024), (0.0056, 0.0034), (0.0043, 0.0036), (0.0043, 0.0076)], paints.METAL, 10,
                       False)


def breaker_button(sides=10):
    """The button that pops out: a white shank under a black cap, whose end carries the amperes."""
    shank = lathe([(0.0032, 0.0010), (0.0032, 0.0078)], paints.WHITE, sides - 2, False)
    cap = lathe([(0.0050, 0.0077), (0.0050, 0.0102), (0.0042, 0.0110)], paints.KNOB, sides)
    return shank + cap


def breaker_blank():
    """The black cap that closes a place without a breaker."""
    return lathe([(0.0060, 0.0), (0.0060, 0.0052), (0.0050, 0.0064)], paints.KNOB, 12)


def breaker_collar():
    """The thick white sleeve on the button of a breaker that is pulled to save the batteries: it hides the cap but for
    the middle of its end, and moves with it."""
    return lathe([(0.0069, 0.0040), (0.0069, 0.0100), (0.0076, 0.0118), (0.0076, 0.0132), (0.0068, 0.0138),
                  (0.0034, 0.0112)], paints.WHITE, 16, False)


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
                 [paints.METAL, paints.METAL, paints.LENS, paints.LENS], 12)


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
