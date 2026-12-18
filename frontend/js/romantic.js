import { WORLD_WIDTH, FLOOR_Y } from './canvas.js';

const MAX_PARTICLES = 48;
const FIREWORK_COLORS = ['#FF668C', '#FFD447', '#A77BFF', '#38BDF8', '#34D399', '#FB7185'];

export const ACTIVITY_LABELS = {
  hold_hands: '🤝 Hold Hands',
  give_rose: '🌹 Give a Rose',
  slow_dance: '💃 Slow Dance',
  stargazing: '🌙 Stargazing',
  umbrella: '☂️ Share an Umbrella',
  heart_balloon: '🎈 Heart Balloon',
  picnic: '🧺 Virtual Picnic',
  blow_kiss: '😘 Blow a Kiss',
  cuddle: '🫂 Cuddle',
  proposal: '💍 Will you be my virtual date?',
  love_letter: '💌 Love Letter',
  giant_heart: '💖 Build a Giant Heart',
  fireworks: '🎆 Fireworks Together',
  matching_hearts: '💞 Matching Hearts Challenge'
};

export class RomanticManager {
  constructor() {
    this.active = null; // { activity, initiatorId, partnerId, age, duration, text, ... }
    this.particles = [];
    this.rainDrops = [];
    this.stars = Array.from({ length: 28 }, (_, i) => ({
      rx: ((i * 73) % 97) / 100,
      ry: ((i * 41) % 62) / 100,
      phase: i * 0.7
    }));
    this.shootingStar = null;
  }

  clear() {
    this.active = null;
    this.particles.length = 0;
    this.rainDrops.length = 0;
    this.shootingStar = null;
  }

  start({ activity, initiatorId, partnerId, text = null }, localAvatar, remoteAvatar) {
    this.clear();

    const durations = {
      hold_hands: 3.5,
      give_rose: 2.6,
      slow_dance: 4.5,
      stargazing: 9.0,
      umbrella: 8.5,
      heart_balloon: 9.0,
      picnic: 9.0,
      blow_kiss: 2.2,
      cuddle: 2.2,
      proposal: 4.2,
      love_letter: 2.6,
      giant_heart: 10.0,
      fireworks: 5.5,
      matching_hearts: 6.0
    };

    this.active = {
      activity,
      initiatorId,
      partnerId,
      text,
      age: 0,
      duration: durations[activity] || 4.0,
      balloonY: FLOOR_Y - 125,
      balloonReleased: false,
      heartPieces: 0,
      maxHeartPieces: 2,
      matched: false,
      shootingDone: false,
      fireworkTimer: 0
    };

    const initiator = this._findAvatar(initiatorId, localAvatar, remoteAvatar);
    const partner = this._findAvatar(partnerId, localAvatar, remoteAvatar);

    if (initiator && partner) {
      const midX = Math.max(160, Math.min(WORLD_WIDTH - 160, (initiator.x + partner.x) / 2));
      this.active.midX = midX;

      if (activity === 'hold_hands' || activity === 'slow_dance' || activity === 'umbrella' || activity === 'cuddle') {
        this._nudgeClose(localAvatar, remoteAvatar, midX, activity === 'cuddle' ? 28 : 38);
      } else if (activity === 'stargazing' || activity === 'picnic') {
        this._nudgeClose(localAvatar, remoteAvatar, midX, 54);
        if (initiator) initiator.setAction('sit');
        if (partner) partner.setAction('sit');
      } else if (activity === 'proposal') {
        this._nudgeClose(localAvatar, remoteAvatar, midX, 55);
        if (initiator) initiator.setAction('kneel');
        if (partner) partner.setAction('shy');
        this._spawnHeartBurst(midX, FLOOR_Y - 95, 10);
      } else if (activity === 'blow_kiss' && initiator) {
        initiator.setAction('kiss');
      } else if (activity === 'cuddle' && initiator && partner) {
        initiator.setAction('cuddle');
        partner.setAction('cuddle');
      } else if (activity === 'slow_dance' && initiator && partner) {
        initiator.setAction('dance');
        partner.setAction('dance');
      }
    }

    if (activity === 'fireworks') {
      this._spawnFirework(WORLD_WIDTH * 0.3, 140);
      this._spawnFirework(WORLD_WIDTH * 0.7, 120);
    }
  }

