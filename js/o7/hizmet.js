// Lojistik ve Gümrükleme sayfalarındaki hizmet kutuları: tıklanınca ayrıntılı yazı açılır.
// Yazılar veri/hizmetler.json içindedir, yönetim panelindeki "Hizmet yazıları" bölümünden değiştirilir.
import { disaTiklayincaKapat, durum, el } from './veri.js';

const pencere = document.querySelector('.hizmet-detay');
// kutu hangi teklif konusunu açar (yazmıyorsa kendi adıyla aynı)
const TEKLIF = { danismanlik: 'mevzuat' };

// boş satır: yeni paragraf, "- " ile başlayan satırlar: madde, maddelerin hemen üstündeki "...:" satırı: ara başlık
function yaziyiKur(yazi) {
  const parcalar = [];
  let liste = null;
  const satirlar = yazi.split('\n').map((s) => s.trim());
  satirlar.forEach((s, i) => {
    if (s.startsWith('- ')) {
      if (!liste) parcalar.push(liste = el('ul', { class: 'maddeler' }));
      liste.append(el('li', {}, s.slice(2)));
      return;
    }
    liste = null;
    if (s) parcalar.push(s.endsWith(':') && satirlar[i + 1]?.startsWith('- ') ? el('h3', {}, s.slice(0, -1)) : el('p', {}, s));
  });
  return parcalar;
}

document.addEventListener('click', (e) => {
  const d = e.target.closest('[data-hizmet]');
  if (!d) return;
  const kutu = d.closest('li');
  const id = d.dataset.hizmet;
  const kapsam = kutu.querySelector('.kapsam')?.textContent;
  const ozet = kutu.querySelector('p:not(.kapsam)').textContent;
  pencere.replaceChildren(
    el('header', { class: 'pencere__ust' },
      el('h2', { id: 'h-hizmet' }, d.textContent),
      el('button', { type: 'button', class: 'kapat', 'aria-label': 'Kapat', onclick: () => pencere.close() })),
    el('div', { class: 'hizmet-yazi' },
      kapsam && el('p', { class: 'kapsam' }, kapsam),
      ...yaziyiKur(durum.hizmetler[id] || ozet)),
    el('div', { class: 'detay__alt dugmeler' },
      el('button', { type: 'button', class: 'dugme', 'data-teklif': TEKLIF[id] ?? id }, 'Bu Hizmet İçin Teklif Al')));
  pencere.showModal();
  pencere.scrollTop = 0;
});
disaTiklayincaKapat(pencere);
