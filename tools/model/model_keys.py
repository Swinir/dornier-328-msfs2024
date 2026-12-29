"""The keys that a glTF file for the simulator may hold. A key outside this table is a mistake: the simulator says
nothing about one it does not know, and the material then looks wrong.

The first set was seen in the SDK's sample aircraft (tests/gltf_test.py says how), cut to what document.py writes.
The keys of the extensions are the documentation's (models-and-textures/plugins/gltf-schemas), but for the ones marked.
"""
CORE = set("""
asset asset.version asset.generator extensionsUsed scene scenes scenes[].nodes
nodes nodes[].name nodes[].children nodes[].mesh nodes[].skin nodes[].translation nodes[].rotation
meshes meshes[].name meshes[].primitives meshes[].primitives[].attributes meshes[].primitives[].indices
meshes[].primitives[].material meshes[].primitives[].mode
accessors accessors[].bufferView accessors[].byteOffset accessors[].componentType accessors[].count
accessors[].max accessors[].min accessors[].type
bufferViews bufferViews[].buffer bufferViews[].byteLength bufferViews[].byteOffset bufferViews[].byteStride
buffers buffers[].byteLength buffers[].uri
materials materials[].name materials[].alphaMode materials[].doubleSided materials[].emissiveFactor
materials[].emissiveTexture materials[].emissiveTexture.index materials[].normalTexture
materials[].normalTexture.index materials[].occlusionTexture materials[].occlusionTexture.index
materials[].pbrMetallicRoughness materials[].pbrMetallicRoughness.baseColorFactor
materials[].pbrMetallicRoughness.baseColorTexture materials[].pbrMetallicRoughness.baseColorTexture.index
materials[].pbrMetallicRoughness.metallicFactor materials[].pbrMetallicRoughness.roughnessFactor
materials[].pbrMetallicRoughness.metallicRoughnessTexture
materials[].pbrMetallicRoughness.metallicRoughnessTexture.index
materials[].extras materials[].extras.ASOBO_material_code
textures textures[].name textures[].source images images[].uri
animations animations[].name animations[].channels animations[].channels[].sampler animations[].channels[].target
animations[].channels[].target.node animations[].channels[].target.path animations[].samplers
animations[].samplers[].input animations[].samplers[].interpolation animations[].samplers[].output
skins skins[].inverseBindMatrices skins[].joints skins[].name skins[].skeleton
""".split())
ATTRIBUTES = {"POSITION", "NORMAL", "TEXCOORD_0", "TEXCOORD_1", "COLOR_0", "JOINTS_0", "WEIGHTS_0"}
EXTENSIONS = {
    "ASOBO_normal_map_convention": {"tangent_space_convention"},
    "ASOBO_unique_id": {"id"},
    "ASOBO_tags": {"tags"},
    "ASOBO_property_animation": {"channels"},
    "ASOBO_material_clear_coat_v2": {"clearcoatRoughnessFactor", "clearcoatNormalFactor"},
    "ASOBO_material_UV_options": {"clampUVX", "clampUVY", "UVOffsetU"},
    # its keys and glassWidth are the ones that the SDK's exporter writes; the documentation shows an older form
    "ASOBO_material_geometry_decal": {
        "blendSharpnessFactor", "mode", "baseColorBlendFactor", "metallicBlendFactor", "roughnessBlendFactor",
        "normalBlendFactor", "emissiveBlendFactor", "occlusionBlendFactor", "decalChan0", "decalChan1", "decalChan2"},
    "ASOBO_material_draw_order": {"drawOrderOffset"},
    "ASOBO_material_glass_v2": {"glassWidth"},
    "ASOBO_material_windshield_v3": {
        "enabled", "scratchesNormalTexture", "microScratchesTiling", "microScratchesStrength"},
    "ASOBO_material_detail_map": {"UVScale", "detailColorTexture"},
    "ASOBO_extra_occlusion": {"extraOcclusionTexture"},
    "ASOBO_material_rain_options": {"rainDropScale", "rainDropSide"},
    "ASOBO_material_shadow_options": {"noCastShadow"},
    "ASOBO_material_invisible": {"enabled"},
    "ASOBO_material_environment_occluder": {"enabled"},
}


def unknown(document):
    """The keys, vertex attributes and extensions that are not in the tables, as sentences."""
    found = set()

    def look(value, path):
        if isinstance(value, list):
            for inner in value:
                look(inner, path + "[]")
        elif isinstance(value, dict):
            for key, inner in value.items():
                here = path + "." + key if path else key
                if key == "extensions":
                    extensions(inner)
                elif path.endswith(".attributes"):
                    if key not in ATTRIBUTES:
                        found.add("unknown vertex attribute " + key)
                elif here not in CORE:
                    found.add("unknown key " + here)
                else:
                    look(inner, here)

    def extensions(entries):
        for name, inner in entries.items():
            if name not in EXTENSIONS:
                found.add("unknown extension " + name)
            else:
                found.update("unknown key %s in %s" % (key, name) for key in set(inner) - EXTENSIONS[name])
    look(document, "")
    return sorted(found)
