"""Batch renders for the website. Resumable: finished frames are skipped.
  blender -b -P film.py -- map | film [step] | fly | views"""
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from exterior import *
from bpy_extras.object_utils import world_to_camera_view as wcv
N_FILM, N_FLY, W_, H_ = 170, 36, 1440, 810
DRAFT = bool(os.environ.get('DRAFT')); ROOT = os.path.join(OUT, 'draft') if DRAFT else OUT; STEP = int(os.environ.get('STEP', 1))
BANDS = {'low': 4, 'mid': 11, 'high': 18}
END_LIGHT = 2.35
def go(path, w, h, spp, thr):
    if DRAFT: w, h, spp, thr = w // 2, h // 2, 12, .15
    path = path.replace(OUT, ROOT, 1)
    if os.path.exists(path): return
    os.makedirs(os.path.dirname(path), exist_ok=True); t = time.time(); tmp = path[:-4] + '.tmp.png'; render(tmp, w, h, spp, thr); os.rename(tmp, path); print('RENDER', os.path.relpath(path, OUT), round(time.time() - t, 1), flush=True)
def fly_pose(S, band, k):
    z = fz(BANDS[band]); e = ease(k) * .55 + k * k * .45; a, b = Vector(HERO[0]), Vector((15.2, -17.6, z + 1.65)); mid = Vector((40, -95, lerp(40, z, .75)))
    pos = a.lerp(mid, e).lerp(mid.lerp(b, e), e); aim(S.cam, pos, Vector(HERO[1]).lerp(Vector((13.6, -6, z + 1.5)), min(1, e * 1.5)))
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; mode = a[0]; S = Scene()
    if mode == 'map':
        film_pose(S, 1.); S.sc.render.resolution_x, S.sc.render.resolution_y = W_, H_; bpy.context.view_layer.update(); r = {}
        for i in range(1, NF + 1):
            def P(p, z): v = wcv(S.sc, S.cam, Vector((*p, z))); return [round(v.x * W_, 1), round((1 - v.y) * H_, 1)]
            z0, z1 = fz(i) - .1, fz(i + 1) - .1; vis = [FT[0], FT[1], FT[2], FT[3]]; r[i] = [P(p, z1) for p in vis] + [P(p, z0) for p in reversed(vis)]
        json.dump({'width': W_, 'height': H_, 'floors': r}, open(os.path.join(HERE, '..', '..', 'web', 'src', 'floormap.json'), 'w')); print('MAP ok')
    if mode == 'film':
        step = int(a[1]) if len(a) > 1 else STEP
        for i in list(range(0, N_FILM, step)) + [N_FILM - 1]: film_pose(S, i / (N_FILM - 1)); go(os.path.join(OUT, 'film', f'{i:04d}.png'), W_, H_, 24, .08)
        if not DRAFT: film_pose(S, 1.); go(os.path.join(OUT, 'film', 'hero.png'), 2560, 1440, 72, .03)
    if mode == 'fly':
        S.build(1); S.light(END_LIGHT)
        for b in BANDS:
            for i in [*range(0, N_FLY, STEP), N_FLY - 1]: fly_pose(S, b, i / (N_FLY - 1)); go(os.path.join(OUT, 'fly', b, f'{i:04d}.png'), W_, H_, 20, .1)
    if mode == 'views':
        S.build(1); S.cam.data.type = 'PANO'
        try: S.cam.data.panorama_type = 'EQUIRECTANGULAR'
        except AttributeError: S.cam.data.cycles.panorama_type = 'EQUIRECTANGULAR'
        for b, f in BANDS.items():
            for t in range(4):
                if len(a) > 1 and f'{b}:{t}' not in a: continue   # views high:1 renders just that one
                S.light(float(min(t, 2.98))); S.cam.location = (13.6, -17.2, fz(f) + 1.6); S.cam.rotation_euler = (math.pi / 2, 0, math.pi); go(os.path.join(OUT, 'views', f'{b}_{t}.png'), 4096, 2048, 40, .05)
    if mode == 'stills':
        for nm, p, l, pos, tgt in (('aerial', 1, .25, (-330, -560, 330), (10, 130, 0)), ('pool', 1, 1.7, (-62, -30, 22), (-34, 6, 12)), ('dusk', 1, 2.75, (120, -150, 9), (-10, 0, 47))):
            S.build(p); S.light(l); aim(S.cam, pos, tgt); go(os.path.join(OUT, 'stills', nm + '.png'), 2560, 1440, 64, .04)
