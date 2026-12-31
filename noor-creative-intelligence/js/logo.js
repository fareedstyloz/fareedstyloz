// The Noor logo. One stroke, one light: every letter is the same thick line bent on a
// 100-unit square, and the second o is the light itself. Turn the n over and it is ن,
// the first letter of نور, with the light as its dot.
const NOOR = { width: 387, light: '#ffb000', ink: '#16120f' };
{
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const out = t => 1 - (1 - t) ** 3;
const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const span = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const Q = Math.PI * 18;   // a quarter turn of the centre line

// Centre lines. Stroked 28 wide with flat ends they give the exact letters; k is how much is drawn.
function arch(c, x, k) {   // from the crown, down both sides
  if (k <= 0) return;
  const d = (Q + 50) * k, a = Math.min(Math.PI / 2, d / 36), leg = 50 + Math.max(0, d - Q);
  c.beginPath(); if (d > Q) c.moveTo(x + 14, leg);
  c.arc(x + 50, 50, 36, -Math.PI / 2 - a, -Math.PI / 2 + a); if (d > Q) c.lineTo(x + 86, leg);
  c.stroke();
}
function ring(c, x, k) {   // from the ground, once round
  if (k <= 0) return;
  c.beginPath(); c.arc(x + 50, 50, 36, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * Math.min(k, 1)); if (k >= 1) c.closePath(); c.stroke();
}
function hook(c, x, k) {   // the r, from its foot up and over
  if (k <= 0) return;
  const d = (60 + Q) * k;
  c.beginPath(); c.moveTo(x + 14, 100); c.lineTo(x + 14, 100 - Math.min(50, d));
  if (d > 50) c.arc(x + 50, 50, 36, Math.PI, Math.PI + Math.min(Math.PI / 2, (d - 50) / 36));
  if (d > 50 + Q) c.lineTo(x + d - Q, 14);
  c.stroke();
}

// The three letters, finished. The light is left to whoever is drawing.
NOOR.letters = (c, ink) => { c.lineWidth = 28; c.lineCap = 'butt'; c.strokeStyle = ink; arch(c, 0, 1); ring(c, 109, 1); hook(c, 327, 1); };
NOOR.outline = 'M0 100V50a50 50 0 0 1 100 0V100H72V50a22 22 0 0 0-44 0V100zM109 50a50 50 0 1 1 100 0a50 50 0 1 1-100 0zM137 50a22 22 0 1 0 44 0a22 22 0 1 0-44 0zM327 100V50a50 50 0 0 1 50-50h10v28h-10a22 22 0 0 0-22 22V100z';

// The logo film, as a function of time in seconds.
// A light appears and a bowl catches it (ن). The bowl turns over (n), the light rolls out,
// the o follows it round, and the light grows into the second o.
NOOR.length = 3.4;
NOOR.dawn = 2.62;   // when the light starts to grow
NOOR.frame = (c, W, H, t, { ink = '#fff', light = NOOR.light, glow = 1, from, to } = {}) => {
  // The camera holds the letter first, then the whole word. Both are { x, y, s }: a corner and a scale.
  const s0 = Math.min(W, H) * .0036, s1 = Math.min(W * .62 / 387, H * .0042);
  from ||= { s: s0, x: W / 2 - 50 * s0, y: H / 2 - 50 * s0 }; to ||= { s: s1, x: (W - 387 * s1) / 2, y: (H - 100 * s1) / 2 };
  const k = ease(span(t, 1.7, 2.85)), s = from.s * (to.s / from.s) ** k, x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k;
  const turn = ease(span(t, 1.32, 1.95)), roll = ease(span(t, 1.98, 2.72)), rise = spring(span(t, NOOR.dawn, 3.15)), born = spring(span(t, .05, .5));
  let lx = 50, ly = -34 + 52 * out(span(t, .5, .95)), r = 18 * born;   // the light, in letter units
  if (turn) { const a = Math.PI * turn; lx = 50 + 32 * Math.sin(a); ly = 50 - 32 * Math.cos(a); }
  if (roll) { lx = 50 + 218 * roll; ly = 82; }
  if (rise) { r = 18 + 32 * rise; ly = 100 - r; }
  const at = { x: x + lx * s, y: y + ly * s, r: Math.max(0, r * s) };
  if (glow && light) {
    const reach = Math.max(1, (90 + 260 * Math.max(0, rise)) * s * born), g = c.createRadialGradient(at.x, at.y, 0, at.x, at.y, reach);
    g.addColorStop(0, light); g.addColorStop(.25, light + '66'); g.addColorStop(1, light + '00');
    c.save(); c.globalAlpha = .5 * glow * Math.min(1, born); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  }
  c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 28; c.lineCap = 'butt'; c.strokeStyle = ink;
  c.save(); c.translate(50, 50); c.rotate(Math.PI * (1 + turn)); c.translate(-50, -50); arch(c, 0, ease(span(t, .42, 1))); c.restore();
  ring(c, 109, ease(span(t, 2.2, 2.85))); hook(c, 327, ease(span(t, 2.7, 3.2)));
  c.restore();
  if (light) { c.fillStyle = light; c.beginPath(); c.arc(at.x, at.y, at.r, 0, 7); c.fill(); }
  return at;
};
}
