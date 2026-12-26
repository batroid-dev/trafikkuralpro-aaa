Bu klasöre kendi gerçekçi .glb / .gltf araç modellerinizi ekleyebilirsiniz.

Kullanım:
1. Modeli `<vehKey>.glb` adıyla bu klasöre kopyalayın. Geçerli anahtarlar:
   togg, bmw, mercedes, porsche, tesla, audi, rangerover, mustang, vw, peugeot, ford, truck, moto, ebike
2. `src/vehicles/modelLoader.js` dosyasındaki `MODEL_MANIFEST` nesnesinde ilgili anahtarı ekleyin.
3. DRACO sıkıştırmalı GLB dosyaları otomatik olarak `public/assets/draco/` üzerinden çözülür.

Şu an yüklü açık lisanslı model:
- ferrari.glb (Three.js resmi örnek modeli — Süper spor referans & Porsche/Mercedes için isteğe bağlı)
