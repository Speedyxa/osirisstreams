/* ============ REPRODUCTOR PREMIUM ESTILO EMBY ============ */
const OSIRIS_PLAYER = {
  el: null,
  video: null,
  iframe: null,
  container: null,
  controls: null,
  progressBar: null,
  progressFill: null,
  timeCurrent: null,
  timeDuration: null,
  volumeSlider: null,
  volumeIcon: null,
  playBtn: null,
  centerPlay: null,
  hideTimer: null,
  isPlaying: false,
  isMuted: false,
  currentVolume: 1,
  url: '',
  type: '',
  title: '',

  init(containerId, url, type, title) {
    this.url = url;
    this.type = type;
    this.title = title;
    this.container = document.getElementById(containerId);
    if (!this.container) return;
    this.render();
    this.bindEvents();
    this.showControls();
  },

  render() {
    const isHLS = this.type === 'm3u8' || (this.url && this.url.includes('.m3u8'));
    this.container.innerHTML = `
      <div class="emby-player">
        ${isHLS 
          ? `<video id="embyVideo" class="emby-video" playsinline preload="metadata"></video>`
          : `<iframe id="embyIframe" class="emby-iframe" src="${this.url}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
        }
        
        ${!isHLS ? '' : `
        <div class="emby-controls" id="embyControls">
          <!-- Barra de progreso superior -->
          <div class="emby-progress-container" id="embyProgressContainer">
            <div class="emby-progress-bg">
              <div class="emby-progress-buffer" id="embyBuffer"></div>
              <div class="emby-progress-fill" id="embyProgressFill"></div>
            </div>
            <div class="emby-progress-thumb" id="embyThumb"></div>
            <div class="emby-progress-time" id="embyProgressTime">0:00</div>
          </div>

          <!-- Controles inferiores -->
          <div class="emby-controls-bottom">
            <div class="emby-controls-left">
              <button class="emby-btn" id="embyPlayBtn" title="Reproducir/Pausar">
                <i class="fas fa-pause" id="embyPlayIcon"></i>
              </button>
              <button class="emby-btn" id="embySkipBack" title="Retroceder 10s">
                <i class="fas fa-undo-alt"></i><span class="emby-skip-num">10</span>
              </button>
              <button class="emby-btn" id="embySkipFwd" title="Adelantar 10s">
                <i class="fas fa-redo-alt"></i><span class="emby-skip-num">10</span>
              </button>
              <div class="emby-volume-wrap">
                <button class="emby-btn" id="embyVolumeBtn" title="Volumen">
                  <i class="fas fa-volume-up" id="embyVolumeIcon"></i>
                </button>
                <input type="range" class="emby-volume-slider" id="embyVolumeSlider" min="0" max="1" step="0.05" value="1">
              </div>
              <div class="emby-time">
                <span id="embyTimeCurrent">0:00</span>
                <span class="emby-time-sep">/</span>
                <span id="embyTimeDuration">0:00</span>
              </div>
            </div>
            <div class="emby-controls-right">
              <button class="emby-btn" id="embySettingsBtn" title="Configuración">
                <i class="fas fa-cog"></i>
              </button>
              <button class="emby-btn" id="embyPipBtn" title="Picture in Picture">
                <i class="fas fa-clone"></i>
              </button>
              <button class="emby-btn" id="embyFullscreenBtn" title="Pantalla completa">
                <i class="fas fa-expand"></i>
              </button>
            </div>
          </div>

          <!-- Título -->
          <div class="emby-title-bar" id="embyTitleBar">
            <button class="emby-btn emby-close-btn" onclick="closePlayer()" title="Cerrar">
              <i class="fas fa-arrow-left"></i>
            </button>
            <span class="emby-title-text" id="embyTitleText">${this.title}</span>
          </div>

          <!-- Play central -->
          <div class="emby-center-play" id="embyCenterPlay">
            <div class="emby-center-play-btn">
              <i class="fas fa-play"></i>
            </div>
          </div>

          <!-- Loading -->
          <div class="emby-loading" id="embyLoading">
            <div class="emby-spinner"></div>
          </div>

          <!-- Settings panel -->
          <div class="emby-settings-panel" id="embySettingsPanel">
            <div class="emby-settings-header">
              <button class="emby-btn" id="embySettingsBack"><i class="fas fa-arrow-left"></i></button>
              <span>Configuración</span>
            </div>
            <div class="emby-settings-body" id="embySettingsBody">
              <div class="emby-setting-item" data-setting="speed">
                <i class="fas fa-tachometer-alt"></i>
                <span>Velocidad de reproducción</span>
                <span class="emby-setting-value" id="embySpeedValue">Normal</span>
                <i class="fas fa-chevron-right"></i>
              </div>
              <div class="emby-setting-item" data-setting="quality">
                <i class="fas fa-sliders-h"></i>
                <span>Calidad</span>
                <span class="emby-setting-value">Auto</span>
                <i class="fas fa-chevron-right"></i>
              </div>
            </div>
            <div class="emby-settings-sub" id="embySettingsSub" style="display:none">
              <div class="emby-settings-header">
                <button class="emby-btn" id="embySettingsSubBack"><i class="fas fa-arrow-left"></i></button>
                <span id="embySettingsSubTitle">Velocidad</span>
              </div>
              <div class="emby-settings-body" id="embySettingsSubBody"></div>
            </div>
          </div>
        </div>
        `}
      </div>
    `;

    if (isHLS) {
      this.video = document.getElementById('embyVideo');
      this.setupVideo();
    }
  },

  setupVideo() {
    const v = this.video;
    if (!v) return;
    
    // Cargar HLS
    if (this.url.includes('.m3u8')) {
      if (v.canPlayType('application/vnd.apple.mpegurl')) {
        v.src = this.url;
      } else if (window.Hls && Hls.isSupported()) {
        const hls = new Hls();
        hls.loadSource(this.url);
        hls.attachMedia(v);
        this.hls = hls;
      } else {
        v.src = this.url;
      }
    } else {
      v.src = this.url;
    }

    v.volume = 1;
    v.play().then(() => {
      this.isPlaying = true;
      this.updatePlayIcon();
      this.startHideTimer();
    }).catch(e => {
      console.log('Autoplay blocked:', e);
      this.showCenterPlay();
    });
  },

  bindEvents() {
    if (this.video) {
      const v = this.video;
      v.addEventListener('play', () => { this.isPlaying = true; this.updatePlayIcon(); this.hideCenterPlay(); });
      v.addEventListener('pause', () => { this.isPlaying = false; this.updatePlayIcon(); this.showCenterPlay(); this.showControls(); });
      v.addEventListener('timeupdate', () => this.updateProgress());
      v.addEventListener('loadedmetadata', () => this.updateDuration());
      v.addEventListener('waiting', () => this.showLoading());
      v.addEventListener('playing', () => this.hideLoading());
      v.addEventListener('ended', () => { this.isPlaying = false; this.updatePlayIcon(); this.showCenterPlay(); });
      v.addEventListener('volumechange', () => this.updateVolumeIcon());
      v.addEventListener('click', () => this.togglePlay());

      // Progress bar
      const pc = document.getElementById('embyProgressContainer');
      if (pc) {
        pc.addEventListener('click', (e) => this.seekTo(e));
        pc.addEventListener('mousemove', (e) => this.showProgressTime(e));
        pc.addEventListener('mouseleave', () => {
          const pt = document.getElementById('embyProgressTime');
          if (pt) pt.style.opacity = '0';
        });
      }

      // Botones
      const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
      bind('embyPlayBtn', () => this.togglePlay());
      bind('embyCenterPlay', () => this.togglePlay());
      bind('embySkipBack', () => this.skip(-10));
      bind('embySkipFwd', () => this.skip(10));
      bind('embyVolumeBtn', () => this.toggleMute());
      bind('embyFullscreenBtn', () => this.toggleFullscreen());
      bind('embyPipBtn', () => this.togglePip());
      bind('embySettingsBtn', () => this.toggleSettings());
      bind('embySettingsBack', () => this.closeSettings());
      bind('embySettingsSubBack', () => this.closeSettingsSub());

      const vs = document.getElementById('embyVolumeSlider');
      if (vs) vs.addEventListener('input', (e) => { v.volume = e.target.value; v.muted = false; });

      // Teclado
      document.addEventListener('keydown', this.handleKey);

      // Auto-hide
      this.container.addEventListener('mousemove', () => this.showControls());
      this.container.addEventListener('mouseleave', () => { if (this.isPlaying) this.startHideTimer(); });
      this.container.addEventListener('touchstart', () => this.showControls());
    }
  },

  handleKey: (e) => {
    const p = OSIRIS_PLAYER;
    if (!p.video) return;
    switch(e.key) {
      case ' ': case 'k': e.preventDefault(); p.togglePlay(); break;
      case 'ArrowLeft': p.skip(-10); break;
      case 'ArrowRight': p.skip(10); break;
      case 'ArrowUp': e.preventDefault(); p.changeVolume(0.1); break;
      case 'ArrowDown': e.preventDefault(); p.changeVolume(-0.1); break;
      case 'f': p.toggleFullscreen(); break;
      case 'm': p.toggleMute(); break;
      case 'Escape': closePlayer(); break;
    }
  },

  togglePlay() {
    if (!this.video) return;
    if (this.video.paused) { this.video.play(); } else { this.video.pause(); }
  },

  updatePlayIcon() {
    const icon = document.getElementById('embyPlayIcon');
    if (icon) icon.className = this.isPlaying ? 'fas fa-pause' : 'fas fa-play';
  },

  showCenterPlay() {
    const el = document.getElementById('embyCenterPlay');
    if (el) { el.style.opacity = '1'; el.style.pointerEvents = 'auto'; }
  },
  hideCenterPlay() {
    const el = document.getElementById('embyCenterPlay');
    if (el) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; }
  },

  showLoading() {
    const el = document.getElementById('embyLoading');
    if (el) el.style.opacity = '1';
  },
  hideLoading() {
    const el = document.getElementById('embyLoading');
    if (el) el.style.opacity = '0';
  },

  updateProgress() {
    if (!this.video) return;
    const pct = (this.video.currentTime / this.video.duration) * 100;
    const fill = document.getElementById('embyProgressFill');
    const thumb = document.getElementById('embyThumb');
    const tc = document.getElementById('embyTimeCurrent');
    if (fill) fill.style.width = pct + '%';
    if (thumb) thumb.style.left = pct + '%';
    if (tc) tc.textContent = this.formatTime(this.video.currentTime);
  },

  updateDuration() {
    if (!this.video) return;
    const td = document.getElementById('embyTimeDuration');
    if (td) td.textContent = this.formatTime(this.video.duration);
  },

  seekTo(e) {
    if (!this.video) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    this.video.currentTime = pct * this.video.duration;
  },

  showProgressTime(e) {
    if (!this.video) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    const time = pct * this.video.duration;
    const pt = document.getElementById('embyProgressTime');
    if (pt) { pt.textContent = this.formatTime(time); pt.style.opacity = '1'; pt.style.left = (e.clientX - rect.left) + 'px'; }
  },

  skip(seconds) {
    if (!this.video) return;
    this.video.currentTime = Math.max(0, Math.min(this.video.duration, this.video.currentTime + seconds));
    this.flashSkip(seconds);
  },

  flashSkip(seconds) {
    const el = document.getElementById('embyCenterPlay');
    if (!el) return;
    el.innerHTML = `<div class="emby-skip-flash">${seconds > 0 ? '+' : ''}${seconds}s</div>`;
    el.style.opacity = '1';
    setTimeout(() => {
      el.innerHTML = '<div class="emby-center-play-btn"><i class="fas fa-play"></i></div>';
      if (this.isPlaying) el.style.opacity = '0';
    }, 600);
  },

  changeVolume(delta) {
    if (!this.video) return;
    this.video.volume = Math.max(0, Math.min(1, this.video.volume + delta));
    this.video.muted = false;
  },

  toggleMute() {
    if (!this.video) return;
    this.video.muted = !this.video.muted;
    this.updateVolumeIcon();
  },

  updateVolumeIcon() {
    if (!this.video) return;
    const icon = document.getElementById('embyVolumeIcon');
    const slider = document.getElementById('embyVolumeSlider');
    const vol = this.video.muted ? 0 : this.video.volume;
    if (icon) {
      if (vol === 0) icon.className = 'fas fa-volume-mute';
      else if (vol < 0.5) icon.className = 'fas fa-volume-down';
      else icon.className = 'fas fa-volume-up';
    }
    if (slider) slider.value = vol;
  },

  toggleFullscreen() {
    const el = this.container;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.() || el.webkitRequestFullscreen?.();
    } else {
      document.exitFullscreen?.() || document.webkitExitFullscreen?.();
    }
  },

  togglePip() {
    if (!this.video) return;
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture();
    } else {
      this.video.requestPictureInPicture?.();
    }
  },

  toggleSettings() {
    const panel = document.getElementById('embySettingsPanel');
    if (panel) panel.classList.toggle('active');
  },
  closeSettings() {
    const panel = document.getElementById('embySettingsPanel');
    const sub = document.getElementById('embySettingsSub');
    if (panel) panel.classList.remove('active');
    if (sub) sub.style.display = 'none';
  },
  closeSettingsSub() {
    const sub = document.getElementById('embySettingsSub');
    if (sub) sub.style.display = 'none';
  },

  showControls() {
    const controls = document.getElementById('embyControls');
    const title = document.getElementById('embyTitleBar');
    if (controls) { controls.style.opacity = '1'; controls.style.pointerEvents = 'auto'; }
    if (title) title.style.opacity = '1';
    this.startHideTimer();
  },

  hideControls() {
    const controls = document.getElementById('embyControls');
    const title = document.getElementById('embyTitleBar');
    if (controls && this.isPlaying) { controls.style.opacity = '0'; controls.style.pointerEvents = 'none'; }
    if (title && this.isPlaying) title.style.opacity = '0';
  },

  startHideTimer() {
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.hideControls(), 3000);
  },

  formatTime(s) {
    if (!s || isNaN(s)) return '0:00';
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2,'0')}:${sec.toString().padStart(2,'0')}`;
    return `${m}:${sec.toString().padStart(2,'0')}`;
  },

  destroy() {
    if (this.hls) { this.hls.destroy(); this.hls = null; }
    if (this.video) { this.video.pause(); this.video.src = ''; }
    if (this.container) this.container.innerHTML = '';
    document.removeEventListener('keydown', this.handleKey);
    clearTimeout(this.hideTimer);
  }
};

/* ============ INTEGRACIÓN CON APP ============ */
// Override de openPlayer para usar el reproductor premium
const _origOpenPlayer = window.openPlayer;
window.openPlayerPremium = function(title, url, type) {
  const modal = document.getElementById('playerModal');
  const container = document.getElementById('playerContainer');
  const titleEl = document.getElementById('playerTitle');
  if (titleEl) titleEl.textContent = title;
  
  if (modal) modal.classList.add('active');
  document.body.style.overflow = 'hidden';
  
  // Inicializar reproductor premium
  setTimeout(() => {
    OSIRIS_PLAYER.init('playerContainer', url, type, title);
  }, 100);
};

// Reemplazar openPlayer original
window.openPlayer = window.openPlayerPremium;
