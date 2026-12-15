// Ortak "Hızlı Teklif ve Talep" penceresi. data-teklif="konu" taşıyan her düğme bunu açar, konu seçili gelir.
import { durum, degisince, disaTiklayincaKapat, el } from './veri.js';

// ek: konuya göre sorulan ek alanlar
const KONULAR = {
  navlun: { ad: 'Navlun teklifi', grup: 'Lojistik', ek: 'tasima' },
  havayolu: { ad: 'Uluslararası havayolu taşımacılığı', grup: 'Lojistik', ek: 'tasima' },
  karayolu: { ad: 'Uluslararası karayolu taşımacılığı', grup: 'Lojistik', ek: 'tasima' },
  denizyolu: { ad: 'Uluslararası denizyolu taşımacılığı', grup: 'Lojistik', ek: 'tasima' },
  gumrukleme: { ad: 'Gümrükleme teklifi', grup: 'Gümrükleme', ek: 'gumruk' },
  ithalat: { ad: 'İthalat gümrükleme', grup: 'Gümrükleme', ek: 'gumruk' },
  ihracat: { ad: 'İhracat gümrükleme', grup: 'Gümrükleme', ek: 'gumruk' },
  transit: { ad: 'Transit, antrepo ve serbest bölge', grup: 'Gümrükleme', ek: 'gumruk' },
  mevzuat: { ad: 'Mevzuat ve GTİP danışmanlığı', grup: 'Gümrükleme', ek: 'esya' },
  operasyon: { ad: 'Operasyon talebi', grup: 'Gümrükleme', ek: 'gumruk' },
  toplu: { ad: 'Toplu sipariş / tedarik talebi', grup: 'Dış Ticaret', ek: 'siparis' },
};
const EK = {
  tasima: [['nereden', 'Yükleme yeri', 'Şehir, ülke'], ['nereye', 'Varış yeri', 'Şehir, ülke'], ['yuk', 'Yükün cinsi, ağırlığı ve hacmi', '', true]],
  gumruk: [['esya', 'Eşyanın cinsi ya da GTİP kodu'], ['idare', 'Gümrük idaresi', 'Biliyorsanız']],
  esya: [['esya', 'Eşyanın cinsi ya da GTİP kodu', '', true]],
  siparis: [['miktar', 'Miktar'], ['ulke', 'Teslim ülkesi'], ['teslim', 'Teslim şekli', 'EXW, FOB, CIF, DDP', true]],
};

const pencere = document.querySelector('.teklif');
const form = pencere.querySelector('form');
const alan = form.elements;
const ekler = form.querySelector('[data-ek]');
const bildirim = form.querySelector('.bildirim');
const kopyala = form.querySelector('[data-kopyala]');
const urunBul = (konu) => durum.urunler.find((u) => `urun:${u.id}` === konu);

function bildir(metin, tur = '', kopyalanabilir = false) {
  bildirim.dataset.tur = tur;
  bildirim.textContent = metin;
  kopyala.hidden = !kopyalanabilir;
  if (metin) bildirim.scrollIntoView({ block: 'nearest' });
}

function konulariYaz() {
  const secili = alan.konu.value;
  const gruplar = Object.groupBy
    ? Object.groupBy(Object.entries(KONULAR), ([, k]) => k.grup)
    : Object.entries(KONULAR).reduce((t, x) => { (t[x[1].grup] ??= []).push(x); return t; }, {});
  const liste = Object.entries(gruplar).map(([grup, ogeler]) =>
    el('optgroup', { label: grup }, ogeler.map(([id, k]) => el('option', { value: id }, k.ad))));
  if (durum.urunler.length) {
    liste.push(el('optgroup', { label: 'Ürünler' }, durum.urunler.map((u) => el('option', { value: `urun:${u.id}` }, u.ad))));
  }
  alan.konu.replaceChildren(...liste);
  if (secili) alan.konu.value = secili;
}

function ekleriYaz() {
  const eski = Object.fromEntries([...ekler.querySelectorAll('input')].map((i) => [i.name, i.value]));
  const tur = KONULAR[alan.konu.value]?.ek ?? 'siparis';
  const urun = urunBul(alan.konu.value);
  ekler.replaceChildren(...EK[tur].map(([ad, etiket, ornek, tam]) => {
    const i = el('input', {
      name: ad,
      placeholder: ad === 'teslim' && urun?.teslim?.length ? urun.teslim.join(', ') : ad === 'miktar' && urun?.moq ? `En az ${urun.moq}` : ornek || undefined,
    });
    i.value = eski[ad] ?? '';
    return el('label', { class: `alan${tam ? ' alan--tam' : ''}` }, etiket, i);
  }));
}

