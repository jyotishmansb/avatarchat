import { MATCH_ANSWER_QUESTIONS } from './matchAnswer.js';
import { WOULD_YOU_RATHER_QUESTIONS } from './wouldYouRather.js';

const GAME_LABELS = {
  match_answer: '❤️ Match the Answer',
  would_you_rather: '🤔 Would You Rather?'
};

export class MiniGameController {
  constructor({ mp, ui, onReaction }) {
    this.mp = mp;
    this.ui = ui;
    this.onReaction = onReaction;

    this.panel = document.getElementById('games-panel');
    this.invitePopup = document.getElementById('game-invite-popup');
    this.inviteText = document.getElementById('game-invite-text');
    this.stageCard = document.getElementById('game-stage-card');

    this.badgeEl = document.getElementById('game-badge');
    this.scoresEl = document.getElementById('game-scores');
    this.questionEl = document.getElementById('game-question-text');
    this.choicesEl = document.getElementById('game-choices-grid');
    this.statusEl = document.getElementById('game-status-line');
    this.resultBox = document.getElementById('game-result-summary');
    this.resultTitle = document.getElementById('game-result-title');
    this.resultSub = document.getElementById('game-result-sub');

    this.currentGameType = null;
    this.currentRound = 0;
    this.currentQuestion = null;
    this.submittedRound = -1;

    this._bindUI();
  }

  _bindUI() {
    document.getElementById('btn-games-menu').addEventListener('click', () => {
      this.panel.classList.toggle('hidden');
    });
    document.getElementById('btn-close-games').addEventListener('click', () => {
      this.panel.classList.add('hidden');
    });

    document.querySelectorAll('.btn-play-game[data-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gameType = btn.dataset.game;
        this.panel.classList.add('hidden');
        this.mp.sendGameInvite(gameType);
        this.ui.showToast(`Sent invite: ${GAME_LABELS[gameType]}`);
      });
    });

    document.getElementById('btn-game-accept').addEventListener('click', () => {
      this.invitePopup.classList.add('hidden');
      this.mp.respondGameInvite(true);
    });
    document.getElementById('btn-game-decline').addEventListener('click', () => {
      this.invitePopup.classList.add('hidden');
      this.mp.respondGameInvite(false);
    });

    document.getElementById('btn-game-quit').addEventListener('click', () => {
      this.mp.leaveGame();
      this.reset();
    });

    document.getElementById('btn-game-close-result').addEventListener('click', () => {
      this.reset();
    });
    document.getElementById('btn-game-play-again').addEventListener('click', () => {
      const type = this.currentGameType || 'match_answer';
      this.reset();
      this.mp.sendGameInvite(type);
      this.ui.showToast(`Sent invite: ${GAME_LABELS[type]}`);
    });
  }

  reset() {
    this.currentGameType = null;
    this.currentRound = 0;
    this.currentQuestion = null;
    this.submittedRound = -1;
    this.panel.classList.add('hidden');
    this.invitePopup.classList.add('hidden');
    this.stageCard.classList.add('hidden');
    this.resultBox.classList.add('hidden');
    this.choicesEl.classList.remove('hidden');
    this.questionEl.classList.remove('hidden');
    this.statusEl.textContent = '';
  }

  onInvitation({ gameType }) {
    this.inviteText.textContent = `Stranger invites you to play ${GAME_LABELS[gameType] || gameType}!`;
    this.invitePopup.classList.remove('hidden');
  }

  onDeclined() {
    this.ui.showToast('Stranger declined the game invite.');
  }

  onStarted({ gameType, totalRounds, scores }) {
    this.currentGameType = gameType;
    this.submittedRound = -1;
    this.panel.classList.add('hidden');
    this.invitePopup.classList.add('hidden');
    this.resultBox.classList.add('hidden');
    this.choicesEl.classList.remove('hidden');
    this.questionEl.classList.remove('hidden');
    this.stageCard.classList.remove('hidden');
    this._renderScores(scores);
    this.badgeEl.textContent = `${GAME_LABELS[gameType]} • 1/${totalRounds}`;
  }

  onQuestion({ gameType, round, totalRounds, questionId }) {
    this.currentGameType = gameType;
    this.currentRound = round;
    this.submittedRound = -1;

    const bank = gameType === 'would_you_rather' ? WOULD_YOU_RATHER_QUESTIONS : MATCH_ANSWER_QUESTIONS;
    const q = bank[questionId] || bank[0];
    this.currentQuestion = q;

    this.badgeEl.textContent = `${GAME_LABELS[gameType]} • ${round + 1}/${totalRounds}`;
    this.questionEl.textContent = q.prompt;
    this.statusEl.textContent = 'Pick your answer!';
    this.statusEl.className = 'game-status-line';

    this.choicesEl.innerHTML = '';
    q.options.forEach((label, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'game-choice-btn';
      btn.textContent = label;
      btn.addEventListener('click', () => {
        if (this.submittedRound === this.currentRound) return;
        this.submittedRound = this.currentRound;
        btn.classList.add('selected');
        this.choicesEl.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        this.mp.sendGameAnswer(this.currentRound, idx);
      });
      this.choicesEl.appendChild(btn);
    });
  }

  onWaiting() {
    this.statusEl.textContent = '⏳ Waiting for stranger...';
    this.statusEl.className = 'game-status-line';
  }

  onRoundResult({ matched, answers, scores }) {
    this._renderScores(scores);
    const myId = this.mp.id;
    const partnerId = Object.keys(answers).find((id) => id !== myId);
    const myChoice = this.currentQuestion?.options[answers[myId]] ?? '';
    const partnerChoice = this.currentQuestion?.options[answers[partnerId]] ?? '';

    if (matched) {
      this.statusEl.textContent = `Same brain! ❤️ (${myChoice})`;
      this.statusEl.className = 'game-status-line game-status-match';
      this.onReaction?.('match');
    } else {
      this.statusEl.textContent = `You: ${myChoice} | Stranger: ${partnerChoice} — Different minds, still good vibes!`;
      this.statusEl.className = 'game-status-line game-status-diff';
      this.onReaction?.('diff');
    }
  }

  onFinished({ matches, totalRounds, scores }) {
    this._renderScores(scores);
    this.choicesEl.classList.add('hidden');
    this.questionEl.classList.add('hidden');
    this.statusEl.textContent = '';
    this.resultBox.classList.remove('hidden');

    const myScore = scores[this.mp.id] || 0;
    this.resultTitle.textContent = `OMG! You matched ${matches} out of ${totalRounds} answers! ❤️`;
    this.resultSub.textContent = `Final score: ${myScore} pts each (for fun only!)`;
  }

  onCancelled(reason) {
    this.reset();
    if (reason) this.ui.showToast(reason);
  }

  _renderScores(scores) {
    if (!scores) return;
    const myId = this.mp.id;
    const myScore = scores[myId] || 0;
    const partnerId = Object.keys(scores).find((id) => id !== myId);
    const partnerScore = partnerId ? (scores[partnerId] || 0) : 0;
    this.scoresEl.textContent = `You: ${myScore} • Stranger: ${partnerScore}`;
  }
}

