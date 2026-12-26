import { state } from '../core/state.js';

export function downloadCertificate(name) {
  const c = document.createElement('canvas');
  c.width = 1280; c.height = 800;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 1280, 800);
  bg.addColorStop(0, '#0b192c');
  bg.addColorStop(1, '#1e3a5f');
  g.fillStyle = bg;
  g.fillRect(0, 0, 1280, 800);

  g.strokeStyle = '#fbbf24';
  g.lineWidth = 14;
  g.strokeRect(32, 32, 1216, 736);
  g.strokeStyle = 'rgba(56,189,248,0.45)';
  g.lineWidth = 4;
  g.strokeRect(52, 52, 1176, 696);

  g.fillStyle = '#fbbf24';
  g.font = '900 48px Inter, system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('🏆 TRAFİKKURALPRO AAA SÜRÜCÜ BELGESİ', 640, 148);

  g.fillStyle = '#93c5fd';
  g.font = '700 24px Inter, system-ui, sans-serif';
  g.fillText('TÜBİTAK 2204 · 3D & WebXR Trafik Kuralları Eğitim Simülasyonu', 640, 204);

  g.fillStyle = '#f8fafc';
  g.font = '900 62px Inter, system-ui, sans-serif';
  g.fillText((name || 'ŞAMPİYON SÜRÜCÜ').trim().toUpperCase(), 640, 345);

  g.fillStyle = '#cbd5e1';
  g.font = '600 26px Inter, system-ui, sans-serif';
  g.fillText('Egeport, Bozkurtport Havaalanı, Taşyüz, Buzaltı ve Sisdağ parkurlarını', 640, 428);
  g.fillText('trafik kurallarına uyarak başarıyla tamamlamıştır.', 640, 468);

  g.fillStyle = '#34d399';
  g.font = '800 32px JetBrains Mono, monospace';
  g.fillText(`PUAN: ${state.score}  ·  LEVHA: ${state.learnedSigns.size}/12  ·  CAN: ${state.hp}/3`, 640, 560);

  g.fillStyle = '#fbbf24';
  g.font = '700 22px Inter, sans-serif';
  g.fillText(new Date().toLocaleDateString('tr-TR'), 640, 680);

  const a = document.createElement('a');
  a.download = 'TrafikKuralPro-AAA-Sertifika.png';
  a.href = c.toDataURL('image/png');
  a.click();
}
