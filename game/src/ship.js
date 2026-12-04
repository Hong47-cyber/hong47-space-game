// Fisika kapal SS Arunika: thrust, putar, drift, rem, tabrakan, dan bahan bakar.
// Kapal tidak pernah "menempel" — ia melayang, dan itulah yang terasa di layar.

import {
  FUEL_DRAIN_THRUST, SHIP_DRAG, SHIP_MAX_SPEED, SHIP_RADIUS,
  SHIP_THRUST, SHIP_TURN, WORLD_H, WORLD_W,
} from './config.js';

export function makeShip(home) {
  return {
    x: home.x + 120,
    y: home.y,
    angle: -Math.PI / 2, // menghadap ke atas (menuju Kala)
    vx: 0,
    vy: 0,
    fuel: 100,
    hull: 100,
    thrusting: false,
    turning: 0,
    braking: false,
    radius: SHIP_RADIUS,
    flame: 0,            // 0..1, untuk gambar api pendorong
    trail: [],           // jejak drift (posisi + usia)
    hitFlash: 0,         // 0..1, berkedip merah saat tabrakan
  };
}

export function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Satu langkah fisika (dt detik). Input: {thrust, left, right, brake}.
// Mengembalikan event: {hit: asteroid|null} bila menabrak asteroid.
export function stepShip(ship, input, dt, asteroids) {
  ship.thrusting = false;
  ship.braking = false;
  ship.turning = 0;

  if (input.left) { ship.angle -= SHIP_TURN * dt; ship.turning = -1; }
  if (input.right) { ship.angle += SHIP_TURN * dt; ship.turning = 1; }

  if (input.thrust && ship.fuel > 0) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * SHIP_THRUST * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_DRAIN_THRUST * dt);
    ship.flame = Math.min(1, ship.flame + dt * 8);
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 6);
  }

  if (input.brake) {
    ship.braking = true;
    const damp = Math.exp(-2.2 * dt);
    ship.vx *= damp;
    ship.vy *= damp;
  }

  // Drag ringan: drift tetap terasa, tapi kapal tidak melayang selamanya.
  const drag = Math.exp(-SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  // Batas kecepatan.
  const sp = speedOf(ship);
  if (sp > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / sp) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / sp) * SHIP_MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Dinding sektor: pantul lembut, jangan menempel.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Jejak drift: titik-titik yang memudar di belakang kapal.
  ship.trail.push({ x: ship.x, y: ship.y, age: 0 });
  if (ship.trail.length > 42) ship.trail.shift();
  for (const t of ship.trail) t.age += dt;
  ship.hitFlash = Math.max(0, ship.hitFlash - dt * 2.5);

  // Tabrakan asteroid: pantul + rusak. Satu asteroid sekali per 0,5 dtk.
  let hit = null;
  for (const a of asteroids) {
    const dx = ship.x - a.x;
    const dy = ship.y - a.y;
    const d = Math.hypot(dx, dy);
    const min = ship.radius + a.r * 0.85;
    if (d < min && d > 0.01) {
      const nx = dx / d;
      const ny = dy / d;
      ship.x = a.x + nx * min;
      ship.y = a.y + ny * min;
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) {
        ship.vx -= 1.7 * dot * nx;
        ship.vy -= 1.7 * dot * ny;
      }
      hit = a;
      break;
    }
  }
  return { hit };
}
