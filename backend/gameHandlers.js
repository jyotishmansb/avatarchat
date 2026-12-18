import { activeRooms, playerSessions, getPartnerId } from './rooms.js';
import { GAME_TYPES, createGameState, clearGame, isValidChoice } from './gameManager.js';

export function registerGameHandlers(io, socket, session) {
  socket.on('game-invite', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const room = activeRooms.get(session.roomId);
    if (!room) return;

    const now = Date.now();
    if (now - session.lastGameInviteAt < 1400) {
      socket.emit('game-notice', { message: 'Please wait a moment before sending another game invite.' });
      return;
    }

    const gameType = payload.gameType;
    if (!GAME_TYPES.has(gameType)) return;

    if (room.activeGame) {
      socket.emit('game-notice', { message: 'A mini-game is already in progress.' });
      return;
    }

    if (room.pendingGameInvite) {
      socket.emit('game-notice', { message: 'A game invitation is already waiting for a response.' });
      return;
    }

    const partnerId = getPartnerId(session.roomId, socket.id);
    if (!partnerId) return;

    session.lastGameInviteAt = now;
    session.lastActivityAt = now;
    room.pendingGameInvite = {
      fromId: socket.id,
      toId: partnerId,
      gameType,
      createdAt: now
    };

    const partnerSocket = io.sockets.sockets.get(partnerId);
    if (partnerSocket) {
      partnerSocket.emit('game-invitation', {
        fromId: socket.id,
        gameType
      });
    }
  });

  socket.on('game-invite-response', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const room = activeRooms.get(session.roomId);
    if (!room || !room.pendingGameInvite) return;
    if (room.pendingGameInvite.toId !== socket.id) return;

    const invite = room.pendingGameInvite;
    room.pendingGameInvite = null;
    session.lastActivityAt = Date.now();

    if (!payload.accepted) {
      const fromSock = io.sockets.sockets.get(invite.fromId);
      if (fromSock) {
        fromSock.emit('game-declined', { gameType: invite.gameType });
      }
      return;
    }

    if (room.players.length < 2) return;

    const game = createGameState(invite.gameType, room.players);
    room.activeGame = game;

    io.to(room.id).emit('game-started', {
      gameType: game.type,
      totalRounds: game.totalRounds,
      scores: game.scores
    });

    emitCurrentQuestion(io, room);
  });

  socket.on('game-answer', (payload) => {
    if (!session.roomId || !payload || typeof payload !== 'object') return;
    const room = activeRooms.get(session.roomId);
    const game = room?.activeGame;
    if (!room || !game) return;
    if (!game.players.includes(socket.id)) return;

    const round = Number(payload.round);
    const choiceIdx = Number(payload.choiceIdx);
    if (round !== game.round) return;
    if (!isValidChoice(game.type, choiceIdx)) return;
    if (game.answers.has(socket.id)) return; // Prevent duplicate submissions

    session.lastActivityAt = Date.now();
    game.answers.set(socket.id, choiceIdx);

    if (game.answers.size < 2) {
      // Only tell the submitter they're waiting; never leak choice to partner
      socket.emit('game-answer-waiting', { round: game.round });
      return;
    }

    // Both submitted: evaluate & reveal simultaneously
    const [pA, pB] = game.players;
    const ansA = game.answers.get(pA);
    const ansB = game.answers.get(pB);
    const matched = ansA === ansB;

    if (matched) {
      game.scores[pA] = (game.scores[pA] || 0) + 10;
      game.scores[pB] = (game.scores[pB] || 0) + 10;
      game.matches += 1;
    }

    const revealedAnswers = { [pA]: ansA, [pB]: ansB };

    io.to(room.id).emit('game-round-result', {
      round: game.round,
      totalRounds: game.totalRounds,
      matched,
      answers: revealedAnswers,
      scores: game.scores,
      matches: game.matches
    });

    // Advance to next round or finish after a brief reveal pause
    const roomId = room.id;
    const roundAtSchedule = game.round;
    game.nextRoundTimer = setTimeout(() => {
      const currentRoom = activeRooms.get(roomId);
      const currentGame = currentRoom?.activeGame;
      if (!currentRoom || !currentGame || currentGame.round !== roundAtSchedule) return;

      currentGame.round += 1;
      currentGame.answers.clear();

      if (currentGame.round >= currentGame.totalRounds) {
        io.to(roomId).emit('game-finished', {
          gameType: currentGame.type,
          matches: currentGame.matches,
          totalRounds: currentGame.totalRounds,
          scores: currentGame.scores
        });
        clearGame(currentRoom);
      } else {
        emitCurrentQuestion(io, currentRoom);
      }
    }, 2400);
  });

  socket.on('game-leave', () => {
    if (!session.roomId) return;
    const room = activeRooms.get(session.roomId);
    if (!room) return;
    if (!room.activeGame && !room.pendingGameInvite) return;

    clearGame(room);
    io.to(room.id).emit('game-cancelled', { reason: 'Player ended the mini-game.' });
  });
}

function emitCurrentQuestion(io, room) {
  const game = room.activeGame;
  if (!game) return;
  io.to(room.id).emit('game-question', {
    gameType: game.type,
    round: game.round,
    totalRounds: game.totalRounds,
    questionId: game.questionIds[game.round]
  });
}

