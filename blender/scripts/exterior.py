"""Pearl Tower exterior: geometry traced from Emaar's published key plan and elevations.
Floor count (20 typical + 3 penthouse) is read off the brochure elevation, not a published figure."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import numpy as np
R = random.Random(7)
FT = [(-24.0, -12.4), (-6.8, -14.2), (21.8, -13.4), (23.9, 12.8), (6.8, 14.1), (-22.1, 13.7)]   # SW, S-kink, SE, NE, N-kink, NW
PH = [(-13, -10.2), (-6, -11.4), (17.5, -10.8), (19.2, 9.2), (4, 10.8), (-11.8, 10.4)]
LAND = 3.0; POD = 9.0; FH = 3.6; NF = 20; NP = 3; BASE = LAND + POD
def fz(i): return BASE + (i - 1) * FH          # floor-level z of floor i (1-based)
NIGHT = []                                      # (emission node socket, full strength)
def lerp(a, b, t): return a + (b - a) * t
def pt(a, b, t): return (lerp(a[0], b[0], t), lerp(a[1], b[1], t))

def glass_mat(name, tint, haze=True):
    m, n = new_mat(name)
    tr = n('ShaderNodeBsdfTransparent', {'Color': (*tint, 1)}); gl = n('ShaderNodeBsdfGlossy', {'Color': (.93, .98, 1, 1), 'Roughness': .015})
    pos = n('ShaderNodeNewGeometry').outputs['Position']
    nz = n('ShaderNodeTexNoise', {'Vector': pos, 'Scale': .35, 'Detail': 1})
    gl_n = n('ShaderNodeBump', {'Height': nz.outputs[0], 'Strength': .05, 'Distance': .08}); n.t.links.new(gl_n.outputs[0], gl.inputs['Normal'])
    f = thin_fresnel(n, .10)
    return finish(m, n, n('ShaderNodeMixShader', {0: n.math('ADD', f, .04, True), 1: tr.outputs[0], 2: gl.outputs[0]}).outputs[0], haze)

def lit_mat(name, dark, warm, strength, share, haze=True):
    """Room surface whose light is on for a random `share` of islands."""
    m, n = new_mat(name); g = n('ShaderNodeNewGeometry'); o = n('ShaderNodeObjectInfo')
    r = n.math('FRACT', n.math('ADD', n.math('MULTIPLY', g.outputs['Random Per Island'], 7.31), n.math('MULTIPLY', o.outputs['Random'], 13.7)))
    on = n.math('LESS_THAN', r, share); lvl = n.math('ADD', .35, n.math('MULTIPLY', n.math('FRACT', n.math('MULTIPLY', r, 57.3)), .9))
    k = n('ShaderNodeMath', {0: n.math('MULTIPLY', on, lvl), 1: 0.}, operation='MULTIPLY'); NIGHT.append((k.inputs[1], strength))
    b = n('ShaderNodeBsdfPrincipled', {'Base Color': (*dark, 1), 'Roughness': .8, 'Emission Color': (*warm, 1), 'Emission Strength': k.outputs[0]})
    return finish(m, n, b.outputs[0], haze)

def glow(name, col, strength, haze=True):
    m, n = new_mat(name); e = n('ShaderNodeEmission', {'Color': (*col, 1), 'Strength': 0.}); NIGHT.append((e.inputs['Strength'], strength))
    return finish(m, n, n('ShaderNodeAddShader', {0: e.outputs[0], 1: n('ShaderNodeBsdfDiffuse', {'Color': (.6, .6, .6, 1)}).outputs[0]}).outputs[0], haze)

def screen_mat():
    """Bronze mashrabiya: voronoi cell edges kept, cell interiors cut away."""
    m, n = new_mat('screen'); p = n('ShaderNodeTexCoord').outputs['Object']
    v = n('ShaderNodeTexVoronoi', {'Vector': p, 'Scale': 2.6}, feature='DISTANCE_TO_EDGE')
    a = n.math('LESS_THAN', v.outputs['Distance'], .11)
    b = n('ShaderNodeBsdfPrincipled', {'Base Color': (.23, .165, .11, 1), 'Metallic': .55, 'Roughness': .42})
    return finish(m, n, n('ShaderNodeMixShader', {0: a, 1: n('ShaderNodeBsdfTransparent').outputs[0], 2: b.outputs[0]}).outputs[0], True)

def net_mat():
    m, n = new_mat('net'); w = n('ShaderNodeTexNoise', {'Vector': n('ShaderNodeTexCoord').outputs['Object'], 'Scale': .5, 'Detail': 3}).outputs[0]
    d = n('ShaderNodeBsdfPrincipled', {'Base Color': (.025, .11, .065, 1), 'Roughness': .9, 'Normal': n('ShaderNodeBump', {'Height': w, 'Strength': 1., 'Distance': .5}).outputs[0]})
    return finish(m, n, n('ShaderNodeMixShader', {0: .72, 1: n('ShaderNodeBsdfTransparent').outputs[0], 2: d.outputs[0]}).outputs[0], True)

def park_mat():
    """Landscaped ground: winding stone paths between planted lawns."""
    m, n = new_mat('park'); p = n('ShaderNodeNewGeometry').outputs['Position']
    w = n('ShaderNodeVectorMath', {0: p, 1: n('ShaderNodeVectorMath', {0: n('ShaderNodeTexNoise', {'Vector': p, 'Scale': .03}).outputs['Color'], 'Scale': 26.}, operation='SCALE').outputs[0]}, operation='ADD').outputs[0]
    v = n('ShaderNodeTexVoronoi', {'Vector': w, 'Scale': .026}, feature='DISTANCE_TO_EDGE', voronoi_dimensions='2D').outputs['Distance']
    path = n.math('LESS_THAN', v, .045); tone = n('ShaderNodeTexNoise', {'Vector': p, 'Scale': .12, 'Detail': 8, 'Roughness': .7}).outputs[0]
    fine = n('ShaderNodeTexNoise', {'Vector': p, 'Scale': 3., 'Detail': 6}).outputs[0]
    g = n.mix(n.math('MULTIPLY', n.math('SUBTRACT', tone, .35), 2.6, True), (.045, .085, .022, 1), (.15, .17, .06, 1))
    c = n.mix(path, g, (.50, .42, .32, 1))
    b = n('ShaderNodeBsdfPrincipled', {'Base Color': n.mix(n.math('MULTIPLY', fine, .5), c, (.03, .04, .015, 1)), 'Roughness': .9, 'Normal': n('ShaderNodeBump', {'Height': fine, 'Strength': .6, 'Distance': .15}).outputs[0]})
    return finish(m, n, b.outputs[0], True)

def sea_mat():
    m, n = new_mat('sea'); pos = n('ShaderNodeNewGeometry').outputs['Position']
    dep = n('ShaderNodeAttribute', attribute_name='depth').outputs['Fac']
    cam = n('ShaderNodeCameraData').outputs['View Distance']
    big = n('ShaderNodeTexNoise', {'Vector': pos, 'Scale': .035, 'Detail': 3}).outputs[0]
    d2 = n.math('ADD', dep, n.math('MULTIPLY', n.math('SUBTRACT', big, .5), .35))
    ramp = n('ShaderNodeValToRGB', {0: d2}); cr = ramp.color_ramp
    cr.elements[0].position = 0; cr.elements[0].color = (.18, .34, .30, 1); cr.elements[1].position = 1; cr.elements[1].color = (.006, .045, .07, 1)
    for p, c in ((.12, (.045, .24, .24, 1)), (.4, (.012, .115, .14, 1))): e = cr.elements.new(p); e.color = c
    st = n('ShaderNodeMapping', {'Vector': pos, 'Rotation': (0, 0, .5), 'Scale': (1, .42, 1)}).outputs[0]
    h = None
    for sc, w in ((.045, 1.6), (.16, .55), (.6, .16), (2.1, .04)):
        t = n('ShaderNodeTexNoise', {'Vector': st, 'Scale': sc, 'Detail': 4, 'Roughness': .55, 'Distortion': .4}).outputs[0]
        t = n.math('MULTIPLY', t, w); h = t if h is None else n.math('ADD', h, t)
    fade = n.math('DIVIDE', 1.0, n.math('ADD', 1.0, n.math('DIVIDE', cam, 900.)))
    bump = n('ShaderNodeBump', {'Height': h, 'Strength': fade, 'Distance': .9}).outputs[0]
    fn = n('ShaderNodeTexNoise', {'Vector': pos, 'Scale': .22, 'Detail': 8, 'Roughness': .72, 'Distortion': 1.2}).outputs[0]
    edge = n.math('SUBTRACT', 1.0, n.math('MULTIPLY', dep, 13.0), True)
    foam = n.math('MULTIPLY', n.math('SUBTRACT', n.math('ADD', fn, n.math('MULTIPLY', edge, .34)), .68), 6.0, True)
    foam = n.math('MULTIPLY', foam, edge)
    col = n.mix(foam, ramp.outputs[0], (.82, .88, .88, 1))
    b = n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': n.math('ADD', .07, n.math('ADD', n.math('MULTIPLY', foam, .6), n.math('MULTIPLY', n.math('DIVIDE', cam, 9000., True), .22))), 'IOR': 1.33, 'Normal': bump})
    return finish(m, n, b.outputs[0], True)

def materials():
    haze_group(); M = {}
    M['cream'] = flat('cream', (.74, .66, .52), .55, haze=True, bump=.06, bscale=3)
    M['pier'] = flat('pier', (.80, .75, .65), .55, haze=True, bump=.05, bscale=3)
    M['conc'] = tex('conc', 'concrete_wall_008', 5, haze=True)
    M['alu'] = flat('alu', (.62, .66, .66), .35, .8, haze=True)
    M['glass'] = glass_mat('glass', (.74, .82, .78)); M['bal'] = glass_mat('bal', (.80, .93, .90))
    M['screen'] = screen_mat()
    M['room'] = lit_mat('room', (.34, .29, .23), (1, .47, .15), 7.5, .62); M['ceil'] = lit_mat('ceil', (.62, .6, .56), (1, .55, .22), 4.5, .62)
    M['curtain'] = flat('curtain', (.68, .64, .57), .9, haze=True)
    M['stone'] = tex('stone', 'large_sandstone_blocks_01', 3, haze=True, tint=(.62, .54, .42), tint_f=.45)
    M['pave'] = tex('pave', 'concrete_pavement', 4, haze=True, tint=(.62, .55, .45), tint_f=.4)
    M['asph'] = tex('asph', 'asphalt_02', 6, haze=True, val=.8)
    M['sand'] = tex('sand', 'coast_sand_01', 7, haze=True, val=1.05)
    M['ground'] = tex('ground', 'dirt_aerial_02', 60, haze=True, tint=(.40, .33, .24), tint_f=.45)
    M['dirt'] = tex('dirt', 'dirt_aerial_02', 22, haze=True)
    M['grass'] = tex('grass', 'grass_ground', 4, haze=True, tint=(.10, .19, .05), tint_f=.5)
    M['park'] = park_mat(); M['rock'] = tex('rock', 'coast_land_rocks_01', 4, haze=True, val=1.0, sat=.45, tint=(.36, .33, .28), tint_f=.45)
    M['leaf'] = flat('leaf', (.085, .15, .04), .55, haze=True, vary=.3); M['trunk'] = flat('trunk', (.20, .14, .09), .9, haze=True, bump=.6, bscale=6)
    M['pool'] = flat('poolw', (.02, .33, .38), .04, haze=True, bump=.12, bscale=1.6)
    M['red'] = flat('crane', (.75, .30, .04), .5, haze=True); M['fence'] = flat('fence', (.03, .10, .25), .5, haze=True)
    M['net'] = net_mat()
    M['lamp'] = glow('lamp', (1, .62, .28), 42); M['cove'] = glow('cove', (1, .66, .33), 9)
    for i, c in enumerate(((.42, .35, .27), (.50, .46, .39), (.33, .27, .21), (.37, .35, .32), (.46, .37, .26))): M[f'h{i}'] = flat(f'h{i}', c, .85, haze=True, vary=.22)
    M['hwin'] = lit_mat('hwin', (.03, .045, .05), (1, .5, .18), 5.5, .45)
    M['sea'] = sea_mat(); return M

EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 0)]
# balconies: (edge, t0, t1, depth) and screens: (edge, t0, t1), piers: (edge, t). Positions follow the key plan.
BALC = [(0, .10, .56, 1.9), (1, .02, .25, 2.0), (1, .56, .80, 2.0), (2, .10, .24, 1.6), (2, .62, .74, 1.6), (3, .16, .60, 1.9), (4, .02, .24, 2.0), (4, .60, .84, 2.0), (5, .20, .34, 1.6), (5, .66, .78, 1.6)]
SCRN = [(0, .62, .86), (1, .29, .43), (1, .83, .97), (2, .30, .46), (3, .66, .88), (4, .30, .46), (4, .88, .98), (5, .42, .60)]
PIER = [(1, 0), (1, .476), (4, 0), (4, .52), (0, 0), (3, 0)]

def floor_struct(M, poly):
    m = Mesh(); m.prism(offset(poly, -.12), -.32, 0, M['conc'])
    for a, b in EDGES:
        L = math.dist(poly[a], poly[b]); k = max(2, round(L / 7)); ins = offset(poly, -1.0)
        for j in range(k): x, y = pt(ins[a], ins[b], j / k); m.box((x, y, (FH - .32) / 2), (.7, .7, FH - .32), M['conc'], .05)
    m.box((0, 0, (FH - .32) / 2), (22, 10, FH - .32), M['conc'])
    return m

def floor_clad(M, poly, kind, penthouse=False):
    """kind 0 is the heavier band floor that repeats every third level."""
    m = Mesh(); band = kind == 0; ov = 1.25 if band else .35; th = .55 if band else .30
    m.prism(offset(poly, ov), -.06 - th, .02, M['cream'])
    for ei, (a, b) in enumerate(EDGES):
        A, B = poly[a], poly[b]; L = math.dist(A, B); k = max(3, round(L / 1.45))
        m.wall(A, B, .02, FH - .36, .03, M['glass'])
        for j in range(k + 1):
            p = pt(A, B, j / k); q = pt(A, B, min(1, j / k + .001)) if j < k else p
            m.box((p[0], p[1], FH / 2 - .17), (.07, .16, FH - .38), M['alu'], math.atan2(B[1] - A[1], B[0] - A[0]))
        m.wall(A, B, .98, 1.04, .10, M['alu'], .02); m.wall(A, B, FH - .82, FH - .76, .10, M['alu'], .02)
        ins = offset(poly, -4.2); inc = offset(poly, -.35); r = max(2, round(L / 4.8))
        for j in range(r):
            p, q = pt(ins[a], ins[b], j / r + .004), pt(ins[a], ins[b], (j + 1) / r - .004)
            m.wall(p, q, .02, FH - .36, .1, M['room'])
            p2, q2 = pt(A, B, j / r + .004), pt(A, B, (j + 1) / r - .004)
            m.add([(p2[0], p2[1], FH - .37), (q2[0], q2[1], FH - .37), (q[0], q[1], FH - .37), (p[0], p[1], FH - .37)], [(3, 2, 1, 0)], M['ceil'])
            pa, pb = pt(inc[a], inc[b], j / r), pt(ins[a], ins[b], j / r); m.wall(pa, pb, .02, FH - .36, .12, M['curtain'])
            if R.random() < .6:
                w = R.uniform(.12, .4); s = R.choice((j / r, (j + 1 - w) / r)); m.wall(pt(inc[a], inc[b], s), pt(inc[a], inc[b], s + w / r), .05, FH - .4, .08, M['curtain'])
    if not penthouse:
        for e, t0, t1, d in BALC:
            A, B = poly[EDGES[e][0]], poly[EDGES[e][1]]; p, q = pt(A, B, t0), pt(A, B, t1); dx, dy = q[0] - p[0], q[1] - p[1]; L = math.hypot(dx, dy); nx, ny = dy / L, -dx / L
            c = ((p[0] + q[0]) / 2 + nx * d / 2, (p[1] + q[1]) / 2 + ny * d / 2); rot = math.atan2(dy, dx)
            m.box((*c, -.12), (L, d + .1, .42), M['cream'], rot)
            m.wall(p, q, .1, 1.12, .025, M['bal'], d - .05); m.wall(p, q, 1.10, 1.16, .07, M['alu'], d - .05)
            for g in (p, q): m.box((g[0] + nx * d / 2, g[1] + ny * d / 2, .6), (.025, d, 1.02), M['bal'], rot)
            g = q; m.box((g[0] + nx * d / 2, g[1] + ny * d / 2, FH / 2 - .2), (.28, d + .2, FH), M['cream'], rot)
        if kind:
            for e, t0, t1 in SCRN: m.wall(pt(poly[EDGES[e][0]], poly[EDGES[e][1]], t0), pt(poly[EDGES[e][0]], poly[EDGES[e][1]], t1), .04 if kind == 1 else -.3, FH - .3, .04, M['screen'], .55)
        for e, t in PIER:
            A, B = poly[EDGES[e][0]], poly[EDGES[e][1]]; p = pt(A, B, t); dx, dy = B[0] - A[0], B[1] - A[1]; L = math.hypot(dx, dy)
            m.box((p[0] + dy / L * .4, p[1] - dx / L * .4, FH / 2 - .18), (.75, 1.6, FH), M['pier'], math.atan2(dy, dx))
    return m

class Tower:
    def __init__(s, M, name='pearl', loc=(0, 0), rot=0., proto=None):
        s.col = coll(name); s.struct = {}; s.clad = {}
        s.loc, s.rot = loc, rot
        if proto is None:
            s.ms = floor_struct(M, FT).obj('p_struct', s.col); s.mp = floor_struct(M, PH).obj('p_struct_ph', s.col)
            s.mc = [floor_clad(M, FT, k).obj(f'p_clad{k}', s.col) for k in range(3)]
            s.mh = [floor_clad(M, PH, k, True).obj(f'p_cladph{k}', s.col) for k in range(3)]
            for o in (s.ms, s.mp, *s.mc, *s.mh): o.hide_render = True
            t = Mesh(); t.prism(offset(PH, 1.7), 0, .55, M['cream']); t.box((2, 0, 2), (14, 9, 3), M['pier']); t.prism(offset(PH, -.5), .55, .62, M['conc'])
            for x in (-3, 0, 3, 6): t.box((x, 0, 4), (1.8, 5, .9), M['alu'])
            s.mt = t.obj('p_top', s.col); s.mt.hide_render = True
            c = Mesh(); c.prism(offset(FT, 1.5), -.5, .05, M['cream']); c.prism(offset(FT, 1.2), .05, 1.05, M['bal'], caps=False); s.mr = c.obj('p_terr', s.col); s.mr.hide_render = True
        else: s.ms, s.mp, s.mc, s.mh, s.mt, s.mr = proto.ms, proto.mp, proto.mc, proto.mh, proto.mt, proto.mr
        for i in range(1, NF + NP + 1):
            top = i > NF; z = fz(i)
            s.struct[i] = inst(s.mp if top else s.ms, s.col, (*loc, z), rot, name=f'{name}_s{i}')
            s.clad[i] = inst((s.mh if top else s.mc)[i % 3], s.col, (*loc, z), rot, name=f'{name}_c{i}')
        s.top = inst(s.mt, s.col, (*loc, fz(NF + NP + 1)), rot); s.terr = inst(s.mr, s.col, (*loc, fz(NF + 1)), rot)
    def build(s, ns, nc):
        for i in s.struct:
            s.struct[i].hide_render = i > ns; s.clad[i].hide_render = i > nc
        s.top.hide_render = nc <= NF + NP; s.terr.hide_render = nc <= NF

def shoreline():
    p = [(x, -36 + .0016 * x * x + 3 * math.sin(x * .03)) for x in range(-250, 251, 6)]
    e = [(250 + 26 * math.sin(t * math.pi) - 60 * t * t, 64 + 300 * t) for t in [k / 24 for k in range(1, 25)]]
    w = [(-250 - 30 * math.sin(t * math.pi) + 50 * t * t, 64 + 330 * t) for t in [k / 24 for k in range(1, 25)]]
    E = [(200 + 9000 * (k / 60) ** 1.8, 372 + 40 * math.sin(k * .5) - 260 * (k / 60)) for k in range(1, 61)]
    W = [(-205 - 9000 * (k / 60) ** 1.8, 400 + 45 * math.sin(k * .42) + 420 * (k / 60)) for k in range(1, 61)]
    return list(reversed(W)) + list(reversed(w)) + p + e + E
SH = shoreline()

TWINS = [(-104, 78), (96, 92), (-150, 210), (120, 235)]
def hazeify(o, lift=2.4):
    for m in o.data.materials:
        n = N(m.node_tree)
        for q in [q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED' and q.inputs['Base Color'].links]:
            hs = n('ShaderNodeHueSaturation', {'Color': q.inputs['Base Color'].links[0].from_socket, 'Value': lift, 'Saturation': 1.1}); m.node_tree.links.new(hs.outputs[0], q.inputs['Base Color'])
        out = next(q for q in m.node_tree.nodes if q.type == 'OUTPUT_MATERIAL'); src = out.inputs['Surface'].links[0].from_socket
        f = n.math('SUBTRACT', 1., n.math('EXPONENT', n.math('DIVIDE', n('ShaderNodeCameraData').outputs['View Distance'], -HAZE['dist']))); f = n.math('MULTIPLY', f, n('ShaderNodeLightPath').outputs['Is Camera Ray'])
        g = n('ShaderNodeGroup'); g.node_tree = HAZE['group']; m.node_tree.links.new(n('ShaderNodeMixShader', {0: f, 1: src, 2: n('ShaderNodeEmission', {'Color': g.outputs[0]}).outputs[0]}).outputs[0], out.inputs['Surface'])

def make_palm(M, seed):
    r = random.Random(seed); m = Mesh(); H = r.uniform(7.5, 11); lean = r.uniform(.2, .9); pr = None
    for i in range(13):
        t = i / 12; c = (lean * t * t, 0, H * t); rad = .23 - .08 * t + (.03 if i % 2 else 0) + (.1 if i == 0 else 0)
        ring = [(c[0] + rad * math.cos(a * math.pi / 4), rad * math.sin(a * math.pi / 4), c[2]) for a in range(8)]
        if pr: m.add(pr + ring, [(a, (a + 1) % 8, (a + 1) % 8 + 8, a + 8) for a in range(8)], M['trunk'])
        pr = ring
    for f in range(34):
        az = f * 2.399 + r.uniform(-.1, .1); up = lerp(1.25, -.55, f / 33) + r.uniform(-.1, .1); Ln = r.uniform(2.7, 3.5); P = []
        x, z, an = 0., 0., up
        for i in range(15): P.append((x, z)); x += Ln / 14 * math.cos(an); z += Ln / 14 * math.sin(an); an -= .115
        ca, sa = math.cos(az), math.sin(az)
        def w(px, py, pz): return (lean + px * ca - py * sa, px * sa + py * ca, H + pz)
        for i in range(1, 14):
            for sd in (-1, 1):
                ll = .75 * math.sin(math.pi * (.12 + .84 * i / 14)) ** .7; a, b = P[i], P[min(14, i + 1)]
                m.add([w(a[0], 0, a[1]), w(lerp(a[0], b[0], .55), 0, lerp(a[1], b[1], .55)), w(a[0] + .42 * ll, sd * ll * .85, a[1] - .32 * ll)], [(0, 1, 2)], M['leaf'])
    o = m.obj(f'palm{seed}', None); o.hide_render = True; return o

def blob(name, mat, seed, sub=2, amp=.35, flat_z=1.):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1); o = bpy.context.object; o.name = name; r = random.Random(seed); ph = [r.uniform(0, 9) for _ in range(6)]
    for v in o.data.vertices:
        c = v.co; k = 1 + amp * (math.sin(c.x * 3.1 + ph[0]) * math.sin(c.y * 2.7 + ph[1]) + .6 * math.sin(c.z * 5 + ph[2]) * math.sin(c.x * 6 + ph[3])) + r.uniform(-.12, .12) * amp * 2
        v.co = (c.x * k, c.y * k, c.z * k * flat_z)
    o.data.materials.append(mat); o.hide_render = True; return o

def in_poly(x, y, poly):
    c = False; j = len(poly) - 1
    for i in range(len(poly)):
        if (poly[i][1] > y) != (poly[j][1] > y) and x < (poly[j][0] - poly[i][0]) * (y - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]: c = not c
        j = i
    return c

def environment(M):
    C = coll('env'); far = [(9200, 14000), (-9200, 14000)]
    g = Mesh(); poly = SH + far; g.prism(poly, -4, LAND, M['ground']); g.obj('land', C)
    pk = Mesh(); tipi = [q for q in SH if abs(q[0]) < 262 and q[1] < 330]; pk.add([(*q, LAND + .05) for q in tipi] + [(150, 415, LAND + .05), (-150, 415, LAND + .05)], [tuple(range(len(tipi) + 2))], M['park']); pk.obj('park', C)
    # sloped sand apron
    def off_line(d):
        r = []
        for i, p in enumerate(SH):
            a, b = Vector(SH[max(0, i - 1)]), Vector(SH[min(len(SH) - 1, i + 1)]); t = (b - a).normalized(); r.append((p[0] + t.y * d, p[1] - t.x * d))
        return r
    o1, o2 = off_line(-10), off_line(30); s = Mesh(); k = len(SH)
    s.add([(*p, LAND + .03) for p in o1] + [(*p, LAND - .5) for p in SH] + [(*p, -1.6) for p in o2], [f for i in range(k - 1) for f in ((i, i + k, i + k + 1, i + 1), (i + k, i + 2 * k, i + 2 * k + 1, i + k + 1))], M['sand']); s.obj('beach', C)
    # sea grid: dense near the tower, stretched to the horizon
    n = 340; u = np.linspace(-1, 1, n); ax = np.sign(u) * (420 * np.abs(u) + 30000 * np.abs(u) ** 7); X, Y = np.meshgrid(ax, ax); P = np.stack([X.ravel(), Y.ravel()], 1)
    A = np.array(SH[:-1]); B = np.array(SH[1:]); D = np.full(len(P), 1e9)
    for a, b in zip(A, B):
        ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); D = np.minimum(D, np.hypot(*(P - (a + t[:, None] * ab)).T))
    dep = np.clip(np.maximum(0, D - 11) / 190, 0, 1) ** .8
    me = bpy.data.meshes.new('sea'); idx = np.arange(n * n).reshape(n, n); q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    me.from_pydata([(x, y, 0) for x, y in P], [], q.tolist()); at = me.attributes.new('depth', 'FLOAT', 'POINT'); at.data.foreach_set('value', dep.astype(np.float32)); me.materials.append(M['sea'])
    C.objects.link(bpy.data.objects.new('sea', me))
    # seawall rocks round the peninsula tip
    rocks = [blob(f'rock{i}', M['rock'], i, 2, .4, .75) for i in range(5)]; tip = [i for i, p in enumerate(SH) if abs(p[0]) < 245 and p[1] < 70]
    for i in tip[:-1]:
        a, b = SH[i], SH[i + 1]
        for _ in range(44):
            t = R.random(); d = R.uniform(-2, 17); p = pt(a, b, t); dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy)
            sc = R.uniform(.7, 1.7); q = inst(R.choice(rocks), C, (p[0] + dy / L * d, p[1] - dx / L * d, LAND - .3 - max(0, d) * .27), R.uniform(0, 6.3), sc); q.rotation_euler.x = R.uniform(-.6, .6)
    # promenade, lawns, road loop
    def strip(d0, d1, z, mat, nm):
        a, b = off_line(-d0), off_line(-d1); ii = [i for i, p in enumerate(SH) if abs(p[0]) < 262 and p[1] < 330]; m = Mesh()
        m.add([(*a[i], z) for i in ii] + [(*b[i], z) for i in ii], [(j, j + 1, j + 1 + len(ii), j + len(ii)) for j in range(len(ii) - 1)][::1], mat); m.obj(nm, C); return a, b
    strip(1, 1.5, LAND + .75, M['stone'], 'kerb'); pa, _ = strip(1.5, 8, LAND + .12, M['pave'], 'prom'); strip(8, 17, LAND + .10, M['grass'], 'lawn')
    palms = [make_palm(M, i) for i in range(5)]; lampm = Mesh()
    line = off_line(-9.5); acc = 0; offset_in = [q for q in off_line(-20) if abs(q[0]) < 245 and q[1] < 400] + [(140, 415), (-140, 415)]
    for i in range(1, k):
        if abs(SH[i][0]) > 262 or SH[i][1] > 330: continue
        acc += math.dist(SH[i], SH[i - 1])
        if acc > 8.5: acc = 0; inst(R.choice(palms), C, (*line[i], LAND), R.uniform(0, 6.3), R.uniform(.85, 1.15))
        if i % 3 == 0: x, y = pa[i]; lampm.box((x, y, LAND + 2), (.1, .1, 4), M['alu']); lampm.box((x, y, LAND + 4.05), (.45, .45, .18), M['lamp'])
    # road north from the towers plus the community grid
    rd = Mesh()
    def road(a, b, w):
        rd.wall(a, b, LAND + .02, LAND + .10, w, M['asph']); L = math.dist(a, b)
        for j in range(int(L / 32)):
            p = pt(a, b, (j + .5) * 32 / L); dx, dy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
            for sd in (-1, 1): x, y = p[0] + dy * sd * (w / 2 + 1), p[1] - dx * sd * (w / 2 + 1); lampm.box((x, y, LAND + 4.5), (.14, .14, 9), M['alu']); lampm.box((x, y, LAND + 9), (.8, .8, .25), M['lamp'])
    road((0, 62), (0, 1500), 18); road((-190, 150), (190, 150), 11)
    for y in range(480, 3400, 240): road((-2200, y), (2200, y), 13)
    for x in range(-1500, 1501, 300):
        if x: road((x, 470), (x, 3300), 12)
    rd.obj('roads', C); lampm.obj('lamps', C)
    # low-rise DHA houses
    H = []
    for i in range(7):
        m = Mesh(); w, d, h = R.uniform(11, 15), R.uniform(13, 18), R.choice((7, 7.4, 10.5)); mt = M[f'h{i % 5}']; m.box((0, 0, h / 2), (w, d, h), mt); m.box((0, 0, h + .3), (w + .5, d + .5, .6), mt)
        m.box((w * .2, d * .15, h + 1.7), (4, 5, 2.8), mt); m.box((-w * .25, -d * .2, h + 1.1), (1.8, 1.8, 1.6), M['h1'])
        m.box((w * .15, -d / 2 - 1, h * .5), (w * .5, 2.2, .35), M['h1'])
        for fl in range(int(h // 3.4)):
            for sx in (-.3, 0, .3):
                for sy in (-1, 1): m.box((sx * w, sy * d / 2, 1.8 + fl * 3.4), (1.9, .12, 1.6), M['hwin']); m.box((sy * w / 2, sx * d, 1.8 + fl * 3.4), (.12, 1.7, 1.5), M['hwin'])
        o = m.obj(f'house{i}', C); o.hide_render = True; H.append(o)
    trees = [blob(f'tree{i}', M['leaf'], 20 + i, 3, .42, .85) for i in range(4)]
    for by in range(490, 3300, 30):
        if (by - 480) % 240 < 14 or (by - 480) % 240 > 226: continue
        for bx in range(-2100, 2100, 21):
            if abs((bx + 150) % 300 - 150) < 17 or R.random() < .12 + by / 9000: continue
            if by < 560 and not in_poly(bx, by, poly): continue
            inst(R.choice(H), C, (bx + R.uniform(-1.5, 1.5), by + R.uniform(-2, 2), LAND), R.choice((0, math.pi)), (R.uniform(.85, 1.12), R.uniform(.85, 1.1), R.uniform(.85, 1.25)))
            if R.random() < .55: s_ = R.uniform(1.8, 4); inst(R.choice(trees), C, (bx + 10, by + R.uniform(-12, 12), LAND + s_ * 1.1), R.uniform(0, 6), s_)
    tm = import_model('jacaranda_tree'); hazeify(tm); th = tm['dims'][2]
    for _ in range(700):   # planting on the peninsula
        x, y = R.uniform(-235, 235), R.uniform(24, 420)
        if in_poly(x, y, offset_in) and abs(x) > 16 and abs(y - 150) > 11 and not (-82 < x < 40 and y < 34) and all(math.hypot(x - a, y - b) > 40 for a, b in TWINS): inst(tm, C, (x, y, LAND), R.uniform(0, 6.3), R.uniform(5.5, 9.5) / th)
    # distant mid-rise skyline
    for _ in range(150):
        x, y = R.gauss(-300, 1700), R.uniform(2300, 6500); m_ = inst(R.choice(H), C, (x, y, LAND), 0, (R.uniform(1.3, 2.2), R.uniform(1.2, 1.8), R.uniform(3, 9.5)))
    return palms, trees, C

def podium(M, palms, trees):
    c = coll('podium'); m = Mesh(); P = offset(FT, 5.5)
    m.prism(P, LAND, LAND + .3, M['pave']); m.prism(offset(FT, 3.6), LAND + .3, LAND + POD - .5, M['room'], caps=False)
    for a, b in EDGES:
        Q = offset(FT, 4.6); A, B = Q[a], Q[b]; k = round(math.dist(A, B) / 2.2); m.wall(A, B, LAND + .3, LAND + POD - .6, .03, M['glass'])
        for j in range(k + 1): p = pt(A, B, j / k); m.box((*p, LAND + POD / 2), (.1, .25, POD - .8), M['alu'], math.atan2(B[1] - A[1], B[0] - A[0]))
        m.wall(pt(A, B, .55), pt(A, B, .95), LAND + 3.8, LAND + POD - .7, .05, M['screen'], .8)
        m.wall(pt(A, B, .02), pt(A, B, .98), LAND + POD - .64, LAND + POD - .60, .3, M['cove'], .5)
    m.prism(offset(FT, 6.8), LAND + POD - .55, LAND + POD - .02, M['cream']); m.prism(offset(FT, 6.7), LAND + POD, LAND + POD + 1.05, M['bal'], caps=False)
    bo = m.obj('podium_base', c); m = Mesh()
    for (x, y), rot in zip(TWINS, (.35, -.5, .1, .5)): inst(bo, coll('pod_t'), (x, y, 0), rot)
    # pool wing on the west side
    x0, x1, y0, y1, z = -74, -30, -13, 16, LAND + 4.6
    m.box(((x0 + x1) / 2, (y0 + y1) / 2, (LAND + z) / 2), (x1 - x0, y1 - y0, z - LAND), M['stone']); m.box(((x0 + x1) / 2, (y0 + y1) / 2, z + .08), (x1 - x0 + 1, y1 - y0 + 1, .3), M['pave'])
    m.box((-52, -4.5, z + .26), (32, 10, .1), M['pool']); m.box((-52, -10.4, z + .3), (33, .5, .3), M['pier']); m.wall((x0, y0), (x1, y0), z + .2, z + 1.3, .03, M['bal'], .3)
    for i in range(9): m.box((-66 + i * 3.5, 5, z + .5), (1, 2.1, .3), M['pier'], .1)
    o = m.obj('podium', c)
    for i in range(6): inst(palms[i % 5], c, (-70 + i * 7, 11, z), i, .75)
    for i in range(14): a = pt((-28, -24.5), (30, -24.5), i / 13); inst(trees[i % 4], c, (a[0], a[1], LAND + .7), i, .8 + .3 * (i % 3) / 3)
    return c

def crane(M):
    c = coll('crane'); m = Mesh(); S = 1.1
    def lattice(p, q, w, seg):
        p, q = Vector(p), Vector(q); ax = (q - p); L = ax.length; ax.normalize(); up = Vector((0, 0, 1)) if abs(ax.z) < .9 else Vector((1, 0, 0)); s1 = ax.cross(up).normalized() * w; s2 = ax.cross(s1).normalized() * w
        def bar(a, b, t=.11):
            d = (b - a); l = d.length; d.normalize(); u = d.orthogonal().normalized() * t; v = d.cross(u).normalized() * t
            m.add([a + u + v, a + u - v, a - u - v, a - u + v, b + u + v, b + u - v, b - u - v, b - u + v], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], M['red'])
        cs = [s1 + s2, s1 - s2, -s1 - s2, -s1 + s2]
        for k in cs: bar(p + k, q + k, .13)
        n = int(L / seg)
        for i in range(n):
            a, b = p + ax * (i * L / n), p + ax * ((i + 1) * L / n)
            for j in range(4): bar(a + cs[j], b + cs[(j + 1) % 4], .06)
    lattice((0, 0, 0), (0, 0, 112), S, 2.4); lattice((-15, 0, 112), (46, 0, 112), .75, 2.2); lattice((0, 0, 112), (0, 0, 121), .6, 2)
    m.box((-13, 0, 110.6), (4, 2, 2.6), M['conc']); m.box((1.8, -1.4, 110), (2, 1.8, 2.2), M['pier'])
    for x, z in ((40, 112), (22, 112), (-13, 112)): v = Vector((x, 0, z)); a = Vector((0, 0, 121)); d = v - a; m.box(((a + v) / 2)[:], (d.length, .07, .07), M['alu'], 0); m.v[-8:] = [tuple(Matrix.Translation((a + v) / 2) @ Matrix.Rotation(-math.atan2(d.z, d.x), 4, 'Y') @ (Vector(q) - (a + v) / 2)) for q in m.v[-8:]]
    m.box((30, 0, 96), (.06, .06, 31), M['alu']); m.box((30, 0, 80), (2.4, 1.2, .5), M['conc']); m.box((0, 0, 121.4), (.5, .5, .5), M['lamp'])
    o = m.obj('crane', c); o.location = (-31, 19, LAND); return o

def site(M):
    c = coll('site'); m = Mesh(); m.box((-15, 0, LAND + .12), (150, 52, .25), M['dirt']); m.box((0, 0, LAND + .16), (56, 34, .3), M['conc'])
    for x in np.arange(-88, 60, 3.0):
        for y in (-26.5, 27): m.box((x, y, LAND + 1.4), (2.95, .08, 2.5), M['fence'])
    for i in range(9): m.box((-80 + i * 4.5, 20 - (i % 3) * 3, LAND + 1.4), (3.8, 2.4, 2.6), M[['h1', 'fence', 'h3'][i % 3]])
    for i in range(20): m.box((-60 + R.uniform(-14, 14), R.uniform(-18, 12), LAND + .7), (R.uniform(2, 6), R.uniform(.6, 2), R.uniform(.4, 1.2)), M[R.choice(('conc', 'red', 'alu', 'trunk'))], R.uniform(0, 3))
    m.obj('site', c); reb = Mesh()
    for x, y in [pt(offset(FT, -1)[a], offset(FT, -1)[b], j / 5) for a, b in EDGES for j in range(5)]:
        for dx in (-.25, .25):
            for dy in (-.25, .25): reb.box((x + dx, y + dy, .9), (.05, .05, 1.8), M['trunk'])
    pb = Mesh(); h = POD - .32
    for a, b in EDGES:
        ins = offset(FT, -1.0); k = max(2, round(math.dist(FT[a], FT[b]) / 7))
        for j in range(k): pb.box((*pt(ins[a], ins[b], j / k), LAND + h / 2), (.95, .95, h), M['conc'], .05)
    pb.box((0, 0, LAND + h / 2), (22, 10, h), M['conc']); pb.prism(offset(FT, 3.5), LAND + 4.3, LAND + 4.65, M['conc']); pb.prism(offset(FT, 5), BASE - .35, BASE - .02, M['conc'])
    for x, y in [pt(offset(FT, 4.4)[a], offset(FT, 4.4)[b], j / 6) for a, b in EDGES for j in range(6)]: pb.box((x, y, LAND + h / 2), (.6, .6, h), M['conc'])
    rb = reb.obj('rebar', c); nt = Mesh(); nt.prism(offset(FT, .9), -FH * 1.6, .9, M['net'], caps=False); return c, rb, nt.obj('net', c), pb.obj('podstruct', c)

class Scene:
    def __init__(s):
        s.sc = reset(); s.M = materials(); s.palms, s.trees, s.env = environment(s.M); s.t = Tower(s.M); s.pod = podium(s.M, s.palms, s.trees)
        s.t2 = Tower(s.M, 'pearl2', (-104, 78), .35, s.t); s.t3 = Tower(s.M, 'pearl3', (96, 92), -.5, s.t); s.t4 = Tower(s.M, 'reef1', (-150, 210), .1, s.t); s.t5 = Tower(s.M, 'reef2', (120, 235), .5, s.t)
        for t in (s.t2, s.t3, s.t4, s.t5): t.build(99, 99)
        s.crane = crane(s.M); s.site, s.rebar, s.net, s.ps = site(s.M); s.cam = camera(lens=35)
        s.sky = world_skies(['kloppenheim_06_puresky', 'industrial_sunset_02_puresky', 'qwantani_dusk_2_puresky', 'qwantani_dusk_2_puresky'])
        s.sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.sun.data.angle = .012; s.sc.collection.objects.link(s.sun); s.sc.render.use_persistent_data = True; s.light(0); s.build(1)
    def build(s, p):
        """p: 0 empty plot -> 1 finished tower."""
        T = NF + NP; done = p >= .999; ns = 0 if p <= .04 else min(T, (p - .04) / .76 * (T + .5)); nc = 999 if done else max(0, min(T, (p - .2) / .74 * (T + .5)))
        s.t.build(int(ns), int(nc) if not done else 999); s.crane.hide_render = p > .95 or p < .01; s.crane.rotation_euler.z = .6 + p * 3.4
        s.crane.scale.z = min(1, .42 + ns / T * .62)
        for o in s.pod.objects: o.hide_render = p < .2
        for o in s.site.objects: o.hide_render = p > .9
        s.ps.hide_render = p < .04 or p >= .2
        top = int(ns); s.rebar.hide_render = top < 1 or top >= NF or p > .9; s.net.hide_render = top < 3 or top >= NF or p > .9
        s.rebar.location.z = s.net.location.z = fz(top + 1)
        s.floors = top
    def light(s, t):
        """t: 0 afternoon, 1 golden sunset, 2 dusk, 3 blue hour (blend between neighbours)."""
        def L(v): i = min(2, int(t)); return lerp(v[i], v[i + 1], t - i)
        w = [max(0, 1 - abs(t - i)) for i in range(4)]; tint = ((1.05, 1.0, .98), (1.25, .92, .72), (.74, .60, .70), (.13, .17, .34)); sat = (1.15, 1.25, 1.25, 1.3)
        s.sky([(tuple(w[i] * k for k in tint[i]), ROT[i], sat[i]) for i in range(4)])
        az, el = math.radians(SUN_AZ), math.radians(L((26, 7, -3, -8))); d = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
        s.sun.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); s.sun.data.energy = L((6.0, 7.5, 0, 0)); s.sun.data.color = [L([c[k] for c in ((1, .86, .68), (1, .50, .20), (1, .4, .2), (1, .4, .2))]) for k in range(3)]
        n = max(0, min(1, (t - .7) / 1.3)); n = n * n * (3 - 2 * n)
        for sock, full in NIGHT: sock.default_value = full * n * L((.5, .5, .42, .30))
        s.sc.view_settings.exposure = L((.15, .2, .45, 1.35))
ROT = [1.461, 1.538, 1.511, 1.511]   # turns each sky photo so its own sun sits exactly at SUN_AZ
SUN_AZ = 236   # degrees, x east / y north: over the sea, inside the living-room window

def ease(t): t = max(0, min(1, t)); return t * t * t * (t * (6 * t - 15) + 10)
HERO = ((88, -178, 40), (-22, 0, 50))
def film_pose(S, u):
    """u: 0..1 through the scroll film. 0-.34 descent, .34-.97 construction, then settle at dusk."""
    k = ease(u / .36); a, b = Vector((520, -1500, 760)), Vector((122, -190, 62)); pos = a.lerp(b, k); tgt = Vector((0, 260, 0)).lerp(Vector((-18, 0, 34)), k)
    v = ease((u - .3) / .67); pos = pos.lerp(Vector(HERO[0]), v); tgt = tgt.lerp(Vector(HERO[1]), v); aim(S.cam, pos, tgt)
    p = (u - .34) / .63; S.build(max(0, min(1, p))); S.light(max(0, min(2.35, .1 + 2.25 * max(0, min(1, (u - .25) / .72)))))

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; import time; t0 = time.time(); S = Scene(); print('BUILD', round(time.time() - t0, 1), flush=True)
    for job in a:   # u  |  p:light:name[:x,y,z:tx,ty,tz]
        q = job.split(':'); t0 = time.time()
        if len(q) == 1: film_pose(S, float(q[0])); nm = 'u' + q[0]
        else:
            S.build(float(q[0])); S.light(float(q[1])); nm = q[2]
            aim(S.cam, *([[float(v) for v in k.split(',')] for k in q[3:5]] if len(q) > 3 else HERO))
        render(os.path.join(OUT, 'test', nm + '.png'), *((960, 540, 16, .1) if len(q) == 1 else (1440, 810, 24, .08))); print('RENDER', nm, round(time.time() - t0, 1), flush=True)
