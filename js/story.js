// The island chapters: hero, brand, storyboard, themes, manga, campaign.
{
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const root = document.documentElement;
const phone = matchMedia('(max-width: 700px)');
const rgb = c => { const m = c.match(/[\d.]+/g).map(Number); return c.startsWith('color') ? m.slice(-3) : m.slice(0, 3).map(x => x / 255); };
const inView = (el, on, off = () => {}, threshold = .35) => { const o = new IntersectionObserver(es => { for (const e of es) (e.isIntersecting ? on : off)(e.target); }, { threshold }); o.observe(el); return o; };

/* ---------- The island ---------- */

const isle = new Isle($('#isle')), tabs = $$('#media button'), hero = $('#top');
let touched = false;
function look(open, over = -1) {
  isle.panels(open, over);
  tabs.forEach((b, i) => { b.setAttribute('aria-pressed', i === open); b.classList.toggle('near', i === over); });
  const pal = ['film', 'paper', 'ink', 'print'][Math.max(0, open)];
  if (hero.dataset.pal !== pal) { hero.dataset.pal = pal; wearHeader(); }
}
isle.onpanels = w => {
  const sum = w.reduce((a, b) => a + b, 0);
  tabs.forEach((b, i) => b.style.setProperty('--w', (w[i] / sum).toFixed(4)));
};
const gutters = () => { if (isle.gl) { isle.gutter = rgb(getComputedStyle(hero).backgroundColor); isle.run(); } };
hero.addEventListener('transitionrun', () => { const t0 = performance.now(), f = () => { gutters(); if (performance.now() - t0 < 800) requestAnimationFrame(f); }; f(); });

if (isle.gl) {
  isle.dark = root.dataset.time === 'night' || root.dataset.time === 'dusk';
  gutters();
  // The opening ends early, not abruptly, if the visitor does anything at all.
  const opening = root.classList.contains('opening'), opened = () => { root.classList.remove('opening'); try { sessionStorage.setItem('noor-opened', 1); } catch {} };
  if (opening) {
    const hurry = () => { isle.pace = 5; };
    for (const e of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(e, hurry, { once: true, passive: true });
    isle.onrise = opened; isle.onopen = () => { if (!touched) look(-1); };
  }
  isle.load(phone.matches, opening).then(() => { if (!touched && !isle.born) look(-1); }).catch(opened);
  const el = isle.el; let down = null;
  const at = e => { const r = el.getBoundingClientRect(); return isle.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect(); isle.aim = (e.clientX - r.left) / r.width * 2 - 1;
    if (isle.open >= 0 || (e.pointerType !== 'mouse' && !down)) return;
    const k = at(e); if (k !== isle.over) look(-1, k);
  });
  el.addEventListener('pointerleave', () => { if (isle.open < 0) look(-1); });
  el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; touched = true; });
  el.addEventListener('pointercancel', () => { down = null; if (isle.open < 0) look(-1); });
  el.addEventListener('pointerup', e => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8) { if (isle.open >= 0) look(-1, e.pointerType === 'mouse' ? at(e) : -1); else look(at(e)); }
    else if (isle.open < 0 && e.pointerType !== 'mouse') look(-1);
    down = null;
  });
} else { root.classList.remove('opening'); isle.el.classList.add('flat'); $('#media').hidden = true; }
tabs.forEach((b, i) => {
  b.addEventListener('click', () => { touched = true; look(isle.open === i ? -1 : i); });
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && isle.open < 0) look(-1, i); });
  b.addEventListener('pointerleave', () => { if (isle.open < 0) look(-1); });
});
// The film panel follows the time of day set anywhere on the page.
const timed = new MutationObserver(() => { const dark = root.dataset.time === 'night' || root.dataset.time === 'dusk'; if (isle.gl && dark !== isle.dark) isle.sky(dark); gutters(); });
timed.observe(root, { attributes: true, attributeFilter: ['data-time'] });

/* ---------- The header wears the colours of the section under it ---------- */

const bar = $('#bar'), rooms = $$('main > *');
function wearHeader() {
  let on = rooms[0];
  for (const s of rooms) if (s.getBoundingClientRect().top <= 32) on = s;
  if (on.dataset.pal) bar.dataset.pal = on.dataset.pal; else delete bar.dataset.pal;
}
addEventListener('scroll', wearHeader, { passive: true }); addEventListener('resize', wearHeader); wearHeader();
$('#menu').addEventListener('click', e => { if (e.target.closest('a')) $('#menu').hidePopover?.(); });

