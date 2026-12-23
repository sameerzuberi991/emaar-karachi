"""The denoiser leaves transparency grainy. This smooths see-through areas (glass, sheers) of 360 degree rooms; solid areas are untouched.
  blender -b -P glass.py -- file.png ...   (interior.py also calls clean() on every room it renders)"""
import bpy, sys, numpy as np
def box(x, r):
    for ax in (0, 1):
        p = np.concatenate([np.take(x, range(-r - 1, 0), ax), x, np.take(x, range(r), ax)], ax) if ax else np.pad(x, ((r + 1, r), (0, 0)), 'edge')
        c = np.cumsum(p, ax, dtype=np.float64); n = 2 * r + 1; x = ((np.take(c, range(n, c.shape[ax]), ax) - np.take(c, range(c.shape[ax] - n), ax)) / n).astype(np.float32)
    return x
def looks_wrong(path, draft):
    """True when a render differs wildly from its draft: a graphics memory fault can write garbage without stopping."""
    def small(p):
        im = bpy.data.images.load(p, check_existing=False); im.scale(64, 32); a = np.empty(64 * 32 * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); a = a.reshape(-1, 4); return np.concatenate([a[:, :3] * a[:, 3:], a[:, 3:]], 1)
    return float(np.abs(small(path) - small(draft)).mean()) > .12
def clean(path):
    im = bpy.data.images.load(path, check_existing=False); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4); al = a[..., 3].copy(); pre = a[..., :3] * al[..., None]
    for lo, hi, r in ((-1, .5, max(2, w // 680)), (.5, .97, max(1, w // 2048))):
        m = ((al > lo) & (al <= hi)).astype(np.float32); on = m > 0
        def bl(x):
            n, d = x * m, m
            for _ in range(2): n, d = box(n, r), box(d, r)
            return n / np.maximum(d, 1e-5)
        if hi > .5: on &= box(m, r + 1) > .6   # curtains, not the soft edges of furniture and frames
        na = bl(al); a[..., 3][on] = na[on]
        for k in range(3): v = np.clip(bl(pre[..., k]) / np.maximum(na, 1e-3), 0, 1); a[..., k][on] = v[on]
    im.pixels.foreach_set(a.ravel()); im.update(); im.filepath_raw = path; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
if __name__ == '__main__':
    for p in sys.argv[sys.argv.index('--') + 1:]: clean(p); print('CLEAN', p, flush=True)
