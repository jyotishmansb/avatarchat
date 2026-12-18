import { WORLD_WIDTH, FLOOR_Y } from './canvas.js';

const MAX_ACTIVE = 10;
const MAX_PARTICLES = 60;
const THROW_GRAVITY = 880;
const CONFETTI_COLORS = ['#FF668C', '#FFD447', '#34D399', '#398BFF', '#A77BFF', '#FF963D'];

const ITEM_EMOJI = {
  pillow: '🛏️',
  ball: '⚽',
  tomato: '🍅',
  paper: '📄',
  balloon: '🎈',
  banana: '🍌',
  bomb: '💣'
};

export class ProjectileManager {
  constructor() {
    this.items = [];
    this.impacts = [];
    this.particles = [];
  }

  clear() {
    this.items.length = 0;
    this.impacts.length = 0;
    this.particles.length = 0;
  }

  spawnConfetti(x, y) {
    for (let i = 0; i < 18; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 120 + Math.random() * 210;
      this.particles.push({
        kind: 'confetti',
        x,
        y: y - 55,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 5 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        age: 0,
        duration: 0.95
      });
    }
  }

  _spawnFeathers(x, y) {
    for (let i = 0; i < 10; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 120;
      this.particles.push({
        kind: 'feather',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 70,
        color: '#F8FAFC',
        size: 6 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        age: 0,
        duration: 0.85
      });
    }
  }

  spawnShot({ ownerId, x, y, vx, vy, color }) {
    if (this.items.length >= MAX_ACTIVE) this.items.shift();
    this.items.push({
      kind: 'shot',
      ownerId,
      x,
      y,
      vx,
      vy: vy || 0,
      color: color || '#ff7b6b',
      angle: 0,
      rotSpeed: 0,
      radius: 9
    });
  }

  spawnThrowable({ ownerId, item, x, y, vx, vy }) {
    if (this.items.length >= MAX_ACTIVE) this.items.shift();
    this.items.push({
      kind: 'throw',
      item,
      ownerId,
      x,
      y,
      vx,
      vy,
      angle: 0,
      rotSpeed: vx >= 0 ? 7 : -7,
      radius: 15
    });
  }

  update(dt, avatars) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.kind === 'throw') {
        p.vy += THROW_GRAVITY * dt;
        p.angle += p.rotSpeed * dt;
      }

      // Check collision with non-owner avatar
      let hit = false;
      for (const av of avatars) {
        if (!av || av.id === p.ownerId) continue;

        const dx = Math.abs(p.x - av.x);
        const dy = p.y - (av.y - 46);
        if (dx < 32 + p.radius && Math.abs(dy) < 46) {
          hit = true;
          this._spawnImpact(p.x, p.y, p.item === 'bomb' ? '#FF963D' : (p.kind === 'shot' ? p.color : '#ffd166'), p.item);
          if (p.item === 'banana' || p.item === 'bomb') {
            av.setAction('fall');
          } else {
            av.setAction('hit');
          }
          break;
        }
      }

      if (hit) {
        this.items.splice(i, 1);
        continue;
      }

      // Floor hit for throwables or out of bounds
      if (p.y >= FLOOR_Y) {
        this._spawnImpact(p.x, FLOOR_Y - 4, p.item === 'bomb' ? '#FF963D' : '#ffd166', p.item);
        if (p.item === 'bomb') {
          for (const av of avatars) {
            if (!av || av.id === p.ownerId) continue;
            if (Math.abs(p.x - av.x) < 95) {
              av.setAction('fall');
            }
          }
        }
        this.items.splice(i, 1);
      } else if (p.x < -30 || p.x > WORLD_WIDTH + 30) {
        this.items.splice(i, 1);
      }
    }

    // Update impact rings
    for (let i = this.impacts.length - 1; i >= 0; i--) {
      const imp = this.impacts[i];
      imp.age += dt;
      if (imp.age >= imp.duration) {
        this.impacts.splice(i, 1);
      }
    }

    // Update confetti & pillow feather particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      if (pt.age >= pt.duration) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.kind === 'feather' ? 160 : 420) * dt;
      pt.vx *= Math.max(0, 1 - dt * (pt.kind === 'feather' ? 2.5 : 0.8));
      pt.rot += dt * 5;
    }
  }

  _spawnImpact(x, y, color, item = null) {
    if (item === 'pillow') {
      this._spawnFeathers(x, y);
    }
    this.impacts.push({
      x,
      y,
      color,
      item,
      age: 0,
      duration: 0.35
    });
  }

  draw(ctx, view = null) {
    for (const p of this.items) {
      const px = view ? view.mapX(p.x) : p.x;
      const py = view ? view.mapY(p.y) : p.y;
      ctx.save();
      ctx.translate(px, py);
      if (p.kind === 'shot') {
        // Colorful projectile trail (3 fading dots behind the orb)
        const dir = p.vx >= 0 ? -1 : 1;
        for (let t = 1; t <= 3; t++) {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = 0.45 - t * 0.12;
          ctx.beginPath();
          ctx.arc(dir * t * 11, 0, Math.max(2, p.radius - t * 2), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Colorful cartoon projectile
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-2, -2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(p.angle);
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ITEM_EMOJI[p.item] || '🎈', 0, 0);
      }
      ctx.restore();
    }

    for (const imp of this.impacts) {
      const ix = view ? view.mapX(imp.x) : imp.x;
      const iy = view ? view.mapY(imp.y) : imp.y;
      const progress = imp.age / imp.duration;
      const alpha = 1 - progress;
      const isBomb = imp.item === 'bomb';
      const radius = (isBomb ? 18 : 10) + progress * (isBomb ? 46 : 26);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = imp.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ix, iy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Little star burst particles on impact
      for (let a = 0; a < 5; a++) {
        const ang = (Math.PI * 2 * a) / 5 - Math.PI / 2;
        const dist = radius * 1.1;
        const sx = ix + Math.cos(ang) * dist;
        const sy = iy + Math.sin(ang) * dist;
        ctx.fillStyle = a % 2 === 0 ? '#FFD447' : imp.color;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5 * (1 - progress * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw confetti & pillow feathers
    for (const pt of this.particles) {
      const px = view ? view.mapX(pt.x) : pt.x;
      const py = view ? view.mapY(pt.y) : pt.y;
      const alpha = Math.max(0, 1 - pt.age / pt.duration);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(px, py);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      if (pt.kind === 'feather') {
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.65);
      }
      ctx.restore();
    }
  }
}

