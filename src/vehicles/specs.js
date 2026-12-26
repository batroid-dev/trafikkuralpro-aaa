import * as THREE from 'three';

export const VEH_SPECS = {
  togg: {
    brand: 'Togg T10X', logoKey: 'togg', emCol: '#00b4d8', dash: 'digital', type: 'suv',
    cat: 'Elektrikli SUV', col: 0xb91c1c, maxBoost: 1.06, accel: 1.16, brake: 1.10, grip: 1.08, sound: 'ev', ev: true,
    caliperCol: 0x0ea5e9, plate: '82 TOGG 10', glbHint: 'Anadolu Kırmızısı'
  },
  bmw: {
    brand: 'BMW M4 Competition', logoKey: 'bmw', emCol: '#0066b1', dash: 'digital', type: 'coupe',
    cat: 'Spor Coupe', col: 0x1d4ed8, maxBoost: 1.14, accel: 1.28, brake: 1.20, grip: 1.16, sound: 'sport',
    caliperCol: 0xef4444, plate: '82 BMW 04', glbHint: 'Portimao Mavisi'
  },
  mercedes: {
    brand: 'Mercedes-AMG GT', logoKey: 'mercedes', emCol: '#e2e8f0', dash: 'digital', type: 'supercar',
    cat: 'Süper Spor', col: 0xc8d0da, maxBoost: 1.18, accel: 1.34, brake: 1.26, grip: 1.20, sound: 'v8',
    caliperCol: 0xf59e0b, plate: '34 AMG 63', glbHint: 'Selenit Grisi'
  },
  porsche: {
    brand: 'Ferrari / GT Super', logoKey: 'porsche', emCol: '#dc2626', dash: 'analog', type: 'supercar',
    cat: 'Süper Spor (GLB)', col: 0xc81d25, maxBoost: 1.22, accel: 1.38, brake: 1.30, grip: 1.24, sound: 'sport',
    caliperCol: 0xfacc15, plate: '34 GT 458', glbHint: 'Gerçek 3D GLB Model'
  },
  tesla: {
    brand: 'Tesla Model S Plaid', logoKey: 'tesla', emCol: '#ef4444', dash: 'digital', type: 'sedan',
    cat: 'Elektrikli Sedan', col: 0xf1f5f9, maxBoost: 1.17, accel: 1.40, brake: 1.18, grip: 1.14, sound: 'ev', ev: true,
    caliperCol: 0xdc2626, plate: '06 EV 100', glbHint: 'İnci Beyazı'
  },
  audi: {
    brand: 'Audi A7 Sportback', logoKey: 'audi', emCol: '#e2e8f0', dash: 'digital', type: 'sedan',
    cat: 'Executive Sedan', col: 0x334155, maxBoost: 1.10, accel: 1.14, brake: 1.12, grip: 1.12, sound: 'sedan',
    caliperCol: 0xe11d48, plate: '34 AUD 07', glbHint: 'Daytona Grisi'
  },
  rangerover: {
    brand: 'Range Rover Sport', logoKey: 'rangerover', emCol: '#10b981', dash: 'digital', type: 'suv',
    cat: 'Lüks SUV', col: 0x064e3b, maxBoost: 1.05, accel: 1.06, brake: 1.04, grip: 1.06, sound: 'v8',
    caliperCol: 0xef4444, plate: '34 RR 001', glbHint: 'British Racing'
  },
  mustang: {
    brand: 'Ford Mustang GT', logoKey: 'mustang', emCol: '#fb923c', dash: 'analog', type: 'coupe',
    cat: 'Muscle V8', col: 0xea580c, maxBoost: 1.15, accel: 1.28, brake: 1.14, grip: 1.04, sound: 'v8',
    caliperCol: 0xf97316, plate: '35 GT 500', glbHint: 'Cyber Orange'
  },
  vw: {
    brand: 'Volkswagen Passat', logoKey: 'vw', emCol: '#0052a5', dash: 'analog', type: 'sedan',
    cat: 'Aile Sedan', col: 0xb91c1c, maxBoost: 1.00, accel: 1.00, brake: 1.00, grip: 1.00, sound: 'sedan',
    caliperCol: 0x94a3b8, plate: '82 VW 082', glbHint: 'Kızıl Metalik'
  },
  peugeot: {
    brand: 'Peugeot 508', logoKey: 'peugeot', emCol: '#fbbf24', dash: 'digital', type: 'sedan',
    cat: 'Fastback Sedan', col: 0x047857, maxBoost: 1.03, accel: 1.04, brake: 1.06, grip: 1.06, sound: 'sedan',
    caliperCol: 0xfbbf24, plate: '82 PEU 508', glbHint: 'Zümrüt Yeşili'
  },
  ford: {
    brand: 'Ford Transit', logoKey: 'ford', emCol: '#003478', dash: 'analog', type: 'van',
    cat: 'Ticari Van', col: 0xf8fafc, maxBoost: 0.92, accel: 0.86, brake: 0.86, grip: 0.90, sound: 'diesel',
    caliperCol: 0x64748b, plate: '82 TRN 350', glbHint: 'Frozen White'
  },
  truck: {
    brand: 'Mercedes Actros TIR', logoKey: 'truck', emCol: '#38bdf8', dash: 'analog', type: 'truck',
    cat: 'Ağır Vasıta', col: 0x1e3a8a, maxBoost: 0.82, accel: 0.68, brake: 0.68, grip: 0.80, sound: 'diesel',
    caliperCol: 0x475569, plate: '82 TIR 1848', glbHint: 'Lojistik Mavisi'
  },
  moto: {
    brand: 'Yamaha MT-07', logoKey: 'moto', emCol: '#ef4444', dash: 'digital', type: 'moto',
    cat: 'Motosiklet', col: 0xe63946, maxBoost: 1.12, accel: 1.32, brake: 1.16, grip: 1.14, sound: 'moto',
    caliperCol: 0xfbbf24, plate: '82 MT 07', glbHint: 'Racing Red'
  },
  ebike: {
    brand: 'E-Bisiklet Pro', logoKey: 'ebike', emCol: '#06d6a0', dash: 'digital', type: 'ebike',
    cat: 'Elektrikli Bisiklet', col: 0x0ea5e9, maxBoost: 0.56, accel: 0.78, brake: 1.06, grip: 1.02, sound: 'ev', ev: true,
    caliperCol: 0x06d6a0, plate: 'E-BIKE', glbHint: 'Akıllı Şehir'
  }
};

