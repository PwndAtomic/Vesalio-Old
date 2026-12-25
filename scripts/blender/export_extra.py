# Run with Blender (see README, "More from the Z-Anatomy file"):
#   blender.exe -b Startup.blend -P export_extra.py -- "C:\\Users\\hasna\\Desktop\\z-anatomy-export"
# Makes these files in that folder:
#   joints-tree.json   the joint collections of the file (Arthrology) with the names of the meshes in each one
#   insertions.glb     the muscle attachment areas (collection "2: Muscular insertions")
#   regions.glb        the regions of the body (collection "9: Regions of human body")
#   reference.glb      reference lines, planes and movements
#   cross-sections.json  names and positions of the cross section planes (no faces, so no model)
import bpy, sys, os, json

out = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else os.path.expanduser("~")
os.makedirs(out, exist_ok=True)


def has_faces(o):
    return o is not None and o.type == "MESH" and o.data is not None and len(o.data.polygons) > 0


def walk(col, path, rows):
    rows.append({"name": col.name, "path": list(path), "meshes": [o.name for o in col.objects if has_faces(o)]})
    for child in col.children:
        walk(child, path + [col.name], rows)


root = bpy.data.collections.get("Arthrology")
rows = []
if root is not None:
    walk(root, [], rows)
with open(os.path.join(out, "joints-tree.json"), "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False)
print("joints-tree.json:", len(rows), "collections,", sum(len(r["meshes"]) for r in rows), "mesh entries")


def unhide(lc):
    lc.exclude = False
    lc.hide_viewport = False
    for c in lc.children:
        unhide(c)


unhide(bpy.context.view_layer.layer_collection)


def export_collection(collection_name, filename):
    col = bpy.data.collections.get(collection_name)
    if col is None:
        print("collection '%s' not found: %s not made" % (collection_name, filename))
        return
    for o in bpy.context.view_layer.objects:
        if o is not None:
            o.select_set(False)
    chosen = []
    for o in list(col.all_objects):
        if not has_faces(o):
            continue
        try:
            o.hide_set(False)
            o.hide_viewport = False
            o.select_set(True)
            chosen.append(o)
        except Exception as e:
            print("cannot select", o.name, e)
    if not chosen:
        print("no meshes with faces in '%s': %s not made" % (collection_name, filename))
        return
    bpy.context.view_layer.objects.active = chosen[0]
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(out, filename), export_format="GLB", use_selection=True,
        export_apply=True, export_yup=True, export_cameras=False, export_lights=False,
        export_draco_mesh_compression_enable=False)
    print("%s: %d meshes" % (filename, len(chosen)))


export_collection("2: Muscular insertions", "insertions.glb")
export_collection("9: Regions of human body", "regions.glb")
export_collection("Reference lines, reference planes, movements", "reference.glb")

# The cross section planes have no faces, so only their names and positions are written (for information).
cs = bpy.data.collections.get("Cross section planes")
planes = []
if cs is not None:
    for o in cs.all_objects:
        if o is None:
            continue
        planes.append({"name": o.name, "type": o.type, "location": list(o.location), "rotation": list(o.rotation_euler), "dimensions": list(o.dimensions)})
with open(os.path.join(out, "cross-sections.json"), "w", encoding="utf-8") as f:
    json.dump(planes, f, ensure_ascii=False, indent=1)
print("cross-sections.json:", len(planes), "objects")
