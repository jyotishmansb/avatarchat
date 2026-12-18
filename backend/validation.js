export const WORLD_BOUNDS = {
  MIN_X: 48,
  MAX_X: 912,
  MIN_Y: 140,
  MAX_Y: 445
};

export const ALLOWED_ACTIONS = new Set([
  'hug', 'kiss', 'cuddle', 'wave', 'dance', 'laugh', 'cry',
  'punch', 'kick', 'fall',
  'party', 'shy', 'sleep', 'shock', 'angry'
]);

export const ALLOWED_THROWABLES = new Set([
  'pillow', 'ball', 'tomato', 'paper', 'balloon', 'banana', 'bomb'
]);

export const ALLOWED_EMOJI_REACTIONS = new Set([
  'laugh', 'hug', 'cry', 'cool', 'wave',
  'angry', 'adore', 'think', 'fire', 'party'
]);

export const ROMANTIC_ACTIVITIES = new Set([
  'hold_hands', 'give_rose', 'slow_dance', 'stargazing', 'umbrella',
  'heart_balloon', 'picnic', 'blow_kiss', 'cuddle', 'proposal',
  'love_letter', 'giant_heart', 'fireworks', 'matching_hearts'
]);

export const SCENE_IDS = new Set([
  'default', 'bedroom', 'beach', 'rooftop', 'arcade',
  'camping', 'cafe', 'snow', 'underwater', 'stargazing'
]);

const BLOCKED_WORDS = [
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'slut', 'whore', 'nigger', 'faggot', 'retard'
];
const FILTER_REGEX = new RegExp(`\\b(${BLOCKED_WORDS.join('|')})\\b`, 'gi');

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function validateMovePayload(payload) {
  if (!payload || typeof payload !== 'object') return null;
  const x = Number(payload.x);
  const y = Number(payload.y);
  const facing = payload.facing === -1 ? -1 : 1;

  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;

  return {
    x: Math.round(clamp(x, WORLD_BOUNDS.MIN_X, WORLD_BOUNDS.MAX_X) * 10) / 10,
    y: Math.round(clamp(y, WORLD_BOUNDS.MIN_Y, WORLD_BOUNDS.MAX_Y) * 10) / 10,
    facing
  };
}

export function sanitizeChatMessage(rawText) {
  if (typeof rawText !== 'string') return null;
  const trimmed = rawText.trim().slice(0, 150);
  if (!trimmed) return null;
  return trimmed.replace(FILTER_REGEX, (match) => '*'.repeat(match.length));
}

export function checkRateLimit(timestamps, nowMs, maxCount, windowMs) {
  while (timestamps.length > 0 && nowMs - timestamps[0] > windowMs) {
    timestamps.shift();
  }
  if (timestamps.length >= maxCount) {
    return false;
  }
  timestamps.push(nowMs);
  return true;
}

