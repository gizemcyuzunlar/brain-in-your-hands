// El noktalarını (landmark) harekete çeviren saf mantık.
// Kamera, ekran veya Three.js bilmez; bu yüzden kolayca test edilir.

// MediaPipe her el için 21 nokta verir. Kullandıklarımız:
const WRIST = 0;
const THUMB_TIP = 4;
const INDEX_TIP = 8;
const MIDDLE_BASE = 9;
const MIDDLE_TIP = 12;
const RING_TIP = 16;
const PINKY_TIP = 20;

export const SETTINGS = {
  pinchOn: 0.35, // oran bunun altına inince "tuttu"
  pinchOff: 0.55, // bunun üstüne çıkınca "bıraktı" (aradaki boşluk titremeyi önler)
  smoothing: 0.45, // 0 = hiç hareket etmez, 1 = yumuşatma yok
  stableFrames: 3, // bir hareketin sayılması için gereken ardışık kare
  rotateSpeed: 4, // döndürme hızı: büyüdükçe aynı el hareketi beyni daha çok çevirir
  deadZone: 0.002, // bundan küçük kıpırtılar yok sayılır
  cursorMargin: 0.15, // görüntünün ortadaki %70'i ekranın tamamına karşılık gelir
  cursorSmoothing: 0.35,
};

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Parmak uçları arası mesafe / el boyu. Orana bölmek, elin kameraya
// yakın ya da uzak olmasını önemsiz kılar.
export function pinchRatio(hand) {
  return distance(hand[THUMB_TIP], hand[INDEX_TIP]) / (distance(hand[WRIST], hand[MIDDLE_BASE]) || 1);
}

// İşaret etme: işaret parmağı açık, diğer üç parmak kıvrık.
export function isPointing(hand) {
  const size = distance(hand[WRIST], hand[MIDDLE_BASE]) || 1;
  const reach = (tip) => distance(hand[WRIST], hand[tip]) / size;
  return reach(INDEX_TIP) > 1.6 && [MIDDLE_TIP, RING_TIP, PINKY_TIP].every((tip) => reach(tip) < 1.45);
}

const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function createGestureTracker(settings = SETTINGS) {
  let mode = 'none'; // none | idle | grab | zoom
  let pinched = false;
  let candidate = 0; // yeni bir hareket kaç karedir görülüyor
  let anchor = null; // bir önceki karenin yumuşatılmış değeri
  // Modele en son uygulanan değer. Ölü bölge buna göre ölçülür; böylece yavaş
  // hareketler kaybolmaz, birikip eşiği geçince uygulanır.
  let applied = null;
  let cursor = null;

  function setMode(next) {
    if (next !== 'point') cursor = null;
    if (next !== mode) {
      mode = next;
      anchor = null;
      applied = null; // mod değişince eski konumdan sıçrama olmasın
    }
  }

  const smooth = (previous, value) => previous + (value - previous) * settings.smoothing;

  // Sonuç: { mode, dx, dy, scale, cursor? }
  // hands: [[{x, y}, ...21], ...] — MediaPipe'ın 0..1 arası koordinatları
  // aspect: video genişliği / yüksekliği
  function update(hands, aspect = 4 / 3) {
    const result = { mode: 'none', dx: 0, dy: 0, scale: 1 };
    // x'i en-boy oranıyla çarpıyoruz ki yatay ve dikey mesafeler aynı birimde olsun.
    const points = hands.map((hand) => hand.map((p) => ({ x: p.x * aspect, y: p.y })));

    if (points.length === 0) {
      pinched = false;
      candidate = 0;
      setMode('none');
      return result;
    }

    if (points.length >= 2) {
      pinched = false;
      if (mode !== 'zoom' && ++candidate < settings.stableFrames) {
        setMode('idle');
      } else {
        setMode('zoom');
        // Avuç merkezleri: bilek ile orta parmak kökünün ortası.
        const [a, b] = points.map((h) => midpoint(h[WRIST], h[MIDDLE_BASE]));
        const raw = distance(a, b);
        anchor = anchor === null ? raw : smooth(anchor, raw);
        applied ??= anchor;
        if (Math.abs(anchor - applied) > settings.deadZone) {
          result.scale = anchor / applied;
          applied = anchor;
        }
      }
      result.mode = mode;
      return result;
    }

    const hand = points[0];
    const ratio = pinchRatio(hand);
    if (mode === 'zoom') {
      candidate = 0;
      setMode('idle');
    }
    if (pinched) {
      pinched = ratio < settings.pinchOff;
    } else if (ratio < settings.pinchOn) {
      pinched = ++candidate >= settings.stableFrames;
    } else {
      candidate = 0;
    }
    if (!pinched && mode === 'grab') candidate = 0;
    setMode(pinched ? 'grab' : isPointing(hand) ? 'point' : 'idle');

    if (mode === 'point') {
      const toScreen = (value) => Math.min(1, Math.max(0, (value - settings.cursorMargin) / (1 - 2 * settings.cursorMargin)));
      // x aynalanır; aspect çarpımı geri alınır.
      const raw = { x: toScreen(1 - hand[INDEX_TIP].x / aspect), y: toScreen(hand[INDEX_TIP].y) };
      const k = settings.cursorSmoothing;
      cursor = cursor === null ? raw : { x: cursor.x + (raw.x - cursor.x) * k, y: cursor.y + (raw.y - cursor.y) * k };
      result.cursor = { ...cursor };
    }

    if (pinched) {
      const raw = midpoint(hand[THUMB_TIP], hand[INDEX_TIP]);
      anchor = anchor === null ? raw : { x: smooth(anchor.x, raw.x), y: smooth(anchor.y, raw.y) };
      applied ??= { ...anchor };
      const dx = anchor.x - applied.x;
      const dy = anchor.y - applied.y;
      // Kamera görüntüsü aynalı gösterildiği için yatay yönü ters çeviriyoruz.
      if (Math.abs(dx) > settings.deadZone) {
        result.dx = (-dx / aspect) * settings.rotateSpeed;
        applied.x = anchor.x;
      }
      if (Math.abs(dy) > settings.deadZone) {
        result.dy = dy * settings.rotateSpeed;
        applied.y = anchor.y;
      }
    }
    result.mode = mode;
    return result;
  }

  return { update };
}
