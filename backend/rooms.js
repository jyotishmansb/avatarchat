import { randomUUID } from 'node:crypto';

export const activeRooms = new Map();
export const playerSessions = new Map();

const PASTEL_PALETTE = [
  '#398BFF', '#FF6485', '#8DDC48', '#FFD447',
  '#A77BFF', '#FF963D', '#32D6C5', '#F04F58', '#C19AFF'
];

export function pickRandomColor(excludeColor = null) {
  const choices = excludeColor
    ? PASTEL_PALETTE.filter((c) => c !== excludeColor)
    : PASTEL_PALETTE;
  return choices[Math.floor(Math.random() * choices.length)];
}

export function createSession(socketId) {
  const session = {
    id: socketId,
    roomId: null,
    color: pickRandomColor(),
    x: 240,
    y: 445,
    facing: 1,
    romanticDisabled: false,
    lastActivityAt: Date.now(),
    lastMoveAt: 0,
    lastActionAt: 0,
    lastShootAt: 0,
    lastThrowAt: 0,
    lastInviteAt: 0,
    lastGameInviteAt: 0,
    lastSceneInviteAt: 0,
    chatTimestamps: []
  };
  playerSessions.set(socketId, session);
  return session;
}

export function createRoom(socketA, socketB) {
  const roomId = `room_${randomUUID().slice(0, 8)}`;
  const sessA = playerSessions.get(socketA.id);
  const sessB = playerSessions.get(socketB.id);
  if (!sessA || !sessB) return null;

  // Ensure distinct colors in the same room
  sessA.color = pickRandomColor();
  sessB.color = pickRandomColor(sessA.color);

  sessA.x = 240;
  sessA.y = 445;
  sessA.facing = 1;
  sessA.roomId = roomId;

  sessB.x = 720;
  sessB.y = 445;
  sessB.facing = -1;
  sessB.roomId = roomId;

  const room = {
    id: roomId,
    players: [socketA.id, socketB.id],
    createdAt: Date.now(),
    pendingInvite: null,
    activeRomantic: null,
    stepState: new Set(),
    pendingGameInvite: null,
    activeGame: null,
    scene: 'default',
    pendingSceneInvite: null
  };

  activeRooms.set(roomId, room);
  socketA.join(roomId);
  socketB.join(roomId);

  return room;
}

export function getPartnerId(roomId, socketId) {
  const room = activeRooms.get(roomId);
  if (!room) return null;
  return room.players.find((id) => id !== socketId) || null;
}

export function removePlayerFromRoom(io, socket, reason = 'stranger-left') {
  const session = playerSessions.get(socket.id);
  if (!session || !session.roomId) return null;

  const roomId = session.roomId;
  const room = activeRooms.get(roomId);
  session.roomId = null;
  socket.leave(roomId);

  if (!room) return null;

  if (room.activeGame?.nextRoundTimer) {
    clearTimeout(room.activeGame.nextRoundTimer);
  }
  room.activeGame = null;
  room.pendingGameInvite = null;
  room.pendingSceneInvite = null;

  room.players = room.players.filter((id) => id !== socket.id);

  // Notify remaining player
  if (room.players.length > 0) {
    const partnerId = room.players[0];
    const partnerSession = playerSessions.get(partnerId);
    if (partnerSession) {
      partnerSession.roomId = null;
    }
    const partnerSocket = io.sockets.sockets.get(partnerId);
    if (partnerSocket) {
      partnerSocket.leave(roomId);
      partnerSocket.emit(reason, { roomId });
      partnerSocket.emit('room-closed', { roomId });
    }
  }

  // Always clean up empty or closed rooms immediately
  activeRooms.delete(roomId);
  return roomId;
}

export function deleteSession(socketId) {
  playerSessions.delete(socketId);
}

