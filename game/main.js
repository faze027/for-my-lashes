// FOR MY LASHES - a first-person heist + chase in the UBT Faculty of Architecture building (Lipjan).
// Flow: title -> briefing + 3-2-1 -> find the backpack (directions top-right) -> sit down -> steal the €20 while the
// camera-head guard isn't looking (red light / green light) -> lights cut, flashlight on, 30 s head start, then he hunts
// you -> get out of the building. Caught stealing: alarm, only 20 s head start, you can only survive.
// Caught in the chase: you get beaten up (first person) and lose.

while (!window.G3) await new Promise(r => setTimeout(r, 100));
const G = window.G3, {THREE, scene, camera, W, D} = G;
const {Sound} = await import('./audio.js');
const {Nav} = await import('./nav.js');
const P = await import('./props.js');
await P.preload();                                              // the modelled backpack + hand (assets/*.glb)
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const canvas = G.renderer.domElement;
const snd = new Sound();
const lockMouse = () => { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) {} };
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// ---------------- tuning ----------------
const RUN = 5.5;                                                   // m/s: you always run (no sprint key, no stamina)
W.arrowStrafe = true;                                              // arrow keys move like W A S D
const CH_V0 = 4.0, CH_ACC = 0.025, CH_VMAX = 5.0;                // chaser: 4.0 m/s rising slowly to 5.0 - still slower than you (5.5)
// head start before the chase, in seconds: [with the €20, caught stealing]. Easy is the original game.
const DIFF = {easy: {name: 'Easy', t: [30, 20]}, medium: {name: 'Medium', t: [20, 13]}, hard: {name: 'Hard', t: [12, 8]}};
let HEAD_MONEY = 30, HEAD_CAUGHT = 20, DIFF_K = 'easy';
const SPAWN_MIN = 24;                                            // when the money head start ends he appears at least this far behind you (walking distance)
const REACH_TIME = 4.2;                                          // seconds of holding to reach the bag
const BAGS = [['PINK', '#e0388f'], ['RED', '#c62828'], ['YELLOW', '#f2c230'], ['GREEN', '#2e9d58'], ['PURPLE', '#6a3fb5'], ['ORANGE', '#ef7a1a'], ['TEAL', '#13a3a8']];

