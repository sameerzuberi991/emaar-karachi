"""Makes a smooth horizon-colour strip from each sky, used by the distance haze. Sampling the photo directly leaves vertical streaks.
  blender -b -P haze_strips.py"""
import bpy, os, numpy as np
H = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'hdri')); os.makedirs(os.path.join(H, 'haze'), exist_ok=True)
for f in sorted(os.listdir(H)):
    if not f.endswith('.hdr'): continue
    im = bpy.data.images.load(os.path.join(H, f)); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3]
    c = lambda el: int((.5 + el / 180) * h); band = np.median(a[c(1):c(5)], 0); band = np.minimum(band, np.median(band, 0) * 5)
    n = 256; band = band[:w // n * n].reshape(n, -1, 3).mean(1); d = np.minimum(np.arange(n), n - np.arange(n)) * 360 / n; g = np.exp(-.5 * (d / 14) ** 2); g /= g.sum()
    s = np.stack([np.real(np.fft.ifft(np.fft.fft(band[:, k]) * np.fft.fft(g))) for k in range(3)], 1).astype(np.float32)
    o = bpy.data.images.new(f, n, 8, float_buffer=True); px = np.ones((8, n, 4), np.float32); px[..., :3] = s; o.pixels.foreach_set(px.ravel()); o.filepath_raw = os.path.join(H, 'haze', f); o.file_format = 'HDR'; o.save(); print('STRIP', f, s.min(0).round(2), s.max(0).round(2), flush=True)
