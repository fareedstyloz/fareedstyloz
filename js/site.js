{
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const rem = (a, b, x) => clamp((x - a) / (b - a));
const still = id => `assets/work/${id}.webp`;
const small = id => `assets/work/${id}-s.webp`;

/* ---------- The sun ---------- */

const times = [
  { id: 'day', at: 16 * 60 + 10, name: 'Day', ink: [.07, .05, .20], glow: 0 },
  { id: 'sunset', at: 17 * 60 + 30, name: 'Sunset', ink: [1, .96, .90], glow: .06 },
  { id: 'dusk', at: 18 * 60 + 5, name: 'Dusk, my original render', ink: [1, .98, .95], glow: .22 },
  { id: 'night', at: 23 * 60, name: 'Night', ink: [1, .93, .82], glow: .75 }
];
const FRAMES = 60;
const phone = matchMedia('(max-width: 700px)').matches;
const room = new Stage($('#room'), { depth: 'assets/depth/sol-living.webp', focus: [phone ? .27 : .5, .42], strength: .022 });
const time = $('#time'), knob = $('#knob'), clock = $('#clock'), sun = $('#sun');
let p = root.dataset.time === 'night' ? 3 : 0;   // 0 day, 1 sunset, 2 dusk, 3 night
let sweep = null, settle = 0, rest = 0, sharpFor = -1, sky = '';

const between = (key, q) => {
  const i = Math.min(2, Math.floor(q)), f = q - i, a = times[i][key], b = times[i + 1][key];
  return Array.isArray(a) ? a.map((x, k) => x + (b[k] - x) * f) : a + (b - a) * f;
};
const hour = q => { const m = Math.round(between('at', q) / 5) * 5; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
// The sun sinks below the horizon after sunset, then the moon comes up.
const height = q => q < 1.6 ? 4 + 32 * Math.sin(q / 1.6 * Math.PI / 2) ** 2 : 36 - 24 * Math.sin((q - 1.6) / 1.4 * Math.PI / 2);

$('#arc').setAttribute('d', 'M' + Array.from({ length: 61 }, (_, i) => `${i / 60 * 100} ${height(i / 20).toFixed(2)}`).join('L'));

function setTime(q) {
  p = clamp(q, 0, 3);
  const now = times[Math.round(p)];
  if (root.dataset.time !== now.id) root.dataset.time = now.id;
  if (sky !== hour(p)) { sky = hour(p); if (room.ready && room.u.text) letter(); }
  if (room.el.classList.contains('flat')) $('.for-day').src = `assets/hero/${now.id}.webp`;
  sun.style.setProperty('--x', p / 3);
  sun.style.setProperty('--y', height(p) / 40);
  root.style.setProperty('--moon', rem(1.35, 1.75, p));
  time.value = Math.round(p * 100);
  time.setAttribute('aria-valuetext', `${hour(p)}, ${now.name}`);
  $('output', knob).textContent = hour(p);
  $('span', clock).textContent = hour(p);
  const next = times[(Math.round(p) + 1) % 4];
  clock.setAttribute('aria-label', `Time on this page ${hour(p)}. Change to ${next.name.split(',')[0].toLowerCase()}.`);
  $$('.stops button').forEach((b, i) => b.setAttribute('aria-pressed', Math.abs(p - i) < .06));
  room.u.ink = between('ink', p);
  room.u.glow = between('glow', p);
  settle = 0;
  room.touch();
}

// Time-lapse frames arrive coarse first, then fill in. Neighbours are blended,
// so the light is smooth even before every frame is here.
const shots = new Map(), bitmaps = new Map(), pinned = new Set();
const file = i => `assets/hero/f${String(i).padStart(2, '0')}.webp`;
const unit = phone ? 2 : 1;                      // phones use every second frame, at a smaller size
const size = phone ? { resizeWidth: 1120, resizeHeight: 630, resizeQuality: 'high' } : {};
async function shot(i) {
  if (bitmaps.has(i)) { const b = bitmaps.get(i); bitmaps.delete(i); bitmaps.set(i, b); return; }
  if (shots.get(i)?.busy || !shots.has(i)) return;
  const s = shots.get(i); s.busy = true;
  try { bitmaps.set(i, await createImageBitmap(s.img, size)); } catch { shots.delete(i); }
  s.busy = false;
  if (bitmaps.size > pinned.size + 18) for (const [k, b] of bitmaps) if (!pinned.has(k) && Math.abs(k - p * 20) > 6) { bitmaps.delete(k); if (room.tex.A.src !== b && room.tex.B.src !== b) b.close(); break; }
  room.touch();
}
async function fetchFrames() {
  const order = [];
  for (const every of [20, 10, 4, 2, 1]) for (let i = 0; i <= FRAMES; i += every) if (i % unit === 0 && !order.includes(i)) order.push(i);
  const start = Math.round(p * 20);
  order.sort((a, b) => (a % 10 === 0 ? 0 : 1) - (b % 10 === 0 ? 0 : 1) || (a % 10 === 0 ? Math.abs(a - start) - Math.abs(b - start) : 0));
  let next = 0;
  const load = async () => {
    while (next < order.length) {
      const i = order[next++];
      try { shots.set(i, { img: await picture(file(i)) }); } catch { continue; }
      if (i % 10 === 0) { pinned.add(i); await shot(i); }
    }
  };
  await Promise.all(Array.from({ length: 6 }, load));
}

const stills = {};
room.animate = () => {
  let busy = false;
  if (sweep) busy = sweep() || busy;
  const f = p * 20;
  for (const i of [Math.floor(f / unit) * unit, Math.ceil(f / unit) * unit]) shot(i);
  let lo = -1, hi = 99;
  for (const i of bitmaps.keys()) { if (i <= f && i > lo) lo = i; if (i >= f && i < hi) hi = i; }
  if (lo < 0) lo = hi; if (hi > 60) hi = lo;
  if (lo >= 0 && lo <= 60) {
    room.set('A', bitmaps.get(lo)); room.set('B', bitmaps.get(hi));
    room.u.mixing = hi === lo ? 0 : (f - lo) / (hi - lo);
  }
  // When the sun rests on a stop, fade up the full-size still.
  const k = Math.round(p), onStop = Math.abs(p - k) < .004;
  if (onStop && !sweep && !phone) {
    if (!stills[k]) stills[k] = picture(`assets/hero/${times[k].id}.webp`).then(img => { stills[k].img = img; room.touch(); }).catch(() => {});
    if (stills[k].img) {
      if (sharpFor !== k) { room.set('S', stills[k].img, true); sharpFor = k; rest = 0; }
      if (rest < 1) { rest = Math.min(1, rest + .05); busy = true; }
    }
  } else if (rest > 0) { rest = onStop ? rest : Math.max(0, rest - .2); busy = true; }
  if (sharpFor !== k && rest > 0) rest = 0;
  room.u.sharp = rest;
  return busy;
};

function travel(to, ms, then) {
  const from = p, t0 = performance.now();
  if (calm.matches) { setTime(to); then?.(); return; }
  sweep = () => {
    const t = clamp((performance.now() - t0) / ms);
    setTime(from + (to - from) * ease(t));
    if (t >= 1) { sweep = null; then?.(); return !!sweep; }
    return true;
  };
  room.touch();
  // The room only draws while it is on screen; the page keeps the time moving when it is not.
  const mine = sweep, go = () => { if (sweep !== mine) return; if (!room.ready || !room.seen) sweep(); requestAnimationFrame(go); }; go();
}
const stopSweep = () => { sweep = null; };

time.addEventListener('input', () => { stopSweep(); setTime(time.value / 100); });
time.addEventListener('change', () => { const k = Math.round(p); if (Math.abs(p - k) < .12) travel(k, 300); });
time.addEventListener('keydown', e => {
  const step = { ArrowRight: .1, ArrowUp: .1, ArrowLeft: -.1, ArrowDown: -.1, PageUp: 1, PageDown: -1 }[e.key];
  if (step) { e.preventDefault(); stopSweep(); setTime(Math.round((p + step) * 10) / 10); }
});
$$('.stops button').forEach((b, i) => b.addEventListener('click', () => travel(i, 500 + 700 * Math.abs(p - i))));
clock.addEventListener('click', () => { const k = (Math.round(p) + 1) % 4; travel(k, k ? 900 : 1500); });

// Dragging anywhere on the room moves the sun as well.
{
  const el = $('#room'); let from = null;
  el.addEventListener('pointerdown', e => { if (e.button) return; from = [e.clientX, p, false]; });
  addEventListener('pointermove', e => {
    if (!from) return;
    const dx = e.clientX - from[0];
    if (!from[2] && Math.abs(dx) < 6) return;
    if (!from[2]) { from[2] = true; from[0] = e.clientX; stopSweep(); el.setPointerCapture?.(e.pointerId); el.classList.add('dragging'); return; }
    setTime(from[1] + dx / Math.min(innerWidth * .8, 1100) * 3);
  });
  const end = () => { if (from?.[2]) { const k = Math.round(p); if (Math.abs(p - k) < .12) travel(k, 300); } from = null; el.classList.remove('dragging'); };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
}

// Follow the viewer's theme if it changes while the page is open.
const themed = new MutationObserver(() => { const t = root.dataset.theme; if (t) travel(t === 'dark' ? 3 : 0, 900); });
themed.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

// The time is drawn flat, and the shader stands it in the room behind the furniture.
const sheet = document.createElement('canvas'), haze = document.createElement('canvas'), mid = document.createElement('canvas');
function letter() {
  const W = sheet.width = Math.round(room.canvas.width * .7), H = sheet.height = Math.round(room.canvas.height * .7), c = sheet.getContext('2d');
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff';
  const [, sy, , oy] = room.cover, dpr = W / room.w, tall = W / H < .95;
  const top = Math.max((.135 - oy) / sy * H, 76 * dpr), low = (.645 - oy) / sy * H;
  c.font = '300 400px "Smooch Sans"'; c.fontVariantCaps = 'normal'; c.textBaseline = 'alphabetic';
  const b = c.measureText('00:00'), wide = b.width, high = b.actualBoundingBoxAscent;
  const k = Math.min(W * (tall ? .9 : .8) / wide, (low - top) / high);
  // Every digit sits in its own fixed column, so the clock does not jump about.
  c.setTransform(k, 0, 0, k, (W - wide * k) / 2, top + high * k); c.textAlign = 'center';
  const zero = c.measureText('0').width, colon = c.measureText(':').width; let x = 0;
  for (const ch of sky || hour(p)) { const w = ch === ':' ? colon : zero; c.fillText(ch, x + w / 2, 0); x += w; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.textAlign = 'left';
  // A soft copy for the light the numbers throw on the room at night.
  mid.width = 96; mid.height = Math.round(96 * H / W); haze.width = W >> 2; haze.height = H >> 2;
  const m = mid.getContext('2d'), h = haze.getContext('2d');
  m.imageSmoothingQuality = h.imageSmoothingQuality = 'high';
  m.drawImage(sheet, 0, 0, mid.width, mid.height);
  m.globalAlpha = .28; m.globalCompositeOperation = 'lighten';
  for (let r = 1; r < 5; r++) for (const [x, y] of [[r, 0], [-r, 0], [0, r], [0, -r]]) m.drawImage(mid, x, y);
  h.drawImage(mid, 0, 0, haze.width, haze.height);
  room.set('T', sheet); room.set('G', haze);
}

room.started.then(async ok => {
  if (!ok) { room.el.classList.add('flat'); setTime(p); return; }
  const [mask] = await Promise.all([picture('assets/depth/sol-mask.webp'), document.fonts.load('300 100px "Smooch Sans"')]);
  room.set('M', mask);
  room.u.text = 1;
  room.hooks.push(letter);
  const frames = fetchFrames();
  const wait = setInterval(() => { if (room.ready) { clearInterval(wait); letter(); room.touch(); } else room.touch(); }, 60);
  await frames;
  // Once, when the room is in view: let the sun run by itself, then hand it over.
  if (calm.matches || touched) return;
  const show = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return; show.disconnect(); if (touched) return;
    if (p < .01) travel(3, 5200, () => setTimeout(() => { if (!touched) travel(1, 2600); }, 500));
    else if (p > 2.99) travel(1, 3800, () => setTimeout(() => { if (!touched) travel(2, 1600); }, 500));
  }, { threshold: .6 });
  show.observe(room.el);
});
let touched = false;
for (const el of [$('#rooms'), clock]) for (const ev of ['pointerdown', 'keydown']) el.addEventListener(ev, () => { touched = true; }, true);
setTime(p);

/* ---------- One room, twelve briefs ---------- */

const board = new Stage($('#briefs'), { depth: 'assets/depth/villa-living.webp', focus: [.62, .5], strength: .016 });
const plate = id => `assets/briefs/${id}.webp`;
let chosen = 0, wanted = 0, rolling = false;

$('#picker').innerHTML = briefs.map((b, i) => `<button type="button" role="radio" aria-checked="${!i}" tabindex="${i ? -1 : 0}"><img src="assets/briefs/${b.id}-s.webp" width="360" height="203" alt="" loading="lazy"><span>${b.name}</span></button>`).join('');
const cards = $$('#picker button');

function describe(i) {
  const b = briefs[i];
  $('#briefName').textContent = b.name;
  $('#briefText').textContent = (i ? 'The brief I gave AI: ' : '') + b.text;
  $('#swatches').innerHTML = b.colours.map(c => `<i style="background:${c}"></i>`).join('');
  cards.forEach((c, k) => { c.setAttribute('aria-checked', k === i); c.tabIndex = k === i ? 0 : -1; });
  $('#hold').hidden = !i;
}
async function roll() {
  if (rolling) return;
  rolling = true;
  while (chosen !== wanted) {
    const to = wanted, img = await picture(plate(briefs[to].id)).catch(() => null);
    if (!img) break;
    if (!board.gl || !board.ready) { $('img', board.el).src = img.src; chosen = to; continue; }
    board.set('B', img, true); board.u.wipe = 1;
    if (!calm.matches) await new Promise(done => {
      const t0 = performance.now(), ms = 1500;
      board.animate = () => {
        const t = clamp((performance.now() - t0) / ms);
        board.u.mixing = t;
        if (t < 1) return true;
        board.animate = null; done(); return false;
      };
      board.touch();
      setTimeout(done, ms + 400);
    });
    board.animate = null;
    board.set('A', img, true); board.u.mixing = 0; board.draw();
    chosen = to;
  }
  rolling = false;
}
function choose(i, focus) { wanted = i; describe(i); $('#hold').setAttribute('aria-pressed', false); $('#hold').textContent = 'Show my original'; shownOriginal = false; roll(); if (focus) { cards[i].focus({ preventScroll: true }); } const c = cards[i], box = $('#picker'); box.scrollTo({ left: c.offsetLeft - box.clientWidth / 2 + c.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); }
let shownOriginal = false, last = 0;
cards.forEach((c, i) => {
  c.addEventListener('click', () => { briefTouched = true; choose(i); });
  c.addEventListener('pointerenter', () => { new Image().src = plate(briefs[i].id); }, { once: true });
});
$('#picker').addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (d) { e.preventDefault(); briefTouched = true; choose((wanted + d + briefs.length) % briefs.length, true); }
});
$('#hold').addEventListener('click', () => {
  shownOriginal = !shownOriginal;
  $('#hold').setAttribute('aria-pressed', shownOriginal);
  $('#hold').textContent = shownOriginal ? `Back to ${briefs[last = wanted].name}` : 'Show my original';
  wanted = shownOriginal ? 0 : last; roll();
});
let briefTouched = false;
board.started.then(async ok => {
  if (!ok) return;
  board.set('A', await picture(plate('original')), true); board.draw();
});
describe(0);
// The first change plays by itself, when the room is properly in view.
const firstBrief = new IntersectionObserver(([e]) => { if (e.isIntersecting) { firstBrief.disconnect(); setTimeout(() => { if (!briefTouched) choose(1); }, 900); } }, { threshold: .7 });
if (!calm.matches) firstBrief.observe($('#briefs'));

