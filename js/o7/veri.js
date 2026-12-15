// Ürünler ve iletişim bilgileri veri/ klasöründeki dosyalardan okunur. Kaydetmek yalnız bu bilgisayarda,
// sunucu.mjs çalışırken mümkündür; yayındaki sitede ziyaretçi yönetim düğmelerini hiç görmez.
export const durum = { urunler: [], ayarlar: {}, hizmetler: {}, yonetim: false, hata: false };

const olaylar = new EventTarget();
export const degisince = (islev) => olaylar.addEventListener('degisti', islev);

const oku = async (adres) => {
  const y = await fetch(adres, { cache: 'no-store' });
  if (!y.ok) throw new Error(adres);
  return y.json();
};

export async function yukle() {
  const [urunler, ayarlar, hizmetler, api] = await Promise.allSettled([oku('veri/urunler.json'), oku('veri/ayarlar.json'), oku('veri/hizmetler.json'), oku('api/durum')]);
  durum.hata = urunler.status !== 'fulfilled' || !Array.isArray(urunler.value);
  durum.urunler = durum.hata ? [] : urunler.value;
  durum.ayarlar = ayarlar.value ?? {};
  durum.hizmetler = hizmetler.value ?? {};
  // ürünler okunamadıysa yönetimi açma: boş listeyi kaydedip eski ürünleri silmek mümkün olmasın
  durum.yonetim = !durum.hata && api.value?.yonetim === true;
  olaylar.dispatchEvent(new Event('degisti'));
}

async function gonder(adres, yontem, govde) {
  let y;
  try {
    y = await fetch(adres, { method: yontem, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
  } catch {
    throw new Error('Kaydedilemedi: site sunucusu kapalı. Sunucuyu açıp yeniden deneyin.');
  }
  const cevap = await y.json().catch(() => ({}));
  if (!y.ok) throw new Error(cevap.hata || 'Kaydedilemedi. Yeniden deneyin.');
  return cevap;
}

export async function urunleriKaydet(liste) {
  await gonder('api/urunler', 'PUT', liste);
  durum.urunler = liste;
  olaylar.dispatchEvent(new Event('degisti'));
}
export async function ayarlariKaydet(ayarlar) {
  await gonder('api/ayarlar', 'PUT', ayarlar);
  durum.ayarlar = ayarlar;
  olaylar.dispatchEvent(new Event('degisti'));
}
export async function hizmetleriKaydet(hizmetler) {
  await gonder('api/hizmetler', 'PUT', hizmetler);
  durum.hizmetler = hizmetler;
  olaylar.dispatchEvent(new Event('degisti'));
}

// resmi en çok 1600 piksele küçültüp WebP olarak kaydeder, dosya yolunu döndürür
export async function resimYukle(dosya) {
  let resim;
  try {
    resim = await createImageBitmap(dosya);
  } catch {
    throw new Error(`"${dosya.name}" açılamadı. JPG, PNG ya da WebP seçin.`);
  }
  const oran = Math.min(1, 1600 / Math.max(resim.width, resim.height));
  const tuval = document.createElement('canvas');
  tuval.width = Math.max(1, Math.round(resim.width * oran));
  tuval.height = Math.max(1, Math.round(resim.height * oran));
  tuval.getContext('2d').drawImage(resim, 0, 0, tuval.width, tuval.height);
  return (await gonder('api/gorsel', 'POST', { veri: tuval.toDataURL('image/webp', 0.85) })).yol;
}

// yalnız site içindeki resimler ve http(s) adresleri kabul edilir
export const gorselUygun = (a) => /^https?:\/\/\S+$/i.test(a) || /^urun-gorselleri\/[\w.-]+$/.test(a);

// küçük yardımcı: el('button', { class: 'dugme', onclick: f }, 'Yazı', altEleman)
export function el(ad, ozellikler = {}, ...icerik) {
  const e = document.createElement(ad);
  for (const [k, v] of Object.entries(ozellikler)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...icerik.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}

// resim yoksa ya da açılmazsa yerinde yazı görünür
export function resim(adres, alt) {
  const yok = () => el('span', { class: 'gorsel-yok' }, 'Görsel yok');
  if (!adres || !gorselUygun(adres)) return yok();
  const img = el('img', { src: adres, alt, loading: 'lazy', decoding: 'async' });
  img.addEventListener('error', () => img.replaceWith(yok()), { once: true });
  return img;
}

// pencerenin dışına tıklayınca kapat
export function disaTiklayincaKapat(pencere, kapat = () => pencere.close()) {
  let basili = false;
  const disarida = (e) => {
    const r = pencere.getBoundingClientRect();
    return e.target === pencere && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
  };
  pencere.addEventListener('pointerdown', (e) => { basili = disarida(e); });
  pencere.addEventListener('click', (e) => { if (basili && disarida(e)) kapat(); basili = false; });
}

// arama için: "İ/I/ı" ve şapkalı harfler farklı yazılsa da bulunsun
export const sade = (m) => String(m ?? '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('ı', 'i');
