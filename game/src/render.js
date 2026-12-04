// Semua gambar EMBER REACH: ruang angkasa, planet, kapal, HUD, log,
// minimap, dan layar title/over. Satu-satunya file yang menyentuh canvas.

import { PALETTE, SITES, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { fmtClock } from './scan.js';
import { suggestedTarget } from './world.js';

const TAU = Math.PI * 2;

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { ctx, canvas };
}

export function drawGame(r, world, time) {
  const { ctx } = r;
  const ship = world.ship;
  const cam = world.camera;

  drawSpace(ctx, world, cam, time);
  ctx.save();
  ctx.translate(VIEW_W / 2 - cam.x, VIEW_H / 2 - cam.y);
  drawStorm(ctx, world, time);
  drawSites(ctx, world, time);
  drawAsteroids(ctx, world);
  drawWaypoint(ctx, world);
  drawScanPulse(ctx, world);
  drawShip(ctx, ship, time);
  ctx.restore();

  drawHud(ctx, world);
  drawLogPanel(ctx, world);
  drawMinimap(ctx, world);
  drawObjective(ctx, world);
  drawToasts(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'paused') drawPaused(ctx, world);
  if (world.screen === 'over') drawOver(ctx, world);
}

// ---- latar: gradasi ruang + nebula + bintang parallax ----

