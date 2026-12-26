import * as THREE from 'three';

const rn = (a, b) => a + Math.random() * (b - a);

export function makeCanvasTex(w, h, drawFn, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  drawFn(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return { tex: t, canvas: c };
}

export function heightToNormalTex(canvas, strength = 2.4, repeat = [1, 1]) {
  const w = canvas.width;
  const h = canvas.height;
  const sd = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const nc = document.createElement('canvas');
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext('2d');
  const out = ng.createImageData(w, h);
  const d = out.data;
  const H = (x, y) => sd[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      d[i] = ((-dx * inv) * 0.5 + 0.5) * 255;
      d[i + 1] = ((-dy * inv) * 0.5 + 0.5) * 255;
      d[i + 2] = (inv * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  }
  ng.putImageData(out, 0, 0);
  const tx = new THREE.CanvasTexture(nc);
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(repeat[0], repeat[1]);
  tx.anisotropy = 8;
  return tx;
}

function addGrain(g, w, h, count, alpha = 0.04, size = 2) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`;
    g.fillRect(rn(0, w), rn(0, h), size, size);
  }
}

export function createPBRTextures() {
  // === ASFALT (Normal + Wet Puddle Roughness) ===
  const roadH = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    addGrain(g, w, h, 7000, 0.24, 2);
    // Subtle cracks
    g.strokeStyle = 'rgba(40,40,40,0.45)';
    g.lineWidth = 1.2;
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      let cx = rn(0, w), cy = rn(0, h);
      g.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) { cx += rn(-18, 18); cy += rn(-18, 18); g.lineTo(cx, cy); }
      g.stroke();
    }
  }, { srgb: false });
  const roadNorm = heightToNormalTex(roadH.canvas, 2.8, [2, 32]);

  const wetRough = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#cfcfcf';
    g.fillRect(0, 0, w, h);
    addGrain(g, w, h, 2400, 0.12, 2);
    // Su birikintileri (koyu = parlak yansımalı)
    for (let i = 0; i < 20; i++) {
      const x = rn(0, w), y = rn(0, h), r = rn(14, 48);
      const q = g.createRadialGradient(x, y, 2, x, y, r);
      q.addColorStop(0, '#181818');
      q.addColorStop(0.65, '#3a3a3a');
      q.addColorStop(1, 'rgba(207,207,207,0)');
      g.fillStyle = q;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, { repeat: [1, 24], srgb: false }).tex;

  const dryRough = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d4d4d4';
    g.fillRect(0, 0, w, h);
    addGrain(g, w, h, 4000, 0.14, 2);
    // Lastik izleri biraz daha pürüzsüz
    g.fillStyle = 'rgba(130,130,130,0.45)';
    g.fillRect(36, 0, 26, h); g.fillRect(72, 0, 26, h);
    g.fillRect(156, 0, 26, h); g.fillRect(192, 0, 26, h);
  }, { repeat: [1, 24], srgb: false }).tex;

  // Şehir içi asfalt (2 şerit + orta sarı kesikli + kenar çizgisi + hafif aşınma)
  const asphaltCity = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#2d3138';
    g.fillRect(0, 0, w, h);
    // Lastik aşınma izleri
    g.fillStyle = 'rgba(15,18,24,0.34)';
    g.fillRect(78, 0, 56, h); g.fillRect(148, 0, 56, h);
    g.fillRect(308, 0, 56, h); g.fillRect(378, 0, 56, h);
    addGrain(g, w, h, 9000, 0.055, 2);
    // Kenar beyaz şeritler
    g.fillStyle = '#e5e7eb';
    g.fillRect(14, 0, 10, h);
    g.fillRect(w - 24, 0, 10, h);
    // Orta kesikli beyaz/sarı çizgi
    g.fillStyle = '#f8fafc';
    for (let y = 16; y < h; y += 128) g.fillRect(250, y, 12, 72);
    // Hafif kanalizasyon/yama dokusu
    g.fillStyle = 'rgba(18,22,28,0.32)';
    g.fillRect(390, 190, 52, 42);
    g.strokeStyle = 'rgba(10,12,16,0.5)';
    g.lineWidth = 2;
    g.strokeRect(390, 190, 52, 42);
  }, { repeat: [1, 30] }).tex;

  // Otoyol asfaltı (4 şerit + çift sarı + banket)
  const asphaltHW = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#252932';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(12,14,19,0.28)';
    for (const x of [68, 152, 310, 394]) g.fillRect(x, 0, 44, h);
    addGrain(g, w, h, 8000, 0.045, 2);
    g.fillStyle = '#e5e7eb';
    g.fillRect(18, 0, 9, h);
    g.fillRect(w - 27, 0, 9, h);
    // Çift sarı orta ayırıcı
    g.fillStyle = '#f5b700';
    g.fillRect(244, 0, 8, h);
    g.fillRect(260, 0, 8, h);
    // Kesikli şerit çizgileri
    g.fillStyle = '#f1f5f9';
    for (let y = 20; y < h; y += 128) {
      g.fillRect(128, y, 8, 72);
      g.fillRect(376, y, 8, 72);
    }
    // Kedi gözleri
    g.fillStyle = '#fde68a';
    for (let y = 8; y < h; y += 64) {
      g.fillRect(24, y, 5, 10);
      g.fillRect(w - 29, y, 5, 10);
    }
  }, { repeat: [1, 36] }).tex;

  const asphaltRing = asphaltHW.clone();
  asphaltRing.needsUpdate = true;
  asphaltRing.repeat.set(1, 90);

  // === GRANİT / KİLİT TAŞI KALDIRIM ===
  const swH = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c8c8c8';
    g.fillRect(0, 0, w, h);
    addGrain(g, w, h, 2400, 0.14, 2);
    g.strokeStyle = '#383838';
    g.lineWidth = 3;
    for (let y = 0; y < h; y += 32) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      const off = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = off; x < w; x += 64) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke();
      }
    }
  }, { srgb: false });
  const swNorm = heightToNormalTex(swH.canvas, 2.3, [14, 14]);
  const sidewalkTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c6c9ce';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      const off = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = off - 64; x < w + 64; x += 64) {
        const shade = Math.floor(rn(-14, 14));
        g.fillStyle = `rgb(${198 + shade},${196 + shade},${192 + shade})`;
        g.fillRect(x + 2, y + 2, 60, 28);
      }
    }
    addGrain(g, w, h, 2000, 0.04, 2);
  }, { repeat: [14, 14] }).tex;

  // === DOĞAL ÇİM / ARAZİ ===
  const grass = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4e6c38';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) {
      const x = rn(0, w), y = rn(0, h), r = rn(16, 62);
      g.fillStyle = i % 2 === 0 ? 'rgba(63,89,44,0.28)' : 'rgba(104,128,67,0.24)';
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 4500; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(40,62,24,0.35)' : 'rgba(130,158,76,0.26)';
      g.fillRect(rn(0, w), rn(0, h), 2, rn(3, 7));
    }
  }, { repeat: [260, 260] }).tex;

  const parkGrass = grass.clone();
  parkGrass.needsUpdate = true;
  parkGrass.repeat.set(8, 8);

  // === AĞAÇ KABUĞU & YAPRAK ===
  const bark = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4f3a2a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(30,20,12,0.42)' : 'rgba(116,90,68,0.26)';
      g.fillRect(rn(0, w), 0, rn(2, 7), h);
    }
    addGrain(g, w, h, 2400, 0.06, 2);
  }).tex;
  const leaf = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#365836';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = i % 3 === 0 ? '#234026' : i % 3 === 1 ? '#4d7648' : '#315230';
      g.beginPath();
      g.ellipse(rn(0, w), rn(0, h), rn(5, 13), rn(3, 7), rn(0, Math.PI), 0, Math.PI * 2);
      g.fill();
    }
  }).tex;
  const leafH = makeCanvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#777';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      g.fillStyle = i % 2 === 0 ? '#d8d8d8' : '#2a2a2a';
      g.beginPath(); g.arc(rn(0, w), rn(0, h), rn(3, 9), 0, Math.PI * 2); g.fill();
    }
  }, { srgb: false });
  const leafNorm = heightToNormalTex(leafH.canvas, 2.2);

  // === MODERN BİNA CEPHELERİ (Akdeniz/Türkiye gerçekçi sıva, traverten, tuğla + cam pencere yansıması) ===
  function makeFacadeTex(baseHex, accentHex, style = 'modern') {
    const colorMap = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      addGrain(g, w, h, 3600, 0.032, 2);

      // Yatay kat silmeleri / traverten bantlar
      for (let row = 0; row < 4; row++) {
        const y0 = row * 128;
        g.fillStyle = accentHex;
        g.fillRect(0, y0, w, 10);
        g.fillStyle = 'rgba(0,0,0,0.14)';
        g.fillRect(0, y0 + 10, w, 4);

        if (style === 'brick') {
          g.strokeStyle = 'rgba(0,0,0,0.08)';
          g.lineWidth = 1;
          for (let by = y0 + 16; by < y0 + 128; by += 14) {
            g.beginPath(); g.moveTo(0, by); g.lineTo(w, by); g.stroke();
          }
        }

        // 4 Pencere açıklığı
        for (let col = 0; col < 4; col++) {
          const x = col * 128 + 20;
          const y = y0 + 28;
          const ww = 88;
          const wh = 76;
          // Gölge derinliği (gömme çerçeve)
          g.fillStyle = 'rgba(15,23,42,0.45)';
          g.fillRect(x - 6, y - 6, ww + 12, wh + 12);
          g.fillStyle = '#334155';
          g.fillRect(x - 3, y - 3, ww + 6, wh + 6);
          // Cam gradyanı + gökyüzü yansıması
          const grad = g.createLinearGradient(x, y, x + ww, y + wh);
          grad.addColorStop(0, '#93c5fd');
          grad.addColorStop(0.32, '#1e3a5f');
          grad.addColorStop(0.68, '#0f172a');
          grad.addColorStop(1, '#38bdf8');
          g.fillStyle = grad;
          g.fillRect(x, y, ww, wh);
          // Diyagonal cam parlaması
          g.fillStyle = 'rgba(255,255,255,0.14)';
          g.beginPath();
          g.moveTo(x, y); g.lineTo(x + 48, y); g.lineTo(x, y + 54); g.closePath(); g.fill();
          // Doğrama (alüminyum / antrasit)
          g.fillStyle = '#1e293b';
          g.fillRect(x + ww / 2 - 2, y, 4, wh);
          g.fillRect(x, y + wh * 0.62, ww, 3);
          // Denizlik
          g.fillStyle = '#cbd5e1';
          g.fillRect(x - 8, y + wh + 3, ww + 16, 6);
        }
      }
    }).tex;

    const emissiveMap = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          const r = Math.random();
          if (r < 0.48) {
            g.fillStyle = r < 0.34 ? '#ffd98a' : r < 0.43 ? '#fef08a' : '#bae6fd';
            g.fillRect(col * 128 + 20, row * 128 + 28, 88, 76);
          }
        }
      }
    }).tex;

    const roughMap = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#dcdcdc';
      g.fillRect(0, 0, w, h);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          g.fillStyle = '#141414'; // Camlar ayna gibi parlak!
          g.fillRect(col * 128 + 20, row * 128 + 28, 88, 76);
        }
      }
    }, { srgb: false }).tex;

    return { map: colorMap, emissiveMap, roughnessMap: roughMap };
  }

  // === JANT, LASTİK SIRT, PLAKA, H-GATE ===
  const tireTreadH = makeCanvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#999';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e1e1e';
    g.fillRect(28, 0, 8, h); g.fillRect(60, 0, 8, h); g.fillRect(92, 0, 8, h);
    for (let y = 0; y < h; y += 24) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(28, y + 10); g.lineTo(28, y + 16); g.lineTo(0, y + 6); g.fill();
      g.beginPath(); g.moveTo(w, y); g.lineTo(100, y + 10); g.lineTo(100, y + 16); g.lineTo(w, y + 6); g.fill();
    }
  }, { repeat: [1, 2], srgb: false });
  const tireNorm = heightToNormalTex(tireTreadH.canvas, 3.0, [1, 2]);

  const runwayTex = makeCanvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = '#1f232a';
    g.fillRect(0, 0, w, h);
    addGrain(g, w, h, 8000, 0.05, 2);
    // Lastik iniş izleri
    g.fillStyle = 'rgba(10,12,16,0.45)';
    g.fillRect(140, 120, 48, 360);
    g.fillRect(324, 120, 48, 360);
    // Kenar çizgileri
    g.fillStyle = '#f8fafc';
    g.fillRect(20, 0, 12, h);
    g.fillRect(w - 32, 0, 12, h);
    // Orta kesikli çizgi
    for (let y = 40; y < h; y += 110) g.fillRect(248, y, 16, 60);
    // Eşik piyano şeritleri
    for (let i = 0; i < 8; i++) {
      g.fillRect(58 + i * 52, 22, 28, 70);
    }
  }, { repeat: [1, 3] }).tex;

  // Çöl kumu & kar
  const sand = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#dfb874';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = y % 32 === 0 ? 'rgba(180,130,60,0.18)' : 'rgba(255,235,190,0.18)';
      g.fillRect(0, y, w, 8);
    }
    addGrain(g, w, h, 3500, 0.05, 2);
  }, { repeat: [14, 14] }).tex;

  const snow = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#eaf4fc';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(186,230,253,0.22)' : 'rgba(255,255,255,0.4)';
      g.beginPath(); g.arc(rn(0, w), rn(0, h), rn(10, 32), 0, Math.PI * 2); g.fill();
    }
    addGrain(g, w, h, 2000, 0.04, 2);
  }, { repeat: [12, 12] }).tex;

  const hGate = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#94a3b8';
    g.lineWidth = 10;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(56, 56); g.lineTo(56, 200);
    g.moveTo(128, 56); g.lineTo(128, 200);
    g.moveTo(200, 56); g.lineTo(200, 200);
    g.moveTo(56, 128); g.lineTo(200, 128);
    g.stroke();
    g.fillStyle = '#fbbf24';
    g.font = '900 32px Inter, sans-serif';
    g.textAlign = 'center';
    g.fillText('1', 56, 40); g.fillText('3', 128, 40); g.fillText('5', 200, 40);
    g.fillText('2', 56, 236); g.fillText('4', 128, 236); g.fillText('6', 200, 236);
  }).tex;

  const contactShadow = makeCanvasTex(128, 128, (g, w, h) => {
    const q = g.createRadialGradient(64, 64, 10, 64, 64, 62);
    q.addColorStop(0, 'rgba(0,0,0,0.78)');
    q.addColorStop(0.55, 'rgba(0,0,0,0.38)');
    q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  }).tex;

  const facades = [
    makeFacadeTex('#e9e2d6', '#c9beab', 'modern'),  // Warm limestone / travertine
    makeFacadeTex('#d7dde5', '#94a3b8', 'modern'),  // Modern grey-blue
    makeFacadeTex('#f1ece1', '#d6c7ad', 'modern'),  // Cream Mediterranean
    makeFacadeTex('#cbd5e1', '#64748b', 'modern'),  // Glass office tower
    makeFacadeTex('#c89f86', '#9a6b52', 'brick'),   // Terracotta brick
    makeFacadeTex('#dbe4ec', '#94a3b8', 'modern')   // Cool plaster
  ];

  // Gerçekçi plaka üretici
  const PLATE_CODES = ['82', '82', '82', '35', '34', '06', '27', '07', '16', '01'];
  const PLATE_WORDS = ['TRFK', 'EGE', 'PRO', 'AAA', 'YNS', 'NEO'];
  const PLATE_NUMS = ['82', '01', '34', '1923', '2026', '508', '911', '07'];
  let plateIdx = 0;

  function makePlateTex(customTxt) {
    const idx = plateIdx++;
    const txt = customTxt || `${PLATE_CODES[idx % PLATE_CODES.length]} ${PLATE_WORDS[idx % PLATE_WORDS.length]} ${PLATE_NUMS[idx % PLATE_NUMS.length]}`;
    return makeCanvasTex(256, 56, (g, w, h) => {
      g.fillStyle = '#f8fafc';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#0f172a';
      g.lineWidth = 4;
      g.strokeRect(2, 2, w - 4, h - 4);
      g.fillStyle = '#1d4ed8';
      g.fillRect(3, 3, 30, h - 6);
      g.fillStyle = '#fff';
      g.font = '800 15px Inter, sans-serif';
      g.textAlign = 'center';
      g.fillText('TR', 18, 43);
      g.fillStyle = '#0f172a';
      g.font = '900 28px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(txt, 144, 38);
    }, { repeat: [1, 1] }).tex;
  }

  return {
    roadNorm,
    wetRough,
    dryRough,
    asphaltCity,
    asphaltHW,
    asphaltRing,
    sidewalkTex,
    swNorm,
    grass,
    parkGrass,
    bark,
    leaf,
    leafNorm,
    tireNorm,
    runwayTex,
    sand,
    snow,
    hGate,
    contactShadow,
    facades,
    makePlateTex
  };
}

export function makeSignLabelMesh(text, w, h, bg = '#0f172a', fg = '#f8fafc', accent = null) {
  const { tex } = makeCanvasTex(512, Math.max(96, Math.round(512 * (h / w))), (g, cw, ch) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, cw, ch);
    if (accent) {
      g.fillStyle = accent;
      g.fillRect(0, 0, cw, Math.max(8, ch * 0.1));
      g.fillRect(0, ch - Math.max(8, ch * 0.1), cw, Math.max(8, ch * 0.1));
    }
    g.strokeStyle = 'rgba(255,255,255,0.28)';
    g.lineWidth = 4;
    g.strokeRect(4, 4, cw - 8, ch - 8);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let fontSize = Math.round(ch * 0.48);
    g.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
    while (g.measureText(text).width > cw * 0.88 && fontSize > 16) {
      fontSize -= 2;
      g.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
    }
    g.fillText(text, cw / 2, ch / 2 + 2);
  }, { repeat: [1, 1] });
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.2 })
  );
}
