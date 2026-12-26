// 12 Trafik Levhası, Sorular, Görevler ve Yüksek Çözünürlüklü Levha Çizici

export const SQ = {
  dur: ['Bu trafik levhası ne anlama gelir?', ['Dur ve yolu kontrol et', 'İlerle', 'Park yeri', 'Hız sınırı yok'], 0],
  yol: ['Bu üçgen trafik levhası ne anlama gelir?', ['Yol ver', 'Hızlan', 'Park et', 'Girilmez'], 0],
  yaya: ['Bu mavi levha neyi bildirir?', ['Yaya geçidi var', 'Otopark', 'Hastane', 'Bisiklet yolu'], 0],
  hiz: ['Bu levha neyi gösterir?', ['En fazla 30 km/s hızla gidilir', 'En az 30 km/s gidilir', '30 metre sonra dur', '30 numaralı yol'], 0],
  girilmez: ['Bu kırmızı daireli levha ne anlama gelir?', ['Bu yola girmek yasak', 'Tek yön', 'Park yeri', 'Yol çalışması'], 0],
  okul: ['Bu trafik levhası sürücüye neyi bildirir?', ['Okul geçidi, çocuklara dikkat', 'Park yeri', 'Hastane yakın', 'Piknik alanı'], 0],
  park_yasak: ['Bu trafik levhası ne anlama gelir?', ['Park yapmak yasak', 'Ücretsiz otopark', 'Sadece kamyon parkı', 'Duraklama serbest'], 0],
  saga_donulmez: ['Bu levha sürücüye neyi yasaklar?', ['Sağa dönülmez', 'Sola dönülmez', 'U dönüşü serbest', 'İleri gidilmez'], 0],
  dikkat: ['Ünlem işaretli bu üçgen levha ne anlama gelir?', ['Dikkat! Tehlikeli yol / uyarı', 'Bilgi merkezi', 'Hız serbest', 'Yol bitti'], 0],
  bisiklet: ['Bu levha neyi bildirir?', ['Bisiklet geçebilir, dikkat', 'Bisiklet yasak', 'Motosiklet yarışı', 'Otopark'], 0],
  hastane: ["Üzerinde 'H' bulunan bu mavi levha neyi gösterir?", ['Hastane yakın, sessiz ve yavaş ol', 'Helikopter pisti', 'Hızlı yol', 'Havaalanı'], 0],
  doner: ['Bu üçgen levha sürücüyü neye karşı uyarır?', ['İleride döner kavşak var', 'U dönüşü yasak', 'Tek yönlü sokak', 'Geri dönüş serbest'], 0]
};

export const SIGN_KEYS = Object.keys(SQ);

export const QC = [
  ['Yaya geçidinden geçmeden önce hangi sırayla bakmalısın?', ['Sağ-sol-sağ', 'Sol-sağ-sol', 'Sadece sağ', 'Hiç bakmam'], 1],
  ['Yaya geçidinde araç yaklaşıyor. Ne yaparsın?', ['Koşarım', 'Aracın durduğundan emin olurum', 'El sallayıp geçerim', 'Gözümü kapatırım'], 1],
  ['Işık yeşil ama bir araç hâlâ hızla geliyor. Ne yaparsın?', ['Hemen geçerim', 'Aracın durmasını beklerim', 'Koşarak geçerim', 'Arkadaşımı öne sürerim'], 1],
  ['Ambulans sireni duydun. Ne yaparsın?', ['Yola çıkarım', 'Kenarda durup geçmesini beklerim', 'Koşarak geçerim', 'Sireni taklit ederim'], 1],
  ['Yaya ışığı kırmızı, araç yok gibi. Ne yaparsın?', ['Geçerim', 'Yeşil yanana kadar beklerim', 'Koşarım', 'Arkadaşıma sorarım'], 1]
];

export const QS = [
  ['Kaldırımda nasıl yürümelisin?', ['Yolun kenarında', 'Yoldan uzak, binalara yakın', 'Koşarak', 'Yolun ortasında'], 1],
  ['Park halindeki araçların arasından yola çıkılır mı?', ['Evet, kısa yoldur', 'Hayır, sürücüler beni göremez', 'Sadece koşarsam', 'Sadece geceleri'], 1],
  ['Yangın çıkarsa kimi ararsın?', ['Kimseyi', "112 Acil Çağrı Merkezi'ni", 'Sadece arkadaşımı', 'Yangını izlerim'], 1],
  ['Üst geçit varken yolu geçmek için ne yapmalısın?', ['Yolun ortasından geçerim', 'Üst geçidi kullanırım', 'Koşarım', 'Gözümü kapatırım'], 1],
  ['Arabaya bindiğinde ilk ne yapmalısın?', ['Hemen gaza basarım', 'Emniyet kemerimi takarım', 'Korna çalarım', 'Camı açarım'], 1]
];

