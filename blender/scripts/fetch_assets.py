"""Download the CC0 Poly Haven assets the Blender scenes use."""
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
UA = {'User-Agent': 'cc0-asset-fetch/1.0'}
MODELS = '''mid_century_lounge_chair modern_arm_chair_01 modern_coffee_table_01 modern_wooden_cabinet coffee_table_round_01
potted_plant_01 potted_plant_02 pachira_aquatica_01 ceramic_vase_01 ceramic_vase_03 brass_vase_01 modern_ceiling_lamp_01
side_table_01 decorative_book_set_01 wooden_bowl_01 hanging_picture_frame_01 dining_chair_02 jacaranda_tree shrub_02 calathea_orbifolia_01'''.split()
TEX = '''oak_veneer_01 american_walnut_veneer laminate_floor_02 marble_01 poly_wool_herringbone hessian_230 curly_teddy_natural
coast_sand_01 asphalt_02 concrete_pavement beige_wall_001 aerial_beach_01 coast_land_rocks_01 brown_leather grass_ground
concrete_wall_008 dirt_aerial_02 large_sandstone_blocks_01'''.split()
HDRI = '''industrial_sunset_02_puresky qwantani_sunset_puresky qwantani_dusk_1_puresky qwantani_dusk_2_puresky kloppenheim_06_puresky'''.split()
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
def save(url, path):
    if os.path.exists(path): return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + '.part', 'wb') as f: f.write(get(url))
    os.rename(path + '.part', path)
def job(kind, name):
    try:
        f = json.loads(get(f'https://api.polyhaven.com/files/{name}'))
        d = os.path.join(ROOT, kind, name)
        if kind == 'hdri': save(f['hdri']['4k']['hdr']['url'], os.path.join(ROOT, 'hdri', name + '.hdr'))
        elif kind == 'model':
            g = f['gltf']['1k']['gltf']; save(g['url'], os.path.join(d, name + '.gltf'))
            for rel, inc in g['include'].items():
                assert '..' not in rel and not rel.startswith('/')
                save(inc['url'], os.path.join(d, rel))
        else:
            for m, out in (('Diffuse', 'diff'), ('Rough', 'rough'), ('nor_gl', 'nor')):
                if m in f: save(f[m]['2k']['jpg']['url'], os.path.join(d, out + '.jpg'))
        return None
    except Exception as e: return f'{kind}/{name}: {e!r}'
jobs = [('model', m) for m in MODELS] + [('tex', t) for t in TEX] + [('hdri', h) for h in HDRI]
with ThreadPoolExecutor(8) as ex: errs = [e for e in ex.map(lambda j: job(*j), jobs) if e]
print(len(jobs) - len(errs), 'ok;', 'errors:', errs)
