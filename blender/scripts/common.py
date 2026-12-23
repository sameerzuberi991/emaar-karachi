"""Shared helpers for the Pearl Tower scenes (Blender 5.x, Cycles)."""
import bpy, bmesh, math, os, random, time
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.normpath(os.path.join(HERE, '..', 'assets'))
OUT = os.path.normpath(os.path.join(HERE, '..', 'renders'))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    if s.world is None: s.world = bpy.data.worlds.new('World')
    s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    s.cycles.device = 'GPU'
    s.cycles.use_adaptive_sampling = True
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.denoising_use_gpu = True
    s.cycles.max_bounces = 8; s.cycles.transparent_max_bounces = 16
    s.cycles.sample_clamp_indirect = 6
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = 'AgX - High Contrast'
    except TypeError as e: print('look:', e)
    return s

class N:
    """Tiny node-graph builder."""
    def __init__(s, tree): s.t = tree; s.x = 0
    def __call__(s, kind, inputs=None, **props):
        n = s.t.nodes.new(kind); n.location = (s.x, 0); s.x += 180
        for k, v in props.items(): setattr(n, k, v)
        for k, v in (inputs or {}).items():
            sock = n.inputs[k]
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
            else: sock.default_value = v
        return n
    def math(s, op, a, b=0.0, clamp=False):
        return s('ShaderNodeMath', {0: a, 1: b}, operation=op, use_clamp=clamp).outputs[0]
    def mix(s, f, a, b):
        n = s.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'
        for i, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[2]

HAZE = {'group': None, 'dist': 8500.0}
def new_mat(name):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    m.node_tree.nodes.clear(); return m, N(m.node_tree)

def finish(m, n, shader, haze=False, disp=None):
    out = n('ShaderNodeOutputMaterial')
    if haze:
        cam = n('ShaderNodeCameraData'); lp = n('ShaderNodeLightPath')
        d = n.math('DIVIDE', cam.outputs['View Distance'], HAZE['dist'])
        f = n.math('SUBTRACT', 1.0, n.math('EXPONENT', n.math('MULTIPLY', d, -1.0)))
        f = n.math('MULTIPLY', f, lp.outputs['Is Camera Ray'])
        g = n('ShaderNodeGroup'); g.node_tree = HAZE['group']; e = n('ShaderNodeEmission', {'Color': g.outputs[0], 'Strength': 1.0})
        shader = n('ShaderNodeMixShader', {0: f, 1: shader, 2: e.outputs[0]}).outputs[0]
    n.t.links.new(shader, out.inputs['Surface'])
    return m

def flat(name, col, rough=.5, metal=0., haze=False, bump=0., bscale=8., emit=None, estr=0., coat=0., vary=0.):
    m, n = new_mat(name); inp = {'Base Color': (*col, 1), 'Roughness': rough, 'Metallic': metal, 'Coat Weight': coat}
    if emit: inp['Emission Color'] = (*emit, 1); inp['Emission Strength'] = estr
    geo = n('ShaderNodeNewGeometry')
    if vary:
        r = n('ShaderNodeObjectInfo').outputs['Random']
        inp['Base Color'] = n('ShaderNodeHueSaturation', {'Value': n.math('ADD', 1 - vary, n.math('MULTIPLY', r, 2 * vary)), 'Color': (*col, 1)}).outputs[0]
    if bump:
        t = n('ShaderNodeTexNoise', {'Vector': geo.outputs['Position'], 'Scale': bscale, 'Detail': 6})
        inp['Normal'] = n('ShaderNodeBump', {'Height': t.outputs[0], 'Strength': bump, 'Distance': .02}).outputs[0]
    return finish(m, n, n('ShaderNodeBsdfPrincipled', inp).outputs[0], haze)