/* ---------- The logo ---------- */

// The logo film on a canvas: plays from the start whenever it comes into view, then holds.
function logoFilm(c, draw, rest = 0) {
  const g = c.getContext('2d'); let t = calm.matches ? 9 : 0, was = 0, on = false;
  const paint = () => draw(g, c.width, c.height, t);
  const tick = now => { if (!on) return; t += Math.min(.1, (now - was) / 1000); was = now; if (rest && t > NOOR.length + rest) t = 0; paint(); if (rest || t < NOOR.length + .1) requestAnimationFrame(tick); else on = false; };
  const go = from => { if (calm.matches) return; if (from !== undefined) t = from; if (on) return; on = true; was = performance.now(); requestAnimationFrame(tick); };
  const fit = new ResizeObserver(() => { const d = Math.min(devicePixelRatio || 1, 2); c.width = Math.round(c.clientWidth * d); c.height = Math.round(c.clientHeight * d); paint(); }); fit.observe(c);
  let played = false;
  inView(rest ? c : $(".brand-top"), () => { if (rest || !played) go(rest ? undefined : 0); played = true; }, () => { if (rest) on = false; }, .5);
  return go;
}
const again = logoFilm($('#markFilm'), (g, W, H, t) => {
  g.clearRect(0, 0, W, H); const top = parseFloat(getComputedStyle($('.brand-top')).paddingTop) * W / $('#markFilm').clientWidth, s = Math.min(W * .8 / 387, top * .62 / 100), n = top * .0038;   // the word sits above the text
  NOOR.frame(g, W, H, t, { ink: NOOR.ink, light: '#ffffff', glow: .9, from: { s: n, x: W / 2 - 50 * n, y: top * .56 - 50 * n }, to: { s, x: (W - 387 * s) / 2, y: (top - 100 * s) * .55 } });
});
$('#markAgain').addEventListener('click', () => again(0)); $('#markAgain').hidden = calm.matches;
const cinema = $('.p-cinema');
logoFilm($('#screenFilm'), (g, W, H, t) => {
  g.fillStyle = '#17110f'; g.fillRect(0, 0, W, H); const s = W * .68 / 387;
  NOOR.frame(g, W, H, t, { to: { s, x: (W - 387 * s) / 2, y: (H - 100 * s) / 2 } });
  cinema.style.setProperty('--off', (1 - clamp((t - NOOR.dawn) / .5)).toFixed(3));
}, 4);
const dune = $('#dune'); if (calm.matches) dune.controls = true; else inView(dune, () => { if (!dune.ended) dune.play().catch(() => {}); }, () => dune.pause(), .5);
const lamp = $('#lamp'), glow = on => { lamp.parentElement.classList.toggle('on', on); lamp.setAttribute('aria-pressed', on); lamp.textContent = on ? 'Turn the light off' : 'Turn the light on'; };
let switched = false;
lamp.addEventListener('click', () => { switched = true; glow(lamp.getAttribute('aria-pressed') !== 'true'); });
inView(lamp.parentElement, () => { if (!switched) setTimeout(() => { if (!switched) glow(true); switched = true; }, calm.matches ? 0 : 900); }, () => {}, .6);

/* ---------- Storyboard to film ---------- */

