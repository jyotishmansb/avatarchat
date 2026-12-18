export class UIManager {
  constructor() {
    this.views = {
      landing: document.getElementById('landing-view'),
      waiting: document.getElementById('waiting-view'),
      room: document.getElementById('room-view')
    };

    this.landingOnline = document.getElementById('landing-online-count');
    this.roomOnline = document.getElementById('room-online-count');
    this.roomStatus = document.getElementById('room-status-pill');
    this.banner = document.getElementById('room-banner');
    this.bannerText = document.getElementById('room-banner-text');
    this.bannerRematchBtn = document.getElementById('btn-banner-rematch');

    this.toastEl = document.getElementById('toast');
    this._toastTimer = null;
  }

  showView(name) {
    for (const [key, el] of Object.entries(this.views)) {
      el.classList.toggle('active', key === name);
    }
    if (name !== 'room') {
      this.hideBanner();
    }
  }

  setOnlineCount(count) {
    this.landingOnline.textContent = String(count);
    this.roomOnline.textContent = String(count);
  }

  setRoomStatus(text) {
    this.roomStatus.textContent = text;
  }

  showBanner(text, showRematch = false) {
    this.bannerText.textContent = text;
    this.bannerRematchBtn.classList.toggle('hidden', !showRematch);
    this.banner.classList.remove('hidden');
  }

  hideBanner() {
    this.banner.classList.add('hidden');
  }

  showToast(message, durationMs = 2400) {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, durationMs);
  }
}

