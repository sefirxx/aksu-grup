// Dış Ticaret sayfasındaki ürün kataloğu: kategori düğmeleri, ürün kartları ve ayrıntı penceresi.
import { durum, degisince, disaTiklayincaKapat, el, resim } from './veri.js';

const filtre = document.querySelector('.filtre');
const liste = document.querySelector('.urunler');
const bilgi = document.querySelector('.katalog__durum');
const pencere = document.querySelector('.urun-detay');
const sirala = new Intl.Collator('tr');
let kategori = '';

function ciz() {
  const kategoriler = [...new Set(durum.urunler.map((u) => u.kategori).filter(Boolean))].sort(sirala.compare);
  if (!kategoriler.includes(kategori)) kategori = '';
  filtre.hidden = !durum.urunler.length;
  filtre.replaceChildren(...['', ...kategoriler].map((k) => el('button', {
    type: 'button',
    'aria-pressed': String(k === kategori),
    onclick: () => {
      kategori = k;
      ciz();
      filtre.querySelector('[aria-pressed="true"]').focus();
    },
  }, k || 'Tüm Ürünler')));

  liste.replaceChildren(...durum.urunler.filter((u) => !kategori || u.kategori === kategori).map(kart));
  bilgi.textContent = durum.hata
    ? 'Ürünler yüklenemedi. Sayfayı yenileyin.'
    : durum.urunler.length ? '' : 'Katalogda henüz ürün yok. Aradığınız ürünü tedarik talebiyle bize yazabilirsiniz.';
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