// ---------------- HUD + screens ----------------
document.head.insertAdjacentHTML('beforeend', `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@1,700;1,900&family=Inter:wght@400;600;800&family=Metal+Mania&display=swap" rel="stylesheet">
<style>
#fml{position:fixed;inset:0;pointer-events:none;font-family:Inter,system-ui,sans-serif;color:#fff;z-index:10;user-select:none}
#fml .scr{position:absolute;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;pointer-events:auto;text-align:center}
#fml .scr.on{display:flex}
#title{background:radial-gradient(ellipse at 50% 55%,rgba(14,3,8,.62),rgba(5,2,6,.94) 72%)}   /* dark enough for the logo and the red tagline over the building */
.logo{display:block;height:min(46vh,520px);max-width:92vw;object-fit:contain;margin:-2vh auto 0;filter:drop-shadow(0 18px 40px rgba(0,0,0,.75)) drop-shadow(0 0 30px rgba(200,20,70,.25))}
.tag{margin-top:6px;font:400 20px 'Metal Mania',Impact,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#e8436f;text-shadow:0 2px 0 #2a0008}
.blurb{max-width:560px;margin:14px auto 0;font-size:16px;line-height:1.6;color:#e9dfe6}
/* buttons in the logo's style: torn metal plate, blood-pink paint, scratches, drips, jagged metal lettering */
.btnp,.gtog{--grime:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='60'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9 .35' numOctaves='3' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 .08 0 0 0 0 0 0 0 0 0 .02 0 0 0 1.6 -.75'/%3E%3C/filter%3E%3Crect width='160' height='60' filter='url(%23n)'/%3E%3C/svg%3E");
  position:relative;isolation:isolate;pointer-events:auto;cursor:pointer;border:0;background:none;text-transform:uppercase;transition:transform .15s,filter .15s}
.btnp::before,.gtog::before{content:'';position:absolute;inset:0;z-index:-1;
  clip-path:polygon(2% 10%,8% 0,21% 7%,34% 1%,49% 8%,62% 0,77% 6%,90% 0,98% 11%,100% 42%,97% 63%,100% 90%,89% 100%,75% 93%,60% 100%,45% 92%,29% 100%,13% 94%,0 100%,3% 68%,0 44%)}
.btnp{margin-top:30px;padding:15px 50px 17px;font:400 24px 'Metal Mania',Impact,sans-serif;letter-spacing:.1em;color:#fff1f5;
  text-shadow:0 2px 0 #3a000c,0 -1px 0 rgba(255,255,255,.25),0 0 14px rgba(255,70,130,.55);filter:drop-shadow(0 10px 22px rgba(150,10,45,.5))}
.btnp::before{background:var(--grime),repeating-linear-gradient(97deg,transparent 0 37px,rgba(40,0,10,.35) 37px 38px,transparent 38px 71px),
  linear-gradient(180deg,#f0559a 0%,#c3164f 48%,#7a0620 100%);box-shadow:inset 0 2px 0 rgba(255,220,235,.45)}
.btnp::after{content:'';position:absolute;left:12%;right:12%;top:calc(100% - 3px);height:16px;z-index:-1;pointer-events:none;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 16' preserveAspectRatio='none'%3E%3Cpath fill='%237a0620' d='M0 0H200V2C190 2 188 4 187 9S183 14 182 9 180 2 170 2H120C112 2 111 5 110 13S105 16 104 10 102 2 96 2H50C44 2 43 4 42 8S39 11 38 7 36 2 30 2H0Z'/%3E%3C/svg%3E") center/100% 100% no-repeat}
.btnp:hover{transform:translateY(-2px) scale(1.04);filter:drop-shadow(0 10px 26px rgba(255,30,60,.75)) drop-shadow(0 0 10px rgba(255,40,40,.5))}
.btnp:active{transform:translateY(1px) scale(.99)}
.btnp:disabled{opacity:.55;cursor:wait;transform:none;filter:grayscale(.5) drop-shadow(0 10px 22px rgba(0,0,0,.4))}
.keys{margin-top:26px;display:flex;gap:18px;flex-wrap:wrap;justify-content:center;font-size:12.5px;color:#cbbfc7}
.keys b{display:inline-block;min-width:22px;padding:3px 7px;margin-right:6px;border:1px solid rgba(255,255,255,.35);border-radius:6px;color:#fff;font-weight:600}
#brief{background:rgba(4,2,5,.72)}
.card{max-width:520px;padding:34px 38px;border-radius:18px;background:rgba(18,10,16,.92);border:1px solid rgba(255,120,180,.25);box-shadow:0 30px 80px rgba(0,0,0,.6);text-align:left}
.card h2{margin:0 0 6px;font:900 italic 34px 'Playfair Display',Georgia,serif;color:#ffd0e4}.card p{margin:12px 0;line-height:1.6;color:#eadde4;font-size:15.5px}
.dcard{text-align:center}.drow{display:flex;flex-direction:column;gap:14px;align-items:center;margin-top:18px}
.drow .btnp{min-width:300px;margin-top:0}.drow .btnp small{display:block;font:600 12px system-ui,sans-serif;letter-spacing:.02em;opacity:.8;margin-top:4px;text-transform:none}
.card .bag{display:inline-block;padding:1px 10px;border-radius:6px;font-weight:800;color:#111}
.card small{color:#b9a9b3}
#big{position:absolute;left:0;right:0;top:38%;text-align:center;font:900 italic clamp(40px,7vw,96px) 'Playfair Display',Georgia,serif;text-shadow:0 8px 40px rgba(0,0,0,.7);opacity:0;transition:opacity .25s}
#big small{display:block;font:600 18px Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;margin-top:12px;color:#ffc1d9}
#tl{position:absolute;left:22px;top:18px;display:none}
#tl .t{font:800 30px Inter,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:.02em;text-shadow:0 2px 10px rgba(0,0,0,.6)}
#tl .o{margin-top:4px;font-size:14px;color:#f3e6ee;text-shadow:0 1px 6px rgba(0,0,0,.8);max-width:340px}
#dir{position:absolute;right:20px;top:18px;width:250px;padding:14px 16px 14px;border-radius:16px;background:rgba(10,8,12,.62);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.12);display:none}
#dir .row{display:flex;align-items:center;gap:14px}#dir svg{width:58px;height:58px;flex:none;transition:transform .15s linear}
#dir .i{font:800 19px Inter,sans-serif;line-height:1.15}#dir .d{margin-top:3px;font-size:13px;color:#d5c8d0}
#dir.up{border-color:#5be39a;box-shadow:0 0 24px rgba(91,227,154,.35)}#dir.down{border-color:#8fb4ff;box-shadow:0 0 24px rgba(143,180,255,.35)}
#dir .to{margin-top:10px;padding-top:9px;border-top:1px solid rgba(255,255,255,.12);font-size:12px;color:#c4b5be;letter-spacing:.04em}
#prompt{position:absolute;left:50%;bottom:16%;transform:translateX(-50%);padding:10px 18px;border-radius:12px;background:rgba(10,8,12,.7);font-size:16px;display:none}
#prompt b{border:1px solid #fff8;border-radius:6px;padding:1px 8px;margin:0 3px}
#stam{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);width:240px;height:6px;border-radius:9px;background:rgba(255,255,255,.18);display:none;overflow:hidden}
#stam i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#ff6aa8,#fff);border-radius:9px}
#near{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);font:700 13px Inter,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#ff9fa0;display:none;text-shadow:0 1px 8px #000}
#xh{position:absolute;left:50%;top:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#fff;opacity:.75;box-shadow:0 0 0 1px #0007;display:none}
#rec{position:absolute;left:50%;top:84px;transform:translateX(-50%);display:none;text-align:center}
#rec .l{font:800 15px Inter,sans-serif;letter-spacing:.3em;padding:6px 14px;border-radius:8px;background:rgba(0,0,0,.55)}
#rec .bar{margin:10px auto 0;width:300px;height:8px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden}
#rec .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7cf2b5,#fff)}
#rec .sus{margin:6px auto 0;width:300px;height:4px;border-radius:9px;background:rgba(255,255,255,.1);overflow:hidden}#rec .sus i{display:block;height:100%;width:0;background:#ff3b3b}
#rec .h{margin-top:8px;font-size:13px;color:#e6d8e0;text-shadow:0 1px 6px #000}#rec .pct{margin-top:6px;font-size:12.5px;color:#e6d8e0;text-shadow:0 1px 6px #000}
#tlight{position:absolute;left:50%;top:18px;transform:translateX(-50%);display:none;align-items:center;gap:14px;padding:10px 18px 10px 12px;border-radius:999px;background:rgba(8,6,10,.78);border:1px solid rgba(255,255,255,.14)}
#tlight .lamps{display:flex;gap:7px;padding:6px 9px;border-radius:999px;background:#0b0b0d}
#tlight .lamps i{width:26px;height:26px;border-radius:50%;background:#26262a;transition:background .08s,box-shadow .08s}
#tlight.red .lamps i:nth-child(1){background:#ff3030;box-shadow:0 0 18px #ff3030}#tlight.yellow .lamps i:nth-child(2){background:#ffc21a;box-shadow:0 0 18px #ffc21a}
#tlight.green .lamps i:nth-child(3){background:#2fe07a;box-shadow:0 0 18px #2fe07a}
#tlight .msg{font:600 17px Inter,sans-serif;white-space:nowrap}#tlight.red .msg b{color:#ff5050}#tlight.yellow .msg b{color:#ffc21a}#tlight.green .msg b{color:#3ef08a}
#howto{background:rgba(4,2,5,.6)}#howto .card{max-width:600px}#howto .rule{display:flex;gap:16px;align-items:center;margin:14px 0}
#howto .lmp{width:30px;height:30px;border-radius:50%;flex:none}#howto .rule p{margin:0}
#near .cd{display:block;font:900 italic 64px 'Playfair Display',serif;letter-spacing:0;line-height:1;margin-bottom:4px}
#fx{position:absolute;inset:0;pointer-events:none}
#vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 45%,rgba(120,0,10,.85) 100%);opacity:0}
#black{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none}
#end .card{text-align:center}#end h1{margin:0;font:900 italic clamp(40px,6vw,72px) 'Playfair Display',Georgia,serif;line-height:1}
#end .sub{margin-top:14px;font-size:17px;color:#eadde4}#end .stats{margin-top:18px;font-size:14px;color:#bfb0b9}
#pause{background:rgba(0,0,0,.55)}#pause h2{font:900 italic 44px 'Playfair Display',serif;margin:0}
#mute{position:absolute;right:22px;bottom:18px;font-size:12px;color:#cdbfc8;display:none}
.gtog{margin-top:18px;padding:8px 24px 9px;font:400 16px 'Metal Mania',Impact,sans-serif;letter-spacing:.08em;color:#d9cbd1;text-shadow:0 1px 0 #000}
.gtog::before{background:var(--grime),linear-gradient(180deg,#4a4246,#221c1f 60%,#140f11);box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}
.gtog b{font-weight:400;color:#ff4f8e;text-shadow:0 0 10px rgba(255,60,120,.6)}.gtog.off b{color:#8d8186;text-shadow:none}
.gtog:hover{transform:translateY(-1px);color:#fff}
</style>`);
const ui = document.createElement('div'); ui.id = 'fml';
ui.innerHTML = `
<div id="fx"><div id="vig"></div><div id="black"></div></div>
<div id="tl"><div class="t">0:00</div><div class="o"></div></div>
<div id="dir"><div class="row"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.25)"/><path id="arw" d="M32 12 L46 36 L36 33 L36 52 L28 52 L28 33 L18 36 Z" fill="#fff"/></svg>
  <div><div class="i">Move forward</div><div class="d"></div></div></div><div class="to"></div></div>
<div id="prompt"></div><div id="xh"></div><div id="stam"><i></i></div><div id="near"></div>
<div id="tlight"><div class="lamps"><i></i><i></i><i></i></div><div class="msg"></div></div>
<div id="rec"><div class="bar"><i></i></div><div class="pct"></div><div class="sus"><i></i></div><div class="h">red bar = he's getting suspicious · full = alarm</div></div>
<div id="big"></div><div id="mute">M - music on/off &nbsp;·&nbsp; G - floor guide <span id="gstate">on</span></div>
<div class="scr on" id="title">
  <img class="logo" src="${new URL('../assets/logo.webp', import.meta.url).href}" alt="For My Lashes" draggable="false">
  <div class="tag">a heist. a blackout. a chase.</div>
  <div class="blurb">Your lash appointment is tonight and you're exactly €20 short. Somewhere in the Faculty of Architecture there's a backpack with a €20 note in the front pocket. It's guarded by a man with a CCTV camera for a head.</div>
  <button class="btnp" id="play" disabled>Loading the building…</button>
  <button class="gtog" id="gtog">Floor guide: <b>ON</b></button>
  <div class="keys"><span><b>W A S D</b> / <b>Arrows</b>move</span><span><b>Mouse</b>look</span><span><b>E</b>sit / interact</span><span><b>Space</b> / <b>Click</b>reach</span><span><b>M</b>music</span><span><b>G</b>floor guide</span></div>
</div>
<div class="scr" id="diff"><div class="card dcard"><h2>Difficulty</h2><p>How long a head start do you get before he comes after you?</p>
  <div class="drow"><button class="btnp" data-d="easy">Easy<small>30 s with the money · 20 s if caught</small></button>
  <button class="btnp" data-d="medium">Medium<small>20 s with the money · 13 s if caught</small></button>
  <button class="btnp" data-d="hard">Hard<small>12 s with the money · 8 s if caught</small></button></div></div></div>
<div class="scr" id="brief"><div class="card"><h2>The job</h2><div id="briefTxt"></div><button class="btnp" id="go">I'm ready</button></div></div>
<div class="scr" id="howto"><div class="card"><h2>How to steal the €20</h2>
  <div class="rule"><div class="lmp" style="background:#2fe07a;box-shadow:0 0 14px #2fe07a"></div><p><b>GREEN - he's looking away.</b> Hold <b>Space</b> (or the mouse button) and your hand slides toward the bag.</p></div>
  <div class="rule"><div class="lmp" style="background:#ffc21a;box-shadow:0 0 14px #ffc21a"></div><p><b>YELLOW - he's turning back</b> (you hear a whirr). <b>Let go now!</b></p></div>
  <div class="rule"><div class="lmp" style="background:#ff3030;box-shadow:0 0 14px #ff3030"></div><p><b>RED - he's watching you.</b> Don't move. Moving now fills the red bar; if it fills, the alarm goes off.</p></div>
  <p><small>Your hand stays where it is when you let go. Get it all the way to the bag to grab the €20.</small></p>
  <button class="btnp" id="howgo">Got it</button></div></div>
<div class="scr" id="pause"><h2>Paused</h2><button class="btnp" id="resume">Resume</button><br><button class="gtog" id="gtog2">Floor guide: <b>ON</b></button></div>
<div class="scr" id="end"><div class="card"><h1></h1><div class="sub"></div><div class="stats"></div><button class="btnp" id="studioBtn" style="display:none">Open the Lash Studio</button><br><button class="btnp" id="again">Play again</button></div></div>`;
document.body.appendChild(ui); document.getElementById('fmlboot')?.remove();   // the game title takes over from the plain loading screen
const $ = s => ui.querySelector(s);
const show = (id, on = true) => $(id).classList.toggle('on', on);
const disp = (id, v) => { $(id).style.display = v; };
function big(html, ms = 1400) { const b = $('#big'); b.innerHTML = html; b.style.opacity = 1; clearTimeout(big.t); if (ms) big.t = setTimeout(() => b.style.opacity = 0, ms); }

