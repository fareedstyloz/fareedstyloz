// The opening: one island in four media, cut into slanted panels. The drawings line up with the
// photograph to the pixel, so the island runs on across every gutter. The logo stands between the
// sky and the mountain, and its light is the sun of every panel: a glow on film, crayon on the
// board, a paper disc over the model. Scrolling flies into it.
const ISLE_FRAG = `
precision highp float;
varying vec2 vv;
uniform sampler2D F, N, B, M, P, V, K, T, Q;   // day, night, board, paper model, poster, moving film, land masks, letters, model mask
uniform vec4 cover;                      // picture coordinates = v * cover.xy + cover.zw
uniform vec3 edge, gutter, sun;          // panel edges, gutter colour, the light: centre and radius in pixels
uniform float slant, gut, t, moving, px, dawn, lit, zoom, flood;   // dawn: night to day. lit: how far the scene is out of the dark
uniform vec2 shift, size, into;           // into: the point the camera flies at

const float SKY = 610. / 1960.;          // extra sky above the 16:9 frame
const float SEA = .698;                  // horizon

float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.55); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float line(float e, float x){ return 1. - smoothstep(gut - px, gut + px, abs(x - e)); }

void main(){
  vec2 v = into + (vv - into) / zoom; float px = px / zoom;
  float x = v.x + (v.y - .5) * slant;
  float k = step(edge.x, x) + step(edge.y, x) + step(edge.z, x);
  vec2 u = v * cover.xy + cover.zw, at = v * size;
  vec2 tv = v + shift;
  vec4 L = texture2D(T, tv);
  vec2 q = tv * size - sun.xy;
  float far = length(q), edgy = max(.7, px * size.x), disc = sun.z > 0. ? 1. - smoothstep(sun.z - edgy, sun.z + edgy, far) : 0.;
  float halo = sun.z > 0. ? exp(-max(far - sun.z, 0.) / (sun.z * 1.5)) : 0.;
  vec3 c;

  if (k < .5) {                                                   // film
    float day = smoothstep(0., 1., dawn * 1.9 - .9 * min(1., far / size.x));   // day spreads out from the light
    c = mix(texture2D(N, u).rgb, texture2D(F, u).rgb, day);
    if (moving > 0. && u.y > SKY) {
      vec3 m = texture2D(V, vec2(u.x, (u.y - SKY) / (1. - SKY))).rgb;
      c = mix(c, m, moving * smoothstep(SKY, SKY + .06, u.y));
    }
    float land = texture2D(K, u).r;
    c *= mix(vec3(.70, .82, .94), vec3(1.), max(land, smoothstep(.12, .66, v.y)));   // a deeper sky behind the letters
    float out_ = lit * mix(smoothstep(0., .2, v.y) * smoothstep(0., .2, 1. - v.y), 1., smoothstep(.5, 1., lit));   // the dark has no edges
    c = mix(vec3(.02, .043, .11), c, out_);
    c += vec3(1., .56, .14) * halo * mix(smoothstep(0., .1, v.y), 1., smoothstep(.5, 1., lit)) * mix(.42, .3, day) * mix(1., .28, land) * (1. - c * .55);
    c = mix(c, mix(vec3(.93, .95, 1.), vec3(1.), day), L.r * (1. - land));
    c = mix(c, mix(vec3(1., .80, .30), vec3(1., .60, .06), smoothstep(-1., 1., q.y / max(sun.z, 1.))), disc * (1. - land));
  } else if (k < 1.5) {                                           // storyboard
    float beat = floor(t * 5.);
    u += (vec2(noise(u * 26. + beat * 7.3), noise(u * 26. - beat * 5.1)) - .5) * .0017;
    c = texture2D(B, u).rgb;
    vec2 j = at + (noise(at * .05 + beat) - .5) * 1.6;
    float hatch = smoothstep(.62, .2, abs(fract((j.x + j.y * .82) / 6.5) - .5) * 2.) * (.55 + .45 * noise(at * .09));
    float show = 1. - texture2D(K, u).g;
    c = mix(c, vec3(.16, .17, .20), show * max(L.g * .88, L.r * hatch * .62));
    vec2 w = j - at + q; float rim = length(w) - sun.z;
    float wax = smoothstep(.95, .25, abs(fract((w.x * .9 - w.y) / 5.2) - .5) * 2.) * (.62 + .38 * noise(at * .5));
    c = mix(c, vec3(.98, .63, .06), show * wax * (1. - smoothstep(-3., 1., rim)) * .92);
    c = mix(c, vec3(.16, .17, .20), show * .85 * max(1. - smoothstep(.6, 1.6, abs(rim)), .6 * (1. - smoothstep(.3, 1.2, abs(length(w - vec2(3., -2.5)) - sun.z)))));
  } else if (k < 2.5) {                                           // paper model
    c = texture2D(M, u).rgb;
    float show = 1. - texture2D(Q, u).r;
    vec2 drop = vec2(7., 9.) / size;                               // cut-outs, a finger's width off the card
    float under = (texture2D(T, tv - drop * .45).r + texture2D(T, tv - drop * .8).r + texture2D(T, tv - drop * 1.2).r) / 3.;
    float dish = 1. - smoothstep(sun.z - 5., sun.z + 11., length(q - vec2(6., 8.)));
    float fibre = .965 + .07 * noise(at * .9) * noise(at * .13);
    c = mix(c, c * vec3(.44, .52, .60), show * max(under, dish) * .8);
    c = mix(c, vec3(.985, .975, .95) * fibre, show * L.r);
    c = mix(c, vec3(1., .69, .06) * fibre * (.93 + .1 * smoothstep(sun.z, -sun.z, q.x + q.y)), show * disc);
  } else {                                                        // poster
    u.x += sin(u.y * 240. + t * 1.7) * .0011 * smoothstep(SEA, SEA + .14, u.y);
    c = texture2D(P, u).rgb;
    float show = 1. - texture2D(K, u).b, band = far / max(sun.z, 1.);
    c = mix(c, vec3(.98, .47, .34), show * .75 * (step(1.22, band) * step(band, 1.5) + .6 * step(1.86, band) * step(band, 2.05)));
    c = mix(c, vec3(1., .915, .78), L.r * show);
    c = mix(c, vec3(1., .73, .20), disc * show);
  }
  float g = max(line(edge.x, x), max(line(edge.y, x), line(edge.z, x)));
  gl_FragColor = vec4(mix(mix(c, gutter, g), vec3(1., .69, 0.), flood), 1.);
}`;

