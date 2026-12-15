// Dış Ticaret sayfasındaki ürün kataloğu: arama, kategori düğmeleri, ürün kartları ve ayrıntı penceresi.
// Ürün sayısında sınır yoktur: kartlar 12'şer açılır, arama kutusu 8 üründen sonra görünür.
import { durum, degisince, disaTiklayincaKapat, el, resim, sade } from './veri.js';

const filtre = document.querySelector('.filtre');
const liste = document.querySelector('.urunler');
const bilgi = document.querySelector('.katalog__durum');
const pencere = document.querySelector('.urun-detay');
const sirala = new Intl.Collator('tr');
let kategori = '';
const ADIM = 12;
let gosterilen = ADIM;
const aramaEl = document.querySelector('.arama');
const ara = aramaEl.querySelector('input');
const daha = document.querySelector('.daha');
ara.addEventListener('input', () => { gosterilen = ADIM; ciz(); });
daha.addEventListener('click', () => {
  const ilkYeni = gosterilen;
  gosterilen += ADIM;
  ciz();
  liste.children[ilkYeni]?.querySelector('.dugme').focus({ preventScroll: true });
});

function ciz() {
  const kategoriler = [...new Set(durum.urunler.map((u) => u.kategori).filter(Boolean))].sort(sirala.compare);
  if (!kategoriler.includes(kategori)) kategori = '';
  const sayi = (k) => durum.urunler.filter((u) => !k || u.kategori === k).length;
  filtre.hidden = !durum.urunler.length;
  filtre.replaceChildren(...['', ...kategoriler].map((k) => el('button', {
    type: 'button',
    'aria-pressed': String(k === kategori),
    onclick: () => {
      kategori = k;
      gosterilen = ADIM;
      ciz();
      filtre.querySelector('[aria-pressed="true"]').focus();
    },
  }, `${k || 'Tüm Ürünler'} (${sayi(k)})`)));

  aramaEl.hidden = durum.urunler.length <= 8;
  if (aramaEl.hidden) ara.value = '';
  const kelimeler = sade(ara.value).split(/\s+/).filter(Boolean);
  const uyan = durum.urunler.filter((u) => {
    if (kategori && u.kategori !== kategori) return false;
    const metin = sade([u.ad, u.kategori, u.ozet, u.gtip, u.mensei].join(' '));
    return kelimeler.every((k) => metin.includes(k));
  });
  liste.replaceChildren(...uyan.slice(0, gosterilen).map(kart));
  daha.hidden = uyan.length <= gosterilen;

  if (durum.hata) bilgi.textContent = 'Ürünler yüklenemedi. Sayfayı yenileyin.';
  else if (!durum.urunler.length) bilgi.textContent = 'Katalogda henüz ürün yok. Aradığınız ürünü tedarik talebiyle bize yazabilirsiniz.';
  else if (!uyan.length) bilgi.textContent = 'Bu aramaya uyan ürün yok. Başka bir kelime deneyin ya da tedarik talebiyle bize yazın.';
  else bilgi.textContent = uyan.length > ADIM ? `${uyan.length} üründen ${Math.min(gosterilen, uyan.length)} tanesi gösteriliyor.` : '';
}

function kart(u) {
  const ac = () => detayAc(u.id);
  return el('li', { class: 'urun' },
    el('button', { type: 'button', class: 'urun__gorsel', tabindex: '-1', 'aria-hidden': 'true', onclick: ac },
      resim(u.gorseller?.[0], ''), u.ornek && el('span', { class: 'ornek-etiketi' }, 'Örnek ürün')),
    el('div', { class: 'urun__govde' },
      el('h2', {}, u.ad),
      el('p', { class: 'urun__bilgi' }, el('span', {}, u.kategori || 'Diğer'), el('span', {}, `Menşei: ${u.mensei || 'Türkiye'}`)),
      el('p', { class: 'urun__ozet' }, u.ozet || ''),
      el('button', { type: 'button', class: 'dugme dugme--ikincil', 'aria-label': `${u.ad}: özellikleri incele`, onclick: ac }, 'Özellikleri İncele')));
}

const tablo = (satirlar) => el('table', {}, el('tbody', {}, satirlar.map(([ad, deger]) =>
  el('tr', {}, el('th', { scope: 'row' }, ad), el('td', {}, deger)))));

function detayAc(id) {
  const u = durum.urunler.find((x) => x.id === id);
  if (!u) return;
  const gorseller = u.gorseller?.length ? u.gorseller : [''];
  const buyuk = el('div', { class: 'galeri__buyuk' });
  const kucukler = el('div', { class: 'galeri__kucukler' });
  const goster = (n) => {
    buyuk.replaceChildren(resim(gorseller[n], `${u.ad}, görsel ${n + 1}`), ...(u.ornek ? [el('span', { class: 'ornek-etiketi' }, 'Örnek ürün')] : []));
    [...kucukler.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
  };
  if (gorseller.length > 1) {
    kucukler.append(...gorseller.map((g, i) => el('button', { type: 'button', 'aria-label': `${i + 1}. görseli göster`, onclick: () => goster(i) }, resim(g, ''))));
  }
  goster(0);

  const siparis = [
    ['Menşei', u.mensei || 'Türkiye'], ['GTİP kodu', u.gtip], ['Minimum sipariş (MOQ)', u.moq],
    ['Paketleme', u.paketleme], ['Teslim şekli', u.teslim?.join(', ')],
  ].filter(([, d]) => d);
  const ozellikler = (u.ozellikler ?? []).filter(([a, d]) => a && d);

  pencere.replaceChildren(
    el('header', { class: 'pencere__ust' },
      el('h2', { id: 'h-urun' }, u.ad),
      el('button', { type: 'button', class: 'kapat', 'aria-label': 'Kapat', onclick: () => pencere.close() })),
    el('div', { class: 'detay' },
      el('div', { class: 'galeri' }, buyuk, gorseller.length > 1 && kucukler,
        el('p', { class: 'detay__aciklama' }, u.aciklama || u.ozet || '')),
      el('div', {},
        ozellikler.length > 0 && [el('h3', { style: 'margin-top:0' }, 'Teknik özellikler'), tablo(ozellikler)],
        el('h3', ozellikler.length ? {} : { style: 'margin-top:0' }, 'Sipariş ve teslimat'), tablo(siparis))),
    el('div', { class: 'detay__alt dugmeler' },
      el('button', { type: 'button', class: 'dugme', 'data-teklif': `urun:${u.id}` }, 'Bu Ürün İçin Teklif Al')));
  pencere.showModal();
  pencere.scrollTop = 0;
}
disaTiklayincaKapat(pencere);
degisince(ciz);