def tex(name, folder, size=2.0, tint=None, tint_f=0., rough=None, haze=False, bump=1., world=False, sat=1., val=1., coat=0.):
    """Box-projected PBR texture; `size` = metres per tile."""
    m, n = new_mat(name); d = os.path.join(ASSETS, 'tex', folder)
    co = n('ShaderNodeNewGeometry').outputs['Position'] if world else n('ShaderNodeTexCoord').outputs['Object']
    v = n('ShaderNodeMapping', {'Vector': co, 'Scale': (1 / size,) * 3}).outputs[0]
    def im(f, cs):
        i = n('ShaderNodeTexImage', {'Vector': v}, projection='BOX', projection_blend=.15)
        i.image = bpy.data.images.load(os.path.join(d, f + '.jpg'), check_existing=True); i.image.colorspace_settings.name = cs
        return i.outputs[0]
    c = n('ShaderNodeHueSaturation', {'Color': im('diff', 'sRGB'), 'Saturation': sat, 'Value': val}).outputs[0]
    if tint: c = n.mix(tint_f, c, (*tint, 1))
    inp = {'Base Color': c, 'Coat Weight': coat}
    inp['Roughness'] = im('rough', 'Non-Color') if rough is None and os.path.exists(os.path.join(d, 'rough.jpg')) else (rough or .5)
    if bump and os.path.exists(os.path.join(d, 'nor.jpg')):
        # Box projection has no tangent space, so drive a bump from the diffuse luminance instead of the normal map.
        inp['Normal'] = n('ShaderNodeBump', {'Height': c, 'Strength': .25 * bump, 'Distance': .01}).outputs[0]
    return finish(m, n, n('ShaderNodeBsdfPrincipled', inp).outputs[0], haze)

def thin_fresnel(n, f0=.045):
    # Schlick on |cos|: the Fresnel node turns fully reflective on back faces of thin panes
    w = n('ShaderNodeLayerWeight', {'Blend': .5}).outputs['Facing']
    return n.math('ADD', f0, n.math('MULTIPLY', n.math('POWER', w, 5.), 1 - f0), True)

def coll(name, parent=None):
    c = bpy.data.collections.new(name); (parent or bpy.context.scene.collection).children.link(c); return c

class Mesh:
    """Accumulates boxes/prisms with material slots into a single mesh."""
    def __init__(s): s.v = []; s.f = []; s.m = []; s.mats = []
    def slot(s, mat):
        if mat not in s.mats: s.mats.append(mat)
        return s.mats.index(mat)
    def add(s, vs, fs, mat):
        o = len(s.v); s.v += [tuple(v) for v in vs]; s.f += [tuple(i + o for i in f) for f in fs]; s.m += [s.slot(mat)] * len(fs)
    def box(s, c, size, mat, rot=0.):
        x, y, z = (k / 2 for k in size); cs, sn = math.cos(rot), math.sin(rot)
        vs = [(c[0] + a * x * cs - b * y * sn, c[1] + a * x * sn + b * y * cs, c[2] + d * z) for d in (-1, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        s.add(vs, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat)
    def prism(s, poly, z0, z1, mat, caps=True):
        k = len(poly); vs = [(x, y, z0) for x, y in poly] + [(x, y, z1) for x, y in poly]
        fs = [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)]
        if caps: fs += [tuple(reversed(range(k))), tuple(range(k, 2 * k))]
        s.add(vs, fs, mat)
    def wall(s, a, b, z0, z1, t, mat, off=0.):
        """Upright slab running a->b, thickness t, pushed `off` along the outward (right-hand) normal."""
        dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy); nx, ny = dy / L, -dx / L
        s.box(((a[0] + b[0]) / 2 + nx * off, (a[1] + b[1]) / 2 + ny * off, (z0 + z1) / 2), (L, t, z1 - z0), mat, math.atan2(dy, dx))
    def obj(s, name, col=None, bevel=0., smooth=False):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f)
        for m in s.mats: me.materials.append(m)
        me.polygons.foreach_set('material_index', s.m)
        if smooth: me.polygons.foreach_set('use_smooth', [True] * len(s.f))
        me.update(); o = bpy.data.objects.new(name, me); (col or bpy.context.scene.collection).objects.link(o)
        if bevel:
            b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
        return o

def offset(poly, d):
    """Offset a CCW polygon outwards by d."""
    r = []; k = len(poly)
    for i in range(k):
        p, q, w = Vector(poly[i - 1]), Vector(poly[i]), Vector(poly[(i + 1) % k])
        e1, e2 = (q - p).normalized(), (w - q).normalized()
        n1, n2 = Vector((e1.y, -e1.x)), Vector((e2.y, -e2.x)); b = n1 + n2; b /= max(b.length_squared / 2, .3)
        r.append(tuple(q + b * d))
    return r

def inst(o, col, loc, rot=0., scale=1., name=None):
    i = bpy.data.objects.new(name or o.name + '_i', o.data); col.objects.link(i)
    i.location = loc; i.rotation_euler = (0, 0, rot); i.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    for m in o.modifiers:
        if m.type == 'BEVEL':
            b = i.modifiers.new('b', 'BEVEL'); b.width = m.width; b.segments = m.segments; b.limit_method = 'ANGLE'
    return i

def camera(name='cam', lens=35.):
    c = bpy.data.cameras.new(name); o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(o)
    c.lens = lens; c.clip_end = 60000; c.clip_start = .05; bpy.context.scene.camera = o; return o

