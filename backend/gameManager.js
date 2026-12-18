export const GAME_TYPES = new Set(['match_answer', 'would_you_rather']);
export const TOTAL_ROUNDS = 5;
export const QUESTION_BANK_SIZE = 50;

// Allowed option counts per question index for Match the Answer (first 50)
// Most have 2 options; a few have 3-4 options (validated safely against 0..3)
export function pickRandomQuestionIds(count = TOTAL_ROUNDS, bankSize = QUESTION_BANK_SIZE) {
  const pool = Array.from({ length: bankSize }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function createGameState(gameType, players) {
  const scores = {};
  for (const id of players) scores[id] = 0;

  return {
    type: gameType,
    players: [...players],
    questionIds: pickRandomQuestionIds(TOTAL_ROUNDS, QUESTION_BANK_SIZE),
    round: 0,
    totalRounds: TOTAL_ROUNDS,
    answers: new Map(), // socketId -> choiceIndex
    scores,
    matches: 0,
    nextRoundTimer: null
  };
}

export function clearGame(room) {
  if (!room) return;
  if (room.activeGame?.nextRoundTimer) {
    clearTimeout(room.activeGame.nextRoundTimer);
  }
  room.activeGame = null;
  room.pendingGameInvite = null;
}

export function isValidChoice(gameType, choiceIdx) {
  if (!Number.isInteger(choiceIdx)) return false;
  const maxIdx = gameType === 'would_you_rather' ? 1 : 3;
  return choiceIdx >= 0 && choiceIdx <= maxIdx;
}