class Isle {
  constructor(el) {
    this.el = el; this.canvas = el.querySelector('canvas');
    this.now = [1, 0, 0, 0]; this.want = [1, 0, 0, 0];
    this.open = 0; this.over = -1; this.dark = false; this.aim = 0; this.at = 0; this.moving = 0;
    this.dawn = this.dawnTo = 1; this.lit = 1; this.sun = { x: 0, y: 0, r: 0 }; this.stills = {};
    this.gutter = [.02, .043, .11]; this.onpanels = () => {}; this.zoom = 1; this.flood = 0;
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false }) || this.canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT.replace(/\bv\b/g, 'vv')], [gl.FRAGMENT_SHADER, ISLE_FRAG]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    this.l = {}; for (const n of ['cover', 'edge', 'gutter', 'sun', 'slant', 'gut', 't', 'moving', 'px', 'shift', 'size', 'dawn', 'lit', 'zoom', 'flood', 'into']) this.l[n] = gl.getUniformLocation(prog, n);
    this.tex = {};
    ['F', 'N', 'B', 'M', 'P', 'V', 'K', 'T', 'Q'].forEach((n, i) => {
      const t = gl.createTexture(); this.tex[n] = { t, i };
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      gl.uniform1i(gl.getUniformLocation(prog, n), i);
    });
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; el.classList.remove('live'); });
    this.sizer = new ResizeObserver(() => this.resize()); this.sizer.observe(el);
    this.watch = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; if (this.film) this.seen && !calm.matches ? this.film.play().catch(() => {}) : this.film.pause(); this.run(); });
    this.watch.observe(el);
  }

  set(n, src, smooth) {
    const gl = this.gl, s = this.tex[n];
    gl.activeTexture(gl.TEXTURE0 + s.i); gl.bindTexture(gl.TEXTURE_2D, s.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (smooth && 'texStorage2D' in gl) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  }

  // Pictures first, then the moving film on top once it can play. With an opening, both skies.
  async load(small, opening) {
    const s = small ? '-s' : ''; this.pic = n => picture(`assets/isle/${n}${s}.webp`);
    const now = this.dark ? 'night' : 'film', [mask] = await Promise.all([picture('assets/isle/mask.webp'), this.still(now), opening && this.still('night')]);
    this.set('K', mask); this.ready = true; this.dawn = this.dawnTo = +!this.dark;
    if (opening) { this.dawn = this.dawnTo = 0; this.lit = 0; this.born = performance.now(); this.pace = 1; }
    this.resize(); this.sky(this.dark);
    const [b, m, p, q] = await Promise.all([this.pic('board'), this.pic('model'), this.pic('poster'), picture('assets/isle/model-mask.webp')]);
    this.set('B', b, true); this.set('M', m, true); this.set('P', p, true); this.set('Q', q);
    this.all = true; this.run(); this.draw();
  }
  async still(n) { if (this.stills[n]) return; const img = await this.pic(n); this.stills[n] = img; this.set(n === 'night' ? 'N' : 'F', img, true); }

  // Day or night for the film panel.
  async sky(dark) {
    this.dark = dark; if (!this.ready) return;
    const n = dark ? 'night' : 'film'; await this.still(n);
    if (this.dark !== dark) return;
    this.film?.pause(); this.film = null; this.moving = 0;
    if (!this.born) { this.dawnTo = +!dark; if (calm.matches) this.dawn = this.dawnTo; }
    this.draw(); this.run();
    if (calm.matches) return;
    const f = document.createElement('video');
    Object.assign(f, { muted: true, loop: true, playsInline: true, preload: 'auto', src: `assets/isle/${n}.mp4` });
    f.addEventListener('playing', () => { if (this.dark === dark) { this.film = f; if (!this.seen) f.pause(); this.run(); } }, { once: true });
    f.play().catch(() => {});
  }

  // The opening: the logo film, drawn into the letter sheet, so the mountain stands in front of it.
  opening() {
    const now = performance.now(); this.told = (this.told || 0) + Math.min(100, now - (this.last0 || now)) / 1000 * this.pace * 1.12; this.last0 = now;
    const t = this.told, c = this.sheet, k = Math.min(1, 1600 / this.canvas.width), W = Math.round(this.canvas.width * k), H = Math.round(this.canvas.height * k), g = c.getContext('2d');
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const fit = p => ({ x: p.x * k, y: p.y * k, s: p.s * k }), at = NOOR.frame(g, W, H, t, { ink: '#f00', light: null, from: fit(this.near), to: fit(this.place) }), d = this.d * k;
    this.sun = { x: at.x / d, y: at.y / d, r: at.r / d }; this.set('T', c);
    this.lit = Math.min(1, Math.max(0, (t - .3) / 1.5)) * .5 + Math.min(1, Math.max(0, (t - NOOR.dawn) / .6)) * .5;
    if (t > NOOR.dawn && !this.dark) { this.dawnTo = 1; }
    if (t > NOOR.dawn && !this.risen) { this.risen = true; this.onrise?.(); }
    if (t > NOOR.length) { this.born = 0; this.lit = 1; this.dawnTo = +!this.dark; this.letter(); this.onopen?.(); }
  }

  panels(open, over = -1) {
    this.open = open; this.over = over;
    this.want = [0, 1, 2, 3].map(i => open >= 0 ? +(i === open) : i === over ? 2.3 : 1);
    if (calm.matches) this.now = [...this.want];
    this.run();
  }

  // Which panel is under a point (0 to 1 across the stage)?
  hit(x, y) { const at = x + (y - .5) * this.slant, e = this.edges(); return (at > e[0]) + (at > e[1]) + (at > e[2]); }
  edges() {
    const sum = this.now.reduce((a, b) => a + b, 0), s = Math.abs(this.slant), w = this.gut * 2; let a = 0;
    return [0, 1, 2].map(i => (a += this.now[i] / sum) * (1 + s + w) - s / 2 - w / 2);
  }

  resize() {
    const r = this.el.getBoundingClientRect(); if (!r.width) return;
    this.w = r.width; this.h = r.height;
    const d = this.d = Math.min(devicePixelRatio || 1, 2, 2400 / r.width);
    this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const box = this.w / this.h, pic = 2400 / 1960, sx = Math.min(1, box / pic), sy = Math.min(1, pic / box);
    this.tall = box < 1;
    // Keep the peak a little above the middle; on a phone keep the house in frame too.
    this.cover = [sx, sy, (1 - sx) * (this.tall ? .32 : .5), Math.max(0, Math.min(1 - sy, .456 - (this.tall ? .456 : .385) * sy))];
    this.slant = (this.tall ? .13 : .16) * Math.min(1.4, this.h / this.w * 1.6); this.gut = (this.tall ? 2.5 : 4) / this.w;
    if (this.ready) { this.letter(); this.draw(); }
  }

  // The logo, as large as the sky allows. Red is the fill, green the pencil outline.
  letter() {
    const c = this.sheet ||= document.createElement('canvas'), W = this.canvas.width, H = this.canvas.height, [, sy, , oy] = this.cover;
    const top = H * (this.tall ? .06 : .07), low = ((this.tall ? .52 : .585) - oy) / sy * H, s = Math.min(W * (this.tall ? .88 : .84) / 387, (low - top) / 100);
    this.place = { s, x: (W - 387 * s) / 2, y: top + (low - top - 100 * s) * (this.tall ? .5 : .4) };
    const peak = (.456 - oy) / sy * H, n = Math.min(peak * .0056, W * .0046), mid = ((.5 - this.cover[2]) / this.cover[0]) * W;   // first the letter alone, standing on the summit
    this.near = { s: n, x: mid - 50 * n, y: peak - 96 * n };
    if (this.born) return;
    c.width = W; c.height = H; const g = c.getContext('2d'), line = new Path2D(NOOR.outline), p = this.place;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.setTransform(s, 0, 0, s, p.x, p.y);
    NOOR.letters(g, '#f00');
    g.strokeStyle = '#0f0'; g.lineJoin = 'round'; g.lineWidth = 2.6 * this.d / s; g.stroke(line);
    g.translate(3.5 * this.d / s, -3 * this.d / s); g.lineWidth = 1.1 * this.d / s; g.stroke(line);
    this.sun = { x: (p.x + 268 * s) / this.d, y: (p.y + 50 * s) / this.d, r: 50 * s / this.d };
    this.set('T', c);
  }

  run() { if (!this.going && this.seen && this.gl && !this.lost) { this.going = true; requestAnimationFrame(() => this.step()); } }
  step() {
    this.going = false; if (!this.seen || this.lost) return;
    let busy = !calm.matches;
    this.now = this.now.map((a, i) => { const d = this.want[i] - a; if (Math.abs(d) < .002) return this.want[i]; busy = true; return a + d * .11; });
    this.at += (this.aim - this.at) * .07;
    const dusk = this.dawnTo - this.dawn; if (dusk) { this.dawn = Math.abs(dusk) < .012 ? this.dawnTo : this.dawn + Math.sign(dusk) * .012; busy = true; }
    this.draw(); if (busy) this.run();
  }
  draw() {
    if (!this.ready || this.lost) return;
    const gl = this.gl, l = this.l, f = this.film; if (this.born) this.opening();
    if (f && this.dawn === this.dawnTo && !this.born && f.readyState > 1 && this.now[0] > .01) { if (f.currentTime !== this.last) { this.set('V', f); this.last = f.currentTime; } this.moving = Math.min(1, this.moving + .03); }
    const e = this.edges();
    gl.uniform4fv(l.cover, this.cover); gl.uniform3fv(l.edge, e); gl.uniform3fv(l.gutter, this.gutter);
    gl.uniform3f(l.sun, this.sun.x, this.sun.y, this.sun.r); gl.uniform1f(l.dawn, this.dawn); gl.uniform1f(l.lit, this.lit); gl.uniform1f(l.zoom, this.zoom); gl.uniform1f(l.flood, this.flood); gl.uniform2f(l.into, this.sun.x / this.w, this.sun.y / this.h);
    gl.uniform1f(l.slant, this.slant); gl.uniform1f(l.gut, this.gut); gl.uniform1f(l.px, .75 / this.canvas.width);
    gl.uniform1f(l.t, calm.matches ? 0 : performance.now() / 1000 % 600); gl.uniform1f(l.moving, this.moving);
    gl.uniform2f(l.shift, this.at * .006, 0); gl.uniform2f(l.size, this.w, this.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.onpanels(this.now);
    if (!this.shown) { this.shown = true; this.el.classList.add('live'); }
  }
}