  handleStep({ step, bothReady }, localAvatar, remoteAvatar) {
    if (!this.active) return;
    if (step === 'balloon_release') {
      this.active.balloonReleased = true;
    } else if (step === 'heart_piece') {
      this.active.heartPieces = Math.min(2, this.active.heartPieces + 1);
      if (bothReady || this.active.heartPieces >= 2) {
        this._spawnHeartBurst(WORLD_WIDTH / 2, FLOOR_Y - 140, 14);
      }
    } else if (step === 'matching_press' && bothReady) {
      this.active.matched = true;
      this._spawnHeartBurst(WORLD_WIDTH / 2, FLOOR_Y - 120, 16);
      if (localAvatar) localAvatar.setAction('party');
      if (remoteAvatar) remoteAvatar.setAction('party');
    }
  }

  _findAvatar(id, localAvatar, remoteAvatar) {
    if (localAvatar && localAvatar.id === id) return localAvatar;
    if (remoteAvatar && remoteAvatar.id === id) return remoteAvatar;
    return null;
  }

  _nudgeClose(localAvatar, remoteAvatar, midX, offset) {
    if (!localAvatar || !remoteAvatar) return;
    const localOnLeft = localAvatar.x <= remoteAvatar.x;
    localAvatar.x = midX + (localOnLeft ? -offset : offset);
    localAvatar.facing = localOnLeft ? 1 : -1;
    remoteAvatar.targetX = midX + (localOnLeft ? offset : -offset);
    remoteAvatar.facing = localOnLeft ? -1 : 1;
  }

  update(dt, localAvatar, remoteAvatar) {
    // Update particles even after activity ends
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      if (pt.age >= pt.duration) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
    }

    if (!this.active) return false;

    const a = this.active;
    a.age += dt;

    if (a.activity === 'stargazing') {
      if (!this.shootingStar && Math.random() < dt * 0.45) {
        this.shootingStar = { x: 140 + Math.random() * 400, y: 40 + Math.random() * 80, age: 0, dur: 0.7 };
      }
      if (this.shootingStar) {
        this.shootingStar.age += dt;
        this.shootingStar.x += 340 * dt;
        this.shootingStar.y += 140 * dt;
        if (this.shootingStar.age >= this.shootingStar.dur) this.shootingStar = null;
      }
    }

    if (a.activity === 'umbrella') {
      if (this.rainDrops.length < 36) {
        this.rainDrops.push({
          x: Math.random() * WORLD_WIDTH,
          y: -10 - Math.random() * 120,
          vy: 340 + Math.random() * 120
        });
      }
      for (const drop of this.rainDrops) {
        drop.y += drop.vy * dt;
        if (drop.y > FLOOR_Y) {
          drop.y = -10;
          drop.x = Math.random() * WORLD_WIDTH;
        }
      }
    }

    if (a.activity === 'heart_balloon' && a.balloonReleased) {
      a.balloonY -= 130 * dt;
    }

    if (a.activity === 'fireworks') {
      a.fireworkTimer += dt;
      if (a.fireworkTimer >= 1.15) {
        a.fireworkTimer = 0;
        this._spawnFirework(160 + Math.random() * (WORLD_WIDTH - 320), 90 + Math.random() * 120);
      }
    }

    if ((a.activity === 'give_rose' || a.activity === 'blow_kiss') && !a.shootingDone && a.age >= 1.1) {
      a.shootingDone = true;
      const partner = this._findAvatar(a.partnerId, localAvatar, remoteAvatar);
      if (partner) partner.setAction('shy');
      this._spawnHeartBurst(partner ? partner.x : WORLD_WIDTH / 2, FLOOR_Y - 75, 6);
    }

