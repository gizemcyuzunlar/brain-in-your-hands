# Üçüncü taraf varlıklar ve lisanslar

## `public/models/brain.glb`
- **3D Reference Organ for Brain, Male (v1.3)**, Human Reference Atlas / HuBMAP
- Yaratıcılar: Kristen Browne, Heidi Schlehlein. Kaynak veri: Allen Human Reference Atlas (Ding et al., 2016)
- Kaynak: <https://cdn.humanatlas.io/digital-objects/ref-organ/brain-male/v1.3/assets/3d-vh-m-allen-brain.glb>
- Lisans: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Dosya değiştirilmeden saklanır; uygulama çalışırken parçaları birleştirir, ayırır ve yeniden renklendirir.
- Koşul: paylaşırken ya da yayınlarken atıf ve değişiklik notu korunmalı (sayfa altındaki yazı).

## `public/models/hand_landmarker.task`
- MediaPipe Hand Landmarker (Full, float16), Google
- Model kartı: <https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full>
- SHA-256: `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`
- Lisans: Apache License 2.0 (metni: [`licenses/Apache-2.0.txt`](licenses/Apache-2.0.txt)). Dosya değiştirilmemiştir.

## npm paketleri
Depoya dahil değildir, `npm ci` ile indirilir: `three` (MIT), `@mediapipe/tasks-vision` (Apache-2.0), `vite` (MIT).