/* ---------- From line to light ---------- */

const hall = new Stage($('#lineStage'), { depth: 'assets/depth/villa-stair.webp', focus: [.44, .5], strength: .014 });
const steps = $$('#steps button'), line = $('#line');
let sheets = null, stageNow = 0;
function follow() {
  const r = line.getBoundingClientRect(), run = r.height - innerHeight;
  const q = rem(.04, .9, -r.top / run) * 3, i = Math.min(2, Math.floor(q)), f = rem(.3, .92, q - i);
  stageNow = i + f;
  const near = Math.round(stageNow);
  steps.forEach((b, k) => b.setAttribute('aria-pressed', k === near));
  if (!sheets) return;
  hall.set('A', sheets[i], true); hall.set('B', sheets[i + 1], true);
  hall.u.wipe = 1; hall.u.mixing = f; hall.touch();
}
hall.started.then(async ok => {
  if (!ok) return;
  sheets = await Promise.all(['sketch', 'wire', 'clay', 'render'].map(n => picture(`assets/line/${n}.webp`)));
  follow();
});
addEventListener('scroll', () => { if (hall.seen) follow(); }, { passive: true });
steps.forEach((b, k) => b.addEventListener('click', () => {
  const top = line.getBoundingClientRect().top + scrollY, run = line.offsetHeight - innerHeight;
  scrollTo({ top: top + run * (k === 3 ? .97 : .04 + .86 * (k / 3) + .02), behavior: calm.matches ? 'auto' : 'smooth' });
}));
follow();

