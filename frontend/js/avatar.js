import { FLOOR_Y, WORLD_WIDTH } from './canvas.js';
import { ACTION_DURATIONS, computePose } from './animations.js';

export const PLAYER_MIN_X = 48;
export const PLAYER_MAX_X = WORLD_WIDTH - 48;
export const MOVE_SPEED = 270;
export const JUMP_VELOCITY = -670;
export const GRAVITY = 1950;

export class BlobAvatar {
  constructor({ id, color, x, isLocal = false }) {
    this.id = id;
    this.color = color || '#8ecae6';
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = isLocal ? 1 : -1;
    this.isLocal = isLocal;

    // Remote interpolation targets
    this.targetX = x;
    this.targetY = FLOOR_Y;

    this.isMoving = false;
    this.isJumping = false;

    this.action = null;
    this.actionTime = 0;
    this.actionQueue = [];
    this.heldItem = null;
    this.opacity = 1;
  }

  setAction(actionName, heldItem = null) {
    this.actionQueue.length = 0;
    this.action = actionName;
    this.actionTime = 0;
    this.heldItem = heldItem;
  }

  queueActions(actions) {
    if (!Array.isArray(actions) || actions.length === 0) return;
    this.action = actions[0];
    this.actionTime = 0;
    this.heldItem = null;
    this.actionQueue = actions.slice(1);
  }

  updateLocal(dt, input) {
    let dx = 0;
    if (input.left) dx -= 1;
    if (input.right) dx += 1;

    this.isMoving = dx !== 0;

    if (dx !== 0) {
      const nextFacing = dx > 0 ? 1 : -1;
      if (nextFacing !== this.facing && !this.action) {
        this.setAction('turn');
      }
      this.facing = nextFacing;
      this.x = Math.max(PLAYER_MIN_X, Math.min(PLAYER_MAX_X, this.x + dx * MOVE_SPEED * dt));
    }

    if (Math.abs(this.vx) > 1) {
      this.x = Math.max(PLAYER_MIN_X, Math.min(PLAYER_MAX_X, this.x + this.vx * dt));
      this.vx *= Math.max(0, 1 - dt * 10);
    } else {
      this.vx = 0;
    }

    if (input.jump && !this.isJumping) {
      this.vy = JUMP_VELOCITY;
      this.isJumping = true;
    }

    this._stepPhysics(dt);
    this._stepAction(dt);
  }

  updateRemote(dt) {
    const prevX = this.x;
    const lerpFactor = Math.min(1, dt * 14);
    this.x += (this.targetX - this.x) * lerpFactor;
    this.y += (this.targetY - this.y) * lerpFactor;
    this.isJumping = this.y < FLOOR_Y - 2;
    this.isMoving = Math.abs(this.targetX - prevX) > 0.6;
    this._stepAction(dt);
  }

  resolveCollisionWith(other, prevY) {
    if (!other) return;
    // Allow close overlap during coordinated cuddle
    if (this.action === 'cuddle' || other.action === 'cuddle') return;

    const minSepX = 62;
    const bodyHeight = 76;
    const dx = this.x - other.x;
    const absDx = Math.abs(dx);
    const dy = this.y - other.y;

    if (absDx >= minSepX || Math.abs(dy) >= bodyHeight) return;

    // Head-bonk bounce if landing on top of the other avatar
    if (this.vy > 0 && prevY <= other.y - 62 && absDx < 48) {
      this.y = other.y - 76;
      this.vy = -420;
      this.isJumping = true;
      this.vx = (dx >= 0 ? 1 : -1) * 140;
      return;
    }

    // Side-to-side push-out + bouncy knockback
    const dir = dx >= 0 ? 1 : -1;
    const targetX = other.x + dir * minSepX;
    this.x = Math.max(PLAYER_MIN_X, Math.min(PLAYER_MAX_X, targetX));
    this.vx = dir * 170;
  }

