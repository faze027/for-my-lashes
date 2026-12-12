# For My Lashes

**Play: https://faze027.github.io/for-my-lashes/** (desktop browser, keyboard + mouse)

Your lash appointment is tonight and you're exactly €20 short. Somewhere in the UBT Faculty of Architecture building
(Lipjan) there's a backpack with a €20 note in the front pocket. It's guarded by a man with a CCTV camera for a head.

## How a run goes

1. **The job.** You get a random room and a random backpack colour (18 possible rooms on all four floors, with decoy
   bags of other colours around the building). 3, 2, 1, go: the clock starts.
2. **Find the bag.** The panel in the top right gives directions to the bag: *Move forward, Turn left,
   Turn right, Move backward, Go up the stairs, Go down the stairs*, with the distance left. Students are around; nobody stops you.
3. **The steal.** Sit down at the desk (**E**). The camera-head guard stands across the desk.
   - Hold **mouse** or **Space** to slide your hand toward the bag. You can only move while he's **looking away**.
   - When his head turns back, you hear the servo whirr. Let go before the lens is on you: **● REC = freeze**.
   - Moving under his gaze fills the red bar. If it fills, you're caught.
   - The closer you get, the shorter his glances away, the faster he snaps back, and the more often he fakes a turn.
4. **Blackout.** You grab the €20 and the power dies. Your flashlight comes on and the guard is gone. Something is now
   **15 seconds behind you** and getting faster. The directions switch to the nearest way out of the building.
   - The readout under the stamina bar says how many seconds behind you it is.
5. **Endings.**
   - Get outside with the money: **you made it** (your best time is saved).
   - Get caught stealing: the alarm goes off and he comes after you himself. Get outside and **you didn't win… but you survived**.
   - Get caught in the chase: you get **beaten up**, first person. **Caught.**

Controls: **W A S D** move · **mouse** look · **Shift** sprint (limited stamina) · **E** sit · **Space / click** reach ·
**M** music on/off · **Esc** pause.

The lash simulator (after you escape with the money) is planned next.

## How it's made

- **The building** is the full coordinated model from [ubt-faculty](https://github.com/faze027/ubt-faculty), with the viewer's UI removed:
  - `index.html` is that repo's scene, built with `viewer.py --game`;
  - the architectural viewer (views, exploded model, issues, quantities) stays in that repo.
- **`game/main.js`** holds the game: the flow, HUD, steal minigame, blackout, chase, beat-down and endings.
- **`game/nav.js`** + **`data/nav.json`** are the walk graph: 32,000 points on a 0.5 m grid over every floor, stair and
  the grounds.
  - It was baked by flood-filling the scene's own walk collision (`tools/bake_nav.js`), so every edge is a step you can really take.
  - Distance fields on it drive the directions and the chaser.
  - The "15 seconds" is measured along that graph at the chaser's starting speed. It starts on the far side of you from the exit where possible.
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