function metinKur() {
  const satirlar = ['Merhaba, AKSU GRUP web sitesinden yazıyorum.', '', `Konu: ${alan.konu.selectedOptions[0]?.textContent ?? ''}`];
  const urun = urunBul(alan.konu.value);
  if (urun?.gtip) satirlar.push(`GTİP: ${urun.gtip}`);
  for (const l of ekler.querySelectorAll('label')) {
    const v = l.querySelector('input').value.trim();
    if (v) satirlar.push(`${l.firstChild.textContent}: ${v}`);
  }
  for (const [ad, etiket] of [['ad', 'Ad soyad'], ['firma', 'Firma'], ['telefon', 'Telefon'], ['eposta', 'E-posta']]) {
    const v = alan[ad].value.trim();
    if (v) satirlar.push(`${etiket}: ${v}`);
  }
  if (alan.mesaj.value.trim()) satirlar.push('', alan.mesaj.value.trim());
  return satirlar.join('\n');
}

function denetle() {
  for (const i of form.querySelectorAll('[aria-invalid]')) i.removeAttribute('aria-invalid');
  const hata = (i, metin) => { i.setAttribute('aria-invalid', 'true'); i.focus(); bildir(metin, 'hata'); return false; };
  if (!alan.ad.value.trim()) return hata(alan.ad, 'Adınızı yazın.');
  if (!alan.telefon.value.trim() && !alan.eposta.value.trim()) return hata(alan.telefon, 'Size dönebilmemiz için telefon ya da e-posta yazın.');
  if (alan.eposta.value.trim() && !alan.eposta.checkValidity()) return hata(alan.eposta, 'E-posta adresini kontrol edin. Örnek: ad@firma.com');
  return true;
}

// 0532..., 532..., +90 532... yazımlarının hepsi wa.me biçimine çevrilir
export function whatsappNo(yazi = '') {
  const n = yazi.replace(/\D/g, '').replace(/^00/, '');
  if (/^0\d{10}$/.test(n)) return `9${n}`;
  if (/^5\d{9}$/.test(n)) return `90${n}`;
  return n.length >= 10 ? n : '';
}

const eksik = (ne) => bildir(`Sitenin ${ne} henüz eklenmedi, bu yüzden talebiniz gönderilmedi.${durum.yonetim ? '\nEklemek için: İletişim sayfası, "İletişim bilgilerini düzenle".' : '\nYazdıklarınızı kopyalayıp bize iletebilirsiniz.'}`, 'hata', true);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!denetle()) return;
  const adres = durum.ayarlar.eposta?.trim();
  if (!adres) { eksik('e-posta adresi'); return; }
  const konu = `Web sitesi talebi: ${alan.konu.selectedOptions[0].textContent}`;
  location.href = `mailto:${encodeURIComponent(adres).replace('%40', '@')}?subject=${encodeURIComponent(konu)}&body=${encodeURIComponent(metinKur().replace(/\n/g, '\r\n'))}`;
  bildir('E-posta programınızda talebiniz hazır. Göndermek için oradaki "Gönder" düğmesine basın.\nProgram açılmadıysa metni kopyalayıp bize yazabilirsiniz.', '', true);
});

form.querySelector('[data-whatsapp]').addEventListener('click', () => {
  const no = whatsappNo(durum.ayarlar.whatsapp || durum.ayarlar.telefon);
  if (!no) { eksik('WhatsApp numarası'); return; }
  open(`https://wa.me/${no}?text=${encodeURIComponent(metinKur())}`, '_blank', 'noopener');
  bildir('WhatsApp yeni sekmede açıldı. Mesajı göndermek için oradan onaylayın.', '', true);
});

kopyala.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(metinKur());
    bildir('Metin kopyalandı.', '', true);
  } catch {
    bildir('Tarayıcı kopyalamaya izin vermedi.', 'hata', true);
  }
});

alan.konu.addEventListener('change', () => { ekleriYaz(); bildir(''); });
form.querySelector('.kapat').addEventListener('click', () => pencere.close());
disaTiklayincaKapat(pencere);

export function teklifAc(konu) {
  konulariYaz();
  alan.konu.value = konu;
  if (alan.konu.selectedIndex < 0) alan.konu.value = 'navlun';
  ekleriYaz();
  bildir('');
  pencere.showModal();
  pencere.scrollTop = 0;
}

document.addEventListener('click', (e) => {
  const d = e.target.closest('[data-teklif]');
  if (d) teklifAc(d.dataset.teklif);
});
degisince(() => { if (!pencere.open) konulariYaz(); });
