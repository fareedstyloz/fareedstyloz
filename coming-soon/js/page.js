// What happens when: the opening, then a light that travels, shows the next world and opens it.
'use strict';
{
const $ = s => document.querySelector(s), root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, span = (t, a, b) => clamp((t - a) / (b - a)), ease = t => t * t * (3 - 2 * t), inOut = t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, thrifty = !!navigator.connection?.saveData;
const NAMES = ['Film by day', 'Storyboard', 'Paper model', 'Poster', 'Film by night'];
const HOLD = 3.4, WANDER = 2.7, OPEN = 1.7;       // seconds: a world alone, the light on its way, the light opening

const stage = $('#stage'), scene = $('#scene'), said = $('#said'), intro = new Intro(stage, [...document.querySelectorAll('[data-draw]')]);
let state = 'hold', since = 0, clock = 0, last = 0, paused = false, going = false, from = null, path = null, frames = 0, spent = 0;
const hand = { x: 0, y: 0, at: -1e9, on: false, down: null, lx: 0, ly: 0 }, lens = { x: 0, y: 0, r: 0 };

// The brand's letters. If they fail to arrive, ask for them once more.
const letters = !document.fonts ? Promise.resolve() : document.fonts.load('800 80px "Smooch Sans"').catch(() => new FontFace('Smooch Sans', 'url(assets/fonts/smooch-sans.woff2?again)', { weight: '100 900' }).load().then(f => { document.fonts.add(f); })).catch(() => {});
letters.then(() => intro.resize());

const flat = () => { root.classList.remove('opening'); stage.classList.add('flat'); $('#pause').hidden = true; };
const wide = () => clamp(Math.min(intro.w, intro.h) * .2, 74, 210);
const full = (x, y) => Math.hypot(Math.max(x, intro.w - x), Math.max(y, intro.h - y)) + 40;
const turn = s => { state = s; since = clock; };

// Where the light goes: from its place in the logo, down over the island. Each round takes another way.
const WAYS = [[.98, .34, .60, .60], [.95, .60, .16, .56], [.40, .42, .50, .44], [.96, .40, .80, .54], [.60, .70, .24, .62]];
function setOff() { const s = intro.sun, [ax, ay, bx, by] = WAYS[intro.here]; path = [s.x, s.y, ax * intro.w, ay * intro.h, bx * intro.w, by * intro.h]; turn('wander'); }
function openHere(tell) {
  if (state === 'open' || intro.born || !intro.have[intro.next]) return;
  if (calm || paused) { arrive(); intro.draw(0, 0); } else { if (lens.r < 1) { lens.x = intro.sun.x; lens.y = intro.sun.y; } from = { x: lens.x, y: lens.y, r: lens.r }; turn('open'); wake(); }
  if (tell) said.textContent = NAMES[calm || paused ? intro.here : intro.next];
}
function arrive() { intro.here = intro.next; intro.next = (intro.here + 1) % 5; lens.r = 0; intro.iris = { x: 0, y: 0, r: 0, rim: 0 }; turn('hold'); if (!thrifty && !calm && intro.next === 4) intro.film(4); }

function frame(now) {
  going = false; if (paused || document.hidden) return; const gap = now - last, dt = Math.min(.05, gap / 1000); last = now;
  // A slower computer gets a slightly softer picture instead of a stuttering one.
  if (!intro.born && state !== 'open' && gap < 200) { spent += gap; if (++frames === 50) { if (spent / frames > 29 && intro.fine > .5) { intro.fine *= .78; intro.resize(); } frames = spent = 0; } }
  clock += dt; const t = clock - since, busy = hand.on && now - hand.at < 2600;
  if (!intro.born) {
    if (intro.dawn >= 1) intro.burst = Math.max(0, intro.burst - dt * .45);
    if (state !== 'open') {
      if (busy) {                                                     // a visitor carries the light
        if (state === 'wander') turn('hold'); since = clock; const k = 1 - Math.exp(-dt * 13);
        if (lens.r < 1) { lens.x = hand.x; lens.y = hand.y; } lens.x += (hand.x - lens.x) * k; lens.y += (hand.y - lens.y) * k;
        lens.r += ((intro.have[intro.next] ? wide() : 0) - lens.r) * (1 - Math.exp(-dt * 7));
      } else if (state === 'wander') {
        const k = ease(span(t, 0, WANDER)), a = (1 - k) ** 2, b = 2 * k * (1 - k), c = k * k, [sx, sy, ax, ay, ex, ey] = path;
        lens.x = a * sx + b * ax + c * ex; lens.y = a * sy + b * ay + c * ey; lens.r = mix(0, wide(), ease(span(t, 0, .9))) * (1 + .06 * Math.sin(t * 2.4));
        if (t > WANDER) openHere();
      } else { lens.r += -lens.r * (1 - Math.exp(-dt * 6)); if (lens.r < 1) lens.r = 0; if (t > HOLD && intro.have[intro.next]) setOff(); }
      intro.iris = { x: lens.x, y: lens.y, r: lens.r, rim: clamp(lens.r / 40) };
    } else {
      const k = span(t, 0, OPEN), r = mix(from.r, full(from.x, from.y), inOut(k)); lens.r = r; intro.iris = { x: from.x, y: from.y, r, rim: 1 }; if (k >= 1) arrive();
    }
  }
  if (intro.risen && intro.dawn < 1) { intro.dawn = Math.min(1, intro.dawn + dt * .62); intro.burst = Math.sin(Math.PI * Math.min(1, intro.dawn * .85)) * .9; }
  if (intro.risen && intro.say < 1) intro.say = Math.min(1, intro.say + dt * .52);
  // The camera: it draws back while the day comes, then breathes. The letters stay where they are.
  const back = 1 - (1 - span(clock, 0, 5.2)) ** 3; intro.near = mix(1.13, 1.018 + .011 * (1 - Math.cos((clock - 5.2) * .16)) * span(clock, 5.2, 9), back);
  hand.lx += ((hand.on ? hand.x / intro.w - .5 : 0) - hand.lx) * .04; hand.ly += ((hand.on ? hand.y / intro.h - .5 : 0) - hand.ly) * .04; intro.lean = { x: hand.lx * .009, y: hand.ly * .006 };
  intro.draw(dt, clock); wake();
}
function wake() { if (!going && !paused && !calm && intro.gl && !intro.lost) { going = true; requestAnimationFrame(n => { if (n - last > 200) last = n - 16; frame(n); }); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

if (intro.gl) {
  intro.onrise = () => { root.classList.remove('opening'); if (!thrifty) intro.film(0); };
  intro.onopen = () => turn('hold'); intro.onlost = flat;
  const font = Promise.race([letters, new Promise(ok => setTimeout(ok, 2500))]);
  Promise.all([font, intro.load(matchMedia('(max-width: 700px)').matches, !calm)].reverse()).then(() => { if (calm) { root.classList.remove('opening'); intro.draw(0, 0); } last = performance.now(); wake(); }).catch(flat);
  document.fonts?.ready.then(() => intro.resize());
  setTimeout(() => root.classList.remove('opening'), 8000);   // never keep a visitor in the dark

  const place = e => { const r = stage.getBoundingClientRect(); hand.x = e.clientX - r.left; hand.y = e.clientY - r.top; hand.at = performance.now(); };
  const hurry = () => { if (intro.born) intro.pace = 4; };
  scene.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !hand.down) return; place(e); hand.on = true; });
  scene.addEventListener('pointerdown', e => { hurry(); hand.down = { x: e.clientX, y: e.clientY, born: intro.born }; if (e.pointerType !== 'mouse') { place(e); hand.on = true; } });
  scene.addEventListener('pointerleave', () => { hand.on = false; });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') hand.on = false; });
  scene.addEventListener('pointercancel', () => { hand.on = false; hand.down = null; });
  addEventListener('keydown', hurry, { once: true });
  // A tap opens the next world where it lands. A drag only looks.
  scene.addEventListener('click', e => {
    const d = hand.down; hand.down = null; if (d?.born || (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12)) return;
    if (e.detail && !calm) { place(e); if (lens.r < 12) { lens.x = hand.x; lens.y = hand.y; lens.r = 12; } }
    openHere(!e.detail);
  });
} else { flat(); new ResizeObserver(() => intro.fit()).observe(stage); }
if (calm) $('#pause').hidden = true;

