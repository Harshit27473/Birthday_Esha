import { STORY_CONFIG } from '../config/story.js';

const STORAGE_KEY = 'esha_harshit_custom_photos_v1';

function readFileAsCompressedDataURL(file, maxDim = 1400) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export class UIController {
  constructor({ experience, soundscape }) {
    this.experience = experience;
    this.soundscape = soundscape;

    this.preloader = document.getElementById('preloader');
    this.preloaderBar = document.getElementById('preloader-bar');
    this.preloaderPercent = document.getElementById('preloader-percent');
    this.enterBtn = document.getElementById('enter-btn');

    this.cursor = document.getElementById('cursor');
    this.cursorArrow = document.getElementById('cursor-arrow');
    this.cursorTrail = document.getElementById('cursor-trail');
    this.cursorLabel = document.getElementById('cursor-label');

    this.chapterRail = document.getElementById('chapter-rail');
    this.mobileDots = document.getElementById('mobile-dots');
    this.storyOverlay = document.getElementById('story-overlay');
    this.chapterBadge = document.getElementById('chapter-badge');
    this.chapterHeading = document.getElementById('chapter-heading');
    this.chapterPoetics = document.getElementById('chapter-poetics');

    this.scrollCue = document.getElementById('scroll-cue');
    this.progressChapter = document.getElementById('progress-chapter');
    this.miniProgressFill = document.getElementById('mini-progress-fill');

    this.heartStudio = document.getElementById('heart-studio');
    this.makeWishBtn = document.getElementById('make-wish-btn');
    this.wishToast = document.getElementById('wish-toast');

    this.wishModal = document.getElementById('wish-modal');
    this.wishClose = document.getElementById('wish-close');
    this.wishList = document.getElementById('wish-list');
    this.customWishForm = document.getElementById('custom-wish-form');
    this.customWishInput = document.getElementById('custom-wish-input');

    this.soundToggleBtn = document.getElementById('sound-toggle-btn');
    this.soundLabel = document.getElementById('sound-label');
    this.letterShortcutBtn = document.getElementById('letter-shortcut-btn');
    this.openLetterBtn = document.getElementById('open-letter-btn');
    this.ironmanToggleBtn = document.getElementById('ironman-toggle-btn');
    this.launchIronmanBtn = document.getElementById('launch-ironman-btn');
    this.photosStudioBtn = document.getElementById('photos-studio-btn');

    this.memoryModal = document.getElementById('memory-modal');
    this.bookFlipSheet = document.getElementById('book-flip-sheet');
    this.memoryClose = document.getElementById('memory-close');
    this.memoryImg = document.getElementById('memory-img');
    this.memoryDate = document.getElementById('memory-date');
    this.memoryTitle = document.getElementById('memory-title');
    this.memoryNote = document.getElementById('memory-note');
    this.memoryIndexLabel = document.getElementById('memory-index');
    this.memoryPrev = document.getElementById('memory-prev');
    this.memoryNext = document.getElementById('memory-next');
    this.memoryReplaceInput = document.getElementById('memory-replace-input');

    this.photosModal = document.getElementById('photos-modal');
    this.photosClose = document.getElementById('photos-close');
    this.photosDropzone = document.getElementById('photos-dropzone');
    this.photosBatchInput = document.getElementById('photos-batch-input');
    this.photosGrid = document.getElementById('photos-grid');

    this.letterModal = document.getElementById('letter-modal');
    this.letterClose = document.getElementById('letter-close');
    this.letterTitle = document.getElementById('letter-title');
    this.letterBody = document.getElementById('letter-body');
    this.letterSignature = document.getElementById('letter-signature');

    this.currentMemoryIndex = 0;
    this.railItems = [];
    this.mobileDotItems = [];
    this.savedPhotos = this.loadSavedPhotos();

    this.initCursor();
    this.initChapterRail();
    this.initLetterContent();
    this.initWishOptions();
    this.initWhatsAppLinks();
    this.initTogetherCounter();
    this.restoreSavedPhotos();
    this.bindUIEvents();
  }

  loadSavedPhotos() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  persistPhoto(index, dataUrl) {
    this.savedPhotos[index] = dataUrl;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.savedPhotos));
    } catch {
      // Ignore quota exceeded gracefully; in-memory texture still works for this session
    }
  }

  restoreSavedPhotos() {
    Object.entries(this.savedPhotos).forEach(([idxStr, dataUrl]) => {
      const idx = Number(idxStr);
      if (!Number.isNaN(idx) && dataUrl) {
        this.experience.applyCustomPhoto(idx, dataUrl);
      }
    });
  }

  initCursor() {
    let cx = -100;
    let cy = -100;
    let tx = -100;
    let ty = -100;
    let lastSpawnX = -100;
    let lastSpawnY = -100;

    // Setup high-DPI 2D canvas for sprinkling star particles
    const canvas = this.cursorTrail;
    const ctx = canvas ? canvas.getContext('2d') : null;
    const stars = [];
    const starColors = ['#ffe4b8', '#fff8eb', '#cfe4ff', '#f7d2a8'];

    const resizeTrail = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeTrail();
    window.addEventListener('resize', resizeTrail);

    const spawnSprinkle = (x, y, count = 2) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.4 + Math.random() * 1.4;
        stars.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + 0.35,
          size: 2.2 + Math.random() * 3.8,
          life: 1.0,
          decay: 0.02 + Math.random() * 0.022,
          rot: Math.random() * Math.PI,
          rotSpeed: (Math.random() - 0.5) * 0.09,
          color: starColors[Math.floor(Math.random() * starColors.length)],
        });
      }
      if (stars.length > 140) {
        stars.splice(0, stars.length - 140);
      }
    };

    const drawFourPointStar = (s) => {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.globalAlpha = Math.max(0, s.life * s.life);
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 8;

      const rOuter = s.size;
      const rInner = s.size * 0.24;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? rOuter : rInner;
        const a = (i / 8) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (this.cursorArrow) {
        this.cursorArrow.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      }
      const moved = Math.hypot(tx - lastSpawnX, ty - lastSpawnY);
      if (moved > 8) {
        spawnSprinkle(tx, ty, moved > 28 ? 3 : 1);
        lastSpawnX = tx;
        lastSpawnY = ty;
      }
    });

    window.addEventListener('pointerdown', (e) => {
      spawnSprinkle(e.clientX, e.clientY, 7);
    });

    const tick = () => {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      this.cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;

      if (ctx) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        for (let i = stars.length - 1; i >= 0; i--) {
          const s = stars[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vx *= 0.98;
          s.vy += 0.025;
          s.rot += s.rotSpeed;
          s.life -= s.decay;
          if (s.life <= 0) {
            stars.splice(i, 1);
          } else {
            drawFourPointStar(s);
          }
        }
      }
      requestAnimationFrame(tick);
    };
    tick();

    document.querySelectorAll('button, label, a').forEach((el) => {
      el.addEventListener('pointerenter', () => this.setCursorState({ interactive: true }));
      el.addEventListener('pointerleave', () => this.setCursorState({ interactive: false }));
    });
  }

  setCursorState({ interactive = false, dragging = false, label = '' }) {
    this.cursor.classList.toggle('is-interactive', interactive);
    this.cursor.classList.toggle('is-dragging', dragging);
    this.cursor.classList.toggle('has-label', Boolean(label));
    if (this.cursorArrow) {
      this.cursorArrow.classList.toggle('is-interactive', interactive);
    }
    this.cursorLabel.textContent = label;
  }

  initChapterRail() {
    STORY_CONFIG.chapters.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = idx === 0 ? 'rail-item is-active' : 'rail-item';
      btn.innerHTML = `<span class="rail-pip"></span><span>${ch.roman} ${ch.label}</span>`;
      btn.addEventListener('click', () => {
        this.experience.jumpToProgress(ch.t);
        this.soundscape.playChime(523.25 + idx * 55, 1.2);
      });
      btn.addEventListener('pointerenter', () => this.setCursorState({ interactive: true }));
      btn.addEventListener('pointerleave', () => this.setCursorState({ interactive: false }));
      this.chapterRail.appendChild(btn);
      this.railItems.push(btn);

      if (this.mobileDots) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = idx === 0 ? 'mobile-dot is-active' : 'mobile-dot';
        dot.setAttribute('aria-label', ch.label);
        dot.addEventListener('click', () => {
          this.experience.jumpToProgress(ch.t);
          this.soundscape.playChime(523.25 + idx * 55, 1.2);
        });
        this.mobileDots.appendChild(dot);
        this.mobileDotItems.push(dot);
      }
    });
  }

  initLetterContent() {
    const { title, paragraphs, signature } = STORY_CONFIG.letter;
    this.letterTitle.textContent = title;
    this.letterBody.innerHTML = paragraphs.map((p) => `<p>${p}</p>`).join('');
    this.letterSignature.textContent = signature;
  }

  initTogetherCounter() {
    const el = document.getElementById('together-counter');
    if (el) {
      el.textContent = STORY_CONFIG.couple.subtitle;
    }
  }

  initWhatsAppLinks() {
    const { whatsappNumber, whatsappMessage } = STORY_CONFIG.couple;
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;
    const finaleLink = document.getElementById('whatsapp-finale-link');
    const letterLink = document.getElementById('whatsapp-letter-link');
    if (finaleLink) finaleLink.href = url;
    if (letterLink) letterLink.href = url;
  }

  bindUIEvents() {
    this.enterBtn.addEventListener('click', () => {
      this.preloader.classList.add('is-hidden');
      this.experience.setEntered(true);
      const isOn = this.soundscape.enable();
      this.updateSoundButton(isOn);
      this.soundscape.playWishArpeggio();
    });

    this.soundToggleBtn.addEventListener('click', () => {
      const isOn = this.soundscape.toggle();
      this.updateSoundButton(isOn);
    });

    this.letterShortcutBtn.addEventListener('click', () => this.openLetterModal());
    this.openLetterBtn.addEventListener('click', () => this.openLetterModal());
    this.photosStudioBtn.addEventListener('click', () => this.openPhotosModal());

    this.letterClose.addEventListener('click', () => this.closeModals());
    this.memoryClose.addEventListener('click', () => this.closeModals());
    this.photosClose.addEventListener('click', () => this.closeModals());

    this.memoryPrev.addEventListener('click', () => this.stepMemory(-1));
    this.memoryNext.addEventListener('click', () => this.stepMemory(1));

    this.memoryReplaceInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const dataUrl = await readFileAsCompressedDataURL(file);
      this.experience.applyCustomPhoto(this.currentMemoryIndex, dataUrl);
      this.persistPhoto(this.currentMemoryIndex, dataUrl);
      this.memoryImg.src = dataUrl;
      e.target.value = '';
    });

    this.photosBatchInput.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      await this.handleBatchUpload(files);
      e.target.value = '';
    });

    this.photosDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.photosDropzone.classList.add('is-dragover');
    });
    this.photosDropzone.addEventListener('dragleave', () => {
      this.photosDropzone.classList.remove('is-dragover');
    });
    this.photosDropzone.addEventListener('drop', async (e) => {
      e.preventDefault();
      this.photosDropzone.classList.remove('is-dragover');
      const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith('image/'));
      await this.handleBatchUpload(files);
    });

    [this.memoryModal, this.letterModal, this.photosModal, this.wishModal].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeModals();
      });
    });

    this.wishClose.addEventListener('click', () => this.closeModals());

    this.customWishForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.customWishInput.value.trim();
      if (!text) {
        this.customWishInput.focus();
        return;
      }
      this.customWishInput.value = '';
      this.launchWishComet(text);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeModals();
    });

    document.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        this.experience.setSanctuaryPreset(btn.dataset.preset);
        this.soundscape.playChime(783.99, 1.0);
      });
    });

    this.makeWishBtn.addEventListener('click', () => {
      if (this.makeWishBtn.disabled) return;
      this.openWishModal();
    });

    this.ironmanToggleBtn?.addEventListener('click', () => {
      const active = this.experience.toggleIronMan();
      this.ironmanToggleBtn.classList.toggle('is-active', active);
      if (active) {
        this.soundscape.playStarkPowerUp();
        if (this.wishToast) {
          this.wishToast.textContent = '“I love you 3000” — Iron Man';
          this.wishToast.classList.add('is-visible');
          setTimeout(() => this.wishToast?.classList.remove('is-visible'), 3600);
        }
      }
    });

    this.launchIronmanBtn?.addEventListener('click', () => {
      this.closeModals();
      this.experience.jumpToProgress(0.985);
      this.experience.setIronManActive(true);
      this.ironmanToggleBtn?.classList.add('is-active');
      this.soundscape.playStarkPowerUp();
      if (this.wishToast) {
        this.wishToast.textContent = '“I love you 3000” — Iron Man';
        this.wishToast.classList.add('is-visible');
        setTimeout(() => this.wishToast?.classList.remove('is-visible'), 3800);
      }
    });
  }

  async handleBatchUpload(files) {
    for (let i = 0; i < files.length && i < STORY_CONFIG.memories.length; i++) {
      const dataUrl = await readFileAsCompressedDataURL(files[i]);
      this.experience.applyCustomPhoto(i, dataUrl);
      this.persistPhoto(i, dataUrl);
    }
    this.renderPhotosGrid();
  }

  renderPhotosGrid() {
    this.photosGrid.innerHTML = '';
    STORY_CONFIG.memories.forEach((mem, idx) => {
      const slot = document.createElement('label');
      slot.className = 'photo-slot';

      const img = document.createElement('img');
      img.src = mem.customDataUrl || (mem.hasRealPhoto ? mem.src : mem.fallbackDataUrl);
      img.alt = mem.title;

      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.hidden = true;
      input.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const dataUrl = await readFileAsCompressedDataURL(file);
        this.experience.applyCustomPhoto(idx, dataUrl);
        this.persistPhoto(idx, dataUrl);
        img.src = dataUrl;
      });

      const caption = document.createElement('div');
      caption.className = 'photo-slot-caption';
      caption.innerHTML = `<span>${mem.date}</span>${mem.title}`;

      slot.appendChild(img);
      slot.appendChild(input);
      slot.appendChild(caption);
      slot.addEventListener('pointerenter', () => this.setCursorState({ interactive: true }));
      slot.addEventListener('pointerleave', () => this.setCursorState({ interactive: false }));
      this.photosGrid.appendChild(slot);
    });
  }

  updateSoundButton(isOn) {
    this.soundToggleBtn.setAttribute('aria-pressed', String(isOn));
    this.soundLabel.textContent = isOn ? 'On' : 'Sound';
  }

  updatePreloader(percent, done) {
    this.preloaderBar.style.width = `${percent}%`;
    this.preloaderPercent.textContent = `${percent}%`;
    if (done) {
      this.enterBtn.disabled = false;
    }
  }

  updateProgress(progress, activeIdx) {
    this.miniProgressFill.style.width = `${Math.round(progress * 100)}%`;
    this.progressChapter.textContent = `0${activeIdx} / 0${STORY_CONFIG.chapters.length - 1}`;

    if (progress > 0.04) {
      this.scrollCue.classList.add('is-hidden');
    } else {
      this.scrollCue.classList.remove('is-hidden');
    }

    const isFinale = progress > 0.89;
    this.heartStudio.classList.toggle('is-visible', isFinale);
    this.heartStudio.setAttribute('aria-hidden', String(!isFinale));
    this.storyOverlay.classList.toggle('is-finale-compact', isFinale);
  }

  updateChapter(idx, chapter) {
    this.railItems.forEach((btn, i) => btn.classList.toggle('is-active', i === idx));
    this.mobileDotItems.forEach((dot, i) => dot.classList.toggle('is-active', i === idx));

    this.storyOverlay.style.opacity = '0';
    setTimeout(() => {
      this.chapterBadge.textContent = chapter.badge;
      this.chapterHeading.textContent = chapter.heading;
      this.chapterPoetics.textContent = chapter.poetics;
      this.storyOverlay.style.opacity = '1';
    }, 220);

    if (this.experience.isEntered) {
      this.soundscape.playChime(440 + idx * 65, 1.3);
    }
  }

  openMemoryModal(index) {
    this.currentMemoryIndex = index;
    const mem = STORY_CONFIG.memories[index];
    if (!mem) return;

    this.memoryDate.textContent = mem.date;
    this.memoryTitle.textContent = mem.title;
    this.memoryNote.textContent = mem.note;
    this.memoryIndexLabel.textContent = `${index + 1} / ${STORY_CONFIG.memories.length}`;
    this.memoryImg.src = mem.customDataUrl || (mem.hasRealPhoto ? mem.src : mem.fallbackDataUrl);
    this.memoryImg.alt = mem.title;

    this.memoryModal.classList.add('is-open');
    this.memoryModal.setAttribute('aria-hidden', 'false');
    this.experience.setModalOpen(true);
    this.soundscape.playChime(659.25, 1.2);
  }

  stepMemory(dir) {
    if (this.isFlippingPage) return;
    const total = STORY_CONFIG.memories.length;
    const nextIdx = (this.currentMemoryIndex + dir + total) % total;

    if (!this.bookFlipSheet) {
      this.openMemoryModal(nextIdx);
      return;
    }

    this.isFlippingPage = true;
    const animClass = dir > 0 ? 'is-flipping-next' : 'is-flipping-prev';
    this.bookFlipSheet.classList.remove('is-flipping-next', 'is-flipping-prev');
    void this.bookFlipSheet.offsetWidth;
    this.bookFlipSheet.classList.add(animClass);
    this.soundscape.playChime(dir > 0 ? 698.46 : 587.33, 0.7);

    // Swap page content cleanly when flipping sheet reaches 90° edge-on
    setTimeout(() => {
      this.openMemoryModal(nextIdx);
    }, 260);

    setTimeout(() => {
      this.bookFlipSheet.classList.remove('is-flipping-next', 'is-flipping-prev');
      this.isFlippingPage = false;
    }, 580);
  }

  openPhotosModal() {
    this.renderPhotosGrid();
    this.photosModal.classList.add('is-open');
    this.photosModal.setAttribute('aria-hidden', 'false');
    this.experience.setModalOpen(true);
  }

  initWishOptions() {
    if (!this.wishList) return;
    this.wishList.innerHTML = '';
    STORY_CONFIG.wishes.forEach((wishText) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wish-option-btn';
      btn.innerHTML = `<span>${wishText}</span><span class="wish-option-spark">&#10022;</span>`;
      btn.addEventListener('click', () => this.launchWishComet(wishText));
      btn.addEventListener('pointerenter', () => this.setCursorState({ interactive: true }));
      btn.addEventListener('pointerleave', () => this.setCursorState({ interactive: false }));
      this.wishList.appendChild(btn);
    });
  }

  launchWishComet(wishText) {
    this.closeModals();
    const span = this.makeWishBtn.querySelector('span');
    this.makeWishBtn.disabled = true;
    span.textContent = '✦ Comet Coming...';
    this.soundscape.playCometApproach();

    if (this.wishToast) {
      this.wishToast.textContent = `Sending wish: “${wishText}”`;
      this.wishToast.classList.add('is-visible');
    }

    this.experience.triggerWishBurst(() => {
      this.soundscape.playWishArpeggio();
      span.textContent = '✦ Wish Granted';
      if (this.wishToast) {
        this.wishToast.textContent = `✦ Wish Granted: “${wishText}”`;
      }
      setTimeout(() => {
        this.makeWishBtn.disabled = false;
        span.textContent = '✦ Make a Wish';
        this.wishToast?.classList.remove('is-visible');
      }, 3600);
    });
  }

  openWishModal() {
    this.wishModal.classList.add('is-open');
    this.wishModal.setAttribute('aria-hidden', 'false');
    this.experience.setModalOpen(true);
  }

  openLetterModal() {
    this.letterModal.classList.add('is-open');
    this.letterModal.setAttribute('aria-hidden', 'false');
    this.experience.setModalOpen(true);
    this.soundscape.playChime(587.33, 1.5);
  }

  closeModals() {
    [this.memoryModal, this.letterModal, this.photosModal, this.wishModal].forEach((m) => {
      if (!m) return;
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });
    this.experience.setModalOpen(false);
  }
}
