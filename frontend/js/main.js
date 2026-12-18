import { GameCanvas, FLOOR_Y } from './canvas.js';
import { drawRoom, SCENE_META } from './room.js';
import { BlobAvatar } from './avatar.js';
import { Controls } from './controls.js';
import { ProjectileManager } from './projectiles.js';
import { SpeechBubbleManager } from './speechBubbles.js';
import { ChatController, extractEmojiReactions } from './chat.js';
import { UIManager } from './ui.js';
import { MultiplayerClient } from './multiplayer.js';
import { MatchmakingController } from './matchmaking.js';
import { RomanticManager, ACTIVITY_LABELS } from './romantic.js';
import { MiniGameController } from './games.js';

const MOVE_SYNC_INTERVAL_MS = 100; // 10 updates/sec only while moving

const ui = new UIManager();
const controls = new Controls();
const projectiles = new ProjectileManager();
const bubbles = new SpeechBubbleManager();
const romantic = new RomanticManager();

const canvasEl = document.getElementById('game-canvas');
const stageWrapper = document.getElementById('stage-wrapper');
const gameCanvas = new GameCanvas(canvasEl, stageWrapper);

let localAvatar = null;
let remoteAvatar = null;
let leavingAvatar = null;
let leavingTimer = 0;
let roomActive = false;
let currentScene = 'default';
let romanticInvitesDisabled = false;

let lastSyncAt = 0;
let lastSentX = null;
let lastSentY = null;
let lastSentFacing = null;

const romanticPanel = document.getElementById('romantic-panel');
const invitePopup = document.getElementById('romantic-invite-popup');
const inviteText = document.getElementById('romantic-invite-text');
const romanticActionBar = document.getElementById('romantic-action-bar');
const btnRomanticStep = document.getElementById('btn-romantic-step');
const letterModal = document.getElementById('letter-modal');
const letterTitle = document.getElementById('letter-title');
const letterSubtitle = document.getElementById('letter-subtitle');
const letterTextarea = document.getElementById('letter-textarea');
const letterReadBox = document.getElementById('letter-read-box');
const btnLetterSend = document.getElementById('btn-letter-send');
const scenePanel = document.getElementById('scene-panel');
const sceneInvitePopup = document.getElementById('scene-invite-popup');
const sceneInviteText = document.getElementById('scene-invite-text');

function setActiveScene(sceneId) {
  currentScene = SCENE_META[sceneId] ? sceneId : 'default';
  document.querySelectorAll('.scene-card[data-scene]').forEach((card) => {
    card.classList.toggle('active', card.dataset.scene === currentScene);
  });
}

function hideRomanticOverlays() {
  romanticPanel.classList.add('hidden');
  invitePopup.classList.add('hidden');
  romanticActionBar.classList.add('hidden');
  letterModal.classList.add('hidden');
  scenePanel.classList.add('hidden');
  sceneInvitePopup.classList.add('hidden');
}

function resetRoomState() {
  roomActive = false;
  localAvatar = null;
  remoteAvatar = null;
  leavingAvatar = null;
  leavingTimer = 0;
  setActiveScene('default');
  projectiles.clear();
  bubbles.clear();
  romantic.clear();
  games?.reset();
  chat.reset();
  hideRomanticOverlays();
}

