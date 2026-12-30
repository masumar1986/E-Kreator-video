// Studio animasi 9:16
const SPK = { Narator: ['#fff', 'Kore', '#e8773d'], 'Tokoh A': ['#9fdcff', 'Puck', '#3d8fe8'], 'Tokoh B': ['#ffe98a', 'Charon', '#d9534f'] };
const SFX = { '-': [], Pop: [[300, 900, .12, 'sine']], Whoosh: [[900, 120, .35, 'sawtooth']], Ding: [[1320, 1320, .6, 'sine']], Boing: [[180, 520, .4, 'triangle']], Klik: [[1800, 1200, .05, 'square']] };
const S = { id: '', scenes: [], i: 0, playing: false, tokoh: 'a cheerful toy character with a big round head, orange shirt, small glasses' };
let ac, raf, sources = [], recorder;
const audio = () => { ac = ac || new AudioContext(); ac.resume(); return ac; };

function pick(id) {
  const k = db.konten.find(x => x.id === id);
  S.id = id; S.i = 0;
  S.scenes = k ? (JSON.parse(k.hasil).adegan || []).map((a, n) => ({ teks: a.narasi || '', prompt: a.prompt_video || a.ide_visual || '', spk: 'Narator', sfx: n ? 'Whoosh' : 'Pop' })) : [];
}

function sfx(name, at, out) {
  (SFX[name] || []).forEach(([f1, f2, dur, type]) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, at); o.frequency.exponentialRampToValueAtTime(f2, at + dur);
    g.gain.setValueAtTime(type === 'sine' || type === 'triangle' ? .3 : .08, at); g.gain.exponentialRampToValueAtTime(.001, at + dur);
    o.connect(g); out.forEach(x => g.connect(x)); o.start(at); o.stop(at + dur); sources.push(o);
  });
}