const player = $('#player'), pencil = $('.pencil', player), still = $('.still', player), reel = $('.reel', player), track = $('#track'), needle = $('.needle', track);
const DRAWN = 1.7, TURN = 1, RUN = 3.4, SHOT = DRAWN + TURN + RUN, ALL = SHOT * shotList.length;
const arrows = {
  in: '<path d="M14 12l22 13m-9-1 9 1-4-8M146 12l-22 13m9-1-9 1 4-8M14 78l22-13m-9 1 9-1-4 8M146 78l-22-13m9 1-9-1 4 8"/>',
  out: '<path d="M38 26L14 12m4 8-4-8 9 1M122 26l24-14m-4 8 4-8-9 1M38 64L14 78m4-8-4 8 9-1M122 64l24 14m-4-8 4 8-9-1"/>',
  right: '<path d="M34 74q46 7 92 0m-10-6 10 6-9 8"/>',
  follow: '<path d="M38 66q28-24 58-12t38-8m-11-1 11 1-4 10"/>',
  hold: '<path d="M56 26h-12v12M104 26h12v12M56 64h-12v-12M104 64h12v-12"/>'
};
const clips = [];
let clock = 0, playing = false, shot = -1, before = 0, wantPlay = !calm.matches;
track.insertAdjacentHTML('afterbegin', shotList.map((s, i) => `<button type="button" aria-label="Shot: ${s.alt}"><img src="assets/board/p${i + 1}.webp" width="1440" height="813" alt="" loading="lazy"><img src="assets/board/s${i + 1}.webp" width="960" height="542" alt="" loading="lazy"></button>`).join(''));
const thumbs = $$('button', track);
function clip(i) {
  if (clips[i]) return clips[i];
  const v = document.createElement('video');
  Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: `assets/board/s${i + 1}.mp4`, poster: `assets/board/s${i + 1}.webp` });
  v.setAttribute('aria-hidden', 'true'); v.hidden = true; reel.append(v); return clips[i] = v;
}
function frame() {
  const i = Math.min(shotList.length - 1, Math.floor(clock / SHOT)), t = clock - i * SHOT, s = shotList[i];
  if (i !== shot) {
    shot = i;
    pencil.src = `assets/board/p${i + 1}.webp`; still.src = `assets/board/s${i + 1}.webp`; still.alt = s.alt;
    clips.forEach((c, k) => { if (c && k !== i) { c.pause(); c.hidden = true; } });
    if (!calm.matches && wantPlay) { clip(i); clip((i + 1) % shotList.length); }
    $('.cam', player).innerHTML = arrows[s.move]; $('.camnote', player).textContent = s.note;
    $('#shotText').textContent = s.text;
    thumbs.forEach((b, k) => { b.setAttribute('aria-current', k === i); b.classList.toggle('done', k < i); });
  }
  const turn = ease(clamp((t - DRAWN) / TURN)), c = clips[i];
  player.style.setProperty('--turn', turn.toFixed(4));
  player.style.setProperty('--draw', clamp(t / .9).toFixed(3));
  if (c) {
    const live = t > DRAWN + .1;
    c.hidden = !live;
    if (live && playing && c.paused && !c.ended) { if (t < DRAWN + .4) c.currentTime = 0; c.play().catch(() => {}); }
    if (!playing && !c.paused) c.pause();
  }
  needle.style.setProperty('--at', clock / ALL);
  $('#tc').textContent = `${String(Math.floor(clock / 60)).padStart(2, '0')}:${String(Math.floor(clock % 60)).padStart(2, '0')}`;
}
function roll(now) {
  if (!playing) return;
  clock = (clock + Math.min(.1, (now - before) / 1000)) % ALL; before = now; frame(); requestAnimationFrame(roll);
}
function play(on) {
  if (playing === on) return;
  playing = on; $('#playPause').textContent = wantPlay ? 'Pause' : 'Play';
  if (on) { before = performance.now(); requestAnimationFrame(roll); } else frame();
}
const toggle = () => { wantPlay = !wantPlay; $('#playPause').textContent = wantPlay ? 'Pause' : 'Play'; if (wantPlay) { clip(shot); clip((shot + 1) % shotList.length); } play(wantPlay); };
$('#playPause').addEventListener('click', toggle); $('.screen-hit', player).addEventListener('click', toggle);
thumbs.forEach((b, i) => b.addEventListener('click', () => { clock = i * SHOT + (wantPlay ? 0 : DRAWN * .9); shot = -1; if (wantPlay) clip(i).currentTime = 0; frame(); }));
clock = DRAWN * .8; frame(); $('#playPause').textContent = wantPlay ? 'Pause' : 'Play';
inView($('#screen'), () => { if (wantPlay) play(true); }, () => play(false), .45);

/* ---------- One hall, four worlds ---------- */

