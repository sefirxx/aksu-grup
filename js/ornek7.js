// Örnek 7 — örnek 6'nın senaryosu ve düzeni, gerçek görüntüyle. Birim sayfasında kaydırdıkça
// WebP kareleri tuvale çizilir (kareler tools/kare-hazirla7.mjs ile üretilir). Ana sayfada üç bölmede
// kısa videolar döner. Menü, sayfa geçişleri ve duraklar örnek 6'daki gibidir.
import { gsap } from 'gsap';
import { KARELER7 } from './kareler7.js';

await Promise.race([document.fonts.load('600 100px Oswald'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});

const kok = document.documentElement;
const tuval = document.querySelector('.dunya');
const ctx = tuval.getContext('2d');
const duragan = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sinirla = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const karistir = (a, b, t) => a + (b - a) * t;

/* ---------- Birimler: zamanlar saniye cinsinden (görüntünün kendi süresi) ---------- */
// duraklar: [ad, tıklayınca gidilecek an, durağın başladığı an]; saat: [an, günün dakikası]
const BOLUMLER = {
  lojistik: {
    duraklar: [['Yükleme', 2.4, 0], ['Yol', 11.5, 8.5], ['Tünel', 18.2, 15.5]],
    saat: [[0, 350], [3.5, 365], [9, 395], [16, 520], [19, 545]],
  },
  gumruk: {
    duraklar: [['Yol', 1.8, 0], ['Tarama', 5.6, 3.9], ['Onay', 9.2, 7.4]],
    saat: [[0, 700], [9.5, 760]],
  },
  ticaret: {
    duraklar: [['Liman', 3, 0], ['Gemiye yükleme', 9.4, 7.2], ['Açık deniz', 14.2, 11.9]],
    saat: [[0, 1110], [7.9, 1150], [11.9, 1185], [15.9, 1440 + 150]],
  },
};
for (const [ad, B] of Object.entries(BOLUMLER)) {
  B.adet = KARELER7[ad]?.adet ?? 1;
  B.sure = KARELER7[ad]?.sure ?? 1;
  // görüntüsü henüz olmayan durakları gösterme (ör. yeni klip gelmeden)
  B.duraklar = B.duraklar.filter((d) => d[2] < B.sure - 0.5);
  B.uzunluk = Math.max(3, B.sure / 3.4); // kaç ekran boyu kaydırma
}

/* ---------- Kare yükleyici: önce seyrek, sonra sık; eksik karede en yakın yüklü kare çizilir ---------- */
const yukleyiciler = new Map();
function yukleyici(birim, tur) {
  const anahtar = `${birim}/${tur}`;
  if (yukleyiciler.has(anahtar)) return yukleyiciler.get(anahtar);
  const adet = BOLUMLER[birim].adet;
  const kareler = new Array(adet);
  const sira = [];
  const istenen = new Set();
  for (const adim of [adet, 16, 8, 4, 2, 1]) {
    for (let i = 0; i < adet; i += adim) if (!istenen.has(i)) { istenen.add(i); sira.push(i); }
  }
  if (!istenen.has(adet - 1)) sira.push(adet - 1);
  let imlec = 0;
  const y = {
    kareler,
    yuklu: 0,
    enYakin(i) {
      for (let d = 0; d < adet; d++) {
        if (kareler[i - d]) return kareler[i - d];
        if (kareler[i + d]) return kareler[i + d];
      }
      return null;
    },
  };
  const sonraki = () => {
    if (imlec >= sira.length) return;
    const i = sira[imlec++];
    const img = new Image();
    img.decoding = 'async';
    img.src = `kareler7/${birim}/${tur}/f_${String(i + 1).padStart(4, '0')}.webp`;
    img.decode()
      .then(() => { kareler[i] = img; y.yuklu++; if (acik === birim) kirli = true; })
      .catch(() => {}) // eksik kare akışı durdurmaz
      .finally(sonraki);
  };
  for (let k = 0; k < 6; k++) sonraki();
  yukleyiciler.set(anahtar, y);
  return y;
}

/* ---------- Tuval ---------- */
let W = 0;
let H = 0;
let kirli = true;
function boyutla() {
  const oran = Math.min(devicePixelRatio || 1, 1.5);
  W = tuval.clientWidth || innerWidth;
  H = tuval.clientHeight || innerHeight;
  tuval.width = Math.round(W * oran);
  tuval.height = Math.round(H * oran);
  ctx.setTransform(oran, 0, 0, oran, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  kirli = true;
}
new ResizeObserver(boyutla).observe(tuval);
boyutla();

function kapla(img, alfa) {
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const w = img.naturalWidth * s;
  const h = img.naturalHeight * s;
  ctx.globalAlpha = alfa;
  ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  ctx.globalAlpha = 1;
}

/* ---------- Birim sayfası ---------- */
const birimEl = document.querySelector('.birim');
const yol = document.querySelector('.yol');
const vitrin = document.querySelector('.vitrin');
const saatEl = document.querySelector('.saat');
const anlar = [...document.querySelectorAll('.an')].map((el) => ({ el, ad: el.dataset.bolum, bas: +el.dataset.bas, son: +el.dataset.son }));
const cizelge = document.querySelector('.cizelge');
let acik = null;
let aktif = null; // açık birimin yükleyicisi
let p = 0;
let cizilenP = -1;
let duraklar = [];

const yolBoyu = () => Math.max(1, yol.offsetHeight - vitrin.offsetHeight);
const kaydir = (top) => scrollTo({ top, behavior: duragan ? 'instant' : 'smooth' });
document.querySelector('.atla').addEventListener('click', () => kaydir(yol.offsetHeight - ust.offsetHeight + 12));

let sonSaat = '';
function saatYaz(t) {
  const S = BOLUMLER[acik].saat;
  let i = 0;
  while (i < S.length - 2 && t > S[i + 1][0]) i++;
  const dk = Math.round(karistir(S[i][1], S[i + 1][1], sinirla((t - S[i][0]) / (S[i + 1][0] - S[i][0]))) / 5) * 5;
  const metin = `${Math.floor(dk / 1440) + 1}. gün, ${String(Math.floor(dk / 60) % 24).padStart(2, '0')}:${String(dk % 60).padStart(2, '0')}`;
  if (metin !== sonSaat) saatEl.textContent = sonSaat = metin;
}

function yazilariGuncelle(t) {
  const B = BOLUMLER[acik];
  // görüntüsü olan son yazı sona kadar kalır (yeni klip gelmemişken de)
  const sonAn = anlar.filter((n) => n.ad === acik && n.bas < B.sure).at(-1);
  for (const n of anlar) {
    let g = 0;
    if (n.ad === acik && n.bas < B.sure) {
      const son = n === sonAn ? B.sure : Math.min(n.son, B.sure);
      const pay = Math.max(0.3, (son - n.bas) * 0.18);
      const giris = n.bas <= 0.001 ? 1 : sinirla((t - n.bas) / pay);
      const cikis = son >= B.sure - 0.01 ? (t >= n.bas ? 1 : 0) : sinirla((son - t) / pay);
      g = Math.min(giris, cikis);
    }
    n.el.style.opacity = g.toFixed(3);
    n.el.style.visibility = g > 0.02 ? 'visible' : 'hidden';
    n.el.style.transform = `translateY(${((1 - g) * 30).toFixed(1)}px)`;
  }
  duraklar.forEach((d, i) => {
    const bitis = duraklar[i + 1]?.bas ?? B.sure;
    d.el.setAttribute('aria-current', String(t >= d.bas && (t < bitis || i === duraklar.length - 1)));
    d.el.style.setProperty('--dolu', sinirla((t - d.bas) / (bitis - d.bas)).toFixed(3));
  });
}

function bolumuCiz(dt) {
  const B = BOLUMLER[acik];
  const istenen = sinirla(scrollY / yolBoyu());
  p = duragan ? istenen : p + (istenen - p) * (1 - Math.exp(-dt * 7));
  if (Math.abs(istenen - p) < 0.00005) p = istenen;
  const t = p * B.sure;
  saatYaz(t);
  yazilariGuncelle(t);

  if (!kirli && Math.abs(p - cizilenP) < 0.00005) return;
  // iki kare arasında kesirli geçiş: kaydırma yavaşken de akıcı görünür
  const f = p * (B.adet - 1);
  const i0 = Math.floor(f);
  const a = aktif.enYakin(i0);
  if (!a) return;
  ctx.fillStyle = '#050a14';
  ctx.fillRect(0, 0, W, H);
  kapla(a, 1);
  const b = aktif.kareler[i0 + 1];
  if (b && aktif.kareler[i0] && f - i0 > 0.02) kapla(b, f - i0);
  tuval.classList.add('hazir');
  cizilenP = p;
  kirli = false;
}

/* ---------- Ana sayfa: üç bölme ---------- */
const kapilarEl = document.querySelector('.kapilar');
const kapilar = [...document.querySelectorAll('.kapi')];
const videolar = kapilar.map((k) => k.querySelector('video'));
function videolariOynat(acikMi) {
  for (const v of videolar) {
    if (acikMi && !duragan) v.play().catch(() => {});
    else v.pause();
  }
}

/* ---------- Sayfalar: adres çubuğundaki #ad hangisinin gösterileceğini söyler ---------- */
const SAYFALAR = {
  '': { baslik: 'AKSU GRUP: Lojistik, Gümrükleme, Dış Ticaret' },
  lojistik: { bolum: 'lojistik', baslik: 'Lojistik | AKSU GRUP' },
  gumrukleme: { bolum: 'gumruk', baslik: 'Gümrükleme | AKSU GRUP' },
  'dis-ticaret': { bolum: 'ticaret', baslik: 'Dış Ticaret | AKSU GRUP' },
  iletisim: { baslik: 'İletişim | AKSU GRUP' },
};
const iletisimEl = document.querySelector('.iletisim');
const ust = document.querySelector('.ust');
const menu = [...ust.querySelectorAll('nav a')];
const adresteki = () => (Object.hasOwn(SAYFALAR, location.hash.slice(1)) ? location.hash.slice(1) : '');
const dikEkran = () => innerWidth / innerHeight < 0.85;

function goster(ad) {
  const { bolum, baslik } = SAYFALAR[ad];
  acik = bolum ?? null;
  document.title = baslik;
  kok.dataset.gorunum = bolum ? 'birim' : ad === 'iletisim' ? 'iletisim' : 'ana';
  kapilarEl.hidden = kok.dataset.gorunum !== 'ana';
  birimEl.hidden = !bolum;
  iletisimEl.hidden = ad !== 'iletisim';
  for (const a of menu) {
    if (a.dataset.sayfa === ad) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  scrollTo({ top: 0, behavior: 'instant' });
  kapilar.forEach((k) => { k.style.flexGrow = 1; });
  videolariOynat(!kapilarEl.hidden);

  if (bolum) {
    const B = BOLUMLER[bolum];
    for (const el of birimEl.querySelectorAll('.bilgi')) el.hidden = el.dataset.bolum !== bolum;
    for (const el of birimEl.querySelectorAll('.diger a')) el.hidden = el.dataset.bolum === bolum;
    cizelge.replaceChildren();
    duraklar = B.duraklar.map(([metin, hedef, bas]) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.textContent = metin;
      el.addEventListener('click', () => kaydir(sinirla(hedef / B.sure) * yolBoyu()));
      cizelge.append(el);
      return { el, bas };
    });
    yol.style.height = `${(B.uzunluk + 1) * 100}svh`;
    aktif = yukleyici(bolum, dikEkran() ? 'm' : 'd');
    p = 0;
    cizilenP = -1;
    kirli = true;
    tuval.classList.remove('hazir');
  }
  boyutla();
  ustuBoya();
}

// sahne geçildikten sonra menünün arkası dolar
function ustuBoya() {
  ust.classList.toggle('dolu', Boolean(acik) && scrollY > yol.offsetHeight - 170);
}
addEventListener('scroll', ustuBoya, { passive: true });

// ekran yatay/dik değişirse doğru kare setine geç
matchMedia('(max-aspect-ratio: 85/100)').addEventListener('change', () => {
  if (acik) { aktif = yukleyici(acik, dikEkran() ? 'm' : 'd'); kirli = true; }
});

// perde kapanır, sayfa değişir, perde açılır
const perde = document.querySelector('.gecis');
let gecis = null;
addEventListener('hashchange', () => {
  gecis?.kill();
  const k = duragan ? 0 : 1;
  gecis = gsap.timeline()
    .to(perde, { opacity: 1, duration: 0.18 * k, ease: 'power2.in' })
    .call(() => goster(adresteki()))
    .to(perde, { opacity: 0, duration: 0.4 * k, ease: 'power2.out' }, `+=${0.06 * k}`);
});
// bulunulan sayfanın bağlantısına tekrar basılırsa başa dön
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a && a.getAttribute('href').slice(1) === adresteki()) {
    e.preventDefault();
    scrollTo({ top: 0, behavior: duragan ? 'instant' : 'smooth' });
  }
});

