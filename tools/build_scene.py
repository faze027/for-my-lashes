"""Rebuild index.html (the building scene with the game flag on) from the ubt-faculty repo next to this one,
and copy the files the scene loads. Run from this repo:   python tools/build_scene.py [path/to/ubt-faculty]

The building, its model pipeline and the architectural viewer live in ubt-faculty
(https://github.com/faze027/ubt-faculty); this repo only holds the game."""
import glob
import os
import shutil
import subprocess
import sys

HERE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
UBT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "ubt-faculty"))
subprocess.run([sys.executable, "viewer.py", "--game", os.path.join(HERE, "index.html")], cwd=UBT, check=True)
# the joke "are you human?" gate (game/captcha.js) goes in first, so it shows before the building loads
_ix = os.path.join(HERE, "index.html")
_h = open(_ix, encoding="utf-8").read()
if "game/captcha.js" not in _h:
    _h = _h.replace('<div id="fmlboot">', '<script src="game/captcha.js"></script><div id="fmlboot">', 1)
    open(_ix, "w", encoding="utf-8").write(_h)
os.makedirs(os.path.join(HERE, "assets"), exist_ok=True)
for f in glob.glob(os.path.join(UBT, "out", "assets", "*.*")):
    shutil.copy(f, os.path.join(HERE, "assets"))
for f in glob.glob(os.path.join(UBT, "out", "tex_wood_*.jpg")):
    if "preview" not in f:
        shutil.copy(f, HERE)
print("scene rebuilt. If walls or furniture moved, re-bake data/nav.json (see README).")