$('#pause').onclick = e => { paused = !paused; intro.still = paused; e.currentTarget.setAttribute('aria-label', paused ? 'Play' : 'Pause'); e.currentTarget.classList.toggle('on', paused); if (paused) { for (const s of Object.values(intro.films)) s.f.pause(); music.pause(); } else { last = performance.now(); if (soundBtn.getAttribute('aria-pressed') === 'true') music.play().catch(() => {}); wake(); } };

$('#copy').onclick = async e => {
  const b = e.currentTarget, a = $('#mail'); let ok = true;
  try { await navigator.clipboard.writeText(a.textContent); } catch { getSelection().selectAllChildren(a); try { ok = document.execCommand('copy'); } catch { ok = false; } }
  b.textContent = ok ? 'Copied' : 'Selected'; said.textContent = ok ? 'Email address copied' : 'Email address selected'; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = 'Copy'; }, 2200);
};

const music = $('#music'), soundBtn = $('#sound'); let fade = 0;
const swell = to => { clearInterval(fade); fade = setInterval(() => { const v = music.volume + Math.sign(to - music.volume) * .03; if (Math.abs(to - v) < .04) { music.volume = to; clearInterval(fade); if (!to) music.pause(); } else music.volume = clamp(v); }, 40); };
soundBtn.onclick = async () => { const start = soundBtn.getAttribute('aria-pressed') !== 'true'; soundBtn.setAttribute('aria-pressed', start); if (!start) return swell(0); try { music.volume = 0; await music.play(); swell(.6); } catch { soundBtn.setAttribute('aria-pressed', 'false'); } };
document.addEventListener('visibilitychange', () => { if (soundBtn.getAttribute('aria-pressed') === 'true' && !paused) document.hidden ? music.pause() : music.play().catch(() => {}); });

window.noor = { intro, lens, get state() { return state; }, get clock() { return clock; } };
}
