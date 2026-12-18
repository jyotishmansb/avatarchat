const EMOJI_REACTION_RULES = [
  { regex: /😂|🤣/u, reaction: 'laugh' },
  { regex: /❤️|❤|💗|💖/u, reaction: 'hug' },
  { regex: /😭|😢/u, reaction: 'cry' },
  { regex: /😎/u, reaction: 'cool' },
  { regex: /👋/u, reaction: 'wave' },
  { regex: /😡|😠/u, reaction: 'angry' },
  { regex: /🥰|😍/u, reaction: 'adore' },
  { regex: /🤔/u, reaction: 'think' },
  { regex: /🔥/u, reaction: 'fire' },
  { regex: /🎉|🥳/u, reaction: 'party' }
];

export function extractEmojiReactions(text) {
  if (!text) return [];
  const found = [];
  for (const ch of text) {
    for (const rule of EMOJI_REACTION_RULES) {
      if (rule.regex.test(ch) && !found.includes(rule.reaction)) {
        found.push(rule.reaction);
        if (found.length >= 3) return found;
      }
    }
  }
  return found;
}

export class ChatController {
  constructor(onSend, onTyping = null) {
    this.form = document.getElementById('chat-form');
    this.input = document.getElementById('chat-input');
    this.charCount = document.getElementById('chat-char-count');
    this.onSend = onSend;
    this.onTyping = onTyping;
    this.lastSentAt = 0;
    this._isTyping = false;
    this._lastTypingPing = 0;
    this._idleTimer = null;

    this.input.addEventListener('input', () => {
      if (this.charCount) {
        this.charCount.textContent = `${this.input.value.length}/150`;
      }
      const hasText = this.input.value.trim().length > 0;
      if (hasText) {
        const now = Date.now();
        if (!this._isTyping || now - this._lastTypingPing >= 1500) {
          this._isTyping = true;
          this._lastTypingPing = now;
          this.onTyping?.(true);
        }
        clearTimeout(this._idleTimer);
        this._idleTimer = setTimeout(() => this._stopTyping(), 2600);
      } else {
        this._stopTyping();
      }
    });

    this.input.addEventListener('blur', () => {
      this._stopTyping();
    });

    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      const now = Date.now();
      if (now - this.lastSentAt < 400) return;

      const text = this.input.value.trim().slice(0, 150);
      if (!text) return;

      this.lastSentAt = now;
      this.input.value = '';
      if (this.charCount) {
        this.charCount.textContent = '0/150';
      }
      this._stopTyping();
      this.onSend(text);
    });
  }

  _stopTyping() {
    clearTimeout(this._idleTimer);
    if (this._isTyping) {
      this._isTyping = false;
      this.onTyping?.(false);
    }
  }

  reset() {
    clearTimeout(this._idleTimer);
    this._isTyping = false;
    this.input.value = '';
    if (this.charCount) {
      this.charCount.textContent = '0/150';
    }
  }
}
