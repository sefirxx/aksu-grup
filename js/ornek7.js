// Örnek 7 — ana sayfada üç bölmede kısa videolar döner. Birim sayfası açılınca sahnenin videosu kendi kendine
// oynar, bitince son karede durur; aşağı kaydırınca doğrudan hizmetlere inilir. Videolar tools/video-hazirla7.mjs
// ile üretilir. (Kaydırdıkça ilerleyen eski hâli: yedek/ornek7-kaydirmali/)
import { gsap } from 'gsap';
import { tabelalariCiz } from './o7/tabelalar.js';

await Promise.race([document.fonts.load('600 100px Oswald'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});

const kok = document.documentElement;
// Windows'ta "animasyon efektleri" kapalıysa geçişler yumuşatılmaz; videolar yine oynar, "Duraklat" ile durdurulur
const duragan = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sinirla = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const karistir = (a, b, t) => a + (b - a) * t;

/* ---------- Birimler: zamanlar saniye cinsinden (görüntünün kendi süresi) ---------- */
// duraklar: [ad, başladığı an]; saat: [an, günün dakikası]
const BOLUMLER = {
  lojistik: {
    sure: 19,
    duraklar: [['Yükleme', 0], ['Yol', 8.5], ['Tünel', 15.5]],
    saat: [[0, 350], [3.5, 365], [9, 395], [16, 520], [19, 545]],
  },
  gumruk: {
    sure: 9.45,
    duraklar: [['Yol', 0], ['Tarama', 3.9], ['Onay', 7.4]],
    saat: [[0, 700], [9.5, 760]],
  },
  ticaret: {
    sure: 15.9,
    duraklar: [['Liman', 0], ['Gemiye yükleme', 7.2], ['Açık deniz', 11.9]],
    saat: [[0, 1110], [7.9, 1150], [11.9, 1185], [15.9, 1440 + 150]],
  },
};
/* ---------- Birim sayfası ---------- */
const birimEl = document.querySelector('.birim');
const vitrin = document.querySelector('.vitrin');
const saatEl = document.querySelector('.saat');
const anlar = [...document.querySelectorAll('.an')].map((el) => ({ el, ad: el.dataset.bolum, bas: +el.dataset.bas, son: +el.dataset.son }));
const cizelge = document.querySelector('.cizelge');
const sahne = document.querySelector('.sahne');
const oynatDugmesi = document.querySelector('.oynat');
const durdurDugmesi = document.querySelector('.durdur');
let acik = null;
let duraklar = [];
let durduruldu = false; // ziyaretçi "Duraklat" dediyse kendiliğinden yeniden başlatma

const kaydir = (top) => scrollTo({ top, behavior: duragan ? 'instant' : 'smooth' });
document.querySelector('.atla:not(.oynat)').addEventListener('click', () => kaydir(vitrin.offsetHeight - ust.offsetHeight + 12));

const sahneGorunur = () => Boolean(acik) && !document.hidden && scrollY < vitrin.offsetHeight * 0.9;
function sahneyiAyarla() {
  if (sahneGorunur() && !durduruldu && !sahne.ended) sahne.play().catch(() => {});
  else if (!sahne.paused && !sahne.ended) sahne.pause();
}
function oynatDugmesiniYaz() {
  oynatDugmesi.textContent = sahne.ended ? 'Yeniden Oynat' : durduruldu ? 'Oynat' : 'Duraklat';
}
oynatDugmesi.addEventListener('click', () => {
  if (sahne.ended) sahne.currentTime = 0;
  else durduruldu = !durduruldu;
  if (sahne.currentTime === 0) durduruldu = false;
  sahneyiAyarla();
  oynatDugmesiniYaz();
});
sahne.addEventListener('ended', oynatDugmesiniYaz);
sahne.addEventListener('play', oynatDugmesiniYaz);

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

/* ---------- Ana sayfa: üç bölme ---------- */
const kapilarEl = document.querySelector('.kapilar');
const kapilar = [...document.querySelectorAll('.kapi')];
const videolar = kapilar.map((k) => k.querySelector('video'));
function videolariOynat(acikMi) {
  for (const v of videolar) {
    if (acikMi && !durduruldu) v.play().catch(() => {});
    else v.pause();
  }
}

const anaVideolar = () => videolariOynat(!document.hidden && !kapilarEl.hidden);
durdurDugmesi.addEventListener('click', () => {
  durduruldu = !durduruldu;
  durdurDugmesi.textContent = durduruldu ? 'Videoları oynat' : 'Videoları durdur';
  anaVideolar();
});
// telefon pil tasarrufundayken video kendiliğinden başlamayabilir: ilk dokunuşta yeniden dene
addEventListener('pointerdown', () => { anaVideolar(); if (acik) sahneyiAyarla(); }, { once: true });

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
  durduruldu = false;
  durdurDugmesi.hidden = kapilarEl.hidden;
  durdurDugmesi.textContent = 'Videoları durdur';
  anaVideolar();

  if (bolum) {
    const B = BOLUMLER[bolum];
    for (const el of birimEl.querySelectorAll('.bilgi')) el.hidden = el.dataset.bolum !== bolum;
    for (const el of birimEl.querySelectorAll('.diger a')) el.hidden = el.dataset.bolum === bolum;
    cizelge.replaceChildren();
    duraklar = B.duraklar.map(([metin, bas]) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.textContent = metin;
      el.addEventListener('click', () => {
        sahne.currentTime = bas;
        durduruldu = false;
        sahneyiAyarla();
        oynatDugmesiniYaz();
      });
      cizelge.append(el);
      return { el, bas };
    });
    sahneYukle();
  } else {
    sahne.pause();
  }
  ustuBoya();
}