def aim(o, pos, target):
    o.location = pos; o.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()

def sky_stack(n, names, vec, out, sub=''):
    acc = None
    for nm in names:
        m = n('ShaderNodeMapping', {'Vector': vec}); e = n('ShaderNodeTexEnvironment', {'Vector': m.outputs[0]})
        e.image = bpy.data.images.load(os.path.join(ASSETS, 'hdri', sub, nm + '.hdr'), check_existing=True)
        # grade: soft saturation lift plus a tint so blue hour can go deeper than the source photo
        hs = n('ShaderNodeHueSaturation', {'Color': e.outputs[0]}); v = n('ShaderNodeVectorMath', {0: hs.outputs[0], 1: (1, 1, 1)}, operation='MULTIPLY'); out.append((m, hs, v))
        acc = v.outputs[0] if acc is None else n('ShaderNodeVectorMath', {0: acc, 1: v.outputs[0]}, operation='ADD').outputs[0]
    return acc

def world_skies(names):
    """Blendable HDRI stack for the world, mirrored into the haze colour group. Returns fn([(rgb scale, rotation, saturation)])."""
    layers = []; t = bpy.context.scene.world.node_tree; t.nodes.clear(); n = N(t)
    acc = sky_stack(n, names, n('ShaderNodeTexCoord').outputs['Generated'], layers)
    n('ShaderNodeOutputWorld', {'Surface': n('ShaderNodeBackground', {'Color': acc}).outputs[0]})
    g = N(HAZE['group']); sep = g('ShaderNodeSeparateXYZ', {0: g('ShaderNodeNewGeometry').outputs['Incoming']})
    d = g('ShaderNodeCombineXYZ', {0: g.math('MULTIPLY', sep.outputs[0], -1.), 1: g.math('MULTIPLY', sep.outputs[1], -1.), 2: .035}).outputs[0]
    HAZE['group'].links.new(sky_stack(g, names, d, layers, 'haze'), HAZE['out'].inputs[0])
    def setw(st):
        for i, (m, hs, v) in enumerate(layers):
            col, rz, sat = st[i % len(names)]; v.inputs[1].default_value = col; m.inputs['Rotation'].default_value = (0, 0, rz); hs.inputs['Saturation'].default_value = sat
    return setw

def haze_group():
    g = bpy.data.node_groups.new('HazeSky', 'ShaderNodeTree'); g.interface.new_socket('Color', in_out='OUTPUT', socket_type='NodeSocketColor')
    HAZE['group'] = g; HAZE['out'] = g.nodes.new('NodeGroupOutput')

def import_model(name):
    """Import a Poly Haven glTF and join it into one object with its origin at the base centre."""
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, 'model', name, name + '.gltf'))
    new = [o for o in bpy.data.objects if o not in before]; ms = [o for o in new if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    xs = [v.co for v in o.data.vertices]; lo = [min(v[k] for v in xs) for k in range(3)]; hi = [max(v[k] for v in xs) for k in range(3)]
    o.data.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))); o.name = name; o['dims'] = [hi[k] - lo[k] for k in range(3)]
    for x in new:
        try:
            if x != o: bpy.data.objects.remove(x)
        except ReferenceError: pass
    o.hide_render = True; return o

# Cooling: the GPU rests for COOL seconds between sections (each Blender start) and after every WORK seconds of rendering.
# Only the pace changes, never the quality. COOL=0 turns it off.
COOL, WORK, HEAT = int(os.environ.get('COOL', 120)), int(os.environ.get('WORK', 480)), os.path.join(OUT, '.last_render')
_burst = None
def cool_down():
    global _burst
    last = os.path.getmtime(HEAT) if os.path.exists(HEAT) else 0; idle = time.time() - last
    if _burst is None or time.time() - _burst >= WORK:
        rest = COOL - idle if _burst is None else COOL
        if rest > 0: print('RENDER resting', round(rest), 's', flush=True); time.sleep(rest)
        _burst = time.time()

def render(path, w, h, spp, thr=.03, fmt='PNG', alpha=False):
    cool_down()
    s = bpy.context.scene; s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100
    s.cycles.samples = spp; s.cycles.adaptive_threshold = thr; s.render.film_transparent = alpha
    s.cycles.denoising_use_gpu = w * h < 1.5e6   # large panoramas run out of graphics memory (8 GB Mac) and come out corrupted
    s.render.image_settings.file_format = fmt
    s.render.image_settings.color_mode = 'RGBA' if alpha else 'RGB'
    s.render.filepath = path; bpy.ops.render.render(write_still=True); open(HEAT, 'w').close()
