// One island, five ways of seeing it: film by day, storyboard, paper model, poster, film by night.
// The pictures line up to the pixel, so any two can share the screen. A circle of light shows the
// next one inside the present one. The logo and the words are not laid on top: each world makes
// them out of its own material, pencil on the storyboard, card in the model, ink on the poster.
const INTRO_VERT = 'attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }';
const INTRO_FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D F, N, B, M, P, V, W, K, T, Q;   // day, night, storyboard, paper model, poster, day film, night film, land masks, letters, model mask
uniform vec4 cover;               // picture coordinates = v * cover.xy + cover.zw
uniform vec3 sun, iris;           // centre and radius, in pixels
uniform vec2 size, lean;          // stage in pixels; how far the picture drifts behind the letters
uniform float t, dpr, near, dawn, lit, say, brow, rim, here, next, dayFilm, nightFilm, burst;

const float SKY = 610. / 1960.;   // extra sky above the 16:9 film
const float SEA = .698;           // horizon
const vec2 PEAK = vec2(.5, .456);

float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.55); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 film(sampler2D s, vec2 u){ return texture2D(s, vec2(u.x, (u.y - SKY) / (1. - SKY))).rgb; }

void main(){
  vec2 at = v * size, q = at - sun.xy, o = at - iris.xy;
  float d = length(o), in_ = iris.z - d;
  // The edge of the circle bends the picture a little, like the edge of a lens.
  if (in_ > 0. && iris.z > 0.) at -= o / max(d, 1.) * exp(-in_ / 9.) * 7. * rim;
  float k = (iris.z > 0. && in_ > 0.) ? next : here;

  vec2 w = at / size, u = w * cover.xy + cover.zw;
  u = PEAK + (u - PEAK) / near + lean; q = at - sun.xy;
  vec4 L = texture2D(T, w);
  float far = length(q), disc = sun.z > 0. ? 1. - smoothstep(sun.z - .8, sun.z + .8, far) : 0.;
  float halo = sun.z > 0. ? exp(-max(far - sun.z, 0.) / (sun.z * 1.5)) : 0.;
  float words = step(brow, w.y), told = smoothstep(0., .3, say * 1.6 - far / max(size.x, size.y));   // the words arrive with the light
  float low = smoothstep(brow - .1, 1., w.y) * say;      // quiet ground for the words
  L.b *= told; L.g *= mix(1., told, words);
  vec3 c;

  if (k < .5 || k > 3.5) {                                        // film, by day and by night
    float day = k > 3.5 ? 0. : smoothstep(0., 1., dawn * 1.9 - .9 * min(1., far / size.x));   // day spreads out from the light
    c = mix(texture2D(N, u).rgb, texture2D(F, u).rgb, day);
    float sea = smoothstep(SKY, SKY + .06, u.y);
    if (k < .5 && dayFilm > 0. && u.y > SKY) c = mix(c, film(V, u), dayFilm * sea);
    if (k > 3.5 && nightFilm > 0. && u.y > SKY) c = mix(c, film(W, u), nightFilm * sea);
    float land = texture2D(K, u).r;
    c *= mix(vec3(.70, .82, .94), vec3(1.), max(land, smoothstep(.12, .66, w.y)));   // a deeper sky behind the letters
    float out_ = lit * mix(smoothstep(0., .2, w.y) * smoothstep(0., .2, 1. - w.y), 1., smoothstep(.5, 1., lit));   // the dark has no edges
    c = mix(vec3(.02, .043, .11), c, out_);
    vec2 dir = q / max(far, 1.);                                  // rays, strongest at the moment of dawn
    float ray = noise(dir * 5. + t * .07) * noise(dir * 13. - t * .05) * exp(-max(far - sun.z, 0.) / (sun.z * 4.));
    c += vec3(1., .66, .26) * ray * (.10 + 1.1 * burst) * (1. - .72 * land) * step(.5, sun.z) * lit;
    c += vec3(1., .56, .14) * halo * mix(smoothstep(0., .1, w.y), 1., smoothstep(.5, 1., lit)) * mix(.42, .3, day) * mix(1., .28, land) * (1. - c * .55);
    c = mix(c, mix(vec3(.004, .02, .07), vec3(.012, .085, .17), day), low * .8);
    c = mix(c, mix(vec3(.93, .95, 1.), vec3(1.), day), L.r * (1. - land));
    c = mix(c, mix(vec3(1., .80, .30), vec3(1., .60, .06), smoothstep(-1., 1., q.y / max(sun.z, 1.))), disc * (1. - land));
    c = mix(c, mix(vec3(1., .985, .95), vec3(1.), day), L.b);
  } else if (k < 1.5) {                                           // storyboard
    float beat = floor(t * 5.);
    u += (vec2(noise(u * 26. + beat * 7.3), noise(u * 26. - beat * 5.1)) - .5) * .0017;
    c = mix(texture2D(B, u).rgb, vec3(.955, .945, .92), low * .72);
    vec2 j = at + (noise(at * .05 + beat) - .5) * 1.6;
    float hatch = smoothstep(.62, .2, abs(fract((j.x + j.y * .82) / 6.5) - .5) * 2.) * (.55 + .45 * noise(at * .09));
    float show = mix(1. - texture2D(K, u).g, 1., words);
    vec3 lead = vec3(.13, .14, .17);
    c = mix(c, lead, show * max(L.g * .88, L.r * hatch * .62));
    c = mix(c, lead, L.b * (.84 + .16 * noise(at * vec2(.9, .35))));
    vec2 z = j - at + q; float edge = length(z) - sun.z;
    float wax = smoothstep(.95, .25, abs(fract((z.x * .9 - z.y) / 5.2) - .5) * 2.) * (.62 + .38 * noise(at * .5));
    c = mix(c, vec3(.98, .63, .06), show * wax * (1. - smoothstep(-3., 1., edge)) * .92);
    c = mix(c, lead, show * .85 * max(1. - smoothstep(.6, 1.6, abs(edge)), .6 * (1. - smoothstep(.3, 1.2, abs(length(z - vec2(3., -2.5)) - sun.z)))));
  } else if (k < 2.5) {                                           // paper model
    c = texture2D(M, u).rgb; c = mix(c, c * vec3(.30, .44, .50), low * .7);
    float show = 1. - texture2D(Q, u).r;
    vec2 drop = vec2(7., 9.) / size;                               // cut-outs, a finger's width off the card
    vec4 a = texture2D(T, w - drop * .45), b = texture2D(T, w - drop * .8), e = texture2D(T, w - drop * 1.2);
    float under = (a.r + b.r + e.r) / 3. * show, below = (a.b + b.b + e.b) / 3. * told;
    float dish = (1. - smoothstep(sun.z - 5., sun.z + 11., length(q - vec2(6., 8.)))) * show;
    float fibre = .965 + .07 * noise(at * .9) * noise(at * .13);
    c = mix(c, c * vec3(.40, .48, .56), max(max(under, dish), below) * .85);
    c = mix(c, vec3(.985, .975, .95) * fibre, max(show * L.r, L.b));
    c = mix(c, vec3(1., .69, .06) * fibre * (.93 + .1 * smoothstep(sun.z, -sun.z, q.x + q.y)), show * disc);
  } else {                                                        // poster
    u.x += sin(u.y * 240. + t * 1.7) * .0011 * smoothstep(SEA, SEA + .14, u.y);
    c = texture2D(P, u).rgb; c = mix(c, vec3(.20, .06, .17), low * .66);
    float show = 1. - texture2D(K, u).b, band = far / max(sun.z, 1.);
    c = mix(c, vec3(.98, .47, .34), show * .75 * (step(1.22, band) * step(band, 1.5) + .6 * step(1.86, band) * step(band, 2.05)));
    c = mix(c, vec3(1., .915, .78), max(L.r * show, L.b));
    c = mix(c, vec3(1., .73, .20), disc * show);
  }

  // The rim of light around the circle.
  if (iris.z > 0. && rim > 0.) {
    float e = abs(in_), wide = 1.6 + iris.z * .004;
    c = mix(c, vec3(1., .72, .16), rim * exp(-max(-in_, 0.) / (12. + iris.z * .07)) * step(in_, 0.) * .5);
    c = mix(c, vec3(1., .90, .56), rim * (1. - smoothstep(wide * .5, wide + 1. / dpr, e)));
  }
  gl_FragColor = vec4(c, 1.);
}`;

const fetched = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = no; i.src = src; });
const picture = src => fetched(src).catch(() => new Promise(ok => setTimeout(ok, 500)).then(() => fetched(src + '?again')));   // a dropped connection gets a second try

class Intro {
  // words: the elements whose text the picture draws. They stay in the page for reading aloud and for browsers without 3D.
  constructor(el, words) {
    this.el = el; this.words = words; this.canvas = el.querySelector('canvas');
    this.here = 0; this.next = 1; this.have = [false, false, false, false, false];
    this.iris = { x: 0, y: 0, r: 0, rim: 0 }; this.sun = { x: 0, y: 0, r: 0 }; this.lean = { x: 0, y: 0 };
    this.dawn = 1; this.lit = 1; this.say = 1; this.near = 1.02; this.burst = 0; this.films = {}; this.pace = 1; this.fine = 1;
    const o = { alpha: false, antialias: false, powerPreference: 'high-performance' }, gl = this.gl = this.canvas.getContext('webgl2', o) || this.canvas.getContext('webgl', o);
    if (!gl) return;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, INTRO_VERT], [gl.FRAGMENT_SHADER, INTRO_FRAG]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { this.gl = null; return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    this.l = {}; for (const n of ['cover', 'sun', 'iris', 'size', 'lean', 't', 'dpr', 'near', 'dawn', 'lit', 'say', 'brow', 'rim', 'here', 'next', 'dayFilm', 'nightFilm', 'burst']) this.l[n] = gl.getUniformLocation(prog, n);
    this.tex = {};
    ['F', 'N', 'B', 'M', 'P', 'V', 'W', 'K', 'T', 'Q'].forEach((n, i) => {
      const t = gl.createTexture(); this.tex[n] = { t, i };
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      gl.uniform1i(gl.getUniformLocation(prog, n), i);
    });
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; el.classList.remove('live'); this.onlost?.(); });
    new ResizeObserver(() => this.resize()).observe(el);
  }

  set(n, src, smooth) {
    const gl = this.gl, s = this.tex[n];
    gl.activeTexture(gl.TEXTURE0 + s.i); gl.bindTexture(gl.TEXTURE_2D, s.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (smooth && 'texStorage2D' in gl) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  }

  // First only what the opening needs. The other worlds follow while it plays.
  async load(small, opening) {
    const pic = n => picture(`assets/isle/${n}${small ? '-s' : ''}.webp`);
    const [mask, day, night] = await Promise.all([picture('assets/isle/mask.webp'), pic('film'), pic('night')]);
    this.set('K', mask); this.set('F', day, true); this.set('N', night, true); this.have[0] = this.have[4] = true; this.ready = true;
    if (opening) { this.dawn = 0; this.lit = 0; this.say = 0; this.told = 0; this.born = true; }
    this.resize();
    this.rest = (async () => {
      const [b, m, q, p] = await Promise.all([pic('board'), pic('model'), picture('assets/isle/model-mask.webp'), pic('poster')]);
      const soon = f => new Promise(ok => { const go = () => this.born ? setTimeout(go, 200) : (f(), ok()); go(); });   // uploads would make the opening stutter
      await soon(() => { this.set('B', b, true); this.have[1] = true; }); await soon(() => { this.set('M', m, true); this.set('Q', q); this.have[2] = true; }); await soon(() => { this.set('P', p, true); this.have[3] = true; });
    })().catch(() => {});
  }

  // A moving film for a world, 0 by day or 4 by night.
  film(world) {
    if (this.films[world]) return; const f = document.createElement('video'), s = this.films[world] = { f, on: 0, n: world ? 'W' : 'V' };
    Object.assign(f, { muted: true, loop: true, playsInline: true, preload: 'auto', src: `assets/isle/${world ? 'night' : 'film'}.mp4` });
    f.addEventListener('playing', () => { s.ready = true; }, { once: true }); f.play().catch(() => {});
  }

  // The headline always fits, also in the plain letters a browser uses while the brand's own are missing.
  fit() {
    this.el.style.removeProperty('--fit'); const w = this.el.clientWidth, b = this.words.map(e => e.getBoundingClientRect()), wide = Math.max(...b.map(r => r.right)) - Math.min(...b.map(r => r.left));
    if (w && wide > w * .93) this.el.style.setProperty('--fit', (w * .9 / wide).toFixed(4));
  }

  resize() {
    this.fit(); const r = this.el.getBoundingClientRect(); if (!r.width || !this.gl) return;
    this.w = r.width; this.h = r.height;
    const d = this.d = Math.min(devicePixelRatio || 1, 2, 2400 / r.width) * this.fine;
    this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const box = this.w / this.h, pic = 2400 / 1960, sx = Math.min(1, box / pic), sy = Math.min(1, pic / box), tall = this.tall = box < 1;
    // Keep the peak a little above the middle; on a phone keep the house in frame too.
    this.cover = [sx, sy, (1 - sx) * (tall ? .32 : .5), Math.max(0, Math.min(1 - sy, .456 - (tall ? .456 : .385) * sy))];
    const W = this.canvas.width, H = this.canvas.height, [, , ox, oy] = this.cover;
    this.brow = Math.min(...this.words.map(e => e.getBoundingClientRect().top - r.top)) / this.h - .005;
    const top = H * (tall ? .06 : .07), low = Math.min(((tall ? .52 : .585) - oy) / sy * H, this.brow * H - H * .02),   // the logo stays clear of the words
      s = Math.min(W * (tall ? .88 : .84) / 387, (low - top) / 100);
    this.place = { s, x: (W - 387 * s) / 2, y: top + (low - top - 100 * s) * (tall ? .5 : .4) };
    const peak = (.456 - oy) / sy * H, n = Math.min(peak * .0056, W * .0038), mid = ((.5 - ox) / sx) * W;   // first the letter alone, standing on the summit
    this.first = { s: n, x: mid - 50 * n, y: peak - 96 * n };
    if (this.ready) { this.sheet(); this.draw(); }
  }

  // The sheet of letters: red is the logo, green the pencil outlines, blue the words.
  sheet() {
    if (this.born) return;
    const c = this.paper ||= document.createElement('canvas'), W = this.canvas.width, H = this.canvas.height, g = c.getContext('2d'), p = this.place, d = this.d, line = new Path2D(NOOR.outline);
    c.width = W; c.height = H; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    g.setTransform(p.s, 0, 0, p.s, p.x, p.y); NOOR.letters(g, '#f00');
    g.strokeStyle = '#0f0'; g.lineJoin = 'round'; g.lineWidth = 2.6 * d / p.s; g.stroke(line);
    g.translate(3.5 * d / p.s, -3 * d / p.s); g.lineWidth = 1.1 * d / p.s; g.stroke(line);
    this.write(g, d, true);
    this.sun = { x: (p.x + 268 * p.s) / d, y: (p.y + 50 * p.s) / d, r: 50 * p.s / d };
    this.set('T', c);
  }
  // The words, exactly where the page has set them.
  write(g, d, lines) {
    const box = this.el.getBoundingClientRect(); g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    for (const e of this.words) {
      const r = e.getBoundingClientRect(), css = getComputedStyle(e), text = e.textContent; g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      const m = g.measureText(text), up = m.fontBoundingBoxAscent ?? parseFloat(css.fontSize) * .9, tall = up + (m.fontBoundingBoxDescent ?? parseFloat(css.fontSize) * .3);
      g.setTransform(d * r.width / m.width, 0, 0, d, (r.left - box.left) * d, (r.top - box.top + (r.height - tall) / 2 + up) * d);
      g.fillStyle = '#00f'; g.fillText(text, 0, 0);
      if (lines && parseFloat(css.fontSize) > 60) { g.strokeStyle = '#0f0'; g.lineWidth = 1.1; g.strokeText(text, 3, -2.5); }
    }
  }

  // The opening: the logo film, drawn into the sheet, so the mountain stands in front of it.
  opening(dt) {
    this.told += Math.min(.1, dt) * this.pace * 1.12;
    const t = this.told, c = this.paper ||= document.createElement('canvas'), k = Math.min(1, 1600 / this.canvas.width), W = Math.round(this.canvas.width * k), H = Math.round(this.canvas.height * k), g = c.getContext('2d');
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const fit = p => ({ x: p.x * k, y: p.y * k, s: p.s * k }), at = NOOR.frame(g, W, H, t, { ink: '#f00', light: null, from: fit(this.first), to: fit(this.place) }), d = this.d * k, lin = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
    if (t > NOOR.dawn) { g.globalCompositeOperation = 'lighter'; this.write(g, d); }
    this.sun = { x: at.x / d, y: at.y / d, r: at.r / d }; this.set('T', c);
    this.lit = lin(.3, 1.8) * .5 + lin(NOOR.dawn, NOOR.dawn + .6) * .5;
    if (t > NOOR.dawn && !this.risen) { this.risen = true; this.onrise?.(); }
    if (t > NOOR.length) { this.born = false; this.lit = 1; this.sheet(); this.onopen?.(); }
  }

  draw(dt = 0, time = performance.now() / 1000) {
    if (!this.ready || this.lost) return;
    const gl = this.gl, l = this.l; if (this.born) this.opening(dt);
    const open = this.iris.r > 0, seen = w => w === this.here || (open && w === this.next);
    for (const w of [0, 4]) {
      const s = this.films[w]; if (!s) continue;
      if (seen(+w) && !this.still) { if (s.f.paused) s.f.play().catch(() => {}); } else if (!s.f.paused) s.f.pause();
      if (s.ready && seen(+w) && !this.born && this.dawn >= 1 && s.f.readyState > 1 && s.f.currentTime !== s.last) { this.set(s.n, s.f); s.last = s.f.currentTime; s.on = Math.min(1, s.on + .03); }
    }
    gl.uniform4fv(l.cover, this.cover); gl.uniform3f(l.sun, this.sun.x, this.sun.y, this.sun.r); gl.uniform3f(l.iris, this.iris.x, this.iris.y, this.iris.r); gl.uniform2f(l.size, this.w, this.h); gl.uniform2f(l.lean, this.lean.x, this.lean.y);
    gl.uniform1f(l.t, time % 600); gl.uniform1f(l.dpr, this.d); gl.uniform1f(l.near, this.near); gl.uniform1f(l.dawn, this.dawn); gl.uniform1f(l.lit, this.lit); gl.uniform1f(l.say, this.say); gl.uniform1f(l.brow, this.brow);
    gl.uniform1f(l.rim, this.iris.rim); gl.uniform1f(l.here, this.here); gl.uniform1f(l.next, this.next); gl.uniform1f(l.burst, this.burst);
    gl.uniform1f(l.dayFilm, this.films[0]?.on || 0); gl.uniform1f(l.nightFilm, this.films[4]?.on || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!this.shown) { this.shown = true; this.el.classList.add('live'); }
  }
}
