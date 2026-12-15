// Gümrük sahnesi: TSE, TAREX, ordino gibi işlemler yolun iki yanından tabela olarak kayıp geçer, geçerken
// "tamam" işareti alır. Konumlar videonun o anki süresinden hesaplanır; video durunca tabelalar da durur.
// Yeni yazı eklemek için YAZILAR listesine ekleyin (sırayla bir sola, bir sağa konur).
const YAZILAR = ['TAREX', 'TSE', 'ORDİNO', 'BEYANNAME', 'GTİP', 'ATR', 'KONŞİMENTO', 'EUR.1', 'ANTREPO', 'MENŞE'];
const ARA = 0.67; // iki tabela arası (sn)
const SURE = 3.3; // bir tabelanın uzaktan gelip geçmesi (sn)
const KESME = 4.2; // videoda yol görüntüsünden gümrük kapısına geçiş anı

// kacis: tabelaların çıktığı uzak nokta (önce/sonra), pay: tırın yanında bırakılan boşluk, acilma: yana kayma [sol, sağ],
// yuksel: yaklaştıkça yukarı kayma, harf: yazı boyu,
// buyume: uzaktan yakına kaç kat büyüdüğü. Ölçüler video karesinin oranı olarak.
const DUZEN = {
  yatay: { kacis: [[0.38, 0.37], [0.5, 0.36]], pay: 0.085, acilma: [0.26, 0.34], yuksel: 0.08, harf: 0.088, buyume: 7 },
  dik: { kacis: [[0.5, 0.32], [0.5, 0.3]], pay: 0.02, acilma: [0.15, 0.15], yuksel: 0.075, harf: 0.044, buyume: 14 },
};

const kap = document.querySelector('.tabelalar');
const sinirla = (v) => Math.min(1, Math.max(0, v));
const tabelalar = YAZILAR.map((yazi, i) => {
  const el = document.createElement('span');
  el.className = 'tabela';
  el.innerHTML = '<svg viewBox="0 0 24 24"><path pathLength="1" d="M3 13l6 6L21 5"/></svg>';
  el.prepend(yazi);
  el.style.zIndex = YAZILAR.length - i; // öndeki, uzaktakinin üstünde dursun
  kap.append(el);
  return { el, isaret: el.querySelector('path'), yon: i % 2 ? 1 : -1, bas: i * ARA };
});

export function tabelalariCiz(t, video) {
  kap.hidden = t === null || !video.videoWidth;
  if (kap.hidden) return;
  // videonun ekrandaki yeri (object-fit: cover)
  const { videoWidth: w, videoHeight: h, clientWidth: en, clientHeight: boy } = video;
  const k = Math.max(en / w, boy / h);
  const [vw, vh] = [w * k, h * k];
  const D = h > w ? DUZEN.dik : DUZEN.yatay;
  const g = sinirla((t - KESME + 0.25) / 0.5);
  const [a, b] = D.kacis;
  const kx = (en - vw) / 2 + vw * (a[0] + (b[0] - a[0]) * g);
  const ky = (boy - vh) / 2 + vh * (a[1] + (b[1] - a[1]) * g);
  kap.style.fontSize = `${(vh * D.harf).toFixed(1)}px`;

  for (const { el, isaret, yon, bas } of tabelalar) {
    const p = (t - bas) / SURE;
    const gorunur = p > 0 && p < 1;
    el.style.visibility = gorunur ? 'visible' : 'hidden';
    if (!gorunur) continue;
    const o = 0.27 * D.buyume ** p; // sabit hızla yaklaşan cisim gibi giderek hızlanır
    const x = kx + yon * vw * (D.pay + D.acilma[yon < 0 ? 0 : 1] * o);
    const y = ky - vh * D.yuksel * o;
    el.style.opacity = sinirla(p / 0.14).toFixed(3);
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${o.toFixed(4)}) translate(${yon < 0 ? '-100%' : '0'}, -50%)`;
    el.style.transformOrigin = '0 0';
    isaret.style.strokeDashoffset = (1 - sinirla((p - 0.22) / 0.14)).toFixed(3);
  }
}