export const QJ = ['Yaya geçidi yokken yolun ortasından geçmek doğru mu?', ['Evet', 'Hayır, yaya geçidini kullanırım', 'Sadece hızlıysam', 'Sadece araç yoksa'], 1];

export const QL = [
  ['Kırmızı ışık yanıyor. Yayalar ne yapar?', ['Geçer', 'Bekler', 'Koşar', 'Yola çıkar'], 1, 'r'],
  ['Sarı ışık yanıyor. Ne yaparsın?', ['Hızla geçerim', 'Durur, yeşili beklerim', 'Koşarım', 'Geri giderim'], 1, 'y'],
  ['Yeşil ışık yandı ama bir araç hâlâ geliyor. Ne yaparsın?', ['Hemen geçerim', 'Aracın durduğundan emin olurum', 'Koşarım', 'Gözümü kapatırım'], 1, 'g']
];

export const QMATH = [
  ['Yol-Hız-Zaman: Saniyede 10 metre giden bir araç, 800 metrelik yolu kaç saniyede gider?', ['80 saniye', '40 saniye', '8 saniye', '100 saniye'], 0],
  ['Yol-Hız-Zaman: Yağmurlu veya buzlu havada aynı hızda giderken duruş mesafesi nasıl değişir?', ['Uzar, daha geç dururuz', 'Kısalır', 'Hiç değişmez', 'Sıfır olur'], 0],
  ['Yol-Hız-Zaman: Saatte 60 km hızla giden bir araç, 30 dakikada (yarım saatte) kaç km yol alır?', ['30 km', '60 km', '120 km', '15 km'], 0],
  ["Yol-Hız-Zaman: Okul önünde hız sınırı 30 km/s'dir. 60 km/s ile gidersen sınırı kaç km/s aşmış olursun?", ['30 km/s', '90 km/s', '15 km/s', '0 km/s'], 0]
];

export const OM_MISSION = {
  n: 'Ömer Operasyonu (Arduino Yangını!)',
  s: [
    ['ARKADAŞ', "Arkadaşın Ömer'i buldun! Arduino projesini eve götürüyorsunuz! 😄", 150],
    ['EVİM', "EYVAH! Ömer ile Arduino'yu bağlarken patlattınız! 💥 Evde yangın çıktı! Hemen İtfaiye'ye koş!", 150, 'boom'],
    ['İTFAİYE', "112 Acil Çağrı Merkezi'ni aradın! Kırmızı itfaiye aracı sirenlerle eve doğru yola çıktı! 🚒", 250, 'truck']
  ]
};

export const MP_DRV = [
  { n: 'Taşyüz Keşfi & Market', s: [['TAŞYÜZ MARKET', "Taşyüz Market'e güvenle ulaştın! Doğudaki dev Piramitleri de serbestçe gezebilirsin!", 300, 'math']] },
  { n: 'Buzaltı Kış Seferi', s: [['BUZALTI MARKET', "Buzaltı Market'e kaygan buzlu yolda güvenle ulaştın!", 300, 'math']] },
  { n: 'Sisdağ Zirve Yolculuğu', s: [['SİSDAĞ MARKET', "Sisdağ Market'e kurallara uyarak ulaştın!", 300, 'math']] }
];

export const AIRPORT_MISSION = {
  n: 'ÖDÜL GÖREVİ: Bozkurtport Havaalanı ✈️',
  s: [
    ['HAVAALANI', "🎉 SÜRPRİZ ÖDÜL! Tüm şehir görevlerini başarıyla bitirdiğin için UÇAK SÜRME EHLİYETİ kazandın!\n✈️ Pistteki jete bin (F / Y), tam gaz havalan ve Büyük Okyanus üzerinde heyecanlı finali yaşa!", 500, 'pilot']
  ]
};

export const IMC = {};
export const IMG = {};