/* ---------- Sideways strips ---------- */

function strip(el) {
  const nav = document.createElement('div');
  nav.className = 'strip-nav';
  nav.innerHTML = '<button type="button" class="pill" aria-label="Scroll back">Back</button><button type="button" class="pill" aria-label="Scroll on">More</button>';
  el.after(nav);
  const [back, on] = nav.children;
  const go = d => el.scrollBy({ left: d * el.clientWidth * .8, behavior: calm.matches ? 'auto' : 'smooth' });
  back.onclick = () => go(-1); on.onclick = () => go(1);
  el.addEventListener('keydown', e => { if (e.target === el && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1); } });
  const ends = () => { back.disabled = el.scrollLeft < 4; on.disabled = el.scrollLeft > el.scrollWidth - el.clientWidth - 4; nav.hidden = el.scrollWidth <= el.clientWidth + 4; };
  el.addEventListener('scroll', ends, { passive: true });
  const sized = new ResizeObserver(ends); sized.observe(el); ends();
}

$('#films').innerHTML = films.map(f => `<figure style="--r:${f.r}"><video src="assets/films/${f.id}.mp4" poster="assets/films/${f.id}.jpg" muted loop playsinline preload="none" aria-label="${f.name}"></video><figcaption>${f.name}</figcaption></figure>`).join('');
strip($('#films'));
const reel = new IntersectionObserver(es => { for (const e of es) { if (e.isIntersecting) e.target.play().catch(() => { e.target.controls = true; }); else e.target.pause(); } }, { threshold: .35 });
$$('#films video').forEach(v => { if (calm.matches) v.controls = true; else reel.observe(v); });

