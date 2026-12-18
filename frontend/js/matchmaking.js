export class MatchmakingController {
  constructor(multiplayer, ui, onResetRoom) {
    this.mp = multiplayer;
    this.ui = ui;
    this.onResetRoom = onResetRoom;

    document.getElementById('btn-meet-stranger').addEventListener('click', () => {
      this.startSearch();
    });

    document.getElementById('btn-cancel-wait').addEventListener('click', () => {
      this.mp.cancelMatchmaking();
      this.ui.showView('landing');
    });

    document.getElementById('btn-next-stranger').addEventListener('click', () => {
      this.nextStranger();
    });

    document.getElementById('btn-banner-rematch').addEventListener('click', () => {
      this.nextStranger();
    });

    document.getElementById('btn-leave-room').addEventListener('click', () => {
      this.mp.leaveRoom();
      this.onResetRoom();
      this.ui.showView('landing');
    });
  }

  startSearch() {
    this.ui.showView('waiting');
    this.mp.findStranger();
  }

  nextStranger() {
    this.onResetRoom();
    this.ui.showView('waiting');
    this.mp.findStranger();
  }
}

