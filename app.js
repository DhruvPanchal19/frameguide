// FrameGuide - Camera Composition Assistant
// Optimized for iPhone 17 Pro

class FrameGuide {
  constructor() {
    this.video = document.getElementById('camera');
    this.canvas = document.getElementById('overlay');
    this.ctx = this.canvas.getContext('2d');
    this.currentStyle = 'thirds';
    this.currentZoom = 1.0;
    this.maxZoom = 1.0;
    this.facingMode = 'environment'; // Back camera first
    this.stream = null;
    this.guideTimeout = null;

    this.styleGuides = {
      thirds: {
        name: 'Rule of Thirds',
        guide: 'Align subject at grid intersections',
        lens: '1x Wide',
        angle: 'Eye-Level',
        angleDetail: 'Hold at eye level for natural, balanced framing',
        draw: (ctx, w, h) => this.drawThirds(ctx, w, h)
      },
      golden: {
        name: 'Golden Ratio',
        guide: 'Place key elements along golden lines',
        lens: '2x Telephoto',
        angle: 'Slightly Elevated',
        angleDetail: 'Shoot from slightly above for flattering proportions',
        draw: (ctx, w, h) => this.drawGolden(ctx, w, h)
      },
      spiral: {
        name: 'Golden Spiral',
        guide: 'Position subject at spiral focal point',
        lens: '3x Telephoto',
        angle: 'Low Angle',
        angleDetail: 'Shoot from below to create dynamic, powerful presence',
        draw: (ctx, w, h) => this.drawSpiral(ctx, w, h)
      },
      diagonal: {
        name: 'Diagonal',
        guide: 'Use leading lines to guide the eye',
        lens: '0.5x Ultra Wide',
        angle: 'Low to Ground',
        angleDetail: 'Get low and shoot along ground plane for dramatic depth',
        draw: (ctx, w, h) => this.drawDiagonal(ctx, w, h)
      },
      center: {
        name: 'Center',
        guide: 'Center subject for powerful symmetry',
        lens: '2x Telephoto',
        angle: 'Eye-Level',
        angleDetail: 'Face subject directly for commanding, symmetrical portrait',
        draw: (ctx, w, h) => this.drawCenter(ctx, w, h)
      },
      symmetry: {
        name: 'Symmetry',
        guide: 'Balance both sides for mirror effect',
        lens: '1x Wide',
        angle: 'Low Angle',
        angleDetail: 'Shoot from below to emphasize architectural symmetry',
        draw: (ctx, w, h) => this.drawSymmetry(ctx, w, h)
      }
    };

    this.init();
  }

  async init() {
    this.setupEventListeners();
    this.registerServiceWorker();
    await this.startCamera();
    this.setupPWAInstall();
  }

  async startCamera() {
    try {
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
      }

      const constraints = {
        video: {
          facingMode: this.facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      };

      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.video.srcObject = this.stream;

      await new Promise((resolve) => {
        this.video.onloadedmetadata = () => {
          this.video.play();
          resolve();
        };
      });

      // Get max zoom capability
      const track = this.stream.getVideoTracks()[0];
      const capabilities = track.getCapabilities();
      this.maxZoom = capabilities.zoom ? capabilities.zoom.max : 1.0;

      this.resizeCanvas();
      this.drawGuide();
    } catch (err) {
      console.error('Camera error:', err);
      this.showError('Unable to access camera. Please grant permission.');
    }
  }

  async flipCamera() {
    this.facingMode = this.facingMode === 'environment' ? 'user' : 'environment';
    await this.startCamera();
  }

  resizeCanvas() {
    const container = document.getElementById('camera-container');
    this.canvas.width = container.clientWidth;
    this.canvas.height = container.clientHeight;
  }

