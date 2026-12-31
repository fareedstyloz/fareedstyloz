// The director: turns scrolling into camera moves, light and text.
'use strict';   // keeps the names in this block to itself
{
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), span = (x, a, b) => clamp((x - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const ease = t => t * t * (3 - 2 * t), inOut = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const root = document.documentElement, moves = root.classList.contains('moves'), thrifty = !!navigator.connection?.saveData;
const seen = (el, on, off, threshold = .3) => { const o = new IntersectionObserver(es => { for (const e of es) (e.isIntersecting ? on : off)(e.target); }, { threshold }); o.observe(el); return o; };

/* ---------- One loop for every scene ---------- */

// A scene hears how far it has been scrolled, in screens: 0 is when it reaches the top.
const scenes = [];
const scene = (el, draw) => { const s = { el, draw, u: 0, top: 0, h: 0 }; scenes.push(s); return s; };
let vh = innerHeight, going = false, last = 0;
function measure() { vh = innerHeight; for (const s of scenes) { const r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.h = r.height; } wear(); wake(); }
function wake() { if (!going) { going = true; last = performance.now(); requestAnimationFrame(frame); } }
function frame(now) {
  const ms = now - last, dt = Math.min(.05, Math.max(0, ms / 1000)), y = scrollY; last = now; going = false; let busy = false;
  for (const s of scenes) {
    const want = (y - s.top) / vh, near = want > -1.02 && want < s.h / vh + .02;
    if (!near) { s.u = want; if (s.near) { s.near = false; s.leave?.(); } continue; }
    if (!s.near) { s.near = true; s.u = want; s.enter?.(); }
    const gap = want - s.u; s.u += Math.abs(gap) < .0008 ? gap : gap * (1 - Math.exp(-dt * 9)); if (Math.abs(gap) >= .0008) busy = true;
    if (s.draw(s.u, dt, now, ms)) busy = true;
  }
  if (busy) wake();
}

/* ---------- Pointer ---------- */

const hand = { x: 0, y: 0, cx: -1, cy: -1, at: -1e9 };
const touch = e => { hand.cx = e.clientX; hand.cy = e.clientY; hand.x = e.clientX / innerWidth * 2 - 1; hand.y = e.clientY / innerHeight * 2 - 1; hand.at = performance.now(); wake(); };
addEventListener('pointermove', touch, { passive: true }); addEventListener('pointerdown', touch, { passive: true });
addEventListener('touchmove', e => touch(e.touches[0]), { passive: true });
const idle = () => performance.now() - hand.at > 2600;

/* ---------- Header: takes the colours of the ground it stands on ---------- */

const bar = $('#bar'), grounds = $$('main [data-tone], footer, #draw, #lampshot'), clear = new Set(moves ? ['top', 'journey', 'how', 'draw', 'lampshot'] : ['top', 'draw', 'lampshot']);
let tone = '', wasY = scrollY, framed = false;
function wear() {
  let g = null; for (const el of grounds) { const r = el.getBoundingClientRect(); if (r.top <= 34 && r.bottom > 34) g = el; }
  if (!g) return;
  const home = g.closest('[data-tone]'), to = g.dataset.now || home.dataset.now || home.dataset.tone, key = to + (home.dataset.pal || '');
  if (key !== tone) { tone = key; bar.dataset.tone = to; if (home.dataset.pal) bar.dataset.pal = home.dataset.pal; else delete bar.dataset.pal; }
  const open = clear.has(g.id); bar.classList.toggle('solid', !open || (g.id === 'top' && framed));
  const d = scrollY - wasY; if (open) bar.classList.remove('away'); else if (Math.abs(d) > 6) bar.classList.toggle('away', d > 0); if (Math.abs(d) > 6) wasY = scrollY;
}
addEventListener('scroll', () => { wear(); wake(); }, { passive: true });

const menu = $('#menu');
$('#menuOpen').onclick = () => menu.showModal(); $('#menuShut').onclick = () => menu.close();
menu.addEventListener('click', e => { if (e.target.closest('a')) menu.close(); });

/* ---------- The opening ---------- */

const isle = new Isle($('#isle')), open = $('#top'), names = $$('#names button'), shelf = $('.shelf'), word = $('.word'), lead = $('.open .lead'), dusk = $('.open .shade');
let flat = !isle.gl || !moves, over = -1, picked = null, pickedAt = 0;
const opened = () => root.classList.remove('opening');
function look(o, v = -1) {
  if (isle.open === o && isle.over === v) return; if (!moves) open.classList.toggle('split', o !== 0);
  isle.panels(o, v); names.forEach((b, i) => { b.setAttribute('aria-pressed', i === o && shelf.classList.contains('up')); b.classList.toggle('near', i === v); });
}
isle.onpanels = w => { const sum = w[0] + w[1] + w[2] + w[3]; names.forEach((b, i) => b.style.setProperty('--w', (w[i] / sum).toFixed(4))); };
function still() { flat = true; opened(); open.classList.add('flat'); isle.el.classList.remove('live'); names.forEach(b => { b.disabled = true; }); measure(); }
if (isle.gl) {
  isle.open = 0;
  if (moves) {
    const hurry = () => { isle.pace = 5; };
    for (const e of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(e, hurry, { once: true, passive: true });
    isle.onrise = opened; isle.onopen = () => { wake(); flyLater(); setTimeout(() => { if (!act2.near && light.gl) light.draw(0); }, 400); };   // the light scene is made ready while nobody looks
  }
  isle.load(matchMedia('(max-width: 700px)').matches, moves && scrollY < innerHeight).then(() => { if (!isle.born) opened(); wake(); }).catch(still);
  setTimeout(opened, 7000);   // never keep a visitor in the dark
  const el = isle.el, which = e => { const r = el.getBoundingClientRect(); return isle.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  const split = () => isle.all && !isle.born && (isle.open < 0 || picked !== null);
  el.addEventListener('pointermove', e => { isle.aim = hand.x; if (e.pointerType === 'mouse' && split() && picked === null) { over = which(e); wake(); if (!moves) look(-1, over); } });
  el.addEventListener('pointerleave', () => { over = -1; wake(); if (!moves) look(-1); });
  el.addEventListener('click', e => { if (split()) choose(picked === null ? which(e) : -1); });
}
function choose(i) { picked = i < 0 || picked === i ? null : i; pickedAt = scrollY; over = -1; if (!moves) look(picked ?? -1); wake(); }
names.forEach((b, i) => {
  b.onclick = () => choose(i);
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { over = i; wake(); } }); b.addEventListener('pointerleave', () => { over = -1; wake(); });
});

const act1 = scene(open, u => {
  if (!moves) return false;
  if (flat) { shelf.classList.add('up'); shelf.style.setProperty('--shelf', span(u, .12, .5)); word.style.opacity = lead.style.opacity = root.classList.contains('opening') ? '' : 1 - span(u, .05, .25); return false; }
  const ready = isle.all && !isle.born, away = ease(span(u, .08, .42)), up = ready ? ease(span(u, .42, .85)) * (1 - ease(span(u, 2.72, 3))) : 0;
  if (!root.classList.contains('opening')) { word.style.opacity = lead.style.opacity = 1 - away; dusk.style.opacity = 1 - away; word.style.transform = `translateY(${-away * 9}vh)`; }
  shelf.style.setProperty('--shelf', up.toFixed(4)); shelf.classList.toggle('up', up > .02); if (framed !== up > .3) { framed = up > .3; wear(); }
  if (picked !== null && Math.abs(scrollY - pickedAt) > .3 * vh) picked = null;
  const cut = ready && u > .3 && u < 2.8;
  if (!cut) look(0); else if (picked !== null) look(picked); else look(-1, over >= 0 ? over : u > .95 ? Math.min(3, Math.floor((u - .95) / .44)) : -1);
  // Into the sun.
  const k = span(u, 2.95, 4.05), far = 1.9 * Math.hypot(isle.w, isle.h) / Math.max(1, isle.sun.r);
  isle.zoom = Math.exp(Math.log(far) * k * k * (1.6 - .6 * k)); isle.flood = ease(span(k, .45, .85)); if (k > 0) isle.run();
  const now = isle.flood > .5 ? 'amber' : 'dark'; if (open.dataset.now !== now) { open.dataset.now = now; wear(); }
  return isle.now.some((a, i) => Math.abs(a - isle.want[i]) > .01);
});
act1.leave = () => { over = -1; picked = null; };

/* ---------- The journey ---------- */

const trip = $('#journey'), light = new Light($('#light')), sky = $('#flight'), wash = $('.wash'), veil = $('.trip .shade'), hint = $('#hint');
const upright = innerWidth / innerHeight < .8;
const flight = new Flight(sky, [1, 2, 3, 4, 5].map(n => `assets/flight/${n}${upright ? '-tall' : ''}.mp4`));
const LEG = 1.25, FIRST = 7, stop = i => FIRST + LEG * i, FADE = stop(0) - LEG;   // where each world stands, in screens
const beats = $$('.beat').map(el => { const a = el.dataset.at, w = stop(a - 1); return { el, from: a === 'light' ? 1.05 : a === 'mind' ? 2.95 : w - .4, to: a === 'light' ? 2.6 : a === 'mind' ? 4.4 : w + .42, middle: a === 'light' ? 1.6 : a === 'mind' ? 3.5 : w }; });
flight.again = () => wake();
let flying = false; function flyLater() { if (flying || !moves || thrifty) return; flying = true; setTimeout(() => flight.load(), 600); }
const stills = []; let stillAt = -1;
function showStill(i) {   // the film is not here yet: one picture per world
  if (i < 0) return false; const s = stills[i] ||= Object.assign(new Image(), { src: `assets/flight/${i + 1}.webp`, onload: wake }); if (!s.naturalWidth) return stillAt >= 0;
  if (stillAt !== i) { stillAt = i; flight.shown = ''; flight.paint({ __proto__: null, img: s }.img, s.naturalWidth, s.naturalHeight); } return true;
}

const pose = (a, b, k) => { const o = {}; for (const n in a) o[n] = mix(a[n], b[n], k); return o; };
function poses() {
  const a = innerWidth / innerHeight, f = 1.3 * Math.max(1, a / (16 / 9)), z = Math.max(4.15, 5.65 / a), low = a < .8;
  return {
    sun: { x: 2.68, y: .5, z: 1.15, tx: 2.68, ty: .5, f },
    low, word: low ? { x: 2.75, y: .6, z: 6.4, tx: 2.75, ty: -.12, f } : { x: 1.935, y: .42, z, tx: 1.935, ty: .08, f },
    far: { x: .95, y: .5, z: 5.6, tx: .85, ty: -.1, f },   // on a tall screen the camera walks along the word
    side: low ? { x: 3.9, y: .5, z: 5, tx: 2.35, ty: -.12, f } : { x: 4.35, y: .3, z: 2.75, tx: 2.0, ty: .16, f },
    calm: { x: 2.68, y: .62, z: 3, tx: 2.68, ty: .62, f }
  };
}
let P = poses(), leanX = 0, leanY = 0;

const act2 = scene(trip, (u, dt, now, ms) => {
  if (!moves) return false;
  const t = now / 1000, on = !!light.gl && !light.lost && u < FADE + .2; let busy = false;
  if (on) {
    const back = inOut(span(u, .02, 1.25)), turn = ease(span(u, 2.55, 3.3)), rest = ease(span(u, 4.35, 5.45));
    let c = pose(P.sun, P.word, back); if (P.low) c = pose(c, P.far, ease(span(u, 1.15, 2.6))); c = pose(c, P.side, turn); c = pose(c, P.calm, rest);
    Object.assign(light.cam, c, { sway: back * (1 - rest) }); light.flood = 1 - ease(span(u, .05, .8)); light.sink = 1.2 * ease(span(u, 4.3, 5.2)); light.haze = mix(1, .3, rest); light.power = mix(1, .62, rest);
    const free = u > 1 && u < 4.3;
    if (rest > .02) light.want = [mix(2.68, 2.645, rest), mix(.5, .657, rest)];   // ends exactly where the filmed light begins else if (!free) light.want = [...Light.SEAT];
    else if (!idle()) { const [x, y] = light.aim(hand.x, hand.y); light.want = [clamp(x, -1.1, 4.9), clamp(y, .12, 1.9)]; if (u > 1.05) hint.style.opacity = .55; }
    else light.want = [mix((P.low ? c.tx + .15 : 1.9) + (P.low ? .75 : 1.55) * Math.sin(t * .5), 2.55 + .75 * Math.sin(t * .5), turn), mix(.66 + .5 * Math.sin(t * .79 + 1), .6 + .32 * Math.sin(t * .79), turn)];
    light.small = rest > 0 ? mix(light.r > .3 ? .3 : .157, .157, rest) : undefined;
    light.tilt = idle() ? [Math.sin(t * .3) * .3, 0] : [hand.x, hand.y];
    light.step(dt); light.draw(t); light.pace(ms); busy = true;
  }
  let shown = 0;
  if (u > FADE - .35) {
    flyLater();
    const i = clamp(Math.floor((u - FADE) / LEG), 0, 4), q = clamp((u - FADE - i * LEG) / LEG), f = q - .8 * Math.sin(q * Math.PI * 2) / (Math.PI * 2);
    const ok = flight.show(i, f) || (stillAt = flight.shown ? -1 : stillAt, showStill(q > .5 ? i : i - 1));
    shown = ok ? ease(span(u, FADE - .12, FADE + .12)) : 0;
    leanX += (hand.x - leanX) * .06; leanY += (hand.y - leanY) * .06; if (Math.abs(hand.x - leanX) + Math.abs(hand.y - leanY) > .01) busy = true;
    const free = ease(span(u, FADE + .1, FADE + .7)); sky.style.transform = `translate3d(${(-leanX * 1.1 * free).toFixed(3)}%, ${(-leanY * .9 * free).toFixed(3)}%, 0) scale(1.035)`;
  }
  sky.style.opacity = shown;
  let most = 0;
  for (const b of beats) {
    const o = ease(span(u, b.from, b.from + .3)) * (1 - ease(span(u, b.to - .26, b.to))); most = Math.max(most, o);
    if (o === b.o) continue; b.o = o; b.el.style.opacity = o.toFixed(3); b.el.style.transform = `translateY(${((u < b.middle ? 1 : -1) * (1 - o) * 34).toFixed(1)}px)`; b.el.classList.toggle('on', o > .5);
  }
  const w = span(u, stop(4) + .4, stop(4) + 1.08); wash.style.scale = (w * w * (3 - 2 * w) * 26).toFixed(3); veil.style.opacity = most * (1 - w);
  const to = (on && light.flood > .5) || u > stop(4) - .3 ? 'amber' : 'dark'; if (trip.dataset.now !== to) { trip.dataset.now = to; wear(); }
  return busy;
});
act2.leave = () => { if (moves) trip.dataset.now = light.gl || act2.u > 1 ? 'amber' : 'dark'; };
trip.dataset.now = moves && light.gl ? 'amber' : 'dark'; if (!light.gl) { trip.classList.add('flat'); hint.hidden = true; }
const goTo = (s, u) => scrollTo({ top: s.top + u * vh });
beats.forEach(b => b.el.addEventListener('focusin', () => { if (moves && !b.el.classList.contains('on')) goTo(act2, b.middle); }));
addEventListener('click', e => { const a = e.target.closest?.('a[href="#what"]'); if (a && moves) { e.preventDefault(); goTo(act2, stop(0)); } });

/* ---------- How we work: one stroke, one light, five signs ---------- */

const sign = $('#sign path'), dot = $('#sign circle'), steps = $$('#steps li'), N = 72;
const signs = [
  ['M58 50A42 42 0 1 1 120 87Q100 99 100 128', 100, 166, 18],                                          // a question
  ['M30 62V84A70 70 0 0 0 170 84V62', 100, 74, 24],                                                    // the bowl of the Arabic n, and its dot
  [null, 100, 84, 32],                                                        // an eye
  ['M-8 134C64 138 146 102 144 50C142 4 66 2 62 56C58 114 108 142 160 128', 188, 114, 20],   // handwriting
  ['M30 166V84A70 70 0 0 1 170 84V166', 100, 100, 40]                                                  // the n, with the sun in the door
].map(([d, x, y, r]) => { if (!d) return { x, y, r, pts: Array.from({ length: N + 1 }, (_, i) => { const a = (-95 + 370 * i / N) * Math.PI / 180; return [x + 70 * Math.cos(a), y + 70 * Math.sin(a)]; }) }; const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); const n = p.getTotalLength(); return { pts: Array.from({ length: N + 1 }, (_, i) => { const q = p.getPointAtLength(n * i / N); return [q.x, q.y]; }), x, y, r }; });
let step = -1;
if (moves) scene($('#how'), u => {
  const run = 4.5, s = clamp(u / run) * 5, i = Math.min(4, Math.floor(s)), k = i < 4 ? inOut(span(s - i, .66, 1)) : 0, a = signs[i], b = signs[Math.min(4, i + 1)];
  const much = Math.max(2, Math.round((N + 1) * ease(span(u, -.45, .12)))), swell = Math.sin(k * Math.PI);
  sign.setAttribute('d', a.pts.slice(0, much).map((p, n) => `${n ? 'L' : 'M'}${mix(p[0], b.pts[n][0], k).toFixed(1)} ${mix(p[1], b.pts[n][1], k).toFixed(1)}`).join(''));
  sign.style.opacity = u > -.45 ? 1 : 0;
  dot.setAttribute('cx', mix(a.x, b.x, k) + swell * 14); dot.setAttribute('cy', mix(a.y, b.y, k) - swell * 44 - (1 - ease(span(u, -.4, .05))) * 260); dot.setAttribute('r', mix(a.r, b.r, k));
  const at = i + (k > .5); if (at !== step) { step = at; steps.forEach((l, n) => l.classList.toggle('on', n === at)); }
});

/* ---------- The storyboard: the light turns drawings into film ---------- */

const frames = $('#frames'), cells = $$('figure', frames).map(el => ({ el, v: $('video', el) })), lamp = $('.lamp'), torch = { x: 0, y: 0 };
if (moves) {
  const reel = scene(frames, (u, dt, now) => {
    const box = frames.getBoundingClientRect(); if (box.bottom < -40 || box.top > vh + 40) return false;
    const t = now / 1000, inside = !idle() && hand.cy > box.top && hand.cy < box.bottom, tx = inside ? hand.cx - box.left : box.width * (.5 + .42 * Math.sin(t * .42)), ty = inside ? hand.cy - box.top : box.height * (.5 + .36 * Math.sin(t * .67 + .8));
    torch.x += (tx - torch.x) * (1 - Math.exp(-dt * (inside ? 12 : 3))); torch.y += (ty - torch.y) * (1 - Math.exp(-dt * (inside ? 12 : 3)));
    lamp.style.transform = `translate(${torch.x.toFixed(1)}px, ${torch.y.toFixed(1)}px)`;
    const R = innerWidth * (innerWidth > 860 ? .17 : .34);
    for (const c of cells) {
      const x = torch.x - c.el.offsetLeft, y = torch.y - c.el.offsetTop; c.v.style.setProperty('--x', x.toFixed(1) + 'px'); c.v.style.setProperty('--y', y.toFixed(1) + 'px');
      const lit = Math.hypot(x - clamp(x, 0, c.el.offsetWidth), y - clamp(y, 0, c.el.offsetHeight)) < R; if (lit !== c.lit) { c.lit = lit; lit ? c.v.play().catch(() => {}) : c.v.pause(); }
    }
    return true;
  });
  reel.enter = () => { if (!thrifty) cells.forEach(c => { c.v.preload = 'auto'; }); };
  reel.leave = () => cells.forEach(c => { c.lit = false; c.v.pause(); });
}

/* ---------- Rooms that change clothes ---------- */

function wardrobe(el, depth, focus, buttons, src, dress) {
  const st = new Stage(el, { depth, focus, strength: .016 }); let worn = 0, next = 0, busy = false;
  async function change() {
    if (busy) return; busy = true;
    while (worn !== next) {
      const to = next, img = await picture(src(to)).catch(() => null); if (!img) break; if (to !== next) { worn = -1; continue; } dress(to);
      if (!st.gl || !st.ready || st.lost) { $('img', el).src = src(to); worn = to; continue; }
      st.set('B', img, true); st.u.wipe = 1;
      if (moves) await new Promise(done => { const t0 = performance.now(); st.animate = () => { const t = clamp((performance.now() - t0) / 1400); st.u.mixing = t; if (t < 1) return true; st.animate = null; done(); return false; }; st.touch(); setTimeout(done, 1900); });
      st.animate = null; st.set('A', img, true); st.u.mixing = 0; st.draw(); worn = to;
    }
    busy = false;
  }
  const put = (i, focus) => { if (i === next) return; next = i; buttons.forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; }); if (focus) buttons[i].focus({ preventScroll: true }); change(); };
  buttons.forEach((b, i) => { b.onclick = () => { st.picked = true; put(i); }; b.addEventListener('pointerenter', () => { new Image().src = src(i); }, { once: true }); });
  buttons[0].parentElement.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); st.picked = true; put((next + d + buttons.length) % buttons.length, true); } });
  st.started.then(async ok => { if (ok) try { st.set('A', await picture(src(0)), true); st.draw(); } catch { st.lost = true; } });
  // It changes once by itself, to show that it can.
  if (moves) { let first = 0; const o = seen(el, () => { first = setTimeout(() => { o.disconnect(); if (!st.picked) put(1); }, 1600); }, () => clearTimeout(first), .6); }
  return st;
}

