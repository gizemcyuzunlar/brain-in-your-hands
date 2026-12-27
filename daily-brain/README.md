# The Daily Brain

iPhone ana ekranında her gün bir bilimsel kavram. [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) ile çalışır; Mac, Xcode, sunucu ya da ücretli yapay zekâ servisi gerekmez.

| Küçük | Orta |
| --- | --- |
| ![Küçük widget](previews/small.png) | ![Orta widget](previews/medium.png) |

![Büyük widget](previews/large.png)

Ayrıntı görünümü: [previews/detail-full.png](previews/detail-full.png)

Önizlemeler, telefona gidecek kodun ürettiği yerleşimden bilgisayarda çizildi; telefon ekran görüntüsü değildir. Georgia ve Helvetica Neue yerine harf genişlikleri çok yakın iki font kullanıldı. Boyutlar 158×158, 338×158 ve 338×354 puan alındı; iPhone 17 Pro'nun kesin değerleri biraz farklı olabilir.

## iOS'un izin verdiği ve vermediği

| Konu | Gerçek durum | Buradaki çözüm |
| --- | --- | --- |
| Gece yarısı değişme | Bir widget kendini tam saatinde yenileyemez. Betik "00.01'den önce yenileme" der, anı iOS seçer. | Kart genellikle gece ya da sabah değişir; gecikebilir. |
| Widget üzerinde düğme | Scriptable widget'ı yalnızca bir bağlantı açabilir. Notion'a widget'tan doğrudan kayıt yapılamaz. | Dokununca Scriptable'da ayrıntı görünümü açılır, "Save to Notion" oradadır. |
| Kaydırma, animasyon | Widget durağan bir görüntüdür. | Uzun metin ayrıntı görünümündedir. |
| İnternet | Widget için gerekmez. | Bütün kavramlar dosyanın içinde. Yalnızca Notion kaydı ve kaynak bağlantıları internet ister. |
| Renkli / şeffaf ana ekran modu | iOS renkleri kendisi değiştirir; betik bunu göremez. | Çizimler saydam zeminli. Tasarımın aslı "Varsayılan" görünümdedir. |

## iPhone'a kurulum

1. App Store'dan **Scriptable**'ı kur ve bir kez aç.
2. [`The Daily Brain.js`](The%20Daily%20Brain.js) dosyasını iPhone'a al. Yollardan biri yeter:
   - **iPhone'dan:** dosyayı indir, Paylaş → **Dosyalar'a Kaydet** → iCloud Drive → **Scriptable**.
   - **Windows'tan:** tarayıcıda [icloud.com/iclouddrive](https://www.icloud.com/iclouddrive) adresini aç, **Scriptable** klasörüne yükle.
   - **Kopyala-yapıştır:** dosyanın tüm içeriğini kopyala, Scriptable'da **+** ile yeni betik aç, yapıştır, adını `The Daily Brain` yap.
3. Scriptable'da **The Daily Brain**'e dokun. Menüden **Preview small / medium / large** ile üç boyutu gör.
4. Ana ekranda boş bir yere basılı tut → **Düzenle** → **Araç Takımı Ekle** → **Scriptable** → boyutu seç.
5. Eklenen widget'a basılı tut → **Araç Takımını Düzenle** → **Script: The Daily Brain**, **When Interacting: Run Script**.

Birden fazla boyut ekleyebilirsin; aynı gün hepsi aynı kavramı gösterir.

## Notion bağlantısı

Yeni bir veritabanı gerekmiyor. Kayıtlar mevcut **Bir Şeyler Anlatıcam** veritabanına gider ve "Fikir Kutusu" görünümünde çıkar.

