// EMBER REACH — boot, loop fixed-step 1/60, layar, dan ?shot=.
// Game orisinal: kapal survei SS Arunika menjelajahi sektor Ember Reach.

import { VIEW_H, VIEW_W } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { drawGame, makeRenderer } from './render.js';
import { stageShot, simStep } from './shots.js';
import { endMission, makeWorld, startMission } from './world.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 7;
const shotName = params.get('shot');

const world = makeWorld(seed);
// Sektor rumah sudah dipetakan sebelum misi: Meridian + Kala terlihat sejak title.
for (const id of ['meridian', 'kala']) {
  const s = world.sector.sites.find((x) => x.id === id);
  if (s && !s.discovered) {
    s.discovered = true;
    world.discoveredCount++;
  }
}
world.log.unshift({ t: 0, text: 'Peta awal: Meridian & Kala terpeta.' });

const renderer = makeRenderer(canvas);
const audio = makeAudio();
let time = 0;
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
let paints = 0;
let shotStaged = false;

function screenToWorld(sx, sy) {
  return {
    x: sx - VIEW_W / 2 + world.camera.x,
    y: sy - VIEW_H / 2 + world.camera.y,
  };
}

const input = makeInput(canvas, {
  onPause: () => {
    if (world.screen === 'play') world.screen = 'paused';
    else if (world.screen === 'paused') world.screen = 'play';
  },
  onMute: () => {
    audio.unlock();
    audio.setMuted(!audio.muted);
    world.toasts.push({ text: audio.muted ? 'Suara: MATI (M)' : 'Suara: HIDUP (M)', age: 0, kind: 'find' });
  },
  onConfirm: () => {
    audio.unlock();
    if (world.screen === 'title') startMission(world);
    else if (world.screen === 'over') restart();
  },
  onCycleTarget: () => {
    const sites = world.sector.sites.filter((s) => !s.surveyed);
    if (sites.length === 0) return;
    const cur = world.target ? sites.indexOf(world.target) : -1;
    world.target = sites[(cur + 1) % sites.length];
  },
  onClick: (sx, sy) => {
    audio.unlock();
    if (world.screen === 'title') { startMission(world); return; }
    if (world.screen === 'over') { restart(); return; }
    if (world.screen !== 'play') return;
    const w = screenToWorld(sx, sy);
    // Klik situs di peta/minimap → kunci sebagai target.
    let best = null;
    let bestD = 70;
    for (const s of world.sector.sites) {
      const d = Math.hypot(s.x - w.x, s.y - w.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    if (best) {
      world.target = best;
      world.waypoint = null;
      world.toasts.push({ text: `Target dikunci: ${best.name}`, age: 0, kind: 'find' });
    } else {
      world.waypoint = w;
      world.target = null;
    }
  },
});

function restart() {
  const fresh = makeWorld(seed + Math.floor(Math.random() * 100000));
  Object.assign(world, fresh);
  for (const id of ['meridian', 'kala']) {
    const s = world.sector.sites.find((x) => x.id === id);
    if (s && !s.discovered) { s.discovered = true; world.discoveredCount++; }
  }
  world.log.unshift({ t: 0, text: 'Peta awal: Meridian & Kala terpeta.' });
  startMission(world);
}

function frame(now) {
  const dtMs = Math.min(100, now - last);
  last = now;
  acc += dtMs / 1000;

  if (world.screen === 'play') {
    while (acc >= STEP) {
      acc -= STEP;
      time += STEP;
      const inputState = input.read();
      const events = simStep(world, inputState);
      input.consumeScan();
      if (events.discovered && events.discovered.length > 0) audio.discovery();
      if (events.surveyed) audio.surveyDone();
      if (events.hit) audio.hit();
      if (world.ship.thrusting) audio.thrustStart();
      else audio.thrustStop();
      if (world.dockedAt && Math.floor(world.ship.fuel) % 20 === 0) audio.refuel();
      if (world.screen !== 'play') break;
    }
  } else {
    // Title/paused/over: dunia tetap hidup pelan (bintang berkelip, asteroid hanyut).
    time += dtMs / 1000;
    for (const a of world.sector.asteroids) {
      a.x += a.vx * (dtMs / 1000);
      a.y += a.vy * (dtMs / 1000);
      a.rot += a.spin * (dtMs / 1000);
    }
    acc = 0;
  }

  drawGame(renderer, world, time);
  paints++;
  if (shotName && !shotStaged) {
    // Pentaskan shot sekali, lalu tunggu 2 paint sebelum menandai siap.
    stageShot(world, shotName);
    shotStaged = true;
  }
  if (shotName && shotStaged && paints >= 2 && !window.__shotReady) {
    window.__shotReady = true;
  }
  if (!shotName) window.__shotReady = true;

  statusEl.textContent =
    world.screen === 'play'
      ? `Skor ${world.score} — situs ${world.surveyedCount}/10 — waktu ${Math.max(0, Math.ceil(world.timeLeft))} dtk`
      : world.screen === 'over'
        ? `Misi berakhir: skor ${world.score}, situs ${world.surveyedCount}/10`
        : 'EMBER REACH — tekan Enter untuk mulai';

  requestAnimationFrame(frame);
}

// Untuk probe & debugging di browser.
window.__ember = { world, seed, shot: shotName };

requestAnimationFrame(frame);
