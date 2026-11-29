// Striker Spirit, Stage 1 preview. Shared setup: canvas, helpers, images, sound, save, consent-based tracking.
// Files: core.js (this) → cine.js (special-move cut-ins) → match.js (pitch sim + director) → scene.js (decisions + clash) → meta.js (season screens).
'use strict';

const W = 68, H = 105, GX = 34, GOALW = 7.32;            // pitch in metres, portrait; we attack up (towards y = 0)
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const fxc = document.getElementById('fx'), fx = fxc.getContext('2d');
const $ = id => document.getElementById(id);
let DPR = 1, CW = 0, CH = 0, S = 10, ROT = false, UIZ = 1;   // UIZ: interface scale on big screens (canvas text uses it too)   // ROT: wide screens show the pitch sideways, attacking to the right
function resize() {
  CW = innerWidth; CH = innerHeight;
  DPR = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(4.2e6 / (CW * CH)));   // at most ~4.2 M pixels per canvas (29 Nov): big retina screens drew 8 M per frame
  for (const c of [cv, fxc]) { c.width = CW * DPR; c.height = CH * DPR; c.style.width = CW + 'px'; c.style.height = CH + 'px'; }
  ROT = CW > CH * 1.05;
  UIZ = Math.max(1, Math.min(1.6, CW / 1000, CH / 680)); document.documentElement.style.setProperty('--uiz', UIZ.toFixed(3));   // big desktop screens: buttons and panels grow with the screen (29 Nov)
  S = ROT ? Math.min(CW / 48, CH / 28) : Math.min(CH / 38, CW / 22);   // close camera: pixels per metre
}
addEventListener('resize', resize); resize();
const s2w = (u, v) => ROT ? [v, -u] : [u, v];             // a screen direction → the world direction (pitch coordinates)
const w2s = (x, y) => ROT ? [-y, x] : [x, y];             // a world direction → the screen direction
function upright(c, x, y) { c.translate(x, y); if (ROT) c.rotate(-Math.PI / 2); }   // faces and text stay upright on a rotated pitch

// desktop: show key badges (1-4 on options, J/K/L/H/C on actions, SPACE on PLAN) with a mouse, or as soon as a key is pressed (29 Nov)
const KB = () => document.body.classList.contains('kb');
try { if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.body.classList.add('kb'); } catch (e) {}
addEventListener('keydown', () => document.body.classList.add('kb'), true);
const URLP = new URLSearchParams(location.search);
const BOT = URLP.has('bot');                              // test robot: picks options and taps rings by itself
const FAST = +URLP.get('fast') || 1;
// game pace: the whole pitch simulation runs at 75% speed, so small hands and young players have time to see, think and tap (owner, 24 Nov)
const PACE = .75;
// ?audit=1: an automatic referee for soak tests. It checks every goal and every out-of-play against the ball's real path
// and a few invariants (no NaN, ball near the pitch, time moving, no scene stuck). Results in window.AUDIT.
const AUD = URLP.has('audit') ? (window.AUDIT = { goals: [], outs: [], bad: [], shots: 0, n: {} }) : null;
const audN = k => { if (AUD) AUD.n[k] = (AUD.n[k] || 0) + 1; };   // event counters, so a clean soak also shows the paths really ran
function audBad(kind, data) { if (AUD && AUD.bad.length < 200) AUD.bad.push({ kind, t: G ? Math.round(G.t * 10) / 10 : 0, m: G ? G.m : 0, score: G ? G.score.join('-') : '', ...data }); }                       // test speed-up of the pitch simulation only
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const wait = ms => new Promise(r => setTimeout(r, ms));
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------------------------------------------------------------- images
const IMG = {};
function load(k, src) { const i = new Image(); i.onload = () => { i.ok = true; }; i.src = src; IMG[k] = i; return i; }
for (const k of ['kai', 'mo', 'ren', 'bruno', 'ito', 'amir', 'sora']) load('face_' + k, `img/face_${k}.jpg`);
load('stadium', 'img/stadium.jpg'); load('rain', 'img/bg_rain.jpg'); load('school', 'img/bg_school.jpg'); load('sand', 'img/bg_sand.jpg'); load('final', 'img/bg_final.jpg');