1. Bilgisayarda [Notion Developer portal](https://app.notion.com/developers/connections) → **New connection**. Çalışma alanının sahibi olman gerekir.
2. Ad: `The Daily Brain`. **Authentication method: API token** → **Create connection**.
3. **Configuration** sekmesinde yalnızca **Read content**, **Insert content**, **Update content** yetkilerini açık bırak.
4. **Content access** → **Edit access** → yalnızca **Bir Şeyler Anlatıcam**'ı seç.
5. **Configuration** sekmesinden **API token**'ı kopyala.
6. iPhone'da Scriptable → **The Daily Brain** → **Notion setup** → yapıştır → **Save and test**. "Connected" yazısını görmelisin.

Anahtar yalnızca iPhone'un Keychain'inde durur; bu dosyada, depoda ya da iCloud'daki betikte yer almaz. Anahtarı sohbete, nota ya da ekran görüntüsüne koyma. Silmek için: **Notion setup** → **Remove saved token**. Süreli bir anahtar seçtiysen, süresi dolunca yenisini aynı yerden gir.

### Ne yazılıyor?

| Alan | Değer |
| --- | --- |
| Başlık | `Çıpalama Etkisi (Anchoring)` |
| Aşama | Fikir |
| Format | Reels |
| Tema | Nörobilim, Psikoloji, Nöropazarlama ya da Yaratıcılık |
| Sonraki adım | Kaynağı aç ve oku; Reels açısını kendi hayatından tek bir örnekle somutlaştır. |
| Sayfa içi | Araştırma ve kaynaklar, Hook ve ana fikir, Senaryo / slayt planı, Yayın ve öğrenimler |

Diğer alanlara dokunulmaz, yeni alan ya da seçenek oluşturulmaz.

### Aynı konu ikinci kez açılmaz

Veritabanındaki "Tek kayıt kuralı" uygulanır. Kayıttan önce bütün başlıklar Türkçe ve İngilizce adlarla karşılaştırılır. Örneğin Loss Aversion, "Kayıptan Kaçınma" sayfanı bulur. O durumda yeni sayfa açılmaz; istersen **Add to that page** notları mevcut sayfanın sonuna ekler, senin yazdıklarına dokunmaz. Arama tamamlanamazsa hiçbir şey kaydedilmez.

Sınırı: başlığı tamamen farklı bir sayfa aynı konuyu anlatıyorsa tanınmaz. `concepts.json` içindeki `aliases` listesine o başlığı eklemen yeter.

## Veri seti

36 kavram, altı alanda altışar tane. 36 gün tekrar yoktur; sonra en eski gösterilenden başlayarak döner. Widget'ın hiç yenilenmediği günler kavram harcamaz.

- 36 ana kaynağın ve 5 ek kaynağın DOI, yazar, yıl, başlık ve dergi bilgisi 27 Aralık 2026'da Crossref kayıtlarıyla karşılaştırıldı.
- Bulgu cümlelerinin bir bölümü makale özetleri ya da güvenilir ikincil kaynaklarla denetlendi. Makalelerin tam metinleri okunmadı. **Reels çekmeden önce kaynağı açıp iddiayı kontrol et.**
- Tartışmalı ya da sınırlı bulgularda "Dikkat" notu var (seçim paradoksu, izlenme etkisi, belleğin yeniden pekişmesi gibi).
- Reels fikirleri öneridir, araştırma bulgusu değildir.
- Zaten yayımladığın konular (Pratfall, can sıkıntısı, duşta fikir, top-down processing, kısıtlamalar) bilerek alınmadı.

### Kavram eklemek

`concepts.json`'un **sonuna** ekle, `widget.src.js` içindeki `ART` listesine aynı `id` ile bir çizim koy, sonra:

```powershell
node daily-brain/build.mjs
```

```powershell
npm test
```

Oluşan `The Daily Brain.js` dosyasını telefondakinin üzerine yaz. Geçmişin korunur.

## Sorun olursa

| Belirti | Çözüm |
| --- | --- |
| Kart eski günden kalmış | Biraz bekle. Kısayollar uygulamasındaki Scriptable **Refresh All Widgets** eylemi yenilemeyi tetikler (Scriptable'ı açar). |
| "Select script in widget configurator" | Kurulumun 5. adımı |
| "Notion is not connected yet" | Notion setup'ı çalıştır |
| "Notion rejected the token" | Anahtar yanlış, süresi dolmuş ya da iptal edilmiş; yenisini gir |
| "Notion cannot find the content database" | Notion adımı 4 |
| "No connection" | İnternet gelince yeniden dokun; kopya oluşmaz |
| Yalnızca düz yazılı, çizimsiz bir kart | Yedek görünüm. Betiği Scriptable'da çalıştırıp hata mesajına bak |

## Test listesi

Otomatik testler (`npm test`) telefona gidecek dosyayı sahte bir Scriptable ve sahte bir Notion ile çalıştırır. Aşağıdakiler yalnızca gerçek telefonda görülebilir:

- [ ] Küçük, orta ve büyük widget'ta metin kesilmiyor, kenarlara yapışmıyor
- [ ] Orta boyda sağdaki renkli alan kenara kadar uzanıyor
- [ ] Üç boyut aynı kavramı gösteriyor
- [ ] Dokununca ekrandaki kavramın ayrıntısı açılıyor
- [ ] Uçak modunda widget ve ayrıntı çalışıyor; "Save to Notion" bağlantı yok diyor
- [ ] Kaynak bağlantısı Safari'de açılıyor
- [ ] Notion setup "Connected" diyor
- [ ] Yeni bir kavram "Fikir Kutusu"nda doğru alanlarla görünüyor
- [ ] Aynı kavrama ikinci dokunuş yeni sayfa açmıyor
- [ ] Ödül Tahmin Hatası (1. kart) mevcut "Dopamin ödülde değil, beklentide." sayfasını buluyor
- [ ] Ertesi gün kart değişiyor
- [ ] Kullandığın ana ekran görünümünde (açık, koyu, renkli, şeffaf) okunuyor

## Dosyalar

| Dosya | Görevi |
| --- | --- |
| `The Daily Brain.js` | iPhone'a kopyalanan tek dosya. Elle düzenleme, `build.mjs` üretir |
| `widget.src.js` | Kaynak kod: seçim, çizimler, widget, ayrıntı, Notion |
| `concepts.json` | Kavramlar ve kaynaklar |
| `build.mjs` | İkisini birleştirir |
| `tests/` | Testler ve Scriptable taklidi |
