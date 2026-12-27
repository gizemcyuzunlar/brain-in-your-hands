# Creator Dashboard

iPhone ana ekranı için Scriptable widget'ı. Notion'daki mevcut içerik veritabanını ve hedef sayfasını **yalnızca okur**. Windows'tan düzenlenir, Xcode gerekmez.

| Küçük | Orta | Büyük |
| --- | --- | --- |
| Takipçi, 7 günlük değişim, hedef | + 30 günlük erişim, 7 günlük çizgi, sıradaki içerik | + haftalık üretim, son dönemin en iyi içeriği |
| ![Küçük](previews/small.png) | ![Orta](previews/medium.png) | ![Büyük](previews/large.png) |

Önizlemelerdeki sayılar uydurmadır. Görüntüler widget kodunun HTML taklidiyle üretilir: iPhone'da Georgia ve San Francisco yazı tipleri kullanılır, ölçüler birkaç punto oynayabilir.

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `CreatorDashboard.js` | Widget ve uygulama içi menü |
| `CreatorDashboardConfig.example.js` | Ayar şablonu |
| `tests/` | Gerçek widget dosyasını sahte bir Scriptable ortamında çalıştıran testler |
| `tools/render-previews.mjs` | Önizleme üretici |

## Kurulum

### 1. Notion bağlantısı

