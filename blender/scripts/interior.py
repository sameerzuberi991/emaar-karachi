"""Type F+ three-bedroom home. Room sizes follow the published plan: living/dining 41'x19', kitchen 9'x12', bedroom 1 14'x14'.
Axes: +x east, -y towards the sea. Rendered with a transparent film so the web viewer can put the real view for each floor behind the glass."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from exterior import glow, NIGHT, ROT, SUN_AZ
from glass import clean, looks_wrong
R = random.Random(3)
W, D, H = 12.5, 5.8, 2.95                 # living/dining
KX0, KX1, KY1 = 3.2, 8.2, D + 3.7         # open kitchen, behind the living space
BX0, BY1 = -4.7, 4.6                      # bedroom 1, west of the living room
CAMS = {'living': (4.6, 2.35, 1.5), 'dining': (9.3, 3.0, 1.5), 'kitchen': (5.7, D + .55, 1.5), 'bedroom': (-1.5, 1.7, 1.45), 'balcony': (3.6, -1.35, 1.6)}

def soft(name, size, mat, loc, rot=0., r=.09, puff=.02, seed=0):
    """Upholstered cushion: rounded, slightly crowned box."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=7, use_grid_fill=True); rr = random.Random(seed or hash(name) % 999); ph = [rr.uniform(0, 6) for _ in range(4)]
    hs = [k / 2 for k in size]; r = min(r, min(hs) * .95)
    for v in bm.verts:
        p = [v.co[k] * size[k] for k in range(3)]; c = [max(-hs[k] + r, min(hs[k] - r, p[k])) for k in range(3)]; d = Vector([p[k] - c[k] for k in range(3)])
        q = Vector(c) + (d.normalized() * r if d.length > 1e-6 else d); u, w = v.co.x * 2, v.co.y * 2; f = (1 - u * u) * (1 - w * w)
        q.z += (puff * f + .004 * math.sin(q.x * 9 + ph[0]) * math.sin(q.y * 8 + ph[1])) * (1 if v.co.z > 0 else -.3); v.co = q
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(mat); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1
    o.location = loc; o.rotation_euler = (0, 0, rot) if isinstance(rot, (int, float)) else rot; return o

def drape(name, x0, x1, y, mat, z0=.02, z1=H - .1, along='x', amp=.05):
    n = int(abs(x1 - x0) / .02); vs = []; ph = R.uniform(0, 6)
    for i in range(n + 1):
        u = x0 + (x1 - x0) * i / n; a = amp * math.sin(u * 48 + ph + .7 * math.sin(u * 7)); b = a * 1.35
        for z, k in ((z0, b), (z1, a)): vs.append((u, y + k, z) if along == 'x' else (y + k, u, z))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]); me.materials.append(mat); me.polygons.foreach_set('use_smooth', [True] * n)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def sheer(name):
    m, n = new_mat(name); d = n('ShaderNodeBsdfTranslucent', {'Color': (.86, .84, .79, 1)}); d2 = n('ShaderNodeBsdfDiffuse', {'Color': (.86, .84, .79, 1)})
    return finish(m, n, n('ShaderNodeMixShader', {0: .52, 1: n('ShaderNodeBsdfTransparent').outputs[0], 2: n('ShaderNodeMixShader', {0: .5, 1: d.outputs[0], 2: d2.outputs[0]}).outputs[0]}).outputs[0])

def cyl(name, r, h, loc, mat, seg=64, bev=.01, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc); o = bpy.context.object; o.name = name; o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; b.limit_method = 'ANGLE'
    return o

def area(loc, size, col, power, rot=(0, 0, 0), name='l'):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.color = col; l.energy = power; o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; o.visible_camera = False; o.visible_glossy = False; LIGHTS.append((l, power)); return o
LIGHTS = []

