# For My Lashes

**Play: https://faze027.github.io/for-my-lashes/** (desktop browser, keyboard + mouse)

Your lash appointment is tonight and you're exactly €20 short. Somewhere in the UBT Faculty of Architecture building
(Lipjan) there's a backpack with a €20 note in the front pocket. It's guarded by a man with a CCTV camera for a head.

## How a run goes

1. **The job.** You get a random room and a random backpack colour (18 possible rooms on all four floors, with decoy
   bags of other colours around the building). 3, 2, 1, go: the clock starts.
2. **Find the bag.** The panel in the top right gives directions to the bag: *Move forward, Turn left,
   Turn right, Move backward*, with the distance left. Students are around; nobody stops you.
   - Stairs are announced about 14 m ahead: *Stairs ahead: UP · in 8 m · to the 1st floor*, with a stair icon (green for up, blue for down).
   - On the flight it says *Go UP the stairs / Go DOWN the stairs* and which floor it ends on. *Leave the stairs here* tells you where to get off.
3. **The steal.** Sit down at the desk (**E**). The camera-head guard stands across the desk. A card explains the rules first. A traffic light at the top tells you what to do:
   - **GREEN, he's looking away:** hold **Space** (or the mouse button) and your hand slides toward the bag.
   - **YELLOW, he's turning back** (you hear a servo whirr): let go!
   - **RED, he's watching:** don't move. Moving now fills the red bar; if it fills, the alarm goes off.
   - Your hand stays where it is when you let go. Near the end he sometimes fakes a turn.
4. **Blackout.** You grab the €20 and the power dies. Your flashlight comes on and the guard is gone. You get a
   **30-second head start**, with a big countdown, before he comes for you. The directions switch to the nearest way out of the building.
   - It's meant to be fun and a bit scary, not hard. He's slower than your sprint. Expect flickering light, slamming doors, whispers, and him standing in your flashlight for a moment.
   - Once he's hunting, the readout says how many seconds behind you he is.
5. **Endings.**
   - Get outside with the money: **you made it** (your best time is saved), and the **Lash Studio** opens.
   - Get caught stealing: the alarm goes off. You only get a **20-second head start** before he comes after you. Get outside and **you didn't win… but you survived**.
   - Get caught in the chase: you get **beaten up**, first person. **Caught.**

Controls: **W A S D** move · **mouse** look · **Shift** sprint (limited stamina) · **E** sit · **Space / click** reach ·
**M** music on/off · **Esc** pause.

## The Lash Studio

Your reward for escaping with the €20: turn on your camera, and a face filter draws lashes on your real eyelids, following your face.
- **Length:** from natural to ridiculous (14×).
- **Curl, thickness and fullness** sliders.
- **21 colours,** including rainbow, galaxy, sunset and ice.
- Bottom lashes, liner and glitter.
- **Take photo** saves a PNG to your computer.

Face tracking is [MediaPipe Face Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker) (Apache 2.0) and runs entirely in your browser. Your camera image is never uploaded. You can open it directly at `?lashes`.

## How it's made

- **The building** is the full coordinated model from [ubt-faculty](https://github.com/faze027/ubt-faculty), with the viewer's UI removed:
  - `index.html` is that repo's scene, built with `viewer.py --game`;
  - the architectural viewer (views, exploded model, issues, quantities) stays in that repo.
- **`game/main.js`** holds the game: the flow, HUD, steal minigame, blackout, chase, beat-down and endings.
- **`game/nav.js`** + **`data/nav.json`** are the walk graph: 32,000 points on a 0.5 m grid over every floor, stair and
  the grounds.
  - It was baked by flood-filling the scene's own walk collision (`tools/bake_nav.js`), so every edge is a step you can really take.
  - Distance fields on it drive the directions and the chaser.
  - When the head start ends, the chaser appears at least 24 m behind you (walking distance), away from your exit.
- **`game/lashes.js`** is the Lash Studio: camera, face landmarks, lashes drawn along the eyelid curves on a 2D canvas.
- **`game/props.js`** builds the CCTV head, backpack, €20 note, desk, chair, your hand and the guard's shirt and tie in code.
  The guard's body is a CC0 Quaternius figure, beheaded and suited by `tools/make_people.py` in the ubt-faculty repo.
- **`game/audio.js`** synthesises all music and sound live with the Web Audio API:
  - the sneaky heist groove and the ticking tension during the steal;
  - horror drones, a heartbeat that speeds up as it gets closer, and chase drums;
  - the siren, and the chaser's 3D footsteps and radio rasp.

## Develop

```
python tools/dev_server.py            # http://localhost:8770  (also receives the nav bake)
python tools/build_scene.py           # rebuild index.html + assets from ../ubt-faculty
```

If the building changes, re-bake the walk graph. In the browser console on the dev server:

```js
const s = document.createElement('script'); s.src = 'tools/bake_nav.js'; document.body.appendChild(s);
await NAVBAKE.run()      // writes data/nav.json
```

Credits and licences: [CREDITS.md](CREDITS.md). Everything is free (CC0 / MIT / OFL); nothing was bought.