function drawSpace(ctx, world, cam, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, PALETTE.spaceTop);
  g.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  for (const n of world.sector.nebulae) {
    const sx = n.x - cam.x * 0.85 + VIEW_W / 2 - 0;
    const sy = n.y - cam.y * 0.85 + VIEW_H / 2;
    const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    rg.addColorStop(0, PALETTE[n.color]);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(sx - n.r, sy - n.r, n.r * 2, n.r * 2);
  }

  for (const s of world.sector.stars) {
    const par = 0.35 + s.layer * 0.25;
    let sx = (s.x - cam.x * par) % WORLD_W;
    if (sx < 0) sx += WORLD_W;
    let sy = (s.y - cam.y * par) % WORLD_H;
    if (sy < 0) sy += WORLD_H;
    const tw = 0.7 + 0.3 * Math.sin(time * 1.7 + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#dfeaff';
    ctx.fillRect(sx, sy, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

// ---- zona badai ----

function drawStorm(ctx, world, time) {
  const st = world.sector.storm;
  const g = ctx.createRadialGradient(st.x, st.y, 0, st.x, st.y, st.r);
  g.addColorStop(0, 'rgba(150, 80, 255, 0.10)');
  g.addColorStop(0.8, 'rgba(150, 80, 255, 0.16)');
  g.addColorStop(1, 'rgba(150, 80, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(st.x, st.y, st.r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(190, 140, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 14]);
  ctx.beginPath();
  ctx.arc(st.x, st.y, st.r, time * 0.15, time * 0.15 + TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#c9a6ff';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BADAI LEMBAYUNG — arus menarik kapal', st.x, st.y - st.r - 10);
}

// ---- situs: tiap jenis digambar beda, dengan nama + status ----

function drawSites(ctx, world, time) {
  for (const s of world.sector.sites) {
    if (!s.discovered) continue;
    ctx.save();
    ctx.translate(s.x, s.y);

    // Cincin status: cyan = ditemukan, emas = selesai disurvei.
    ctx.strokeStyle = s.surveyed ? PALETTE.gold : 'rgba(110, 231, 255, 0.55)';
    ctx.lineWidth = s.surveyed ? 3 : 1.5;
    ctx.setLineDash(s.surveyed ? [] : [6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, s.radius + 12, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    drawSiteBody(ctx, s, time);

    // Nama + jarak + status, selalu terbaca.
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    const labelY = -s.radius - 26;
    ctx.strokeText(s.name.toUpperCase(), 0, labelY);
    ctx.fillText(s.name.toUpperCase(), 0, labelY);
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = s.surveyed ? PALETTE.gold : PALETTE.cyan;
    const status = s.surveyed ? '✓ SURVEI SELESAI' : '◈ DITEMUKAN — dekati & tahan F';
    ctx.strokeText(status, 0, labelY + 17);
    ctx.fillText(status, 0, labelY + 17);
    ctx.restore();
  }
}

function drawSiteBody(ctx, s, time) {
  const r = s.radius;
  switch (s.kind) {
    case 'station':
    case 'depot': {
      // Stasiun heksagonal dengan lampu dan cincin dok.
      ctx.fillStyle = '#1b2f4a';
      ctx.strokeStyle = '#6ee7ff';
      ctx.lineWidth = 3;
      hexPath(ctx, 0, 0, r * 0.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#28486e';
      hexPath(ctx, 0, 0, r * 0.45);
      ctx.fill();
      ctx.strokeStyle = '#6ee7ff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + time * 0.1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45);
        ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
        ctx.stroke();
      }
      const blink = Math.sin(time * 4) > 0;
      ctx.fillStyle = blink ? '#ffd166' : '#ff5a4e';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#9db4cc';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.kind === 'station' ? 'ISI FUEL DI SINI' : 'DEPOT FUEL', 0, r + 34);
      break;
    }
    case 'ice': {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#cfe8ff');
      g.addColorStop(0.6, '#8fb8dd');
      g.addColorStop(1, '#5d86b3');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.82, r * 0.55, r * 0.2, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.4, r * 0.25, r * 0.3, r * 0.12, 0.4, 0, TAU);
      ctx.fill();
      break;
    }
    case 'ringed': {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#ffe1b0');
      g.addColorStop(0.5, '#e8a35c');
      g.addColorStop(1, '#9a5f2e');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 163, 92, 0.55)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.9, r * 0.22, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.9, r * 0.22, 0, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.55, r * 0.42, -0.12, 0, TAU);
      ctx.stroke();
      break;
    }
    case 'ocean': {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#7fd4ff');
      g.addColorStop(0.55, '#2a7fd4');
      g.addColorStop(1, '#174a86');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0.4, 2.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.7, 3.6, 5.2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.85, r * 0.4, r * 0.16, 0, 0, TAU);
      ctx.fill();
      break;
    }
    case 'volcanic': {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#5a2e22');
      g.addColorStop(0.6, '#3a1d16');
      g.addColorStop(1, '#1e0f0b');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ff7a3d';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#ff5a2a';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.2);
      ctx.lineTo(-r * 0.1, r * 0.1);
      ctx.lineTo(r * 0.3, -r * 0.3);
      ctx.moveTo(r * 0.1, r * 0.5);
      ctx.lineTo(r * 0.5, r * 0.15);
      ctx.stroke();
      ctx.shadowBlur = 0;
      break;
    }
    case 'asteroids': {
      ctx.fillStyle = '#8a94a6';
      const rocks = [[-30, -18, 22], [25, -30, 18], [35, 20, 24], [-25, 28, 16], [0, 0, 26], [-55, 5, 13], [58, -5, 12]];
      for (const [x, y, rr] of rocks) {
        ctx.beginPath();
        ctx.arc(x, y, rr, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#6e7889';
        ctx.beginPath();
        ctx.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.4, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#8a94a6';
      }
      break;
    }
    case 'derelict': {
      ctx.save();
      ctx.rotate(0.5);
      ctx.fillStyle = '#5c6675';
      ctx.fillRect(-r, -8, r * 2, 16);
      ctx.fillStyle = '#3c4450';
      ctx.fillRect(-r * 0.4, -14, r * 0.5, 28);
      ctx.fillStyle = '#ff5a4e';
      const blink = Math.sin(time * 3) > 0;
      ctx.globalAlpha = blink ? 1 : 0.25;
      ctx.beginPath();
      ctx.arc(r * 0.8, 0, 5, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
      break;
    }
    case 'anomaly': {
      ctx.strokeStyle = '#b78cff';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.35 + i * 0.28), time * (0.6 + i * 0.2), time * (0.6 + i * 0.2) + Math.PI * 1.4);
        ctx.stroke();
      }
      ctx.fillStyle = '#e9dcff';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, TAU);
      ctx.fill();
      break;
    }
    case 'comet': {
      const g = ctx.createLinearGradient(-r * 4, 0, 0, 0);
      g.addColorStop(0, 'rgba(255, 190, 120, 0)');
      g.addColorStop(1, 'rgba(255, 190, 120, 0.8)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-r * 4, -r * 0.4);
      ctx.lineTo(0, -r * 0.7);
      ctx.lineTo(0, r * 0.7);
      ctx.lineTo(-r * 4, r * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe9c9';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.55, 0, TAU);
      ctx.fill();
      break;
    }
    default:
      ctx.fillStyle = '#8899bb';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
  }
}

function hexPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// ---- asteroid hanyut ----

function drawAsteroids(ctx, world) {
  for (const a of world.sector.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#7c8698';
    ctx.strokeStyle = '#565e6e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < a.jag.length; i++) {
      const ang = (i / a.jag.length) * TAU;
      const rr = a.r * a.jag[i];
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(-a.r * 0.25, -a.r * 0.2, a.r * 0.3, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

// ---- waypoint & garis rute ke target ----

function drawWaypoint(ctx, world) {
  const ship = world.ship;
  const target = suggestedTarget(world);
  if (target) {
    const d = Math.hypot(target.x - ship.x, target.y - ship.y);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Panah tepi layar bila target di luar frame.
    const cam = world.camera;
    const sx = target.x - cam.x + VIEW_W / 2;
    const sy = target.y - cam.y + VIEW_H / 2;
    if (sx < 60 || sx > VIEW_W - 60 || sy < 90 || sy > VIEW_H - 60) {
      const cx = Math.max(60, Math.min(VIEW_W - 60, sx));
      const cy = Math.max(90, Math.min(VIEW_H - 60, sy));
      const ang = Math.atan2(sy - cy, sx - cx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${target.name} ${Math.round(d)}m`, cx, cy + 26);
    }
  }
  if (world.waypoint) {
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(world.waypoint.x, world.waypoint.y, 12, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(world.waypoint.x - 18, world.waypoint.y);
    ctx.lineTo(world.waypoint.x + 18, world.waypoint.y);
    ctx.moveTo(world.waypoint.x, world.waypoint.y - 18);
    ctx.lineTo(world.waypoint.x, world.waypoint.y + 18);
    ctx.stroke();
  }
}

// ---- cincin scan ----

function drawScanPulse(ctx, world) {
  const p = world.scan.pulse;
  if (!p) return;
  const alpha = Math.max(0, 1 - p.r / p.max);
  // Cincin utama yang tebal + cincin dalam yang lembut — scan harus TERLIHAT.
  ctx.strokeStyle = `rgba(110, 231, 255, ${0.95 * alpha})`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = `rgba(110, 231, 255, ${0.45 * alpha})`;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r * 0.9, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = `rgba(110, 231, 255, ${0.06 * alpha})`;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, TAU);
  ctx.fill();
}

// ---- kapal ----

function drawShip(ctx, ship, time) {
  // Jejak drift.
  for (const t of ship.trail) {
    const age = t.age;
    if (age > 0.6) continue;
    ctx.globalAlpha = (1 - age / 0.6) * 0.35;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 3.5, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Halo lembut supaya kapal selalu menonjol dari latar apa pun.
  const glow = ctx.createRadialGradient(ship.x, ship.y, 4, ship.x, ship.y, 46);
  glow.addColorStop(0, 'rgba(110, 231, 255, 0.30)');
  glow.addColorStop(1, 'rgba(110, 231, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 46, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Api pendorong (thrust terlihat).
  if (ship.flame > 0.05) {
    const len = 38 + Math.random() * 12 * ship.flame + 20 * ship.flame;
    const g = ctx.createLinearGradient(0, 10, 0, 10 + len);
    g.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
    g.addColorStop(0.5, 'rgba(255, 122, 61, 0.85)');
    g.addColorStop(1, 'rgba(255, 90, 78, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-7, 10);
    ctx.lineTo(0, 10 + len);
    ctx.lineTo(7, 10);
    ctx.closePath();
    ctx.fill();
  }

  // Siluet khas: anak panah bersayap kembar, oranye-putih.
  ctx.fillStyle = ship.hitFlash > 0.3 ? '#ff8a80' : '#f4f7ff';
  ctx.strokeStyle = '#ff7a3d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(6, -4);
  ctx.lineTo(16, 8);
  ctx.lineTo(7, 6);
  ctx.lineTo(4, 12);
  ctx.lineTo(-4, 12);
  ctx.lineTo(-7, 6);
  ctx.lineTo(-16, 8);
  ctx.lineTo(-6, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Kokpit.
  ctx.fillStyle = '#182a44';
  ctx.beginPath();
  ctx.arc(0, -6, 4.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#6ee7ff';
  ctx.beginPath();
  ctx.arc(0, -6, 2.5, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Cincin docking saat merapat.
  if (ship.docked) {
    ctx.strokeStyle = 'rgba(87, 217, 119, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 30, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// ---- HUD atas: angka resource yang selalu terbaca ----

function bar(ctx, x, y, w, h, frac, color, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4);
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 7);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 7);
}

function drawHud(ctx, world) {
  const ship = world.ship;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = PALETTE.hudEdge;
  ctx.fillRect(0, 64, VIEW_W, 2);

  // Judul game kecil di kiri.
  ctx.fillStyle = PALETTE.ember;
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBER REACH', 16, 26);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('SS ARUNIKA  •  SEKTOR EMBER REACH', 16, 44);

  // Fuel.
  const fuelColor = ship.fuel < 25 ? PALETTE.fuelLow : PALETTE.fuel;
  bar(ctx, 250, 34, 170, 16, ship.fuel / 100, fuelColor, 'FUEL', `${Math.floor(ship.fuel)}%`);
  // Hull.
  bar(ctx, 440, 34, 130, 16, ship.hull / 100, PALETTE.hull, 'HULL', `${Math.floor(ship.hull)}%`);
  // Waktu misi.
  ctx.fillStyle = world.timeLeft < 60 ? PALETTE.danger : PALETTE.time;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(fmtClock(world.timeLeft), 600, 40);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('WAKTU MISI', 600, 56);

  // Skor.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`★ ${world.score.toLocaleString('en-US')}`, 1010, 40);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('SKOR', 1010, 56);

  // Situs.
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`◈ ${world.surveyedCount}/10 SITUS`, 1264, 40);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText(`DITEMUKAN ${world.discoveredCount}/10`, 1264, 56);
}

// ---- Panel log penemuan (kanan) ----

function drawLogPanel(ctx, world) {
  const x = VIEW_W - 316;
  const y = 76;
  const w = 300;
  const shown = world.log.slice(0, 6);
  const h = 34 + shown.length * 19;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LOG PENEMUAN', x + 12, y + 22);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${world.log.length} ENTRI`, x + w - 12, y + 22);

  // Satu entri = satu baris, dipotong supaya muat — tidak ada tumpang tindih.
  ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  let ly = y + 44;
  for (const entry of shown) {
    const line = `[${fmtClock(entry.t)}] ${entry.text}`;
    ctx.fillStyle = PALETTE.time;
    ctx.fillText(line.slice(0, 44), x + 12, ly);
    ly += 19;
  }
}

// ---- Minimap (kiri bawah) ----

function drawMinimap(ctx, world) {
  const mw = 220;
  const mh = 156;
  const x = 16;
  const y = VIEW_H - mh - 16;
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(x, y, mw, mh);
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, mw, mh);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETA SEKTOR', x + 8, y + 15);

  const ox = x;
  const oy = y + 20;
  const iw = mw;
  const ih = mh - 20;
  const px = (wx) => ox + wx * (iw / WORLD_W);
  const py = (wy) => oy + wy * (ih / WORLD_H);

  // Badai di minimap.
  ctx.fillStyle = 'rgba(150, 80, 255, 0.25)';
  ctx.beginPath();
  ctx.arc(px(world.sector.storm.x), py(world.sector.storm.y), 12, 0, TAU);
  ctx.fill();

  for (const s of world.sector.sites) {
    if (!s.discovered) {
      ctx.fillStyle = 'rgba(157, 180, 204, 0.6)';
      ctx.fillRect(px(s.x) - 2, py(s.y) - 2, 4, 4);
      continue;
    }
    ctx.fillStyle = s.surveyed ? PALETTE.gold : PALETTE.cyan;
    ctx.beginPath();
    ctx.arc(px(s.x), py(s.y), s.surveyed ? 6 : 5, 0, TAU);
    ctx.fill();
  }
  // Kapal.
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(px(world.ship.x), py(world.ship.y));
  ctx.rotate(world.ship.angle + Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5, 5);
  ctx.lineTo(-5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Bingkai viewport.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(px(world.camera.x - VIEW_W / 2), py(world.camera.y - VIEW_H / 2), VIEW_W * (iw / WORLD_W), VIEW_H * (ih / WORLD_H));
}

// ---- Objektif + prompt survei (kanan bawah) ----

function drawObjective(ctx, world) {
  const x = VIEW_W - 316;
  const y = VIEW_H - 112;
  const w = 300;
  const h = 96;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);

  const target = suggestedTarget(world);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  if (target) {
    const d = Math.round(Math.hypot(target.x - world.ship.x, target.y - world.ship.y));
    ctx.fillText(`◎ TARGET: ${target.name.toUpperCase()}`, x + 12, y + 22);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(`Jarak ${d}m  •  Cincin ${target.ring + 1} (hadiah +${target.ring * 120})`, x + 12, y + 42);
  } else {
    ctx.fillText('◎ SEMUA SITUS SUDAH DISURVEI!', x + 12, y + 22);
  }
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('W thrust • A/D putar • S rem • Spasi scan', x + 12, y + 64);
  ctx.fillText('F survei • klik kunci target • P jeda', x + 12, y + 82);

  // Prompt survei besar saat bisa survei.
  const near = world.scan.surveying;
  if (near) {
    const bw = 340;
    const bx = (VIEW_W - bw) / 2;
    const by = 84;
    ctx.fillStyle = 'rgba(6, 12, 26, 0.85)';
    ctx.fillRect(bx, by, bw, 46);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, 46);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`TAHAN F — SURVEI ${near.name.toUpperCase()}`, VIEW_W / 2, by + 20);
    ctx.fillStyle = '#000';
    ctx.fillRect(bx + 14, by + 30, bw - 28, 8);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(bx + 14, by + 30, (bw - 28) * world.scan.progress, 8);
  } else if (world.dockedAt) {
    const bw = 300;
    const bx = (VIEW_W - bw) / 2;
    const by = 84;
    ctx.fillStyle = 'rgba(6, 12, 26, 0.85)';
    ctx.fillRect(bx, by, bw, 34);
    ctx.strokeStyle = PALETTE.hull;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, 34);
    ctx.fillStyle = PALETTE.hull;
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`MENGISI BAHAN BAKAR — ${world.dockedAt.name.toUpperCase()}`, VIEW_W / 2, by + 22);
  }
}

// ---- Toast (pesan penemuan) — kiri atas di bawah HUD, area yang kosong ----
function drawToasts(ctx, world) {
  let ty = 76;
  for (const t of world.toasts) {
    const alpha = t.age < 2.6 ? 1 : Math.max(0, 1 - (t.age - 2.6) / 0.6);
    ctx.globalAlpha = alpha;
    const color = t.kind === 'hit' ? PALETTE.danger : t.kind === 'survey' ? PALETTE.gold : PALETTE.cyan;
    ctx.font = '800 18px system-ui, sans-serif';
    const w = ctx.measureText(t.text).width + 32;
    const x = 16;
    ctx.fillStyle = 'rgba(6, 12, 26, 0.88)';
    ctx.fillRect(x, ty, w, 34);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, ty, w, 34);
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.fillText(t.text, x + 16, ty + 23);
    ctx.globalAlpha = 1;
    ty += 42;
  }
}

// ---- Layar title ----

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(3, 5, 14, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ember;
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('EMBER REACH', VIEW_W / 2, 168);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('Pelayaran SS Arunika — survei 10 situs sebelum waktu habis', VIEW_W / 2, 206);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('Bahan bakar adalah peta: tiap burn menghabiskan cahaya, tiap penemuan mengembalikannya.', VIEW_W / 2, 238);

  const pw = 620;
  const px = (VIEW_W - pw) / 2;
  const py = 268;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(px, py, pw, 190);
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, 190);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    'W / ↑ — thrust (bahan bakar berkurang)      S / ↓ — rem',
    'A / D — putar kapal                          Spasi — scan sektor',
    'F — survei situs (tahan, kapal harus pelan)  Klik — kunci target',
    'Merapat pelan ke stasiun/depot untuk isi bahan bakar.',
    'Survei situs = +400 skor, +20 dtk, +12 fuel. Cincin jauh = bonus.',
    'Hati-hati: asteroid merusak hull, Badai Lembayung menarik kapal.',
  ];
  let ly = py + 32;
  for (const line of lines) {
    ctx.fillText(line, px + 20, ly);
    ly += 26;
  }

  ctx.textAlign = 'center';
  const blink = Math.floor(world.elapsed * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('▶  TEKAN ENTER ATAU KLIK UNTUK MULAI  ◀', VIEW_W / 2, 512);
  }
  if (world.best > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(`Skor terbaik: ${world.best.toLocaleString('en-US')}`, VIEW_W / 2, 548);
  }
}

