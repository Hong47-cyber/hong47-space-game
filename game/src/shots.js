// Staging screenshot: memainkan rules sungguhan dari seed tetap dengan autopilot,
// bukan gambar palsu. Tiap shot = dunia nyata setelah N detik permainan nyata.
// Pola yang sama seperti starter/racing: ?shot=start|play|scan|end&seed=N.

import { SCAN_RADIUS, SURVEY_RADIUS } from './config.js';
import { fireScan, stepScan } from './scan.js';
import { stepShip } from './ship.js';
import { stepWorld } from './world.js';

const STEP = 1 / 60;

function normAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function nearestFuel(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const s of world.sector.sites) {
    if (s.kind !== 'station' && s.kind !== 'depot') continue;
    const d = Math.hypot(s.x - ship.x, s.y - ship.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

// Autopilot: terbang ke target, scan bila dekat, survei bila bisa, isi fuel bila tipis.
function autopilotInput(world) {
  const ship = world.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  const input = { thrust: false, left: false, right: false, brake: false, scanPressed: false, surveyHeld: false };

  // 1) Fuel tipis → cari stasiun/depot terdekat, merapat sampai penuh.
  let target = null;
  if (ship.fuel < 40) {
    target = nearestFuel(world);
    if (target) {
      const gap = Math.hypot(target.x - ship.x, target.y - ship.y) - target.radius;
      if (gap < 130 && speed < 90) return input; // diam merapat — fuel terisi sendiri
    }
  }

  // 2) Target: situs belum disurvei yang terdekat (ditemukan atau belum).
  if (!target) {
    let best = null;
    let bestD = Infinity;
    for (const s of world.sector.sites) {
      if (s.surveyed) continue;
      const d = Math.hypot(s.x - ship.x, s.y - ship.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    target = best;
  }
  if (!target) return input;

  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const gap = dist - target.radius;
  const desired = Math.atan2(dy, dx);
  const diff = normAngle(desired - ship.angle);

  input.left = diff < -0.08;
  input.right = diff > 0.08;
  input.brake = (gap < 280 && speed > 110) || (Math.abs(diff) > 1.3 && speed > 190);
  input.thrust = Math.abs(diff) < 0.7 && !input.brake;

  // 3) Scan bila target belum ditemukan dan sudah dalam jangkauan.
  if (!target.discovered && dist < SCAN_RADIUS - 100) input.scanPressed = true;
  // 4) Survei bila sudah dekat & pelan & ditemukan.
  if (target.discovered && gap < SURVEY_RADIUS && speed < 90) {
    input.surveyHeld = true;
    input.thrust = false;
    input.brake = true;
  }
  return input;
}

// Satu langkah simulasi penuh (dipakai autopilot maupun main loop).
export function simStep(world, input) {
  const shipEvents = stepShip(world.ship, input, STEP, world.sector.asteroids);
  const scanEvents = stepScanSafe(world, input);
  const over = stepWorld(world, shipEvents, STEP);
  return { ...scanEvents, over };
}

function stepScanSafe(world, input) {
  const ev = stepScan(world.scan, world, world.ship, input, STEP);
  if (input.scanPressed) world.stats.scans++;
  return ev;
}

// Jalankan autopilot selama `seconds` detik simulasi (atau sampai `stopWhen` benar).
function runAutopilot(world, seconds, stopWhen) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    if (world.screen !== 'play') break;
    if (stopWhen && stopWhen(world)) break;
    simStep(world, autopilotInput(world));
  }
}

// Panggung tiap shot. Mengembalikan nama shot yang dipentaskan.
export function stageShot(world, name) {
  if (name === 'start') {
    world.screen = 'title';
    // Bingkai kamera supaya Meridian + Kala + kapal terlihat di tepi panel title.
    world.camera.x = 880;
    world.camera.y = 1240;
    return 'start';
  }
  if (name === 'end') {
    world.screen = 'play';
    runAutopilot(world, 420, (w) => w.screen === 'over');
    if (world.screen !== 'over') {
      // Autopilot kehabisan waktu simulasi: paksa panel akhir apa adanya
      // (tetap layar over sungguhan dari rules — bukan gambar palsu).
      world.screen = 'over';
      world.overReason = world.surveyedCount >= 10 ? 'complete' : 'timeout';
    }
    return 'end';
  }
  if (name === 'scan') {
    world.screen = 'play';
    // Main sampai 5 situs disurvei, lalu terbang mendekati situs berikutnya
    // dan scan di tengah perjalanan — cincin scan + kapal + planet satu frame.
    runAutopilot(world, 200, (w) => w.surveyedCount >= 5);
    flyToMidApproach(world, 90);
    world.scan.cooldown = 0; // staging: scan langsung menjawab, tanpa menunggu cooldown
    fireScan(world.scan, world, world.ship);
    world.screen = 'play';
    return 'scan';
  }
  // 'play' (default): main sampai 3 situs disurvei, lalu terbang mendekati
  // situs berikutnya dan scan — frame paling ramai (cover).
  world.screen = 'play';
  runAutopilot(world, 150, (w) => w.surveyedCount >= 3);
  flyToMidApproach(world, 60);
  world.scan.cooldown = 0; // staging: scan langsung menjawab, tanpa menunggu cooldown
  fireScan(world.scan, world, world.ship);
  world.screen = 'play';
  return 'play';
}

// Terbang ke situs belum disurvei terdekat sampai jarak menengah (320-560px)
// dengan kecepatan tinggi — kapal terlihat melayang dengan api thrust, planet
// tujuan terlihat di depan. Mengembalikan true bila posisi tercapai.
function flyToMidApproach(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    if (world.screen !== 'play') break;
    const target = nextTarget(world);
    if (!target) break;
    const gap = Math.hypot(target.x - world.ship.x, target.y - world.ship.y) - target.radius;
    const speed = Math.hypot(world.ship.vx, world.ship.vy);
    if (gap >= 320 && gap <= 560 && speed > 120) {
      // Bingkai kamera di titik tengah kapal ↔ planet supaya keduanya masuk frame.
      world.camera.x = (world.ship.x + target.x) / 2;
      world.camera.y = (world.ship.y + target.y) / 2;
      world.cameraLock = true;
      return true;
    }
    simStep(world, autopilotInput(world));
  }
  return false;
}

function nextTarget(world) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.sector.sites) {
    if (s.surveyed) continue;
    const d = Math.hypot(s.x - world.ship.x, s.y - world.ship.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}