1. Bilgisayarda [notion.so/my-integrations](https://www.notion.so/my-integrations) adresinde kendi çalışma alanın için yeni bir bağlantı (internal integration) oluştur.
2. Yetkilerden yalnızca **içerik okuma** (Read content) açık kalsın. Ekleme, güncelleme ve kullanıcı bilgisi yetkilerini kapat.
3. İçerik veritabanını aç: `•••` → bağlantılar → bu bağlantıyı ekle. Aynısını takipçi hedefi sayfası için de yap.
4. Bağlantının gizli anahtarını kopyala. Ayar dosyasına, sohbete ya da depoya yazma.

### 2. Dosyaları Windows'tan iPhone'a aktar

1. iPhone'a App Store'dan **Scriptable** kur ve bir kez aç.
2. Windows'a Microsoft Store'dan **iCloud** kur, iCloud Drive'ı aç.
3. Dosya Gezgini'nde `iCloud Drive\Scriptable` klasörüne şunları kopyala:
   - `CreatorDashboard.js`
   - `CreatorDashboardConfig.js` (şablonun doldurulmuş kopyası)

Klasör görünmüyorsa Scriptable'ı telefonda aç ve iPhone Ayarları'nda Scriptable için iCloud Drive'ın açık olduğunu kontrol et. iCloud kullanmak istemezsen Scriptable'da `+` ile aynı adlarda iki script oluşturup içerikleri yapıştır.

Sonraki düzenlemeleri de bu klasördeki dosyada yapabilirsin; iCloud telefona taşır.

### 3. Anahtarı kaydet ve dene

1. Scriptable'da **CreatorDashboard**'a dokun, **Notion anahtarını kaydet**'i seç, anahtarı yapıştır.
2. Bağlantı testi kendiliğinden çalışır. "Sayfa bağlantıyla paylaşılmamış" yazarsa 1. bölümün 3. adımına dön.
3. Menüden küçük, orta ve büyük önizlemeyi aç.

### 4. Ana ekrana ekle

1. Ana ekranda boş yere basılı tut → Düzenle → Araç Takımı Ekle → Scriptable → boyutu seç.
2. Widget'a basılı tut → Araç Takımını Düzenle → Script: **CreatorDashboard**.

## Veri nereden geliyor?

| Gösterge | Kaynak |
| --- | --- |
| Takipçi, 7 günlük değişim, erişim, çizgi | Hedef sayfasındaki günlük özet kod bloğu |
| Takipçi (özet yoksa) | Hedef sayfasındaki `Şu an` alanı, "Elle" etiketiyle |
| Haftalık üretim | `Aşama = Yayınlandı` ve `Yayın tarihi` bu hafta (pazartesi başlar) |
| Sıradaki içerik | Yayınlanmamış kayıtların en yakın `Yayın planı` tarihi |
| En iyi içerik | Son 30 günün, yoksa son 90 günün en çok görüntülenen yayını |

**30 günlük erişim**, günlük erişimlerin toplamıdır. Aynı kişi farklı günlerde yeniden sayılabilir; tekil aylık erişim değildir.

### Günlük özet

Widget, hedef sayfasında bu biçimde tek bir kod bloğu arar. Yeni veritabanı ya da alan gerekmez.

```json
{"schema":"creator-dashboard/1","syncedAt":"2027-01-06T09:00:00+03:00","days":[["2027-01-04",1000,40],["2027-01-05",1003,52]]}
```

Her satır `[gün, takipçi, erişim]`. Son 31 tamamlanmış gün yeterlidir. Bilinmeyen değer `null` yazılır, tahmin edilmez.

Metricool'a her sabah zaten bağlanan mevcut senkronizasyon görevine eklenecek talimat:

```text
Mevcut adımlara ek olarak: Metricool'dan son 31 tamamlanmış günün takipçi sayısını (IGEV01)
ve hesap erişimini (IGEV06) gün gün al. Notion'daki "Instagram'da 50.000 takipçi" sayfasında
içinde "creator-dashboard/1" geçen kod bloğunu bul ve yalnızca o bloğun içeriğini şu biçimde,
tek satır JSON olarak değiştir. Blok yoksa sayfanın sonuna bir tane ekle, ikincisini oluşturma.
{"schema":"creator-dashboard/1","syncedAt":"<şimdi, ISO 8601>","days":[["YYYY-AA-GG",takipçi,erişim],…]}
Eskiden yeniye sırala. Metricool'un vermediği değeri null yaz, tahmin etme.
Sorgu başarısız olursa bloğa hiç dokunma. Sayfanın diğer alanlarını değiştirme.
```

### Metricool'a neden doğrudan bağlanmıyor?

Metricool'un yardım merkezine göre [API erişimi yalnızca Advanced ve Custom planlarda](https://help.metricool.com/plans-add-ons-and-api-access-explained-xux1u.md) var; MCP bağlantısı ise ücretsiz planda da çalışıyor. Var olan senkronizasyonun sonucunu Notion'dan okumak ek ücret ve ikinci bir anahtar gerektirmiyor.

## Durum etiketleri

| Etiket | Anlamı | Ne yapmalı |
| --- | --- | --- |
| Güncel | Özet en fazla 2 günlük | – |
| Eksik veri | Günlük özet ya da bir parçası yok | Senkronizasyonu kontrol et |
| Eski veri | Özet 2 günden eski | Senkronizasyonu kontrol et |
| Çevrimdışı | Ağa ulaşılamadı, son iyi veri gösteriliyor | Bekle |
| Anahtar geçersiz | Notion anahtarı reddetti | Menüden anahtarı değiştir |
| Notion izni yok | Sayfa bağlantıyla paylaşılmamış | Kurulum 1.3 |
| Notion sınırı | Çok fazla istek; Notion'ın istediği süre beklenir | Bekle |
| Notion alanı değişmiş | Sorgu reddedildi | Ayar dosyasındaki alan adlarını düzelt |
| Notion yanıtsız | Notion tarafında geçici sorun | Bekle |

Altta iki ayrı zaman yazar: **"25 Ara verisi"** sayının ait olduğu gün, **"Yenileme 10:00"** widget'ın Notion'ı son başarılı okuduğu an. En iyi içeriğin kendi veri tarihi ayrıca yazar, eskiyse renk değiştirir.

![Eksik ve hatalı veri durumları](previews/states.png)

## Yenileme ve dokunma

- `refreshMinutes` en kısa aralıktır (varsayılan 60). Asıl zamanı iOS seçer; pil azken ya da widget'a az bakılıyorsa seyrekleşir. Kaynak günde bir güncellendiği için daha sık yenilemek yeni veri getirmez.
- Üç widget aynı önbelleği paylaşır. Bir yenileme genellikle 3 Notion isteğidir.
- iOS küçük widget'ta tek dokunma hedefine izin verir. Orta ve büyükte takipçi, erişim, sıradaki içerik ve en iyi içerik ayrı adreslere gider.
- Tek renkli (tinted) ya da şeffaf ana ekran görünümünde iOS renkleri kendisi değiştirir; tasarım açık ve koyu görünüm içindir.

## Güvenlik

- Anahtar iPhone Anahtar Zinciri'nde durur; önbelleğe, günlüğe ve ekrana yazılmaz.
- Kod yalnızca `api.notion.com` adresine okuma isteği atar. Instagram'a bağlanmaz, şifre istemez.
- `CreatorDashboardConfig.js` `.gitignore` içindedir.
- Önbellek telefonda kalır. Menüdeki **Anahtarı ve önbelleği sil** ikisini de kaldırır.

## Geliştirme

```powershell
npm test
```

```powershell
node creator-dashboard/tools/render-previews.mjs
```

İkinci komut Playwright ister; yalnızca önizleme görüntülerini yenilemek için gerekir.
