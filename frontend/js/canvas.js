export const WORLD_WIDTH = 960;
export const WORLD_HEIGHT = 540;
export const FLOOR_Y = 445;

export const PORTRAIT_WIDTH = 540;
export const PORTRAIT_HEIGHT = 480;
export const PORTRAIT_FLOOR_Y = 392; // ~82% wall, ~18% floor

export class GameCanvas {
  constructor(canvasEl, wrapperEl) {
    this.canvas = canvasEl;
    this.wrapper = wrapperEl;
    this.ctx = canvasEl.getContext('2d');
    this.dpr = 1;
    this.worldScale = 1;
    this.view = {
      isPortrait: false,
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
      floorY: FLOOR_Y,
      mapX: (x) => x,
      mapY: (y) => y
    };

    this._rafId = null;
    this._lastTime = 0;
    this._onFrame = null;

    this._handleResize = this.resize.bind(this);
    window.addEventListener('resize', this._handleResize);
    window.addEventListener('orientationchange', this._handleResize);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', this._handleResize);
    }
    this.resize();
  }

  resize() {
    const rect = this.wrapper.getBoundingClientRect();
    const isPortraitScreen = window.innerHeight > window.innerWidth;
    const pad = isPortraitScreen ? 0 : 16;
    const availW = Math.max(200, rect.width - pad);
    const availH = isPortraitScreen
      ? Math.max(180, (window.visualViewport?.height || window.innerHeight) * 0.50)
      : Math.max(180, rect.height - pad);

    let cssW;
    let cssH;

    if (isPortraitScreen) {
      // Compact portrait room (540x720 logical space)
      const portraitAspect = PORTRAIT_WIDTH / PORTRAIT_HEIGHT;
      cssH = availH;
      cssW = cssH * portraitAspect;
      if (cssW > availW) {
        cssW = availW;
        cssH = cssW / portraitAspect;
      }
      this.worldScale = cssW / PORTRAIT_WIDTH;
      this.view = {
        isPortrait: true,
        width: PORTRAIT_WIDTH,
        height: PORTRAIT_HEIGHT,
        floorY: PORTRAIT_FLOOR_Y,
        mapX: (x) => x * (PORTRAIT_WIDTH / WORLD_WIDTH),
        mapY: (y) => PORTRAIT_FLOOR_Y - (FLOOR_Y - y) * 1.08
      };
    } else {
      // Desktop / landscape 16:9 room (960x540 logical space)
      const desktopAspect = WORLD_WIDTH / WORLD_HEIGHT;
      cssH = availH;
      cssW = cssH * desktopAspect;
      if (cssW > availW) {
        cssW = availW;
        cssH = cssW / desktopAspect;
      }
      this.worldScale = cssW / WORLD_WIDTH;
      this.view = {
        isPortrait: false,
        width: WORLD_WIDTH,
        height: WORLD_HEIGHT,
        floorY: FLOOR_Y,
        mapX: (x) => x,
        mapY: (y) => y
      };
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.style.width = `${Math.floor(cssW)}px`;
    this.canvas.style.height = `${Math.floor(cssH)}px`;
    this.canvas.width = Math.floor(cssW * dpr);
    this.canvas.height = Math.floor(cssH * dpr);
  }

  start(onFrame) {
    this._onFrame = onFrame;
    this._lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min((now - this._lastTime) / 1000, 0.05);
      this._lastTime = now;

      this.ctx.save();
      const totalScale = this.dpr * this.worldScale;
      this.ctx.scale(totalScale, totalScale);
      this.ctx.clearRect(0, 0, this.view.width, this.view.height);

      if (this._onFrame) {
        this._onFrame(this.ctx, dt, now, this.view);
      }

      this.ctx.restore();
      this._rafId = requestAnimationFrame(loop);
    };
    this._rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }
}
