// 打擊感：命中停頓、震屏、手機震動、浮字、合成音效（出手—命中—反應 三拍同幀）
import * as THREE from 'three';

// ── 命中停頓：只凍角色與怪，鏡頭照常 ──
let freezeT = 0;
export function hitStop(ms) { freezeT = Math.max(freezeT, ms / 1000); }
export function consumeFreeze(dt) {
  if (freezeT > 0) { freezeT -= dt; return true; }
  return false;
}

// ── 手機震動 ──
let hapticsOn = true;
export function setHaptics(on) { hapticsOn = on; }
export function haptic(ms = 18) {
  if (hapticsOn && navigator.vibrate) navigator.vibrate(ms);
}

// ── 浮字（傷害跳字、經驗、善心所） ──
const _v = new THREE.Vector3();
export function floatText(camera, pos3, text, cls = 'dmg', scale = 1) {
  _v.copy(pos3).project(camera);
  if (_v.z > 1) return;
  const el = document.createElement('div');
  el.className = `float-num ${cls}`;
  el.textContent = text;
  el.style.left = `${(_v.x * 0.5 + 0.5) * window.innerWidth - 20}px`;
  el.style.top = `${(-_v.y * 0.5 + 0.5) * window.innerHeight - 30}px`;
  if (scale !== 1) el.style.fontSize = `${18 * scale}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

// ── 合成音效（WebAudio，無外部素材）──
let ctx = null;
let sfxOn = true;
export function setSfx(on) { sfxOn = on; }
export function initAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function env(node, t0, a = 0.005, d = 0.18, peak = 0.5) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  node.connect(g);
  g.connect(ctx.destination);
  return g;
}

function noiseBuf() {
  const b = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
let _noise = null;

/** 揮擊風聲 */
export function sfxSwing() {
  if (!ctx || !sfxOn) return;
  const t = ctx.currentTime;
  if (!_noise) _noise = noiseBuf();
  const src = ctx.createBufferSource();
  src.buffer = _noise;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(600, t);
  f.frequency.exponentialRampToValueAtTime(2400, t + 0.1);
  f.Q.value = 1.2;
  src.connect(f);
  env(f, t, 0.01, 0.12, 0.18);
  src.start(t); src.stop(t + 0.2);
}

/** 命中聲：宗派分層（禪＝木魚棒喝、淨土＝蓮瓣水聲），pitchStep 連段升高 */
export function sfxHit(kind, pitchStep = 0) {
  if (!ctx || !sfxOn) return;
  const t = ctx.currentTime;
  const mul = Math.pow(1.12, pitchStep);
  if (kind === 'woodfish') {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(820 * mul, t);
    o.frequency.exponentialRampToValueAtTime(380 * mul, t + 0.07);
    env(o, t, 0.002, 0.11, 0.6);
    o.start(t); o.stop(t + 0.15);
    const click = ctx.createOscillator();
    click.type = 'square';
    click.frequency.setValueAtTime(2200 * mul, t);
    env(click, t, 0.001, 0.025, 0.12);
    click.start(t); click.stop(t + 0.04);
  } else { // lotus：水感
    if (!_noise) _noise = noiseBuf();
    const src = ctx.createBufferSource();
    src.buffer = _noise;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(2800 * mul, t);
    f.frequency.exponentialRampToValueAtTime(500, t + 0.14);
    src.connect(f);
    env(f, t, 0.003, 0.14, 0.4);
    src.start(t); src.stop(t + 0.2);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(1180 * mul, t);
    o.frequency.exponentialRampToValueAtTime(880 * mul, t + 0.1);
    env(o, t, 0.004, 0.1, 0.2);
    o.start(t); o.stop(t + 0.14);
  }
}

/** 怪反應聲：猿猴吱叫 */
export function sfxMonkey() {
  if (!ctx || !sfxOn) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(900 + Math.random() * 300, t);
  o.frequency.exponentialRampToValueAtTime(1500 + Math.random() * 400, t + 0.06);
  o.frequency.exponentialRampToValueAtTime(700, t + 0.14);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1400;
  f.Q.value = 2.5;
  o.connect(f);
  env(f, t, 0.005, 0.13, 0.22);
  o.start(t); o.stop(t + 0.18);
}

/** 鐘聲（供燈、降伏結算尾韻） */
export function sfxBell(low = false) {
  if (!ctx || !sfxOn) return;
  const t = ctx.currentTime;
  const base = low ? 220 : 440;
  for (const [ratio, amp, dur] of [[1, 0.5, 2.2], [2.76, 0.2, 1.4], [5.4, 0.08, 0.8]]) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = base * ratio;
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur);
  }
}

/** 撿拾／獲得 */
export function sfxPickup() {
  if (!ctx || !sfxOn) return;
  const t = ctx.currentTime;
  for (let i = 0; i < 2; i++) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = i === 0 ? 660 : 990;
    env(o, t + i * 0.07, 0.005, 0.12, 0.25);
    o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.16);
  }
}

/** 受傷悶響 */
export function sfxHurt() {
  if (!ctx || !sfxOn) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(180, t);
  o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
  env(o, t, 0.003, 0.13, 0.5);
  o.start(t); o.stop(t + 0.16);
}