const mp = new MultiplayerClient({
  onOnlineCount: (count) => ui.setOnlineCount(count),

  onMatchmakingStarted: () => {
    ui.showView('waiting');
  },

  onMatchFound: (data) => {
    resetRoomState();
    localAvatar = new BlobAvatar({
      id: data.you.id,
      color: data.you.color,
      x: data.you.x,
      isLocal: true
    });
    localAvatar.facing = data.you.facing;

    remoteAvatar = new BlobAvatar({
      id: data.stranger.id,
      color: data.stranger.color,
      x: data.stranger.x,
      isLocal: false
    });
    remoteAvatar.facing = data.stranger.facing;

    lastSentX = localAvatar.x;
    lastSentY = localAvatar.y;
    lastSentFacing = localAvatar.facing;
    roomActive = true;

    ui.showView('room');
    ui.setRoomStatus('Matched');
    gameCanvas.resize();
    ui.showToast('Connected! Say hello 👋');
  },

  onPlayerMoved: (data) => {
    if (!remoteAvatar || data.id !== remoteAvatar.id) return;
    remoteAvatar.targetX = data.x;
    remoteAvatar.targetY = data.y;
    remoteAvatar.facing = data.facing;
  },

  onPlayerAction: (data) => {
    if (!remoteAvatar || data.id !== remoteAvatar.id) return;
    remoteAvatar.setAction(data.action);
    if (data.action === 'party') {
      projectiles.spawnConfetti(remoteAvatar.x, remoteAvatar.y);
    }
    applyCoordinatedReaction(remoteAvatar, localAvatar, data.action);
  },

  onPlayerShot: (data) => {
    if (!roomActive) return;
    const shooter = data.id === localAvatar?.id ? localAvatar : remoteAvatar;
    if (shooter) shooter.setAction('shoot');
    projectiles.spawnShot({
      ownerId: data.id,
      x: data.x,
      y: data.y,
      vx: data.vx,
      vy: data.vy,
      color: data.color
    });
  },

  onPlayerThrew: (data) => {
    if (!roomActive) return;
    const thrower = data.id === localAvatar?.id ? localAvatar : remoteAvatar;
    if (thrower) thrower.setAction('throw', data.item);
    projectiles.spawnThrowable({
      ownerId: data.id,
      item: data.item,
      x: data.x,
      y: data.y,
      vx: data.vx,
      vy: data.vy
    });
  },

  onChatMessage: (data) => {
    if (!remoteAvatar || data.id !== remoteAvatar.id) return;
    bubbles.addMessage(remoteAvatar.id, data.text);
  },

  onEmojiReaction: (data) => {
    if (!remoteAvatar || data.id !== remoteAvatar.id) return;
    if (Array.isArray(data.reactions) && data.reactions.length > 0) {
      remoteAvatar.queueActions(data.reactions);
    }
  },

  onPartnerTyping: (data) => {
    if (!remoteAvatar || data.id !== remoteAvatar.id) return;
    bubbles.setTyping(remoteAvatar.id, data.isTyping);
  },

  onChatRateLimited: () => {
    ui.showToast('Slow down a little — message rate limit reached.');
  },

  onActionBlocked: (data) => {
    ui.showToast(data?.reason || 'Action blocked.');
  },

  onPartnerRomanticSetting: (data) => {
    ui.showToast(data?.disabled ? 'Stranger turned off romantic invites.' : 'Stranger turned on romantic invites.');
  },

  onRomanticInvite: (data) => {
    if (!roomActive) return;
    const label = ACTIVITY_LABELS[data.activity] || data.activity;
    inviteText.textContent = data.activity === 'proposal'
      ? '💍 Will you be my virtual date?'
      : `Stranger invites you: ${label}`;
    invitePopup.classList.remove('hidden');
  },

  onRomanticStart: (data) => {
    if (!roomActive) return;
    invitePopup.classList.add('hidden');
    romantic.start(data, localAvatar, remoteAvatar);

    // Show cooperative step button for interactive scenes
    if (data.activity === 'heart_balloon') {
      btnRomanticStep.textContent = '🎈 Release Balloon';
      btnRomanticStep.classList.remove('hidden');
      romanticActionBar.classList.remove('hidden');
    } else if (data.activity === 'giant_heart') {
      btnRomanticStep.textContent = '💖 Add Heart Piece';
      btnRomanticStep.classList.remove('hidden');
      romanticActionBar.classList.remove('hidden');
    } else if (data.activity === 'matching_hearts') {
      btnRomanticStep.textContent = '💞 Press Heart Now!';
      btnRomanticStep.classList.remove('hidden');
      romanticActionBar.classList.remove('hidden');
    } else if (data.activity === 'stargazing' || data.activity === 'umbrella' || data.activity === 'picnic') {
      btnRomanticStep.classList.add('hidden');
      romanticActionBar.classList.remove('hidden');
    } else {
      romanticActionBar.classList.add('hidden');
    }

    if (data.activity === 'love_letter' && data.text && data.partnerId === localAvatar?.id) {
      setTimeout(() => {
        if (!roomActive) return;
        letterTitle.textContent = '💌 You received a Love Letter!';
        letterSubtitle.textContent = 'Anonymous note from your stranger:';
        letterTextarea.classList.add('hidden');
        btnLetterSend.classList.add('hidden');
        letterReadBox.textContent = data.text;
        letterReadBox.classList.remove('hidden');
        letterModal.classList.remove('hidden');
      }, 1100);
    }
  },

  onRomanticDeclined: (data) => {
    if (!roomActive) return;
    if (data?.activity === 'proposal' && localAvatar) {
      localAvatar.setAction('shy');
    }
    ui.showToast('Stranger politely declined.');
  },

  onRomanticStep: (data) => {
    if (!roomActive) return;
    romantic.handleStep(data, localAvatar, remoteAvatar);
  },

  onRomanticStopped: () => {
    romantic.clear();
    romanticActionBar.classList.add('hidden');
  },

  onRomanticNotice: (data) => {
    ui.showToast(data?.message || 'Romantic invite unavailable.');
  },

  onGameInvitation: (data) => games?.onInvitation(data),
  onGameDeclined: (data) => games?.onDeclined(data),
  onGameStarted: (data) => games?.onStarted(data),
  onGameQuestion: (data) => games?.onQuestion(data),
  onGameWaiting: (data) => games?.onWaiting(data),
  onGameRoundResult: (data) => games?.onRoundResult(data),
  onGameFinished: (data) => games?.onFinished(data),
  onGameCancelled: (data) => games?.onCancelled(data?.reason),
  onGameNotice: (data) => ui.showToast(data?.message || 'Game invite unavailable.'),

  onSceneInvitation: (data) => {
    if (!roomActive) return;
    const meta = SCENE_META[data.sceneId];
    sceneInviteText.textContent = meta
      ? `Stranger wants to switch to ${meta.icon} ${meta.name}`
      : 'Stranger wants to change the scene!';
    sceneInvitePopup.classList.remove('hidden');
  },

  onSceneChanged: (data) => {
    if (!roomActive) return;
    sceneInvitePopup.classList.add('hidden');
    setActiveScene(data.sceneId);
    const meta = SCENE_META[data.sceneId];
    if (meta) ui.showToast(`Scene changed to ${meta.icon} ${meta.name}`);
  },

  onSceneDeclined: () => {
    ui.showToast('Stranger declined the scene change.');
  },

  onSceneNotice: (data) => {
    ui.showToast(data?.message || 'Scene change unavailable.');
  },

  onStrangerGone: (message) => {
    roomActive = false;
    if (remoteAvatar) {
      leavingAvatar = remoteAvatar;
      leavingTimer = 0;
      const exitLeft = leavingAvatar.x < 480;
      leavingAvatar.facing = exitLeft ? -1 : 1;
      leavingAvatar.targetX = exitLeft ? -45 : 1005;
      leavingAvatar.setAction('wave');
      remoteAvatar = null;
    }
    romantic.clear();
    games?.reset();
    hideRomanticOverlays();
    ui.setRoomStatus('Stranger left');
    ui.showBanner(message, true);
  },

  onError: (msg) => {
    ui.showToast(msg || 'Connection issue.');
  }
});

