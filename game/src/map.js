// Peta sektor Ember Reach: bintang latar, nebula, sabuk asteroid,
// dan 10 situs bernama. Semua posisi diturunkan dari seed supaya deterministik.

import { ASTEROID_COUNT, SITES, STAR_COUNT, WORLD_H, WORLD_W } from './config.js';
import { mulberry32, range } from './random.js';

export function buildSector(seed) {
  const rand = mulberry32(seed);

  // Tiga lapis bintang latar (parallax): dekat, tengah, jauh.
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      x: rand() * WORLD_W,
      y: rand() * WORLD_H,
      layer: i % 3,
      size: 0.8 + rand() * 1.8,
      twinkle: rand() * Math.PI * 2,
      warm: rand() < 0.22,
    });
  }

  // Nebula besar yang lembut — memberi warna pada ruang gelap.
  const nebulae = [
    { x: 1100, y: 900, r: 620, color: 'nebulaPurple' },
    { x: 3100, y: 1900, r: 700, color: 'nebulaTeal' },
    { x: 2100, y: 2500, r: 540, color: 'nebulaEmber' },
    { x: 3600, y: 600, r: 420, color: 'nebulaPurple' },
    { x: 2400, y: 1200, r: 700, color: 'nebulaTeal' },
    { x: 1500, y: 1700, r: 600, color: 'nebulaPurple' },
  ];

  // Asteroid hanyut: posisi + kecepatan lambat + putaran.
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    let x = range(rand, 200, WORLD_W - 200);
    let y = range(rand, 200, WORLD_H - 200);
    // Jangan taruh asteroid menempel di situs atau di titik spawn.
    const tooClose = SITES.some((s) => Math.hypot(s.x - x, s.y - y) < s.radius + 90);
    if (tooClose) { x = range(rand, 200, WORLD_W - 200); y = range(rand, 200, WORLD_H - 200); }
    asteroids.push({
      x, y,
      vx: range(rand, -14, 14),
      vy: range(rand, -14, 14),
      r: range(rand, 10, 26),
      rot: rand() * Math.PI * 2,
      spin: range(rand, -0.25, 0.25),
      jag: Array.from({ length: 9 }, () => 0.72 + rand() * 0.5),
    });
  }

  // Badai Lembayung: zona arus yang mendorong kapal (pusatnya di anomali).
  const storm = { x: 2900, y: 2600, r: 260, pull: 55 };

  // Situs: salinan state permainan (discovered/surveyed berubah saat bermain).
  const sites = SITES.map((s) => ({ ...s, discovered: false, surveyed: false }));

  return { seed, stars, nebulae, asteroids, storm, sites };
}

// Situs terdekat dari sebuah titik (dipakai autopilot & prompt survei).
export function nearestSite(sites, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of sites) {
    const d = Math.hypot(s.x - x, s.y - y) - s.radius;
    if (d < bestD) { bestD = d; best = s; }
  }
  return { site: best, dist: Math.max(0, bestD) };
}

// Situs yang belum disurvei dan paling dekat — target berikutnya yang masuk akal.
export function nextUnsurveyed(sites, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of sites) {
    if (s.surveyed) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}
