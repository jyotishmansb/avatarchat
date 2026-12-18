export class MultiplayerClient {
  constructor(handlers) {
    // Connect via WebSocket directly to skip HTTP polling handshake
    this.socket = window.io({
      transports: ['websocket']
    });

    this.socket.on('online-count', (count) => handlers.onOnlineCount?.(count));
    this.socket.on('matchmaking-started', () => handlers.onMatchmakingStarted?.());
    this.socket.on('match-found', (data) => handlers.onMatchFound?.(data));
    this.socket.on('player-moved', (data) => handlers.onPlayerMoved?.(data));
    this.socket.on('player-action', (data) => handlers.onPlayerAction?.(data));
    this.socket.on('player-shot', (data) => handlers.onPlayerShot?.(data));
    this.socket.on('player-threw', (data) => handlers.onPlayerThrew?.(data));
    this.socket.on('chat-message', (data) => handlers.onChatMessage?.(data));
    this.socket.on('emoji-reaction', (data) => handlers.onEmojiReaction?.(data));
    this.socket.on('player-typing', (data) => handlers.onPartnerTyping?.(data));
    this.socket.on('chat-rate-limited', () => handlers.onChatRateLimited?.());
    this.socket.on('action-blocked', (data) => handlers.onActionBlocked?.(data));
    this.socket.on('partner-romantic-setting', (data) => handlers.onPartnerRomanticSetting?.(data));
    this.socket.on('romantic-invite', (data) => handlers.onRomanticInvite?.(data));
    this.socket.on('romantic-start', (data) => handlers.onRomanticStart?.(data));
    this.socket.on('romantic-declined', (data) => handlers.onRomanticDeclined?.(data));
    this.socket.on('romantic-step', (data) => handlers.onRomanticStep?.(data));
    this.socket.on('romantic-stopped', () => handlers.onRomanticStopped?.());
    this.socket.on('romantic-notice', (data) => handlers.onRomanticNotice?.(data));
    this.socket.on('game-invitation', (data) => handlers.onGameInvitation?.(data));
    this.socket.on('game-declined', (data) => handlers.onGameDeclined?.(data));
    this.socket.on('game-started', (data) => handlers.onGameStarted?.(data));
    this.socket.on('game-question', (data) => handlers.onGameQuestion?.(data));
    this.socket.on('game-answer-waiting', (data) => handlers.onGameWaiting?.(data));
    this.socket.on('game-round-result', (data) => handlers.onGameRoundResult?.(data));
    this.socket.on('game-finished', (data) => handlers.onGameFinished?.(data));
    this.socket.on('game-cancelled', (data) => handlers.onGameCancelled?.(data));
    this.socket.on('game-notice', (data) => handlers.onGameNotice?.(data));
    this.socket.on('scene-invitation', (data) => handlers.onSceneInvitation?.(data));
    this.socket.on('scene-changed', (data) => handlers.onSceneChanged?.(data));
    this.socket.on('scene-declined', (data) => handlers.onSceneDeclined?.(data));
    this.socket.on('scene-notice', (data) => handlers.onSceneNotice?.(data));
    this.socket.on('player-disconnected', () => handlers.onStrangerGone?.('Stranger disconnected.'));
    this.socket.on('stranger-left', () => handlers.onStrangerGone?.('Stranger left the room.'));
    this.socket.on('connect_error', (err) => handlers.onError?.(err.message));
  }

  get id() {
    return this.socket.id;
  }

  findStranger() {
    this.socket.emit('find-stranger');
  }

  cancelMatchmaking() {
    this.socket.emit('cancel-matchmaking');
  }

  leaveRoom() {
    this.socket.emit('leave-room');
  }

  sendMove(x, y, facing) {
    this.socket.emit('player-move', {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      facing
    });
  }

  sendAction(action) {
    this.socket.emit('player-action', { action });
  }

  sendShoot(dir, color) {
    this.socket.emit('player-shoot', { dir, color });
  }

  sendThrow(item, dir) {
    this.socket.emit('player-throw', { item, dir });
  }

  sendChat(text) {
    this.socket.emit('chat-message', { text });
  }

  sendEmojiReaction(reactions) {
    this.socket.emit('emoji-reaction', { reactions });
  }

  sendTyping(isTyping) {
    this.socket.emit('player-typing', { isTyping: Boolean(isTyping) });
  }

  toggleRomanticInvites(disabled) {
    this.socket.emit('toggle-romantic-invites', { disabled });
  }

  sendRomanticInvite(activity, text = null) {
    this.socket.emit('romantic-invite', text ? { activity, text } : { activity });
  }

  respondRomanticInvite(accepted) {
    this.socket.emit('romantic-respond', { accepted });
  }

  sendRomanticStep(step) {
    this.socket.emit('romantic-step', { step });
  }

  sendGameInvite(gameType) {
    this.socket.emit('game-invite', { gameType });
  }

  respondGameInvite(accepted) {
    this.socket.emit('game-invite-response', { accepted });
  }

  sendGameAnswer(round, choiceIdx) {
    this.socket.emit('game-answer', { round, choiceIdx });
  }

  leaveGame() {
    this.socket.emit('game-leave');
  }

  sendSceneInvite(sceneId) {
    this.socket.emit('scene-invite', { sceneId });
  }

  respondSceneInvite(accepted) {
    this.socket.emit('scene-invite-response', { accepted });
  }
}

