// For My Lashes - the Lash Studio (your reward for escaping with the €20).
// Your camera + a live face filter: lashes drawn on your real eyelids, following your face. Pick the colour, length
// (up to absurdly long), curl, thickness and fullness, add bottom lashes, take a photo.
// Face tracking: MediaPipe Face Landmarker (Apache 2.0), runs entirely in your browser - nothing is uploaded.

const MP = new URL('../vendor/mediapipe', import.meta.url).href;   // MediaPipe Tasks Vision 0.10.17 (Apache-2.0), served from this repo: no CDN to block
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
// eyelid landmarks, outer corner -> inner corner (subject's left eye, then right eye)
const EYES = [
  {up: [33, 246, 161, 160, 159, 158, 157, 173, 133], lo: [33, 7, 163, 144, 145, 153, 154, 155, 133]},
  {up: [263, 466, 388, 387, 386, 385, 384, 398, 362], lo: [263, 249, 390, 373, 374, 380, 381, 382, 362]},
];
const COLORS = [
  ['Black', '#0b0b0d'], ['Brown', '#4a2c1a'], ['Pink', '#ff4fa3'], ['Hot pink', '#ff1f8e'], ['Red', '#e0132f'], ['Orange', '#ff7a1a'],
  ['Gold', '#e8b931'], ['Yellow', '#ffe14a'], ['Lime', '#8cff3a'], ['Green', '#1fbf5f'], ['Teal', '#13c4c4'], ['Sky', '#4fc3ff'],
  ['Blue', '#2453ff'], ['Purple', '#8a3cff'], ['Lilac', '#c9a2ff'], ['White', '#f5f5f5'], ['Silver', '#b9c0c8'], ['Rainbow', 'rainbow'],
  ['Galaxy', 'galaxy'], ['Sunset', 'sunset'], ['Ice', 'ice'],
];