// round face token (pre-rendered once per face + ring colour) for the pitch and the clash
const TOK = new Map();
function token(face, ring, label, fill) {
  const key = face + ring + label + fill; if (TOK.has(key)) { const t = TOK.get(key); if (t.ok || !face) return t; }
  const N = 128, o = document.createElement('canvas'); o.width = o.height = N; const c = o.getContext('2d');
  const img = face && IMG['face_' + face];
  c.fillStyle = '#000'; c.beginPath(); c.arc(N / 2, N / 2, N / 2, 0, 7); c.fill();
  c.fillStyle = ring; c.beginPath(); c.arc(N / 2, N / 2, N / 2 - 4, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(N / 2, N / 2, N / 2 - 14, 0, 7); c.clip();
  if (img && img.ok) { c.drawImage(img, 10, 6, N - 20, N - 20); o.ok = true; }
  else { c.fillStyle = fill || ring; c.fillRect(0, 0, N, N); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(N / 2, N * .95, N * .42, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = `${N * .42}px Bangers, Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.6)';
    c.strokeText(label, N / 2, N / 2 + 2); c.fillText(label, N / 2, N / 2 + 2); o.ok = !face; }
  c.restore(); TOK.set(key, o); return o;
}

// ---------------------------------------------------------------- sound (28 Nov): music, sampled effects and voices, each with its own switch.
// The owner dislikes noise: soft levels, no crowd loop, the music ducks under voices. Files in audio/ (made locally, see ../audio/).
// Everything is optional: a missing or slow file is skipped, never waited for. CrazyGames' mute suspends the AudioContext (cg.js).
let AC = null, MUTE = false, SFXG = null, VOG = null, MUSG = null;
const AUD_CFG = { music: true, sfx: true, voice: true };
try { Object.assign(AUD_CFG, JSON.parse(localStorage.getItem('ss.audio')) || {}); if (localStorage.getItem('ss.mute') === '1') { AUD_CFG.music = AUD_CFG.sfx = AUD_CFG.voice = false; localStorage.removeItem('ss.mute'); } } catch (e) {}
const AUD_VOL = { music: .3, sfx: .6, voice: 1 };
function audioCtx() {
  if (AC) return AC;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(AC.destination);   // nothing ever gets loud
    for (const k of ['sfx', 'voice', 'music']) { const g = AC.createGain(); g.gain.value = AUD_CFG[k] ? AUD_VOL[k] : 0; g.connect(comp); if (k === 'sfx') SFXG = g; else if (k === 'voice') VOG = g; else MUSG = g; }
  } catch (e) { AC = null; }
  return AC;
}
function audioSet(k, on) {
  AUD_CFG[k] = !!on; try { localStorage.setItem('ss.audio', JSON.stringify(AUD_CFG)); } catch (e) {}
  const g = { sfx: SFXG, voice: VOG, music: MUSG }[k]; if (g && AC) g.gain.setTargetAtTime(on ? AUD_VOL[k] : 0, AC.currentTime, .05);
  if (k === 'music') { if (on) music(MUS.want, true); else musicStop(); }
}
MUTE = !AUD_CFG.sfx;
const BUF = {}, BUFP = {};
function loadBuf(path) {                                     // fetch + decode once; resolves null on any failure
  if (path in BUFP) return BUFP[path];
  return BUFP[path] = (async () => { try { if (!audioCtx()) return null; const r = await fetch(path); if (!r.ok) return null; const a = await r.arrayBuffer();
    return BUF[path] = await new Promise((ok, no) => AC.decodeAudioData(a, ok, no)); } catch (e) { return null; } })();
}
function playBuf(path, gainNode, vol = 1, rate = 1) {
  const b = BUF[path]; if (!b || !AC || !gainNode) return null;
  try { if (AC.state === 'suspended' && !window.CG_MUTED) AC.resume(); const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(gainNode); s.start(); return s; } catch (e) { return null; }
}
const SFX_FILES = ['kick', 'whistle', 'net', 'cheer', 'groan', 'catch', 'clash', 'impact', 'whoosh'];
const SFX_MAP = { kick: ['kick', .55], boom: ['impact', .7], swoosh: ['whoosh', .35], whistle: ['whistle', .32] };   // synth kinds that have a sampled sound
function sfx(name, vol = 1, rate) { if (!AUD_CFG.sfx) return; const p = `audio/sfx/${name}.m4a`; if (!BUF[p]) { loadBuf(p); return; } playBuf(p, SFXG, vol, rate || 1 + rnd(-.04, .04)); }
// voices: one at a time; a higher priority line cuts a lower one; lines naming the hero are skipped if the player renamed him
const VO = { cur: null, pri: 0, until: 0 };
function say(id, pri = 1, maxWait = 1500) {
  if (!id || !AUD_CFG.voice || !audioCtx()) return;
  const p = `audio/vo/${id}.m4a`, t0 = performance.now();
  const go = () => {
    const now = performance.now(); if (now - t0 > maxWait) return;
    if (VO.cur && now < VO.until && pri <= VO.pri) return;
    if (VO.cur) try { VO.cur.stop(); } catch (e) {}
    const s = playBuf(p, VOG, 1, 1); if (!s) return;
    VO.cur = s; VO.pri = pri; VO.until = now + BUF[p].duration * 1000;
    if (MUSG && AUD_CFG.music) { MUSG.gain.setTargetAtTime(AUD_VOL.music * .4, AC.currentTime, .08); MUSG.gain.setTargetAtTime(AUD_VOL.music, AC.currentTime + BUF[p].duration, .3); }
  };
  if (BUF[p]) go(); else loadBuf(p).then(b => b && go());
}
const prefetchVO = ids => { if (AUD_CFG.voice && audioCtx()) ids.forEach(id => id && loadBuf(`audio/vo/${id}.m4a`)); };
const named = (id, text) => (save.name === 'KAI' || !/\bKai\b/.test(text)) ? id : null;   // voiced lines say "Kai"
// music: streamed <audio> through the music gain (iPhones ignore <audio>.volume), crossfaded; stingers play once
const MUS = { el: null, name: null, want: null };
function music(name, force) {
  MUS.want = name; if (!AUD_CFG.music || !audioCtx() || (!force && MUS.name === name)) return;
  const old = MUS.el; MUS.name = name;
  if (old) { const o = old; o.g.gain.setTargetAtTime(0, AC.currentTime, .35); setTimeout(() => { try { o.pause(); } catch (e) {} }, 1500); }
  if (!name) { MUS.el = null; return; }
  try {
    const el = new Audio(`audio/music/${name}.m4a`); el.loop = !/^(victory|defeat)$/.test(name); el.preload = 'auto'; el.crossOrigin = 'anonymous';
    const src = AC.createMediaElementSource(el), g = AC.createGain(); g.gain.value = 0; src.connect(g); g.connect(MUSG); el.g = g;
    g.gain.setTargetAtTime(1, AC.currentTime + .05, .4); MUS.el = el;
    const p = el.play(); if (p && p.catch) p.catch(() => {});
    if (!el.loop) el.onended = () => { if (MUS.el === el) { MUS.name = null; music(MUS.after || 'calm'); } };
  } catch (e) {}
}
function musicStop() { const o = MUS.el; MUS.el = null; MUS.name = null; if (o) { try { o.g.gain.setTargetAtTime(0, AC.currentTime, .2); setTimeout(() => o.pause(), 600); } catch (e) {} } }
function sting(name, after) { MUS.after = after; music(name, true); }
// browsers start sound only after a tap: unlock on the first one, start the wanted music, preload the effects
addEventListener('pointerdown', function unlock() {
  if (!audioCtx()) return; try { if (AC.state === 'suspended' && !window.CG_MUTED) AC.resume(); } catch (e) {}
  if (!unlock.done) { unlock.done = true; SFX_FILES.forEach(n => loadBuf(`audio/sfx/${n}.m4a`)); if (MUS.want && !MUS.name) music(MUS.want); }
}, true);
addEventListener('keydown', () => { if (!AC) { audioCtx(); SFX_FILES.forEach(n => loadBuf(`audio/sfx/${n}.m4a`)); if (MUS.want && !MUS.name) music(MUS.want); } }, true);
document.addEventListener('visibilitychange', () => { if (!AC) return; try { if (document.hidden) AC.suspend(); else if (!window.CG_MUTED) AC.resume(); } catch (e) {} });
function snd(kind) {
  if (!AUD_CFG.sfx) return;
  const smp = SFX_MAP[kind]; if (smp && BUF[`audio/sfx/${smp[0]}.m4a`]) return sfx(smp[0], smp[1]);
  try {
    if (!audioCtx()) return;
    const t = AC.currentTime, g = AC.createGain(); g.connect(SFXG);
    const tone = (f, d, l, v, type = 'sine') => { const o = AC.createOscillator(), gg = AC.createGain(); o.type = type; o.frequency.value = f; o.connect(gg); gg.connect(SFXG);
      gg.gain.setValueAtTime(0, t + d); gg.gain.linearRampToValueAtTime(v, t + d + .01); gg.gain.exponentialRampToValueAtTime(.001, t + d + l); o.start(t + d); o.stop(t + d + l + .02); };
    if (kind === 'kick' || kind === 'boom') {
      const o = AC.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(kind === 'boom' ? 120 : 160, t);
      o.frequency.exponentialRampToValueAtTime(40, t + .18); g.gain.setValueAtTime(kind === 'boom' ? .4 : .18, t);
      g.gain.exponentialRampToValueAtTime(.001, t + (kind === 'boom' ? .5 : .2)); o.connect(g); o.start(t); o.stop(t + .5);
    } else if (kind === 'whistle') { tone(2900, 0, .12, .04); tone(2900, .18, .35, .04); }
    else if (kind === 'perfect') { tone(880, 0, .12, .07, 'triangle'); tone(1320, .07, .2, .07, 'triangle'); }
    else if (kind === 'good') tone(660, 0, .15, .06, 'triangle');
    else if (kind === 'win') { tone(523, 0, .12, .06, 'triangle'); tone(659, .08, .12, .06, 'triangle'); tone(784, .16, .25, .07, 'triangle'); }
    else if (kind === 'lose') { tone(300, 0, .2, .05, 'triangle'); tone(220, .12, .3, .05, 'triangle'); }
    else if (kind === 'tick') tone(1200, 0, .04, .025, 'square');
    else if (kind === 'level') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .3, .06, 'triangle')); }
    else if (kind === 'swoosh') {
      const b = AC.createBuffer(1, AC.sampleRate * .4, AC.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length);
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(600, t);
      f.frequency.exponentialRampToValueAtTime(3000, t + .35); s.buffer = b; s.connect(f); f.connect(g); g.gain.value = .16; s.start(t);
    }
  } catch (e) {}
}
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

// ---------------------------------------------------------------- save
const KEY = 'ss.stage1.v1';
const BASE = { shoot: 10, dribble: 10, pass: 10, tackle: 10, speed: 10, stamina: 10, spirit: 10 };
const fresh = () => ({ match: 1, lvl: 1, xp: 0, stats: { ...BASE }, tp: 0, style: null, name: 'KAI', rec: [], seenCut: 0, plays: 0, fb: false, done: false });
let save; try { save = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
save = save && save.stats ? save : fresh();
save.stats = { ...BASE, ...save.stats }; save.tp = save.tp || 0;      // older saves: add STAMINA and the training-point bank
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const need = lvl => 100 + 40 * (lvl - 1);

// ---------------------------------------------------------------- anonymous play data, only with consent (same sheet as the mystery game, where = "striker")
const TRACK_URL = 'https://script.google.com/macros/s/AKfycbwLXJD1ulpSN-nhuJ_vUYG2r1MVnyJktRVgVjncsAHs6suxJcnp7XEg9FeLACHK8Io/exec';
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const PID = LS.get('ss.pid') || (() => { const p = Math.random().toString(36).slice(2, 10); LS.set('ss.pid', p); return p; })();
const SID = Math.random().toString(36).slice(2, 10), T0 = Date.now();
function track(ev, data, force) {                          // force = the player pressed "send" on the feedback form themselves
  if (LS.get('ss.consent') !== 'yes' && !force) return;
  const row = { ts: new Date().toISOString(), pid: PID, sid: SID, where: 'striker', ev, sec: Math.round((Date.now() - T0) / 1000), data: data || {} };
  let log = []; try { log = JSON.parse(LS.get('ss.log')) || []; } catch (e) {}
  log.push(row); LS.set('ss.log', JSON.stringify(log.slice(-500)));
  if (TRACK_URL && navigator.sendBeacon && !navigator.webdriver && !/^(localhost|127\.|0\.0\.0\.0|192\.168\.|$)/.test(location.hostname)) { try { navigator.sendBeacon(TRACK_URL, JSON.stringify(row)); } catch (e) {} }
}
