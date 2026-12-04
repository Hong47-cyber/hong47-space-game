// Scan & survei: cara kapal menemukan dan mempelajari Ember Reach.
// Scan menjawab (cincin meluas, situs terungkap); survei terasa (tahan F, progres terisi).

import {
  FUEL_PER_DISCOVERY, FUEL_PER_SURVEY, SCAN_RADIUS,
  SCORE_DISCOVERY, SCORE_RING_BONUS, SCORE_SURVEY, SURVEY_RADIUS,
  SURVEY_TIME, TIME_PER_DISCOVERY, TIME_PER_SURVEY,
} from './config.js';

export function makeScan() {
  return {
    pulse: null,        // {x, y, r, max} cincin scan yang sedang meluas
    cooldown: 0,        // jeda antar scan (detik)
    surveying: null,    // situs yang sedang disurvei
    progress: 0,        // 0..1 progres survei
  };
}

// Menyalakan scan dari posisi kapal. Mengembalikan situs yang baru ditemukan.
export function fireScan(scan, world, ship) {
  if (scan.cooldown > 0) return [];
  scan.cooldown = 1.2;
  scan.pulse = { x: ship.x, y: ship.y, r: 30, max: SCAN_RADIUS };
  const found = [];
  for (const s of world.sector.sites) {
    if (s.discovered) continue;
    const d = Math.hypot(s.x - ship.x, s.y - ship.y);
    if (d <= SCAN_RADIUS) {
      s.discovered = true;
      found.push(s);
      world.score += SCORE_DISCOVERY + s.ring * SCORE_RING_BONUS;
      world.timeLeft += TIME_PER_DISCOVERY;
      ship.fuel = Math.min(100, ship.fuel + FUEL_PER_DISCOVERY);
      world.discoveredCount++;
      addLog(world, `PENEMUAN: ${s.name} +${SCORE_DISCOVERY + s.ring * SCORE_RING_BONUS} skor, +${FUEL_PER_DISCOVERY} fuel`);
      world.toasts.push({ text: `PENEMUAN BARU: ${s.name}`, age: 0, kind: 'find' });
    }
  }
  if (found.length === 0) {
    addLog(world, 'Scan: tidak ada situs baru.');
  }
  return found;
}

// Satu langkah scan/survei. Input: {scanPressed, surveyHeld}.
// Mengembalikan event yang terjadi di langkah ini.
export function stepScan(scan, world, ship, input, dt) {
  const events = { discovered: [], surveyed: null, surveyTick: false };
  scan.cooldown = Math.max(0, scan.cooldown - dt);
  if (scan.pulse) {
    scan.pulse.r += 900 * dt;
    if (scan.pulse.r >= scan.pulse.max) scan.pulse = null;
  }

  if (input.scanPressed) {
    events.discovered = fireScan(scan, world, ship);
  }

  // Survei: harus dekat, pelan, dan situs sudah ditemukan.
  const near = nearestSurveyable(world, ship);
  if (near && input.surveyHeld) {
    if (scan.surveying !== near) { scan.surveying = near; scan.progress = 0; }
    scan.progress += dt / SURVEY_TIME;
    events.surveyTick = true;
    if (scan.progress >= 1) {
      near.surveyed = true;
      world.score += SCORE_SURVEY + near.ring * SCORE_RING_BONUS;
      world.timeLeft += TIME_PER_SURVEY;
      ship.fuel = Math.min(100, ship.fuel + FUEL_PER_SURVEY);
      world.surveyedCount++;
      addLog(world, `SURVEI: ${near.name} selesai +${SCORE_SURVEY + near.ring * SCORE_RING_BONUS} skor, +${TIME_PER_SURVEY} dtk`);
      world.toasts.push({ text: `SURVEI SELESAI: ${near.name}  (+${TIME_PER_SURVEY} dtk)`, age: 0, kind: 'survey' });
      events.surveyed = near;
      scan.surveying = null;
      scan.progress = 0;
    }
  } else {
    scan.surveying = null;
    scan.progress = 0;
  }
  return events;
}

// Situs yang bisa disurvei sekarang (ditemukan, dekat, kapal pelan).
export function nearestSurveyable(world, ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 90) return null;
  let best = null;
  let bestD = Infinity;
  for (const s of world.sector.sites) {
    if (!s.discovered || s.surveyed) continue;
    const d = Math.hypot(s.x - ship.x, s.y - ship.y) - s.radius;
    if (d < SURVEY_RADIUS && d < bestD) { bestD = d; best = s; }
  }
  return best;
}

// Log penemuan: entri terbaru di atas, maksimal 7 baris di layar.
export function addLog(world, text) {
  world.log.unshift({ t: world.elapsed, text });
  if (world.log.length > 9) world.log.length = 9;
}

export function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}