function drawSignCanvas(t) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.scale(2, 2);
  g.lineJoin = 'round';
  g.lineCap = 'round';

  const poly = (n, r, rot) => {
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = rot + (i * Math.PI * 2) / n;
      g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    }
    g.closePath();
  };
  const fl = col => { g.fillStyle = col; g.fill(); };
  const tx = (s, y, sz, col) => {
    g.fillStyle = col;
    g.font = `900 ${sz}px Inter, system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(s, 64, y);
  };
  const rrect = (x, y, w, h, r) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };

  if (t === 'dur') {
    poly(8, 60, 0.3927); fl('#fff');
    poly(8, 54, 0.3927); fl('#d90429');
    tx('DUR', 66, 34, '#fff');
  } else if (t === 'yol') {
    poly(3, 60, Math.PI / 2); fl('#d90429');
    poly(3, 38, Math.PI / 2); fl('#fff');
  } else if (t === 'yaya') {
    rrect(4, 4, 120, 120, 12); fl('#fff');
    rrect(9, 9, 110, 110, 8); fl('#0077b6');
    poly(3, 44, -Math.PI / 2); fl('#fff');
    g.fillStyle = '#111';
    g.beginPath(); g.arc(64, 50, 6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 5;
    g.beginPath();
    g.moveTo(64, 58); g.lineTo(64, 74); g.lineTo(57, 86);
    g.moveTo(64, 74); g.lineTo(71, 86);
    g.moveTo(64, 62); g.lineTo(54, 70);
    g.moveTo(64, 62); g.lineTo(74, 70);
    g.stroke();
  } else if (t === 'hiz') {
    g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); fl('#d90429');
    g.beginPath(); g.arc(64, 64, 46, 0, Math.PI * 2); fl('#fff');
    tx('30', 66, 54, '#111');
  } else if (t === 'girilmez') {
    g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); fl('#d90429');
    g.fillStyle = '#fff'; g.fillRect(22, 54, 84, 20);
  } else if (t === 'okul') {
    rrect(4, 4, 120, 120, 18); fl('#1e3a8a');
    rrect(11, 11, 106, 106, 13);
    g.strokeStyle = '#fff'; g.lineWidth = 3.5; g.stroke();
    g.beginPath(); g.moveTo(64, 26); g.lineTo(106, 104); g.lineTo(22, 104); g.closePath(); fl('#fff');
    g.fillStyle = '#111';
    for (let i = 0; i < 5; i++) {
      const bx = 34 + i * 13;
      g.fillRect(bx, 88, 7, 13);
    }
    g.beginPath(); g.arc(54, 58, 5, 0, Math.PI * 2); g.fill();
    g.fillRect(49, 64, 10, 19);
    g.beginPath(); g.arc(73, 63, 4.2, 0, Math.PI * 2); g.fill();
    g.fillRect(69, 68, 8, 16);
  } else if (t === 'park_yasak') {
    g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); fl('#d90429');
    g.beginPath(); g.arc(64, 64, 46, 0, Math.PI * 2); fl('#0077b6');
    g.strokeStyle = '#d90429'; g.lineWidth = 14;
    g.beginPath(); g.moveTo(28, 28); g.lineTo(100, 100); g.stroke();
  } else if (t === 'saga_donulmez') {
    g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); fl('#d90429');
    g.beginPath(); g.arc(64, 64, 46, 0, Math.PI * 2); fl('#fff');
    g.strokeStyle = '#111'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(46, 90); g.lineTo(46, 56); g.lineTo(82, 56); g.stroke();
    g.beginPath(); g.moveTo(72, 44); g.lineTo(86, 56); g.lineTo(72, 68); g.stroke();
    g.strokeStyle = '#d90429'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(28, 28); g.lineTo(100, 100); g.stroke();
  } else if (t === 'dikkat') {
    poly(3, 60, -Math.PI / 2); fl('#d90429');
    poly(3, 44, -Math.PI / 2); fl('#fff');
    tx('!', 70, 56, '#111');
  } else if (t === 'bisiklet') {
    poly(3, 60, -Math.PI / 2); fl('#d90429');
    poly(3, 44, -Math.PI / 2); fl('#fff');
    g.strokeStyle = '#111'; g.lineWidth = 5;
    g.beginPath(); g.arc(48, 78, 10, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(80, 78, 10, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(48, 78); g.lineTo(64, 64); g.lineTo(80, 78); g.moveTo(64, 64); g.lineTo(60, 55); g.stroke();
  } else if (t === 'hastane') {
    rrect(6, 6, 116, 116, 12); fl('#fff');
    rrect(12, 12, 104, 104, 8); fl('#0077b6');
    tx('H', 66, 76, '#fff');
  } else if (t === 'doner') {
    poly(3, 60, -Math.PI / 2); fl('#d90429');
    poly(3, 44, -Math.PI / 2); fl('#fff');
    g.strokeStyle = '#111'; g.lineWidth = 7;
    g.beginPath(); g.arc(64, 72, 16, 0.4, 5.7); g.stroke();
    g.fillStyle = '#111';
    g.beginPath(); g.moveTo(78, 60); g.lineTo(85, 73); g.lineTo(70, 72); g.fill();
  }
  return c;
}

function drawLightCanvas(k) {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 192;
  const g = c.getContext('2d');
  g.scale(1.5, 1.5);
  g.fillStyle = '#1e242c';
  g.fillRect(6, 2, 52, 124);
  [['r', '#ff2a1a', '#3a1410', 24], ['y', '#ffc400', '#3a2c00', 64], ['g', '#22e06b', '#0b3a1c', 104]].forEach(([n, on, off, y]) => {
    g.fillStyle = n === k ? on : off;
    g.beginPath(); g.arc(32, y, 17, 0, Math.PI * 2); g.fill();
  });
  return c;
}

export function initSignAssets() {
  SIGN_KEYS.forEach(t => {
    IMC[t] = drawSignCanvas(t);
    IMG[t] = IMC[t].toDataURL();
  });
  ['r', 'y', 'g'].forEach(t => {
    IMC[t] = drawLightCanvas(t);
    IMG[t] = IMC[t].toDataURL();
  });
}