const themes = $('#themes'), pieces = $$('#pieces figure'), about = [
  ['tide', 'Low tide', 'Arrive barefoot. The floor keeps the shape of the last tide, and your key is tied to a shell.'],
  ['spice', 'Spice boat', 'The hall is a ship’s hull. Every drawer behind the desk smells of somewhere on the route.'],
  ['moon', 'Moon garden', 'Check in after dark. Nothing here opens before the flowers do.'],
  ['coral', 'Coral court', 'Lunch goes on until sunset. The scallops start at the gate and end at the plates.']];
wardrobe($('#hall'), 'assets/depth/hall.webp', [.5, .62], $$('#themePick button'), i => `assets/themes/${about[i][0]}.webp`, i => {
  const [id, name, text] = about[i]; themes.dataset.pal = id; $('#themeText').textContent = `${name}. ${text}`; wear();
  ['board', 'host', 'table'].forEach((p, k) => {
    const img = Object.assign(new Image(), { src: `assets/themes/${id}-${p}.webp`, alt: `${name}, ${['materials', 'uniform', 'welcome'][k]}` });
    img.decode().catch(() => {}).then(() => { if (themes.dataset.pal !== id) return; img.className = 'enter'; img.style.animationDelay = `${k * 130}ms`; pieces[k].append(img); setTimeout(() => { $$('img', pieces[k]).slice(0, -1).forEach(x => x.remove()); img.classList.remove('enter'); }, moves ? 1200 + k * 130 : 0); });
  });
});