const hall = new Stage($('#hall'), { depth: 'assets/depth/hall.webp', focus: [.5, .62], strength: .016 });
const themes = $('#themes'), world = $('#world');
let theme = 0, next = 0, busy = false, picked = false;
$('#themePick').innerHTML = themeList.map((t, i) => `<button type="button" role="radio" data-face="${t.id}" aria-checked="${!i}" tabindex="${i ? -1 : 0}">${t.name}</button>`).join('');
const names = $$('#themePick button');
const pieces = [['board', 'materials'], ['host', 'uniform'], ['table', 'welcome']];
function dress(t, instant) {
  themes.dataset.pal = t.id; wearHeader();
  $('.w-name h3').textContent = t.name; $('.w-name h3').dataset.face = t.id; $('.w-name p').textContent = t.text;
  $('.w-name .swatches').innerHTML = t.mats.map(([c, n]) => `<i style="--c:${c}"><span>${n}</span></i>`).join('');
  pieces.forEach(([p, what], k) => {
    const box = $(`.w-${p}`), old = $('img', box), img = new Image();
    if (instant) img.loading = 'lazy';   // later ones load at once: a lazy picture outside the page never loads
    img.src = `assets/themes/${t.id}-${p}.webp`; img.alt = `${t.name}, ${what}`;
    if (instant || calm.matches) { old.replaceWith(img); return; }
    img.className = 'enter'; img.style.animationDelay = `${120 + k * 130}ms`;
    img.decode().catch(() => {}).then(() => { box.append(img); setTimeout(() => { $$('img', box).slice(0, -1).forEach(x => x.remove()); img.classList.remove('enter'); }, 1100 + k * 130); });
  });
}
async function changeHall() {
  if (busy) return; busy = true;
  while (theme !== next) {
    const to = next, img = await picture(`assets/themes/${themeList[to].id}.webp`).catch(() => null); if (!img) break;
    if (!hall.gl || !hall.ready) { $('img', hall.el).src = img.src; theme = to; continue; }
    hall.set('B', img, true); hall.u.wipe = 1;
    if (!calm.matches) await new Promise(done => {
      const t0 = performance.now(); hall.animate = () => { const t = clamp((performance.now() - t0) / 1400); hall.u.mixing = t; if (t < 1) return true; hall.animate = null; done(); return false; };
      hall.touch(); setTimeout(done, 1900);
    });
    hall.animate = null; hall.set('A', img, true); hall.u.mixing = 0; hall.draw(); theme = to;
  }
  busy = false;
}
function wear(i, focus) {
  if (i === next) return; next = i;
  names.forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; });
  if (focus) names[i].focus({ preventScroll: true });
  dress(themeList[i]); changeHall();
}
names.forEach((b, i) => { b.addEventListener('click', () => { picked = true; wear(i); }); b.addEventListener('pointerenter', () => { new Image().src = `assets/themes/${themeList[i].id}.webp`; }, { once: true }); });
$('#themePick').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); picked = true; wear((next + d + 4) % 4, true); } });
hall.started.then(async ok => { if (ok) { hall.set('A', await picture('assets/themes/tide.webp'), true); hall.draw(); } });
dress(themeList[0], true);
// The themes take one turn by themselves, then wait for a choice.
let parade = 0, turns = 0;
inView($('#hall'), () => { if (calm.matches || picked) return; clearInterval(parade); parade = setInterval(() => { if (picked || turns >= 4) { clearInterval(parade); return; } turns++; wear((next + 1) % 4); }, 4600); }, () => clearInterval(parade), .5);

/* ---------- The manga ---------- */

