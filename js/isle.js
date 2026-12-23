// The island: one picture in four media, cut into slanted panels like a manga page.
// The drawings line up with the photograph to the pixel, so the island runs on
// across every gutter. The name stands between the sky and the mountain.
const ISLE_FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D F, B, M, P, V, K, T;   // film, board, manga, poster, moving film, land masks, letters
uniform vec4 cover;                      // picture coordinates = v * cover.xy + cover.zw
uniform vec3 edge, gutter, name;         // panel edges, gutter colour, colour of the name on film
uniform float slant, gut, t, moving, letters, px;
uniform vec2 shift, size;

const float SKY = 610. / 1960.;          // extra sky above the 16:9 frame
const float SEA = .698;                  // horizon

float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.55); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float line(float e, float x){ return 1. - smoothstep(gut - px, gut + px, abs(x - e)); }

void main(){
  float x = v.x + (v.y - .5) * slant;
  float k = step(edge.x, x) + step(edge.y, x) + step(edge.z, x);
  vec2 u = v * cover.xy + cover.zw, at = v * size;
  vec2 tv = v + shift;
  vec4 L = texture2D(T, tv) * letters;
  vec3 c;

  if (k < .5) {                                                   // film
    c = texture2D(F, u).rgb;
    if (moving > 0. && u.y > SKY) {
      vec3 m = texture2D(V, vec2(u.x, (u.y - SKY) / (1. - SKY))).rgb;
      c = mix(c, m, moving * smoothstep(SKY, SKY + .06, u.y));
    }
    float land = texture2D(K, u).r;
    c *= mix(vec3(.70, .82, .94), vec3(1.), max(land, smoothstep(.12, .66, v.y)));   // a deeper sky behind the letters
    c = mix(c, name, L.r * (1. - land));
  } else if (k < 1.5) {                                           // storyboard
    float beat = floor(t * 5.);
    u += (vec2(noise(u * 26. + beat * 7.3), noise(u * 26. - beat * 5.1)) - .5) * .0017;
    c = texture2D(B, u).rgb;
    vec2 j = at + (noise(at * .05 + beat) - .5) * 1.6;
    float hatch = smoothstep(.62, .2, abs(fract((j.x + j.y * .82) / 6.5) - .5) * 2.) * (.55 + .45 * noise(at * .09));
    float show = 1. - texture2D(K, u).g;
    c = mix(c, vec3(.16, .17, .20), show * max(L.g * .88, L.r * hatch * .62));
  } else if (k < 2.5) {                                           // manga
    float beat = floor(t * 4.);
    u += (vec2(noise(u * 22. + beat * 3.7), noise(u * 22. - beat * 9.1)) - .5) * .0013;
    c = texture2D(M, u).rgb;
    float show = 1. - texture2D(K, u).g;
    float dots = smoothstep(.36, .30, length(fract(mat2(.707, -.707, .707, .707) * at / 5.) - .5));
    float shade = texture2D(T, tv - vec2(9., 11.) / size).r * letters * (1. - max(L.r, L.g));
    c = mix(c, vec3(0.), show * max(L.r, shade * dots));
  } else {                                                        // poster
    u.x += sin(u.y * 240. + t * 1.7) * .0011 * smoothstep(SEA, SEA + .14, u.y);
    c = texture2D(P, u).rgb;
    c = mix(c, vec3(1., .915, .78), L.r * (1. - texture2D(K, u).b));
  }
  float g = max(line(edge.x, x), max(line(edge.y, x), line(edge.z, x)));
  gl_FragColor = vec4(mix(c, gutter, g), 1.);
}`;

class Isle {
  constructor(el) {
    this.el = el; this.canvas = el.querySelector('canvas');
    this.now = [1, 0, 0, 0]; this.want = [1, 0, 0, 0];
    this.open = 0; this.over = -1; this.dark = false; this.aim = 0; this.at = 0; this.moving = 0;
    this.gutter = [1, 1, 1]; this.onpanels = () => {};
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false }) || this.canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, ISLE_FRAG]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    this.l = {}; for (const n of ['cover', 'edge', 'gutter', 'name', 'slant', 'gut', 't', 'moving', 'letters', 'px', 'shift', 'size']) this.l[n] = gl.getUniformLocation(prog, n);
    this.tex = {};
    ['F', 'B', 'M', 'P', 'V', 'K', 'T'].forEach((n, i) => {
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

  // Pictures first, then the moving film on top once it can play.
  async load(small) {
    const s = small ? '-s' : '', pic = n => picture(`assets/isle/${n}${s}.webp`);
    this.stills = { [this.dark ? 'night' : 'film']: await pic(this.dark ? 'night' : 'film') };
    const [mask] = await Promise.all([picture('assets/isle/mask.webp'), document.fonts.load('800 100px "Smooch Sans"')]);
    this.set('K', mask); this.pic = pic; this.ready = true;
    this.resize(); this.sky(this.dark);
    const [b, m, p] = await Promise.all([pic('board'), pic('manga'), pic('poster')]);
    this.set('B', b, true); this.set('M', m, true); this.set('P', p, true);
    this.all = true; this.draw();
  }

  // Day or night for the film panel.
  async sky(dark) {
    this.dark = dark; if (!this.ready) return;
    const n = dark ? 'night' : 'film', still = this.stills[n] ||= await this.pic(n);
    if (this.dark !== dark) return;
    this.film?.pause(); this.film = null; this.moving = 0;
    this.set('F', still, true); this.draw();
    if (calm.matches) return;
    const f = document.createElement('video');
    Object.assign(f, { muted: true, loop: true, playsInline: true, preload: 'auto', src: `assets/isle/${n}.mp4` });
    f.addEventListener('playing', () => { if (this.dark === dark) { this.film = f; if (!this.seen) f.pause(); this.run(); } }, { once: true });
    f.play().catch(() => {});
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

  letter() {
    const c = this.sheet ||= document.createElement('canvas'), W = c.width = this.canvas.width, H = c.height = this.canvas.height, g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    const rows = this.tall ? ['NOOR', 'FAREED'] : ['NOOR FAREED'], [, sy, , oy] = this.cover;
    const top = H * (this.tall ? .035 : .06), low = ((this.tall ? .50 : .565) - oy) / sy * H, gap = this.tall ? H * .022 : 0;
    g.font = '800 400px "Smooch Sans"'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    const box = rows.map(r => g.measureText(r)), wide = box.map(b => b.actualBoundingBoxLeft + b.actualBoundingBoxRight), high = box.map(b => b.actualBoundingBoxAscent);
    let k = wide.map(w => W * (this.tall ? .9 : .94) / w);
    const total = k.reduce((a, s, i) => a + s * high[i], 0) + gap * (rows.length - 1), fit = Math.min(1, (low - top) / total);
    let y = top + Math.max(0, this.tall ? 0 : (low - top - total * fit) * .35);
    rows.forEach((r, i) => {
      const s = k[i] * fit; y += high[i] * s;
      g.setTransform(s, 0, 0, s, (W - wide[i] * s) / 2 + box[i].actualBoundingBoxLeft * s, y);
      g.fillStyle = '#f00'; g.fillText(r, 0, 0);
      g.strokeStyle = '#0f0'; g.lineWidth = 2.6 * this.d / s; g.strokeText(r, 0, 0);
      g.lineWidth = 1.1 * this.d / s; g.strokeText(r, 3.5 * this.d / s, -3 * this.d / s);
      y += gap;
    });
    this.set('T', c);
  }

  run() { if (!this.going && this.seen && this.gl && !this.lost) { this.going = true; requestAnimationFrame(() => this.step()); } }
  step() {
    this.going = false; if (!this.seen || this.lost) return;
    let busy = !calm.matches;
    this.now = this.now.map((a, i) => { const d = this.want[i] - a; if (Math.abs(d) < .002) return this.want[i]; busy = true; return a + d * .11; });
    this.at += (this.aim - this.at) * .07;
    this.draw(); if (busy) this.run();
  }
  draw() {
    if (!this.ready || this.lost) return;
    const gl = this.gl, l = this.l, f = this.film;
    if (f && f.readyState > 1 && this.now[0] > .01) { if (f.currentTime !== this.last) { this.set('V', f); this.last = f.currentTime; } this.moving = Math.min(1, this.moving + .03); }
    const e = this.edges();
    gl.uniform4fv(l.cover, this.cover); gl.uniform3fv(l.edge, e); gl.uniform3fv(l.gutter, this.gutter);
    gl.uniform3fv(l.name, this.dark ? [.93, .95, 1] : [1, 1, 1]);
    gl.uniform1f(l.slant, this.slant); gl.uniform1f(l.gut, this.gut); gl.uniform1f(l.px, .75 / this.canvas.width);
    gl.uniform1f(l.t, calm.matches ? 0 : performance.now() / 1000 % 600); gl.uniform1f(l.moving, this.moving); gl.uniform1f(l.letters, 1);
    gl.uniform2f(l.shift, this.at * .006, 0); gl.uniform2f(l.size, this.w, this.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.onpanels(this.now);
    if (!this.shown) { this.shown = true; this.el.classList.add('live'); }
  }
}
