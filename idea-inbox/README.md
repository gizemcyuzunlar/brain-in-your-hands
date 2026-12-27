# Idea Inbox

**Before it disappears.** *Capture now. Organize later.*

iPhone'dan yazarak, konuşarak ya da link paylaşarak yakalanan fikirleri Notion'a gönderen küçük sistem. Xcode, Mac, sunucu ve ücretli yapay zekâ gerekmez.

![Widget önizlemesi](previews/widgets.png)

*Önizleme gerçek widget kodundan bilgisayarda üretildi; iPhone ekran görüntüsü değildir. Fikirler uydurmadır.*

## Nasıl çalışır?

```
Kestirme (yaz / konuş / link)
  1. iCloud Drive'daki yedek.txt dosyasına ekler
  2. IdeaInbox betiğine verir → telefondaki kuyruk → Notion
  3. Titreşim + bildirim: "✓ Notion'a kaydedildi" ya da "◌ Telefonda güvende, sırada: 1"
```

| Ne ters giderse | Ne olur |
| --- | --- |
| İnternet yok, Notion hata verdi, anahtar geçersiz | Fikir kuyrukta kalır; betik bir sonraki çalışmasında yeniden dener |
| Scriptable hiç çalışmadı | Fikir `yedek.txt` içindedir; sonraki çalışmada oradan kuyruğa alınır |
| Kayıt oldu ama yanıt gelmedi | Yeniden denemeden önce Notion'da `Yakalama ID` aranır, ikinci kopya oluşmaz |
| Aynı metin 10 dakika içinde iki kez | Tek kayıt |

Betik kendiliğinden sürekli arka planda çalışmaz. Yeniden deneme şu anlarda olur: bir fikir yakaladığında, iOS widget'ı yenilediğinde (zamanını iOS seçer), Scriptable'da **Şimdi eşitle** dediğinde.

## 1. Notion

Veritabanının adı `Idea Inbox` olmalı ve şu alanları içermeli:

| Alan | Tür | Değer |
| --- | --- | --- |
| Fikir | Başlık | İlk satır, en çok 90 karakter |
| Orijinal metin | Metin | Fikrin değiştirilmemiş hali (yalnızca baştaki ve sondaki boşluklar atılır) |
| Durum | Seçim | `İşlenmedi` (varsayılan), `İncelendi`, `Projeye taşındı`, `Arşiv` |
| Kategori | Seçim | Projelerin ve `Uncategorized` (varsayılan) |
| Yöntem | Seçim | `Yaz`, `Konuş`, `Link` |
| Kaynak | Metin | Yakalayan kestirmenin adı |
| Bağlantı | URL | |
| Yakalanma | Tarih | Fikrin yakalandığı an, gönderildiği an değil |
| Yakalama ID | Metin | Mükerrer kaydı önler |