const book = $('#book');
const says = ([kind, text, x, y, w]) => `<p class="talk ${kind}" style="left:${x}%;${kind === 'box' && y > 69 ? 'bottom:3%' : `top:${y}%`};width:${w}%">${text}</p>`;
const sounds = ([text, x, y, size, turn, c, v]) => `<b class="sfx${v ? ' v' : ''}" lang="ja" aria-hidden="true" style="left:${x}%;top:${y}%;font-size:${size}cqw;--turn:${turn}deg;color:${c}">${text}</b>`;
const page = (p, n) => {
  if (p.cover) return `<div class="page cover"><img src="assets/manga/cover.webp" width="1100" height="1650" alt="Cover: Mira stands on the prow of a canoe holding a giant pencil like a mast, a great wave behind her." loading="lazy"><h3>Tide House</h3><b lang="ja" aria-hidden="true">波の家</b><small>Mira and the bird, part one</small></div>`;
  if (p.end) return `<div class="page end"><b lang="ja" aria-hidden="true">終</b><p>The end, until high tide.</p></div>`;
  return `<div class="page${p.spread ? ' spread ' + p.spread : ''}">${p.panels.map(q => `<div class="panel ${q.cut ? 'cut-' + q.cut : ''}" style="left:${q.at[0]}%;top:${q.at[1]}%;width:${q.at[2]}%;height:${q.at[3]}%"><img src="assets/manga/${q.img}.webp" alt="${q.alt}" loading="lazy" style="object-position:${q.pos || '50% 50%'}">${(q.sfx || []).map(sounds).join('')}${(q.talk || []).map(says).join('')}</div>`).join('')}${p.spread ? '' : `<i class="folio">${n}</i>`}</div>`;
};
// Leaves: each sheet has a front (seen on the left) and a back (seen on the right once turned).
const leaves = [];
for (let i = 0; i < mangaPages.length; i += 2) leaves.push([i, i + 1].filter(k => mangaPages[k]));
book.innerHTML = leaves.map(([f, b], s) => `<div class="leaf" data-leaf="${s}"><div class="side front">${page(mangaPages[f], f)}</div><div class="side back">${b === undefined ? '' : page(mangaPages[b], b)}</div></div>`).join('') + '<i class="spine" aria-hidden="true"></i>';
const sheets = $$('.leaf', book), last = leaves.length - (mangaPages.length % 2);
let turned = 0;
const flat = () => phone.matches;
function lay() {
  sheets.forEach((l, i) => {
    const over = i < turned;
    l.style.setProperty('--p', +over); l.style.zIndex = over ? i + 1 : 50 - i;
    l.classList.toggle('over', over);
    const away = Math.abs(i - turned + .5) > 1.6;
    l.classList.toggle('away', away);
    $('.front', l).inert = !flat() && i !== turned; $('.back', l).inert = !flat() && i !== turned - 1;
  });
  book.classList.toggle('closed', turned === 0); book.classList.toggle('shut', turned === sheets.length);
  tell();
}
function tell() {
  const n = mangaPages.length - 1;
  if (flat()) { const k = Math.round(Math.abs(book.scrollLeft) / book.clientWidth); $('#pageAt').textContent = k ? `Page ${k} of ${n}` : 'Swipe right to read'; $('#pageBack').disabled = !k; $('#pageNext').disabled = k >= n; return; }
  $('#pageAt').textContent = turned === 0 ? 'Cover' : `Pages ${turned * 2 - 1} and ${turned * 2}`;
  $('#pageBack').disabled = !turned; $('#pageNext').disabled = turned >= last;
}
function leafTo(k) {
  if (flat()) { const at = Math.round(Math.abs(book.scrollLeft) / book.clientWidth) + Math.sign(k - turned); book.scrollTo({ left: -at * book.clientWidth, behavior: calm.matches ? 'auto' : 'smooth' }); return; }
  k = clamp(k, 0, last); if (k === turned) return;
  const mover = sheets[k > turned ? k - 1 : k];
  mover.classList.add('moving'); setTimeout(() => mover.classList.remove('moving'), 1000);
  turned = k; book.dataset.read = ''; lay();
}
$('#pageNext').addEventListener('click', () => leafTo(turned + 1)); $('#pageBack').addEventListener('click', () => leafTo(turned - 1));
book.addEventListener('keydown', e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); leafTo(turned + d); } });
book.addEventListener('scroll', tell, { passive: true });
{ // Drag a page over, or click the half you want to turn.
  let g = null;
  book.addEventListener('pointerdown', e => {
    if (flat() || e.button) return;
    const r = book.getBoundingClientRect(), left = turned === 0 || e.clientX < r.left + r.width / 2, i = left ? turned : turned - 1;
    if (left ? turned >= last : turned < 1) return;
    g = { x: e.clientX, left, i, w: r.width, moved: false };
  });
  addEventListener('pointermove', e => {
    if (!g) return; const d = (e.clientX - g.x) / g.w; if (!g.moved && Math.abs(d) < .01) return;
    if (!g.moved) { g.moved = true; sheets[g.i].classList.add('held', 'moving'); sheets[g.i].classList.remove('away'); [g.i - 1, g.i + 1].forEach(k => sheets[k]?.classList.remove('away')); book.classList.remove('closed'); }
    g.p = clamp(g.left ? d : 1 + d); sheets[g.i].style.setProperty('--p', g.p);
  });
  const drop = e => {
    if (!g) return; const s = sheets[g.i], h = g; g = null;
    if (!h.moved) { if (e.type === 'pointerup' && book.contains(e.target)) leafTo(turned + (h.left ? 1 : -1)); return; }
    s.classList.remove('held'); setTimeout(() => s.classList.remove('moving'), 1000);
    turned = h.p > (h.left ? .22 : .78) ? h.i + 1 : h.i; lay();
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
}
phone.addEventListener('change', lay); lay();
// The cover opens itself once, so nobody has to guess.
const opener = inView(book, () => { opener.disconnect(); if (!flat() && !calm.matches) setTimeout(() => { if (turned === 0 && !('read' in book.dataset)) leafTo(1); }, 1500); }, () => {}, .7);

/* ---------- The campaign ---------- */

const bench = $('#bench'), advert = $('#advert'), corner = $('#corner');
$('#formats').innerHTML = adFormats.map(([n]) => `<button type="button" aria-pressed="false">${n}</button>`).join('');
const chips = $$('#formats button');
let size = [0, 0], format = -1, handled = false, resting = 0;
const room = () => [bench.clientWidth, bench.clientHeight];
const box = r => { const [W, H] = room(); return W / H > r ? [H * r, H] : [W, W / r]; };
function cutTo(w, h, slide) {
  const [W, H] = room(); size = [clamp(w, 150, W), clamp(h, 120, H)];
  advert.classList.toggle('slide', !!slide); advert.style.width = size[0] + 'px'; advert.style.height = size[1] + 'px';
  const r = size[0] / size[1]; let near = 0; adFormats.forEach(([, q], i) => { if (Math.abs(Math.log(q / r)) < Math.abs(Math.log(adFormats[near][1] / r))) near = i; });
  format = near; chips.forEach((b, i) => b.setAttribute('aria-pressed', i === near));
}
const shape = i => cutTo(...box(adFormats[i][1]), true);
chips.forEach((b, i) => b.addEventListener('click', () => { handled = true; shape(i); }));
corner.addEventListener('pointerdown', e => {
  handled = true; e.preventDefault(); corner.focus({ preventScroll: true }); corner.setPointerCapture(e.pointerId);
  const from = [e.clientX, e.clientY, ...size];
  const move = m => cutTo(from[2] + (m.clientX - from[0]) * 2, from[3] + (m.clientY - from[1]) * 2);
  const up = () => { corner.removeEventListener('pointermove', move); corner.removeEventListener('pointerup', up); corner.removeEventListener('pointercancel', up); };
  corner.addEventListener('pointermove', move); corner.addEventListener('pointerup', up); corner.addEventListener('pointercancel', up);
});
corner.addEventListener('keydown', e => { const d = { ArrowRight: [40, 0], ArrowLeft: [-40, 0], ArrowDown: [0, 40], ArrowUp: [0, -40] }[e.key]; if (d) { e.preventDefault(); handled = true; cutTo(size[0] + d[0], size[1] + d[1], true); } });
const benched = new ResizeObserver(() => { if (format < 0) format = bench.clientWidth / bench.clientHeight < 1.2 ? 2 : 1; cutTo(...box(adFormats[format][1])); }); benched.observe(bench);
inView(bench, () => { if (calm.matches || handled) return; clearInterval(resting); let k = 1; resting = setInterval(() => { if (handled || k > 5) { clearInterval(resting); return; } shape([1, 2, 3, 4, 0, 1][k++]); }, 1900); }, () => clearInterval(resting), .6);

$('#phones').innerHTML = reelList.map(([id, line, alt]) => `<figure class="reel-${id}"><video src="assets/campaign/${id}.mp4" poster="assets/campaign/${id}.jpg" muted loop playsinline preload="none" aria-label="${alt}"></video><figcaption>${line}</figcaption></figure>`).join('');
$$('#phones video').forEach(v => { if (calm.matches) v.controls = true; else inView(v, () => v.play().catch(() => { v.controls = true; }), () => v.pause()); });
const lastNight = $('#lastNight'); lastNight.src = 'assets/isle/night.mp4';
if (!calm.matches) inView(lastNight, () => lastNight.play().catch(() => {}), () => lastNight.pause(), .1);
}