def slab():
    """Honed travertine-white slab with long soft veins and no joints."""
    m, n = new_mat('slab'); p = n('ShaderNodeMapping', {'Vector': n('ShaderNodeNewGeometry').outputs['Position'], 'Rotation': (.4, .3, .7)}).outputs[0]
    w = n('ShaderNodeTexNoise', {'Vector': p, 'Scale': 1.3, 'Detail': 9, 'Roughness': .62, 'Distortion': 1.6}).outputs[0]
    v = n.math('SUBTRACT', 1., n.math('MULTIPLY', n.math('ABSOLUTE', n.math('SUBTRACT', w, .5)), 26.), True); v2 = n('ShaderNodeTexNoise', {'Vector': p, 'Scale': 3.5, 'Detail': 8}).outputs[0]
    col = n.mix(n.math('MULTIPLY', n.math('POWER', v, 2.), .55), n.mix(v2, (.80, .77, .71, 1), (.66, .61, .53, 1)), (.30, .24, .18, 1))
    return finish(m, n, n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': .13, 'Coat Weight': .3}).outputs[0])

def art():
    """Abstract seascape: layered horizontal washes."""
    m, n = new_mat('art'); p = n('ShaderNodeNewGeometry').outputs['Position']; s = n('ShaderNodeSeparateXYZ', {0: p})
    d = n('ShaderNodeTexNoise', {'Vector': n('ShaderNodeMapping', {'Vector': p, 'Scale': (.9, 1, 3.2)}).outputs[0], 'Scale': 2.2, 'Detail': 9, 'Roughness': .62}).outputs[0]
    z = n.math('ADD', n.math('DIVIDE', n.math('SUBTRACT', s.outputs[2], 1.04), 1.17), n.math('MULTIPLY', n.math('SUBTRACT', d, .5), .55)); q = n('ShaderNodeValToRGB', {0: z}); cr = q.color_ramp
    cr.elements[0].color = (.55, .42, .27, 1); cr.elements[1].color = (.70, .66, .58, 1); cr.elements[1].position = .95
    for t, k in ((.18, (.62, .56, .46, 1)), (.27, (.05, .20, .22, 1)), (.45, (.015, .075, .10, 1)), (.53, (.42, .17, .07, 1)), (.60, (.72, .55, .40, 1))): x = cr.elements.new(t); x.color = k
    return finish(m, n, n('ShaderNodeBsdfPrincipled', {'Base Color': q.outputs[0], 'Roughness': .8, 'Normal': n('ShaderNodeBump', {'Height': d, 'Strength': .5, 'Distance': .01}).outputs[0]}).outputs[0])

def build():
    s = reset(); haze_group(); M = {}
    M['wall'] = tex('wall', 'beige_wall_001', 3, tint=(.80, .75, .67), tint_f=.72, bump=.25, rough=.85); M['ceil'] = flat('ceil', (.84, .82, .78), .9)
    M['floor'] = tex('floor', 'marble_01', 3.2, tint=(.66, .59, .49), tint_f=.35, rough=.14, bump=.02, coat=.25)
    M['oak'] = tex('oak', 'oak_veneer_01', 1.8, tint=(.40, .29, .19), tint_f=.55, bump=.3, rough=.45, sat=.7); M['wal'] = tex('wal', 'american_walnut_veneer', 1.6, bump=.3, rough=.35, val=1.05)
    M['marb'] = slab(); M['art'] = art(); M['linen'] = tex('linen', 'hessian_230', .7, tint=(.72, .65, .54), tint_f=.65, rough=.95, bump=1.2)
    M['boucle'] = tex('boucle', 'curly_teddy_natural', .6, tint=(.80, .75, .67), tint_f=.4, rough=1., bump=2.); M['rug'] = tex('rug', 'poly_wool_herringbone', .9, tint=(.55, .47, .37), tint_f=.55, rough=1., bump=2)
    M['teal'] = tex('teal', 'hessian_230', .6, tint=(.03, .16, .17), tint_f=.86, rough=.9, bump=1.); M['rust'] = tex('rust', 'hessian_230', .6, tint=(.38, .12, .04), tint_f=.85, rough=.9, bump=1.)
    M['bronze'] = flat('bronze', (.16, .11, .07), .32, .9); M['brass'] = flat('brass', (.72, .48, .20), .25, 1.); M['black'] = flat('black', (.02, .02, .022), .35); M['steel'] = flat('steel', (.55, .55, .54), .25, 1.)
    M['white'] = flat('white', (.82, .81, .78), .45); M['lampw'] = glow('lampw', (1, .60, .28), 16, False); M['cove'] = glow('cove', (1, .57, .25), 9, False); M['sheer'] = sheer('sheer')
    m, n = new_mat('gl'); f = thin_fresnel(n)
    M['gl'] = finish(m, n, n('ShaderNodeMixShader', {0: n.math('MULTIPLY', f, .8), 1: n('ShaderNodeBsdfTransparent', {'Color': (.96, .985, .975, 1)}).outputs[0], 2: n('ShaderNodeBsdfGlossy', {'Roughness': 0.}).outputs[0]}).outputs[0])
    a = Mesh(); u = Mesh(); T = .16
    # floor and ceiling (rooms + balcony)
    a.box(((BX0 + W) / 2, 4.7, -.1), (W - BX0 + .6, 10.2, .2), M['floor']); u.box(((BX0 + W) / 2, 4.7, H + .13), (W - BX0 + .6, 10.2, .2), M['ceil'])
    a.box(((BX0 + W) / 2, -1.15, -.14), (W - BX0 + .6, 2.3, .24), M['floor']); u.box(((BX0 + W) / 2, -1.15, H + .12), (W - BX0 + .6, 2.3, .3), M['ceil'])
    # living ceiling: dropped perimeter with cove light
    for c, z in (((W / 2, .4), (W, .8)), ((W / 2, D - .35), (W, .7)), ((.35, D / 2), (.7, D)), ((W - .35, D / 2), (.7, D))): u.box((c[0], c[1], H - .07), (z[0], z[1], .16), M['ceil'])
    for c, z in (((W / 2, .86), (W - 1.5, .05)), ((W / 2, D - .76), (W - 1.5, .05)), ((.76, D / 2), (.05, D - 1.6)), ((W - .76, D / 2), (.05, D - 1.6))): u.box((c[0], c[1], H + .012), (z[0], z[1], .02), M['cove'])
    # walls: west (party wall to bedroom), north with kitchen opening, kitchen box, bedroom box
    a.box((-T / 2, D / 2 + .05, H / 2), (T, D - .1, H), M['wall']); a.box((KX0 / 2, D + T / 2, H / 2), (KX0, T, H), M['wall']); a.box(((KX1 + W) / 2 + .55, D + T / 2, H / 2), (W - KX1 - 1.1, T, H), M['oak'])
    a.box((KX0 - T / 2, (D + KY1) / 2, H / 2), (T, KY1 - D, H), M['wall']); a.box((KX1 + 1.1, (D + KY1) / 2, H / 2), (T, KY1 - D, H), M['wall']); a.box(((KX0 + KX1) / 2 + .5, KY1 + T / 2, H / 2), (KX1 - KX0 + 1.6, T, H), M['wall'])
    a.box((BX0 - T / 2, BY1 / 2, H / 2), (T, BY1, H), M['wall']); a.box((BX0 / 2, BY1 + T / 2, H / 2), (-BX0, T, H), M['wall'])
    a.box((BX0 - T / 2, BY1 + T / 2, H / 2), (T, T, H), M['wall']); a.box((KX0 - T / 2, KY1 + T / 2, H / 2), (T, T, H), M['wall'])
    for x, y, w, d in ((KX0 - .08, (D + KY1) / 2, .3, KY1 - D + .3), (KX1 + 1.18, (D + KY1) / 2, .3, KY1 - D + .3), ((KX0 + KX1) / 2 + .5, KY1 + .12, KX1 - KX0 + 1.8, .3), (BX0 / 2, BY1 + .12, -BX0 + .4, .3)): u.box((x, y, H + .03), (w, d, .1), M['ceil'])
    # entry door on the kitchen passage
    a.box((KX1 + .55, KY1 - .03, 1.12), (.98, .06, 2.24), M['wal']); a.box((KX1 + .2, KY1 - .09, 1.05), (.03, .05, .5), M['brass'])
    # sea-facing glazing for living + bedroom, and the east return
    def glaze(p0, p1, y, bays, axis='x'):
        L = p1 - p0
        def P(u, w, z, su, sw, sz, mt): a.box((u, w, z) if axis == 'x' else (w, u, z), (su, sw, sz) if axis == 'x' else (sw, su, sz), mt)
        P((p0 + p1) / 2, y, H / 2, L, .012, H, M['gl']); P((p0 + p1) / 2, y, .035, L, .12, .07, M['bronze']); P((p0 + p1) / 2, y, H - .06, L, .12, .12, M['bronze'])
        for i in range(bays + 1): P(p0 + L * i / bays, y, H / 2, .06, .13, H, M['bronze'])
    glaze(0, W, 0, 6); glaze(BX0, 0, 0, 3); glaze(0, D, W, 3, 'y')
    a.box((-T / 2, -.02, H / 2), (.34, .3, H), M['wall'])
    # balcony balustrade
    a.box(((BX0 + W) / 2, -2.2, .56), (W - BX0, .014, 1.05), M['gl']); a.box(((BX0 + W) / 2, -2.2, 1.1), (W - BX0, .06, .035), M['bronze'])
    # media wall: fluted oak + marble
    a.box((.03, 2.9, H / 2), (.05, 3.0, H - .16), M['marb'])
    for i in range(18): a.box((.035, .95 + i * .024 * 1.0, H / 2 - .05), (.05, .014, H - .2), M['oak'])
    for i in range(38): a.box((.035, 4.45 + i * .034, H / 2 - .05), (.05, .02, H - .2), M['oak'])
    a.box((.075, 2.9, 1.45), (.04, 1.75, 1.0), M['black']); a.box((.28, 2.9, .38), (.5, 3.0, .28), M['wal']); a.box((.28, 2.9, .22), (.4, 2.9, .02), M['cove'])
    # kitchen: tall units, base run, marble splash, island with stools
    ky = KY1 - .32; a.box(((KX0 + KX1) / 2 - .2, ky, .45), (4.4, .62, .9), M['oak']); a.box(((KX0 + KX1) / 2 - .2, ky - .02, .92), (4.44, .68, .04), M['marb']); a.box(((KX0 + KX1) / 2 - .2, KY1 - .02, 1.24), (4.4, .03, .62), M['marb'])
    a.box(((KX0 + KX1) / 2 - .2, KY1 - .19, 2.15), (4.4, .37, 1.2), M['oak']); a.box(((KX0 + KX1) / 2 - .2, KY1 - .2, 1.54), (4.3, .05, .015), M['cove'])
    for i in range(8): a.box((KX0 + .3 + i * .55 + .27, ky - .312, .45), (.006, .012, .86), M['black']); a.box((KX0 + .3 + i * .55 + .27, KY1 - .378, 2.15), (.006, .012, 1.18), M['black'])
    a.box((5.2, ky, .945), (.78, .5, .012), M['black']); a.box((6.9, ky - .02, .935), (.7, .42, .02), M['steel']); a.box((6.9, ky + .2, 1.1), (.03, .03, .34), M['brass']); a.box((6.9, ky + .1, 1.27), (.03, .22, .03), M['brass'])
    a.box((3.62, D + 1.4, H / 2 - .1), (.66, 1.9, H - .2), M['wal']); a.box((3.955, D + 1.0, 1.25), (.012, .56, 1.1), M['black'])
    a.box((6.1, D + 1.55, .44), (2.5, .85, .88), M['marb']); a.box((6.1, D + 1.55, .905), (2.62, .98, .05), M['marb'])
    # dining table
    a.box((9.7, 3.5, .735), (2.5, 1.05, .05), M['wal'])
    for x in (8.95, 10.45): a.box((x, 3.5, .36), (.12, .66, .71), M['bronze'])
    # coffee table (two solid blocks), consoles, art
    a.box((3.35, 2.55, .17), (1.35, .8, .3), M['wal']); a.box((4.2, 2.95, .13), (.62, .62, .24), M['marb'])
    a.box((1.6, D - .03, 1.62), (1.9, .05, 1.25), M['bronze']); a.box((1.6, D - .06, 1.62), (1.82, .02, 1.17), M['art'])
    # bedroom joinery: panelled headboard wall, side tables, bench
    for i in range(7): a.box((BX0 + .05, .55 + i * .56, 1.0), (.09, .545, 2.0 - .3), M['linen'])
    a.box((BX0 + .05, 2.3, 1.9), (.12, 4.1, .03), M['brass']); a.box((BX0 + .02, 2.3, 2.4), (.03, 4.4, .95), M['oak'])
    for y in (.75, 3.75): a.box((BX0 + .32, y, .34), (.46, .55, .4), M['wal']); a.box((BX0 + .2, y, 1.42), (.09, .09, .26), M['lampw'])
    a.box((-.32, 3.1, .42), (.44, 2.1, .74), M['wal']); a.box((-.03, 3.1, 1.6), (.03, 1.3, 1.1), M['black'])
    a.obj('arch', bevel=.004); u.obj('ceiling')
    # downlights
    for x, y in [(x, y) for x in (1.8, 4.4, 7.0, 9.7) for y in (1.7, 4.1)] + [(4.4, D + .5), (6.1, D + .9), (7.8, D + .9), (KX1 + .5, KY1 - 1)]: cyl('dl', .045, .012, (x, y, H + .02), M['lampw'], 24, 0)
    # ---- soft furnishing: L sofa facing the sea and the media wall
    sx, sy = 3.3, 4.55; soft('sbase', (3.2, 1.0, .26), M['boucle'], (sx, sy, .26), 0, .1, 0); soft('sback', (3.2, .28, .46), M['boucle'], (sx, sy + .42, .58), 0, .13, 0)
    soft('sbase2', (1.0, 1.55, .26), M['boucle'], (sx + 1.12, sy - 1.2, .26), 0, .1, 0)
    for i in range(3): soft(f'seat{i}', (1.02, .82, .22), M['boucle'], (sx - 1.05 + i * 1.05, sy - .1, .47), R.uniform(-.01, .01), .09, .035, i + 1)
    soft('seatc', (.94, 1.45, .22), M['boucle'], (sx + 1.12, sy - 1.2, .47), 0, .09, .03, 9)
    for i in range(3): soft(f'bk{i}', (.98, .24, .50), M['boucle'], (sx - 1.05 + i * 1.05, sy + .24, .80), (-.16, 0, R.uniform(-.03, .03)), .11, .0, i + 20)
    for i, (x, mt, rz) in enumerate(((-1.35, 'teal', .3), (-1.0, 'linen', -.15), (.35, 'rust', .2), (1.25, 'teal', -.3), (.98, 'linen', .1))): soft(f'pl{i}', (.5, .16, .48), M[mt], (sx + x, sy + .0 + (i % 2) * .04, .82), (-.35, .06, rz), .075, 0, i + 40)
    soft('rug', (4.3, 3.0, .024), M['rug'], (3.1, 2.75, .012), 0, .01, 0); soft('rug2', (3.2, 3.4, .022), M['rug'], (-2.9, 2.2, .011), 0, .01, 0)
    # bed
    soft('bedb', (2.15, 2.0, .3), M['linen'], (BX0 + 1.25, 2.25, .22), 0, .05, 0); soft('matt', (2.06, 1.92, .26), M['white'], (BX0 + 1.27, 2.25, .48), 0, .09, .01); soft('duv', (1.5, 2.12, .13), M['white'], (BX0 + 1.62, 2.25, .62), 0, .06, .045, 5); soft('thr', (.62, 2.2, .06), M['teal'], (BX0 + 2.0, 2.25, .69), 0, .028, .03, 6)
    for i, y in enumerate((1.75, 2.75)): soft(f'pw{i}', (.46, .74, .2), M['white'], (BX0 + .42, y, .74), (0, -.5, 0), .1, .04, i + 60); soft(f'pq{i}', (.42, .6, .18), M['linen'], (BX0 + .68, y, .76), (0, -.75, .05), .09, .04, i + 70)
    # curtains
    for x0, x1 in ((.12, 1.0), (W - 1.0, W - .15), (-4.55, -3.8), (-1.0, -.32)): drape('cu', x0, x1, .24, M['linen'])
    for x0, x1 in ((1.0, 1.9), (W - 1.7, W - 1.0)): drape('sh', x0, x1, .2, M['sheer'], amp=.035)
    drape('cue', D - 1.0, D - .1, W - .26, M['linen'], along='y')
    # models
    P = {}
    def put(nm, loc, rot=0., h=None):
        if nm not in P: P[nm] = import_model(nm)
        o = P[nm]; return inst(o, bpy.context.scene.collection, loc, rot, (h / o['dims'][2]) if h else 1.)
    put('mid_century_lounge_chair', (1.75, 1.35, 0), 2.6, 1.02); put('modern_arm_chair_01', (5.6, 1.15, 0), -2.75 + math.pi, .84); put('potted_plant_02', (6.6, .75, 0), .5, 1.15); put('potted_plant_01', (.6, .62, 0), 0, 1.5); put('potted_plant_02', (W - .8, .8, 0), 2, 1.35)
    put('ceramic_vase_01', (3.05, 2.5, .32), 0, .34); put('wooden_bowl_01', (3.75, 2.45, .32), .6, .11); put('ceramic_vase_03', (.3, 4.1, .52), 0, .42); put('brass_vase_01', (.3, 1.7, .52), 0, .34); put('ceramic_vase_01', (9.7, 3.5, .76), 1, .36); put('wooden_bowl_01', (6.6, D + 1.55, .93), 1, .13)
    for x in (8.95, 9.7, 10.45): put('dining_chair_02', (x, 2.72, 0), math.pi, 1.0); put('dining_chair_02', (x, 4.28, 0), 0, 1.0)
    put('modern_ceiling_lamp_01', (9.2, 3.5, H - 1.2), 0, 1.25); put('modern_ceiling_lamp_01', (10.2, 3.5, H - 1.2), 0, 1.25); put('potted_plant_02', (BX0 + 4.1, .7, 0), 1, 1.1); put('mid_century_lounge_chair', (-1.2, .95, 0), 2.4, 1.0)
    for x in (5.4, 6.1, 6.8): cyl('st', .19, .07, (x, D + .78, .68), M['wal'], 48, .02); cyl('st2', .02, .64, (x, D + .78, .33), M['bronze'], 24, 0); cyl('st3', .17, .015, (x, D + .78, .01), M['bronze'], 48, .004)
    for x in (5.4, 6.1, 6.8): cyl('pd', .13, .2, (x, D + 1.55, 1.95), M['brass'], 64, .004, .05); cyl('pc', .004, H - 2.05, (x, D + 1.55, (H + 2.05) / 2), M['black'], 8, 0); cyl('pb', .1, .01, (x, D + 1.55, 1.853), M['lampw'], 48, 0)
    # floor lamp beside the sofa
    cyl('fl1', .16, .03, (1.35, 5.2, .015), M['bronze'], 48, .005); cyl('fl2', .012, 1.55, (1.35, 5.2, .8), M['bronze'], 16, 0); cyl('fl3', .24, .3, (1.35, 5.2, 1.68), M['lampw'], 64, 0, .19)
    # balcony furniture
    put('modern_arm_chair_01', (2.3, -1.15, 0), -.5, .8); put('modern_arm_chair_01', (4.9, -1.15, 0), .5, .8); cyl('bt', .3, .04, (3.6, -1.75, .42), M['marb'], 64, .008); cyl('bt2', .03, .42, (3.6, -1.75, .21), M['bronze'], 24, 0); put('potted_plant_02', (.7, -1.4, 0), 0, 1.1); put('potted_plant_02', (7.9, -1.5, 0), 0, 1.2)
    # practical lights
    warm = (1, .62, .34)
    for x, y, p in ((3.2, 2.7, 60), (9.7, 3.4, 55), (6.1, D + 1.4, 45), (-2.3, 2.3, 38)): area((x, y, H - .12), (2.2, 1.6), warm, p)
    area((3.4, D + 2.5, 1.5), (.1, .1), warm, 0); area((5.4, KY1 - .22, 1.5), (4.0, .05), warm, 16)
    cam = bpy.data.objects.new('pano', bpy.data.cameras.new('pano')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'PANO'
    try: cam.data.panorama_type = 'EQUIRECTANGULAR'
    except AttributeError: cam.data.cycles.panorama_type = 'EQUIRECTANGULAR'
    cam.data.clip_start = .02
    sky = world_skies(['kloppenheim_06_puresky', 'industrial_sunset_02_puresky', 'qwantani_dusk_2_puresky', 'qwantani_dusk_2_puresky'])
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.angle = .02; s.collection.objects.link(sun); s.render.use_persistent_data = True
    return s, cam, sky, sun

def light(s, sky, sun, t):
    """Same clock as exterior.py: 0 late afternoon, 1 sunset, 2 dusk, 3 night."""
    tint = ((1.6, 1.52, 1.45), (1.7, 1.25, .95), (.60, .50, .60), (.05, .065, .13)); sky([(tuple((k if i == t else 0) for k in tint[i]), ROT[i], (1.05, 1.15, 1.15, 1.2)[i]) for i in range(4)])
    az, el = math.radians(SUN_AZ), math.radians((26, 7, -3, -8)[t]); d = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el))); sun.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    sun.data.energy = (5.5, 6.0, 0, 0)[t]; sun.data.color = ((1, .84, .64), (1, .48, .19), (1, 1, 1), (1, 1, 1))[t]
    k = (.35, .6, .85, .8)[t]
    for sock, full in NIGHT: sock.default_value = full * k
    for l, p in LIGHTS: l.energy = p * k
    s.view_settings.exposure = (.55, .55, .75, .8)[t]

