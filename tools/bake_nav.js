// Bakes the walk graph the game uses for directions and for the chaser: a flood fill on a 0.5 m grid from the
// entrance, using the scene's own walk collision (walls, furniture, stairs, doors), so every edge is a step the
// player can really take.
// Run in the game page (dev server): const s = document.createElement('script'); s.src = 'tools/bake_nav.js'; document.body.appendChild(s);
// then await NAVBAKE.run()  -> uploads data/nav.json through tools/dev_server.py
(() => {
  const T = THREE, S = 0.5, TILE = 4;
  const NAVBAKE = window.NAVBAKE = {};
  NAVBAKE.run = () => new Promise(res => {
    const {W, startWalk, layers, D, G2} = G3;
    // pause the render loop: otherwise every frame rebuilds the collision set around the player, and edges get tested
    // against walls from somewhere else (that let routes pass through windows and walls)
    const was = window.PAUSE3D; window.PAUSE3D = true;
    startWalk(); const start = W.feet.clone();
    start.x = Math.round(start.x / S) * S; start.z = Math.round(start.z / S) * S;   // on the grid: nodes are tested exactly where they're stored
    // bounds: every room's box, plus 10 m outside so the escape area around the building is included
    const bb = new T.Box3();
    for (const l of layers) if (l.kind === 'room') bb.union(new T.Box3().setFromObject(l.obj));
    bb.expandByVector(new T.Vector3(10, 0, 10));
    const key = p => Math.round(p.x / S) + ',' + Math.round(p.z / S) + ',' + Math.round(p.y * 5);
    const tkey = p => Math.floor(p.x / TILE) + ',' + Math.floor(p.z / TILE) + ',' + Math.round(p.y / 2.5);
    const nodes = new Map(), buckets = new Map(), edges = [];
    const rooms = [], roomIx = new Map();
    const up = new T.Raycaster(), UP = new T.Vector3(0, 1, 0);
    let WS = null;
    const info = p => {                                     // room name + outdoors flag for a node
      const fl = WT.floorAt(p); let r = -1;
      if (fl) { const u = fl.object.userData, id = u.ids ? (u.ids[fl.instanceId ?? 0] || u.ids[0]) : '';
        if (id && !/slab|stair/i.test(id)) { if (!roomIx.has(id)) { roomIx.set(id, rooms.length); rooms.push(id); } r = roomIx.get(id); } }
      up.set(new T.Vector3(p.x, p.y + 1.6, p.z), UP); up.far = 8;
      const out = up.intersectObjects(WS.over, false).length === 0;
      return [r, out ? 1 : 0];
    };
    const push = (p) => { const k = key(p);
      if (nodes.has(k)) return nodes.get(k).i;
      const n = {i: nodes.size, p, k}; nodes.set(k, n);
      const t = tkey(p); if (!buckets.has(t)) buckets.set(t, []); buckets.get(t).push(n); return n.i; };
    WS = WT.near(start); const f0 = WT.floorAt(start); if (f0) start.y = f0.point.y;
    push(start.clone());
    let cur = null; W.on = false;
    const list = [];
    const step = () => { const t0 = performance.now();
      while (performance.now() - t0 < 150) {
        if (!cur || !buckets.get(cur) || !buckets.get(cur).length) {
          buckets.delete(cur);
          if (!buckets.size) return finish();
          let best = null, bd = 1e9; const c = cur ? cur.split(',').map(Number) : [0, 0, 0];
          for (const k of buckets.keys()) { const q = k.split(',').map(Number);
            const d = Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) + 3 * Math.abs(q[2] - c[2]); if (d < bd) { bd = d; best = k; } }
          cur = best; WS = WT.near(buckets.get(cur)[0].p);
        }
        const n = buckets.get(cur).pop(), p = n.p;
        // the collision set only covers a 2.3 m band of height around where it was built: rebuild it for each node's own
        // floor (a stale set from another floor let edges pass through windows and walls)
        if (Math.abs(WS.c.y - p.y) > 0.25 || Math.hypot(WS.c.x - p.x, WS.c.z - p.z) > 3) WS = WT.near(p);
        n.info = info(p); list.push(n);
        for (const [dx, dz] of [[S, 0], [-S, 0], [0, S], [0, -S]]) {
          const q = new T.Vector3(p.x + dx, p.y, p.z + dz);
          if (q.x < bb.min.x || q.x > bb.max.x || q.z < bb.min.z || q.z > bb.max.z) continue;
          if (WT.blocked(p, new T.Vector3(Math.sign(dx), 0, Math.sign(dz)), S)) continue;
          const fl = WT.floorAt(q); if (!fl) continue;
          if (Math.abs(fl.point.y - p.y) > 0.6) continue;     // no drops: every edge can be walked both ways
          q.y = fl.point.y; edges.push(n.i, push(q));
        }
      }
      mc.port2.postMessage(0); };
    const finish = async () => {
      W.on = true;
      const N = nodes.size, all = [...nodes.values()].sort((a, b) => a.i - b.i);
      const adj = new Int32Array(N * 4).fill(-1), cnt = new Uint8Array(N);
      for (let e = 0; e < edges.length; e += 2) { const a = edges[e], b = edges[e + 1]; if (a === b) continue;
        let dup = false; for (let j = 0; j < cnt[a]; j++) if (adj[a * 4 + j] === b) dup = true;
        if (!dup && cnt[a] < 4) adj[a * 4 + cnt[a]++] = b; }
      const out = {cell: S, n: N, rooms,
        x: all.map(n => Math.round(n.p.x / S)), z: all.map(n => Math.round(n.p.z / S)), y: all.map(n => Math.round(n.p.y * 100)),
        r: all.map(n => n.info ? n.info[0] : -1), o: all.map(n => n.info ? n.info[1] : 0), adj: Array.from(adj)};
      const body = JSON.stringify(out);
      await fetch('/upload/nav.json', {method: 'PUT', body});
      window.PAUSE3D = was;
      res({nodes: N, rooms: rooms.length, outdoor: out.o.reduce((a, b) => a + b, 0), kb: Math.round(body.length / 1024)});
    };
    const mc = new MessageChannel(); mc.port1.onmessage = step;
    step();
  });
})();