/* ---------- The depth lens ---------- */

const cafe = new Stage($('#lens'), { depth: 'assets/depth/cafe-room.webp', focus: [.42, .5], strength: .018 });
cafe.u.lens = [.5, .42, .33];
let lensAim = [.5, .42, .33];
cafe.started.then(async ok => { if (!ok) return; cafe.set('A', await picture(still('cafe-room')), true); cafe.draw(); });
cafe.animate = () => {
  let busy = false;
  lensAim.forEach((a, k) => { const d = a - cafe.u.lens[k]; if (Math.abs(d) > .001) { cafe.u.lens[k] += d * .16; busy = true; } });
  return busy;
};
$('#lens').addEventListener('pointermove', e => { const r = cafe.el.getBoundingClientRect(); lensAim[0] = (e.clientX - r.left) / r.width; lensAim[1] = (e.clientY - r.top) / r.height; cafe.touch(); });
$('#lensAll').addEventListener('click', e => {
  const all = e.target.getAttribute('aria-pressed') !== 'true';
  e.target.setAttribute('aria-pressed', all); e.target.textContent = all ? 'Back to the lens' : 'Show the whole depth map';
  lensAim[2] = all ? 2.4 : .33; cafe.touch();
});

/* ---------- Renders ---------- */

const sets = [...projects, ...more];
const tile = (v, s, k) => `<button type="button" class="tile" style="--r:${v.r}" data-set="${s}" data-view="${k}"><img src="${small(v.id)}" width="${Math.round(v.r >= 1 ? 960 : 960 * v.r)}" height="${Math.round(v.r >= 1 ? 960 / v.r : 960)}" alt="${v.alt}" loading="lazy"></button>`;
$('#projects').innerHTML = projects.map((q, s) => {
  const k = q.views.findIndex(v => v.id === q.lead), v = q.views[k];
  return `<article class="project">
    <div class="stage lead" data-lead="${q.lead}"><img src="${still(q.lead)}" width="2000" height="${Math.round(2000 / v.r)}" alt="${v.alt}" loading="lazy">${q.lead === 'regis-aerial' ? '' : '<canvas aria-hidden="true"></canvas>'}
      <button type="button" class="open" data-set="${s}" data-view="${k}" aria-label="Open ${q.name} large"></button></div>
    <div class="band project-text"><h3>${q.name}</h3><p>${q.text}</p><p class="count">${q.views.length} images</p></div>
    <div class="strip" tabindex="0" role="region" aria-label="${q.name} images">${q.views.map((w, i) => i === k ? '' : tile(w, s, i)).join('')}</div>
  </article>`;
}).join('');
$('#more').innerHTML = more.map((q, m) => {
  const s = projects.length + m;
  return `<article>${tile(q.views[0], s, 0)}<h3>${q.name}</h3><p>${q.text}</p><button type="button" class="pill" data-set="${s}" data-view="0">See ${q.views.length} images</button></article>`;
}).join('');
$$('#projects .strip').forEach(strip);
$$('.lead canvas').forEach(c => {
  const id = c.parentElement.dataset.lead;
  const s = new Stage(c.parentElement, { depth: `assets/depth/${id}.webp`, focus: [.5, id === 'sol-aerial' ? .12 : .6], strength: .02 });
  s.started.then(async ok => { if (ok) { s.set('A', await picture(still(id)), true); s.draw(); } });
});

