# Builds assets/backpack.glb: a padded nylon school backpack, modelled in code (no downloaded assets).
#   blender -b --factory-startup -P tools/make_backpack.py -- <out.glb>
# Size about 31 x 42 x 17 cm, origin at the bottom centre, front = -Y in Blender (+Z in three.js).
# Materials the game recolours: "Fabric" (main colour), "FabricDark" (pocket, bottom: darker shade of it).
# Fixed: "Webbing" (black straps), "Zip" (metal pulls), "ZipTape" (dark zip teeth).
# The weave normal map is generated here (twill pattern), so everything is ours: CC0 like the rest of the repo.
import bpy, bmesh, math, sys, os, tempfile
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene

# ---------------- weave normal map (nylon twill) ----------------
def weave_normal(n=512, cells=24):
    y, x = np.mgrid[0:n, 0:n] / n * cells
    # 2/2 twill: diagonal ribs, plus fine warp/weft threads
    rib = np.sin((x + y) * np.pi) * 0.55
    warp = np.sin(x * 2 * np.pi * 2) * 0.25 * (np.sin(y * np.pi) > 0)
    weft = np.sin(y * 2 * np.pi * 2) * 0.25 * (np.sin(y * np.pi) <= 0)
    rng = np.random.default_rng(3)
    h = rib + warp + weft + rng.normal(0, 0.04, (n, n))
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.9
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.9
    nz = np.ones_like(h)
    L = np.sqrt(dx * dx + dy * dy + nz)
    rgb = np.stack([(-dx / L) * 0.5 + 0.5, (dy / L) * 0.5 + 0.5, (nz / L) * 0.5 + 0.5, np.ones_like(h)], -1)
    img = bpy.data.images.new("weave_nor", n, n, alpha=False)
    img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(rgb[::-1].astype(np.float32).ravel())
    p = os.path.join(tempfile.gettempdir(), "fml_weave_nor.png")
    img.filepath_raw = p; img.file_format = "PNG"; img.save()
    return img

NOR = weave_normal()

