"""The text files the sim wants beside a model and its textures, in the form the SDK's sample aircraft has.

A texture's side file is named <picture file>.xml. The model's XML lists the levels of detail and binds
animations to the simulation. model.cfg names the model's XML. All end lines with LF.
"""
WRITTEN_BY = "Written by tools/make_model.py. Do not edit by hand."
SLOTS = {"colour": "MTL_BITMAP_DECAL0", "comp": "MTL_BITMAP_METAL_ROUGH_AO"}  # what a picture is for -> the slot
TEMPLATE_FILES = ("Index.xml", "DefaultConfig.xml", "ExteriorDefs.xml")       # of the sim's ASOBO_EX1 templates


def texture_xml(kind):
    """The side file of a texture: which slot of the material the picture fills. kind is a key of SLOTS."""
    alpha = "<ForceNoAlpha>true</ForceNoAlpha>" if kind == "comp" else ""
    return "<BitmapConfiguration><BitmapSlot>%s</BitmapSlot>%s</BitmapConfiguration>\n" % (SLOTS[kind], alpha)


def model_xml(lods, moving=()):
    """The model's XML.

    lods are the levels of detail, nearest first, as (file, smallest height on screen in % at which it shows);
    None for the last, which shows however small. moving are the sim's templates that move parts, as
    (template, {parameter: value}): the parameter ANIM_NAME is the name of an animation in the glTF files."""
    lines = ['<?xml version="1.0" encoding="utf-8"?>', "<ModelInfo>", "\t<!-- %s -->" % WRITTEN_BY, "\t<LODS>"]
    for file, size in lods:
        lines.append('\t\t<LOD %sModelFile="%s"/>' % ("" if size is None else 'minSize="%s" ' % size, file))
    lines.append("\t</LODS>")
    if moving:
        lines.append('\t<CompileBehaviors version="2">')
        lines += ['\t\t<Include ModelBehaviorFile="ASOBO_EX1\\%s"/>' % file for file in TEMPLATE_FILES]
        lines += ['\t\t<Component ID="CONFIG">', '\t\t\t<Parameters Type="Override">',
                  '\t\t\t\t<UseParametersFn Name="ASOBO_Configure_Global_Parameters"/>', "\t\t\t</Parameters>",
                  "\t\t</Component>", '\t\t<Component ID="HANDLING">']
        for template, parameters in moving:
            lines.append('\t\t\t<UseTemplate Name="%s">' % template)
            lines += ["\t\t\t\t<%s>%s</%s>" % (name, value, name) for name, value in parameters.items()]
            lines.append("\t\t\t</UseTemplate>")
        lines += ["\t\t</Component>", "\t</CompileBehaviors>"]
    return "\n".join(lines + ["</ModelInfo>"]) + "\n"


def model_cfg(exterior):
    """model.cfg: the model's XML for the outside view. There is no inside model yet, so the outside one is
    asked for in the cockpit view as well."""
    return "\n".join(["; " + WRITTEN_BY, "[model.options]", "withInterior_showExterior=true", "",
                      "[models]", "exterior = %s" % exterior]) + "\n"