// ---------------- data ----------------
const nav = new Nav(await (await fetch('data/nav.json', {cache: 'no-cache'})).json());
const roomName = i => i < 0 ? 'outside' : nav.rooms[i].replace(/ - [\d.]+ m²$/, '');
const floorName = y => y < -1 ? 'basement' : y < 2.6 ? 'ground floor' : y < 6.5 ? '1st floor' : '2nd floor';
// stages: in rooms with space, a 2.5 x 3.5 m clear block (player chair -> desk -> guard)
const STAGES = [];
{
  const want = /Lecture|Library|Group-work|Lab B|Buffet (east|west)/, dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const byRoom = new Map();
  for (let i = 0; i < nav.n; i++) { const r = nav.room[i]; if (r < 0 || nav.out[i] || !want.test(nav.rooms[r])) continue;
    for (const [fx, fz] of dirs) { const rx = fz, rz = -fx; let ok = true;
      for (let a = -2; a <= 2 && ok; a++) for (let b = -1; b <= 5 && ok; b++) {
        const k = nav.at(nav.ix[i] + a * rx + b * fx, nav.iz[i] + a * rz + b * fz, nav.y[i], 0.1); if (k < 0 || nav.room[k] !== r) ok = false; }
      if (ok) { if (!byRoom.has(r)) byRoom.set(r, []); byRoom.get(r).push([i, fx, fz]); } } }
  for (const [r, cs] of byRoom) {                                // the candidate nearest the middle of the room's free floor
    let cx = 0, cz = 0, n = 0; for (let i = 0; i < nav.n; i++) if (nav.room[i] === r) { cx += nav.x[i]; cz += nav.z[i]; n++; } cx /= n; cz /= n;
    let best = null, bd = 1e9; for (const c of cs) { const [i, fx, fz] = c, mx = nav.x[i] + fx * 1.2, mz = nav.z[i] + fz * 1.2, d = (mx - cx) ** 2 + (mz - cz) ** 2; if (d < bd) { bd = d; best = c; } }
    STAGES.push({room: r, node: best[0], f: V3(best[1], 0, best[2])});
  }
}
// Real desks: where the room has proper desks, the stage IS one of them (you sit at it, the backpack is on it, he stands
// behind it), instead of a game desk dropped into an aisle between the room's own desks. Rooms without one keep the
// game desk, with any of the room's furniture it would overlap hidden.
const FURN = [];
{ const m4 = new THREE.Matrix4();
  for (const l of G.layers) { const o = l.obj; if (l.kind !== 'furniture' || !o.isInstancedMesh) continue; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m4); m4.premultiply(o.matrixWorld); FURN.push({o, k, b: o.geometry.boundingBox.clone().applyMatrix4(m4)}); } } }
