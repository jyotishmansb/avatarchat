import { WORLD_WIDTH, WORLD_HEIGHT, FLOOR_Y } from './canvas.js';

export const SCENE_META = {
  default: { id: 'default', name: 'Cozy Room', icon: '🏠' },
  bedroom: { id: 'bedroom', name: 'Cozy Bedroom', icon: '🛏️' },
  beach: { id: 'beach', name: 'Beach', icon: '🏖️' },
  rooftop: { id: 'rooftop', name: 'Night Rooftop', icon: '🌃' },
  arcade: { id: 'arcade', name: 'Arcade', icon: '🕹️' },
  camping: { id: 'camping', name: 'Camping', icon: '⛺' },
  cafe: { id: 'cafe', name: 'Rainy Café', icon: '☕' },
  snow: { id: 'snow', name: 'Snow World', icon: '❄️' },
  underwater: { id: 'underwater', name: 'Underwater', icon: '🐠' },
  stargazing: { id: 'stargazing', name: 'Stargazing', icon: '🌌' }
};

/**
 * Renders one of the 8 lightweight 2D cartoon background scenes.
 * Purely local Canvas drawing — never synchronized over Socket.IO.
 */
export function drawRoom(
  ctx,
  nowMs,
  view = { isPortrait: false, width: WORLD_WIDTH, height: WORLD_HEIGHT, floorY: FLOOR_Y },
  sceneId = 'default'
) {
  const w = view.width ?? WORLD_WIDTH;
  const h = view.height ?? WORLD_HEIGHT;
  const floorY = view.floorY ?? FLOOR_Y;
  const isPortrait = Boolean(view.isPortrait);

  switch (sceneId) {
    case 'beach':
      drawBeachScene(ctx, nowMs, w, h, floorY, isPortrait);
      break;
    case 'rooftop':
      drawRooftopScene(ctx, nowMs, w, h, floorY, isPortrait);
      break;
    case 'arcade':
      drawArcadeScene(ctx, nowMs, w, h, floorY, isPortrait);
      break;
    case 'camping':
      drawCampingScene(ctx, nowMs, w, h, floorY, isPortrait);
      break;
    case 'cafe':
      drawCafeScene(ctx, nowMs, w, h, floorY, isPortrait);
      break;
    case 'snow':
      drawSnowScene(ctx, nowMs, w, h, floorY, isPortrait);
      break;
    case 'underwater':
      drawUnderwaterScene(ctx, nowMs, w, h, floorY, isPortrait);
      break;
    case 'stargazing':
      drawStargazingScene(ctx, nowMs, w, h, floorY);
      break;
    case 'bedroom':
      drawBedroomScene(ctx, nowMs, w, h, floorY, isPortrait);
      break;
    case 'default':
    default:
      drawDefaultScene(ctx, nowMs, w, h, floorY, isPortrait);
      break;
  }
}

