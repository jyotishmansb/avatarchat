import { playerSessions, createRoom } from './rooms.js';

export const waitingPlayers = new Set();

export function enqueuePlayer(io, socket) {
  const session = playerSessions.get(socket.id);
  if (!session) return null;

  // Prevent duplicate queue entries or matchmaking while already in a room
  if (session.roomId || waitingPlayers.has(socket.id)) {
    return null;
  }

  // Find a compatible waiting stranger (not self, not blocked either way, still connected)
  let partnerSocket = null;
  for (const candidateId of waitingPlayers) {
    if (candidateId === socket.id) continue;

    const candidateSocket = io.sockets.sockets.get(candidateId);
    const candidateSession = playerSessions.get(candidateId);

    if (!candidateSocket || !candidateSession || candidateSession.roomId) {
      waitingPlayers.delete(candidateId);
      continue;
    }

    partnerSocket = candidateSocket;
    break;
  }

  if (partnerSocket) {
    waitingPlayers.delete(partnerSocket.id);
    const room = createRoom(partnerSocket, socket);
    if (!room) return null;

    const sessA = playerSessions.get(partnerSocket.id);
    const sessB = playerSessions.get(socket.id);

    partnerSocket.emit('match-found', {
      roomId: room.id,
      you: { id: sessA.id, color: sessA.color, x: sessA.x, y: sessA.y, facing: sessA.facing },
      stranger: { id: sessB.id, color: sessB.color, x: sessB.x, y: sessB.y, facing: sessB.facing }
    });

    socket.emit('match-found', {
      roomId: room.id,
      you: { id: sessB.id, color: sessB.color, x: sessB.x, y: sessB.y, facing: sessB.facing },
      stranger: { id: sessA.id, color: sessA.color, x: sessA.x, y: sessA.y, facing: sessA.facing }
    });

    return room;
  }

  waitingPlayers.add(socket.id);
  socket.emit('matchmaking-started');
  return null;
}

export function dequeuePlayer(socketId) {
  waitingPlayers.delete(socketId);
}