const isTop = b => b.max.y - b.min.y <= 0.08 && Math.max(b.max.x - b.min.x, b.max.z - b.min.z) >= 0.5;
const underTop = (x, z, y, skip, pad = 0.25) => FURN.some(e => e !== skip && isTop(e.b) && e.b.max.y > y + 0.55 && e.b.max.y < y + 1.1 &&
  x > e.b.min.x - pad && x < e.b.max.x + pad && z > e.b.min.z - pad && z < e.b.max.z + pad);
{
  const want = /Lecture|Library|Group-work|Lab B|Buffet (east|west)/, best = new Map(), cell = nav.cell;
  const node = (x, z, y) => nav.at(Math.round(x / cell), Math.round(z / cell), y, 0.3);
  for (const e of FURN) { const b = e.b, sx = b.max.x - b.min.x, sz = b.max.z - b.min.z;
    if (b.max.y - b.min.y > 0.08 || Math.max(sx, sz) < 1.0 || Math.max(sx, sz) > 2.4 || Math.min(sx, sz) < 0.5 || Math.min(sx, sz) > 1.1) continue;
    const c = b.getCenter(V3()), n = nav.nearest(V3(c.x, c.y - 0.75, c.z), 2); if (n < 0) continue;
    const r = nav.room[n], fy = nav.y[n], h = b.max.y - fy; if (r < 0 || nav.out[n] || !want.test(nav.rooms[r]) || h < 0.68 || h > 0.82) continue;
    const depth = sx >= sz ? sz : sx;
    for (const f of sx >= sz ? [V3(0, 0, 1), V3(0, 0, -1)] : [V3(1, 0, 0), V3(-1, 0, 0)]) {
      const o = c.clone().addScaledVector(f, -(depth / 2 + 0.35)); o.y = fy;
      const st = o.clone().addScaledVector(f, -0.6), ns = node(st.x, st.z, fy);
      if (ns < 0 || nav.room[ns] !== r || underTop(o.x, o.z, fy, e, 0.1) || underTop(st.x, st.z, fy, e, 0.1)) continue;   // room to stand up behind you
      let gd = -1;                                               // he stands across the desk - past the far side of the whole desk island
      for (let t = depth / 2 + 0.7; t <= depth / 2 + 2.9 && gd < 0; t += 0.2) { const g = c.clone().addScaledVector(f, t), ng = node(g.x, g.z, fy);
        if (ng >= 0 && nav.room[ng] === r && !underTop(g.x, g.z, fy, e, 0.3)) gd = t; }
      if (gd < 0) continue;
      let cx = 0, cz = 0, k = 0; for (let i = 0; i < nav.n; i += 7) if (nav.room[i] === r) { cx += nav.x[i]; cz += nav.z[i]; k++; }
      const sc = (c.x - cx / k) ** 2 + (c.z - cz / k) ** 2;
      if (!best.has(r) || sc < best.get(r).sc) best.set(r, {sc, st: {room: r, node: ns, f, o, real: {top: e, depth, h, gd}}}); } }
  for (const [r, {st}] of best) { const i = STAGES.findIndex(s => s.room === r); if (i >= 0) STAGES[i] = st; else STAGES.push(st); }
}
// exits: open ground around the building, at least 2 m from any indoor floor
const EXITS = [];
{
  const N = nav.n, ground = i => nav.out[i] && nav.y[i] > -0.6 && nav.y[i] < 0.45;
  const d = new Int32Array(N).fill(-1), q = [];
  for (let i = 0; i < N; i++) if (!ground(i)) { d[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const a = q[h]; for (let s = 0; s < 4; s++) { const b = nav.adj[a * 4 + s]; if (b >= 0 && d[b] < 0) { d[b] = d[a] + 1; q.push(b); } } }
  for (let i = 0; i < N; i++) if (ground(i) && d[i] >= 4) EXITS.push(i);
}
// the escape route goes out through the building's real exterior doors (main entrance, west end), never through a gap in the
// facade or off an edge: its goals are the open ground 3-6 m outside those doors, and it is built without drop steps
const FOOT = D.exits ? D.exits.foot : null;
const inFoot = (x, z) => { if (!FOOT) return false; let c = false;
  for (let i = 0, j = FOOT.length - 1; i < FOOT.length; j = i++) { const [xi, zi] = FOOT[i], [xj, zj] = FOOT[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const DOOR_GOALS = [];
if (D.exits) for (let i = 0; i < nav.n; i++) {
  if (!nav.out[i] || nav.y[i] < -0.7 || nav.y[i] > 0.75 || inFoot(nav.x[i], nav.z[i])) continue;
  for (const [x, z] of D.exits.doors) { const dd = Math.hypot(nav.x[i] - x, nav.z[i] - z); if (dd > 3 && dd < 6) { DOOR_GOALS.push(i); break; } }
}
const exitField = nav.field(DOOR_GOALS.length ? DOOR_GOALS : EXITS, true), isExit = new Uint8Array(nav.n);
for (const i of EXITS) isExit[i] = 1; for (const i of DOOR_GOALS) isExit[i] = 1;      // through a door, or anywhere out on open ground

// ---------------- assets ----------------
const loader = new G.GLTFLoader();
const guardSrc = await loader.loadAsync('assets/guard.glb');
const woodTex = new THREE.TextureLoader().load('tex_wood_panel.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; });
const STAGE = new THREE.Group(); scene.add(STAGE);

function makeGuard() {
  const o = G.SkeletonUtils.clone(guardSrc.scene);
  o.traverse(m => { if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    m.material = mats.map(x => { const c = x.clone(), n = x.name || '';
      if (/^(Top|Sleeve)/.test(n)) { c.color.set('#24262b'); c.roughness = 0.72; }
      else if (/^Trousers/.test(n)) { c.color.set('#1f2125'); c.roughness = 0.75; }
      else if (/^Shoes/.test(n)) { c.color.set('#0b0b0c'); c.roughness = 0.3; }
      return c; });
    if (m.material.length === 1) m.material = m.material[0]; });
  const mixer = new THREE.AnimationMixer(o), A = {};
  for (const c of guardSrc.animations) A[c.name.replace(/\.\d+$/, '')] = mixer.clipAction(c);
  const g = {o, mixer, A, cur: null, yaw: 0, headYaw: 0, head: null, light: null};
  g.play = (name, fade = 0.25, once = false) => { const a = A[name]; if (!a || (g.cur === a && !once)) return a;
    if (g.cur === a) { a.reset().play(); return a; }
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = once; a.enabled = true; a.setEffectiveWeight(1); a.play();
    if (g.cur) g.cur.crossFadeTo(a, fade, false); g.cur = a; return a; };
  g.play('Idle_Loop', 0); mixer.update(0); o.updateMatrixWorld(true);
  let neck = null, spine = null; o.traverse(b => { if (b.isBone && /neck_01/i.test(b.name)) neck = b; if (b.isBone && /spine_03/i.test(b.name)) spine = b; });
  // mount the camera head on the neck and the shirt + tie on the chest, in the rest pose (they follow the animation)
  const nw = neck.getWorldPosition(V3(0, 0, 0));
  const head = P.cameraHead(); head.position.copy(nw).add(V3(0, 0.035, 0.0)); head.scale.setScalar(1.12); o.add(head); head.updateMatrixWorld(true); neck.attach(head);
  const tie = P.tie(); tie.position.copy(nw).add(V3(0, -0.025, 0.118)); tie.rotation.x = -0.12; o.add(tie); tie.updateMatrixWorld(true); spine.attach(tie);
  const eye = new THREE.PointLight(0xff2020, 0, 5, 2); head.userData.housing.add(eye); eye.position.set(0, 0, 0.35);
  g.head = head; g.eye = eye;
  return g;
}
const guard = makeGuard(); guard.o.visible = false;

// flashlight
const flash = new THREE.SpotLight(0xfff0dc, 0, 34, 0.46, 0.5, 1.0); flash.castShadow = true; flash.shadow.mapSize.set(512, 512);
flash.shadow.bias = -0.0004; flash.shadow.camera.near = 0.15; flash.shadow.camera.far = 32; scene.add(flash, flash.target);
const fill = new THREE.PointLight(0xbfd0ff, 0, 7, 2); scene.add(fill);

// ---------------- lights: day / dark / alarm ----------------
const EMIS = [];                                                // every glowing material of the building (fittings, exit signs)
scene.traverse(o => { if (!o.isMesh || STAGE === o.parent) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material]))
  if (m && m.emissive && m.emissiveIntensity > 0.2 && m.emissive.getHex() && !EMIS.find(e => e.m === m)) {
    const c = m.emissive; EMIS.push({m, c: c.clone(), i: m.emissiveIntensity, exit: c.g > c.r * 1.3 && c.g > c.b * 1.1}); } });
scene.add(guard.o);
const DAY = {bg: scene.background, env: scene.environmentIntensity, sun: G.sun.intensity, hemi: G.hemi.intensity, hc: G.hemi.color.clone(), bloom: G.bloom.strength};
let lightMode = 'day';
function setLights(mode) {
  lightMode = mode;
  if (mode === 'day') {
    W.dark = false; scene.background = DAY.bg; scene.fog = null; G.sun.intensity = DAY.sun; G.sun.castShadow = true; G.hemi.intensity = DAY.hemi; G.hemi.color.copy(DAY.hc);
    G.bloom.strength = DAY.bloom; for (const e of EMIS) { e.m.emissive.copy(e.c); e.m.emissiveIntensity = e.i; } W.inT = 0; flash.intensity = 0; fill.intensity = 0; return;
  }
  W.dark = true; scene.background = new THREE.Color(mode === 'alarm' ? 0x0a0203 : 0x020306); scene.fog = new THREE.FogExp2(0x000000, mode === 'alarm' ? 0.035 : 0.05);
  G.sun.intensity = 0; G.sun.castShadow = false; G.amb.intensity = 0; for (const r of G.RIG) r.intensity = 0;
  scene.environment = G.roomEnv; scene.environmentIntensity = 0.012; G.hemi.color.set(mode === 'alarm' ? 0xff2a2a : 0x34456a); G.hemi.intensity = mode === 'alarm' ? 0.05 : 0.03;
  G.bloom.strength = 0.55;
  for (const e of EMIS) { if (e.exit) { e.m.emissive.copy(e.c); e.m.emissiveIntensity = e.i * 1.2; } else { e.m.emissiveIntensity = 0; if (mode === 'alarm') e.m.emissive.set(0xff1010); } }
}
function alarmPulse(t) {                                         // red emergency strobe
  const k = Math.pow(Math.max(0, Math.sin(t * 0.0042)), 6);
  G.hemi.intensity = 0.03 + 0.22 * k; for (const e of EMIS) if (!e.exit) e.m.emissiveIntensity = 1.6 * k;
}

// ---------------- run state ----------------
const S = {phase: 'title', t0: 0, time: 0, money: false, stage: null, bag: null, bagCol: null, decoys: [], field: null, chaser: null,
  stepAcc: 0, dirT: 0, paused: false};
window.FML = {S, nav, STAGES, EXITS, DOOR_GOALS, exitField, guard, setLights, snd};          // console / test hook

function stagePose(st) {                                        // world positions of the stage pieces
  const i = st.node, o = st.o ? st.o.clone() : V3(nav.x[i], nav.y[i], nav.z[i]), f = st.f.clone(), r = V3(-f.z, 0, f.x);   // r = right of the seated player
  const at = (side, fwd, up = 0) => o.clone().addScaledVector(r, side).addScaledVector(f, fwd).add(V3(0, up, 0));
  const depth = st.real ? st.real.depth : 0.8, top = st.real ? st.real.h : 0.757;   // near edge of the desk is always 0.35 m in front of you
  return {o, f, r, at, yaw: Math.atan2(f.x, f.z), top, bagF: 0.35 + Math.min(0.63, depth * 0.62), guardF: st.real ? 0.35 + depth / 2 + st.real.gd : 1.85};
}
function setupRun() {
  STAGE.clear(); S.decoys = [];
  const st = S.stage = pick(STAGES), ps = S.pose = stagePose(st), col = S.bagCol = pick(BAGS);
  // put back what the last run hid, then hide the room's own furniture where your chair, the guard and the backpack go
  for (const h of S.hidden || []) { h.o.setMatrixAt(h.k, h.m); h.o.instanceMatrix.needsUpdate = true; } S.hidden = [];
  const hide = test => { for (const e of FURN) if (e !== st.real?.top && test(e.b)) { const m = new THREE.Matrix4(); e.o.getMatrixAt(e.k, m);
    S.hidden.push({o: e.o, k: e.k, m}); e.o.setMatrixAt(e.k, new THREE.Matrix4().makeScale(0, 0, 0)); e.o.instanceMatrix.needsUpdate = true; } };
  const near = (b, p, rad, maxUp) => { const c = b.getCenter(V3()); return Math.hypot(c.x - p.x, c.z - p.z) < rad && b.max.y < ps.o.y + maxUp && b.max.y > ps.o.y - 0.3; };
  const chP = ps.at(0, -0.05), gP = ps.at(-0.05, ps.guardF), bagP = ps.at(0.12, ps.bagF);
  hide(b => near(b, chP, 0.55, 1.1) || near(b, gP, 0.5, 1.4) || (b.min.y > ps.o.y + ps.top - 0.03 && near(b, bagP, 0.35, ps.top + 0.6)));
  if (!st.real) {                                                // no real desk here: the game's desk, and nothing of the room's inside it
    const dc = ps.at(0, 0.75); hide(b => near(b, dc, 0.85, 1.2) && !(b.max.y - b.min.y > 1.5));
    const dk = P.desk(woodTex); dk.position.copy(dc); dk.rotation.y = ps.yaw; STAGE.add(dk); }
  const ch = P.chair(); ch.position.copy(chP); ch.rotation.y = ps.yaw; STAGE.add(ch);
  const bag = S.bag = P.backpack(col[1]); bag.position.copy(ps.at(0.12, ps.bagF, ps.top)); bag.rotation.y = ps.yaw + Math.PI + 0.25; STAGE.add(bag);
  guard.o.position.copy(gP); guard.yaw = ps.yaw + Math.PI; guard.o.rotation.y = guard.yaw; guard.o.visible = true; guard.headYaw = 0;
  guard.head.userData.housing.rotation.set(0, 0, 0); guard.eye.intensity = 0; guard.head.userData.irisM.emissiveIntensity = 0.6; guard.play('Idle_Loop', 0);
  // decoys: other colours, in other rooms, on the floor beside a chair spot
  const others = STAGES.filter(s => s.room !== st.room).sort(() => Math.random() - 0.5).slice(0, 7), cols = BAGS.filter(b => b !== col);
  for (const [k, s] of others.entries()) { const q = stagePose(s), b = P.backpack(cols[k % cols.length][1]); b.position.copy(q.at(0.5, 0.2)); b.rotation.set(0, q.yaw + rnd(-1, 1), 0); STAGE.add(b); S.decoys.push(b); }
  // keep people away from the stage
  for (const p of G.PPL) { const d = p.o.position.distanceTo(ps.o); p.hide = d < 5.5; }
  S.field = nav.field([st.node]);
  S.money = false; S.time = 0; S.chaser = null; S.steal = null; S.run = (S.run || 0) + 1; S.alarm = false;
}

// ---------------- flow ----------------
const playBtn = $('#play');
(async () => { for (let i = 0; i < 90 && window.SITE_REAL === undefined; i++) await new Promise(r => setTimeout(r, 500));
  // Build the shaders for the blackout and alarm lighting now, behind the loading screen. Otherwise the GPU builds
  // ~30 of them the moment the lights go out, which froze the game for a second or more right after grabbing the €20.
  playBtn.textContent = 'Getting the lights ready…';
  await new Promise(r => setTimeout(r, 30)); try { G.WT.prebuild?.(); } catch (e) { console.warn(e); }   // walls for the collision, built once
  try { for (const m of ['dark', 'alarm', 'day']) { setLights(m); await G.renderer.compileAsync(scene, camera); } } catch (_) { setLights('day'); }
  playBtn.disabled = false; playBtn.textContent = 'Play'; })();
playBtn.onclick = () => { snd.init(); snd.setScene('title'); show('#title', false); show('#diff'); };
for (const b of document.querySelectorAll('#diff [data-d]')) b.onclick = () => {
  DIFF_K = b.dataset.d; [HEAD_MONEY, HEAD_CAUGHT] = DIFF[DIFF_K].t; snd.click?.(); show('#diff', false); setupRun(); brief(); };
$('#go').onclick = () => { show('#brief', false); countdown(); };
$('#again').onclick = () => { snd.init(); snd.setScene('title'); show('#end', false); reset(); setupRun(); brief(); };
// Resume always resumes; the mouse lock is a bonus. (Chrome refuses a new lock for ~1 s after Esc, and some embedded
// browsers never allow one: waiting for the lock left the game stuck on the pause screen.) Without the lock you look by dragging.
function resumeGame() { if (!S.paused) return; S.paused = false; S.t0 += performance.now() - S.pausedAt; show('#pause', false);
  if (S.phase !== 'steal') W.on = true; lastT = performance.now(); }
$('#resume').onclick = () => { resumeGame(); lockMouse(); };
async function studio() { const {openStudio} = await import('./lashes.js'); window.PAUSE3D = true; show('#end', false); const was = snd.muted; snd.setMuted(true);
  openStudio(() => { window.PAUSE3D = false; snd.setMuted(was); show('#end'); }); }
$('#studioBtn').onclick = studio;
if (location.search.includes('lashes')) { show('#title', false); show('#end', true); $('#end h1').textContent = 'Lash Studio'; $('#end .sub').textContent = ''; $('#studioBtn').style.display = 'inline-block'; }
$('#howgo').onclick = () => { if (S.phase !== 'howto') return; show('#howto', false); lockMouse(); S.phase = 'steal'; S.steal.light = null; disp('#rec', 'block'); disp('#tlight', 'flex'); big('Wait for GREEN', 1300); };

function brief() {
  show('#title', false); show('#brief');
  const st = S.stage, y = nav.y[st.node], col = S.bagCol;
  $('#briefTxt').innerHTML = `<p>There's a <span class="bag" style="background:${col[1]}">${col[0]}</span> backpack in <b>${roomName(st.room)}</b> (${floorName(y)}). €20 is sticking out of the front pocket.</p>
    <p>It's guarded. When you get there, <b>sit down</b> and reach for it <b>only while he's looking away</b>. If he sees your hand move, the alarm goes off.</p>
    <p>Follow the directions in the top right. Once you have the money, <b>get out of the building</b>.</p>
    <p><b>${DIFF[DIFF_K].name}:</b> ${HEAD_MONEY} s head start with the money, ${HEAD_CAUGHT} s if he catches you stealing.</p><p><small>Tip: you always run. Don't stop moving once he's after you.</small></p>`;
}
function countdown() {
  lockMouse();
  G.startWalk({p: D.walk.p, z: 0.6, f: D.walk.f}); W.speed = 0; W.noPeople = false; S.phase = 'count';
  show('#title', false); disp('#tl', 'block'); disp('#xh', 'block'); disp('#mute', 'block'); disp('#dir', 'block');
  $('#tl .o').innerHTML = `Find the <b style="color:${S.bagCol[1]}">${S.bagCol[0]}</b> backpack · ${roomName(S.stage.room)}`;
  snd.setScene('heist');
  let n = 3; const tick = () => { if (n > 0) { big(String(n), 900); snd.beep(); n--; setTimeout(tick, 1000); }
    else { big('GO', 800); snd.go(); S.phase = 'mission'; S.t0 = performance.now(); } };
  tick();
}
function reset() {
  setLights('day'); W.hold = false; W.noPeople = false; G.PEOPLE.visible = true; for (const p of G.PPL) p.hide = false;
  guard.o.visible = false; guard.eye.intensity = 0; canvas.style.filter = ''; $('#black').style.opacity = 0; $('#vig').style.opacity = 0;
  if (S.hand) { scene.remove(S.hand); S.hand = null; }
  disp('#tlight', 'none'); disp('#rec', 'none'); S.flickUntil = 0; S.shake = 0; S.apparition = false;
}
function hud(on) { for (const id of ['#tl', '#dir', '#xh']) disp(id, on ? 'block' : 'none'); }

// pointer lock = playing; losing it pauses
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  if (!locked && ['mission', 'chase', 'steal', 'count'].includes(S.phase) && !S.paused) { S.paused = true; S.pausedAt = performance.now(); W.on = false; show('#pause'); }
  if (locked) resumeGame();
});
addEventListener('keydown', e => {
  if (e.code === 'KeyM') { snd.setMuted(!snd.muted); }
  if (e.code === 'KeyG') setGuide(S.guideOff);
  if (e.code === 'KeyE' && S.phase === 'mission' && S.canSit) sitDown();
  if (e.code === 'Space' && S.phase === 'steal') { S.reach = true; e.preventDefault(); }
});
addEventListener('keyup', e => { if (e.code === 'Space') S.reach = false; });
addEventListener('mousedown', e => { if (S.phase === 'steal' && e.button === 0) S.reach = true; });
addEventListener('mouseup', () => { S.reach = false; });
addEventListener('mousemove', e => { if (S.phase === 'steal' && document.pointerLockElement === canvas && S.steal) {
  S.steal.ly = clamp(S.steal.ly - e.movementX * 0.002, -0.5, 0.5); S.steal.lp = clamp(S.steal.lp - e.movementY * 0.002, -0.35, 0.3); } });