/* ---------- Viewer ---------- */

const viewer = $('#viewer'); let open = [0, 0], opener = null;
function show(s, k) {
  const set = sets[s], n = set.views.length; k = (k + n) % n; open = [s, k];
  const v = set.views[k], img = $('img', viewer);
  img.src = small(v.id); img.alt = v.alt;
  picture(still(v.id)).then(big => { if (open[0] === s && open[1] === k) img.src = big.src; }).catch(() => {});
  $('#viewerText').textContent = `${v.alt}. ${set.name}, ${k + 1} of ${n}`;
  if (n > 1) new Image().src = still(set.views[(k + 1) % n].id);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-set]');
  if (b) { opener = b; show(+b.dataset.set, +b.dataset.view); viewer.showModal(); }
});
viewer.addEventListener('click', e => {
  const go = e.target.dataset.go;
  if (go) show(open[0], open[1] + +go);
  else if (e.target === viewer || 'close' in e.target.dataset) viewer.close();
});
viewer.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); show(open[0], open[1] + d); } });
viewer.addEventListener('close', () => opener?.focus({ preventScroll: true }));
{
  let x0 = null;
  viewer.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  viewer.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(open[0], open[1] + (dx < 0 ? 1 : -1)); x0 = null; });
}

$('#copy').addEventListener('click', async e => {
  const b = e.target;
  try { await navigator.clipboard.writeText('fareedstyloz1@gmail.com'); b.textContent = 'Copied'; }
  catch { getSelection().selectAllChildren($('.mail a')); b.textContent = 'Selected, press copy'; }
  setTimeout(() => { b.textContent = 'Copy address'; }, 2400);
});
}
