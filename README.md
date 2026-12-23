# A Brain in Your Hands

Creative Coding Experiment 001: web kamerasıyla algılanan el hareketleriyle döndürüp büyütebildiğin 3B bir insan beyni.

## Çalıştırma

[Node.js](https://nodejs.org) gerekir (20.19+ veya 22.12+).

```powershell
npm install
```

```powershell
npm run dev
```

Terminalde yazan adresi (genellikle `http://localhost:5173`) aç. Kamera yalnızca `localhost` veya HTTPS üzerinde çalışır.

El hareketi mantığının testleri:

```powershell
npm test
```

> `public/models/` içindeki iki dosya (`brain.glb`, `hand_landmarker.task`) projenin parçasıdır; silme.

## Nasıl kullanılır

| Hareket | Sonuç |
| --- | --- |
| Başparmak + işaret parmağını birleştir | Beyni "tut" |
| Tutarken elini gezdir | Yatay ve dikey döndür |
| Parmakları aç | Bırak |
| İki elini birbirinden uzaklaştır / yaklaştır | Büyüt / küçült |
| **Open Brain** | Beyni bölgelerine ayır, renklendir |
| Sadece işaret parmağını uzat | Ekranda imleç; bir parçada ya da düğmede ~1 sn bekle = tıkla |
| Bölge listesi | Yalnızca o bölgeyi göster (tekrar bas ya da Esc: hepsi) |
| Parçaya fare ile gel / tıkla | İsmini gör / seç |
| Fare ile sürükle / tekerlek | Yedek kontrol |
| Reset | Başlangıç açısı ve boyutu |

İpucu: İyi aydınlatılmış bir ortamda, elin kameraya dönük olsun. Elini indirip başka yerden tekrar "tutarak" döndürmeye devam edebilirsin (fareyi kaldırıp yeniden koymak gibi).

## Kullanılan teknolojiler

**Three.js**, tarayıcıda 3B çizim kütüphanesidir. Altında WebGL (ekran kartı) çalışır. Temel kavramlar:

- **Scene** sahne, **Camera** sahneye baktığın göz, **Renderer** görüntüyü `<canvas>`a çizen motor.
- **Mesh** = **Geometry** (üçgenlerden oluşan şekil) + **Material** (yüzeyin nasıl görüneceği).
- **Light** ışıklar. Burada bir ana ışık, pembe ve turkuaz iki kenar ışığı var.
- **Animation loop**: saniyede yaklaşık 60 kez çalışıp sahneyi yeniden çizen fonksiyon.
- **Bloom**: parlak noktaların çevresine yumuşak ışıma ekleyen son işlem efekti.

**GLTFLoader**, `.glb` (3B model) dosyasını okuyup Three.js nesnelerine çevirir.

**MediaPipe Tasks Vision (Hand Landmarker)**, Google'ın cihaz üzerinde çalışan el algılama modelidir. Her video karesinde her el için 21 nokta verir. WebAssembly ile çalışır, mümkünse ekran kartını (GPU) kullanır.

**Vite**, geliştirme sunucusu ve derleyicidir: dosyayı kaydettiğinde sayfa güncellenir, `npm run build` yayınlanabilir `dist/` klasörünü üretir.

## Dosyalar

| Dosya | Görevi |
| --- | --- |
| `index.html` | Sayfa iskeleti ve gizlilik kuralı (CSP) |
| `src/style.css` | Görünüm; kamera önizlemesinin aynalanması |
| `src/main.js` | Parçaları bağlar: butonlar, fare, durum metni, hareket → sahne |
| `src/brainScene.js` | Three.js sahnesi, modeli yükleme, malzeme, ışık, parıltı |
| `src/explorer.js` | Açık beyin: ayrı parçalar, ayrılma, seçme, vurgulama |
| `src/anatomy.js` | Model adlarını okunur isimlere ve 12 bölgeye çevirir; bölge açıklamaları |
| `src/turkish.js` | Parça adlarının Türkçeleri |
| `src/handTracking.js` | Kamerayı açma/kapama, MediaPipe, noktaları çizme, hata mesajları |
| `src/gestures.js` | El noktalarını "döndür / ölçekle" komutlarına çeviren saf mantık |
| `tests/` | El hareketi ve isim/bölge testleri |
| `scripts/copy-wasm.mjs` | MediaPipe'ın WebAssembly dosyalarını `public/` içine kopyalar |
| `public/models/` | Beyin modeli ve el algılama modeli |

Veri akışı:

```
Kamera → MediaPipe (21 nokta) → gestures.js (dx, dy, scale) → brainScene.js (hedef) → ekran
```

## El koordinatları 3B sahneyi nasıl yönetiyor?

### 1. Koordinatlar

MediaPipe her nokta için `x` ve `y` değerlerini 0 ile 1 arasında verir: `(0,0)` görüntünün sol üstü, `(1,1)` sağ altı. Kullandığımız noktalar: `0` bilek, `4` başparmak ucu, `8` işaret parmağı ucu, `9` orta parmağın kökü.

Görüntü kare olmadığı için önce `x`'i en-boy oranıyla çarpıyoruz; böylece yatay ve dikey mesafeler aynı birimde olur.

### 2. Pinch (tutma) algılama

```
oran = mesafe(başparmak ucu, işaret ucu) / mesafe(bilek, orta parmak kökü)
```

El boyuna böldüğümüz için elin kameraya uzak ya da yakın olması fark etmez. Oran `0.35`'in altına inince tutar, `0.55`'in üstüne çıkınca bırakır. İki farklı eşik (**histerezis**) sınırda titreyip sürekli tut-bırak yapmasını önler.

### 3. Döndürme

İki parmak ucunun orta noktasının **bir önceki konuma göre ne kadar değiştiğine** bakılır:

```
rotationY += -dx × rotateSpeed    (eksi: görüntü aynalı)
rotationX +=  dy × rotateSpeed    (±80° ile sınırlı)
```

Konumun kendisi değil değişimi kullanıldığı için, tuttuğun anda beyin sıçramaz.

### 4. Ölçekleme

İki avucun merkezleri arasındaki mesafenin oranı alınır: `scale *= yeniMesafe / eskiMesafe`. Sonuç `0.5` ile `2` arasında tutulur.

### 5. İşaret etme (imleç)

İşaret parmağı açık, diğer üç parmak kıvrıksa (bileğe uzaklıklarına bakılır) parmak ucu ekrana taşınır. Görüntünün ortadaki %70'i ekranın tamamına karşılık gelir, böylece köşelere ulaşmak için elini kadrajdan çıkarman gerekmez.

İmlecin altındaki parça **ışın testiyle** (raycasting) bulunur: kameradan imlecin olduğu noktaya görünmez bir ışın atılır ve ilk çarptığı parça seçilir. Aynı hedefte 0,9 saniye beklemek "tıklama" sayılır (**dwell**).

### 6. Titremeyi azaltma

- **Alçak geçiren filtre**: `yumuşak += (ham - yumuşak) × 0.45`
- **Ölü bölge**: çok küçük kıpırtılar uygulanmaz, ama birikir; yavaş hareket kaybolmaz.
- **Kararlılık**: bir hareketin sayılması için 3 ardışık kare gerekir.
- **Sahne yumuşatması**: ekrandaki açı, hedef açıya her karede biraz daha yaklaşır.

Ayarları `src/gestures.js` içindeki `SETTINGS`'ten değiştirip deneyebilirsin.

## Gizlilik

- Görüntü yalnızca tarayıcının belleğinde işlenir; kaydedilmez, yüklenmez.
- MediaPipe dosyaları ve model kendi sunucundan gelir, CDN kullanılmaz.
- MediaPipe paketi, Google'a kullanım kaydı (`odml.pa.googleapis.com`) göndermeyi dener. `index.html` içindeki `connect-src 'self'` kuralı bunu engeller. Konsolda görünen "violates the Content Security Policy" hatası bu engelin çalıştığını gösterir ve beklenen bir durumdur. **Bu satırı kaldırma.**

## Kamera sorunları

| Mesaj | Çözüm |
| --- | --- |
| Permission was denied | Adres çubuğundaki kamera simgesinden izin ver. Windows'ta: Ayarlar → Gizlilik → Kamera |
| No camera was found | Kamerayı bağla |
| The camera is busy | Zoom, Teams gibi uygulamaları kapat |

## Model ve lisans

**3D Reference Organ for Brain, Male (v1.3)**, [Human Reference Atlas](https://humanatlas.io/3d-reference-library) / HuBMAP. Yaratıcılar: Kristen Browne, Heidi Schlehlein. Kaynak veri: Allen Human Reference Atlas (Ding et al., 2016). Lisans: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Dosya: <https://cdn.humanatlas.io/digital-objects/ref-organ/brain-male/v1.3/assets/3d-vh-m-allen-brain.glb>

Yapılan değişiklikler: kapalı görünümde yüzey parçaları birleştirildi; açık görünümde parçalar ayrıldı ve bölgelerine göre renklendirildi; boyut, malzeme ve bazı adların yazımı değiştirildi.

Bölge gruplaması ve kısa açıklamalar (`src/anatomy.js`) bu proje için yazılmış sadeleştirmelerdir; atlasın parçası değildir. Projeyi yayınlarsan bu atfı (sayfa altındaki yazı) koru.

Modelin sınırları: Atlas modelidir, belirli bir kişinin beyni değildir; bir yarımküre aynalanarak oluşturulmuştur, bu yüzden iki yarım neredeyse simetriktir. Tıbbi amaçla kullanılmaz.