Entegrasyon anahtarı (Windows'ta tarayıcıdan):

1. <https://www.notion.so/my-integrations> → yeni **internal** entegrasyon, adı `Idea Inbox iPhone`.
2. Yetkiler: yalnızca **Read content** ve **Insert content**. Update ve kullanıcı bilgisi yetkilerini kapat.
3. Notion'da `Idea Inbox` veritabanını tam sayfa aç → **•••** → **Connections** → entegrasyonu ekle. Yalnızca bu veritabanına ekle; anahtar diğer sayfalarını göremez.
4. Anahtarı kopyala. Depoya, nota ya da sohbete yapıştırma.

## 2. Scriptable

1. App Store'dan **Scriptable**'ı kur, bir kez aç. Ayarlarında iCloud açık olsun.
2. `IdeaInbox.js` dosyasını **iCloud Drive/Scriptable** klasörüne koy. Windows'ta iCloud for Windows ya da icloud.com üzerinden yapabilirsin. Diğer yol: iPhone'da kodu kopyala, Scriptable'da **+** ile yapıştır, adını `IdeaInbox` yap.
3. Scriptable'da `IdeaInbox`'a dokun, anahtarı yapıştır. "Hazır" mesajı bağlantının ve alanların doğru olduğunu gösterir.

Anahtar iOS Keychain'de saklanır. Kategori adlarını Notion'da değiştirirsen betiği açıp **Notion bağlantısını yenile** de.

## 3. Kestirmeler

Kestirmeleri iPhone'da elle kurman gerekir: iOS yalnızca imzalı kestirme dosyalarını içe aktarır ve imzalama aracı macOS'tadır. İlkini kurunca diğerleri kopyalanıp birkaç adımı değiştirilir. Eylem adları İngilizce, parantez içinde yaklaşık Türkçeleri var; iOS sürümüne göre biraz farklı olabilir. Kestirme adlarını aynen yaz, widget onları adıyla açar.

### Capture Idea (Action Button ve Speak)

| # | Eylem | Ayar |
| --- | --- | --- |
| 1 | **Dictate Text** (Metni Dikte Et) | Language: **Turkish (Türkiye)** · Stop Listening: **After Pause** |
| 2 | **Text** (Metin) | Aşağıdaki iki satır |
| 3 | **Append to Text File** (Metin Dosyasına Ekle) | Eklenecek: 2. adımdaki **Text** · Klasör: **iCloud Drive › Scriptable** · File Path: `IdeaInbox/yedek.txt` · Make New Line: **açık** |
| 4 | **Run Script** (Scriptable) | Script: **IdeaInbox** · Input Type: **Text** · tek Text Input satırı: 2. adımdaki **Text** · Show When Run ve Open When Run: **kapalı** (eski sürümde alan adları Parameter ve Run In App) |
| 5 | **Vibrate Device** (Aygıtı Titret) | |
| 6 | **Show Notification** (Bildirim Göster) | İçerik: **Run Script** sonucu · Play Sound: **kapalı** |

2. adımın içeriği (köşeli parantezli yerler değişkendir):

```
##fikir|[Current Date]|konus|Capture Idea
[Dictated Text]
```

`Current Date` değişkenine dokun → Date Format: **ISO 8601** → **Include ISO 8601 Time** açık.

Kestirmenin **ⓘ** ayarlarında, **Privacy** bölümünde **Allow Running When Locked** açık olsun.

- Titreşim "fikir telefonda güvende" demektir. Notion'a gidip gitmediğini bildirim söyler.
- Düşünürken duraklayınca erken kesiyorsa Stop Listening'i **On Tap** yap; bitirmek için bir dokunuş ekler.
- **İngilizce:** Kestirmeyi kopyala, adını `Capture Idea EN` yap, 1. adımda dili **English**, 2. adımda `Capture Idea` yazısını `Capture Idea EN` yap. Ayarlar → Erişilebilirlik → Dokunma → Arkaya Dokunma'ya atayabilirsin.

### Write Idea

`Capture Idea`'yı kopyala. 1. adımı **Ask for Input** (Giriş İste) ile değiştir: tür **Text**, soru `Before it disappears.`. Metin adımı:

```
##fikir|[Current Date]|yaz|Write Idea
[Ask for Input]
```

### Save Link

`Capture Idea`'yı kopyala. **ⓘ** ayarlarında **Show in Share Sheet** açık olsun. En üstteki giriş bloğunda yalnızca **URLs** ve **Text** seçili kalsın, **If there's no input: Get Clipboard** seç. 1. adımın yerine şu üçünü koy:

1. **Get URLs from Input** (Girişten URL'leri Al): Shortcut Input
2. **Get Item from List** (Listeden Öğe Al): First Item
3. **Ask for Input**: tür **Text**, soru `Not (isteğe bağlı)`

Metin adımı:

```
##fikir|[Current Date]|link|Save Link|[Item from List]
[Ask for Input]
##ham
[Shortcut Input]
```

Not istemiyorsan boş bırakıp **Done** de. **Cancel** kaydetmeden çıkar.

**Paylaş menüsü:** Safari, Instagram, YouTube gibi bir uygulamada Paylaş → **Save Link**. Görünmüyorsa listenin sonunda **Edit Actions** → Save Link'in yanındaki **+**. Uygulama yalnızca "Linki kopyala" sunuyorsa kopyala, sonra widget'ta **Save link**'e dokun.

## 4. Action Button

1. Üç kestirmeyi de önce Kestirmeler uygulamasından bir kez çalıştır; mikrofon, dosya, Scriptable ve bildirim izinlerinde **Allow** ya da **Always Allow** seç. İzin soruları ilk kullanımda akışı böler.
2. Ayarlar → **Action Button** → **Shortcut** → **Capture Idea**.
3. Ayarlar → Face ID ve Parola → **Allow Access When Locked** listesinde Action Button varsa açık olsun.

Akış: basılı tut → konuş → sus. Onay ekranı, proje seçimi ve Notion yok.

### Kilit ekranı

**Bu bölüm gerçek bir iPhone'da test edilmedi.** Aşağıdaki "beklenen" sütunu varsayımdır; sonucu sen işaretle.

| Durum | Beklenen | Sonuç |
| --- | --- | --- |
| Ekran kilitli, Face ID yüzünü görüyor | Kilit arka planda açılır, akış kesintisiz | ☐ |
| Kilitli, yüzün görünmüyor (masada, cepte) | iOS kilidi açmanı isteyebilir; dikte ya da dosya adımı durabilir | ☐ |
| iPhone yeniden başlatıldı, parola henüz girilmedi | Çalışmaz; önce bir kez kilidi aç | ☐ |
| Widget'a kilitliyken dokunma | Kestirmeler açılacağı için kilit açma ister | ☐ |

Kesin olan sınırlar:

- iOS'un kilit açma isteğini hiçbir kestirme ya da betik atlayamaz.
- Dikte bitip metin oluşmadan ortada saklanacak bir şey yoktur. Akış dikte sırasında ya da 3. adımdan önce kesilirse o söz kaybolur; titreşim gelmediyse kaydedilmiş sayma.
- Türkçe dikte internet olmadan çalışmayabilir. Kuyruk yalnızca yazıya dönüşmüş fikri korur. Uçak modunda dene; çalışmıyorsa çevrimdışıyken **Write Idea** kullan.

## 5. Widget

Ana ekranda basılı tut → **Edit** → **Add Widget** → **Scriptable** → boyut. Widget'a basılı tut → **Edit Widget** → Script: `IdeaInbox`.

- **Küçük:** Write. Parameter alanına `speak` ya da `link` yazarsan o eylemi açar.
- **Orta:** Write, Speak, Save link.
- **Büyük:** eylemler, işlenmemiş fikir sayısı ve son beş fikir. 100'den fazlası `100+` görünür.

iOS widget'ın içinde yazmaya ya da kayda izin vermez; düğmeler ilgili kestirmeyi açar. Ekran kısa süre Scriptable'dan geçip Kestirmeler'e gidebilir.

## Kategoriler

Her fikir `Uncategorized` olarak gelir. Birden çok kelimeli bir proje adını fikrin içinde söylersen o kategori kendiliğinden seçilir. Kısaltmalar için `IdeaInbox.js` başındaki `ALIASES` listesini doldur. Yapay zekâ kullanılmaz, fikir metni Notion dışında bir servise gönderilmez (dikteyi Apple işler).

## Test listesi

Otomatik testler betiği taklit bir Scriptable ve taklit bir Notion ile dener: `npm test`. Aşağıdakiler iPhone'da yapılmalı.

- ☐ Scriptable kurulumu "Hazır" diyor
- ☐ **Write Idea:** `ğüşıöç İ "tırnak" 💭` ve iki satır yaz → Notion'da birebir aynı, Durum `İşlenmedi`
- ☐ **Capture Idea:** Türkçe konuş → metin, tarih ve kaynak doğru, titreşim ve bildirim geldi
- ☐ **Save Link:** Safari'den notlu ve notsuz; Instagram ya da YouTube'dan; panodan widget ile
- ☐ `yedek.txt` dosyası **iCloud Drive/Scriptable/IdeaInbox** içinde ve fikirleri içeriyor
- ☐ Uçak modu → Write Idea → "Telefonda güvende" → uçak modunu kapat → Scriptable'da **Şimdi eşitle** → Notion'da tek kopya, tarih ilk yakalama anı
- ☐ Uçak modunda Capture Idea (Türkçe dikte çevrimdışı çalışıyor mu?)
- ☐ Aynı fikri hemen iki kez gönder → Notion'da tek kayıt, "zaten kayıtlı"
- ☐ Üç widget boyutu doğru kestirmeleri açıyor
- ☐ Action Button: kilit açıkken ve yukarıdaki kilit ekranı durumlarında
- ☐ Fikirde proje adı söyle → doğru kategori

## Bilmen gerekenler

- `yedek.txt` kendi iCloud'unda düz metindir ve kendiliğinden silinmez. Silmeden önce Scriptable'da sırada bekleyen fikir olmadığını gör.
- Scriptable'ı silersen telefondaki kuyruk da silinir; `yedek.txt` kalır ve yeniden kurunca eksikler oradan gönderilir. Bu sırada Notion'dan tamamen sildiğin eski fikirler geri gelebilir.
- Betik Notion'da yalnızca yeni kayıt oluşturur; hiçbir kaydı değiştirmez ya da silmez.

## Windows'ta geliştirme

```powershell
npm test
```

```powershell
node idea-inbox/tools/preview.mjs
```

İkincisi `previews/index.html` dosyasını üretir; tarayıcıda aç.
