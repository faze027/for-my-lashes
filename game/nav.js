// Walk graph (baked by tools/bake_nav.js): 0.5 m grid nodes on every floor, edges = steps the player can really take.
// Distance fields (Dijkstra toward a goal) drive the top-right directions and the chaser.

class Heap {                                                     // binary min-heap of [key, node]
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) { const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = key; v[i] = val; }
  pop() { const k = this.k, v = this.v, top = v[0], lk = k.pop(), lv = v.pop(); const n = k.length;
    if (n) { let i = 0; while (true) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = lk; v[i] = lv; }
    return top; }
}

export class Nav {
  constructor(j) {
    const N = this.n = j.n, S = this.cell = j.cell;
    this.x = new Float32Array(N); this.z = new Float32Array(N); this.y = new Float32Array(N);
    for (let i = 0; i < N; i++) { this.x[i] = j.x[i] * S; this.z[i] = j.z[i] * S; this.y[i] = j.y[i] / 100; }
    this.ix = Int32Array.from(j.x); this.iz = Int32Array.from(j.z);
    this.room = Int16Array.from(j.r); this.out = Uint8Array.from(j.o); this.rooms = j.rooms;
    this.adj = Int32Array.from(j.adj);
    // reverse edges (for "distance from every node TO the goal")
    const cnt = new Uint8Array(N); this.radj = new Int32Array(N * 6).fill(-1);
    for (let a = 0; a < N; a++) for (let s = 0; s < 4; s++) { const b = this.adj[a * 4 + s]; if (b >= 0 && cnt[b] < 6) this.radj[b * 6 + cnt[b]++] = a; }
    this.grid = new Map();                                      // (ix, iz) -> node ids (several floors)
    for (let i = 0; i < N; i++) { const k = this.ix[i] * 4096 + this.iz[i]; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(i); }
  }
  at(ix, iz, y, tol = 0.6) {                                    // the node in this cell at about height y
    const a = this.grid.get(ix * 4096 + iz); if (!a) return -1;
    let best = -1, bd = tol; for (const i of a) { const d = Math.abs(this.y[i] - y); if (d < bd) { bd = d; best = i; } } return best;
  }
  nearest(p, r = 6) {                                           // closest node to a feet position (prefers the same floor)
    const cx = Math.round(p.x / this.cell), cz = Math.round(p.z / this.cell); let best = -1, bd = 1e9;
    for (let rr = 0; rr <= r; rr++) {
      for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== rr) continue;
        const a = this.grid.get((cx + dx) * 4096 + cz + dz); if (!a) continue;
        for (const i of a) { const dy = this.y[i] - p.y; if (dy > 0.7 || dy < -1.2) continue;
          const d = (this.x[i] - p.x) ** 2 + (this.z[i] - p.z) ** 2 + 4 * dy * dy; if (d < bd) { bd = d; best = i; } }
      }
      if (best >= 0 && rr >= 1) break;
    }
    return best;
  }
  len(a, b) { return Math.hypot(this.x[a] - this.x[b], this.z[a] - this.z[b], (this.y[a] - this.y[b]) * 1.5); }
  // distance (m) from every node to the nearest goal node, walking forward along edges
  field(goals) {
    const N = this.n, d = new Float32Array(N).fill(Infinity), h = new Heap();
    for (const g of goals) { d[g] = 0; h.push(0, g); }
    while (h.size) { const b = h.pop(), db = d[b];
      for (let s = 0; s < 6; s++) { const a = this.radj[b * 6 + s]; if (a < 0) break; const nd = db + this.len(a, b); if (nd < d[a]) { d[a] = nd; h.push(nd, a); } } }
    return d;
  }
  // follow a field downhill from node a: the route as node ids (max m metres)
  route(a, d, m = 1e9) {
    const out = [a]; let cur = a, L = 0;
    while (d[cur] > 0 && L < m && out.length < 4000) {
      let best = -1, bd = d[cur];
      for (let s = 0; s < 4; s++) { const b = this.adj[cur * 4 + s]; if (b >= 0 && d[b] < bd) { bd = d[b]; best = b; } }
      if (best < 0) break; L += this.len(cur, best); out.push(best); cur = best;
    }
    return out;
  }
  // can you walk a straight line from node a to node b on the grid (same floor, every cell walkable)?
  line(a, b) {
    const dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a], L = Math.hypot(dx, dz), n = Math.ceil(L / (this.cell * 0.5));
    let y = this.y[a];
    for (let i = 1; i < n; i++) { const t = i / n, x = this.x[a] + dx * t, z = this.z[a] + dz * t;
      const k = this.at(Math.round(x / this.cell), Math.round(z / this.cell), y, 0.45); if (k < 0) return false; y = this.y[k];
      // also the 4 cells around (the player is 0.6 m wide)
      if (this.at(Math.floor(x / this.cell), Math.floor(z / this.cell), y, 0.45) < 0 || this.at(Math.ceil(x / this.cell), Math.ceil(z / this.cell), y, 0.45) < 0) return false; }
    return Math.abs(this.y[b] - y) < 0.45;
  }
  // string-pulled route: corner points only
  smooth(ids, maxPts = 12) {
    const pts = [ids[0]]; let i = 0;
    while (i < ids.length - 1 && pts.length < maxPts) {
      let j = Math.min(ids.length - 1, i + 40);
      while (j > i + 1 && !this.line(ids[i], ids[j])) j--;
      pts.push(ids[j]); i = j;
    }
    return pts;
  }
}