function drawPaused(ctx, world) {
  ctx.fillStyle = 'rgba(3, 5, 14, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 48px system-ui, sans-serif';
  ctx.fillText('JEDA  (P)', VIEW_W / 2, 340);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('Tekan P untuk lanjut.', VIEW_W / 2, 380);
}

// ---- Layar akhir misi ----

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(3, 5, 14, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const pw = 640;
  const px = (VIEW_W - pw) / 2;
  const py = 130;
  const ph = 420;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = world.overReason === 'complete' ? PALETTE.gold : PALETTE.danger;
  ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);

  ctx.textAlign = 'center';
  const titles = {
    complete: '★ MISI SELESAI ★',
    timeout: 'WAKTU HABIS',
    wrecked: 'HULL HANCUR',
    outoffuel: 'BAHAN BAKAR HABIS',
  };
  ctx.fillStyle = world.overReason === 'complete' ? PALETTE.gold : PALETTE.danger;
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(titles[world.overReason] || 'MISI BERAKHIR', VIEW_W / 2, py + 58);

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const rows = [
    ['SKOR AKHIR', world.score.toLocaleString('en-US')],
    ['Situs disurvei', `${world.surveyedCount} / 10`],
    ['Situs ditemukan', `${world.discoveredCount} / 10`],
    ['Waktu misi tersisa', fmtClock(world.timeLeft)],
    ['Scan dilakukan', String(world.stats.scans)],
    ['Tabrakan asteroid', String(world.stats.hits)],
    ['Skor terbaik', world.best.toLocaleString('en-US')],
  ];
  let ry = py + 108;
  for (const [label, value] of rows) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(label, px + 40, ry);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, px + pw - 40, ry);
    ctx.textAlign = 'left';
    ry += 34;
  }

  const blink = Math.floor(world.elapsed * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▶  TEKAN ENTER UNTUK MAIN LAGI  ◀', VIEW_W / 2, py + ph - 28);
  }
}
