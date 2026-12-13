// Joke "are you human?" gate shown first when the site opens. It looks like a real checkbox + text captcha
// (generic look, no real captcha brand), and the only way through is to type "We hate art".
// Plain script (not a module) so it shows at once, before the building has loaded behind it.
(function () {
  if (sessionStorage.getItem('fml_human') === '1') return;          // passed once in this tab: don't ask again on reload
  const ANSWER = 'we hate art';
  const css = `
#hc{position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;background:#f9f9f9;font:14px Roboto,Arial,Helvetica,sans-serif;color:#222}
#hc *{box-sizing:border-box}
#hc .box{width:304px;height:78px;background:#f9f9f9;border:1px solid #d3d3d3;border-radius:3px;box-shadow:0 0 4px 1px rgba(0,0,0,.08);display:flex;align-items:center;padding:0 12px;gap:12px;position:relative}
#hc .cb{width:28px;height:28px;border:2px solid #c1c1c1;border-radius:2px;background:#fff;cursor:pointer;flex:none;position:relative;transition:border-color .2s}
#hc .cb:hover{border-color:#b2b2b2;box-shadow:inset 0 1px 1px rgba(0,0,0,.1)}
#hc .cb.spin{border:3px solid #4a90e2;border-top-color:transparent;border-radius:50%;animation:hcspin .8s linear infinite;cursor:default}
#hc .cb.ok{border:0;background:none;cursor:default}
#hc .cb.ok::after{content:'';position:absolute;left:9px;top:-2px;width:10px;height:22px;border:solid #009e55;border-width:0 4px 4px 0;transform:rotate(45deg);animation:hctick .3s ease-out}
@keyframes hcspin{to{transform:rotate(360deg)}}
@keyframes hctick{from{opacity:0;transform:rotate(45deg) scale(.4)}to{opacity:1;transform:rotate(45deg) scale(1)}}
#hc .lbl{flex:1;font-size:14px;color:#282828}
#hc .brand{width:64px;text-align:center;font-size:8px;color:#555;line-height:1.3}
#hc .brand svg{display:block;margin:0 auto 2px}
#hc .brand b{display:block;font-size:10px;color:#555;font-weight:400}
#hc .pop{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:330px;background:#fff;border:1px solid #ccc;box-shadow:0 2px 12px rgba(0,0,0,.25);display:none}
#hc .pop.on{display:block}
#hc .head{background:#4a90e2;color:#fff;padding:18px 16px 20px}
#hc .head small{display:block;font-size:14px;opacity:.95}
#hc .head strong{display:block;font-size:22px;font-weight:700;margin:2px 0}
#hc canvas{display:block;margin:10px auto 6px;border:1px solid #ddd;width:300px;height:90px}
#hc input{display:block;width:300px;margin:6px auto 4px;padding:9px 10px;font-size:16px;border:1px solid #bbb;border-radius:2px;outline:none}
#hc input:focus{border-color:#4a90e2}
#hc input:disabled{background:#f1f8f3;border-color:#9fd3b2;color:#1d6b3c}
#hc .again{display:none;margin:8px 15px 0;font-size:14px;color:#222}
#hc .again.on{display:block;animation:hcin .3s ease-out}
#hc .again b{color:#4a90e2}
#hc .again input{margin:6px auto 0}
#hc .err{height:18px;margin:0 15px;color:#d93025;font-size:13px}
#hc .foot{display:flex;align-items:center;gap:6px;border-top:1px solid #e3e3e3;padding:8px 12px;margin-top:6px}
#hc .ic{width:32px;height:32px;border:0;background:none;cursor:pointer;opacity:.55;display:flex;align-items:center;justify-content:center;border-radius:2px}
#hc .ic:hover{opacity:.9;background:#f1f1f1}
#hc .vf{margin-left:auto;background:#4a90e2;color:#fff;border:0;border-radius:2px;padding:10px 22px;font:600 14px Roboto,Arial,sans-serif;text-transform:uppercase;cursor:pointer}
#hc .vf:hover{background:#3b7dd8}
@keyframes hcin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
#hc.bye{transition:opacity .45s;opacity:0}
#hc .tip{position:absolute;bottom:-26px;left:0;right:0;text-align:center;font-size:12px;color:#777;display:none}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const hc = document.createElement('div'); hc.id = 'hc';
  hc.innerHTML = `
<div class="box" role="group" aria-label="Human check">
  <div class="cb" role="checkbox" aria-checked="false" tabindex="0"></div>
  <div class="lbl">I'm not a robot</div>
  <div class="brand"><svg width="32" height="32" viewBox="0 0 32 32"><path d="M16 3 27 7v8c0 7-4.7 12-11 14C9.7 27 5 22 5 15V7z" fill="#4a90e2"/><path d="M11 16l3.5 3.5L21.5 12" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><b>HumanCheck</b>Privacy - Terms</div>
  <div class="pop" role="dialog" aria-label="Type the text">
    <div class="head"><small>Type the text in the image</small><strong>to continue</strong><small>Letters are not case-sensitive</small></div>
    <canvas width="600" height="180"></canvas>
    <input type="text" autocomplete="off" spellcheck="false" aria-label="Text in the image" placeholder="Type the text">
    <div class="again"><div>Now say it like you mean it, <b>I hate art</b>, to continue</div>
      <input type="text" autocomplete="off" spellcheck="false" aria-label="Type I hate art" placeholder="Type it again"></div>
    <div class="err"></div>
    <div class="foot">
      <button class="ic rf" title="Get a new challenge"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z" fill="#555"/></svg></button>
      <button class="ic au" title="Get an audio challenge"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-9 9v7a2 2 0 0 0 2 2h2v-8H5v-1a7 7 0 0 1 14 0v1h-2v8h2a2 2 0 0 0 2-2v-7a9 9 0 0 0-9-9z" fill="#555"/></svg></button>
      <button class="ic in" title="Help"><svg width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#555" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="#555" stroke-width="2.2" stroke-linecap="round"/></svg></button>
      <button class="vf">Verify</button>
    </div>
  </div>
</div>`;
  const mount = () => { document.body.appendChild(hc); };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  const $ = s => hc.querySelector(s);
  const cb = $('.cb'), pop = $('.pop'), cv = $('canvas'), inp = $('input'), err = $('.err');
  const again = $('.again'), inp2 = $('.again input'); let step = 1;

  // distorted text: each letter rotated / shifted along a wave, strike lines and speckle noise on top
  function draw() {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, R = (a, b) => a + Math.random() * (b - a);
    g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${R(.03, .14)})`; g.fillRect(R(0, W), R(0, H), R(1, 3), R(1, 3)); }
    const text = 'We hate art', ph = R(0, 6), fonts = ['Georgia', 'Times New Roman', 'Arial', 'Courier New'];
    let x = 40;
    for (const ch of text) {
      if (ch === ' ') { x += R(26, 36); continue; }
      g.save(); const y = H / 2 + 22 + Math.sin(x / 55 + ph) * 16;
      g.translate(x, y); g.rotate(R(-.35, .35)); g.transform(1, 0, R(-.3, .3), 1, 0, 0);
      g.font = `${Math.random() < .5 ? 'italic ' : ''}bold ${Math.round(R(54, 70))}px ${fonts[Math.floor(R(0, fonts.length))]}`;
      g.fillStyle = `hsl(${R(200, 260)},${R(10, 40)}%,${R(12, 32)}%)`; g.fillText(ch, 0, 0);
      x += g.measureText(ch).width + R(-4, 3); g.restore();
    }
    for (let k = 0; k < 3; k++) {                                 // wavy strike lines through the letters
      g.beginPath(); g.lineWidth = R(2, 4); g.strokeStyle = `rgba(40,40,60,${R(.45, .75)})`;
      const a = R(.01, .03), b = R(0, 6), y0 = R(H * .35, H * .7);
      for (let xx = 0; xx <= W; xx += 6) { const yy = y0 + Math.sin(xx * a + b) * 18; xx ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
      g.stroke();
    }
  }
  cb.addEventListener('click', () => {
    if (cb.classList.contains('spin') || cb.classList.contains('ok')) return;
    cb.classList.add('spin');
    setTimeout(() => { cb.classList.remove('spin'); draw(); pop.classList.add('on'); inp.value = ''; err.textContent = ''; inp.focus(); }, 900);
  });
  cb.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cb.click(); } });
  const norm = t => t.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  function verify() {
    if (step === 1) {                                     // the captcha: "We hate art"
      const v = norm(inp.value);
      if (v !== ANSWER) { err.textContent = v ? 'Please try again.' : 'Please type the text in the image.'; inp.value = ''; draw(); inp.focus(); return; }
      step = 2; inp.disabled = true; err.textContent = ''; again.classList.add('on'); inp2.value = ''; inp2.focus();
      return;
    }
    const v = norm(inp2.value);                           // and again, in the first person: "I hate art"
    if (v !== 'i hate art') { err.textContent = v ? 'Please try again. Type: I hate art' : 'Please type: I hate art'; inp2.value = ''; inp2.focus(); return; }
    pop.classList.remove('on'); cb.classList.add('ok'); cb.setAttribute('aria-checked', 'true');
    sessionStorage.setItem('fml_human', '1');
    setTimeout(() => { hc.classList.add('bye'); setTimeout(() => hc.remove(), 480); }, 700);
  }
  $('.vf').addEventListener('click', verify);
  $('.rf').addEventListener('click', () => { if (step === 1) { draw(); err.textContent = ''; inp.focus(); } else inp2.focus(); });
  $('.au').addEventListener('click', () => { err.textContent = 'Audio challenge is not available right now.'; inp.focus(); });
  $('.in').addEventListener('click', () => { err.textContent = 'Type the words you see in the picture.'; inp.focus(); });
  for (const t of ['keydown', 'keyup', 'keypress']) hc.addEventListener(t, e => {   // typing here must not drive the game (M = music etc.)
    if (t === 'keydown' && e.key === 'Enter' && (e.target === inp || e.target === inp2)) verify();
    e.stopPropagation();
  });
})();