// ---------------- the steal (red light / green light) ----------------
function sitDown() {
  S.phase = 'sit'; W.on = false; W.hold = true; disp('#prompt', 'none'); hud(false);
  const ps = S.pose, from = camera.position.clone(), q0 = camera.quaternion.clone();
  const eye = ps.at(0, -0.02, 1.2), look = ps.at(0, ps.guardF - 0.15, 0.98);
  const m = new THREE.Matrix4().lookAt(eye, look, V3(0, 1, 0)), q1 = new THREE.Quaternion().setFromRotationMatrix(m);
  const hand = S.hand = P.hand(); scene.add(hand);
  S.steal = {prog: 0, susp: 0, mode: 'watch', t: 2.2, ly: 0, lp: 0, eye, look, q1, last: 0, fake: 0, hy: 0};
  placeHand(0, 0);
  const t0 = performance.now();
  S.anim = t => { const k = Math.min(1, (t - t0) / 1100), e = k * k * (3 - 2 * k);
    camera.position.lerpVectors(from, eye, e); camera.quaternion.slerpQuaternions(q0, q1, e);
    if (k >= 1) { S.anim = null; S.phase = 'howto'; if (document.pointerLockElement) document.exitPointerLock(); show('#howto'); snd.setScene('tension'); } };
}
function placeHand(prog, tt) {
  const ps = S.pose, h = S.hand, a = ps.at(0.17, 0.42, ps.top + 0.04), b = ps.at(0.09, ps.bagF - 0.14, ps.top + 0.1);
  h.position.lerpVectors(a, b, prog); h.position.y += Math.sin(tt * 0.02) * 0.002 * (S.reach ? 1 : 0.3);
  h.rotation.set(0, ps.yaw + Math.PI + 0.12, 0); h.rotateX(-0.08);
  h.userData.curl(prog > 0.97 ? 0.9 : 0.15 + 0.1 * Math.sin(tt * 0.003));
}
function updSteal(dt, t) {
  const s = S.steal, h = guard.head.userData.housing;
  // the guard's head: watch you -> turn away -> look away -> (servo whirr, YELLOW) turn back -> watch (RED)
  s.t -= dt;
  const away = s.side || 1;
  if (s.mode === 'watch' && s.t <= 0) { s.mode = 'turnaway'; s.side = Math.random() < 0.5 ? -1 : 1; s.dur = 0.5; s.t = s.dur; snd.servo(0.5); }
  else if (s.mode === 'turnaway' && s.t <= 0) { s.mode = 'away'; s.t = rnd(1.6, 3.2) * (1 - 0.25 * s.prog); s.fake = s.prog > 0.4 && Math.random() < 0.3 ? rnd(0.4, s.t - 0.3) : 0; }
  else if (s.mode === 'away' && s.fake > 0 && s.t <= s.fake) { s.fake = 0; s.mode = 'fake'; s.dur = 0.6; s.t = s.dur; snd.servo(0.5); }
  else if (s.mode === 'fake' && s.t <= 0) { s.mode = 'away'; s.t = rnd(0.7, 1.5); }
  else if (s.mode === 'away' && s.t <= 0) { s.mode = 'turnback'; s.dur = clamp(0.85 - 0.3 * s.prog, 0.5, 0.85); s.t = s.dur; snd.servo(s.dur); }
  else if (s.mode === 'turnback' && s.t <= 0) { s.mode = 'watch'; s.t = rnd(1.2, 2.2); }
  let target;
  if (s.mode === 'watch') target = 0;
  else if (s.mode === 'turnaway') target = away * 1.65 * (1 - s.t / s.dur);
  else if (s.mode === 'away') target = away * 1.65 + Math.sin(t * 0.0013) * 0.12;
  else if (s.mode === 'fake') { const k = 1 - s.t / s.dur; target = away * (1.65 - 0.85 * Math.sin(k * Math.PI)); }
  else target = away * 1.65 * (s.t / s.dur);
  s.hy = target; h.rotation.y = s.hy; h.rotation.x = s.mode === 'away' ? 0.18 : 0.05;
  const seen = Math.abs(s.hy) < 0.5;
  const light = seen ? 'red' : (s.mode === 'turnback' || s.mode === 'fake') ? 'yellow' : 'green';
  // you
  const moving = S.reach;
  if (moving) s.prog = Math.min(1, s.prog + dt / REACH_TIME);
  if (seen && moving) s.susp += dt / 0.6; else s.susp = Math.max(0, s.susp - dt * 0.4);
  snd.setWatch(seen ? 1 : 0);
  placeHand(s.prog, t);
  if (light !== s.light) { s.light = light; const tl = $('#tlight');
    tl.className = light; tl.querySelector('.msg').innerHTML = light === 'green' ? 'GREEN: <b>HOLD SPACE</b> - he\'s looking away'
      : light === 'yellow' ? 'YELLOW: <b>LET GO!</b> - he\'s turning back' : 'RED: <b>DON\'T MOVE</b> - he\'s watching you'; }
  guard.head.userData.ledM.emissiveIntensity = seen ? (Math.sin(t * 0.012) > 0 ? 3 : 0.3) : 0;
  $('#rec .bar i').style.width = (s.prog * 100).toFixed(1) + '%'; $('#rec .sus i').style.width = (Math.min(1, s.susp) * 100).toFixed(1) + '%';
  $('#rec .pct').textContent = `Your hand: ${Math.round(s.prog * 100)}% of the way to the €20`;
  $('#rec .sus').style.opacity = s.susp > 0.02 ? 1 : 0.35;
  // camera: seated, a little head movement with the mouse
  const e = new THREE.Euler().setFromQuaternion(s.q1, 'YXZ'); camera.position.copy(s.eye); camera.rotation.set(e.x + s.lp, e.y + s.ly, 0, 'YXZ');
  if (s.susp >= 1) return caughtStealing();
  if (s.prog >= 1) return grabbed();
}
function grabbed() {
  S.phase = 'grab'; S.money = true; disp('#rec', 'none'); disp('#tlight', 'none'); snd.grab(); big('+ €20', 1200);
  const note = S.bag.userData.note; S.hand.attach(note); note.position.set(0, 0.02, -0.07); note.rotation.set(-Math.PI / 2, 0, 0.3);
  setTimeout(blackout, 1100);
}
function blackout() {
  S.phase = 'dark'; snd.setScene('none'); snd.powerDown();
  setLights('dark'); setTimeout(() => setLights('day'), 120); setTimeout(() => setLights('dark'), 260); setTimeout(() => setLights('day'), 330); setTimeout(() => setLights('dark'), 520);
  setTimeout(() => { guard.o.visible = false; W.noPeople = true; }, 600);
  setTimeout(() => { snd.click(); flash.intensity = 22; fill.intensity = 0.25; standUp(); big(`RUN<small>he's coming in ${HEAD_MONEY} seconds</small>`, 2600); startChase(false); }, 2200);
}
function caughtStealing() {
  S.phase = 'alarmIntro'; disp('#rec', 'none'); disp('#tlight', 'none'); snd.stinger(); snd.setScene('alarm'); setLights('alarm'); W.noPeople = true;
  big(`YOU'VE BEEN SEEN<small>get out - he starts chasing in ${HEAD_CAUGHT} seconds</small>`, 3000);
  guard.head.userData.housing.rotation.y = 0; guard.head.userData.irisM.emissiveIntensity = 3; guard.eye.intensity = 1.2;
  guard.play('Punch_Cross', 0.15, true);
  setTimeout(() => { standUp(); flash.intensity = 16; fill.intensity = 0.2; startChase(true); }, 900);
}
function standUp() {
  const ps = S.pose; if (S.hand) { const h = S.hand; S.hand = null; setTimeout(() => scene.remove(h), 0); }
  W.feet.copy(ps.at(0, -0.6)); W.yaw = ps.yaw; W.pitch = 0; W.hold = false; W.on = true; lastT = performance.now();
  hud(true);
}

