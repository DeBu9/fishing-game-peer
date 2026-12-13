// Painting Ambermere: sky and sun, pine hills, glittering water, the
// dock and its angler, rod and line, bobber, fish shadows, and the
// hooked fish thrashing at the surface. All canvas paths, no assets.

import { ANGLER, H, HORIZON, SPOTS, W, SPECIES } from './config.js';
import { paletteAt } from './lake.js';
import { bobberPos, rodTip } from './angler.js';
import { clamp, lerp } from './random.js';

export function drawScene(ctx, game) {
  const pal = paletteAt(game.minutes);
  drawSky(ctx, game, pal);
  drawHills(ctx, game, pal);
  drawWater(ctx, game, pal);
  drawSpotMarkers(ctx, game, pal);
  drawShadows(ctx, game);
  drawRipples(ctx, game);
  drawDock(ctx, game, pal);
  drawLineAndBobber(ctx, game);
  if (game.shotMode === 'start') {
    // Cover scene: a Dawn Perch rolls at the surface beside the bobber.
    ctx.save();
    ctx.translate(742, 438);
    ctx.rotate(-0.32 + Math.sin(game.t * 2.4) * 0.05);
    drawFishShape(ctx, SPECIES[1], 118, game.t, 1);
    ctx.restore();
  }
  if (game.phase === 'fight' && game.fight) drawHookedFish(ctx, game);
  if (game.phase === 'caught' && game.lastCatch) drawLandedFish(ctx, game);
  drawAngler(ctx, game, pal);
  drawParticles(ctx, game);
  if (pal.dusk > 0.25) drawFireflies(ctx, game, pal.dusk);
}