if __name__ == '__main__':
    import time; a = sys.argv[sys.argv.index('--') + 1:]; s, cam, sky, sun = build(); w, spp, folder = int(a[0]), int(a[1]), a[2]
    if a[3] == 'tour':   # cutaway home that the camera sinks into; ceiling and hanging parts removed
        N_T = 30; light(s, sky, sun, 1); cam.data.type = 'PERSP'; cam.data.lens = 32; s.view_settings.exposure = .35
        for o in bpy.data.objects:
            if o.name.startswith(('ceiling', 'dl', 'pc', 'modern_ceiling')): o.hide_render = True
        for l, p in LIGHTS: l.energy = 0
        only = [int(x) for x in a[4:]] or range(0, N_T, int(os.environ.get('STEP', 1)))
        for i in only:
            f = os.path.join(OUT, folder, f'{i:04d}.png')
            if folder != 'test' and os.path.exists(f): continue
            k = i / (N_T - 1); k = k * k * (3 - 2 * k); aim(cam, Vector((7.5, -13.5, 17.5)).lerp(Vector((5.4, -5.2, 5.0)), k), Vector((3.6, 3.4, 0)).lerp(Vector((4.6, 3.4, .9)), k)); t0 = time.time()
            render(f[:-4] + '.tmp.png', w, w * 9 // 16, spp, .06, alpha=True); os.rename(f[:-4] + '.tmp.png', f); print('RENDER', f, round(time.time() - t0, 1), flush=True)
        sys.exit()
    for job in a[3:]:   # room:t   or   room:t:yawdeg for a flat preview
        q = job.split(':'); t = int(q[1]); light(s, sky, sun, t); cam.location = CAMS[q[0]]; t0 = time.time()
        if len(q) > 2: cam.data.type = 'PERSP'; cam.data.lens = 20; cam.rotation_euler = (math.radians(86), 0, math.radians(float(q[2]))); path, h, al = f'{q[0]}_{t}_{q[2]}.png', w * 9 // 16, False
        else: cam.data.type = 'PANO'; cam.rotation_euler = (math.pi / 2, 0, math.pi); path, h, al = f'{q[0]}_{t}.png', w // 2, True   # image centre looks out to sea
        f = os.path.join(OUT, folder, path)
        if folder != 'test' and os.path.exists(f): continue
        render(f[:-4] + '.tmp.png', w, h, spp, .04, alpha=al); al and clean(f[:-4] + '.tmp.png'); ref = os.path.join(OUT, 'draft', 'panos', path)
        if folder == 'panos' and os.path.exists(ref) and looks_wrong(f[:-4] + '.tmp.png', ref): print('RENDER Error: corrupted', path, flush=True); os.rename(f[:-4] + '.tmp.png', f[:-4] + '.bad.tmp.png'); continue
        os.rename(f[:-4] + '.tmp.png', f); print('RENDER', path, round(time.time() - t0, 1), flush=True)