// ---------------- chase ----------------
// A head start first (by difficulty: 30/20 s easy, 20/13 medium, 12/8 hard), shown as a countdown, with jumpscares. Then he
// hunts you along the walk graph. He's slower than your sprint: running away works, standing still doesn't.
function startChase(alarm) {
  S.phase = 'chase'; S.alarm = alarm; S.chaseT = 0; S.scareT = rnd(5, 8);
  $('#tl .o').innerHTML = alarm ? 'He saw you. <b>Get out of the building.</b>' : 'You have the €20. <b>Get out of the building.</b>';
  snd.setScene(alarm ? 'alarm' : 'horror');
  const c = S.chaser = {node: -1, p: guard.o.position.clone(), v: CH_V0, field: null, fT: 0, wait: alarm ? HEAD_CAUGHT : HEAD_MONEY, stepT: 0, raspT: 2, yaw: guard.yaw, hunting: false};
  if (alarm) { guard.o.visible = true; guard.play('Idle_Loop', 0.3); }        // he stands there, camera twitching, while you run
  else guard.o.visible = false;
}
function release() {                                             // head start over: he comes
  const c = S.chaser, pn = nav.nearest(W.feet), fp = nav.field([pn]);
  let start = nav.nearest(guard.o.position);
  if (!S.alarm || !isFinite(fp[start]) || fp[start] < SPAWN_MIN) {  // not where he vanished: somewhere SPAWN_MIN+ m behind you, away from your exit
    let best = -1, bs = -1e9;
    for (let i = 0; i < nav.n; i++) { if (nav.out[i] || !isFinite(fp[i]) || fp[i] < SPAWN_MIN || fp[i] > SPAWN_MIN + 12) continue;
      const sc = exitField[i] - Math.abs(fp[i] - SPAWN_MIN - 4); if (sc > bs) { bs = sc; best = i; } }
    if (best >= 0) start = best;
  }
  c.node = start; c.p.set(nav.x[start], nav.y[start], nav.z[start]); c.field = fp; c.hunting = true;
  guard.o.position.copy(c.p); guard.o.visible = true; guard.head.userData.housing.rotation.set(0, 0, 0);
  guard.head.userData.irisM.emissiveIntensity = 3; guard.eye.intensity = 1.2; guard.play('Sprint_Loop', 0.2);
  snd.stinger(); big('HE\'S COMING<small>keep running</small>', 2200); shake(0.6);
}
function updChase(dt, t) {
  const c = S.chaser; S.chaseT += dt;
  if (S.alarm) alarmPulse(t);
  jumpscares(dt, t);
  if (c.wait > 0) {
    c.wait -= dt;
    if (S.alarm) { const h = guard.head.userData.housing; h.rotation.y = Math.sin(t * 0.009) * 0.6 * (Math.sin(t * 0.0021) > 0.6 ? 1 : 0.1); }
    if (c.wait <= 0) release();
    return chaseFx(c, t);
  }
  c.fT -= dt; if (c.fT <= 0) { c.fT = 0.3; c.field = nav.field([nav.nearest(W.feet)]); }
  c.v = Math.min(CH_VMAX, c.v + CH_ACC * dt);
  const toP = V3(W.feet.x - c.p.x, 0, W.feet.z - c.p.z), dP = toP.length(), dy = Math.abs(W.feet.y - c.p.y);
  let tgt;
  if (dP < 2.2 && dy < 0.6) tgt = W.feet.clone();
  else {
    const cn = nav.nearest(c.p); if (cn >= 0) c.node = cn;
    const ids = nav.route(c.node, c.field, 5); let k = ids[ids.length - 1];
    for (let j = ids.length - 1; j > 0; j--) { if (nav.line(c.node, ids[j])) { k = ids[j]; break; } k = ids[j]; }
    tgt = V3(nav.x[k], nav.y[k], nav.z[k]);
  }
  const d = V3(tgt.x - c.p.x, 0, tgt.z - c.p.z), L = d.length();
  if (L > 1e-3) { const stepL = Math.min(L, c.v * dt); c.p.addScaledVector(d.normalize(), stepL); c.yaw += wrapA(Math.atan2(d.x, d.z) - c.yaw) * Math.min(1, dt * 10); }
  const nn = nav.nearest(c.p); if (nn >= 0) c.p.y += (nav.y[nn] - c.p.y) * Math.min(1, dt * 10);
  guard.o.position.copy(c.p); guard.o.rotation.y = c.yaw; if (guard.cur) guard.cur.timeScale = c.v / 5.2;
  c.stepT -= dt; if (c.stepT <= 0) { c.stepT = 1.9 / c.v; snd.stomp(V3(c.p.x, c.p.y + 0.1, c.p.z), 1); }
  c.raspT -= dt; if (c.raspT <= 0) { c.raspT = rnd(1.8, 4); snd.rasp(V3(c.p.x, c.p.y + 1.7, c.p.z), 1); }
  chaseFx(c, t);
  if (dP < 0.95 && dy < 0.7) return beaten();
}
function chaseFx(c, t) {
  const nr = $('#near'); nr.style.display = 'block';
  if (c.wait > 0) {                                             // head start countdown
    snd.setProximity(0.15); $('#vig').style.opacity = 0.15;
    nr.innerHTML = `<span class="cd">${Math.ceil(c.wait)}</span>seconds until he comes for you`; nr.style.color = c.wait < 6 ? '#ff6060' : '#ffd0e0';
    return;
  }
  const pd = c.field[c.node] ?? 40, secs = pd / Math.max(1, c.v);
  const prox = clamp(1 - pd / 40, 0, 1); snd.setProximity(prox);
  $('#vig').style.opacity = (0.15 + 0.75 * prox * prox).toFixed(2);
  nr.innerHTML = isFinite(secs) ? `he is <b>${Math.max(0, secs).toFixed(0)} s</b> behind you` : '';
  nr.style.color = secs < 5 ? '#ff4040' : '#ff9fa0';
  guard.eye.intensity = 0.9 + 0.4 * Math.sin(t * 0.02);
}
// ---------------- jumpscares (dark phases): flicker, slam, whisper, and him - right there, for a moment ----------------
function shake(a) { S.shake = Math.max(S.shake || 0, a); }
function jumpscares(dt, t) {
  S.scareT -= dt; if (S.scareT > 0 || S.apparition) return;
  S.scareT = rnd(7, 12);
  const c = S.chaser, kinds = ['flicker', 'slam', 'whisper'];
  if (!c.hunting && c.wait > 2.5) kinds.push('apparition', 'apparition');   // 0.65 s long: always over before he's released
  const k = pick(kinds);
  if (k === 'flicker') { S.flickUntil = t + rnd(500, 1100); snd.noise(snd.t, 0.3, 0.25, snd.sfx, {type: 'bandpass', f: 4000, q: 2}); }
  if (k === 'slam') { const fw = V3(0, 0, -1).applyQuaternion(camera.quaternion), side = V3(-fw.z, 0, fw.x).multiplyScalar(pick([-1, 1]) * rnd(3, 6));
    const p = camera.position.clone().add(side); snd.slam(p); shake(0.5); }
  if (k === 'whisper') snd.whisper();
  if (k === 'apparition') apparition(t);
}
function apparition(t) {
  // stand him in the flashlight 5-9 m ahead, on walkable floor you can see, for 0.6 s
  const fw = V3(0, 0, -1).applyQuaternion(camera.quaternion); fw.y = 0; fw.normalize();
  const pn = nav.nearest(W.feet); if (pn < 0) return;
  for (let dd = 9; dd >= 5; dd -= 0.5) {
    const q = W.feet.clone().addScaledVector(fw, dd), k = nav.nearest(q, 2);
    if (k < 0 || Math.abs(nav.y[k] - nav.y[pn]) > 0.3 || !nav.line(pn, k)) continue;
    const was = {vis: guard.o.visible, p: guard.o.position.clone(), r: guard.o.rotation.y};
    guard.o.position.set(nav.x[k], nav.y[k], nav.z[k]); guard.o.rotation.y = Math.atan2(-fw.x, -fw.z); guard.o.visible = true;
    guard.head.userData.housing.rotation.set(0, 0, 0); guard.eye.intensity = 2.5; guard.play('Idle_Loop', 0);
    snd.stinger(); shake(0.8); S.flickUntil = t + 650; S.apparition = true;
    const run = S.run;
    setTimeout(() => { S.apparition = false; if (S.run !== run || S.phase !== 'chase') return;   // a new run or the end: leave him alone
      if (S.chaser && S.chaser.hunting) { guard.o.visible = true; guard.play('Sprint_Loop', 0); return; }   // released meanwhile: he stays
      guard.o.visible = was.vis; guard.o.position.copy(was.p); guard.o.rotation.y = was.r; if (S.alarm) guard.play('Idle_Loop', 0); }, 650);
    return;
  }
}