    if ((a.activity === 'hold_hands' || a.activity === 'slow_dance' || a.activity === 'stargazing') && Math.random() < dt * 2.5) {
      this._spawnFloatingHeart(a.midX || WORLD_WIDTH / 2, FLOOR_Y - 95);
    }

    if (a.age >= a.duration) {
      this.active = null;
      this.rainDrops.length = 0;
      return true; // finished
    }
    return false;
  }

  _spawnFloatingHeart(x, y) {
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push({
      kind: 'heart',
      x: x + (Math.random() - 0.5) * 60,
      y,
      vx: (Math.random() - 0.5) * 24,
      vy: -55 - Math.random() * 30,
      gravity: -10,
      color: '#FF668C',
      size: 16,
      age: 0,
      duration: 1.2
    });
  }

  _spawnHeartBurst(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const ang = (Math.PI * 2 * i) / count;
      const spd = 60 + Math.random() * 80;
      this.particles.push({
        kind: 'heart',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        gravity: 90,
        color: i % 2 === 0 ? '#FF668C' : '#A77BFF',
        size: 15,
        age: 0,
        duration: 1.1
      });
    }
  }

  _spawnFirework(x, y) {
    const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    for (let i = 0; i < 14; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const ang = (Math.PI * 2 * i) / 14;
      const spd = 90 + Math.random() * 110;
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        gravity: 140,
        color,
        size: 4,
        age: 0,
        duration: 0.95
      });
    }
  }

  drawBackground(ctx, view) {
    if (!this.active) return;
    const a = this.active;
    const w = view.width;
    const floorY = view.floorY;

    if (a.activity === 'stargazing') {
      // Deep starry evening sky overlay on wall
      const sky = ctx.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, '#070B1E');
      sky.addColorStop(1, '#1E1B4B');
      ctx.save();
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, floorY);

      // Twinkling stars
      ctx.fillStyle = '#F8FAFC';
      for (const s of this.stars) {
        const r = 1.3 + Math.sin(a.age * 3 + s.phase) * 0.7;
        ctx.beginPath();
        ctx.arc(s.rx * w, s.ry * floorY, Math.max(0.6, r), 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing crescent moon
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(w * 0.8, floorY * 0.22, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0B102B';
      ctx.beginPath();
      ctx.arc(w * 0.8 + 9, floorY * 0.22 - 4, 20, 0, Math.PI * 2);
      ctx.fill();

      // Shooting star
      if (this.shootingStar) {
        const sx = view.mapX(this.shootingStar.x);
        const sy = this.shootingStar.y;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 40, sy - 16);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (a.activity === 'slow_dance') {
      // Soft romantic spotlight
      const cx = view.mapX(a.midX || WORLD_WIDTH / 2);
      ctx.save();
      const spot = ctx.createRadialGradient(cx, floorY - 60, 20, cx, floorY - 60, 170);
      spot.addColorStop(0, 'rgba(255, 102, 140, 0.22)');
      spot.addColorStop(1, 'rgba(255, 102, 140, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, view.height);
      ctx.restore();
    }

    if (a.activity === 'picnic') {
      const cx = view.mapX(a.midX || WORLD_WIDTH / 2);
      ctx.save();
      ctx.fillStyle = '#FFE4E6';
      ctx.strokeStyle = '#FF668C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, floorY + 14, 115, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute luminous picnic snacks
      this._drawGlowingSymbol(ctx, cx - 32, floorY + 18, '🍕', 22, 'rgba(255, 230, 180, 0.4)');
      this._drawGlowingSymbol(ctx, cx, floorY + 10, '🍓', 22, 'rgba(255, 160, 190, 0.4)');
      this._drawGlowingSymbol(ctx, cx + 28, floorY + 18, '🍫', 22, 'rgba(255, 220, 200, 0.4)');
      this._drawGlowingSymbol(ctx, cx + 52, floorY + 10, '🧋', 22, 'rgba(255, 230, 200, 0.4)');
      ctx.restore();
    }
  }

  drawForeground(ctx, localAvatar, remoteAvatar, view) {
    if (this.active) {
      const a = this.active;
      const initiator = this._findAvatar(a.initiatorId, localAvatar, remoteAvatar);
      const partner = this._findAvatar(a.partnerId, localAvatar, remoteAvatar);
      const midX = view.mapX(a.midX || WORLD_WIDTH / 2);
      const floorY = view.floorY;

      if (a.activity === 'hold_hands' && initiator && partner) {
        const x1 = view.mapX(initiator.x);
        const x2 = view.mapX(partner.x);
        ctx.save();
        ctx.strokeStyle = '#FF668C';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, floorY - 36);
        ctx.lineTo(x2, floorY - 36);
        ctx.stroke();
        ctx.restore();
      }

      if ((a.activity === 'give_rose' || a.activity === 'blow_kiss' || a.activity === 'love_letter') && initiator && partner) {
        const t = Math.min(1, a.age / 1.1);
        const x1 = view.mapX(initiator.x);
        const x2 = view.mapX(partner.x);
        const fx = x1 + (x2 - x1) * t;
        const fy = floorY - 58 - Math.sin(t * Math.PI) * 55;
        const icon = a.activity === 'give_rose' ? '🌹' : (a.activity === 'blow_kiss' ? '💋' : '💌');
        this._drawGlowingSymbol(ctx, fx, fy, icon, 30, 'rgba(255, 180, 220, 0.5)');
      }

      if (a.activity === 'umbrella') {
        // Gentle rain
        ctx.save();
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (const d of this.rainDrops) {
          const dx = view.mapX(d.x);
          const dy = view.mapY(d.y);
          ctx.moveTo(dx, dy);
          ctx.lineTo(dx - 3, dy + 12);
        }
        ctx.stroke();

        // Cozy pastel umbrella over both avatars
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(midX, floorY - 36);
        ctx.lineTo(midX, floorY - 142);
        ctx.stroke();

        ctx.fillStyle = '#FF668C';
        ctx.beginPath();
        ctx.arc(midX, floorY - 132, 74, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (a.activity === 'heart_balloon') {
        const bx = midX;
        const by = view.mapY(a.balloonY);
        ctx.save();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx, by + 18);
        ctx.lineTo(bx, by + 68);
        ctx.stroke();

        this._drawGlowingSymbol(ctx, bx, by, '🎈', 40, 'rgba(255, 160, 200, 0.55)');
        this._drawGlowingSymbol(ctx, bx, by - 4, '💖', 32, 'rgba(255, 190, 230, 0.55)');
        ctx.restore();
      }

      if (a.activity === 'proposal' && initiator) {
        const ix = view.mapX(initiator.x);
        this._drawGlowingSymbol(ctx, ix + initiator.facing * 28, floorY - 28, '💍', 28, 'rgba(255, 235, 170, 0.55)');
      }

      if (a.activity === 'giant_heart') {
        const size = a.heartPieces === 0 ? 34 : (a.heartPieces === 1 ? 56 : 82);
        this._drawGlowingSymbol(ctx, view.width / 2, floorY - 120, '💖', size, 'rgba(255, 150, 200, 0.6)');
      }
    }

    // Draw particles (hearts & fireworks)
    for (const pt of this.particles) {
      const px = view.mapX(pt.x);
      const py = view.mapY(pt.y);
      const alpha = Math.max(0, 1 - pt.age / pt.duration);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.kind === 'heart') {
        this._drawGlowingSymbol(ctx, px, py, '💗', pt.size, 'rgba(255, 170, 210, 0.45)');
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(px, py, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawGlowingSymbol(ctx, x, y, symbol, size, glowColor = 'rgba(255, 210, 235, 0.45)') {
    ctx.save();
    const glowR = size * 0.8;
    const glow = ctx.createRadialGradient(x, y - size * 0.3, 2, x, y - size * 0.3, glowR);
    glow.addColorStop(0, glowColor);
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - size * 0.3, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = 'rgba(255, 245, 255, 0.92)';
    ctx.shadowBlur = 14;
    ctx.font = `${size}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(symbol, x, y);
    ctx.restore();
  }
}

