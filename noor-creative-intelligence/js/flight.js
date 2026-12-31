// The flight: short films that scroll plays frame by frame, forwards and back.
// Where the browser can decode video by itself (WebCodecs) every frame is exact. Elsewhere a
// <video> is seeked, and if nothing can play, each world is one still picture.

// Just enough MP4: the sample table and the decoder settings of the one video track.
function readFilm(buf) {
  const d = new DataView(buf), name = o => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
  const find = (path, from = 0, to = buf.byteLength) => {
    for (let o = from; o + 8 <= to;) {
      let n = d.getUint32(o), h = 8; if (n === 1) { n = Number(d.getBigUint64(o + 8)); h = 16; } if (n < 8) break;
      if (name(o + 4) === path[0]) return path.length > 1 ? find(path.slice(1), o + h, o + n) : [o + h, o + n];
      o += n;
    }
    return null;
  };
  const table = find(['moov', 'trak', 'mdia', 'minf', 'stbl']), part = n => find([n], ...table)[0];
  const sd = part('stsd') + 8, entry = [sd + 8 + 78, sd + d.getUint32(sd)], [ca, cb] = find(['avcC'], ...entry), avcC = new Uint8Array(buf, ca, cb - ca);
  const width = d.getUint16(sd + 8 + 24), height = d.getUint16(sd + 8 + 26);
  const sizes = part('stsz'), fixed = d.getUint32(sizes + 4), count = d.getUint32(sizes + 8), size = i => fixed || d.getUint32(sizes + 12 + i * 4);
  const co = part('stco'), chunks = d.getUint32(co + 4), sc = part('stsc'), runs = d.getUint32(sc + 4);
  const keys = new Set(), ss = find(['stss'], ...table); if (ss) for (let i = 0, n = d.getUint32(ss[0] + 4); i < n; i++) keys.add(d.getUint32(ss[0] + 8 + i * 4) - 1);
  const samples = []; let run = 0;
  for (let c = 0; c < chunks; c++) {
    while (run + 1 < runs && d.getUint32(sc + 8 + (run + 1) * 12) <= c + 1) run++;
    let at = d.getUint32(co + 8 + c * 4);
    for (let k = d.getUint32(sc + 12 + run * 12); k-- && samples.length < count;) { const i = samples.length, n = size(i); samples.push({ data: new Uint8Array(buf, at, n), key: !ss || keys.has(i) }); at += n; }
  }
  const hex = n => n.toString(16).padStart(2, '0');
  return { samples, width, height, codec: `avc1.${hex(avcC[1])}${hex(avcC[2])}${hex(avcC[3])}`, description: avcC };
}

class Flight {
  constructor(canvas, clips) {
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false, desynchronized: false });
    this.films = clips.map(src => ({ src })); this.clip = -1; this.at = -1; this.fed = -1; this.shown = '';
    this.exact = 'VideoDecoder' in window && 'EncodedVideoChunk' in window;
  }

  // One film after the other, so the first is ready soonest.
  async load() {
    for (const f of this.films) {
      try {
        const r = await fetch(f.src); if (!r.ok) throw 0;
        const buf = await r.arrayBuffer();
        if (this.exact) { f.film = readFilm(buf); if (f === this.films[0]) this.exact = (await VideoDecoder.isConfigSupported(this.config(f.film))).supported; }
        if (!this.exact) this.tape(f, URL.createObjectURL(new Blob([buf], { type: 'video/mp4' })));
      } catch { this.tape(f, f.src); }
      this.again?.();
    }
  }
  config(film) { return { codec: film.codec, codedWidth: film.width, codedHeight: film.height, description: film.description, optimizeForLatency: true }; }
  tape(f, src) {
    const v = f.video = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src });
    v.addEventListener('loadedmetadata', () => { f.length = v.duration; this.again?.(); });
    v.addEventListener('loadeddata', () => { if (this.clip === this.films.indexOf(f)) this.paint(v, v.videoWidth, v.videoHeight); });
    v.addEventListener('seeked', () => { f.busy = false; if (this.clip === this.films.indexOf(f)) { this.paint(v, v.videoWidth, v.videoHeight); if (Math.abs(f.goal - v.currentTime) > .03) this.seek(f); } });
    v.load();
  }
  seek(f) { if (f.busy) return; f.busy = true; f.video.currentTime = f.goal; }

  // Show clip i at q (0 to 1).
  show(i, q) {
    const f = this.films[i]; if (!f) return false;
    if (f.video) {
      if (!f.length) return false;
      this.clip = i; f.goal = Math.min(f.length - .05, q * f.length); if (Math.abs(f.goal - f.video.currentTime) > .02) this.seek(f);
      return this.shown.startsWith(i + ':');
    }
    if (!f.film) return false;
    const n = f.film.samples.length, at = Math.min(n - 1, Math.max(0, Math.round(q * (n - 1))));
    if (i !== this.clip) { this.clip = i; this.fed = -1; this.at = -1; this.fresh(f.film); }
    if (at !== this.at) { this.at = at; this.feed(f.film); }
    return this.shown.startsWith(i + ':');
  }
  fresh(film) {
    if (this.dec && this.dec.state !== 'closed') { if (this.is === film.codec + film.width) this.dec.reset(); else { this.dec.close(); this.dec = null; } }
    this.dec ||= new VideoDecoder({ output: fr => this.out(fr), error: () => { this.dec = null; this.fed = -1; } });
    this.dec.configure(this.config(film)); this.is = film.codec + film.width; this.fed = -1;
  }
  feed(film) {
    if (!this.dec || this.dec.state === 'closed') this.fresh(film);
    let key = this.at; while (key > 0 && !film.samples[key].key) key--;
    let from = this.fed + 1;
    if (this.at <= this.fed || key > from) { if (this.at === this.fed) return; if (this.dec.decodeQueueSize > 2) this.fresh(film); from = key; }
    if (this.fed < 0 || this.drained) { from = key; this.drained = false; }
    for (let k = from; k <= this.at; k++) this.dec.decode(new EncodedVideoChunk({ type: film.samples[k].key ? 'key' : 'delta', timestamp: k * 1000 + this.clip * 1e6, data: film.samples[k].data }));
    this.fed = this.at;
    // Some decoders hold the last frame back until they are told there is no more.
    clearTimeout(this.late); this.late = setTimeout(() => { if (this.shown !== this.clip + ':' + this.at && this.dec?.state === 'configured') { this.drained = true; this.dec.flush().catch(() => {}); } }, 60);
  }
  out(fr) {
    const clip = Math.floor(fr.timestamp / 1e6), at = Math.round(fr.timestamp % 1e6 / 1000);
    // Going forwards every frame is shown; going back only the one that was asked for.
    if (clip === this.clip && (at === this.at || (at < this.at && at > (this.last ?? -1) && this.shown.startsWith(clip + ':')))) { this.paint(fr, fr.displayWidth, fr.displayHeight); this.shown = clip + ':' + at; }
    if (at === this.at) this.last = at;
    fr.close();
  }
  paint(src, w, h) {
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    this.g.drawImage(src, 0, 0, w, h); if (src.nodeName) this.shown = this.clip + ':still';
  }
}
