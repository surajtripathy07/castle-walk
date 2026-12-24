# python3 tools/prep.py: packs the downloaded CC0 maps (src/dl/tex) into the room's inputs. Run once; its outputs are kept in src/inputs.
import os, subprocess
from PIL import Image
here = os.path.dirname(__file__); dl = os.path.join(here, '../src/dl/tex'); out = os.path.join(here, '../src/inputs')
def webp(img, name, q=90):
    tmp = os.path.join(out, name + '.png'); img.save(tmp); subprocess.run(['cwebp', '-quiet', '-q', str(q), tmp, '-o', os.path.join(out, name + '.webp')], check=True); os.remove(tmp)
fl = lambda n: Image.open(os.path.join(dl, n))
webp(fl('wood_floor_worn_diff_1k.jpg').convert('RGB'), 'floor_d')
webp(fl('wood_floor_worn_nor_gl_1k.jpg').convert('RGB'), 'floor_n')
# One map for both upholstery cloths: velvet's normal in red and green, the leather's in blue and alpha.
v = fl('velour_velvet_nor_gl_1k.jpg').convert('RGB').resize((1024, 1024)).split(); l = fl('leather_red_02_nor_gl_1k.jpg').convert('RGB').resize((1024, 1024)).split()
tmp = os.path.join(out, 'cloth_n.png'); Image.merge('RGBA', (v[0], v[1], l[0], l[1])).save(tmp); subprocess.run(['cwebp', '-quiet', '-q', '92', '-exact', tmp, '-o', os.path.join(out, 'cloth_n.webp')], check=True); os.remove(tmp)
webp(fl('caban_nor_gl_1k.jpg').convert('RGB').resize((512, 512), Image.LANCZOS), 'wool_n')
print(sorted(os.listdir(out)))
