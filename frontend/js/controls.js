export class Controls {
  constructor() {
    this.left = false;
    this.right = false;
    this.jump = false;

    this._bindKeyboard();
    this._bindTouch();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (this._isTyping()) return;

      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        this.left = true;
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        this.right = true;
      } else if (e.code === 'Space') {
        e.preventDefault();
        this.jump = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        this.left = false;
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        this.right = false;
      } else if (e.code === 'Space') {
        this.jump = false;
      }
    });

    window.addEventListener('blur', () => {
      this.left = false;
      this.right = false;
      this.jump = false;
    });
  }

  _bindTouch() {
    this._wireHoldButton('btn-touch-left', 'left');
    this._wireHoldButton('btn-touch-right', 'right');
    this._wireHoldButton('btn-touch-jump', 'jump');
  }

  _wireHoldButton(elementId, prop) {
    const el = document.getElementById(elementId);
    if (!el) return;

    const press = (e) => {
      e.preventDefault();
      this[prop] = true;
      el.classList.add('pressed');
    };
    const release = (e) => {
      e.preventDefault();
      this[prop] = false;
      el.classList.remove('pressed');
    };

    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('pointerleave', release);
  }

  _isTyping() {
    const active = document.activeElement;
    return active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
  }
}

