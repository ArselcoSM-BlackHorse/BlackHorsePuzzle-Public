class CinematicScene extends Phaser.Scene {
  constructor() {
    super('CinematicScene');
  }

  preload() {
    this.load.video(
      'bh-cinematic',
      'Puzzle-Assets/Video/BlackHorseCinematicWithSound-compressed.mp4',
      'loadeddata',
      false,
      true
    );
  }

  create() {
    this._level01EntryAttempt = null;
    this._finishingCinematic = false;
    if (localStorage.getItem('email')) {
      const loginBox = document.getElementById('loginBox');
      const logoutBtn = document.getElementById('logoutBtn');
      if (loginBox) loginBox.style.display = 'none';
      if (logoutBtn) logoutBtn.style.display = 'inline-block';
    }

    const cam = this.cameras.main;
    cam.fadeIn(800, 0, 0, 0);

    const splashMusic = this.sound && this.sound.get('cinematic');
    if (splashMusic && splashMusic.isPlaying) {
      splashMusic.stop();
      splashMusic.destroy();
    }

    const bgMusic = this.sound && this.sound.get('music');
    if (bgMusic && bgMusic.isPlaying) {
      bgMusic.stop();
      bgMusic.destroy();
    }

    let escText;
    const showEscText = () => {
      if (escText) escText.destroy();
      escText = this.add.text(20, 20, 'ESC(EXIT)', {
        font: '18px Arial',
        color: '#fff',
        backgroundColor: '#222',
        padding: { x: 10, y: 5 }
      }).setOrigin(0, 0);
      this.time.delayedCall(5000, () => escText.setVisible(false));
    };

    const video = this.add.video(cam.centerX, cam.centerY, 'bh-cinematic');
    video.setOrigin(0.5);

    video.once('play', () => {
      const scale = Math.max(
        cam.width / video.width,
        cam.height / video.height
      );
      video.setScale(scale);
      video.setInteractive();
      showEscText();
    });

    video.setMute(false);
    video.play(false);

    video.once('play', () => {
      const duration = video.getDuration ? video.getDuration() : 20;
      const showAt = Math.max(0, (duration - 5) * 1000);
      void showAt;
    });

    video.once('complete', () => {
      if (localStorage.getItem('email')) {
        this.finishCinematic(video);
      } else {
        this.scene.start('SplashScene');
      }
    });

    this.input.keyboard.on('keydown-ESC', () => {
      if (video && video.destroy) video.destroy();
      this.scene.start('SplashScene');
    });

    const onCinematicLoginSuccess = () => {
      hideLoginBox();
      this.finishCinematic(video);
    };
    window.onCinematicLoginSuccess = onCinematicLoginSuccess;
    this.events.once('shutdown', () => {
      this._level01EntryAttempt = null;
      if (window.onCinematicLoginSuccess === onCinematicLoginSuccess) {
        delete window.onCinematicLoginSuccess;
      }
    });
  }

  async finishCinematic(video) {
    if (this._finishingCinematic) return;
    this._finishingCinematic = true;
    localStorage.setItem('bh_cinematic_seen', 'true');
    const status = this.add.text(this.cameras.main.centerX, this.cameras.main.centerY,
      'Preparing Level 01... Tap here or press ESC to return', {
        font: '24px Arial',
        color: '#fff',
        backgroundColor: '#222',
        padding: { x: 12, y: 8 }
      }).setOrigin(0.5).setDepth(100).setInteractive({ useHandCursor: true });
    status.on('pointerdown', () => {
      if (video && video.destroy) video.destroy();
      this.scene.start('SplashScene');
    });
    try {
      const email = localStorage.getItem('email');
      const splash = this.scene.get('SplashScene');
      if (!email || localStorage.getItem('user_logged_in') !== 'true' ||
          !splash || typeof splash.handleLevel01Click !== 'function') {
        throw new Error('Unable to prepare Level 01: login or SplashScene is unavailable.');
      }
      const started = await splash.handleLevel01Click(email, null, null, this);
      if (!started && this.sys.settings.active) {
        status.setText('Unable to enter Level 01. Tap here or press ESC to return.');
        console.error('Cinematic could not start Level01Scene.');
      }
    } catch (error) {
      console.error('Cinematic transition failed:', error);
      if (this.sys.settings.active) {
        status.setText('Unable to enter Level 01. Tap here or press ESC to return.');
      }
    } finally {
      if (this.sys.settings.active) this._finishingCinematic = false;
    }
  }
 
}