const rooms = $$('#briefPick button'), briefs = {
  original: 'The living room as it was designed: pale stone, oak and soft wool.', majlis: 'Carved gypsum, mashrabiya screens, low seating in pomegranate and sand, brass coffee pots.',
  deco: 'Emerald lacquer, a marble sunburst underfoot, peacock velvet and a tiered chandelier.', garden: 'Moss walls, trees beside the steps and a shallow pool along the seating.',
  riad: 'Rose clay walls, cobalt tile, cedar, and lanterns throwing stars on the ceiling.', chalet: 'Old beams, grey stone and sheepskin, with a long fire inside and snow outside.' };
wardrobe($('#room'), 'assets/depth/villa-living.webp', [.5, .55], rooms, i => `assets/villa/brief-${rooms[i].dataset.id}.webp`, i => { $('#briefText').textContent = briefs[rooms[i].dataset.id]; });

/* ---------- The villa, from pencil to picture ---------- */

if (moves) {
  const st = new Stage($('#drawStage'), { depth: 'assets/depth/villa-stair.webp', focus: [.44, .5], strength: .014 }); let sheets = null;
  const act = scene($('#draw'), u => {
    if (!sheets) return false; const q = span(u, .1, 2) * 3, i = Math.min(2, Math.floor(q)), f = span(q - i, .2, .95);
    st.set('A', sheets[i], true); st.set('B', sheets[i + 1], true); st.u.wipe = 1; st.u.mixing = f; st.touch();
    const to = (i === 0 && f > .35) || (i === 1 && f < .5) ? 'dark' : 'stone'; if (act.el.dataset.now !== to) { act.el.dataset.now = to; wear(); } return false;
  });
  st.started.then(async ok => { if (ok) try { sheets = await Promise.all(['sketch', 'wire', 'clay', 'render'].map(n => picture(`assets/villa/line-${n}.webp`))); act.draw(act.u); } catch { st.lost = true; sheets = null; } });
}

