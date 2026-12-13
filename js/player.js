/* ============ REPRODUCTOR EMBY PREMIUM ============ */
const EMBY_PLAYER = {
  video: null,
  container: null,
  controls: null,
  isPlaying: false,
  hideTimer: null,
  url: '',
  title: '',

  init(containerId, url, title) {
    this.url = url;
    this.title = title;
    this.container = document.getElementById(containerId);
    if (!this.container) return;
    
    this.container.innerHTML = `
      <div class="emby-player">
        <video id="embyVideo" class="emby-video" playsinline preload="metadata"></video>
        
        <div class="emby-controls" id="embyControls">
          <!-- Barra de progreso -->
          <div class="emby-progress-container" id="embyProgressContainer">
            <div class="emby-progress-bg">
              <div class="emby-progress-fill" id="embyProgressFill"></div>
            </div>
            <div class="emby-progress-thumb" id="embyThumb"></div>
          </div>

          <!-- Controles -->
          <div class="emby-controls-bottom">
            <div class="emby-controls-left">
              <button class="emby-btn" id="embyPlayBtn">
                <i class="fas fa-pause" id="embyPlayIcon"></i>
              </button>
              <button class="emby-btn" id="embySkipBack">
                <i class="fas fa-undo-alt"></i><span class="emby-skip-num">10</span>
              </button>
              <button class="emby-btn" id="embySkipFwd">
                <i class="fas fa-redo-alt"></i><span class="emby-skip-num">10</span>
              </button>
              <div class="emby-volume-wrap">
                <button class="emby-btn" id="embyVolumeBtn">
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
              <button class="emby-btn" id="embyFullscreenBtn">
                <i class="fas fa-expand"></i>
              </button>
            </div>
          </div>

          <!-- Título -->
          <div class="emby-title-bar">
            <button class="emby-btn emby-close-btn" onclick="closePlayer()">
              <i class="fas fa-arrow-left"></i>
            </button>
            <span class="emby-title-text">${title}</span>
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
        </div>
      </div>
    `;

    this.video = document.getElementById('embyVideo');
    this.controls = document.getElementById('embyControls');
    
    // Cargar video
    this.video.src = url;
    this.video.volume = 1;
    this.video.play().then(() => {
      this.isPlaying = true;
      this.updatePlayIcon();
      this.startHideTimer();
    }).catch(e => {
      console.log('Autoplay blocked:', e);
      this.showCenterPlay();
    });

    this.bindEvents();
  },

  bindEvents() {
    const v = this.video;
    v.addEventListener('play', () => { this.isPlaying = true; this.updatePlayIcon(); this.hideCenterPlay(); });
    v.addEventListener('pause', () => { this.isPlaying = false; this.updatePlayIcon(); this.showCenterPlay(); });
    v.addEventListener('timeupdate', () => this.updateProgress());
    v.addEventListener('loadedmetadata', () => this.updateDuration());
    v.addEventListener('waiting', () => this.showLoading());
    v.addEventListener('playing', () => this.hideLoading());
    v.addEventListener('click', () => this.togglePlay());

    // Progress bar
    const pc = document.getElementById('embyProgressContainer');
    if (pc) pc.addEventListener('click', (e) => this.seekTo(e));

    // Botones
    const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
    bind('embyPlayBtn', () => this.togglePlay());
    bind('embyCenterPlay', () => this.togglePlay());
    bind('embySkipBack', () => this.skip(-10));
    bind('embySkipFwd', () => this.skip(10));
    bind('embyVolumeBtn', () => this.toggleMute());
    bind('embyFullscreenBtn', () => this.toggleFullscreen());

    const vs = document.getElementById('embyVolumeSlider');
    if (vs) vs.addEventListener('input', (e) => { v.volume = e.target.value; v.muted = false; });

    // Teclado
    document.addEventListener('keydown', this.handleKey);

    // Auto-hide
    this.container.addEventListener('mousemove', () => this.showControls());
    this.container.addEventListener('mouseleave', () => { if (this.isPlaying) this.startHideTimer(); });
  },

  handleKey: (e) => {
    const p = EMBY_PLAYER;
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

  skip(seconds) {
    if (!this.video) return;
    this.video.currentTime = Math.max(0, Math.min(this.video.duration, this.video.currentTime + seconds));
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

  showControls() {
    if (this.controls) { this.controls.style.opacity = '1'; this.controls.style.pointerEvents = 'auto'; }
    this.startHideTimer();
  },

  hideControls() {
    if (this.controls && this.isPlaying) { this.controls.style.opacity = '0'; this.controls.style.pointerEvents = 'none'; }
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
    if (this.video) { this.video.pause(); this.video.src = ''; }
    if (this.container) this.container.innerHTML = '';
    document.removeEventListener('keydown', this.handleKey);
    clearTimeout(this.hideTimer);
  }
};

// Override openPlayer para usar Emby
window.openPlayer = function(title, url, type) {
  const modal = document.getElementById('playerModal');
  const container = document.getElementById('playerContainer');
  if (modal) modal.classList.add('active');
  document.body.style.overflow = 'hidden';
  setTimeout(() => EMBY_PLAYER.init('playerContainer', url, title), 100);
};

console.log('✅ Emby Player cargado');
