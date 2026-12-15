// Örnek 7'nin içerik bölümü: teklif penceresi, ürün kataloğu, ürün yönetimi ve iletişim bilgileri.
import { durum, degisince, el, yukle } from './veri.js';
import { whatsappNo } from './teklif.js';
import './katalog.js';
import './hizmet.js';

// iletişim sayfası: girilen bilgiler bağlantı olur, girilmeyenler "Eklenecek" kalır
const telefon = (y) => y.replace(/[^\d+]/g, '');
const BAGLANTI = {
  telefon: (y) => el('a', { href: `tel:${telefon(y)}` }, y),
  whatsapp: (y) => (whatsappNo(y) ? el('a', { href: `https://wa.me/${whatsappNo(y)}`, target: '_blank', rel: 'noopener' }, y) : y),
  eposta: (y) => el('a', { href: `mailto:${y}` }, y),
  adres: (y) => y,
};
degisince(() => {
  for (const dd of document.querySelectorAll('[data-bilgi]')) {
    const yazi = durum.ayarlar[dd.dataset.bilgi]?.trim();
    dd.replaceChildren(yazi ? BAGLANTI[dd.dataset.bilgi](yazi) : 'Eklenecek');
    dd.toggleAttribute('data-bos', !yazi);
  }
  for (const d of document.querySelectorAll('[data-yonetim]')) d.hidden = !durum.yonetim;
});

// yönetim kodu yalnız düğmesine basılınca yüklenir; ziyaretçi hiç indirmez
for (const d of document.querySelectorAll('[data-yonetim]')) {
  d.addEventListener('click', async () => (await import('./yonetim.js')).yonetimAc(d.dataset.yonetim));
}

yukle();