export function openStudio(onClose) {
  const st = {len: 3, curl: 0.55, thick: 1, full: 1, color: '#0b0b0d', bottom: true, liner: true, glitter: false};
  const root = document.createElement('div'); root.id = 'studio';
  root.innerHTML = `<style>
#studio{position:fixed;inset:0;z-index:50;background:#0a060a;color:#fff;font-family:Inter,system-ui,sans-serif;display:flex}
#studio .stage{position:relative;flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden}
#studio canvas{max-width:100%;max-height:100%;border-radius:18px;box-shadow:0 20px 80px rgba(255,60,150,.25)}
#studio .msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:30px;font-size:17px;color:#f0dbe6;line-height:1.6}
#studio .side{width:330px;padding:22px 22px 18px;background:rgba(24,12,20,.96);border-left:1px solid rgba(255,120,180,.2);overflow:auto}
#studio h2{margin:0;font:900 italic 34px 'Playfair Display',Georgia,serif;color:#ffd0e4}#studio .sub{color:#c9b3c0;font-size:13px;margin:4px 0 14px}
#studio label{display:block;margin:14px 0 4px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#ffb3d3}
#studio label span{float:right;color:#fff;letter-spacing:0}
#studio input[type=range]{width:100%;accent-color:#ff4f9a}
#studio .lsw{display:flex;flex-wrap:wrap;gap:7px}
#studio .lsw button{width:34px;height:34px;flex:none;border-radius:50%;border:2px solid rgba(255,255,255,.15);cursor:pointer;padding:0}
#studio .lsw button.on{border-color:#fff;transform:scale(1.12);box-shadow:0 0 12px rgba(255,255,255,.5)}
#studio .tg{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#studio .tg button{flex:1;border:1px solid rgba(255,255,255,.2);background:transparent;color:#fff;border-radius:10px;padding:8px;cursor:pointer;font:600 12.5px Inter}
#studio .tg button.on{background:#ff4f9a;border-color:#ff4f9a;color:#14040b}
#studio .act{display:flex;gap:8px;margin-top:18px}#studio .act button{flex:1;border:0;border-radius:999px;padding:12px;font:800 13px Inter;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}
#studio .snap{background:linear-gradient(180deg,#ff8fc0,#ff3d8f);color:#14040b}#studio .done{background:rgba(255,255,255,.12);color:#fff}
#studio .priv{margin-top:14px;font-size:11px;color:#9d8a96;line-height:1.5}
</style>
<div class="stage"><canvas></canvas><div class="msg">Starting your camera…<br><small>Your browser will ask for permission. Everything stays on your device.</small></div></div>
<div class="side"><h2>Lash Studio</h2><div class="sub">You earned it. €20, well spent.</div>
  <label>Length <span id="lv"></span></label><input type="range" id="len" min="0.6" max="14" step="0.1" value="3">
  <label>Curl <span id="cv"></span></label><input type="range" id="curl" min="0" max="1.4" step="0.01" value="0.55">
  <label>Thickness <span id="tv"></span></label><input type="range" id="thick" min="0.4" max="3" step="0.05" value="1">
  <label>Fullness <span id="fv"></span></label><input type="range" id="full" min="0.4" max="2.5" step="0.05" value="1">
  <label>Colour <span id="colv">Black</span></label><div class="lsw"></div>
  <div class="tg"><button id="bot" class="on">Bottom lashes</button><button id="lin" class="on">Liner</button><button id="gli">Glitter</button></div>
  <div class="act"><button class="snap">Take photo</button><button class="done">Done</button></div>
  <div class="priv">Face tracking runs in your browser (MediaPipe). Your camera image is never uploaded. Photos are saved only to your computer.</div></div>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), msg = $('.msg');
  const fmtL = v => v >= 10 ? 'ridiculous' : v >= 6 ? 'dramatic' : v >= 3 ? 'long' : 'natural';
  const sync = () => { $('#lv').textContent = `${st.len.toFixed(1)}× · ${fmtL(st.len)}`; $('#cv').textContent = Math.round(st.curl * 100) + '%';
    $('#tv').textContent = st.thick.toFixed(2) + '×'; $('#fv').textContent = st.full.toFixed(2) + '×'; };
  for (const [id, k] of [['len', 'len'], ['curl', 'curl'], ['thick', 'thick'], ['full', 'full']]) $('#' + id).oninput = e => { st[k] = +e.target.value; sync(); };
  sync();
  const sw = $('.lsw');
  for (const [name, c] of COLORS) { const b = document.createElement('button'); b.title = name;
    b.style.background = c === 'rainbow' ? 'conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)' : c === 'galaxy' ? 'radial-gradient(circle at 30% 30%,#c9a2ff,#2a1060 60%,#05020f)'
      : c === 'sunset' ? 'linear-gradient(135deg,#ffe14a,#ff4f9a,#6a1fd0)' : c === 'ice' ? 'linear-gradient(135deg,#fff,#9fe3ff,#2453ff)' : c;
    if (c === st.color) b.classList.add('on');
    b.onclick = () => { st.color = c; sw.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('#colv').textContent = name; };
    sw.appendChild(b); }
  for (const [id, k] of [['bot', 'bottom'], ['lin', 'liner'], ['gli', 'glitter']]) $('#' + id).onclick = e => { st[k] = !st[k]; e.target.classList.toggle('on', st[k]); };

  let stream = null, video = null, fl = null, raf = 0, alive = true, lastT = -1, faces = null;
  const stop = st => st && st.getTracks().forEach(t => t.stop());
  const close = () => { if (!alive) return; alive = false; cancelAnimationFrame(raf); stop(stream); if (fl) { try { fl.close(); } catch (_) {} fl = null; }
    root.remove(); onClose && onClose(); };
  $('.done').onclick = close;
  $('.snap').onclick = () => { cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'for-my-lashes.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }, 'image/png'); };

  (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({video: {width: {ideal: 1280}, height: {ideal: 720}, facingMode: 'user'}, audio: false});
    } catch (e) { msg.innerHTML = 'No camera - the Lash Studio needs your webcam.<br><small>Allow camera access for this site and try again.</small>'; return; }
    if (!alive) { stop(stream); return; }                 // closed while the browser was still asking: switch the camera straight off
    video = document.createElement('video'); video.srcObject = stream; video.muted = true; video.playsInline = true; await video.play();
    cv.width = video.videoWidth; cv.height = video.videoHeight;
    msg.innerHTML = 'Loading face tracking…';
    try {
      const {FilesetResolver, FaceLandmarker} = await import(/* @vite-ignore */ MP + '/vision_bundle.js');
      const vision = await FilesetResolver.forVisionTasks(MP + '/wasm');
      const f = await FaceLandmarker.createFromOptions(vision, {baseOptions: {modelAssetPath: MODEL, delegate: 'GPU'}, runningMode: 'VIDEO', numFaces: 1});
      if (!alive) { f.close(); return; }                 // closed while the tracker was loading
      fl = f;
      msg.style.display = 'none';
    } catch (e) { console.error(e); msg.innerHTML = 'Face tracking could not load (are you offline?).'; }
    if (!alive) return;
    const loop = () => { if (!alive) return; raf = requestAnimationFrame(loop);
      if (fl && video.readyState >= 2 && video.currentTime !== lastT) { lastT = video.currentTime; const r = fl.detectForVideo(video, performance.now()); faces = r.faceLandmarks; }
      if (window.LASH_FAKE) faces = window.LASH_FAKE;   // test hook: synthetic landmarks
      draw(); };
    loop();
  })();

  function draw() {
    const W = cv.width, H = cv.height;
    g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(video, 0, 0, W, H); g.restore();   // selfie mirror
    if (!faces || !faces[0]) return;
    const L = faces[0], P = i => ({x: (1 - L[i].x) * W, y: L[i].y * H});
    for (const e of EYES) eye(e, P);
  }
  const spline = (pts, t) => {                                       // Catmull-Rom through the lid points, t in [0,1]
    const n = pts.length - 1, f = t * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
    const c = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u * u + (-a + 3 * b - 3 * c2 + d) * u * u * u);
    return {x: c(p0.x, p1.x, p2.x, p3.x), y: c(p0.y, p1.y, p2.y, p3.y)};
  };
  function colorAt(t, k) {
    const c = st.color;
    if (c === 'rainbow') return `hsl(${(t * 330 + k * 0) % 360},95%,58%)`;
    if (c === 'galaxy') return `hsl(${265 + 40 * Math.sin(t * 9)},85%,${30 + 30 * t}%)`;
    if (c === 'sunset') return `hsl(${50 - t * 110},95%,58%)`;
    if (c === 'ice') return `hsl(205,95%,${92 - t * 45}%)`;
    return c;
  }
  function lash(B, dir, curlDir, len, w, color, glow) {
    // tapered curved lash: quadratic from the lid out along dir, bending toward curlDir
    const c1 = {x: B.x + dir.x * len * 0.55, y: B.y + dir.y * len * 0.55};
    const end = {x: B.x + (dir.x * 0.75 + curlDir.x * 0.65) * len, y: B.y + (dir.y * 0.75 + curlDir.y * 0.65) * len};
    const N = 7, left = [], right = [];
    for (let i = 0; i <= N; i++) { const s = i / N, a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
      const x = a * B.x + b * c1.x + c * end.x, y = a * B.y + b * c1.y + c * end.y;
      const dx = 2 * (1 - s) * (c1.x - B.x) + 2 * s * (end.x - c1.x), dy = 2 * (1 - s) * (c1.y - B.y) + 2 * s * (end.y - c1.y), dl = Math.hypot(dx, dy) || 1;
      const hw = w * (1 - s * 0.92) / 2; left.push([x - dy / dl * hw, y + dx / dl * hw]); right.push([x + dy / dl * hw, y - dx / dl * hw]); }
    g.beginPath(); g.moveTo(left[0][0], left[0][1]); for (const p of left) g.lineTo(p[0], p[1]); for (let i = right.length - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
    g.closePath(); g.fillStyle = color; g.fill();
    if (glow) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(end.x, end.y, Math.max(1, w * 0.7), 0, 7); g.fill(); }
  }
  function eye(e, P) {
    const up = e.up.map(P), lo = e.lo.map(P), outer = up[0], inner = up[up.length - 1];
    const ew = Math.hypot(outer.x - inner.x, outer.y - inner.y); if (ew < 8) return;
    const cx = (outer.x + inner.x) / 2, cy = (outer.y + inner.y) / 2;
    const ax = {x: (outer.x - inner.x) / ew, y: (outer.y - inner.y) / ew};          // toward the outer corner
    let upn = {x: ax.y, y: -ax.x}; const mid = up[4]; if ((mid.x - cx) * upn.x + (mid.y - cy) * upn.y < 0) upn = {x: -upn.x, y: -upn.y};   // away from the eye
    if (st.liner) { g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,6,10,.85)'; g.lineWidth = ew * 0.035 * Math.min(2, st.thick);
      g.beginPath(); for (let i = 0; i <= 30; i++) { const p = spline(up, i / 30); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
      const wing = {x: outer.x + ax.x * ew * 0.18 + upn.x * ew * 0.08, y: outer.y + ax.y * ew * 0.18 + upn.y * ew * 0.08}; g.moveTo(outer.x, outer.y); g.lineTo(wing.x, wing.y); g.stroke(); }
    const n = Math.round(34 * st.full), base = ew * 0.17 * st.len, w = ew * 0.016 * st.thick;
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < n; k++) {               // two staggered rows = fuller
      const t = 0.02 + 0.96 * (k + pass * 0.5) / n; if (t > 0.98) continue;
      const B = spline(up, t), B2 = spline(up, Math.min(1, t + 0.01)), tx = B2.x - B.x, ty = B2.y - B.y, tl = Math.hypot(tx, ty) || 1;
      let nx = -ty / tl, ny = tx / tl; if (nx * upn.x + ny * upn.y < 0) { nx = -nx; ny = -ny; }
      const flare = (1 - t) * 0.6 - 0.15;                                            // outer lashes fan outward, inner ones a little in
      const dir = {x: nx + ax.x * flare, y: ny + ax.y * flare}, dl = Math.hypot(dir.x, dir.y); dir.x /= dl; dir.y /= dl;
      const cd = {x: dir.x * (1 - st.curl) + upn.x * st.curl + ax.x * st.curl * 0.35, y: dir.y * (1 - st.curl) + upn.y * st.curl + ax.y * st.curl * 0.35};
      const prof = 0.45 + 0.75 * Math.pow(Math.sin(Math.PI * (1 - t) * 0.82 + 0.2), 1.4);   // longest toward the outer corner
      const len = base * prof * (pass ? 0.82 : 1) * (0.92 + 0.16 * Math.sin(k * 12.9898));
      lash(B, dir, cd, len, w * (pass ? 0.85 : 1), colorAt(t, k), st.glitter && k % 3 === 0);
    }
    if (st.bottom) for (let k = 0; k < Math.round(16 * st.full); k++) {
      const t = 0.08 + 0.8 * k / (16 * st.full), B = spline(lo, t), B2 = spline(lo, Math.min(1, t + 0.01)), tx = B2.x - B.x, ty = B2.y - B.y, tl = Math.hypot(tx, ty) || 1;
      let nx = -ty / tl, ny = tx / tl; if (nx * upn.x + ny * upn.y > 0) { nx = -nx; ny = -ny; }
      const dir = {x: nx + ax.x * (1 - t) * 0.4, y: ny + ax.y * (1 - t) * 0.4}, dl = Math.hypot(dir.x, dir.y); dir.x /= dl; dir.y /= dl;
      lash(B, dir, dir, base * 0.32 * (0.6 + 0.5 * (1 - t)), w * 0.7, colorAt(t, k), false);
    }
  }
}
