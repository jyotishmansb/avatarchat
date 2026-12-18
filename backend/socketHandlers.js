import {
  activeRooms,
  playerSessions,
  createSession,
  deleteSession,
  getPartnerId,
  removePlayerFromRoom
} from './rooms.js';
import { enqueuePlayer, dequeuePlayer } from './matchmaking.js';
import { registerGameHandlers } from './gameHandlers.js';
import {
  ALLOWED_ACTIONS,
  ALLOWED_THROWABLES,
  ALLOWED_EMOJI_REACTIONS,
  ROMANTIC_ACTIVITIES,
  SCENE_IDS,
  validateMovePayload,
  sanitizeChatMessage,
  checkRateLimit
} from './validation.js';

export function registerSocketHandlers(io, socket, broadcastOnlineCount) {
  const session = createSession(socket.id);
  broadcastOnlineCount();
  registerGameHandlers(io, socket, session);

  socket.on('find-stranger', () => {
    session.lastActivityAt = Date.now();
    // If currently in a room, cleanly leave it first
    if (session.roomId) {
      removePlayerFromRoom(io, socket, 'stranger-left');
    }
    enqueuePlayer(io, socket);
  });

  socket.on('cancel-matchmaking', () => {
    dequeuePlayer(socket.id);
  });

  socket.on('leave-room', () => {
    dequeuePlayer(socket.id);
    removePlayerFromRoom(io, socket, 'stranger-left');
  });

  socket.on('player-move', (payload) => {
    if (!session.roomId) return;
    const now = Date.now();
    if (now - session.lastMoveAt < 45) return; // ~22Hz max cap

    const valid = validateMovePayload(payload);
    if (!valid) return;

    session.lastMoveAt = now;
    session.lastActivityAt = now;
    session.x = valid.x;
    session.y = valid.y;
    session.facing = valid.facing;

    socket.to(session.roomId).emit('player-moved', {
      id: socket.id,
      x: valid.x,
      y: valid.y,
      facing: valid.facing
    });
  });

  socket.on('player-action', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const now = Date.now();
    if (now - session.lastActionAt < 320) return;

    const action = payload.action;
    if (!ALLOWED_ACTIONS.has(action)) return;

    session.lastActionAt = now;
    session.lastActivityAt = now;
    socket.to(session.roomId).emit('player-action', {
      id: socket.id,
      action
    });
  });

  socket.on('player-shoot', (payload) => {
    if (!session.roomId) return;
    const now = Date.now();
    if (now - session.lastShootAt < 550) return;

    session.lastShootAt = now;
    session.lastActivityAt = now;
    const dir = payload && payload.dir === -1 ? -1 : 1;
    const color = typeof payload?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(payload.color)
      ? payload.color
      : '#ff7b6b';

    io.to(session.roomId).emit('player-shot', {
      id: socket.id,
      x: session.x + dir * 26,
      y: session.y - 36,
      vx: dir * 560,
      vy: 0,
      color,
      ts: now
    });
  });

  socket.on('player-throw', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const now = Date.now();
    if (now - session.lastThrowAt < 650) return;

    const item = payload.item;
    if (!ALLOWED_THROWABLES.has(item)) return;

    session.lastThrowAt = now;
    session.lastActivityAt = now;
    const dir = payload.dir === -1 ? -1 : 1;

    io.to(session.roomId).emit('player-threw', {
      id: socket.id,
      item,
      x: session.x + dir * 20,
      y: session.y - 54,
      vx: dir * 420,
      vy: -310,
      ts: now
    });
  });

  socket.on('chat-message', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const now = Date.now();
    if (!checkRateLimit(session.chatTimestamps, now, 5, 6000)) {
      socket.emit('chat-rate-limited');
      return;
    }

    const cleanText = sanitizeChatMessage(payload.text);
    if (!cleanText) return;
    session.lastActivityAt = now;

    socket.to(session.roomId).emit('chat-message', {
      id: socket.id,
      text: cleanText,
      ts: now
    });
  });

  socket.on('emoji-reaction', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const now = Date.now();
    if (now - (session.lastEmojiReactionAt || 0) < 1100) return;
    if (!Array.isArray(payload.reactions)) return;

    const valid = payload.reactions
      .filter((r) => typeof r === 'string' && ALLOWED_EMOJI_REACTIONS.has(r))
      .slice(0, 3);
    if (valid.length === 0) return;

    session.lastEmojiReactionAt = now;
    session.lastActivityAt = now;
    socket.to(session.roomId).emit('emoji-reaction', {
      id: socket.id,
      reactions: valid
    });
  });

  socket.on('player-typing', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const isTyping = Boolean(payload.isTyping);
    const now = Date.now();
    if (isTyping && now - (session.lastTypingAt || 0) < 350) return;
    session.lastTypingAt = now;
    socket.to(session.roomId).emit('player-typing', {
      id: socket.id,
      isTyping
    });
  });

  socket.on('toggle-romantic-invites', (payload) => {
    session.romanticDisabled = Boolean(payload?.disabled);
    if (session.roomId) {
      socket.to(session.roomId).emit('partner-romantic-setting', { disabled: session.romanticDisabled });
    }
  });

  socket.on('romantic-invite', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const room = activeRooms.get(session.roomId);
    if (!room) return;

    const now = Date.now();
    if (now - session.lastInviteAt < 1400) {
      socket.emit('romantic-notice', { message: 'Please wait a moment before sending another invite.' });
      return;
    }

    const activity = payload.activity;
    if (!ROMANTIC_ACTIVITIES.has(activity)) return;

    const partnerId = getPartnerId(session.roomId, socket.id);
    const partner = partnerId ? playerSessions.get(partnerId) : null;
    if (!partner) return;

    if (partner.romanticDisabled) {
      socket.emit('romantic-notice', { message: 'Stranger has romantic invites turned off.' });
      return;
    }

    if (room.pendingInvite) {
      socket.emit('romantic-notice', { message: 'An invitation is already waiting for a response.' });
      return;
    }

    let cleanNote = null;
    if (activity === 'love_letter') {
      cleanNote = sanitizeChatMessage(payload.text);
      if (!cleanNote) {
        socket.emit('romantic-notice', { message: 'Please write a short note first.' });
        return;
      }
    }

    session.lastInviteAt = now;
    session.lastActivityAt = now;
    room.pendingInvite = {
      fromId: socket.id,
      toId: partnerId,
      activity,
      text: cleanNote,
      createdAt: now
    };

    const partnerSocket = io.sockets.sockets.get(partnerId);
    if (partnerSocket) {
      partnerSocket.emit('romantic-invite', {
        fromId: socket.id,
        activity,
        text: cleanNote
      });
    }
  });

  socket.on('romantic-respond', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const room = activeRooms.get(session.roomId);
    if (!room || !room.pendingInvite) return;
    if (room.pendingInvite.toId !== socket.id) return;

    const invite = room.pendingInvite;
    room.pendingInvite = null;
    session.lastActivityAt = Date.now();

    const accepted = Boolean(payload.accepted);
    if (!accepted) {
      const fromSock = io.sockets.sockets.get(invite.fromId);
      if (fromSock) {
        fromSock.emit('romantic-declined', { activity: invite.activity });
      }
      return;
    }

    // Accepted: start coordinated romantic activity
    room.activeRomantic = invite.activity;
    room.stepState.clear();

    io.to(session.roomId).emit('romantic-start', {
      activity: invite.activity,
      initiatorId: invite.fromId,
      partnerId: invite.toId,
      text: invite.text
    });
  });

  socket.on('romantic-step', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const room = activeRooms.get(session.roomId);
    if (!room) return;

    session.lastActivityAt = Date.now();
    const step = typeof payload.step === 'string' ? payload.step.slice(0, 32) : '';
    if (!step) return;

    if (step === 'matching_press' || step === 'heart_piece' || step === 'balloon_release') {
      room.stepState.add(`${step}:${socket.id}`);
      const bothReady = room.players.every((id) => room.stepState.has(`${step}:${id}`));
      io.to(session.roomId).emit('romantic-step', {
        id: socket.id,
        step,
        bothReady
      });
    } else if (step === 'stop') {
      room.activeRomantic = null;
      room.stepState.clear();
      io.to(session.roomId).emit('romantic-stopped');
    }
  });

  socket.on('scene-invite', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const room = activeRooms.get(session.roomId);
    if (!room) return;

    const now = Date.now();
    if (now - session.lastSceneInviteAt < 1400) {
      socket.emit('scene-notice', { message: 'Please wait a moment before requesting another scene.' });
      return;
    }

    const sceneId = payload.sceneId;
    if (!SCENE_IDS.has(sceneId)) return;
    if (room.scene === sceneId) {
      socket.emit('scene-notice', { message: 'You are already in this scene.' });
      return;
    }
    if (room.pendingSceneInvite) {
      socket.emit('scene-notice', { message: 'A scene request is already pending.' });
      return;
    }

    const partnerId = getPartnerId(session.roomId, socket.id);
    if (!partnerId) return;

    session.lastSceneInviteAt = now;
    session.lastActivityAt = now;
    room.pendingSceneInvite = {
      fromId: socket.id,
      toId: partnerId,
      sceneId,
      createdAt: now
    };

    const partnerSocket = io.sockets.sockets.get(partnerId);
    if (partnerSocket) {
      partnerSocket.emit('scene-invitation', {
        fromId: socket.id,
        sceneId
      });
    }
  });

  socket.on('scene-invite-response', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const room = activeRooms.get(session.roomId);
    if (!room || !room.pendingSceneInvite) return;
    if (room.pendingSceneInvite.toId !== socket.id) return;

    const invite = room.pendingSceneInvite;
    room.pendingSceneInvite = null;
    session.lastActivityAt = Date.now();

    if (!payload.accepted) {
      const fromSock = io.sockets.sockets.get(invite.fromId);
      if (fromSock) {
        fromSock.emit('scene-declined', { sceneId: invite.sceneId });
      }
      return;
    }

    room.scene = invite.sceneId;
    io.to(room.id).emit('scene-changed', { sceneId: room.scene });
  });

  socket.on('disconnect', () => {
    dequeuePlayer(socket.id);
    removePlayerFromRoom(io, socket, 'player-disconnected');
    deleteSession(socket.id);
    broadcastOnlineCount();
  });
}