// üzerine gelinen bölme genişler, videosu biraz hızlanır
kapilar.forEach((el, i) => {
  const bag = el.querySelector('.ac');
  const uzerine = () => {
    if (innerWidth > 760) gsap.to(kapilar, { flexGrow: (n) => (n === i ? 1.6 : 1), duration: 0.65, ease: 'expo.out', overwrite: true });
    videolar.forEach((v, n) => { v.playbackRate = n === i ? 1.35 : 1; });
  };
  bag.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') uzerine(); });
  bag.addEventListener('focus', () => { if (bag.matches(':focus-visible')) uzerine(); });
});
kapilarEl.addEventListener('pointerleave', () => {
  gsap.to(kapilar, { flexGrow: 1, duration: 0.65, ease: 'expo.out', overwrite: true });
  videolar.forEach((v) => { v.playbackRate = 1; });
});

// sekme arka plandayken videolar dursun
document.addEventListener('visibilitychange', () => videolariOynat(!document.hidden && !kapilarEl.hidden));

/* ---------- Döngü ---------- */
let onceki = 0;
function dongu(ms) {
  const dt = Math.min(0.05, onceki ? (ms - onceki) / 1000 : 0);
  onceki = ms;
  // görüntü ekrandan çıktıysa çizme: hizmetler okunurken bilgisayar yorulmasın
  if (acik && scrollY < yol.offsetHeight) bolumuCiz(dt);
  requestAnimationFrame(dongu);
}
requestAnimationFrame(dongu);

goster(adresteki());
document.body.classList.add('hazir');

// ana sayfadayken birimlerin ilk karelerini önceden yükle: tıklayınca boş ekran görünmesin
const onYukle = () => {
  for (const ad of Object.keys(BOLUMLER)) {
    const img = new Image();
    img.src = `kareler7/${ad}/${dikEkran() ? 'ilk-m' : 'ilk'}.webp`;
  }
};
if ('requestIdleCallback' in window) requestIdleCallback(onYukle, { timeout: 2000 });
else setTimeout(onYukle, 1500);
