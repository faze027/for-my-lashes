# Credits and licences

Everything in this game is free to use. Nothing was bought.

| What | Source | Licence |
|---|---|---|
| The building (model, materials, furniture, site) | [ubt-faculty](https://github.com/faze027/ubt-faculty), rebuilt from D. Nila's 2016 thesis | see that repo |
| Material textures, sky | Poly Haven / ambientCG (listed in `assets/SOURCES.md`) | CC0 |
| People and the guard's body + animations | Quaternius, [Universal Base Characters](https://quaternius.itch.io/universal-base-characters) and [Universal Animation Library](https://quaternius.itch.io/universal-animation-library) (see `assets/PEOPLE_SOURCES.md`) | CC0 |
| Backpack (`assets/backpack.glb`) | modelled in Blender from code (`tools/make_backpack.py`), including its woven-fabric normal map | this repo |
| Your hand (`assets/hand.glb`) | cut from the Quaternius [Universal Base Characters](https://quaternius.itch.io/universal-base-characters) male body (light skin), finger bones kept (`tools/make_hand.py`) | CC0 |
| CCTV camera head, €20 note, desk, chair, sleeve | made in code (`game/props.js`) | this repo |
| Music and sound effects | synthesised live in the browser (`game/audio.js`), no audio files | this repo |
| 3D engine | [three.js](https://threejs.org) r187, copied into `vendor/three/` (with its LICENSE) by `tools/vendor_three.py` | MIT |
| Face tracking (Lash Studio) | [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) 0.10.17 in `vendor/mediapipe/`, plus the Face Landmarker model loaded from Google storage; runs on-device | Apache 2.0 |
| Game logo (`assets/logo.webp`) | artwork supplied by Fayez Ismail for this game | this repo |
| Fonts | Metal Mania (buttons), Playfair Display, Inter (Google Fonts) | SIL Open Font Licence |

The €20 note is a simplified drawing, not a reproduction of the real banknote.