// ---------------- caught: first-person beating ----------------
function beaten() {
  S.phase = 'beaten'; W.on = false; W.hold = true; hud(false); disp('#stam', 'none'); disp('#near', 'none'); disp('#prompt', 'none');
  snd.setScene('none'); snd.stinger();
  const c = S.chaser, eye = camera.position.clone(), dir = V3(c.p.x - eye.x, 0, c.p.z - eye.z).normalize();
  guard.o.position.copy(V3(eye.x, c.p.y, eye.z).addScaledVector(dir, 0.78)); guard.o.rotation.y = Math.atan2(-dir.x, -dir.z);
  const yaw0 = Math.atan2(-dir.x, -dir.z), t0 = performance.now(), hits = [0.35, 1.0, 1.6, 2.55, 3.15], done = new Set();
  let shake = 0, fallK = 0;
  guard.play('Punch_Jab', 0.1, true);
  S.anim = t => {
    const k = (t - t0) / 1000;
    for (const [i, h] of hits.entries()) if (k >= h && !done.has(i)) { done.add(i); snd.punch(1 - i * 0.08); shake = 1;
      $('#vig').style.opacity = 1; canvas.style.filter = `blur(${1 + i}px) saturate(${1 - i * 0.15})`;
      if (i < hits.length - 1) guard.play(i % 2 ? 'Punch_Jab' : 'Punch_Cross', 0.08, true); }
    if (k > 1.95 && fallK === 0) { fallK = 0.0001; snd.fall(); }
    if (fallK > 0) fallK = Math.min(1, fallK + 0.016 / 0.55);
    shake *= 0.9;
    const f = fallK * fallK * (3 - 2 * fallK);
    camera.position.set(eye.x, eye.y - 1.25 * f, eye.z);
    const lookUp = 0.12 + 0.75 * f;
    camera.rotation.set(lookUp + (Math.random() - 0.5) * 0.12 * shake, yaw0 + (Math.random() - 0.5) * 0.18 * shake, 0.55 * f + (Math.random() - 0.5) * 0.1 * shake, 'YXZ');
    $('#black').style.opacity = clamp((k - 2.6) / 1.6, 0, 1).toFixed(2);
    if (k > 4.4) { S.anim = null; end('expelled'); }   // caught: expelled, but you still get the €20 and your lashes
  };
}

// ---------------- endings ----------------
function end(kind) {
  S.phase = 'end'; W.on = false; hud(false); disp('#stam', 'none'); disp('#near', 'none'); disp('#mute', 'none'); flash.intensity = 0;
  if (document.pointerLockElement) document.exitPointerLock();
  const tm = fmt(S.time), best = +(localStorage.getItem('fml_best') || 0);
  let h, sub, col;
  $('#studioBtn').style.display = kind === 'win' || kind === 'expelled' ? 'inline-block' : 'none';
  if (kind === 'win') { h = 'You made it.'; sub = '€20 secured. Time to do your lashes: turn on your camera and design them.'; col = '#ffd0e4'; snd.setScene('win');
    if (!best || S.time < best) localStorage.setItem('fml_best', String(S.time)); }
  else if (kind === 'expelled') { h = 'Caught… and expelled.'; col = '#ffb3cf'; snd.setScene('win');
    sub = 'The camera-head man caught you, and the Faculty has expelled you from uni.<br>But you still got the €20, so at least you got your lashes done.'; }
  else if (kind === 'survive') { h = 'You didn\'t win…'; sub = '…but you survived. No €20, no lashes. But you got out.'; col = '#e8e0d0'; snd.setScene('survive'); }
  else { h = 'Caught.'; sub = 'The camera-head man got you. You lose.'; col = '#ff5d5d'; snd.setScene('lose'); }
  $('#end h1').innerHTML = h; $('#end h1').style.color = col; $('#end .sub').innerHTML = sub;
  const b2 = +(localStorage.getItem('fml_best') || 0);
  $('#end .stats').innerHTML = `Time ${tm}${b2 ? ` · best escape with the money ${fmt(b2)}` : ''}`;
  setTimeout(() => show('#end'), kind === 'lose' || kind === 'expelled' ? 200 : 600);
}
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.floor((s * 10) % 10)}`;

// ---------------- directions (top right) ----------------
const ARROW = '<circle cx="32" cy="32" r="30" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.25)"/><path d="M32 12 L46 36 L36 33 L36 52 L28 52 L28 33 L18 36 Z" fill="#fff"/>';
const STAIRS = up => `<circle cx="32" cy="32" r="30" fill="${up ? 'rgba(80,220,140,.18)' : 'rgba(120,170,255,.18)'}" stroke="${up ? '#5be39a' : '#8fb4ff'}" stroke-width="2"/>
  <path d="M14 46 H24 V38 H32 V30 H40 V22 H50" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
  <path d="${up ? 'M40 12 L50 12 L50 22 M50 12 L38 24' : 'M24 50 L14 50 L14 40 M14 50 L26 38'}" fill="none" stroke="${up ? '#5be39a' : '#8fb4ff'}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const onStair = i => { for (let s = 0; s < 4; s++) { const b = nav.adj[i * 4 + s]; if (b >= 0 && Math.abs(nav.y[b] - nav.y[i]) > 0.08) return true; } return false; };
