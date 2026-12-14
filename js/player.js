/* ============ REPRODUCTOR EMBY PREMIUM (video + embed) ============ */
const EMBY_PLAYER = {
  media: null,
  container: null,
  controls: null,
  hls: null,
  isPlaying: false,
  hideTimer: null,
  url: '',
  title: '',
  type: '',

  init(containerId, url, type, title) {
    this.url = url;
    this.type = type;
    this.title = title;
    this.container = document.getElementById(containerId);
    if (!this.container) return;
    this.render();
    if (type === 'embed') this.setupEmbed();
    else this.setupVideo();
  },

  render() {
    const isEmbed = this.type === 'embed';
    this.container.innerHTML = `
      <div class="emby-player">
        ${isEmbed
          ? `<iframe id="embyIframe" class="emby-iframe" src="${this.url}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
          : `<video id="embyVideo" class="emby-video" playsinline preload="metadata"></video>`
        }

        <!-- Título + cerrar (siempre visible) -->
        <div class="emby-title-bar">
          <button class="emby-btn emby-close-btn" onclick="closePlayer()"><i class="fas fa-arrow-left"></i></button>
          <span class="emby-title-text">${this.title}</span>
          ${isEmbed ? '<button class="emby-btn" onclick="EMBY_PLAYER.toggleFullscreen()"><i class="fas fa-expand"></i></button>' : ''}
        </div>

        ${isEmbed ? '' : this.videoControlsHTML()}
      </div>
    `;

    if (isEmbed) {
      this.media = document.getElementById('embyIframe');
      this.bindEmbedEvents();
    } else {
      this.media = document.getElementById('embyVideo');
      this.controls = document.getElementById('embyControls');
      this.bindVideoEvents();
    }
  },

  videoControlsHTML() {
    return `
      <div class="emby-controls" id="embyControls">
        <div class="emby-progress-container" id="embyProgressContainer">
          <div class="emby-progress-bg">
            <div class="emby-progress-fill" id="embyProgressFill"></div>
          </div>
          <div class="emby-progress-thumb" id="embyThumb"></div>
        </div>
        <div class="emby-controls-bottom">
          <div class="emby-controls-left">
            <button class="emby-btn" id="embyPlayBtn"><i class="fas fa-play" id="embyPlayIcon"></i></button>
            <button class="emby-btn" id="embySkipBack"><i class="fas fa-undo-alt"></i><span class="emby-skip-num">10</span></button>
            <button class="emby-btn" id="embySkipFwd"><i class="fas fa-redo-alt"></i><span class="emby-skip-num">10</span></button>
            <div class="emby-volume-wrap">
              <button class="emby-btn" id="embyVolumeBtn"><i class="fas fa-volume-up" id="embyVolumeIcon"></i></button>
              <input type="range" class="emby-volume-slider" id="embyVolumeSlider" min="0" max="1" step="0.05" value="1">
            </div>
            <div class="emby-time"><span id="embyTimeCurrent">0:00</span><span class="emby-time-sep">/</span><span id="embyTimeDuration">0:00</span></div>
          </div>
          <div class="emby-controls-right">
            <button class="emby-btn" id="embyFullscreenBtn"><i class="fas fa-expand"></i></button>
          </div>
        </div>
        <div class="emby-center-play" id="embyCenterPlay"><div class="emby-center-play-btn"><i class="fas fa-play"></i></div></div>
        <div class="emby-loading" id="embyLoading"><div class="emby-spinner"></div></div>
      </div>`;
  },

  setupVideo() {
    const v = this.media;
    if (this.url.includes('.m3u8')) {
      if (v.canPlayType('application/vnd.apple.mpegurl')) {
        v.src = this.url;
      } else if (window.Hls && Hls.isSupported()) {
        this.hls = new Hls();
        this.hls.loadSource(this.url);
        this.hls.attachMedia(v);
      } else {
        v.src = this.url;
      }
    } else {
      v.src = this.url;
    }
    v.volume = 1;
    v.play().then(() => { this.isPlaying = true; this.updatePlayIcon(); this.startHideTimer(); })
      .catch(() => this.showCenterPlay());
  },

  setupEmbed() {
    // Embed: el iframe se reproduce solo. No hay controles de video.
    this.media.addEventListener('load', () => {
      const l = document.getElementById('embyLoading');
      if (l) l.style.opacity = '0';
    });
  },

  bindEmbedEvents() {
    document.addEventListener('keydown', this.handleKey);
  },

  bindVideoEvents() {
    const v = this.media;
    v.addEventListener('play', () => { this.isPlaying = true; this.updatePlayIcon(); this.hideCenterPlay(); });
    v.addEventListener('pause', () => { this.isPlaying = false; this.updatePlayIcon(); this.showCenterPlay(); });
    v.addEventListener('timeupdate', () => this.updateProgress());
    v.addEventListener('loadedmetadata', () => this.updateDuration());
    v.addEventListener('waiting', () => this.showLoading());
    v.addEventListener('playing', () => this.hideLoading());
    v.addEventListener('click', () => this.togglePlay());
    const pc = document.getElementById('embyProgressContainer');
    if (pc) pc.addEventListener('click', (e) => this.seekTo(e));
    const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
    bind('embyPlayBtn', () => this.togglePlay());
    bind('embyCenterPlay', () => this.togglePlay());
    bind('embySkipBack', () => this.skip(-10));
    bind('embySkipFwd', () => this.skip(10));
    bind('embyVolumeBtn', () => this.toggleMute());
    bind('embyFullscreenBtn', () => this.toggleFullscreen());
    const vs = document.getElementById('embyVolumeSlider');
    if (vs) vs.addEventListener('input', (e) => { v.volume = e.target.value; v.muted = false; });
    document.addEventListener('keydown', this.handleKey);
    this.container.addEventListener('mousemove', () => this.showControls());
    this.container.addEventListener('mouseleave', () => { if (this.isPlaying) this.startHideTimer(); });
  },

  handleKey: (e) => {
    const p = EMBY_PLAYER;
    if (!p.media) return;
    switch (e.key) {
      case ' ': case 'k': if (p.type !== 'embed') { e.preventDefault(); p.togglePlay(); } break;
      case 'ArrowLeft': if (p.type !== 'embed') p.skip(-10); break;
      case 'ArrowRight': if (p.type !== 'embed') p.skip(10); break;
      case 'ArrowUp': if (p.type !== 'embed') { e.preventDefault(); p.changeVolume(0.1); } break;
      case 'ArrowDown': if (p.type !== 'embed') { e.preventDefault(); p.changeVolume(-0.1); } break;
      case 'f': p.toggleFullscreen(); break;
      case 'm': if (p.type !== 'embed') p.toggleMute(); break;
      case 'Escape': closePlayer(); break;
    }
  },

  togglePlay() { if (this.media && this.media.tagName === 'VIDEO') { this.media.paused ? this.media.play() : this.media.pause(); } },
  updatePlayIcon() { const i = document.getElementById('embyPlayIcon'); if (i) i.className = this.isPlaying ? 'fas fa-pause' : 'fas fa-play'; },
  showCenterPlay() { const el = document.getElementById('embyCenterPlay'); if (el) { el.style.opacity = '1'; el.style.pointerEvents = 'auto'; } },
  hideCenterPlay() { const el = document.getElementById('embyCenterPlay'); if (el) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; } },
  showLoading() { const el = document.getElementById('embyLoading'); if (el) el.style.opacity = '1'; },
  hideLoading() { const el = document.getElementById('embyLoading'); if (el) el.style.opacity = '0'; },
  updateProgress() {
    if (!this.media || this.media.tagName !== 'VIDEO') return;
    const pct = (this.media.currentTime / this.media.duration) * 100 || 0;
    const f = document.getElementById('embyProgressFill');
    const t = document.getElementById('embyThumb');
    const tc = document.getElementById('embyTimeCurrent');
    if (f) f.style.width = pct + '%';
    if (t) t.style.left = pct + '%';
    if (tc) tc.textContent = this.formatTime(this.media.currentTime);
  },
  updateDuration() { const td = document.getElementById('embyTimeDuration'); if (td) td.textContent = this.formatTime(this.media.duration); },
  seekTo(e) { if (!this.media || this.media.tagName !== 'VIDEO') return; const r = e.currentTarget.getBoundingClientRect(); this.media.currentTime = ((e.clientX - r.left) / r.width) * this.media.duration; },
  skip(s) { if (this.media && this.media.tagName === 'VIDEO') this.media.currentTime = Math.max(0, Math.min(this.media.duration, this.media.currentTime + s)); },
  changeVolume(d) { if (this.media && this.media.tagName === 'VIDEO') { this.media.volume = Math.max(0, Math.min(1, this.media.volume + d)); this.media.muted = false; this.updateVolumeIcon(); } },
  toggleMute() { if (this.media && this.media.tagName === 'VIDEO') { this.media.muted = !this.media.muted; this.updateVolumeIcon(); } },
  updateVolumeIcon() {
    if (!this.media || this.media.tagName !== 'VIDEO') return;
    const icon = document.getElementById('embyVolumeIcon');
    const slider = document.getElementById('embyVolumeSlider');
    const vol = this.media.muted ? 0 : this.media.volume;
    if (icon) icon.className = vol === 0 ? 'fas fa-volume-mute' : vol < 0.5 ? 'fas fa-volume-down' : 'fas fa-volume-up';
    if (slider) slider.value = vol;
  },
  toggleFullscreen() {
    const el = this.container;
    if (!document.fullscreenElement) { el.requestFullscreen?.() || el.webkitRequestFullscreen?.(); }
    else { document.exitFullscreen?.() || document.webkitExitFullscreen?.(); }
  },
  showControls() { if (this.controls) { this.controls.style.opacity = '1'; this.controls.style.pointerEvents = 'auto'; } this.startHideTimer(); },
  hideControls() { if (this.controls && this.isPlaying) { this.controls.style.opacity = '0'; this.controls.style.pointerEvents = 'none'; } },
  startHideTimer() { clearTimeout(this.hideTimer); this.hideTimer = setTimeout(() => this.hideControls(), 3000); },
  formatTime(s) { if (!s || isNaN(s)) return '0:00'; const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60); return h > 0 ? `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}` : `${m}:${String(sec).padStart(2,'0')}`; },
  destroy() {
    if (this.hls) { this.hls.destroy(); this.hls = null; }
    if (this.media) { if (this.media.tagName === 'VIDEO') { this.media.pause(); this.media.src = ''; } }
    if (this.container) this.container.innerHTML = '';
    document.removeEventListener('keydown', this.handleKey);
    clearTimeout(this.hideTimer);
  }
};

// Override openPlayer para usar Emby (recibe el tipo desde app.js)
window.openPlayer = function (title, url, type) {
  const modal = document.getElementById('playerModal');
  if (modal) modal.classList.add('active');
  document.body.style.overflow = 'hidden';
  setTimeout(() => EMBY_PLAYER.init('playerContainer', url, type, title), 100);
};

// closePlayer reutiliza destroy
const _origClose = window.closePlayer;
window.closePlayer = function () {
  EMBY_PLAYER.destroy();
  const m = document.getElementById('playerModal');
  if (m) m.classList.remove('active');
  document.body.style.overflow = '';
};

console.log('✅ Emby Player (video + embed) cargado');