const walk = $('#walk'), on = d => walk.scrollBy({ left: d * walk.clientWidth * .7, behavior: moves ? 'smooth' : 'auto' });
$('#walkBack').onclick = () => on(-1); $('#walkOn').onclick = () => on(1);
walk.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); on(d); } });
{ const near = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.poster = e.target.dataset.poster; near.unobserve(e.target); } }, { rootMargin: '120%' }); $$('video[data-poster]').forEach(v => near.observe(v)); }
$$('.tall video, .walk video').forEach(v => { if (!moves) { v.controls = true; return; } seen(v, () => v.play().catch(() => { v.controls = true; }), () => v.pause()); });

/* ---------- Contact ---------- */

const lampBtn = $('#lamp'), lastPart = $('#contact');
lampBtn.onclick = () => { const lit = $('#lampshot').classList.toggle('on'); lastPart.classList.toggle('lighted', lit); lastPart.dataset.tone = lit ? 'amber' : 'dark'; $('#lampshot').dataset.now = 'dark'; lampBtn.setAttribute('aria-pressed', lit); lampBtn.textContent = lit ? 'Turn it off' : 'Turn the light on'; wear(); };
$('#lampshot').dataset.now = 'dark';
const mail = 'noorcreativeintelligence@gmail.com', fields = ['need', 'kind', 'feel'].map(i => $('#' + i)), brief = () => { const [a, b, c] = fields.map(f => f.value); return `I need ${a} for ${b}, and it should feel ${c}.`; };
const write = () => { $('#send').href = `mailto:${mail}?subject=${encodeURIComponent('A brief for NOOR')}&body=${encodeURIComponent('Hello NOOR,\n\n' + brief() + '\n\n')}`; };
fields.forEach(f => f.addEventListener('change', write)); write();
async function copy(b, text, what) { const was = b.dataset.was ||= b.textContent; let ok = true; try { await navigator.clipboard.writeText(text); } catch { ok = false; } b.textContent = ok ? 'Copied' : 'Select and copy'; $('#said').textContent = ok ? what + ' copied' : 'Copying is blocked here'; setTimeout(() => { b.textContent = was; }, 1800); }
$('#copyBrief').onclick = e => copy(e.currentTarget, `${brief()} (to ${mail})`, 'Brief'); $('#copyMail').onclick = e => copy(e.currentTarget, mail, 'Email address');