new MatchmakingController(mp, ui, resetRoomState);

const games = new MiniGameController({
  mp,
  ui,
  onReaction: (kind) => {
    if (kind === 'match') {
      romantic._spawnHeartBurst(480, FLOOR_Y - 120, 14);
      if (localAvatar) localAvatar.setAction('party');
      if (remoteAvatar) remoteAvatar.setAction('party');
    } else {
      if (localAvatar) localAvatar.setAction('shock');
      if (remoteAvatar) remoteAvatar.setAction('shy');
    }
  }
});

let lastEmojiReactionAt = 0;
const chat = new ChatController(
  (text) => {
    if (!roomActive || !localAvatar) return;
    bubbles.addMessage(localAvatar.id, text);
    mp.sendChat(text);

    const reactions = extractEmojiReactions(text);
    const now = Date.now();
    if (reactions.length > 0 && now - lastEmojiReactionAt >= 1200) {
      lastEmojiReactionAt = now;
      localAvatar.queueActions(reactions);
      mp.sendEmojiReaction(reactions);
    }
  },
  (isTyping) => {
    if (!roomActive) return;
    mp.sendTyping(isTyping);
  }
);

// Romantic invites ON/OFF toggle
const romanticToggleBtn = document.getElementById('btn-romantic-toggle');
const romanticSettingLabel = document.getElementById('romantic-setting-label');
romanticToggleBtn.addEventListener('click', () => {
  romanticInvitesDisabled = !romanticInvitesDisabled;
  romanticSettingLabel.textContent = romanticInvitesDisabled ? 'OFF' : 'ON';
  mp.toggleRomanticInvites(romanticInvitesDisabled);
  ui.showToast(romanticInvitesDisabled ? 'Romantic invites disabled' : 'Romantic invites enabled');
});

