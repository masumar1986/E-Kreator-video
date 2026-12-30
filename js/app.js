const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const PLAT = ['YouTube', 'Instagram', 'TikTok', 'Facebook'];
const BG = ['#F4F1FF', '#FFF3EA', '#EEF9F7', '#EEF6FF', '#FFF0F4'];
let db = { konten: [], jadwal: [], performa: [] }, page = 'Beranda', aktif = null, copies = [];
const store = (k, v) => v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v);

function toast(m) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(t.h); t.h = setTimeout(() => t.style.display = 'none', 4000); }
async function api(action, data) {
  const r = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: store('key'), action, data }) });
  const j = await r.json();
  if (!j.success) throw new Error(j.message);
  return j.data;
}
async function run(btn, fn) {
  if (btn) btn.disabled = true;
  toast('Memproses…');
  try { await fn(); toast('Berhasil'); } catch (e) { toast('Gagal: ' + e.message); }
  if (btn) btn.disabled = false;
}
const load = async () => { db = await api('list'); render(); };
const card = h => `<section class="card">${h}</section>`;
const copy = (label, v) => { const s = Array.isArray(v) ? v.join('\n') : String(v ?? ''); copies.push(s); return `<b>${label}</b><p>${esc(s)}</p><button class="alt" data-copy="${copies.length - 1}">Salin</button><br>`; };
const judul = id => esc(db.konten.find(k => k.id === id)?.topik || '-');
const opsi = a => a.map(x => `<option>${x}</option>`).join('');
const opsiKonten = () => db.konten.map(k => `<option value="${esc(k.id)}">${esc(k.topik)}</option>`).join('');
const tgl = d => new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

function detail(k) {
  const h = JSON.parse(k.hasil), y = h.youtube || {}, i = h.instagram || {}, t = h.tiktok || {};
  return card(`<h2>${esc(k.topik)}</h2>`) +
    card('<h3>YouTube</h3>' + copy('Judul', y.judul) + copy('Deskripsi', y.deskripsi) + copy('Poin naskah', y.poin_naskah)) +
    card('<h3>Instagram</h3>' + copy('Caption', i.caption) + copy('Hashtag', i.hashtag) + copy('Ide story', i.ide_story)) +
    card('<h3>TikTok</h3>' + copy('Hook', t.hook) + copy('Naskah', t.naskah) + copy('Hashtag', t.hashtag)) +
    card('<h3>Facebook</h3>' + copy('Caption', h.facebook?.caption)) +
    card('<h3>Skrip per adegan</h3>' + (h.adegan || []).map(a => copy('Detik ' + esc(a.detik), `Narasi: ${a.narasi}\nVisual: ${a.ide_visual}\nKlip: ${a.saran_klip}\nPrompt: ${a.prompt_video}`)).join('') + copy('Backsound', h.backsound) + copy('Ide thumbnail', h.ide_thumbnail)) +
    card(`<h3>Video</h3><p>Salin prompt adegan ke alat pembuat video, lalu simpan tautan hasilnya.</p>${/^https:\/\//.test(k.video) ? `<a href="${esc(k.video)}" target="_blank" rel="noopener">Buka video</a>` : ''}<input id="url" placeholder="https://..."><button id="saveVideo">Simpan tautan</button>`);
}