function stairInfo(ids) {
  // first point along the route where the height changes, how far that is, and the floor where the climb ends
  let L = 0, j0 = -1, dS = 0;
  for (let j = 1; j < ids.length; j++) { L += nav.len(ids[j - 1], ids[j]); if (Math.abs(nav.y[ids[j]] - nav.y[ids[j - 1]]) > 0.08) { j0 = j - 1; dS = L - nav.len(ids[j - 1], ids[j]); break; } }
  if (j0 < 0) return null;
  let flat = 0, j = j0 + 1;
  for (; j < ids.length && flat < 8; j++) flat = Math.abs(nav.y[ids[j]] - nav.y[ids[j - 1]]) < 0.04 ? flat + 1 : 0;
  const yEnd = nav.y[ids[Math.min(ids.length - 1, j - 1)]], up = yEnd > nav.y[ids[j0]];
  return {dS, up, yEnd, floors: Math.max(1, Math.round(Math.abs(yEnd - nav.y[ids[j0]]) / 3.4))};
}
// ---------------- floor guide: a glowing ribbon along the next ~40 m of the route, arrows flowing along it ----------------
const path = (() => {
  const MAXP = 240, STEP_M = 0.2, HALF = 0.2;                     // up to 48 m of ribbon, 0.4 m wide
  const pos = new Float32Array(MAXP * 2 * 3), uv = new Float32Array(MAXP * 2 * 2), idx = [];
  for (let i = 0; i < MAXP - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(idx); geo.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: {col: {value: new THREE.Color(0xff5fa8)}, t: {value: 0}, len: {value: 1}, off: {value: 0}},
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 col; uniform float t, len, off; varying vec2 vUv;
      void main() {
        float u = vUv.x, v = abs(vUv.y);
        float body = 1. - smoothstep(.55, 1., v);                                  // soft edges
        float chev = fract((u + off) * .9 + v * .45 - t * 1.4);                   // arrows (V shapes) flowing forward, fixed to the floor
        float arrow = smoothstep(.0, .06, chev) * (1. - smoothstep(.22, .3, chev));
        float core = 1. - smoothstep(.0, .35, v);                                  // a brighter centre line
        float fade = smoothstep(.0, 1.2, u) * (1. - smoothstep(len - 10., len, u));  // in at your feet, out far ahead
        float a = body * (.22 + .18 * core + .6 * arrow) * fade;
        gl_FragColor = vec4(col * (1.15 + .9 * arrow), a);
      }`});
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh);
  // floor height under a point, following the route's own floor (and the stair nosings)
  function set(ids, col, dist) {
    mat.uniforms.col.value.set(col); mat.uniforms.off.value = -(dist % 1000);
    const cp = nav.smooth(ids, 24); if (cp.length < 2) { geo.setDrawRange(0, 0); return; }
    const pts = [V3(W.feet.x, nav.y[cp[0]], W.feet.z)];                          // start right at your feet
    for (let i = 1; i < cp.length; i++) pts.push(V3(nav.x[cp[i]], nav.y[cp[i]], nav.z[cp[i]]));
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    if (L < 0.5) { geo.setDrawRange(0, 0); return; }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);   // rounded corners
    const n = Math.min(MAXP, Math.max(2, Math.ceil(L / STEP_M) + 1)), sp = curve.getSpacedPoints(n - 1);
    const ys = sp.map(p => p.y);                                   // heights come from the route itself (a grid lookup can grab the flight above)
    let u = 0;
    for (let i = 0; i < n; i++) {
      let y = ys[i]; for (let k = Math.max(0, i - 1); k <= Math.min(n - 1, i + 1); k++) y = Math.max(y, ys[k]);   // ride the stair nosings
      const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n - 1, i + 1)]; let dx = b.x - a.x, dz = b.z - a.z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      if (i) u += Math.hypot(sp[i].x - sp[i - 1].x, sp[i].z - sp[i - 1].z);
      const slope = Math.abs(ys[Math.min(n - 1, i + 2)] - ys[Math.max(0, i - 2)]);   // on a flight, lift it clear of the tread corners
      const o = i * 6, nx = -dz * HALF, nz = dx * HALF, yy = y + 0.04 + Math.min(0.2, slope * 1.2);
      pos[o] = sp[i].x + nx; pos[o + 1] = yy; pos[o + 2] = sp[i].z + nz; pos[o + 3] = sp[i].x - nx; pos[o + 4] = yy; pos[o + 5] = sp[i].z - nz;
      uv[i * 4] = u; uv[i * 4 + 1] = 1; uv[i * 4 + 2] = u; uv[i * 4 + 3] = -1;
    }
    mat.uniforms.len.value = u;
    geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true; geo.setDrawRange(0, (n - 1) * 6);
  }
  return {set, tick: t => { mat.uniforms.t.value = t / 1000; }, hide: () => geo.setDrawRange(0, 0)};
})();

// the floor guide is on by default; the start screen, the pause screen and G switch it, and the choice is remembered
function setGuide(on) {
  S.guideOff = !on; if (!on) path.hide(); try { localStorage.setItem('fml.guide', on ? '1' : '0'); } catch (_) {}
  for (const b of document.querySelectorAll('.gtog')) { b.classList.toggle('off', !on); b.querySelector('b').textContent = on ? 'ON' : 'OFF'; }
  const g = document.getElementById('gstate'); if (g) g.textContent = on ? 'on' : 'off';
}
for (const b of document.querySelectorAll('.gtog')) b.onclick = e => { e.stopPropagation(); setGuide(S.guideOff); b.blur(); };
{ let v = null; try { v = localStorage.getItem('fml.guide'); } catch (_) {} setGuide(v !== '0'); }

function updDirections(field, label) {
  const pn = nav.nearest(W.feet); if (pn < 0) return;
  const ids = nav.route(pn, field, 60), dist = field[pn];
  if (S.guideOff || dist < 1.2) path.hide(); else path.set(nav.route(pn, field, 44), label === 'exit' ? 0x4dff9a : 0xff5fa8, dist);
  const pts = nav.smooth(ids, 4);
  let k = pts[1] ?? pts[0];
  if (pts[2] !== undefined && Math.hypot(nav.x[k] - W.feet.x, nav.z[k] - W.feet.z) < 1.6) k = pts[2];
  const ty = Math.atan2(-(nav.x[k] - W.feet.x), -(nav.z[k] - W.feet.z)), a = wrapA(ty - W.yaw);
  const si = stairInfo(ids), fname = y => floorName(y).replace('floor', 'floor');
  let txt, sub = isFinite(dist) ? `${Math.round(dist)} m to go` : '', icon = ARROW, rot = -a * 180 / Math.PI, cls = '';
  if (dist < 1.2) txt = label === 'exit' ? 'Keep going' : 'You\'re here';
  else if (si && si.dS < 0.9) {                                   // on (or at the foot of) the stairs
    txt = si.up ? 'Go UP the stairs' : 'Go DOWN the stairs'; sub = `to the <b>${fname(si.yEnd)}</b>${si.floors > 1 ? ` (${si.floors} floors)` : ''}`;
    icon = STAIRS(si.up); rot = 0; cls = si.up ? 'up' : 'down';
  } else if (si && si.dS < 14) {                                  // stairs coming up: say it early
    txt = si.up ? 'Stairs ahead: UP' : 'Stairs ahead: DOWN'; sub = `in ${Math.round(si.dS)} m · to the <b>${fname(si.yEnd)}</b>`;
    icon = STAIRS(si.up); rot = 0; cls = si.up ? 'up' : 'down';
    if (Math.abs(a) > 0.6) txt += Math.abs(a) > 2.5 ? ' - turn around' : a > 0 ? ' - turn left' : ' - turn right';
  } else if (onStair(pn)) { txt = 'Leave the stairs here'; sub = `you're on the <b>${fname(nav.y[pn])}</b>`; }
  else if (Math.abs(a) < 0.42) txt = 'Move forward';
  else if (Math.abs(a) > 2.5) txt = 'Move backward';
  else txt = a > 0 ? 'Turn left' : 'Turn right';
  const svg = $('#dir svg'); if (svg.dataset.k !== icon.length + cls) { svg.innerHTML = icon; svg.dataset.k = icon.length + cls; }
  svg.style.transform = `rotate(${rot.toFixed(0)}deg)`; $('#dir').className = cls;
  $('#dir .i').textContent = txt; $('#dir .d').innerHTML = sub;
  $('#dir .to').textContent = (label === 'exit' ? 'EXIT · main entrance, follow the green arrows' : `${S.bagCol[0]} BACKPACK · ${roomName(S.stage.room)} · ${floorName(nav.y[S.stage.node])}`) + ` · you: ${floorName(W.feet.y)}`;
}

// ---------------- main loop (called by the scene every frame) ----------------
let lastT = performance.now();
window.GAME_TICK = t => {
  const dt = clamp((t - lastT) / 1000, 0, 0.1); lastT = Math.max(lastT, t);
  snd.listener(camera);
  for (const g of [guard]) if (g.o.visible) g.mixer.update(dt);
  if (S.anim) S.anim(t);
  if (S.paused) return;
  if (S.phase === 'mission' || S.phase === 'chase') path.tick(t); else path.hide();
  if (S.phase === 'mission' || S.phase === 'chase') {
    S.time = (t - S.t0) / 1000; $('#tl .t').textContent = fmt(S.time);
    // speed: always running
    const sprint = true; W.speed = RUN;
    // footsteps
    const p = W.feet; if (S.lastFeet) { const d = Math.hypot(p.x - S.lastFeet.x, p.z - S.lastFeet.z); S.stepAcc += d; if (S.stepAcc > (sprint ? 1.25 : 0.85)) { S.stepAcc = 0; snd.footstep(sprint, S.phase === 'chase' ? 1.3 : 0.8); } }
    S.lastFeet = p.clone();
    S.dirT -= dt; if (S.dirT <= 0) { S.dirT = 0.2; updDirections(S.phase === 'mission' ? S.field : exitField, S.phase === 'mission' ? 'bag' : 'exit'); }
  }
  if (S.phase === 'mission') {
    const d = Math.hypot(W.feet.x - S.pose.o.x, W.feet.z - S.pose.o.z), dy = Math.abs(W.feet.y - S.pose.o.y);
    S.canSit = d < 1.9 && dy < 0.8; disp('#prompt', S.canSit ? 'block' : 'none');
    if (S.canSit) $('#prompt').innerHTML = `Press <b>E</b> to sit down and take the €20`;
    // the guard turns his head to follow you once you're in the room
    const h = guard.head.userData.housing, gp = guard.o.position, ang = Math.atan2(W.feet.x - gp.x, W.feet.z - gp.z) - guard.yaw;
    h.rotation.y += (clamp(wrapA(ang), -1.4, 1.4) * (d < 9 ? 1 : 0) - h.rotation.y) * Math.min(1, dt * 3);
  }
  if (S.phase === 'steal') updSteal(dt, t);
  if (S.phase === 'chase') {
    updChase(dt, t);
    const pn = nav.nearest(W.feet); if (pn >= 0 && isExit[pn]) end(S.money ? 'win' : 'survive');
  }
  // flashlight follows the camera with a little lag (hand-held)
  if (flash.intensity > 0) {
    const fw = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    flash.position.copy(camera.position).add(V3(0, -0.18, 0)).addScaledVector(V3(-fw.z, 0, fw.x).normalize(), 0.18);
    const tg = camera.position.clone().addScaledVector(fw, 10); flash.target.position.lerp(tg, Math.min(1, dt * 14)); flash.target.updateMatrixWorld();
    fill.position.copy(camera.position);
    const flick = S.flickUntil && t < S.flickUntil ? (Math.random() < 0.6 ? 0.02 : 0.7) : 1;
    flash.intensity = (S.alarm ? 16 : 22) * flick * (0.96 + 0.04 * Math.sin(t * 0.03) * Math.sin(t * 0.0071));
    if (S.shake > 0.01 && W.on) { camera.rotation.x += (Math.random() - 0.5) * 0.06 * S.shake; camera.rotation.y += (Math.random() - 0.5) * 0.06 * S.shake; S.shake *= Math.pow(0.02, dt); }
  }
};

// title backdrop: the building, slowly orbiting
G.V.ext(); G.controls.autoRotate = true; G.controls.autoRotateSpeed = 0.35;
Object.assign(window.FML, {stairInfo, updDirections});
