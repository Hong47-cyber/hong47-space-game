// EMBER REACH — semua angka tuning, palet, dan nama dunia.
// Satu-satunya tempat angka-angka game tinggal: ubah di sini, bukan di file lain.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 4200;
export const WORLD_H = 3000;

// Misi: waktu awal (detik), skor, dan hadiah.
export const MISSION_TIME = 300;          // 5 menit di awal
export const TIME_PER_SURVEY = 20;         // +waktu tiap situs disurvei
export const TIME_PER_DISCOVERY = 5;       // +waktu tiap situs ditemukan
export const SCORE_DISCOVERY = 150;        // skor menemukan situs baru
export const SCORE_SURVEY = 400;           // skor menyelesaikan survei
export const SCORE_RING_BONUS = 120;       // bonus per cincin jarak dari rumah
export const FUEL_PER_DISCOVERY = 8;       // bahan bakar kembali tiap penemuan
export const FUEL_PER_SURVEY = 12;         // bahan bakar kembali tiap survei
export const FUEL_DRAIN_THRUST = 6;        // fuel/detik saat thrust penuh
export const FUEL_REFUEL_RATE = 26;        // fuel/detik saat merapat di depot/stasiun
export const HULL_HIT = 12;                // kerusakan tiap tabrakan asteroid
export const SURVEY_TIME = 1.4;            // detik menahan survei sampai selesai
export const SCAN_RADIUS = 1000;           // jangkauan scan (px dunia)
export const SCAN_DISCOVER_RADIUS = 320;   // jarak maksimal situs ikut terungkap
export const SURVEY_RADIUS = 150;          // jarak maksimal untuk survei
export const DOCK_RADIUS = 130;            // jarak merapat untuk isi fuel
export const SLOW_SPEED = 70;              // kecepatan dianggap "pelan" untuk survei/dock

// Fisika kapal.
export const SHIP_THRUST = 240;            // px/detik^2
export const SHIP_TURN = 3.4;              // radian/detik
export const SHIP_DRAG = 0.4;              // redaman per detik (drift tetap terasa)
export const SHIP_MAX_SPEED = 340;
export const SHIP_RADIUS = 17;

// Palet orisinal: senja ember di ruang gelap.
export const PALETTE = {
  spaceTop: '#0a0e24',
  spaceBottom: '#05060f',
  nebulaPurple: 'rgba(124, 77, 255, 0.22)',
  nebulaTeal: 'rgba(45, 190, 190, 0.18)',
  nebulaEmber: 'rgba(255, 122, 61, 0.17)',
  hudPanel: 'rgba(6, 12, 26, 0.78)',
  hudEdge: '#2e4a6b',
  hudText: '#e8f1ff',
  hudDim: '#9db4cc',
  fuel: '#ffb347',
  fuelLow: '#ff5a4e',
  hull: '#57d977',
  time: '#7fd4ff',
  gold: '#ffd166',
  cyan: '#6ee7ff',
  ember: '#ff7a3d',
  danger: '#ff5a4e',
  logText: '#cfe3ff',
};

// Nama-nama orisinal: kapal, sektor, dan 10 situs Ember Reach.
// Cincin 0 = dekat rumah (mudah), cincin 2 = ujung sektor (hadiah besar).
export const SHIP_NAME = 'SS Arunika';
export const SECTOR_NAME = 'Ember Reach';
export const SITES = [
  { id: 'meridian', name: 'Stasiun Meridian', kind: 'station', ring: 0, x: 600, y: 1500, radius: 46, blurb: 'Rumah. Isi bahan bakar di sini.' },
  { id: 'kala', name: 'Kala', kind: 'ice', ring: 0, x: 1150, y: 980, radius: 52, blurb: 'Planet es — gletser biru pucat.' },
  { id: 'svara', name: 'Svara', kind: 'ringed', ring: 1, x: 2050, y: 700, radius: 78, blurb: 'Raksasa gas bercincin.' },
  { id: 'tirta', name: 'Tirta', kind: 'ocean', ring: 1, x: 2650, y: 1450, radius: 58, blurb: 'Planet samudra — awan putih.' },
  { id: 'bara', name: 'Bara', kind: 'volcanic', ring: 1, x: 1450, y: 2250, radius: 48, blurb: 'Planet vulkanik — retak lava.' },
  { id: 'gugus', name: 'Gugus Rindu', kind: 'asteroids', ring: 1, x: 3300, y: 800, radius: 90, blurb: 'Sabuk asteroid padat.' },
  { id: 'nusa', name: 'Kapal Karam Nusa', kind: 'derelict', ring: 2, x: 3600, y: 2100, radius: 42, blurb: 'Bangkai kapal penjelajah lama.' },
  { id: 'lembayung', name: 'Pusaran Lembayung', kind: 'anomaly', ring: 2, x: 2900, y: 2600, radius: 70, blurb: 'Anomali ungu — arusnya menarik kapal.' },
  { id: 'senja', name: 'Komet Senja', kind: 'comet', ring: 2, x: 900, y: 2600, radius: 34, blurb: 'Komet berekor ember.' },
  { id: 'depot', name: 'Depot Cakra', kind: 'depot', ring: 2, x: 3900, y: 1400, radius: 40, blurb: 'Depot bahan bakar terjauh.' },
];

export const ASTEROID_COUNT = 26;
export const STAR_COUNT = 520;