function sahneYukle(an = 0) {
  const ad = `video7/sahne-${acik}-${dikEkran() ? 'm' : 'd'}`;
  sahne.poster = `${ad}.webp`;
  sahne.src = `${ad}.mp4`;
  if (an) sahne.currentTime = an;
  sahneyiAyarla();
  oynatDugmesiniYaz();
}

// sahne geçildikten sonra menünün arkası dolar
function ustuBoya() {
  ust.classList.toggle('dolu', Boolean(acik) && scrollY > vitrin.offsetHeight - 170);
}
addEventListener('scroll', () => { ustuBoya(); if (acik) sahneyiAyarla(); }, { passive: true });

// ekran yatay/dik değişirse doğru videoya geç, kaldığı yerden sürdür
matchMedia('(max-aspect-ratio: 85/100)').addEventListener('change', () => {
  if (acik) sahneYukle(sahne.currentTime);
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
    if (acik && sahne.ended) { sahne.currentTime = 0; sahneyiAyarla(); }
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
document.addEventListener('visibilitychange', () => { anaVideolar(); if (acik) sahneyiAyarla(); });

/* ---------- Döngü ---------- */
function dongu() {
  // sahne ekrandan çıktıysa yazıları güncelleme
  if (acik && scrollY < vitrin.offsetHeight) {
    const t = Math.min(sahne.currentTime, BOLUMLER[acik].sure);
    saatYaz(t);
    yazilariGuncelle(sahne.ended ? BOLUMLER[acik].sure : t);
    tabelalariCiz(acik === 'gumruk' ? t : null, sahne);
  }
  requestAnimationFrame(dongu);
}
requestAnimationFrame(dongu);

goster(adresteki());
document.body.classList.add('hazir');

// ana sayfadayken birim sahnelerinin ilk karelerini önceden yükle: tıklayınca boş ekran görünmesin
const onYukle = () => {
  for (const ad of Object.keys(BOLUMLER)) {
    const img = new Image();
    img.src = `video7/sahne-${ad}-${dikEkran() ? 'm' : 'd'}.webp`;
  }
};
if ('requestIdleCallback' in window) requestIdleCallback(onYukle, { timeout: 2000 });
else setTimeout(onYukle, 1500);