/* ---------- Sound ---------- */

const music = $('#music'), soundBtn = $('#sound'); let fade = 0;
const turn = to => { clearInterval(fade); fade = setInterval(() => { const v = music.volume + Math.sign(to - music.volume) * .03; if (Math.abs(to - v) < .04) { music.volume = to; clearInterval(fade); if (!to) music.pause(); } else music.volume = clamp(v); }, 40); };
soundBtn.onclick = async () => { const start = soundBtn.getAttribute('aria-pressed') !== 'true'; soundBtn.setAttribute('aria-pressed', start); if (!start) return turn(0); try { music.volume = 0; await music.play(); turn(.6); } catch { soundBtn.setAttribute('aria-pressed', 'false'); } };
document.addEventListener('visibilitychange', () => { if (soundBtn.getAttribute('aria-pressed') !== 'true') return; document.hidden ? music.pause() : music.play().catch(() => {}); });

/* ---------- Begin ---------- */

if (!isle.gl) still();
let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide || Math.abs(innerHeight - vh) > 140) { wide = innerWidth; P = poses(); measure(); } });
new ResizeObserver(measure).observe($('main')); document.fonts?.ready.then(measure); addEventListener('load', measure); measure();
if (moves && scrollY > innerHeight) flyLater(); setTimeout(flyLater, 6000);
window.noor = { act1, act2, isle, light, flight, scenes };
}
