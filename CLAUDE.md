# Çalışma kuralları

- `main` kararlı sürümdür; üzerinde deney yapılmaz. `backup/*` dalları ve `checkpoint-*` etiketleri değiştirilmez.
- Her deney kendi dalında yapılır: `experiment/<isim>` (örn. `experiment/sound-of-your-brain`, `experiment/neurochemical-orchestra`).
- `main`'e birleştirme yalnızca kullanıcı onayıyla ve `npm test` + `npm run build` geçtikten sonra yapılır.
- Açıkça istenmeden yayınlama (Netlify vb.) yapılmaz; dosya ya da depo silinmez.
- Gelecek projeler için boş depo açılmaz.
- Açıklamalar Türkçe yazılır.
- `index.html` içindeki `connect-src 'self'` kuralı kaldırılmaz (gizlilik).
