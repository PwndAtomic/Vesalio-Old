# Finds the joint parts (ligaments, capsules, discs, menisci) that are in the Z-Anatomy file but not in joints.glb, and exports them to joints-extra.glb.
# Run (Windows, same folder as the other export files; adapt the Blender path if needed):
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b "C:\Users\hasna\Downloads\Compressed\Z-Anatomy\Z-Anatomy\Startup.blend" -P export_joints_missing.py -- "C:\Users\hasna\Desktop\z-anatomy-export"
# Result: joints-extra.glb and joints-extra-report.txt in that folder. Put joints-extra.glb in models/z-anatomy/ of the project (and of the GitHub repository).
import bpy, sys, os, json, re, struct

out = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else os.path.expanduser("~")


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
    if fn.lower().endswith(".glb") and fn.lower() != "joints-extra.glb":
        exported |= glb_node_names(os.path.join(out, fn))


def has_faces(o):
    return o is not None and o.type == "MESH" and o.data is not None and len(o.data.polygons) > 0


def unhide(lc):
    lc.exclude = False
    lc.hide_viewport = False
    for c in lc.children:
        unhide(c)


unhide(bpy.context.view_layer.layer_collection)

root = bpy.data.collections.get("Arthrology")
in_tree = {o.name for o in root.all_objects if has_faces(o)} if root is not None else set()
by_name = re.compile(r"ligament|retinaculum|linea alba|raphe", re.I)
skip = re.compile(r"node|muscle|nerve|artery|vein|vessel|duct", re.I)

chosen, names = [], []
for o in bpy.data.objects:
    if not has_faces(o) or o.name in exported:
        continue
    if o.name in in_tree or (by_name.search(o.name) and not skip.search(o.name)):
        chosen.append(o)

for o in bpy.context.view_layer.objects:
    try:
        o.select_set(False)
    except Exception:
        pass
ok = []
for o in chosen:
    try:
        o.hide_select = False
        o.hide_viewport = False
        o.hide_set(False)
        o.select_set(True)
        ok.append(o)
        names.append(o.name)
    except Exception as e:
        names.append("NOT SELECTABLE: %s (%s)" % (o.name, e))

report = ["already in the other .glb files: %d node names" % len(exported), "joint tree meshes: %d" % len(in_tree), "new meshes for joints-extra.glb: %d" % len(ok), ""] + sorted(names)
if ok:
    bpy.context.view_layer.objects.active = ok[0]
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(out, "joints-extra.glb"), export_format="GLB", use_selection=True,
        export_apply=True, export_yup=True, export_cameras=False, export_lights=False,
        export_draco_mesh_compression_enable=False)
with open(os.path.join(out, "joints-extra-report.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(report) + "\n")
print("joints-extra.glb:", len(ok), "meshes")