function drawSky(ctx, game, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 30);

  // Stars fade in as dusk deepens.
  if (pal.dusk > 0.3) {
    ctx.fillStyle = `rgba(255,250,230,${(pal.dusk - 0.3) * 0.9})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 173) % W;
      const y = (i * 97) % 210;
      const tw = 0.6 + 0.4 * Math.sin(game.t * 2 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun with a soft halo.
  const halo = ctx.createRadialGradient(pal.sunX, pal.sunY, 8, pal.sunX, pal.sunY, 190);
  halo.addColorStop(0, 'rgba(255,214,150,0.85)');
  halo.addColorStop(0.35, 'rgba(255,180,110,0.32)');
  halo.addColorStop(1, 'rgba(255,170,100,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(pal.sunX - 200, pal.sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(pal.sunX, pal.sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Clouds: overlapping ellipses, tinted by the hour.
  for (const cloud of game.clouds) {
    ctx.fillStyle = pal.dusk > 0.4 ? 'rgba(70,58,96,0.75)' : 'rgba(255,246,235,0.82)';
    const { x, y, s } = cloud;
    for (const [dx, dy, rx, ry] of [[0, 0, 62, 20], [-44, 6, 42, 15], [46, 5, 48, 16], [8, -13, 40, 17]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Birds: two-stroke wings.
  ctx.strokeStyle = 'rgba(30,38,58,0.8)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const bird of game.birds) {
    const flap = Math.sin(game.t * 9 + bird.ph) * 6;
    ctx.beginPath();
    ctx.moveTo(bird.x - 11, bird.y + flap);
    ctx.quadraticCurveTo(bird.x - 4, bird.y - 4, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + 4, bird.y - 4, bird.x + 11, bird.y + flap);
    ctx.stroke();
  }
}

function ridge(ctx, baseY, amp, seedOff, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON + 6);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seedOff)) * amp - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, HORIZON + 6);
  ctx.closePath();
  ctx.fill();
}

function drawHills(ctx, game, pal) {
  ridge(ctx, HORIZON - 38, 74, 1.7, pal.hill);
  // Pine treeline along the far shore.
  ctx.fillStyle = pal.tree;
  for (let x = -10; x < W + 20; x += 26) {
    const h = 34 + ((x * 37) % 29);
    const y = HORIZON + 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 11, y - h);
    ctx.lineTo(x + 22, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + 9, y - 6, 4, 8);
  }
  // A far cabin with a lit window at dusk.
  ctx.fillStyle = pal.tree;
  ctx.fillRect(1028, HORIZON - 34, 54, 36);
  ctx.beginPath();
  ctx.moveTo(1020, HORIZON - 34);
  ctx.lineTo(1055, HORIZON - 58);
  ctx.lineTo(1090, HORIZON - 34);
  ctx.closePath();
  ctx.fill();
  if (pal.dusk > 0.15) {
    ctx.fillStyle = `rgba(255,196,96,${0.35 + pal.dusk * 0.65})`;
    ctx.fillRect(1046, HORIZON - 24, 13, 14);
  }
  // Morning mist band.
  const mist = clamp(1 - Math.abs(game.minutes - 420) / 260, 0, 1) * 0.32;
  if (mist > 0.02) {
    const grad = ctx.createLinearGradient(0, HORIZON - 46, 0, HORIZON + 60);
    grad.addColorStop(0, 'rgba(255,240,220,0)');
    grad.addColorStop(0.5, `rgba(255,240,220,${mist})`);
    grad.addColorStop(1, 'rgba(255,240,220,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, HORIZON - 46, W, 106);
  }
}

function drawWater(ctx, game, pal) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun glitter path.
  const glitterX = pal.sunX;
  for (let i = 0; i < 90; i++) {
    const y = HORIZON + 8 + ((i * 53) % (H - HORIZON - 30));
    const spread = 26 + (y - HORIZON) * 0.42;
    const x = glitterX + Math.sin(i * 12.9898) * spread + Math.sin(game.t * 1.6 + i) * 7;
    const w = 9 + ((i * 29) % 30) * (0.5 + (y - HORIZON) / 420);
    ctx.fillStyle = `rgba(255,205,140,${pal.glow * (0.16 + 0.3 * Math.abs(Math.sin(game.t * 2.2 + i * 1.7)))})`;
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }
  // Gentle wave strokes everywhere else.
  ctx.strokeStyle = 'rgba(220,238,250,0.16)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 46; i++) {
    const y = HORIZON + 16 + ((i * 67) % (H - HORIZON - 40));
    const x = ((i * 211 + game.t * (6 + (i % 5) * 3)) % (W + 120)) - 60;
    const w = 22 + (i % 4) * 13;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 3, x + w, y);
    ctx.stroke();
  }
  // Reeds at the right bank and lily pads near the shallows.
  ctx.strokeStyle = pal.tree;
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const x = 1216 + (i % 6) * 12;
    const sway = Math.sin(game.t * 1.3 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(x, 668);
    ctx.quadraticCurveTo(x + sway, 596, x + sway * 2, 548 - (i % 4) * 14);
    ctx.stroke();
  }
  for (const [x, y, r] of [[512, 636, 21], [566, 656, 16], [646, 640, 19], [700, 664, 14], [1160, 612, 17]]) {
    ctx.fillStyle = 'rgba(62,116,74,0.9)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.36, 0, 0.4, Math.PI * 2 - 0.4);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  }
  // Sunken logs at the third spot.
  ctx.fillStyle = 'rgba(74,54,38,0.95)';
  for (const [x, y, len, tilt] of [[1052, 556, 150, -0.06], [1086, 578, 120, 0.05]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.ellipse(0, 0, len / 2, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(146,110,72,0.9)';
    ctx.beginPath();
    ctx.ellipse(-len / 2 + 4, 0, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(74,54,38,0.95)';
  }
}

function drawSpotMarkers(ctx, game, pal) {
  SPOTS.forEach((s, i) => {
    const active = i === game.spotIndex && (game.phase === 'idle' || game.phase === 'charging');
    // Soft ring on the water + a wooden signpost name.
    ctx.strokeStyle = active ? 'rgba(255,209,102,0.95)' : 'rgba(230,242,250,0.35)';
    ctx.lineWidth = active ? 3 : 1.6;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 86, 21, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const label = `${i + 1} · ${s.name}`;
    ctx.font = '600 15px Georgia, serif';
    const w = ctx.measureText(label).width + 20;
    const lx = clamp(s.x - w / 2, 410, W - w - 8);
    const ly = s.y - 64;
    ctx.fillStyle = active ? 'rgba(84,56,26,0.94)' : 'rgba(38,44,58,0.72)';
    roundRect(ctx, lx, ly, w, 26, 7);
    ctx.fill();
    ctx.fillStyle = active ? '#ffe9b0' : '#d7e4ee';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx + w / 2, ly + 14);
    // Signpost stake.
    ctx.fillStyle = 'rgba(70,50,32,0.9)';
    ctx.fillRect(s.x - 2, ly + 26, 4, 34);
    void pal;
  });
}

function drawShadows(ctx, game) {
  for (const s of game.shadows) {
    ctx.save();
    ctx.translate(s.x, s.y + Math.sin(s.wob) * 3);
    ctx.scale(s.dir, 1);
    ctx.fillStyle = 'rgba(16,30,48,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 0, s.len / 2, s.len * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s.len / 2, 0);
    ctx.lineTo(-s.len / 2 - 14, -8);
    ctx.lineTo(-s.len / 2 - 14, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawRipples(ctx, game) {
  for (const r of game.ripples) {
    ctx.strokeStyle = `rgba(225,244,252,${r.a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(225,244,252,${r.a * 0.55})`;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.19, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawDock(ctx, game, pal) {
  // Posts going into the water.
  ctx.fillStyle = '#4a3520';
  for (const x of [64, 196, 330]) {
    ctx.fillRect(x, 596, 17, 104);
    ctx.fillStyle = 'rgba(20,30,44,0.35)';
    ctx.fillRect(x, 640, 17, 60);
    ctx.fillStyle = '#4a3520';
  }
  // Deck planks with perspective.
  const deckY = 592;
  ctx.fillStyle = '#7a5a36';
  ctx.beginPath();
  ctx.moveTo(0, deckY + 26);
  ctx.lineTo(404, deckY + 8);
  ctx.lineTo(404, deckY + 34);
  ctx.lineTo(0, deckY + 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8d6b40';
  ctx.beginPath();
  ctx.moveTo(0, deckY);
  ctx.lineTo(404, deckY - 16);
  ctx.lineTo(404, deckY + 8);
  ctx.lineTo(0, deckY + 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(52,36,18,0.55)';
  ctx.lineWidth = 2;
  for (let x = 26; x < 404; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x, deckY - 2 - x * 0.04);
    ctx.lineTo(x - 6, deckY + 24 - x * 0.04);
    ctx.stroke();
  }
  // Lantern post at the dock end, lit at dusk.
  ctx.fillStyle = '#3d2c18';
  ctx.fillRect(378, 470, 7, 112);
  ctx.fillRect(362, 462, 40, 7);
  const lit = 0.25 + pal.dusk * 0.75;
  const glow = ctx.createRadialGradient(382, 486, 3, 382, 486, 74);
  glow.addColorStop(0, `rgba(255,196,96,${0.75 * lit})`);
  glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(304, 408, 156, 156);
  ctx.fillStyle = '#2c2114';
  roundRect(ctx, 370, 470, 24, 32, 4);
  ctx.fill();
  ctx.fillStyle = `rgba(255,205,110,${lit})`;
  roundRect(ctx, 374, 475, 16, 22, 3);
  ctx.fill();
  // Creel basket beside the angler, fuller as fish land.
  const cx = 112;
  const cy = 566;
  ctx.fillStyle = '#9a743f';
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy);
  ctx.lineTo(cx + 34, cy);
  ctx.lineTo(cx + 26, cy + 40);
  ctx.lineTo(cx - 26, cy + 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,48,20,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - 32 + i * 2, cy + 10 + i * 11);
    ctx.lineTo(cx + 32 - i * 2, cy + 10 + i * 11);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6d5128';
  ctx.beginPath();
  ctx.arc(cx, cy, 30, Math.PI, 0);
  ctx.stroke();
  if (game.creel.length) {
    ctx.fillStyle = '#c9d8de';
    ctx.beginPath();
    ctx.ellipse(cx - 8, cy - 4, 20, 7, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 12, cy - 2, 16, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawFishShape(ctx, sp, len, t, flip = 1) {
  // Drawn nose-right around the origin; caller translates/rotates.
  const h = len * (sp.pattern === 'ribbon' ? 0.17 : 0.3);
  const wig = Math.sin(t * 9) * len * 0.045;
  ctx.save();
  ctx.scale(flip, 1);
  // Tail fin.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 0.95 + wig, -len * 0.6, -h * 0.2 + wig);
  ctx.quadraticCurveTo(-len * 0.54, 0, -len * 0.6, h * 0.35 + wig);
  ctx.quadraticCurveTo(-len * 0.6, h * 0.95 + wig, -len * 0.42, 0);
  ctx.fill();
  // Body (the path is kept so patterns can clip to it exactly).
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.22, -h, -len * 0.16, -h * 0.82);
    ctx.quadraticCurveTo(-len * 0.44, -h * 0.4, -len * 0.44, 0);
    ctx.quadraticCurveTo(-len * 0.44, h * 0.45, -len * 0.14, h * 0.85);
    ctx.quadraticCurveTo(len * 0.24, h, len * 0.5, 0);
    ctx.closePath();
  };
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  bodyPath();
  ctx.fill();
  // Dorsal fin.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.05, -h * 0.86);
  ctx.quadraticCurveTo(len * 0.08, -h * 1.5, len * 0.24, -h * 0.78);
  ctx.quadraticCurveTo(len * 0.08, -h * 0.66, -len * 0.05, -h * 0.86);
  ctx.fill();
  // Patterns, clipped to the body silhouette.
  ctx.save();
  bodyPath();
  ctx.clip();
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(90,50,16,0.5)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.3 + i * len * 0.15, -h, len * 0.055, h * 2);
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = 'rgba(178,74,40,0.85)';
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.36 + (i % 6) * len * 0.14, -h * 0.5 + Math.floor(i / 6) * h * 0.85, len * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(120,90,30,0.55)';
    ctx.lineWidth = 1.6;
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.32 + i * len * 0.13 + (r % 2) * 6, -h * 0.45 + r * h * 0.45, len * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = 'rgba(255,246,210,0.9)';
    for (const [px, py, pr] of [[-0.2, -0.3, 0.16], [0.08, 0.25, 0.13], [0.28, -0.2, 0.1]]) {
      ctx.beginPath();
      ctx.ellipse(len * px, h * py, len * pr, h * pr * 1.6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    ctx.fillStyle = 'rgba(150,230,250,0.95)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.34 + i * len * 0.14, h * 0.18, len * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
    // The lantern lure.
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(len * 0.34, -h * 0.7);
    ctx.quadraticCurveTo(len * 0.52, -h * 1.7, len * 0.66, -h * 1.25);
    ctx.stroke();
    const lure = ctx.createRadialGradient(len * 0.66, -h * 1.2, 1, len * 0.66, -h * 1.2, len * 0.2);
    lure.addColorStop(0, 'rgba(190,245,255,1)');
    lure.addColorStop(1, 'rgba(140,220,250,0)');
    ctx.fillStyle = lure;
    ctx.beginPath();
    ctx.arc(len * 0.66, -h * 1.2, len * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Gill + eye + mouth.
  ctx.strokeStyle = 'rgba(30,40,50,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(len * 0.26, 0, h * 0.72, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#16202c';
  ctx.beginPath();
  ctx.arc(len * 0.36, -h * 0.28, Math.max(2.4, len * 0.032), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(len * 0.37, -h * 0.36, Math.max(1, len * 0.012), 0, Math.PI * 2);
  ctx.fill();
  if (sp.pattern === 'whiskers') {
    ctx.strokeStyle = 'rgba(40,52,66,0.85)';
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, h * 0.16 * s);
      ctx.quadraticCurveTo(len * 0.66, h * 0.5 * s, len * 0.8, h * 0.34 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHookedFish(ctx, game) {
  const f = game.fight;
  const len = 74 + f.fish.kg * 13;
  const leapY = f.leap > 0 ? Math.sin(f.leap * Math.PI) * 56 : 0;
  const thrash = Math.sin(game.t * 11) * 0.16;
  ctx.save();
  ctx.translate(f.x, f.y - 8 - leapY);
  ctx.rotate(thrash - leapY * 0.004 * f.dir);
  drawFishShape(ctx, f.species, len, game.t, f.dir > 0 ? 1 : -1);
  ctx.restore();
  // Spray ring where it thrashes.
  ctx.strokeStyle = 'rgba(235,248,255,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(f.x, f.y + 4, len * 0.55, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawLandedFish(ctx, game) {
  // The catch arcs from the water to the angler's hands.
  const sp = game.lastCatch;
  const t = clamp(1 - (game.caughtUntil - game.t) / 2.6, 0, 1);
  const x = lerp(452, ANGLER.x + 96, Math.min(1, t * 1.7));
  const y = 585 - Math.sin(Math.min(1, t * 1.7) * Math.PI) * 150 - t * 30;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(game.t * 8) * 0.24);
  drawFishShape(ctx, spShape(sp), 66 + sp.kg * 12, game.t, -1);
  ctx.restore();
}

function spShape(catchRecord) {
  return SPECIES.find((s) => s.id === catchRecord.speciesId) || SPECIES[0];
}

function drawLineAndBobber(ctx, game) {
  const tip = rodTip(game);
  let end = null;
  if (game.phase === 'fight' && game.fight) {
    const f = game.fight;
    end = { x: f.x + f.dir * 30, y: f.y - 16 - (f.leap > 0 ? Math.sin(f.leap * Math.PI) * 56 : 0) };
  } else {
    end = bobberPos(game);
  }
  if (!end) return;
  const tension = game.phase === 'fight' ? clamp(game.fight.tension, 0, 1.3) : 0.12;
  const sag = lerp(56, 4, clamp(tension, 0, 1));
  ctx.strokeStyle = tension > 0.92 ? 'rgba(255,120,100,0.95)' : 'rgba(240,248,255,0.88)';
  ctx.lineWidth = tension > 0.92 ? 2.4 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();

  if (game.phase !== 'fight') {
    const bob = end;
    const bite = game.bobber && game.bobber.state === 'bite';
    // Bobber: red top, white belly.
    ctx.fillStyle = '#e8eef2';
    ctx.beginPath();
    ctx.ellipse(bob.x, bob.y + 3, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bite ? '#ff3b30' : '#d8452e';
    ctx.beginPath();
    ctx.ellipse(bob.x, bob.y - 2, 8, 6.4, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(bob.x - 1.4, bob.y - 15, 2.8, 9);
    ctx.fillStyle = bite ? '#ffe14d' : '#f2f6f8';
    ctx.beginPath();
    ctx.arc(bob.x, bob.y - 16, bite ? 4.6 : 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (bite) {
      // The plunge reads at a glance: a bold exclamation over the spray.
      ctx.font = '900 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe14d';
      ctx.strokeStyle = 'rgba(90,40,0,0.85)';
      ctx.lineWidth = 6;
      const bounce = Math.abs(Math.sin(game.t * 10)) * 8;
      ctx.strokeText('!', bob.x, bob.y - 34 - bounce);
      ctx.fillText('!', bob.x, bob.y - 34 - bounce);
    }
  }
}

function drawAngler(ctx, game, pal) {
  const x = ANGLER.x;
  const feet = ANGLER.feetY;
  const breathe = Math.sin(game.t * 1.8) * 1.6;
  const lean = game.phase === 'fight' && game.fight ? game.fight.lean * 7 : game.phase === 'charging' ? -game.charge * 9 : 0;
  ctx.save();
  ctx.translate(x + lean, feet);
  // Boots and legs.
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(-17, -58, 13, 56);
  ctx.fillRect(5, -58, 13, 56);
  ctx.fillStyle = '#26221e';
  ctx.fillRect(-21, -7, 21, 8);
  ctx.fillRect(3, -7, 22, 8);
  // Waders bib.
  ctx.fillStyle = '#4d6b57';
  roundRect(ctx, -21, -112 + breathe, 43, 62, 8);
  ctx.fill();
  // Jacket torso.
  ctx.fillStyle = '#b5532e';
  roundRect(ctx, -24, -138 + breathe, 48, 42, 11);
  ctx.fill();
  ctx.fillStyle = '#96431f';
  ctx.fillRect(-24, -104 + breathe, 48, 7);
  // Head, beard, wide-brim hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(3, -156 + breathe, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d4c2f';
  ctx.beginPath();
  ctx.ellipse(9, -144 + breathe, 12, 10, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a2e';
  ctx.beginPath();
  ctx.ellipse(2, -168 + breathe, 30, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, -15, -188 + breathe, 34, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#5d4423';
  ctx.fillRect(-15, -172 + breathe, 34, 6);
  // Arms reaching to the rod grip.
  const grip = { x: 58, y: -118 + breathe };
  ctx.strokeStyle = '#b5532e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, -128 + breathe);
  ctx.quadraticCurveTo(38, -112 + breathe, grip.x, grip.y);
  ctx.stroke();
  ctx.strokeStyle = '#9c4826';
  ctx.beginPath();
  ctx.moveTo(8, -122 + breathe);
  ctx.quadraticCurveTo(30, -102 + breathe, grip.x - 13, grip.y + 9);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(grip.x, grip.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // The rod: a bending quadratic from grip to tip.
  const tip = rodTip(game);
  const gripAbs = { x: x + lean + 58, y: feet - 118 + breathe };
  const bend = game.phase === 'fight' && game.fight ? clamp(game.fight.tension, 0, 1.3) : game.phase === 'charging' ? game.charge * 0.7 : 0.12;
  const mid = {
    x: lerp(gripAbs.x, tip.x, 0.55),
    y: lerp(gripAbs.y, tip.y, 0.55) + bend * 34,
  };
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripAbs.x - 26, gripAbs.y + 14);
  ctx.lineTo(gripAbs.x, gripAbs.y);
  ctx.stroke();
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(gripAbs.x, gripAbs.y);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#2e343e';
  ctx.beginPath();
  ctx.arc(gripAbs.x + 4, gripAbs.y + 13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8d4dc';
  ctx.beginPath();
  ctx.arc(gripAbs.x + 4, gripAbs.y + 13, 4, 0, Math.PI * 2);
  ctx.fill();
  void pal;
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFireflies(ctx, game, dusk) {
  for (const f of game.fireflies) {
    const glow = Math.max(0, Math.sin(f.ph * 2.1)) * dusk;
    if (glow < 0.08) continue;
    const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 13);
    grad.addColorStop(0, `rgba(255,236,150,${glow})`);
    grad.addColorStop(1, 'rgba(255,236,150,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 13, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
