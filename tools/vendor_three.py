"""Copy three.js (MIT) into vendor/three/ so the game never depends on a CDN (some browsers and blockers stop
cdn.jsdelivr.net, and then the game can't start). Copies the core build plus only the add-ons the game imports,
following their own relative imports.

Run from this repo:   python tools/vendor_three.py <path to an installed three package, e.g. node_modules/three>
The version must match the importmap in the scene (0.187.0)."""
import json
import os
import re
import shutil
import sys

HERE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SRC = os.path.abspath(sys.argv[1])
OUT = os.path.join(HERE, "vendor", "three")
VERSION = "0.187.0"

ver = json.load(open(os.path.join(SRC, "package.json")))["version"]
assert ver == VERSION, f"three {ver} found, the scene uses {VERSION}"

# add-ons the scene, the game and the dev tools import
used = set()
for root in ("index.html", "game", "tools"):
    p = os.path.join(HERE, root)
    files = [p] if os.path.isfile(p) else [os.path.join(p, f) for f in os.listdir(p) if f.endswith((".js", ".html"))]
    for f in files:
        used |= set(re.findall(r"three/addons/([A-Za-z0-9_/.-]+\.js)", open(f, encoding="utf-8").read()))

shutil.rmtree(OUT, ignore_errors=True)
todo, done = [os.path.join("examples", "jsm", u) for u in sorted(used)], set()
todo += [os.path.join("build", "three.module.js"), os.path.join("build", "three.core.js")]
while todo:
    rel = os.path.normpath(todo.pop())
    if rel in done:
        continue
    done.add(rel)
    src = os.path.join(SRC, rel)
    os.makedirs(os.path.dirname(os.path.join(OUT, rel)), exist_ok=True)
    shutil.copy(src, os.path.join(OUT, rel))
    for imp in re.findall(r"""(?:from|import)\s*['"](\.{1,2}/[^'"]+)['"]""", open(src, encoding="utf-8").read()):
        todo.append(os.path.join(os.path.dirname(rel), imp))
shutil.copy(os.path.join(SRC, "LICENSE"), os.path.join(OUT, "LICENSE"))
print(f"vendor/three: {len(done)} files, {sum(os.path.getsize(os.path.join(OUT, d)) for d in done) // 1024} KB")