  _stepPhysics(dt) {
    if (this.isJumping || this.y < FLOOR_Y) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
        this.isJumping = false;
      }
    }
  }

  _stepAction(dt) {
    if (!this.action) return;
    this.actionTime += dt;
    const dur = ACTION_DURATIONS[this.action] || 0.6;
    if (this.actionTime >= dur) {
      const finished = this.action;
      this.action = null;
      this.actionTime = 0;
      this.heldItem = null;
      if (finished === 'fall') {
        this.setAction('getup');
      } else if (this.actionQueue.length > 0) {
        this.action = this.actionQueue.shift();
      }
    }
  }

  draw(ctx, nowSec, view = null) {
    const pose = computePose(this, nowSec);
    const drawX = view ? view.mapX(this.x) : this.x;
    const drawY = view ? view.mapY(this.y) : this.y;
    const floorY = view ? view.floorY : FLOOR_Y;

    ctx.save();
    if (this.opacity < 1) {
      ctx.globalAlpha = Math.max(0, this.opacity);
    }

    // Shadow on the floor
    const heightAboveFloor = Math.max(0, FLOOR_Y - this.y);
    const shadowScale = Math.max(0.45, 1 - heightAboveFloor / 260);
    ctx.save();
    ctx.fillStyle = 'rgba(42, 40, 51, 0.16)';
    ctx.beginPath();
    ctx.ellipse(drawX, floorY + 4, 34 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const AVATAR_SCALE = 1.22;
    ctx.save();
    ctx.translate(drawX + pose.slideX * this.facing, drawY + pose.bobY);
    ctx.scale(this.facing * AVATAR_SCALE, AVATAR_SCALE);
    ctx.rotate(pose.tilt);
    ctx.scale(pose.squashX, pose.squashY);

    // Back arm
    this._drawArm(ctx, -19, -38, pose.armBackAngle, darkenColor(this.color, 0.1));

    // Legs
    this._drawLegs(ctx, pose.legPhase, pose.kickLeg);

    // Rounded gender-neutral blob body
    this._drawBlobBody(ctx);

    // Facial features (eyes & mouth)
    this._drawFace(ctx, pose.expression);

    // Front arm (+ optional toy gun or held item)
    this._drawArm(ctx, 19, -38, pose.armFrontAngle, this.color, pose.showToyGun, this.heldItem);

    ctx.restore();

    // Floating status FX (heart / kiss / cuddle / stars / tears / custom icon)
    if (pose.showAdore) {
      this._drawFloatingEmoji(ctx, drawX - 24, drawY - 102, '💗', nowSec, 18);
      this._drawFloatingEmoji(ctx, drawX + 24, drawY - 96, '💕', nowSec + 0.5, 18);
      this._drawFloatingEmoji(ctx, drawX, drawY - 122, '💖', nowSec + 1.0, 22);
    } else if (pose.showFire) {
      this._drawFloatingEmoji(ctx, drawX - 28, drawY - 38, '🔥', nowSec, 24);
      this._drawFloatingEmoji(ctx, drawX + 28, drawY - 42, '🔥', nowSec + 0.4, 24);
      this._drawFloatingEmoji(ctx, drawX, drawY - 112, '🔥', nowSec + 0.8, 26);
    } else if (pose.floatingIcon) {
      const size = pose.anim === 'sleep' ? 34 : (pose.anim === 'shy' ? 28 : 20);
      this._drawFloatingEmoji(ctx, drawX, drawY - 114, pose.floatingIcon, nowSec, size);
    } else if (pose.showHeart) {
      this._drawFloatingEmoji(ctx, drawX, drawY - 114, '💗', nowSec);
    } else if (pose.showKiss) {
      this._drawFloatingEmoji(ctx, drawX + this.facing * 12, drawY - 112, '💋', nowSec);
    } else if (pose.showCuddle) {
      this._drawFloatingEmoji(ctx, drawX, drawY - 108, '💕', nowSec);
    } else if (pose.showStars) {
      this._drawFloatingEmoji(ctx, drawX, drawY - 110, '💫', nowSec);
    } else if (pose.showSweat) {
      this._drawFloatingEmoji(ctx, drawX + this.facing * 16, drawY - 84, '💧', nowSec);
    }
    ctx.restore();
  }

  _drawBlobBody(ctx) {
    ctx.fillStyle = this.color;
    ctx.strokeStyle = 'rgba(41, 51, 74, 0.25)';
    ctx.lineWidth = 2.8;

    ctx.beginPath();
    ctx.moveTo(-26, -16);
    ctx.bezierCurveTo(-28, -56, -20, -76, 0, -76);
    ctx.bezierCurveTo(20, -76, 28, -56, 26, -16);
    ctx.bezierCurveTo(25, -4, 14, -2, 0, -2);
    ctx.bezierCurveTo(-14, -2, -25, -4, -26, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-9, -56, 7, 11, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawLegs(ctx, legPhase, kickLeg) {
    ctx.lineCap = 'round';
    ctx.lineWidth = 11;
    ctx.strokeStyle = darkenColor(this.color, 0.12);

    // Back leg
    ctx.beginPath();
    ctx.moveTo(-11, -12);
    ctx.lineTo(-14 - legPhase * 12, 0);
    ctx.stroke();

    // Front leg (supports kick)
    ctx.beginPath();
    ctx.moveTo(11, -12);
    if (kickLeg > 0.05) {
      ctx.lineTo(11 + kickLeg * 34, -16 * kickLeg);
    } else {
      ctx.lineTo(14 + legPhase * 12, 0);
    }
    ctx.stroke();
  }

  _drawArm(ctx, ox, oy, angle, color, showToyGun = false, heldItem = null) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(24, 10);
    ctx.stroke();

    if (showToyGun) {
      // Cute colorful toy blaster
      ctx.fillStyle = '#FF668C';
      ctx.fillRect(20, 2, 20, 10);
      ctx.fillStyle = '#FFD447';
      ctx.fillRect(38, 4, 5, 6);
      ctx.fillStyle = '#477BFF';
      ctx.fillRect(21, 11, 6, 8);
    } else if (heldItem) {
      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.arc(26, 10, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawFace(ctx, expression) {
    // Eyes positioned slightly forward in facing direction
    const eyeY = -46;
    ctx.fillStyle = '#29334A';
    ctx.strokeStyle = '#29334A';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';

    if (expression === 'happy' || expression === 'sleep') {
      // Happy curved eyes ^ ^ (or relaxed closed eyes for sleep)
      ctx.beginPath();
      ctx.arc(0, eyeY + 2, 4, expression === 'sleep' ? 0 : Math.PI, expression === 'sleep' ? Math.PI : 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(14, eyeY + 2, 4, expression === 'sleep' ? 0 : Math.PI, expression === 'sleep' ? Math.PI : 0);
      ctx.stroke();
    } else if (expression === 'shock') {
      // Wide surprised eyes O O
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, eyeY, 5.2, 0, Math.PI * 2);
      ctx.arc(14, eyeY, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#29334A';
      ctx.beginPath();
      ctx.arc(0, eyeY, 2.2, 0, Math.PI * 2);
      ctx.arc(14, eyeY, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (expression === 'cool') {
      // Sleek dark sunglasses
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-7, eyeY - 5, 13, 9);
      ctx.fillRect(8, eyeY - 5, 13, 9);
      ctx.fillRect(5, eyeY - 3, 4, 2.5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(-5, eyeY - 3, 4, 2);
      ctx.fillRect(10, eyeY - 3, 4, 2);
    } else if (expression === 'angry') {
      // Dot eyes + furrowed angry brows
      ctx.beginPath();
      ctx.arc(0, eyeY + 1, 3.2, 0, Math.PI * 2);
      ctx.arc(14, eyeY + 1, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4, eyeY - 6);
      ctx.lineTo(4, eyeY - 2);
      ctx.moveTo(18, eyeY - 6);
      ctx.lineTo(10, eyeY - 2);
      ctx.stroke();
    } else if (expression === 'ouch') {
      // > < eyes
      ctx.beginPath();
      ctx.moveTo(-3, eyeY - 3);
      ctx.lineTo(3, eyeY);
      ctx.lineTo(-3, eyeY + 3);
      ctx.moveTo(17, eyeY - 3);
      ctx.lineTo(11, eyeY);
      ctx.lineTo(17, eyeY + 3);
      ctx.stroke();
    } else {
      // Cute dot eyes
      ctx.beginPath();
      ctx.arc(0, eyeY, 3.2, 0, Math.PI * 2);
      ctx.arc(14, eyeY, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pink blush cheeks for shy expression
    if (expression === 'shy') {
      ctx.fillStyle = 'rgba(255, 102, 140, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-6, eyeY + 7, 5, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(20, eyeY + 7, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Minimal mouth
    ctx.beginPath();
    if (expression === 'happy' || expression === 'cool') {
      ctx.arc(7, eyeY + 9, 5, 0, Math.PI);
    } else if (expression === 'sad' || expression === 'angry') {
      ctx.arc(7, eyeY + 14, 4.5, Math.PI, 0);
    } else if (expression === 'ouch' || expression === 'shock' || expression === 'sleep') {
      ctx.arc(7, eyeY + 11, expression === 'shock' ? 4.2 : 3.2, 0, Math.PI * 2);
    } else {
      ctx.moveTo(4, eyeY + 10);
      ctx.quadraticCurveTo(7, eyeY + 12, 10, eyeY + 10);
    }
    ctx.stroke();
  }

  _drawFloatingEmoji(ctx, x, y, symbol, nowSec, size = 20) {
    const fy = y + Math.sin(nowSec * 6) * 4;
    ctx.save();
    // Soft bright halo so symbols pop against the dark room
    const glowR = size * 0.75;
    const glow = ctx.createRadialGradient(x, fy - size * 0.3, 2, x, fy - size * 0.3, glowR);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, fy - size * 0.3, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = 'rgba(255, 245, 255, 0.85)';
    ctx.shadowBlur = 12;
    ctx.font = `${size}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(symbol, x, fy);
    ctx.restore();
  }
}

function darkenColor(hex, amount) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.floor(((num >> 16) & 255) * (1 - amount)));
  const g = Math.max(0, Math.floor(((num >> 8) & 255) * (1 - amount)));
  const b = Math.max(0, Math.floor((num & 255) * (1 - amount)));
  return `rgb(${r}, ${g}, ${b})`;
}