// Romantic menu panel & buttons
const romanticMenuBtn = document.getElementById('btn-romantic-menu');
romanticMenuBtn.addEventListener('click', () => {
  if (!roomActive) return;
  const hidden = romanticPanel.classList.toggle('hidden');
  romanticMenuBtn.setAttribute('aria-expanded', String(!hidden));
});
document.getElementById('btn-close-romantic').addEventListener('click', () => {
  romanticPanel.classList.add('hidden');
});

document.querySelectorAll('.rom-btn[data-romantic]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!roomActive) return;
    const activity = btn.dataset.romantic;
    romanticPanel.classList.add('hidden');

    if (activity === 'love_letter') {
      letterTitle.textContent = '💌 Write a Love Letter';
      letterSubtitle.textContent = 'Send a cute anonymous note (max 150 chars):';
      letterTextarea.value = '';
      letterTextarea.classList.remove('hidden');
      letterReadBox.classList.add('hidden');
      btnLetterSend.classList.remove('hidden');
      letterModal.classList.remove('hidden');
      return;
    }

    mp.sendRomanticInvite(activity);
    ui.showToast(`Sent invite: ${ACTIVITY_LABELS[activity] || activity}`);
  });
});

document.getElementById('btn-letter-cancel').addEventListener('click', () => {
  letterModal.classList.add('hidden');
});
btnLetterSend.addEventListener('click', () => {
  const text = letterTextarea.value.trim().slice(0, 150);
  if (!text) return;
  letterModal.classList.add('hidden');
  mp.sendRomanticInvite('love_letter', text);
  ui.showToast('Love Letter invite sent 💌');
});

document.getElementById('btn-invite-accept').addEventListener('click', () => {
  invitePopup.classList.add('hidden');
  mp.respondRomanticInvite(true);
});
document.getElementById('btn-invite-decline').addEventListener('click', () => {
  invitePopup.classList.add('hidden');
  mp.respondRomanticInvite(false);
});

btnRomanticStep.addEventListener('click', () => {
  if (!roomActive || !romantic.active) return;
  const act = romantic.active.activity;
  if (act === 'heart_balloon') mp.sendRomanticStep('balloon_release');
  else if (act === 'giant_heart') mp.sendRomanticStep('heart_piece');
  else if (act === 'matching_hearts') mp.sendRomanticStep('matching_press');
});
document.getElementById('btn-romantic-stop').addEventListener('click', () => {
  mp.sendRomanticStep('stop');
});

// Change Scene panel & mutual-consent handlers
const sceneMenuBtn = document.getElementById('btn-scene-menu');
sceneMenuBtn.addEventListener('click', () => {
  if (!roomActive) return;
  const hidden = scenePanel.classList.toggle('hidden');
  sceneMenuBtn.setAttribute('aria-expanded', String(!hidden));
});
document.getElementById('btn-close-scene').addEventListener('click', () => {
  scenePanel.classList.add('hidden');
});
document.querySelectorAll('.scene-card[data-scene]').forEach((card) => {
  card.addEventListener('click', () => {
    if (!roomActive) return;
    const sceneId = card.dataset.scene;
    scenePanel.classList.add('hidden');
    if (sceneId === currentScene) {
      ui.showToast('Already in this scene.');
      return;
    }
    mp.sendSceneInvite(sceneId);
    const meta = SCENE_META[sceneId];
    ui.showToast(`Sent scene request: ${meta?.icon || ''} ${meta?.name || sceneId}`);
  });
});
document.getElementById('btn-scene-accept').addEventListener('click', () => {
  sceneInvitePopup.classList.add('hidden');
  mp.respondSceneInvite(true);
});
document.getElementById('btn-scene-decline').addEventListener('click', () => {
  sceneInvitePopup.classList.add('hidden');
  mp.respondSceneInvite(false);
});

// Interaction toolbar buttons (client-side cooldown matches server 320ms)
let lastClientAction = 0;
function triggerLocalAction(action) {
  if (!roomActive || !localAvatar) return;
  const now = Date.now();
  if (now - lastClientAction < 320) return;
  lastClientAction = now;
  localAvatar.setAction(action);
  if (action === 'party') {
    projectiles.spawnConfetti(localAvatar.x, localAvatar.y);
  }
  applyCoordinatedReaction(localAvatar, remoteAvatar, action);
  mp.sendAction(action);
}