const views = {
  Beranda() {
    const m = new Date().toISOString().slice(0, 7);
    const n = db.konten.filter(k => k.video && String(k.tanggal).startsWith(m)).length;
    return card(`<h2>Video bulan ini: ${n} / 30</h2><progress max="30" value="${n}" style="width:100%"></progress><p>Total ide: ${db.konten.length}</p>`);
  },
  Buat() {
    return card(`<form id="fBuat"><label>Topik utama<input name="topik" required maxlength="200"></label><label>Target audiens<input name="audiens" required maxlength="200"></label><label>Nada<select name="nada">${opsi(['Santai', 'Edukatif', 'Lucu', 'Formal'])}</select></label><button>Buat Konten</button></form>`) + (aktif ? detail(aktif) : '');
  },
  Pustaka() {
    return card(`<input id="cari" placeholder="Cari topik, nada, atau tanggal"><table><tbody>${db.konten.map(k => `<tr><td>${esc(k.topik)}<br><small>${tgl(k.tanggal)} · ${esc(k.nada)} · ${k.video ? 'Ada video' : 'Belum ada video'}</small></td><td><button data-open="${esc(k.id)}">Buka</button></td></tr>`).join('')}</tbody></table>`);
  },
  Jadwal() {
    return card(`<form id="fJadwal"><select name="konten" required>${opsiKonten()}</select><select name="platform">${opsi(PLAT)}</select><input type="datetime-local" name="waktu" required><button>Tambah jadwal</button></form>`) +
      card('<table>' + [...db.jadwal].sort((a, b) => new Date(a.waktu) - new Date(b.waktu)).map(j => `<tr><td>${judul(j.konten)}<br><small>${esc(j.platform)} · ${tgl(j.waktu)} · ${esc(j.status)}</small></td><td>${j.status === 'Menunggu' ? `<button data-done="${esc(j.id)}">Sudah diunggah</button>` : ''}</td></tr>`).join('') + '</table>');
  },
  Performa() {
    const sum = PLAT.map(p => [p, db.performa.filter(x => x.platform === p).reduce((a, x) => a + Number(x.tayangan), 0)]);
    const max = Math.max(1, ...sum.map(s => s[1]));
    return card(`<form id="fPerforma"><select name="konten" required>${opsiKonten()}</select><select name="platform">${opsi(PLAT)}</select>${['tayangan', 'suka', 'komentar', 'bagikan'].map(f => `<input type="number" min="0" name="${f}" placeholder="${f}" required>`).join('')}<button>Simpan</button></form>`) +
      card('<h3>Tayangan per platform</h3>' + sum.map(([p, v]) => `<div class="bar" style="width:${Math.max(30, v / max * 100)}%">${p}: ${v}</div>`).join(''));
  },
  Pengaturan() {
    return card('<h3>Warna latar</h3>' + BG.map(c => `<button class="sw" style="background:${c}" data-bg="${c}" aria-label="Latar ${c}"></button>`).join('') + '<p></p><button class="alt" id="logout">Keluar</button>');
  }
};

function render() {
  copies = [];
  if (!store('key')) {
    $('#nav').innerHTML = '';
    $('#main').innerHTML = card('<form id="fKey"><label>Kunci aplikasi<input name="key" type="password" required></label><button>Masuk</button></form>');
    return;
  }
  $('#nav').innerHTML = Object.keys(views).map(v => `<button class="${v === page ? 'on' : 'alt'}" data-page="${v}">${v}</button>`).join('');
  $('#main').innerHTML = views[page]();
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.page) { page = d.page; render(); }
  if (d.copy) navigator.clipboard.writeText(copies[d.copy]).then(() => toast('Tersalin!'));
  if (d.open) { aktif = db.konten.find(k => k.id === d.open); page = 'Buat'; render(); }
  if (d.bg) { store('bg', d.bg); document.documentElement.style.setProperty('--bg', d.bg); }
  if (d.done) run(b, async () => { await api('selesai', { id: d.done }); await load(); });
  if (b.id === 'saveVideo') run(b, async () => { const url = $('#url').value.trim(); await api('video', { id: aktif.id, url }); aktif.video = url; await load(); });
  if (b.id === 'logout') { localStorage.removeItem('key'); db = { konten: [], jadwal: [], performa: [] }; aktif = null; render(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'cari') document.querySelectorAll('tbody tr').forEach(r => r.hidden = !r.textContent.toLowerCase().includes(e.target.value.toLowerCase()));
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, d = Object.fromEntries(new FormData(f)), b = f.querySelector('button');
  if (f.id === 'fKey') { store('key', d.key.trim()); return run(b, async () => { try { await load(); } catch (x) { localStorage.removeItem('key'); throw x; } }); }
  run(b, async () => {
    if (f.id === 'fBuat') aktif = await api('generate', d);
    if (f.id === 'fJadwal') await api('jadwal', { ...d, waktu: new Date(d.waktu).toISOString() });
    if (f.id === 'fPerforma') await api('performa', d);
    await load();
  });
});
document.documentElement.style.setProperty('--bg', store('bg') || BG[0]);
render();
if (store('key')) run(null, load);
