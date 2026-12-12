# Builds assets/hand.glb: your first-person right hand + forearm, cut from the CC0 Quaternius
# "Universal Base Characters" male body (Superhero_Male_FullBody.gltf), with its finger bones kept so the game can curl them.
#   blender -b --factory-startup -P tools/make_hand.py -- <Superhero_Male_FullBody.gltf> <light skin png> <out.glb>
import bpy, sys, os

a = sys.argv[sys.argv.index("--") + 1:]
SRC, SKIN, OUT = a[0], a[1], a[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

arm = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
body = max(meshes, key=lambda o: len(o.data.vertices))
for o in meshes:
    if o is not body: bpy.data.objects.remove(o, do_unlink=True)

KEEP = {"hand_r", "lowerarm_r"} | {f"{f}_{k:02d}_r" for f in ("thumb", "index", "middle", "ring", "pinky") for k in (1, 2, 3)}
gi = {g.index: g.name for g in body.vertex_groups}
WRIST = arm.matrix_world @ arm.data.bones['hand_r'].head_local
ARMDIR = ((arm.matrix_world @ arm.data.bones['lowerarm_r'].head_local) - WRIST).normalized()
drop = []
for v in body.data.vertices:
    w = sum(g.weight for g in v.groups if gi.get(g.group) in KEEP)
    tot = sum(g.weight for g in v.groups) or 1
    if w / tot < 0.5 or (body.matrix_world @ v.co - WRIST).dot(ARMDIR) > 0.12: drop.append(v.index)   # only ~15 cm of forearm (the rest is in the sleeve)
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.object.mode_set(mode="OBJECT")
for i in drop: body.data.vertices[i].select = True
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.delete(type="VERT"); bpy.ops.object.mode_set(mode="OBJECT")
# unused vertex groups out
for g in list(body.vertex_groups):
    if g.name not in KEEP: body.vertex_groups.remove(g)
print("hand verts:", len(body.data.vertices))

# lighter skin texture, smaller images, constant roughness (skin)
for m in body.data.materials:
    if not m or not m.use_nodes: continue
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    for n in list(m.node_tree.nodes):
        if n.type != "TEX_IMAGE" or not n.image: continue
        lk = [l for l in m.node_tree.links if l.from_node == n]
        nm = n.image.name.lower()
        print("texture:", n.image.name, "->", [l.to_node.type + "." + l.to_socket.name for l in lk])
        if "normal" in nm:
            n.image.scale(1024, 1024)
        elif "rough" not in nm:                   # the base colour (Dark) map, maybe through a mix node: lighter skin
            n.image = bpy.data.images.load(SKIN); n.image.scale(2048, 2048)
        else:                                     # roughness map: drop it
            for l in lk: m.node_tree.links.remove(l)
            m.node_tree.nodes.remove(n)
    bsdf.inputs["Roughness"].default_value = 0.55
    m.name = "Skin"

bpy.ops.object.select_all(action="DESELECT"); body.select_set(True); arm.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_skins=True, export_animations=False,
                          export_image_format="JPEG", export_jpeg_quality=85, export_morph=False)
print("hand:", OUT, os.path.getsize(OUT) // 1024, "KB")