/* 0. DEFAULT COZY ROOM (Twilight Indigo Studio with Overhead Lamp & Poster) */
function drawDefaultScene(ctx, nowMs, w, h, floorY, isPortrait) {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
  wallGrad.addColorStop(0, '#1B1849');
  wallGrad.addColorStop(1, '#292466');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, floorY);

  // Subtle floor baseboard
  ctx.fillStyle = '#322D78';
  ctx.fillRect(0, floorY - 12, w, 12);

  // Right framed mountain painting
  if (isPortrait) {
    drawFramedPainting(ctx, w - 146, 72, 118, 92);
  } else {
    drawFramedPainting(ctx, w - 285, 86, 135, 105);
  }

  // Overhead hanging pendant lamp + warm spotlight cone
  drawOverheadLamp(ctx, w / 2, floorY, isPortrait ? 36 : 44);

  // Deep indigo floor + soft center spotlight pool
  drawFlatFloor(ctx, w, h, floorY, '#231F59', 'rgba(167, 139, 250, 0.08)');
  ctx.save();
  const pool = ctx.createRadialGradient(w / 2, floorY + 18, 18, w / 2, floorY + 18, isPortrait ? 210 : 320);
  pool.addColorStop(0, 'rgba(167, 139, 250, 0.16)');
  pool.addColorStop(1, 'rgba(167, 139, 250, 0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(w / 2, floorY + 18, isPortrait ? 210 : 320, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cozy dark-indigo sofa in center-back
  drawSofa(ctx, isPortrait ? (w - 220) / 2 : 370, floorY - 74);

  // Potted plant on the left
  const px = isPortrait ? 38 : 88;
  ctx.save();
  ctx.fillStyle = '#7A4E5D';
  ctx.beginPath();
  ctx.moveTo(px - 20, floorY - 38);
  ctx.lineTo(px + 20, floorY - 38);
  ctx.lineTo(px + 14, floorY);
  ctx.lineTo(px - 14, floorY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#146B5C';
  ctx.beginPath();
  ctx.ellipse(px - 12, floorY - 60, 10, 24, -0.35, 0, Math.PI * 2);
  ctx.ellipse(px + 12, floorY - 60, 10, 24, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1B8A75';
  ctx.beginPath();
  ctx.ellipse(px, floorY - 70, 9, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawFloorLamp(ctx, isPortrait ? w - 42 : 855, floorY);
}

function drawOverheadLamp(ctx, cx, floorY, topY) {
  ctx.save();
  // Warm radial spotlight cone
  const cone = ctx.createLinearGradient(cx, topY + 26, cx, floorY);
  cone.addColorStop(0, 'rgba(253, 230, 138, 0.24)');
  cone.addColorStop(1, 'rgba(253, 230, 138, 0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(cx - 24, topY + 26);
  ctx.lineTo(cx + 24, topY + 26);
  ctx.lineTo(cx + 155, floorY);
  ctx.lineTo(cx - 155, floorY);
  ctx.closePath();
  ctx.fill();

  // Cord & shade
  ctx.strokeStyle = '#151238';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, topY + 8);
  ctx.stroke();

  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.ellipse(cx, topY + 26, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1C194B';
  ctx.beginPath();
  ctx.arc(cx, topY + 26, 36, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFramedPainting(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = '#2B266D';
  ctx.strokeStyle = '#3D378F';
  ctx.lineWidth = 5;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#3B368A';
  ctx.beginPath();
  ctx.arc(x + w * 0.28, y + h * 0.34, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1E1A52';
  ctx.beginPath();
  ctx.moveTo(x + 4, y + h - 4);
  ctx.lineTo(x + w * 0.38, y + h * 0.45);
  ctx.lineTo(x + w * 0.62, y + h * 0.72);
  ctx.lineTo(x + w * 0.82, y + h * 0.36);
  ctx.lineTo(x + w - 4, y + h - 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* 1. COZY BEDROOM */
function drawBedroomScene(ctx, nowMs, w, h, floorY, isPortrait) {
  // Wall
  ctx.fillStyle = '#24314A';
  ctx.fillRect(0, 0, w, floorY);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, floorY - 14, w, 14);

  // Window
  drawWindow(ctx, isPortrait ? 44 : 150, isPortrait ? 44 : 76, isPortrait ? 145 : 168, isPortrait ? 135 : 142, nowMs, false);

  // Cozy Bed in center-right
  const bedX = isPortrait ? 185 : 420;
  const bedW = isPortrait ? 210 : 250;
  ctx.save();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  // Headboard
  ctx.fillStyle = '#7C3AED';
  roundRect(ctx, bedX, floorY - 96, 26, 96, 8);
  ctx.fill();
  ctx.stroke();
  // Mattress
  ctx.fillStyle = '#F8FAFC';
  roundRect(ctx, bedX + 20, floorY - 52, bedW - 20, 36, 10);
  ctx.fill();
  ctx.stroke();
  // Blanket
  ctx.fillStyle = '#FF668C';
  roundRect(ctx, bedX + 75, floorY - 52, bedW - 75, 36, 10);
  ctx.fill();
  ctx.stroke();
  // Pillow
  ctx.fillStyle = '#FDE68A';
  roundRect(ctx, bedX + 28, floorY - 64, 42, 16, 7);
  ctx.fill();
  ctx.stroke();
  // Bed frame legs
  ctx.fillStyle = '#475569';
  ctx.fillRect(bedX + 22, floorY - 16, 12, 16);
  ctx.fillRect(bedX + bedW - 24, floorY - 16, 12, 16);
  ctx.restore();

  // Floor lamp
  drawFloorLamp(ctx, isPortrait ? 470 : 845, floorY);

  // Warm floor
  drawFlatFloor(ctx, w, h, floorY, '#2D243B', 'rgba(255,255,255,0.06)');
}

/* 2. BEACH */
function drawBeachScene(ctx, nowMs, w, h, floorY, isPortrait) {
  // Bright sky
  ctx.fillStyle = '#60C5FF';
  ctx.fillRect(0, 0, w, floorY);

  // Sun
  ctx.fillStyle = '#FFD447';
  ctx.beginPath();
  ctx.arc(w * 0.82, floorY * 0.24, 34, 0, Math.PI * 2);
  ctx.fill();

  // Ocean strip with simple moving wave
  const seaTop = floorY - 82;
  ctx.fillStyle = '#2596FF';
  ctx.fillRect(0, seaTop, w, 82);

  const waveShift = (nowMs * 0.04) % 80;
  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = -80 + waveShift; x < w + 80; x += 80) {
    ctx.moveTo(x, seaTop + 26);
    ctx.quadraticCurveTo(x + 20, seaTop + 16, x + 40, seaTop + 26);
    ctx.quadraticCurveTo(x + 60, seaTop + 36, x + 80, seaTop + 26);
  }
  ctx.stroke();

  // Palm tree on left
  const px = isPortrait ? 78 : 130;
  ctx.save();
  ctx.strokeStyle = '#9A6338';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px, floorY);
  ctx.quadraticCurveTo(px - 16, floorY - 95, px + 18, floorY - 175);
  ctx.stroke();

  ctx.fillStyle = '#34D399';
  const topY = floorY - 175;
  const leaves = [-0.6, -0.15, 0.35, 0.85, 2.5];
  for (const ang of leaves) {
    ctx.save();
    ctx.translate(px + 18, topY);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(28, 0, 32, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Golden sand floor
  drawFlatFloor(ctx, w, h, floorY, '#FCD34D', 'rgba(180, 120, 20, 0.14)');
}

/* 3. NIGHT ROOFTOP */
function drawRooftopScene(ctx, nowMs, w, h, floorY, isPortrait) {
  // Deep night sky
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, w, floorY);

  // Twinkling stars
  ctx.fillStyle = '#F8FAFC';
  for (let i = 0; i < 22; i++) {
    const sx = ((i * 89 + 25) % 97) / 100 * w;
    const sy = ((i * 53 + 12) % 58) / 100 * floorY;
    const r = 1.4 + Math.sin(nowMs * 0.004 + i) * 0.7;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(0.7, r), 0, Math.PI * 2);
    ctx.fill();
  }

  // Moon
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.arc(w * 0.8, floorY * 0.22, 26, 0, Math.PI * 2);
  ctx.fill();

  // City buildings silhouette
  const bWidths = isPortrait ? [72, 84, 68, 92, 76, 86, 70] : [110, 130, 95, 145, 115, 135, 110, 120];
  const bHeights = [140, 195, 115, 210, 155, 180, 130, 165];
  let bx = 0;
  for (let i = 0; i < bWidths.length && bx < w; i++) {
    const bw = bWidths[i];
    const bh = bHeights[i % bHeights.length];
    ctx.fillStyle = i % 2 === 0 ? '#1E293B' : '#263449';
    ctx.fillRect(bx, floorY - bh, bw - 4, bh);

    // Tiny lit windows
    ctx.fillStyle = '#FDE68A';
    for (let wy = floorY - bh + 18; wy < floorY - 30; wy += 26) {
      for (let wx = bx + 12; wx < bx + bw - 22; wx += 22) {
        if ((wx + wy) % 3 !== 0) {
          ctx.fillRect(wx, wy, 10, 12);
        }
      }
    }
    bx += bw;
  }

  // Rooftop ledge + concrete floor
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, floorY - 16, w, 16);
  drawFlatFloor(ctx, w, h, floorY, '#334155', 'rgba(255,255,255,0.06)');
}

/* 4. ARCADE */
function drawArcadeScene(ctx, nowMs, w, h, floorY, isPortrait) {
  // Neon purple wall
  ctx.fillStyle = '#1E1638';
  ctx.fillRect(0, 0, w, floorY);

  // Neon ARCADE sign
  const signW = isPortrait ? 200 : 260;
  const signX = (w - signW) / 2;
  const signY = isPortrait ? 44 : 58;
  ctx.save();
  ctx.fillStyle = '#2E1065';
  ctx.strokeStyle = Math.sin(nowMs * 0.005) > -0.7 ? '#38BDF8' : '#FF668C';
  ctx.lineWidth = 4;
  roundRect(ctx, signX, signY, signW, 54, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 26px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARCADE', w / 2, signY + 28);
  ctx.restore();

  // Two simple arcade machines
  drawArcadeCabinet(ctx, isPortrait ? 32 : 110, floorY, '#FF668C', '#38BDF8');
  drawArcadeCabinet(ctx, isPortrait ? w - 122 : w - 210, floorY, '#A77BFF', '#34D399');

  // Checkered retro floor
  ctx.fillStyle = '#2E234E';
  ctx.fillRect(0, floorY, w, h - floorY);
  ctx.fillStyle = '#3D2F66';
  const tile = 48;
  for (let y = floorY; y < h; y += tile) {
    for (let x = 0; x < w; x += tile) {
      if (((Math.floor(x / tile) + Math.floor((y - floorY) / tile)) % 2) === 0) {
        ctx.fillRect(x, y, tile, tile);
      }
    }
  }
}

function drawArcadeCabinet(ctx, x, floorY, bodyColor, screenColor) {
  ctx.save();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  ctx.fillStyle = bodyColor;
  roundRect(ctx, x, floorY - 145, 90, 145, 10);
  ctx.fill();
  ctx.stroke();
  // Screen
  ctx.fillStyle = screenColor;
  roundRect(ctx, x + 12, floorY - 122, 66, 48, 6);
  ctx.fill();
  ctx.stroke();
  // Control deck
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(x + 8, floorY - 64, 74, 14);
  ctx.restore();
}

/* 5. CAMPING */
function drawCampingScene(ctx, nowMs, w, h, floorY, isPortrait) {
  // Evening forest sky
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, w, floorY);

  // Pine trees
  drawPineTree(ctx, isPortrait ? 58 : 115, floorY, 1.0);
  drawPineTree(ctx, isPortrait ? w - 62 : w - 130, floorY, 1.1);
  if (!isPortrait) {
    drawPineTree(ctx, w - 245, floorY, 0.85);
  }

  // Triangle tent
  const tx = isPortrait ? 90 : 230;
  ctx.save();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  ctx.fillStyle = '#FF963D';
  ctx.beginPath();
  ctx.moveTo(tx, floorY);
  ctx.lineTo(tx + 95, floorY - 130);
  ctx.lineTo(tx + 190, floorY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tent door
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.moveTo(tx + 65, floorY);
  ctx.lineTo(tx + 95, floorY - 78);
  ctx.lineTo(tx + 125, floorY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Small flickering campfire
  const fx = isPortrait ? w * 0.7 : w * 0.65;
  const flicker = Math.sin(nowMs * 0.014) * 5;
  ctx.save();
  ctx.fillStyle = '#78350F';
  ctx.fillRect(fx - 22, floorY - 10, 44, 10);
  ctx.fillStyle = '#FF6600';
  ctx.beginPath();
  ctx.moveTo(fx - 16, floorY - 8);
  ctx.quadraticCurveTo(fx, floorY - 52 - flicker, fx + 16, floorY - 8);
  ctx.fill();
  ctx.fillStyle = '#FFD447';
  ctx.beginPath();
  ctx.moveTo(fx - 9, floorY - 8);
  ctx.quadraticCurveTo(fx, floorY - 34 + flicker * 0.5, fx + 9, floorY - 8);
  ctx.fill();
  ctx.restore();

  // Grassy/earth floor
  drawFlatFloor(ctx, w, h, floorY, '#2D5A3C', 'rgba(255,255,255,0.06)');
}

/* 6. RAINY CAFÉ */
function drawCafeScene(ctx, nowMs, w, h, floorY, isPortrait) {
  // Warm cozy café wall
  ctx.fillStyle = '#3B2C35';
  ctx.fillRect(0, 0, w, floorY);
  ctx.fillStyle = '#523C48';
  ctx.fillRect(0, floorY - 14, w, 14);

  // Rainy window
  drawWindow(ctx, isPortrait ? 48 : 140, isPortrait ? 44 : 74, isPortrait ? 165 : 190, isPortrait ? 140 : 150, nowMs, true);

  // Cozy sofa
  drawSofa(ctx, isPortrait ? 185 : 420, floorY - 74);

  // Small coffee table + steaming mug
  const tx = isPortrait ? 395 : 705;
  ctx.save();
  ctx.fillStyle = '#A16207';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  roundRect(ctx, tx, floorY - 38, 86, 12, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(tx + 12, floorY - 26, 8, 26);
  ctx.fillRect(tx + 66, floorY - 26, 8, 26);

  // Mug
  ctx.fillStyle = '#F8FAFC';
  roundRect(ctx, tx + 32, floorY - 58, 22, 20, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Warm café wood floor
  drawFlatFloor(ctx, w, h, floorY, '#4A342A', 'rgba(255,255,255,0.06)');
}

/* 7. SNOW WORLD */
function drawSnowScene(ctx, nowMs, w, h, floorY, isPortrait) {
  // Crisp winter sky
  ctx.fillStyle = '#7DD3FC';
  ctx.fillRect(0, 0, w, floorY);

  // Pine trees
  drawPineTree(ctx, isPortrait ? 64 : 130, floorY, 1.0);
  drawPineTree(ctx, isPortrait ? w - 64 : w - 125, floorY, 0.95);

  // Cozy wooden cabin
  const cx = isPortrait ? 180 : 410;
  ctx.save();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  // Cabin body
  ctx.fillStyle = '#B45309';
  roundRect(ctx, cx, floorY - 105, 165, 105, 6);
  ctx.fill();
  ctx.stroke();
  // Snowy roof
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(cx - 16, floorY - 100);
  ctx.lineTo(cx + 82, floorY - 165);
  ctx.lineTo(cx + 181, floorY - 100);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Warm lit cabin window
  ctx.fillStyle = '#FDE68A';
  roundRect(ctx, cx + 62, floorY - 72, 42, 36, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Occasional gentle snowflakes (deterministic, zero allocation)
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 18; i++) {
    const sx = ((i * 71 + nowMs * 0.012) % 100) / 100 * w;
    const sy = ((i * 43 + nowMs * 0.03) % 100) / 100 * floorY;
    ctx.beginPath();
    ctx.arc(sx, sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Snowy ground floor
  drawFlatFloor(ctx, w, h, floorY, '#E0F2FE', 'rgba(56, 189, 248, 0.22)');
}

/* 8. UNDERWATER */
function drawUnderwaterScene(ctx, nowMs, w, h, floorY, isPortrait) {
  // Deep bright ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, floorY);
  grad.addColorStop(0, '#0284C7');
  grad.addColorStop(1, '#0369A1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, floorY);

  // Soft light beams
  ctx.fillStyle = 'rgba(186, 230, 253, 0.1)';
  ctx.beginPath();
  ctx.moveTo(w * 0.2, 0);
  ctx.lineTo(w * 0.35, 0);
  ctx.lineTo(w * 0.5, floorY);
  ctx.lineTo(w * 0.25, floorY);
  ctx.closePath();
  ctx.fill();

  // Coral on sides
  drawCoral(ctx, isPortrait ? 62 : 120, floorY, '#FF668C');
  drawCoral(ctx, isPortrait ? w - 68 : w - 135, floorY, '#A77BFF');

  // Simple swimming fish
  const fish1X = ((nowMs * 0.045) % (w + 80)) - 40;
  const fish2X = w - (((nowMs * 0.035 + 180) % (w + 80)) - 40);
  drawFish(ctx, fish1X, floorY * 0.35 + Math.sin(nowMs * 0.004) * 10, 1, '#FFD447');
  drawFish(ctx, fish2X, floorY * 0.55 + Math.cos(nowMs * 0.003) * 8, -1, '#FF963D');

  // Subtle bubbles
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const bx = ((i * 127 + 40) % 95) / 100 * w;
    const by = floorY - (((nowMs * 0.03 + i * 70) % (floorY - 20)));
    ctx.beginPath();
    ctx.arc(bx, by, 5 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sandy seabed floor
  drawFlatFloor(ctx, w, h, floorY, '#FDE68A', 'rgba(217, 119, 6, 0.15)');
}

/* 9. STARGAZING */
function drawStargazingScene(ctx, nowMs, w, h, floorY) {
  const sky = ctx.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, '#070B1E');
  sky.addColorStop(1, '#1E1B4B');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, floorY);

  // Twinkling stars
  ctx.fillStyle = '#F8FAFC';
  for (let i = 0; i < 30; i++) {
    const sx = ((i * 83 + 17) % 97) / 100 * w;
    const sy = ((i * 47 + 11) % 78) / 100 * floorY;
    const r = 1.2 + Math.sin(nowMs * 0.003 + i) * 0.7;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(0.6, r), 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing crescent moon
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.arc(w * 0.8, floorY * 0.22, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0D1230';
  ctx.beginPath();
  ctx.arc(w * 0.8 + 9, floorY * 0.22 - 4, 20, 0, Math.PI * 2);
  ctx.fill();

  // Periodic shooting star
  const cycle = (nowMs * 0.00035) % 1;
  if (cycle < 0.22) {
    const t = cycle / 0.22;
    const sx = w * 0.15 + t * (w * 0.45);
    const sy = floorY * 0.14 + t * (floorY * 0.24);
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 38, sy - 16);
    ctx.stroke();
  }

  // Cozy night meadow floor
  drawFlatFloor(ctx, w, h, floorY, '#1B3B2B', 'rgba(255, 255, 255, 0.06)');
}

/* SHARED SIMPLE HELPERS */
function drawFlatFloor(ctx, w, h, floorY, baseColor, lineColor) {
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, floorY, w, h - floorY);
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(w, floorY);
  for (let py = floorY + 54; py < h; py += 54) {
    ctx.moveTo(0, py);
    ctx.lineTo(w, py);
  }
  ctx.stroke();
}

function drawWindow(ctx, x, y, w, h, nowMs, rainy = false) {
  ctx.save();
  ctx.fillStyle = rainy ? '#1E3A5F' : '#0B132B';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();

  if (rainy) {
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rx = x + 16 + ((i * 31) % (w - 32));
      const ry = y + 12 + (((nowMs * 0.12 + i * 25) % (h - 28)));
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 10);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(x + w - 34, y + 32, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 8;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  ctx.restore();
}

function drawSofa(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = '#475569';
  ctx.fillRect(x + 16, y + 60, 10, 14);
  ctx.fillRect(x + 194, y + 60, 10, 14);
  ctx.fillStyle = '#4F46E5';
  roundRect(ctx, x + 12, y, 196, 48, 18);
  ctx.fill();
  ctx.fillStyle = '#6366F1';
  roundRect(ctx, x, y + 28, 220, 36, 14);
  ctx.fill();
  ctx.fillStyle = '#4338CA';
  roundRect(ctx, x, y + 18, 24, 46, 12);
  ctx.fill();
  roundRect(ctx, x + 196, y + 18, 24, 46, 12);
  ctx.fill();
  ctx.restore();
}

function drawFloorLamp(ctx, x, floorY) {
  ctx.save();
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.ellipse(x, floorY, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, floorY);
  ctx.lineTo(x, floorY - 120);
  ctx.stroke();
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.moveTo(x - 24, floorY - 110);
  ctx.lineTo(x + 24, floorY - 110);
  ctx.lineTo(x + 16, floorY - 146);
  ctx.lineTo(x - 16, floorY - 146);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPineTree(ctx, x, floorY, scale = 1) {
  ctx.save();
  ctx.translate(x, floorY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#78350F';
  ctx.fillRect(-10, -32, 20, 32);
  ctx.fillStyle = '#10B981';
  for (let i = 0; i < 3; i++) {
    const y = -28 - i * 38;
    const hw = 48 - i * 10;
    ctx.beginPath();
    ctx.moveTo(-hw, y);
    ctx.lineTo(0, y - 55);
    ctx.lineTo(hw, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawCoral(ctx, x, floorY, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, floorY);
  ctx.lineTo(x, floorY - 58);
  ctx.moveTo(x, floorY - 30);
  ctx.lineTo(x - 20, floorY - 50);
  ctx.moveTo(x, floorY - 22);
  ctx.lineTo(x + 22, floorY - 44);
  ctx.stroke();
  ctx.restore();
}

function drawFish(ctx, x, y, dir, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-28, -9);
  ctx.lineTo(-28, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(8, -2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