  drawGuide() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Draw guide overlay
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 4]);

    const guide = this.styleGuides[this.currentStyle];
    if (guide) {
      guide.draw(ctx, w, h);
    }

    // Draw safe area indicators
    this.drawSafeArea(ctx, w, h);
  }

  drawThirds(ctx, w, h) {
    // Vertical lines
    for (let i = 1; i < 3; i++) {
      const x = (w / 3) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Horizontal lines
    for (let i = 1; i < 3; i++) {
      const y = (h / 3) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Draw intersection points
    ctx.fillStyle = 'rgba(255, 149, 0, 0.6)';
    for (let i = 1; i < 3; i++) {
      for (let j = 1; j < 3; j++) {
        const x = (w / 3) * i;
        const y = (h / 3) * j;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawGolden(ctx, w, h) {
    // Golden ratio ≈ 0.618
    const golden = 0.618;

    // Vertical lines
    const x1 = w * golden;
    const x2 = w * (1 - golden);
    ctx.beginPath();
    ctx.moveTo(x1, 0);
    ctx.lineTo(x1, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, 0);
    ctx.lineTo(x2, h);
    ctx.stroke();

    // Horizontal lines
    const y1 = h * golden;
    const y2 = h * (1 - golden);
    ctx.beginPath();
    ctx.moveTo(0, y1);
    ctx.lineTo(w, y1);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, y2);
    ctx.lineTo(w, y2);
    ctx.stroke();

    // Draw golden ratio points
    ctx.fillStyle = 'rgba(255, 149, 0, 0.6)';
    const points = [
      [x1, y1], [x2, y1],
      [x1, y2], [x2, y2]
    ];
    points.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawSpiral(ctx, w, h) {
    const cx = w * 0.8;
    const cy = h * 0.2;
    const size = Math.min(w, h) * 0.6;

    ctx.beginPath();
    for (let i = 0; i < 720; i++) {
      const angle = (i * Math.PI) / 180;
      const r = size * Math.pow(0.99, i / 10);
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Focal point
    ctx.fillStyle = 'rgba(255, 149, 0, 0.8)';
    ctx.beginPath();
    ctx.arc(cx - size * 0.3, cy + size * 0.3, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  drawDiagonal(ctx, w, h) {
    // Main diagonals
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(0, h);
    ctx.stroke();

    // Additional diagonal guides
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.3);
    ctx.lineTo(w, h * 0.7);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, h * 0.7);
    ctx.lineTo(w, h * 0.3);
    ctx.stroke();
  }

  drawCenter(ctx, w, h) {
    // Center crosshair
    const cx = w / 2;
    const cy = h / 2;
    const size = Math.min(w, h) * 0.15;

    ctx.beginPath();
    ctx.moveTo(cx - size, cy);
    ctx.lineTo(cx + size, cy);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx, cy + size);
    ctx.stroke();

    // Center circle
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.6, 0, Math.PI * 2);
    ctx.stroke();

    // Center point
    ctx.fillStyle = 'rgba(255, 149, 0, 0.8)';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSymmetry(ctx, w, h) {
    // Vertical center line
    const cx = w / 2;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    // Horizontal center line
    const cy = h / 2;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.stroke();

    // Corner brackets
    const bracketSize = 30;
    const margin = 40;

    // Top-left
    ctx.beginPath();
    ctx.moveTo(margin, margin + bracketSize);
    ctx.lineTo(margin, margin);
    ctx.lineTo(margin + bracketSize, margin);
    ctx.stroke();

    // Top-right
    ctx.beginPath();
    ctx.moveTo(w - margin - bracketSize, margin);
    ctx.lineTo(w - margin, margin);
    ctx.lineTo(w - margin, margin + bracketSize);
    ctx.stroke();

    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(margin, h - margin - bracketSize);
    ctx.lineTo(margin, h - margin);
    ctx.lineTo(margin + bracketSize, h - margin);
    ctx.stroke();

    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(w - margin - bracketSize, h - margin);
    ctx.lineTo(w - margin, h - margin);
    ctx.lineTo(w - margin, h - margin - bracketSize);
    ctx.stroke();
  }

  drawSafeArea(ctx, w, h) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;

    // Draw safe area rectangle
    const margin = 40;
    ctx.strokeRect(margin, margin, w - margin * 2, h - margin * 2);
    ctx.setLineDash([8, 4]);
  }

  setStyle(styleName, suggestedZoom = 1.0) {
    if (this.styleGuides[styleName]) {
      this.currentStyle = styleName;
      this.currentZoom = Math.min(suggestedZoom, this.maxZoom);
      this.drawGuide();
      this.updateUI();
      this.applyZoom();
      this.showSuggestion();
    }
  }

  async applyZoom() {
    try {
      const track = this.stream.getVideoTracks()[0];
      const capabilities = track.getCapabilities();

      if (capabilities.zoom) {
        const zoomLevel = Math.min(this.currentZoom, capabilities.zoom.max);
        await track.applyConstraints({
          advanced: [{ zoom: zoomLevel }]
        });
      }
    } catch (err) {
      console.warn('Zoom not supported:', err);
    }
  }

  async zoomIn() {
    if (this.currentZoom < this.maxZoom) {
      this.currentZoom = Math.min(this.currentZoom + 0.5, this.maxZoom);
      await this.applyZoom();
      this.updateUI();
      this.showZoomIndicator();
    }
  }

  async zoomOut() {
    if (this.currentZoom > 1.0) {
      this.currentZoom = Math.max(this.currentZoom - 0.5, 1.0);
      await this.applyZoom();
      this.updateUI();
      this.showZoomIndicator();
    }
  }

  updateUI() {
    document.getElementById('zoom-level').textContent = `${this.currentZoom.toFixed(1)}×`;
    document.getElementById('style-name').textContent = this.styleGuides[this.currentStyle].name;

    // Update active style buttons
    document.querySelectorAll('.style-option').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.style === this.currentStyle);
    });

    // Update modal options
    document.querySelectorAll('.modal-option').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.style === this.currentStyle);
    });
  }

  showZoomIndicator() {
    const indicator = document.getElementById('zoom-indicator');
    indicator.textContent = `${this.currentZoom.toFixed(1)}×`;
    indicator.classList.add('visible');

    clearTimeout(this.zoomTimeout);
    this.zoomTimeout = setTimeout(() => {
      indicator.classList.remove('visible');
    }, 1500);
  }

  showGuideInfo(text) {
    const info = document.getElementById('guide-info');
    document.getElementById('guide-text').textContent = text;
    info.classList.add('visible');

    clearTimeout(this.guideTimeout);
    this.guideTimeout = setTimeout(() => {
      info.classList.remove('visible');
    }, 3000);
  }

  showSuggestion() {
    const guide = this.styleGuides[this.currentStyle];
    if (!guide) return;

    const lensEl = document.getElementById('suggestion-lens');
    const angleEl = document.getElementById('suggestion-angle');
    const angleDetailEl = document.getElementById('suggestion-angle-detail');

    if (lensEl) lensEl.textContent = guide.lens;
    if (angleEl) angleEl.textContent = guide.angle;
    if (angleDetailEl) angleDetailEl.textContent = guide.angleDetail;

    const panel = document.getElementById('suggestion-panel');
    if (panel) panel.classList.add('visible');
  }

  hideSuggestion() {
    const panel = document.getElementById('suggestion-panel');
    if (panel) panel.classList.remove('visible');
  }

  capturePhoto() {
    const flash = document.getElementById('flash-overlay');
    flash.classList.add('flash');
    setTimeout(() => flash.classList.remove('flash'), 100);

    // In a full implementation, this would capture the video frame
    // and save to Photos. For now, we just show the flash effect.
    this.showGuideInfo('Photo captured! 📸');
  }

  showError(message) {
    this.showGuideInfo(message);
  }

  setupEventListeners() {
    // Style picker
    document.querySelectorAll('.style-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const style = btn.dataset.style;
        const zoom = parseFloat(btn.dataset.zoom) || 1.0;
        this.setStyle(style, zoom);
      });
    });

    // Preset picker
    document.querySelectorAll('.preset-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const style = btn.dataset.style;
        const zoom = parseFloat(btn.dataset.zoom) || 1.0;
        this.setStyle(style, zoom);
      });
    });

    // Modal options
    document.querySelectorAll('.modal-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const style = btn.dataset.style;
        const zoom = parseFloat(btn.dataset.zoom) || 1.0;
        this.setStyle(style, zoom);
        this.closeModal();
      });
    });

    // Zoom controls
    document.getElementById('zoom-in').addEventListener('click', () => this.zoomIn());
    document.getElementById('zoom-out').addEventListener('click', () => this.zoomOut());

    // Capture
    document.getElementById('btn-capture').addEventListener('click', () => this.capturePhoto());

    // Flip camera
    document.getElementById('btn-flip').addEventListener('click', () => this.flipCamera());

    // Style modal
    document.getElementById('btn-style').addEventListener('click', () => this.openModal());
    document.getElementById('modal-close').addEventListener('click', () => this.closeModal());

    // Window resize
    window.addEventListener('resize', () => {
      this.resizeCanvas();
      this.drawGuide();
    });

    // Prevent default touch behaviors
    document.addEventListener('touchmove', (e) => {
      if (e.target.closest('#style-picker, #preset-picker, .modal-content')) {
        return;
      }
      e.preventDefault();
    }, { passive: false });

    // Keyboard shortcuts (for testing on desktop)
    document.addEventListener('keydown', (e) => {
      switch(e.key) {
        case '1': this.setStyle('thirds'); break;
        case '2': this.setStyle('golden'); break;
        case '3': this.setStyle('spiral'); break;
        case '4': this.setStyle('diagonal'); break;
        case '5': this.setStyle('center'); break;
        case '6': this.setStyle('symmetry'); break;
        case '+':
        case '=': this.zoomIn(); break;
        case '-': this.zoomOut(); break;
        case ' ': e.preventDefault(); this.capturePhoto(); break;
        case 'f': this.flipCamera(); break;
      }
    });
  }

  openModal() {
    document.getElementById('style-modal').classList.remove('hidden');
  }

  closeModal() {
    document.getElementById('style-modal').classList.add('hidden');
  }

  async registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      try {
        await navigator.serviceWorker.register('/sw.js');
        console.log('Service Worker registered');
      } catch (err) {
        console.warn('Service Worker registration failed:', err);
      }
    }
  }

  setupPWAInstall() {
    let deferredPrompt;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;

      // Show install button or prompt after a delay
      setTimeout(() => {
        if (deferredPrompt && !localStorage.getItem('pwa-install-dismissed')) {
          this.showInstallPrompt(deferredPrompt);
        }
      }, 30000); // Show after 30 seconds
    });

    window.addEventListener('appinstalled', () => {
      localStorage.setItem('pwa-install-dismissed', 'true');
      this.showGuideInfo('FrameGuide installed! 🎉');
    });
  }

  showInstallPrompt(deferredPrompt) {
    // Could show a custom install banner here
    console.log('PWA install available');
  }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new FrameGuide());
} else {
  new FrameGuide();
}
