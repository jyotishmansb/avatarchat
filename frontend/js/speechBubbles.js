import { WORLD_WIDTH } from './canvas.js';
import { roundRect } from './room.js';

const BUBBLE_TTL = 6.0; // seconds (5-7s requirement)
const MAX_BUBBLE_WIDTH = 220;
const PADDING_X = 12;
const PADDING_Y = 8;
const LINE_HEIGHT = 18;

export class SpeechBubbleManager {
  constructor() {
    this.bubbles = new Map(); // ownerId -> { text, age, ttl }
    this.typing = new Map();  // ownerId -> { age, ttl }
  }

  clear() {
    this.bubbles.clear();
    this.typing.clear();
  }

  setTyping(ownerId, isTyping) {
    if (isTyping) {
      this.typing.set(ownerId, { age: 0, ttl: 3.5 });
    } else {
      this.typing.delete(ownerId);
    }
  }

  addMessage(ownerId, text) {
    this.typing.delete(ownerId);
    this.bubbles.set(ownerId, {
      text: String(text).slice(0, 150),
      age: 0,
      ttl: BUBBLE_TTL
    });
  }

  update(dt) {
    for (const [ownerId, bubble] of this.bubbles.entries()) {
      bubble.age += dt;
      if (bubble.age >= bubble.ttl) {
        this.bubbles.delete(ownerId);
      }
    }
    for (const [ownerId, state] of this.typing.entries()) {
      state.age += dt;
      if (state.age >= state.ttl) {
        this.typing.delete(ownerId);
      }
    }
  }

  draw(ctx, avatars, view = null) {
    const boxes = [];
    const viewW = view ? view.width : WORLD_WIDTH;
    const isPortrait = Boolean(view?.isPortrait);

    const fontSize = isPortrait ? 18 : 14;
    const maxBubbleW = isPortrait ? 240 : MAX_BUBBLE_WIDTH;
    const padX = isPortrait ? 14 : PADDING_X;
    const padY = isPortrait ? 10 : PADDING_Y;
    const lineH = isPortrait ? 23 : LINE_HEIGHT;

    for (const av of avatars) {
      if (!av) continue;
      const bubble = this.bubbles.get(av.id);
      if (!bubble) continue;

      const avX = view ? view.mapX(av.x) : av.x;
      const avY = view ? view.mapY(av.y) : av.y;

      ctx.save();
      ctx.font = `600 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
      const lines = wrapText(ctx, bubble.text, maxBubbleW - padX * 2);
      const textWidth = Math.max(...lines.map((l) => ctx.measureText(l).width), 34);
      const boxW = Math.min(maxBubbleW, Math.ceil(textWidth + padX * 2));
      const boxH = lines.length * lineH + padY * 2;

      // Clamp horizontally inside canvas
      const halfW = boxW / 2;
      const centerX = Math.max(12 + halfW, Math.min(viewW - 12 - halfW, avX));
      let boxX = centerX - halfW;
      let boxY = avY - 118 - boxH;

      // Avoid overlapping with another active bubble
      for (const prev of boxes) {
        const overlapX = boxX < prev.x + prev.w + 8 && boxX + boxW + 8 > prev.x;
        const overlapY = boxY < prev.y + prev.h + 8 && boxY + boxH + 8 > prev.y;
        if (overlapX && overlapY) {
          boxY = prev.y - boxH - 12;
        }
      }
      boxY = Math.max(10, boxY);

      boxes.push({ x: boxX, y: boxY, w: boxW, h: boxH });

      // Smooth fade in / fade out
      let alpha = 1;
      let scale = 1;
      if (bubble.age < 0.16) {
        const t = bubble.age / 0.16;
        alpha = t;
        scale = 0.85 + 0.15 * t;
      } else if (bubble.age > bubble.ttl - 0.5) {
        alpha = Math.max(0, (bubble.ttl - bubble.age) / 0.5);
      }

      const pointerX = Math.max(boxX + 14, Math.min(boxX + boxW - 14, avX));

      ctx.globalAlpha = alpha;
      ctx.translate(centerX, boxY + boxH);
      ctx.scale(scale, scale);
      ctx.translate(-centerX, -(boxY + boxH));

      // Subtle shadow
      ctx.shadowColor = 'rgba(42, 40, 51, 0.14)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;

      ctx.fillStyle = '#ffffff';
      roundRect(ctx, boxX, boxY, boxW, boxH, 12);
      ctx.fill();

      // Pointer triangle
      ctx.beginPath();
      ctx.moveTo(pointerX - 7, boxY + boxH - 1);
      ctx.lineTo(pointerX + 7, boxY + boxH - 1);
      ctx.lineTo(pointerX, boxY + boxH + 9);
      ctx.closePath();
      ctx.fill();

      // Reset shadow for crisp text
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#2a2833';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';

      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], boxX + padX, boxY + padY + i * lineH);
      }

      ctx.restore();
    }

    // Draw thinking/typing bubble for avatars typing without an active message bubble
    for (const av of avatars) {
      if (!av || this.bubbles.has(av.id)) continue;
      const tState = this.typing.get(av.id);
      if (!tState) continue;

      const avX = view ? view.mapX(av.x) : av.x;
      const avY = view ? view.mapY(av.y) : av.y;
      const bw = isPortrait ? 66 : 56;
      const bh = isPortrait ? 34 : 28;
      const cx = Math.max(12 + bw / 2, Math.min(viewW - 12 - bw / 2, avX));
      const bx = cx - bw / 2;
      const by = Math.max(10, avY - 124 - bh);

      ctx.save();
      ctx.shadowColor = 'rgba(42, 40, 51, 0.18)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, bx, by, bw, bh, bh / 2);
      ctx.fill();

      // Two trailing thought circles
      ctx.beginPath();
      ctx.arc(cx - 4, by + bh + 6, 4.5, 0, Math.PI * 2);
      ctx.arc(cx - 8, by + bh + 14, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // 3 animated thinking dots
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#477BFF';
      for (let d = 0; d < 3; d++) {
        const bounce = Math.sin(tState.age * 7 - d * 1.1) * 2.5;
        ctx.beginPath();
        ctx.arc(cx - 12 + d * 12, by + bh / 2 + bounce, isPortrait ? 3.5 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Break ultra-long words cleanly
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