export const VEH_KEYS = ['togg', 'bmw', 'mercedes', 'porsche', 'tesla', 'audi', 'rangerover', 'mustang', 'vw', 'peugeot', 'ford', 'truck'];
export const ALL_VEH_KEYS = Object.keys(VEH_SPECS);

const LOGO_CACHE = {};

export function getBrandLogoTex(key) {
  if (LOGO_CACHE[key]) return LOGO_CACHE[key];
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#0b101b';
  g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#cbd5e1'; g.lineWidth = 8; g.stroke();

  if (key === 'audi') {
    [62, 106, 150, 194].forEach(cx => {
      g.beginPath(); g.arc(cx, 128, 30, 0, Math.PI * 2);
      g.strokeStyle = '#f8fafc'; g.lineWidth = 8; g.stroke();
    });
  } else if (key === 'bmw') {
    const ir = 74;
    [[Math.PI, Math.PI * 1.5, '#0066b1'], [Math.PI * 1.5, Math.PI * 2, '#fff'], [0, Math.PI * 0.5, '#0066b1'], [Math.PI * 0.5, Math.PI, '#fff']].forEach(([a1, a2, col]) => {
      g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, ir, a1, a2); g.closePath(); g.fillStyle = col; g.fill();
    });
    g.strokeStyle = '#cbd5e1'; g.lineWidth = 5;
    g.beginPath(); g.arc(128, 128, ir, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#fff'; g.font = '900 32px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(128, 128); g.rotate(-0.6); g.fillText('B', 0, -96); g.restore();
    g.fillText('M', 128, 32);
    g.save(); g.translate(128, 128); g.rotate(0.6); g.fillText('W', 0, -96); g.restore();
  } else if (key === 'vw') {
    const bg = g.createRadialGradient(128, 96, 10, 128, 128, 118);
    bg.addColorStop(0, '#0066cc'); bg.addColorStop(1, '#001e50');
    g.fillStyle = bg; g.beginPath(); g.arc(128, 128, 116, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#f8fafc'; g.lineWidth = 15; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(86, 46); g.lineTo(128, 132); g.lineTo(170, 46); g.stroke();
    g.beginPath(); g.moveTo(58, 84); g.lineTo(96, 196); g.lineTo(128, 128); g.lineTo(160, 196); g.lineTo(198, 84); g.stroke();
  } else if (key === 'togg') {
    const bg = g.createRadialGradient(128, 128, 12, 128, 128, 118);
    bg.addColorStop(0, '#0e7490'); bg.addColorStop(1, '#082f49');
    g.fillStyle = bg; g.beginPath(); g.arc(128, 128, 116, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#38bdf8'; g.lineWidth = 9; g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(64, 86); g.lineTo(116, 128); g.lineTo(64, 170);
    g.moveTo(192, 86); g.lineTo(140, 128); g.lineTo(192, 170); g.stroke();
  } else if (key === 'mercedes' || key === 'truck') {
    g.strokeStyle = '#f1f5f9'; g.lineWidth = 11;
    g.beginPath(); g.arc(128, 128, 98, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f8fafc';
    for (let k = 0; k < 3; k++) {
      g.save(); g.translate(128, 128); g.rotate((k * Math.PI * 2) / 3);
      g.beginPath(); g.moveTo(0, -92); g.lineTo(14, -8); g.lineTo(0, 8); g.lineTo(-14, -8); g.closePath(); g.fill();
      g.restore();
    }
  } else if (key === 'porsche') {
    g.fillStyle = '#dc2626'; g.beginPath(); g.arc(128, 128, 116, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#facc15';
    g.beginPath(); g.moveTo(70, 50); g.lineTo(186, 50); g.lineTo(186, 146); g.quadraticCurveTo(186, 198, 128, 218); g.quadraticCurveTo(70, 198, 70, 146); g.closePath(); g.fill();
    g.fillStyle = '#0f172a'; g.font = '900 32px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('GT', 128, 142);
  } else if (key === 'tesla') {
    g.strokeStyle = '#ef4444'; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 116, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f8fafc';
    g.beginPath(); g.moveTo(52, 72); g.quadraticCurveTo(128, 50, 204, 72); g.lineTo(192, 88); g.quadraticCurveTo(128, 72, 64, 88); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(92, 90); g.lineTo(164, 90); g.lineTo(128, 204); g.closePath(); g.fill();
  } else if (key === 'peugeot') {
    g.fillStyle = '#f8fafc'; g.font = '900 26px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('PEUGEOT', 128, 116);
    g.fillStyle = '#fbbf24'; g.font = '900 36px Inter, sans-serif'; g.fillText('508', 128, 158);
  } else if (key === 'ford') {
    g.save(); g.translate(128, 128); g.scale(1, 0.54);
    g.fillStyle = '#003478'; g.beginPath(); g.arc(0, 0, 108, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#f1f5f9'; g.lineWidth = 10; g.stroke(); g.restore();
    g.fillStyle = '#fff'; g.font = 'italic 900 56px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Ford', 128, 132);
  } else if (key === 'rangerover') {
    g.fillStyle = '#047857'; g.beginPath(); g.arc(128, 128, 116, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = '900 24px Inter, sans-serif'; g.textAlign = 'center';
    g.fillText('RANGE', 128, 118); g.fillText('ROVER', 128, 146);
  } else if (key === 'mustang') {
    g.fillStyle = '#dc2626'; g.fillRect(102, 40, 18, 176);
    g.fillStyle = '#fff'; g.fillRect(120, 40, 16, 176);
    g.fillStyle = '#2563eb'; g.fillRect(136, 40, 18, 176);
    g.fillStyle = '#0f172a'; g.font = '900 32px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('GT', 128, 136);
  } else if (key === 'moto') {
    g.fillStyle = '#dc2626'; g.beginPath(); g.arc(128, 128, 114, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = '900 38px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MT', 128, 128);
  } else {
    g.fillStyle = '#10b981'; g.font = '900 44px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EV', 128, 128);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  LOGO_CACHE[key] = tex;
  return tex;
}
