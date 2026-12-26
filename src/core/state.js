// Merkezi Oyun Durumu & Ayarlar
export const GEAR_MAX = [0, 20, 32, 52, 74, 96, 120];
export const RL = [-245, -175, -105, -35, 35, 105, 175, 245];
export const BC = [-210, -140, -70, 0, 70, 140, 210];
export const GFX_NAMES = ['⚡ Hızlı (60 FPS)', '✨ Dengeli AAA', '🔥 Ultra AAA (GTAO+4K)'];
export const GFX_SHORT = ['⚡ Hızlı', '✨ Dengeli', '🔥 Ultra'];
export const TRAFFIC_COUNTS = [14, 28, 44];
export const RADIO_STATIONS = [
  'Kapalı',
  '📻 Egeport FM 82',
  '🎹 Synthwave Drive',
  '🎧 Chill Lo-Fi'
];

export const state = {
  // Temel oyun akışı
  st: 'menu', // menu | play | quiz | info | crash | end | album
  score: 0,
  hp: 3,
  gear: 1,
  autoTrans: true,
  cwCount: 0,
  gt: 0,
  timeScale: 1.0,
  rawDt: 0.016,

  // Ortam & Grafik
  D: 1, // 0: Gündüz, 1: Gün Batımı, 2: Gece + Yağmur
  dayCycle: false,
  timeOfDay: 17.6, // saat (0-24)
  SH: 1,
  GFX: 1,
  trafficDensity: 1, // 0: Az, 1: Orta, 2: Yoğun
  muted: false,
  demoMode: false,
  MOB: false,

  // Oyuncu
  yaw: 0,
  pitch: 0,
  py: 0,
  vy: 0,
  keys: {},
  selectedVeh: 'togg',
  riding: null, // { obj, type, color, baseY, origScale }
  camMode: 0, // 0: Dış takip, 1: Kokpit içi
  engineOn: false,
  beltOn: false,
  beltRewardedMi: -1,
  lightsOn: false,
  desertLightAwarded: false,
  blinkDir: 0, // -1 sol, 0 kapalı, 1 sağ
  turnAcc: 0,
  radioIdx: 0,
  radioTimer: 0,
  doorAnim: 0,
  doorTarget: null,

  // Hız & Gösterge önbelleği
  lastKmh: 0,
  lastRpm: 0,
  lastStatusTxt: 'Lim: 50 · 🟢 YEŞİL',
  lastBrkM: 0,

  // Görevler & İlerleme
  MQ: [],
  mi: 0,
  si: 0,
  brd: 0,
  errs: {},
  cq: null,
  msg: '',
  after: '',
  learnedSigns: new Set(),
  visitedCities: new Set(['EGEPORT']),

  // Cooldown zamanlayıcıları
  cd: 0,
  sgT: 0,
  redCD: 0,
  pedCD: 0,
  carCD: 0,
  zoneCD: 0,
  speedCD: 0,
  radarCD: 0,
  offCD: 0,
  overSpdT: 0,
  turnCD: 0,
  yieldPedCD: 0,
  ambYieldCD: 0,
  navWarnedMi: -1,
  evT: 90,
  fs: 0,
  snapT: 0,
  toastUntil: 0,
  screechCD: 0,
  trkT: 0,
  fireActive: false,
  truckActive: false,
  crashT: 0,
  crashDx: 0,
  crashDz: 0,

  // Uçuş & Final
  pilotLicense: false,
  flying: false,
  planeSpeed: 0,
  planePitch: 0,
  planeRoll: 0,
  planeYaw: Math.PI,
  oceanFlightT: 0,
  engineFailed: false,
  planeCrashed: false,
  rescueT: 0,
  splashT: 0,

  // UI bayrakları
  showingBigMap: false,
  showingAlbum: false,

  // Mobil
  jx: 0,
  jy: 0,
  mobGas: 0,
  mobBrk: 0,
  mobSteerL: 0,
  mobSteerR: 0,

  // Öğretici
  tutEnabled: true,
  tutDone: new Set(),
  activeTut: null,
  tutStepIdx: 0,
  tutAnimT: 0,
  tutHoldT: 0,
  tutCooldown: 0,

  // Showroom
  showroomYaw: 0.68,
  showroomPitch: 0.20,
  showroomDist: 7.8,
  showroomAutoSpin: true,
  showroomDragging: false,

  // FPS izleyici
  fpsFrames: 0,
  fpsAcc: 0,
  lowFpsHits: 0
};
