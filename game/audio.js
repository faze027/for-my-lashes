// For My Lashes - music and sound, all synthesised live with the Web Audio API (no audio files, nothing to license).
// Scenes: title / heist (finding the bag) / tension (the steal) / horror (blackout chase) / alarm (caught stealing) /
// win / survive / lose. Sound effects: footsteps, power cut, flashlight, camera servo, punches, the chaser's steps (3D).

const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);          // MIDI note -> Hz

export class Sound {
  constructor() { this.ctx = null; this.scene = 'none'; this.muted = false; this.step = 0; this.prox = 0; this.watch = 0; this.nodes = []; }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.ratio.value = 4; this.out.connect(c.destination);
    this.master = this.gain(0.9, this.out);
    this.music = this.gain(0.55, this.master);
    this.sfx = this.gain(0.9, this.master);
    // reverb: generated impulse (big concrete hall)
    this.verb = c.createConvolver(); this.verb.buffer = this.impulse(2.8, 2.2); this.verbOut = this.gain(0.35, this.master); this.verb.connect(this.verbOut);
    this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.next = c.currentTime + 0.1;
    setInterval(() => this.tick(), 25);
  }
  gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  impulse(sec, decay) {
    const c = this.ctx, n = c.sampleRate * sec, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  setMuted(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05); }
  get t() { return this.ctx ? this.ctx.currentTime : 0; }

  // ---------------- instruments ----------------
  env(g, t, a, peak, d, sus = 0) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sus), t + a + d); }
  osc(type, f, t, dur, peak, bus, {a = 0.005, cut = 0, q = 1, glide = 0, verb = 0} = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    let node = o;
    if (cut) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut, t); fl.Q.value = q; node.connect(fl); node = fl; }
    node.connect(g); g.connect(bus); if (verb) { const s = this.gain(verb, this.verb); g.connect(s); }
    this.env(g, t, a, peak, dur); o.start(t); o.stop(t + dur + 0.05); return {o, g};
  }
  noise(t, dur, peak, bus, {type = 'highpass', f = 6000, q = 0.7, a = 0.002, verb = 0, sweep = 0} = {}) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    s.connect(fl); fl.connect(g); g.connect(bus); if (verb) { const v = this.gain(verb, this.verb); g.connect(v); }
    this.env(g, t, a, peak, dur); s.start(t, Math.random()); s.stop(t + dur + 0.05); return g;
  }
  kick(t, v = 1) { this.osc('sine', 140, t, 0.32, 0.9 * v, this.music, {glide: 42}); }
  hat(t, v = 1, open = false) { this.noise(t, open ? 0.22 : 0.05, 0.12 * v, this.music, {f: 8000}); }
  clap(t, v = 1) { this.noise(t, 0.16, 0.28 * v, this.music, {type: 'bandpass', f: 1600, q: 0.9, verb: 0.3}); }
  pluck(n, t, v = 1, dur = 0.35) {
    const c = this.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = NOTE(n); fl.type = 'lowpass'; fl.Q.value = 4;
    fl.frequency.setValueAtTime(3200, t); fl.frequency.exponentialRampToValueAtTime(260, t + dur);
    o.connect(fl); fl.connect(g); g.connect(this.music); const s = this.gain(0.25, this.verb); g.connect(s);
    this.env(g, t, 0.004, 0.13 * v, dur); o.start(t); o.stop(t + dur + 0.05);
  }
  bass(n, t, dur = 0.4, v = 1) { this.osc('triangle', NOTE(n), t, dur, 0.42 * v, this.music, {cut: 500}); this.osc('sine', NOTE(n - 12), t, dur, 0.3 * v, this.music); }
  pad(ns, t, dur, v = 1) { for (const n of ns) for (const det of [-7, 6]) { const r = this.osc('sawtooth', NOTE(n) * Math.pow(2, det / 1200), t, dur, 0.022 * v, this.music, {a: dur * 0.35, cut: 900, verb: 0.4});
    r.g.gain.cancelScheduledValues(t); r.g.gain.setValueAtTime(0.0001, t); r.g.gain.linearRampToValueAtTime(0.022 * v, t + dur * 0.4); r.g.gain.linearRampToValueAtTime(0.0001, t + dur); } }
  bell(f, t, v = 1) {                                          // FM metal hit, drowned in reverb
    const c = this.ctx, car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
    car.frequency.value = f; mod.frequency.value = f * 3.51; mg.gain.setValueAtTime(f * 4, t); mg.gain.exponentialRampToValueAtTime(1, t + 2.5);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(this.music); const s = this.gain(1.2, this.verb); g.connect(s);
    this.env(g, t, 0.002, 0.08 * v, 3); car.start(t); mod.start(t); car.stop(t + 3.2); mod.stop(t + 3.2);
  }
  heart(t, v = 1) { for (const [dt, a] of [[0, 1], [0.16, 0.7]]) this.osc('sine', 62, t + dt, 0.16, 0.7 * v * a, this.sfx, {glide: 38}); }
  tom(t, v = 1, f = 95) { this.osc('sine', f, t, 0.35, 0.65 * v, this.music, {glide: f * 0.45, verb: 0.2}); this.noise(t, 0.08, 0.12 * v, this.music, {type: 'lowpass', f: 900}); }

  // ---------------- continuous layers ----------------
  drone(freqs, cut, vol, type = 'sawtooth') {
    const c = this.ctx, g = this.gain(0, this.music), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; fl.connect(g);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = cut * 0.5; lfo.connect(lg); lg.connect(fl.frequency); lfo.start();
    const os = freqs.map(f => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(fl); o.start(); return o; });
    g.gain.setTargetAtTime(vol, c.currentTime, 1.2);
    const n = {stop: () => { g.gain.setTargetAtTime(0, c.currentTime, 0.4); setTimeout(() => { os.forEach(o => o.stop()); lfo.stop(); }, 2500); }, g, fl};
    this.nodes.push(n); return n;
  }
  wind(vol) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = this.gain(0, this.music);
    s.buffer = this.noiseBuf; s.loop = true; fl.type = 'bandpass'; fl.frequency.value = 380; fl.Q.value = 0.6; s.connect(fl); fl.connect(g); s.start();
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 220; lfo.connect(lg); lg.connect(fl.frequency); lfo.start();
    g.gain.setTargetAtTime(vol, c.currentTime, 1.5);
    const n = {stop: () => { g.gain.setTargetAtTime(0, c.currentTime, 0.4); setTimeout(() => { s.stop(); lfo.stop(); }, 2500); }, g};
    this.nodes.push(n); return n;
  }
  siren() {
    const c = this.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), g = this.gain(0, this.sfx);
    o.type = 'square'; fl.type = 'bandpass'; fl.frequency.value = 1100; fl.Q.value = 1.5; o.connect(fl); fl.connect(g);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'triangle'; lfo.frequency.value = 0.9; lg.gain.value = 260; o.frequency.value = 820;
    lfo.connect(lg); lg.connect(o.frequency); o.start(); lfo.start(); g.gain.setTargetAtTime(0.09, c.currentTime, 0.1);
    const n = {stop: () => { g.gain.setTargetAtTime(0, c.currentTime, 0.2); setTimeout(() => { o.stop(); lfo.stop(); }, 1500); }, g};
    this.nodes.push(n); return n;
  }

  // ---------------- scenes ----------------
  setScene(s) {
    if (!this.ctx || s === this.scene) return;
    for (const n of this.nodes) n.stop(); this.nodes = [];
    this.scene = s; this.step = 0; this.next = this.ctx.currentTime + 0.12; this.layer = {};
    const t = this.t;
    if (s === 'title') { this.layer.d = this.drone([NOTE(38), NOTE(45) * 1.003], 300, 0.25); }
    if (s === 'tension') { this.layer.d = this.drone([NOTE(26), NOTE(33) * 1.004], 180, 0.5); this.layer.hi = this.drone([NOTE(86), NOTE(87) * 1.002], 4000, 0, 'sine'); }
    if (s === 'horror' || s === 'alarm') {
      this.layer.d = this.drone([NOTE(26), NOTE(26) * 1.012, NOTE(33) * 0.995], 160, 0.75);
      this.layer.w = this.wind(0.22);
      this.layer.hi = this.drone([NOTE(81), NOTE(82) * 1.003, NOTE(88)], 5000, 0, 'sine');
      if (s === 'alarm') this.layer.siren = this.siren();
      this.nextBell = t + 2; this.nextHeart = t + 0.5;
    }
    if (s === 'win') { this.pad([62, 66, 69, 74], t, 5, 1.6); [74, 78, 81, 86, 90].forEach((n, i) => this.pluck(n, t + 0.3 + i * 0.16, 1.2, 1.2)); }
    if (s === 'survive') { this.pad([62, 67, 69], t, 6, 1.4); [69, 67, 62].forEach((n, i) => this.pluck(n, t + 0.4 + i * 0.5, 1, 1.4)); }
    if (s === 'lose') { this.osc('sine', 70, t, 3, 0.9, this.music, {glide: 28}); this.pad([38, 39, 45], t, 5, 1.5); this.noise(t, 2.5, 0.3, this.music, {type: 'lowpass', f: 600, sweep: 80, verb: 0.6}); }
  }
  setProximity(p) { this.prox = p; if (this.layer && this.layer.hi) this.layer.hi.g.gain.setTargetAtTime(0.05 * Math.max(0, p - 0.55) / 0.45, this.t, 0.3); }
  setWatch(w) { this.watch = w; if (this.layer && this.layer.hi && this.scene === 'tension') this.layer.hi.g.gain.setTargetAtTime(0.035 * w, this.t, 0.15); }

  tick() {                                                    // step sequencer, 120 ms lookahead
    if (!this.ctx) return;
    const c = this.ctx, s = this.scene;
    if (s === 'heist' || s === 'title') {
      const spb = 60 / (s === 'heist' ? 100 : 70) / 4;          // 16th notes
      while (this.next < c.currentTime + 0.12) { this.heistStep(this.step, this.next, s === 'title'); this.next += spb * (this.step % 2 ? 0.86 : 1.14); this.step++; }
    } else if (s === 'tension') {
      while (this.next < c.currentTime + 0.12) { const t = this.next, b = this.step;
        this.osc('square', b % 2 ? 1900 : 1500, t, 0.03, 0.05, this.music, {cut: 3000});      // tick-tock
        if (b % 4 === 0) this.osc('sine', NOTE(38), t, 0.9, 0.18 + 0.2 * this.watch, this.music);
        if (b % 8 === 6) this.pluck([62, 63, 62, 58][(b >> 3) % 4], t, 0.5, 0.6);
        this.next += 0.5 - 0.2 * this.watch; this.step++; }
    } else if (s === 'horror' || s === 'alarm') {
      const t = c.currentTime, p = this.prox;
      if (t > this.nextHeart) { this.heart(this.nextHeart, 0.35 + 0.65 * p); this.nextHeart += 60 / (62 + 95 * p); }
      if (t > this.nextBell) { this.bell(NOTE(30 + Math.floor(Math.random() * 14)) * (Math.random() < .5 ? 1 : 1.5), this.nextBell, 0.6 + Math.random());
        if (Math.random() < 0.35) this.noise(this.nextBell + 0.4, 1.4, 0.05, this.music, {type: 'bandpass', f: 300, sweep: 2400, verb: 1}); // creak
        this.nextBell += 3 + Math.random() * 6; }
      const spb = 60 / 150 / 2;                                  // chase drums when it is close
      while (this.next < t + 0.12) { const b = this.step, tt = this.next;
        if (p > 0.45) { const v = (p - 0.45) / 0.55;
          if (b % 4 === 0 || b % 8 === 3) this.tom(tt, 0.5 + 0.5 * v, 80);
          if (b % 2 === 1 && v > 0.4) this.tom(tt, 0.3 * v, 140);
          if (b % 16 === 15 && v > 0.6) this.noise(tt, 0.5, 0.08 * v, this.music, {type: 'bandpass', f: 800, sweep: 5000}); }
        this.next += spb; this.step++; }
    }
  }
  heistStep(b, t, soft) {
    // D minor sneak: Dm - Bb - Gm - A, swung 16ths, at 100 bpm. The title plays a slower, sparser version.
    const bar = (b >> 4) % 4, i = b % 16, roots = [50, 46, 43, 45], chords = [[62, 65, 69], [58, 62, 65], [55, 58, 62], [57, 61, 64]];
    const r = roots[bar], v = soft ? 0.5 : 1;
    if (!soft) { if (i === 0 || i === 7 || i === 10) this.kick(t, i ? 0.7 : 1); if (i === 4 || i === 12) this.clap(t, 0.8);
      if (i % 2 === 0) this.hat(t, i % 4 === 2 ? 1 : 0.5, i === 14); }
    if ([0, 3, 6, 8, 11, 14].includes(i)) this.bass(r - 12 + (i === 11 ? 7 : i === 14 ? 12 : 0), t, 0.22, v);
    if (i === 0) this.pad(chords[bar], t, 2.4, soft ? 1.4 : 0.9);
    const mot = [[2, 0], [3, 1], [7, 2], [10, 1], [13, 0]];
    for (const [s, k] of mot) if (i === s && (b >> 4) % 2 === (s === 13 ? 1 : (b >> 4) % 2)) this.pluck(chords[bar][k] + 12, t, soft ? 0.5 : 0.8);
  }

  // ---------------- effects ----------------
  footstep(run = false, v = 1) { if (!this.ctx) return; const t = this.t;
    this.noise(t, run ? 0.09 : 0.07, (run ? 0.16 : 0.1) * v, this.sfx, {type: 'bandpass', f: 500 + Math.random() * 200, q: 1.2});
    this.osc('sine', 90, t, 0.06, 0.12 * v, this.sfx, {glide: 50}); }
  powerDown() { const t = this.t;
    this.noise(t, 0.06, 0.6, this.sfx, {type: 'lowpass', f: 3000});                    // breaker clunk
    this.osc('sine', 60, t, 0.35, 0.9, this.sfx, {glide: 25});
    this.osc('sawtooth', 120, t + 0.02, 2.2, 0.12, this.sfx, {glide: 22, cut: 900});     // mains hum dying
  }
  click() { this.noise(this.t, 0.03, 0.4, this.sfx, {f: 3000}); this.osc('square', 2400, this.t, 0.015, 0.05, this.sfx); }
  servo(dur = 0.5) { const t = this.t;
    const r = this.osc('sawtooth', 210, t, dur, 0.06, this.sfx, {cut: 1600, q: 6}); r.o.frequency.linearRampToValueAtTime(330, t + dur * 0.6); r.o.frequency.linearRampToValueAtTime(240, t + dur); }
  grab() { const t = this.t; this.noise(t, 0.25, 0.25, this.sfx, {type: 'bandpass', f: 2600, q: 0.8}); this.noise(t + 0.18, 0.18, 0.2, this.sfx, {type: 'bandpass', f: 4200, q: 2});
    [86, 90, 93].forEach((n, i) => this.osc('triangle', NOTE(n), t + 0.25 + i * 0.07, 0.4, 0.07, this.sfx, {verb: 0.3})); }
  stinger() { const t = this.t; for (const n of [73, 74, 80, 85]) this.osc('sawtooth', NOTE(n), t, 1.6, 0.05, this.sfx, {cut: 4000, verb: 0.6});
    this.noise(t, 1.2, 0.3, this.sfx, {type: 'bandpass', f: 1200, sweep: 7000, verb: 0.5}); this.osc('sine', 55, t, 1.2, 0.9, this.sfx, {glide: 30}); }
  punch(v = 1) { const t = this.t; this.osc('sine', 85, t, 0.25, 1.0 * v, this.sfx, {glide: 32}); this.noise(t, 0.12, 0.7 * v, this.sfx, {type: 'lowpass', f: 1400});
    this.noise(t, 0.4, 0.15 * v, this.sfx, {type: 'lowpass', f: 400, verb: 0.4}); }
  fall() { const t = this.t; this.osc('sine', 70, t, 0.5, 1, this.sfx, {glide: 28}); this.noise(t, 0.3, 0.5, this.sfx, {type: 'lowpass', f: 700, verb: 0.5}); }
  beep(hi = false) { this.osc('sine', hi ? 1320 : 880, this.t, 0.12, 0.12, this.sfx); }
  go() { const t = this.t; this.osc('square', 1320, t, 0.35, 0.1, this.sfx, {cut: 3000}); this.osc('square', 660, t, 0.35, 0.08, this.sfx, {cut: 2000}); }
  breath(v = 1) { this.noise(this.t, 0.7, 0.05 * v, this.sfx, {type: 'bandpass', f: 900, q: 0.6, a: 0.25}); }

  slam(pos) { if (!this.ctx) return; const pn = this.at(pos), t = this.t;            // a door slamming somewhere close
    this.osc('sine', 55, t, 0.5, 1.2, pn, {glide: 30}); this.noise(t, 0.25, 0.9, pn, {type: 'lowpass', f: 1800, verb: 0.8}); }
  whisper() { if (!this.ctx) return; const t = this.t;                                 // breathy, panned, close to your ear
    const p = this.ctx.createStereoPanner(); p.pan.value = Math.random() < 0.5 ? -0.9 : 0.9; p.connect(this.sfx);
    for (let i = 0; i < 4; i++) this.noise(t + i * 0.22, 0.25, 0.09, p, {type: 'bandpass', f: 2200 + Math.random() * 1800, q: 5, a: 0.08}); }

  // the chaser: footsteps and a radio-static rasp placed in 3D around the listener
  listener(cam) { if (!this.ctx) return; const L = this.ctx.listener, p = cam.position, f = cam.getWorldDirection(this._v || (this._v = cam.position.clone()));
    if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
    else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); } }
  at(pos) { const pn = this.ctx.createPanner(); pn.panningModel = 'HRTF'; pn.distanceModel = 'inverse'; pn.refDistance = 2; pn.rolloffFactor = 1.3; pn.maxDistance = 80;
    if (pn.positionX) { pn.positionX.value = pos.x; pn.positionY.value = pos.y; pn.positionZ.value = pos.z; } else pn.setPosition(pos.x, pos.y, pos.z);
    pn.connect(this.sfx); setTimeout(() => pn.disconnect(), 3000); return pn; }
  stomp(pos, v = 1) { if (!this.ctx) return; const pn = this.at(pos), t = this.t;
    this.osc('sine', 75, t, 0.14, 0.9 * v, pn, {glide: 40}); this.noise(t, 0.08, 0.45 * v, pn, {type: 'bandpass', f: 420, q: 1}); }
  rasp(pos, v = 1) { if (!this.ctx) return; const pn = this.at(pos), t = this.t;
    this.noise(t, 0.6 + Math.random() * 0.6, 0.18 * v, pn, {type: 'bandpass', f: 1800 + Math.random() * 1500, q: 3, a: 0.05}); }
}
