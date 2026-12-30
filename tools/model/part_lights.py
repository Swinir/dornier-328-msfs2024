"""The lights that hang on a moving part of the model: the lamps on the nose leg and in the entrance door's steps.

Every other light has its place in tools/package/common/config/systems.cfg. One on a moving part has to name a node of
that part's model, so its line goes into a systems.cfg of the part, which the simulator adds to the aircraft's. The
table is `part_lights` in data/model-behaviours.json. `when` is code that gives 1 while the lamp may shine; the part's
behaviour code sends it to the light's potentiometer. Standard library only.
"""
UPDATES = 5  # times a second that `when` is looked at: an estimate


def there(table, nodes):
    """The rows whose node the model has."""
    return [row for row in table["part_lights"]["rows"] if row["node"] in nodes]


def line(number, row):
    """One light as systems.cfg wants it. Position and rotation count from the node."""
    parts = ["Name:%s" % row["name"], "Type:%d" % row["type"], "Index:%d" % row["index"],
             "LocalPosition:%s" % ",".join("%g" % one for one in row["position"]),
             "LocalRotation:%s" % ",".join("%g" % one for one in row["rotation"]),
             "EffectFile:%s" % row["effect"], "Node:%s" % row["node"], "PotentiometerIndex:%d" % row["potentiometer"]]
    return "lightdef.%d = %s ; ft, estimate: %s" % (number, " #".join(parts), row["about"])


def config(table, nodes, written_by):
    """The part's systems.cfg, or None when it has no such light."""
    rows = there(table, nodes)
    lines = ["; " + written_by, "[VERSION]", "major = 1", "minor = 0", "", "[LIGHTS]"]
    return "\n".join(lines + [line(number, row) for number, row in enumerate(rows)]) + "\n" if rows else None


def dimming(table, nodes):
    """[(potentiometer, code that gives its percentage)] for the lights of this model, each potentiometer once."""
    return sorted({row["potentiometer"]: "%s 100 *" % row["when"] for row in there(table, nodes)}.items())
