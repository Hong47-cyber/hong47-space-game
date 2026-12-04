// State permainan: waktu misi, skor, log, kamera, dan akhir misi.
// World tidak menggambar apa pun — ia hanya tahu apa yang terjadi.

import { HULL_HIT, MISSION_TIME, SITES, WORLD_H, WORLD_W } from './config.js';
import { buildSector, nextUnsurveyed } from './map.js';
import { makeScan } from './scan.js';
import { makeShip } from './ship.js';

export function makeWorld(seed) {
  const sector = buildSector(seed);
  const home = sector.sites[0];
  const world = {
    seed,
    sector,
    ship: makeShip(home),
    scan: makeScan(),
    screen: 'title',        // title | play | paused | over
    overReason: '',         // complete | timeout | wrecked | outoffuel
    timeLeft: MISSION_TIME,
    elapsed: 0,
    score: 0,
    discoveredCount: 0,
    surveyedCount: 0,
    log: [],
    toasts: [],
    target: null,           // situs yang dikunci pemain (klik / Tab)
    waypoint: null,         // titik yang diklik di peta
    camera: { x: home.x + 120, y: home.y },
    cameraLock: false,      // true saat staging shot: kamera diam di titik yang diatur
    best: 0,                // skor terbaik (localStorage)
    stats: { scans: 0, hits: 0, refuels: 0 },
    endShown: false,
  };
  try {
    world.best = Number(localStorage.getItem('ember-reach-best') || 0);
  } catch { world.best = 0; }
  return world;
}

// Memulai misi dari title.
export function startMission(world) {
  world.screen = 'play';
  world.log.unshift({ t: 0, text: 'Misi dimulai — survei 10 situs.' });
  world.log.unshift({ t: 0, text: 'SS Arunika lepas dari Meridian. Spasi = scan.' });
}

// Satu langkah dunia (dt detik) saat layar play.
export function stepWorld(world, events, dt) {
  world.elapsed += dt;
  world.timeLeft -= dt;

  // Asteroid hanyut pelan, membungkus tepi sektor.
  for (const a of world.sector.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < 0) a.x += WORLD_W;
    if (a.x > WORLD_W) a.x -= WORLD_W;
    if (a.y < 0) a.y += WORLD_H;
    if (a.y > WORLD_H) a.y -= WORLD_H;
  }

  // Toast menghilang sendiri.
  for (const t of world.toasts) t.age += dt;
  world.toasts = world.toasts.filter((t) => t.age < 3.2);

  // Tabrakan asteroid.
  if (events.hit) {
    world.ship.hull = Math.max(0, world.ship.hull - HULL_HIT);
    world.ship.hitFlash = 1;
    world.stats.hits++;
    world.toasts.push({ text: `TABRAKAN ASTEROID! Hull -${HULL_HIT}`, age: 0, kind: 'hit' });
  }

  // Isi bahan bakar saat merapat pelan di stasiun/depot.
  const ship = world.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  let docked = null;
  for (const s of world.sector.sites) {
    if (s.kind !== 'station' && s.kind !== 'depot') continue;
    if (Math.hypot(s.x - ship.x, s.y - ship.y) - s.radius < 130 && speed < 90) docked = s;
  }
  world.dockedAt = docked;
  if (docked && ship.fuel < 100) {
    ship.fuel = Math.min(100, ship.fuel + 26 * dt);
    if (Math.floor(ship.fuel) % 10 === 0) world.stats.refuels++;
  }

  // Arus badai Lembayung menarik kapal yang masuk zonanya.
  const st = world.sector.storm;
  const sd = Math.hypot(ship.x - st.x, ship.y - st.y);
  if (sd < st.r && sd > 1) {
    const pull = st.pull * (1 - sd / st.r) * dt;
    ship.vx += ((st.x - ship.x) / sd) * pull;
    ship.vy += ((st.y - ship.y) / sd) * pull;
  }

  // Kamera mengikuti kapal dengan halus (kecuali dikunci saat staging shot).
  if (!world.cameraLock) {
    const cam = world.camera;
    cam.x += (ship.x - cam.x) * Math.min(1, dt * 4);
    cam.y += (ship.y - cam.y) * Math.min(1, dt * 4);
  }

  // Akhir misi.
  if (world.surveyedCount >= SITES.length) return endMission(world, 'complete');
  if (world.timeLeft <= 0) return endMission(world, 'timeout');
  if (ship.hull <= 0) return endMission(world, 'wrecked');
  if (ship.fuel <= 0 && speed < 5 && !docked) return endMission(world, 'outoffuel');
  return null;
}

export function endMission(world, reason) {
  world.screen = 'over';
  world.overReason = reason;
  const timeBonus = reason === 'complete' ? Math.floor(world.timeLeft) * 10 : 0;
  world.score += timeBonus;
  if (reason === 'complete') {
    world.log.unshift({ t: world.elapsed, text: `MISI SELESAI — 10/10 situs! Bonus +${timeBonus} skor.` });
  } else if (reason === 'timeout') {
    world.log.unshift({ t: world.elapsed, text: 'WAKTU HABIS — misi berakhir.' });
  } else if (reason === 'wrecked') {
    world.log.unshift({ t: world.elapsed, text: 'HULL HANCUR — misi gagal.' });
  } else {
    world.log.unshift({ t: world.elapsed, text: 'FUEL HABIS di tengah sektor.' });
  }
  if (world.score > world.best) {
    world.best = world.score;
    try { localStorage.setItem('ember-reach-best', String(world.best)); } catch { /* abaikan */ }
  }
  return reason;
}

// Target berikutnya yang disarankan (untuk HUD + autopilot).
export function suggestedTarget(world) {
  if (world.target && !world.target.surveyed) return world.target;
  return nextUnsurveyed(world.sector.sites, world.ship.x, world.ship.y);
}