def mat(name, col, rough, metal=0.0, nor=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if nor:
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = NOR
        nm = m.node_tree.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = nor
        m.node_tree.links.new(t.outputs["Color"], nm.inputs["Color"]); m.node_tree.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    return m

M_FAB = mat("Fabric", (0.8, 0.8, 0.8), 0.78, nor=0.35)
M_DARK = mat("FabricDark", (0.45, 0.45, 0.45), 0.82, nor=0.35)
M_WEB = mat("Webbing", (0.025, 0.026, 0.03), 0.7, nor=0.8)
M_ZIP = mat("Zip", (0.75, 0.75, 0.76), 0.3, metal=1.0)
M_TAPE = mat("ZipTape", (0.03, 0.03, 0.035), 0.55)

PARTS = []

def link(ob):
    S.collection.objects.link(ob); PARTS.append(ob); return ob

def soft_box(name, sx, sy, sz, loc, crease=0.5, cuts=3, level=2, bulge_front=0.0, bulge_back=0.0, dome=0.0, m=M_FAB):
    """Pillowy box: subdivided cube with creased edges, subsurf applied, then the front/back panels puffed out."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    cr = bm.edges.layers.float.get("crease_edge") or bm.edges.layers.float.new("crease_edge")
    for e in bm.edges:                                # crease only the cube's 12 outer edges
        a, b = e.verts[0].co, e.verts[1].co
        on = sum(1 for k in range(3) if abs(abs(a[k]) - 0.5) < 1e-4 and abs(abs(b[k]) - 0.5) < 1e-4)
        e[cr] = crease if on >= 2 else 0.0
    bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me))
    sd = ob.modifiers.new("s", "SUBSURF"); sd.levels = level; sd.render_levels = level
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier="s"); ob.select_set(False)
    for v in me.vertices:
        x, y, z = v.co
        u, w = min(1, abs(x) / 0.5), min(1, abs(z) / 0.5)
        k = (1 - u * u) * (1 - w * w)
        if y < 0: y -= bulge_front * k
        else: y += bulge_back * k
        if dome and z > 0:                            # rounded top: narrower and lower toward the top corners
            zt = z / 0.5
            x *= 1 - dome * 0.22 * zt ** 3
            z -= dome * 0.16 * (x / 0.5) ** 2 * zt ** 2
            y *= 1 - dome * 0.25 * zt ** 4
        v.co = Vector((x * sx, y * sy, z * sz)) + Vector(loc)
    me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    return ob

def tube(name, pts, r, m, cyclic=False):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 3
    sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    sp.use_cyclic_u = cyclic; cu.use_fill_caps = True
    ob = link(bpy.data.objects.new(name, cu)); cu.materials.append(m); return ob

def strip(name, pts, side, w, t, m):
    """Flat strap swept along pts; 'side' gives the width direction at each point (a Vector or a function)."""
    bm = bmesh.new(); rings = []
    for i, p in enumerate(pts):
        p = Vector(p); T = (Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(i - 1, 0)])).normalized()
        X = (side(i) if callable(side) else Vector(side)).normalized()
        N = T.cross(X).normalized(); X = N.cross(T).normalized()
        ring = []
        for a in range(12):                         # rounded-rectangle section
            th = a / 12 * 2 * math.pi
            cx, cy = math.cos(th), math.sin(th)
            sx = math.copysign(abs(cx) ** 0.35, cx) * w / 2; sy = math.copysign(abs(cy) ** 0.35, cy) * t / 2
            ring.append(bm.verts.new(p + X * sx + N * sy))
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        for a in range(12):
            bm.faces.new((r0[a], r0[(a + 1) % 12], r1[(a + 1) % 12], r1[a]))
    for r in (rings[0], rings[-1]): bm.faces.new(r if r is rings[-1] else list(reversed(r)))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(m)
    for pl in me.polygons: pl.use_smooth = True
    return link(bpy.data.objects.new(name, me))

def box(name, size, loc, m, rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me)); ob.scale = size; ob.location = loc; ob.rotation_euler = rot
    bv = ob.modifiers.new("b", "BEVEL"); bv.width = min(size) * 0.3; bv.segments = 2
    me.materials.append(m); return ob

def on_surface(ob, pts, push=0.0025, frm=Vector((0, 0, 0.2))):
    """Project points onto an object's surface (ray from 'frm' outward through each point), lifted by 'push'."""
    dg = bpy.context.evaluated_depsgraph_get(); tree = BVHTree.FromObject(ob, dg)
    out = []
    for p in pts:
        p = Vector(p); d = (p - frm).normalized()
        hit = tree.ray_cast(frm + d * 2.0, -d)          # from outside, back toward the centre
        out.append(tuple(hit[0] + hit[1] * push) if hit[0] else tuple(p))
    return out

# ---------------- main body ----------------
W, D, H = 0.31, 0.15, 0.42
body = soft_box("Body", W, D, H, (0, 0, H / 2), crease=0.35, cuts=6, level=2, bulge_front=0.45, bulge_back=0.12, dome=1.0)
# darker bottom panel
for p in body.data.polygons:
    if p.center.z < 0.045: p.material_index = 1
body.data.materials.append(M_DARK)

# main zip: a loop over the top and down both sides, in the side-seam plane (y ~ -0.01)
zp = [(math.sin(a) * 0.4, -0.012, H / 2 + math.cos(a) * 0.4) for a in np.linspace(-1.72, 1.72, 60)]
zp = [p for p in zp if p[2] > 0.12]
zl = on_surface(body, zp, push=0.002, frm=Vector((0, -0.012, 0.2)))
tube("MainZip", zl, 0.0042, M_TAPE)
# second zip a little behind it (two-compartment look)
zp2 = [(math.sin(a) * 0.4, 0.03, H / 2 + math.cos(a) * 0.4) for a in np.linspace(-1.5, 1.5, 50)]
zp2 = [p for p in zp2 if p[2] > 0.2]
tube("Zip2", on_surface(body, zp2, push=0.002, frm=Vector((0, 0.03, 0.2))), 0.0035, M_TAPE)
# piping seam along the front panel border
pip = []
for a in np.linspace(0, 2 * math.pi, 80):
    pip.append((math.cos(a) * 0.13, -0.2, 0.2 + math.sin(a) * 0.185))
tube("Piping", on_surface(body, pip, push=0.0015, frm=Vector((0, 0.0, 0.2))), 0.002, M_DARK, cyclic=True)

# ---------------- front pocket ----------------
pk = soft_box("Pocket", 0.235, 0.06, 0.19, (0, -D / 2 - 0.05, 0.125), crease=0.4, cuts=5, level=2, bulge_front=0.6, dome=0.5, m=M_DARK)
pz = [(x, -0.3, 0.2 + 0.012 * math.cos(x / 0.1 * 1.4)) for x in np.linspace(-0.1, 0.1, 30)]
pzl = on_surface(pk, pz, push=0.002, frm=Vector((0, -0.08, 0.205)))
tube("PocketZip", pzl, 0.0038, M_TAPE)
# pocket zip pull, hanging down from the right end
end = Vector(pzl[-4])
box("PocketPull", (0.012, 0.004, 0.026), end + Vector((0, -0.004, -0.016)), M_ZIP)
box("PocketPullTab", (0.014, 0.005, 0.022), end + Vector((0, -0.005, -0.038)), M_WEB)
# brand patch (rubber) on the pocket
patch = on_surface(pk, [(0, -0.4, 0.12)], push=0.002, frm=Vector((0, -0.08, 0.12)))[0]
box("Patch", (0.05, 0.006, 0.022), patch, M_WEB)

# main zip pulls near the top
for s in (-1, 1):
    q = Vector(zl[len(zl) // 2 + s * 6])
    box(f"MainPull{s}", (0.011, 0.004, 0.024), q + Vector((0, -0.006, -0.01)), M_ZIP, rot=(0, s * 0.3, 0))
    box(f"MainPullTab{s}", (0.013, 0.005, 0.03), q + Vector((s * 0.006, -0.008, -0.035)), M_WEB, rot=(0, s * 0.3, 0))

# ---------------- side mesh pockets ----------------
for s in (-1, 1):
    sp = soft_box(f"Side{s}", 0.035, 0.11, 0.13, (s * (W / 2 - 0.004), 0.0, 0.085), crease=0.45, cuts=3, level=2, m=M_DARK)
    tube(f"SideHem{s}", [(s * (W / 2 + 0.017), y, 0.15) for y in np.linspace(-0.05, 0.05, 8)], 0.004, M_WEB)

# ---------------- back: padded straps + top handle ----------------
yb = D / 2 + 0.008
for s in (-1, 1):
    pts = []
    for k in np.linspace(0, 1, 26):                   # from the top of the back, bowing out, down to the bottom corner
        z = 0.385 - k * 0.34
        x = s * (0.045 + 0.055 * k)
        y = yb + 0.012 + math.sin(k * math.pi) * 0.075
        pts.append((x, y, z))
    strip(f"Strap{s}", pts, (1, 0, 0), 0.058, 0.014, M_WEB)
    # thin webbing tail with a buckle at the bottom
    tail = [(s * (0.1 + 0.012 * k), yb + 0.012, 0.045 - k * 0.03) for k in np.linspace(0, 1, 6)]
    strip(f"Tail{s}", tail, (1, 0, 0), 0.026, 0.003, M_WEB)
    box(f"Buckle{s}", (0.03, 0.008, 0.016), (s * 0.1, yb + 0.014, 0.05), M_TAPE)
    # anchor where the strap meets the bottom
    box(f"Anchor{s}", (0.04, 0.012, 0.03), (s * 0.12, yb + 0.004, 0.025), M_DARK)
# back padding panel
soft_box("BackPad", 0.24, 0.025, 0.3, (0, yb - 0.006, 0.22), crease=0.45, cuts=4, level=2, bulge_back=0.6, m=M_DARK)
# top grab handle
hp = [(0.045 * math.cos(a), yb - 0.01, 0.405 + 0.032 * math.sin(a)) for a in np.linspace(0, math.pi, 16)]
strip("Handle", hp, (0, 1, 0), 0.024, 0.006, M_WEB)

# ---------------- UVs (box projection, ~12 cm per tile so the weave reads at desk distance) ----------------
for ob in PARTS:
    if ob.type != "MESH": continue
    bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=0.22, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_apply=True,
                          export_image_format="JPEG", export_jpeg_quality=85, export_yup=True)
print("backpack:", OUT, os.path.getsize(OUT) // 1024, "KB,", len(PARTS), "parts")
