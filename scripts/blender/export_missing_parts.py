# Finds every part of the Z-Anatomy file that is in the file but not in the .glb files you already exported (hidden objects, collections
# that were switched off, curves) and exports them per layer: skeleton-extra.glb, joints-extra.glb, muscles-extra.glb, vessels-extra.glb,
# nerves-extra.glb, organs-extra.glb. The app and the data builder read these files when they are in models/z-anatomy/.
# Run (Windows; adapt the Blender path if needed):
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b "C:\Users\hasna\Downloads\Compressed\Z-Anatomy\Z-Anatomy\Startup.blend" -P export_missing_parts.py -- "C:\Users\hasna\Desktop\z-anatomy-export"
# Also writes missing-parts-report.txt (what went into which file).
import bpy, sys, os, json, re, struct

out = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else os.path.expanduser("~")

TOP = {  # top-level collection of the Z-Anatomy file -> layer file
    "1: Skeletal system": "skeleton", "3: Joints": "joints", "4: Muscular system": "muscles", "5: Cardiovascular system": "vessels",
    "6: Lymphoid organs": "organs", "7: Nervous system & Sense organs": "nerves", "8: Visceral systems": "organs",
}


def glb_node_names(path):
    with open(path, "rb") as f:
        head = f.read(12)
        if head[:4] != b"glTF":
            return set()
        clen, ctype = struct.unpack("<II", f.read(8))
        doc = json.loads(f.read(clen).decode("utf-8"))
    return {n.get("name", "") for n in doc.get("nodes", [])}


exported = set()
for fn in os.listdir(out):
    if fn.lower().endswith(".glb") and not fn.lower().endswith("-extra.glb"):
        exported |= glb_node_names(os.path.join(out, fn))


def has_shape(o):
    if o is None or o.data is None:
        return False
    if o.type == "MESH":
        return len(o.data.polygons) > 0
    if o.type in ("CURVE", "SURFACE"):
        return getattr(o.data, "bevel_depth", 0) > 0 or getattr(o.data, "extrude", 0) > 0 or o.type == "SURFACE"
    return False


def unhide(lc):
    lc.exclude = False
    lc.hide_viewport = False
    for c in lc.children:
        unhide(c)


unhide(bpy.context.view_layer.layer_collection)

layer_of = {}
for col in bpy.context.scene.collection.children:
    kind = TOP.get(col.name)
    if kind is None:
        continue
    for o in col.all_objects:
        layer_of.setdefault(o.name, kind)

root = bpy.data.collections.get("Arthrology")
joint_names = {o.name for o in root.all_objects} if root is not None else set()
lig = re.compile(r"ligament|retinaculum|linea alba|raphe", re.I)
skip = re.compile(r"node|muscle|nerve|artery|vein|vessel|duct", re.I)

groups = {}
for o in bpy.data.objects:
    if not has_shape(o) or o.name in exported:
        continue
    kind = "joints" if o.name in joint_names else layer_of.get(o.name)
    if kind is None and lig.search(o.name) and not skip.search(o.name):
        kind = "joints"
    if kind:
        groups.setdefault(kind, []).append(o)

report = ["already in your .glb files: %d node names" % len(exported)]
for kind, objs in sorted(groups.items()):
    for o in bpy.context.view_layer.objects:
        try:
            o.select_set(False)
        except Exception:
            pass
    ok = []
    for o in objs:
        try:
            o.hide_select = False
            o.hide_viewport = False
            o.hide_set(False)
            o.select_set(True)
            ok.append(o)
        except Exception as e:
            report.append("not selectable: %s (%s)" % (o.name, e))
    if not ok:
        continue
    bpy.context.view_layer.objects.active = ok[0]
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(out, kind + "-extra.glb"), export_format="GLB", use_selection=True,
        export_apply=True, export_yup=True, export_cameras=False, export_lights=False,
        export_draco_mesh_compression_enable=False)
    report.append("")
    report.append("%s-extra.glb: %d new parts" % (kind, len(ok)))
    report.extend(sorted(o.name for o in ok))
with open(os.path.join(out, "missing-parts-report.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(report) + "\n")
print("done:", {k: len(v) for k, v in groups.items()})