async function toBuffer({ mimeType, data }) {
  const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  if (String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF') return audio().decodeAudioData(bytes.buffer);
  const pcm = new Int16Array(bytes.buffer), rate = Number(/rate=(\d+)/.exec(mimeType)?.[1] || 24000);
  const buf = audio().createBuffer(1, pcm.length, rate);
  buf.getChannelData(0).set(Float32Array.from(pcm, v => v / 32768));
  return buf;
}
const dur = s => s.buf ? s.buf.duration + .3 : 3;

function circle(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }

function draw(s, t) {
  const cv = $('#cv'); if (!cv || !s) return;
  const c = cv.getContext('2d'), p = Math.min(t / dur(s), 1), z = 1 + .06 * p;
  c.save(); c.translate(288, 512); c.scale(z, z); c.translate(-288, -512);
  if (s.img) {
    const k = Math.max(576 / s.img.width, 1024 / s.img.height), w = s.img.width * k, h = s.img.height * k;
    c.drawImage(s.img, (576 - w) / 2, (1024 - h) / 2, w, h);
  } else { // latar dan tokoh mainan sederhana
    c.fillStyle = '#41A2EC'; c.fillRect(0, 0, 576, 1024);
    c.fillStyle = '#589747'; c.fillRect(0, 640, 576, 384);
    [[70, 610], [500, 590]].forEach(([x, y]) => { c.fillStyle = '#8a5a3b'; c.fillRect(x - 10, y, 20, 90); circle(c, x, y, 65, '#4A7D3C'); });
    const bob = S.playing ? Math.sin(t * 6) * 4 : 0;
    c.fillStyle = SPK[s.spk][2]; c.beginPath(); c.roundRect(218, 500 + bob, 140, 170, 45); c.fill();
    c.fillRect(240, 660, 34, 80); c.fillRect(302, 660, 34, 80);
    circle(c, 288, 390 + bob, 130, '#ffd3ad');
    [240, 336].forEach(x => { circle(c, x, 375 + bob, 12, '#2D2A40'); circle(c, x, 420 + bob, 20, '#f7a8b8'); });
    c.fillStyle = '#7a2e2e'; c.beginPath(); c.ellipse(288, 438 + bob, 25, S.playing && Math.sin(t * 16) > 0 ? 20 : 6, 0, 0, 7); c.fill();
  }
  if (s.mark && (t > .3 || !S.playing)) {
    const [x, y] = s.mark;
    c.strokeStyle = c.fillStyle = '#e52b2b'; c.lineWidth = 10; c.beginPath(); c.arc(x, y, 70, 0, 7); c.stroke();
    const d = x > 288 ? -1 : 1;
    c.beginPath(); c.moveTo(x + d * 180, y - 130); c.lineTo(x + d * 75, y - 55); c.stroke();
    c.beginPath(); c.moveTo(x + d * 55, y - 40); c.lineTo(x + d * 110, y - 52); c.lineTo(x + d * 80, y - 94); c.fill();
  }
  c.restore();
  [0, 576].forEach(x => { const g = c.createLinearGradient(x, 0, x ? 476 : 100, 0); g.addColorStop(0, '#0005'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(x ? 476 : 0, 0, 100, 1024); });
  // subtitle: maksimal dua baris
  c.font = '800 34px "Plus Jakarta Sans",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round';
  const lines = [''];
  s.teks.split(/\s+/).forEach(w => { const l = lines.length - 1, n = (lines[l] + ' ' + w).trim(); if (c.measureText(n).width > 500 && lines[l]) lines.push(w); else lines[l] = n; });
  const pages = Math.ceil(lines.length / 2), at = Math.min(pages - 1, Math.floor(p * pages)) * 2;
  lines.slice(at, at + 2).forEach((l, i) => { const q = s.spk === 'Narator' ? l : `“${l}”`; c.lineWidth = 8; c.strokeStyle = '#000'; c.strokeText(q, 288, 720 + i * 44); c.fillStyle = SPK[s.spk][0]; c.fillText(q, 288, 720 + i * 44); });
}

function stop() {
  cancelAnimationFrame(raf); S.playing = false;
  sources.forEach(x => { try { x.stop(); } catch {} }); sources = [];
  if (recorder?.state === 'recording') recorder.stop();
}

function play(record) {
  stop(); if (!S.scenes.length) return;
  const a = audio(), cv = $('#cv'), dest = a.createMediaStreamDestination(), out = [a.destination, dest];
  const t0 = a.currentTime + .2; let at = 0;
  const times = S.scenes.map(s => {
    const start = at; at += dur(s);
    sfx(s.sfx, t0 + start, out);
    if (s.buf) { const src = a.createBufferSource(); src.buffer = s.buf; out.forEach(x => src.connect(x)); src.start(t0 + start + .1); sources.push(src); }
    return start;
  });
  S.playing = true; draw(S.scenes[0], 0);
  if (record) {
    const type = ['video/mp4', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    const stream = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
    const chunks = [];
    recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 5e6 });
    recorder.ondataavailable = e => chunks.push(e.data);
    recorder.onstop = () => { const l = $('#dl'); if (!l) return; l.href = URL.createObjectURL(new Blob(chunks, { type })); l.download = 'e-kreator.' + type.split('/')[1]; l.textContent = '⬇ Unduh video'; };
    recorder.start();
  }
  const loop = () => {
    const t = Math.max(0, a.currentTime - t0);
    if (t >= at || !$('#cv')) return stop();
    let i = times.length - 1; while (times[i] > t) i--;
    draw(S.scenes[i], t - times[i]); raf = requestAnimationFrame(loop);
  };
  loop();
}

views.Studio = () => {
  const s = S.scenes[S.i];
  setTimeout(() => draw(S.scenes[S.i], 0));
  const sel = (id, list, v) => `<select id="${id}">${list.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
  return card(`<label>Konten<select id="sKonten"><option value="">Pilih konten</option>${opsiKonten()}</select></label>`) + (s ? card(
    `<canvas id="cv" width="576" height="1024" style="width:100%;max-width:300px;display:block;margin:auto;border-radius:16px"></canvas>
     <p>${S.scenes.map((x, i) => `<button class="${i === S.i ? 'on' : 'alt'}" data-s="${i}">${i + 1}${x.buf ? ' 🔊' : ''}</button>`).join(' ')}</p>
     <label>Narasi<input id="sTeks" value="${esc(s.teks)}"></label>Pembicara${sel('sSpk', Object.keys(SPK), s.spk)}Efek suara${sel('sSfx', Object.keys(SFX), s.sfx)}
     <label>Gambar adegan (opsional)<input type="file" id="sImg" accept="image/*"></label><p><small>Ketuk kanvas untuk memberi lingkaran dan panah; ketuk lingkarannya untuk menghapus.</small></p>
     <label>Deskripsi tokoh (sama di semua adegan)<input id="sTokoh" value="${esc(S.tokoh)}"></label><button class="alt" data-st="prompt">Salin prompt 3D adegan ini</button>`) +
    card('<button data-st="voice">1. Buat suara</button> <button class="alt" data-st="play">2. Pratinjau</button> <button data-st="rec">3. Rekam video</button> <button class="alt" data-st="stop">Stop</button><p><a id="dl"></a></p>') : '');
};

document.addEventListener('change', e => {
  const t = e.target, s = S.scenes[S.i];
  if (t.id === 'sKonten') { stop(); pick(t.value); render(); $('#sKonten').value = t.value; return; }
  if (!s) return;
  if (t.id === 'sTeks') { s.teks = t.value; delete s.buf; }
  if (t.id === 'sSpk') { s.spk = t.value; delete s.buf; }
  if (t.id === 'sSfx') { s.sfx = t.value; const a = audio(); sfx(s.sfx, a.currentTime, [a.destination]); }
  if (t.id === 'sTokoh') S.tokoh = t.value;
  if (t.id === 'sImg' && t.files[0]) createImageBitmap(t.files[0]).then(i => { s.img = i; draw(s, 0); }).catch(() => toast('Gambar tidak bisa dibaca'));
  draw(s, 0);
});
document.addEventListener('click', e => {
  const s = S.scenes[S.i];
  if (e.target.dataset.page) stop();
  if (e.target.id === 'cv' && !S.playing) {
    const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) * 576 / r.width, y = (e.clientY - r.top) * 1024 / r.height;
    s.mark = s.mark && Math.hypot(x - s.mark[0], y - s.mark[1]) < 70 ? null : [x, y]; draw(s, 0);
  }
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.s) { stop(); S.i = Number(d.s); render(); $('#sKonten').value = S.id; }
  if (d.st === 'play') play(false);
  if (d.st === 'rec') play(true);
  if (d.st === 'stop') stop();
  if (d.st === 'prompt') navigator.clipboard.writeText(`Vertical 9:16 stylized 3D toy-like animation, medium shot at eye level, ${S.tokoh}, ${s.prompt}, clean low-poly background, soft warm sunlight from the upper side, long soft shadows, matte clay-plastic materials, saturated colors, subtle side vignette, very gentle push-in. No text, no watermark, no logo.`).then(() => toast('Tersalin!'));
  if (d.st === 'voice') { audio(); run(b, async () => {
    for (const x of S.scenes) if (!x.buf && x.teks.trim()) x.buf = await toBuffer(await api('suara', { teks: x.teks, voice: SPK[x.spk][1] }));
    if (page === 'Studio') { render(); $('#sKonten').value = S.id; }
  }); }
});
// pertahankan pilihan konten setelah halaman digambar ulang
document.addEventListener('click', e => { if (e.target.dataset.page === 'Studio' && S.id) $('#sKonten').value = S.id; });
render(); // tampilkan menu Studio segera
