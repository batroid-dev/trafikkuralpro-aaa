# TrafikKuralPro AAA — Fotorealistik 3D Şehir, Trafik Kuralları & Okyanus Finali

**TrafikKuralPro AAA**, Türkiye/Akdeniz mimarisine sahip **Egeport** merkez şehri, 4 tematik dış şehir (**Bozkurtport Liman & Havaalanı**, **Taşyüz Çöl & Piramitler**, **Buzaltı Alp Kasabası**, **Sisdağ Sakura & Pagodalar**), **14 yüksek detaylı araç**, gerçekçi **Simcade fizik motoru**, **Poly Haven CC0 HDRI** fiziksel gökyüzü ve **WebXR (Meta Quest)** desteği ile yeniden inşa edilmiş modüler **Vite + Three.js (r172+)** projesidir.

## ✨ Öne Çıkan Özellikler

- **Hibrit 3D Araç Sistemi (`src/vehicles/`)**:
  - `ExtrudeGeometry` + bevel ile sculpted kavisli gövdeler (kutu yok!), çok kollu alaşım jantlar, havalandırmalı fren diskleri, renkli kaliperler, marka imzalı ön panjurlar (Togg T10X, BMW M4, Mercedes-AMG GT, Ferrari/GT Super GLB, Tesla Model S, Audi A7, Range Rover Sport, Ford Mustang GT, VW Passat, Peugeot 508, Ford Transit, Mercedes Actros TIR, Yamaha MT-07, E-Bisiklet).
  - Gerçek zamanlı `GLTFLoader` + DRACO desteği (`public/assets/models/ferrari.glb` hazır, yeni `.glb` dosyaları `MODEL_MANIFEST`'e eklenebilir).
  - Detaylı 3D kokpit, canlı dijital/analog göstergeler, multimedya ekranı, çalışan yağmur silecekleri ve **canlı dikiz/yan aynalar** (Render-to-Texture).
- **Fiziksel Gökyüzü, HDRI & Okyanus (`src/env/`)**:
  - Rayleigh/Mie `Sky`, Poly Haven CC0 HDRI IBL (`day.hdr`, `sunset.hdr`, `night.hdr`), GLSL hareketli fBM bulut kubbesi, dinamik gün döngüsü, gece yağmur çizgileri ve ıslak asfalt su birikintisi yansımaları.
  - Özel GLSL Gerstner dalgalı, Fresnel yansımalı ve kıyı köpüklü Büyük Okyanus.
- **Gerçekçi Şehir & Dünya (`src/world/`)**:
  - Çıkıntılı balkonlu, mağaza vitrinli, tenteli, klimalı ve güneş panelli Akdeniz/Türkiye binaları.
  - Mermer fıskiyeli merkez meydanı, yükseltilmiş granit bordürlü kaldırımlar, otobüs durakları, banklar, yangın muslukları, dallı organik 3D ağaçlar, **otoyol gişeleri**, **radar hız kameraları**, **Akaryakıt & EV Şarj İstasyonu**.
  - Çeşitli 3D trafik araçları (sedan, SUV, hatchback), 112 Ambulans devriyesi, merdivenli 112 İtfaiye Aracı ve 110 eklemli akıllı yaya.
- **3 Aşamalı TÜBİTAK Eğitim Senaryosu**:
  1. **Ömer Operasyonu**: Yaya geçitleri, trafik ışıkları, Arduino yangını ve 112 itfaiye çağrısı.
  2. **14 Araçlı Şehir & Otoban Ağı**: Kemer, sinyal, far, hız sınırı, radar, μ sürtünme duruş mesafesi, Sanayi tamiri, EV/Yakıt istasyonu.
  3. **Bozkurtport Havaalanı & Okyanus Finali**: Jet ile kalkış, motor arızası, suya kontrollü iniş ve Sahil Güvenlik kurtarma teknesi sinematiği.
- **Canlı 3D Garaj / Showroom Menüsü**: 14 aracı 360° döndürüp inceleyebileceğiniz stüdyo platformu.

## 🚀 Kurulum & Çalıştırma

```bash
npm install
npm run dev      # Geliştirme sunucusu (http://localhost:5173)
npm run build    # Üretim çıktısı (dist/)
npm run preview  # Üretim önizlemesi
```

## ⌨️ Kontroller

- **Yürürken:** `W/A/S/D` Hareket · `Shift` Koş · `Boşluk` Zıpla · `F` Araca/Uçağa Bin · `M` Büyük Harita · `B` Levha Albümü
- **Araçta:** `W/A/S/D` Sür · `Boşluk` El Freni · `G` Start/Stop · `K` Kemer · `Q/E` Sinyal · `L` Far · `H` Korna · `R` Radyo · `C` Kokpit/Dış Kamera · `M` Manuel Vites / Harita
- **Uçakta:** `W` Gaz · `A/D` Dönüş · `Boşluk` Tırman

## 📁 Klasör Yapısı

```
src/
├── core/      (state, renderer/post-FX, PBR textures)
├── env/       (atmosphere HDRI/Sky/clouds/rain, GLSL ocean)
├── vehicles/  (specs, sculpted carBuilder, hybrid modelLoader, live mirrors, specialVehicles)
├── physics/   (Simcade suspension, μ drift, skidmarks, smoke)
├── world/     (cityData, roads, buildings, streetFurniture, foliage, outerCities, traffic, events)
├── audio/     (layered WebAudio engine + radio + rain)
├── game/      (questions/signs, tutorial, flightAndRescue, certificate)
├── ui/        (3D showroom menu, HUD/maps/quiz/album, mobileControls, vrSystem)
└── styles/    (main.css)
```