document.querySelectorAll('.act-btn[data-action]').forEach((btn) => {
  btn.addEventListener('click', () => triggerLocalAction(btn.dataset.action));
});

// Shoot button
let lastClientShoot = 0;
document.getElementById('btn-shoot').addEventListener('click', () => {
  if (!roomActive || !localAvatar) return;
  const now = Date.now();
  if (now - lastClientShoot < 580) return;
  lastClientShoot = now;
  const dir = getDirectionTowardPartner();
  localAvatar.facing = dir;
  mp.sendShoot(dir, localAvatar.color);
});

// Throw button
let lastClientThrow = 0;
const throwSelect = document.getElementById('throw-select');
throwSelect.addEventListener('change', () => {
  if (roomActive && localAvatar) {
    localAvatar.setAction('hold', throwSelect.value);
  }
});
document.getElementById('btn-throw').addEventListener('click', () => {
  if (!roomActive || !localAvatar) return;
  const now = Date.now();
  if (now - lastClientThrow < 680) return;
  lastClientThrow = now;
  const dir = getDirectionTowardPartner();
  localAvatar.facing = dir;
  mp.sendThrow(throwSelect.value, dir);
});

function getDirectionTowardPartner() {
  if (localAvatar && remoteAvatar) {
    return remoteAvatar.x >= localAvatar.x ? 1 : -1;
  }
  return localAvatar ? localAvatar.facing : 1;
}

/**
 * Coordinates two-player interactions locally without extra server round-trips.
 */
function applyCoordinatedReaction(actor, target, action) {
  if (!actor || !target) return;
  const dist = Math.abs(actor.x - target.x);

  const reach = action === 'cuddle' ? 135 : 95;
  if ((action === 'hug' || action === 'kiss' || action === 'cuddle') && dist < reach) {
    actor.facing = actor.x <= target.x ? 1 : -1;
    target.facing = actor.x < target.x ? -1 : 1;
    target.setAction(action);
  } else if ((action === 'punch' || action === 'kick') && dist < 85) {
    target.setAction('hit');
  }
}

// Main 60 FPS Canvas loop (completely decoupled from network events)
gameCanvas.start((ctx, dt, nowMs, view) => {
  const nowSec = nowMs / 1000;
  drawRoom(ctx, nowMs, view, currentScene);
  romantic.drawBackground(ctx, view);

  if (remoteAvatar) {
    remoteAvatar.updateRemote(dt);
  }

  if (leavingAvatar) {
    leavingTimer += dt;
    leavingAvatar.updateRemote(dt);
    leavingAvatar.opacity = Math.max(0, 1 - leavingTimer / 0.95);
    if (leavingTimer >= 0.95) {
      leavingAvatar = null;
    }
  }

  if (localAvatar) {
    const prevY = localAvatar.y;
    localAvatar.updateLocal(dt, controls);
    localAvatar.resolveCollisionWith(remoteAvatar, prevY);

    // Send movement ONLY when moving/jumping or facing changed, capped to 10Hz
    if (roomActive && nowMs - lastSyncAt >= MOVE_SYNC_INTERVAL_MS) {
      const moved =
        Math.abs(localAvatar.x - lastSentX) > 0.5 ||
        Math.abs(localAvatar.y - lastSentY) > 0.5 ||
        localAvatar.facing !== lastSentFacing;

      if (moved) {
        lastSyncAt = nowMs;
        lastSentX = localAvatar.x;
        lastSentY = localAvatar.y;
        lastSentFacing = localAvatar.facing;
        mp.sendMove(localAvatar.x, localAvatar.y, localAvatar.facing);
      }
    }
  }

  const avatars = [remoteAvatar, localAvatar].filter(Boolean);
  projectiles.update(dt, avatars);
  bubbles.update(dt);
  const romanticFinished = romantic.update(dt, localAvatar, remoteAvatar);
  if (romanticFinished) {
    romanticActionBar.classList.add('hidden');
  }

  for (const av of avatars) {
    av.draw(ctx, nowSec, view);
  }
  if (leavingAvatar) {
    leavingAvatar.draw(ctx, nowSec, view);
  }

  romantic.drawForeground(ctx, localAvatar, remoteAvatar, view);
  projectiles.draw(ctx, view);
  bubbles.draw(ctx, avatars, view);
});

