import { STORY_CONFIG } from '../config/story.js';

export class UIController {
  constructor({ experience, soundscape }) {
    this.experience = experience;
    this.soundscape = soundscape;

    this.preloader = document.getElementById('preloader');
    this.preloaderBar = document.getElementById('preloader-bar');
    this.preloaderPercent = document.getElementById('preloader-percent');
    this.enterBtn = document.getElementById('enter-btn');
    this.passwordGate = document.getElementById('password-gate');
    this.passwordInputRow = document.getElementById('password-input-row');
    this.entryPasswordInput = document.getElementById('entry-password-input');
    this.passwordEyeBtn = document.getElementById('password-eye-btn');
    this.passwordError = document.getElementById('password-error');

    this.cursor = document.getElementById('cursor');
    this.cursorDot = document.getElementById('cursor-dot');
    this.cursorRibbon = document.getElementById('cursor-ribbon');
    this.cursorLabel = document.getElementById('cursor-label');
    this.cursorButterfly = document.getElementById('cursor-butterfly');
    this.bfWingLeft = document.getElementById('bf-wing-left');
    this.bfWingRight = document.getElementById('bf-wing-right');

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
    this.restartJourneyBtn = document.getElementById('restart-journey-btn');
    this.brandHomeBtn = document.getElementById('brand-home-btn');
    this.cutCakeBtn = document.getElementById('cut-cake-btn');
    this.cakeActionBar = document.getElementById('cake-action-bar');
    this.sliceCakeNowBtn = document.getElementById('slice-cake-now-btn');
    this.closeCakeBtn = document.getElementById('close-cake-btn');
    this.themeButtons = Array.from(document.querySelectorAll('.theme-pill'));

    this.memoryModal = document.getElementById('memory-modal');
    this.bookFlipSheet = document.getElementById('book-flip-sheet');
    this.bookSheetFront = document.getElementById('book-sheet-front');
    this.bookSheetBack = document.getElementById('book-sheet-back');
    this.memoryClose = document.getElementById('memory-close');
    this.memoryImg = document.getElementById('memory-img');
    this.memoryDate = document.getElementById('memory-date');
    this.memoryTitle = document.getElementById('memory-title');
    this.memoryNote = document.getElementById('memory-note');
    this.memoryIndexLabel = document.getElementById('memory-index');
    this.memoryPrev = document.getElementById('memory-prev');
    this.memoryNext = document.getElementById('memory-next');

    this.letterModal = document.getElementById('letter-modal');
    this.letterClose = document.getElementById('letter-close');
    this.letterTitle = document.getElementById('letter-title');
    this.letterBody = document.getElementById('letter-body');
    this.letterSignature = document.getElementById('letter-signature');

    this.currentMemoryIndex = 0;
    this.railItems = [];
    this.mobileDotItems = [];

    this.initCursor();
    this.initChapterRail();
    this.initLetterContent();
    this.initWishOptions();
    this.initWhatsAppLinks();
    this.initTheme();
    this.bindUIEvents();
  }

  initTheme() {
    this.applyTheme('space', false);
  }

  applyTheme(themeId, playFeedback = true) {
    const theme = this.experience.setTheme(themeId);
    if (!theme) return;

    document.body.dataset.theme = themeId;
    this.soundscape.setTheme(themeId);

    this.themeButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.theme === themeId);
    });

    // Sync moon preset swatch, Iron Man 3000 toggle & finale labels with theme
    document.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.preset === theme.moonPreset);
    });
    this.ironmanToggleBtn?.classList.toggle('is-active', Boolean(theme.autoIronMan));
    if (this.closeCakeBtn) {
      this.closeCakeBtn.textContent = themeId === 'avengers' ? 'Back to Tower' : 'Back to Moon';
    }
    const finaleChapter = STORY_CONFIG.chapters[STORY_CONFIG.chapters.length - 1];
    const lastRailBtn = this.railItems[this.railItems.length - 1];
    const lastRailLabel = lastRailBtn?.querySelector('span:last-child');
    if (lastRailLabel && finaleChapter) {
      lastRailLabel.textContent =
        themeId === 'avengers'
          ? `${finaleChapter.roman} Tower`
          : `${finaleChapter.roman} ${finaleChapter.label}`;
    }

    if (playFeedback) {
      this.closeModals();
      this.syncCakeUI(false);
      this.experience.resetToStart();
      if (this.experience.isEntered) {
        this.soundscape.playChime(themeId === 'avengers' ? 587.33 : themeId === 'maxton' ? 659.25 : 783.99, 1.4);
      }
    }
  }

  syncCakeUI(isActive) {
    this.cutCakeBtn?.classList.toggle('is-active', isActive);
    this.cakeActionBar?.classList.toggle('is-visible', isActive);
    this.cakeActionBar?.setAttribute('aria-hidden', String(!isActive));

    if (isActive) {
      this.ironmanToggleBtn?.classList.remove('is-active');
      if (this.sliceCakeNowBtn) this.sliceCakeNowBtn.disabled = false;
      const span = this.sliceCakeNowBtn?.querySelector('span');
      if (span) span.textContent = 'Blow Candles & Cut';
      this.chapterBadge.textContent = 'HAPPY 23RD BIRTHDAY';
      this.chapterHeading.textContent = 'Make a Wish & Cut Your Cake';
    } else {
      const finale = STORY_CONFIG.chapters[STORY_CONFIG.chapters.length - 1];
      if (finale && this.experience.activeChapterIndex === STORY_CONFIG.chapters.length - 1) {
        const isAvengers = this.experience.themeId === 'avengers';
        this.chapterBadge.textContent = isAvengers ? 'STARK TOWER FINALE' : finale.badge;
        this.chapterHeading.textContent = isAvengers
          ? 'Even Avengers Tower shines for you.'
          : finale.heading;
      }
    }
  }

  handleCakeCut() {
    if (!this.experience.isCakeShown()) return;
    const span = this.sliceCakeNowBtn?.querySelector('span');
    if (span) span.textContent = '2003 → 23...';
    if (this.sliceCakeNowBtn) this.sliceCakeNowBtn.disabled = true;

    this.soundscape.playCakeCelebration?.();
    this.experience.cutCake(() => {
      if (this.sliceCakeNowBtn) this.sliceCakeNowBtn.disabled = false;
      if (span) span.textContent = 'Replay';
      if (this.wishToast) {
        this.wishToast.textContent = 'Happy 23rd Birthday, Esha.';
        this.wishToast.classList.add('is-visible');
        setTimeout(() => this.wishToast?.classList.remove('is-visible'), 4000);
      }
    });
  }

  initCursor() {
    const isTouchOnly =
      window.matchMedia?.('(pointer: coarse)').matches &&
      !window.matchMedia?.('(pointer: fine)').matches;

    if (isTouchOnly || !this.cursor) {
      if (this.cursorRibbon) this.cursorRibbon.style.display = 'none';
      return;
    }

    let cx = -100;
    let cy = -100;
    let bx = -100;
    let by = -100;
    let bAngle = 0;
    let flapPhase = 0;
    let flutterTime = 0;
    let hasMovedPointer = false;
    let tx = -100;
    let ty = -100;
    let rafId = null;

    const canvas = this.cursorRibbon;
    const ctx = canvas ? canvas.getContext('2d') : null;
    const trail = [];
    const maxPoints = 14;

    const resizeRibbon = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeRibbon();
    window.addEventListener('resize', resizeRibbon);

    const scheduleTick = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const getRibbonColor = () => {
      const theme = document.body.dataset.theme;
      if (theme === 'avengers') return '123, 232, 255';
      if (theme === 'maxton') return '235, 209, 151';
      return '255, 226, 189';
    };

    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!hasMovedPointer) {
        hasMovedPointer = true;
        cx = tx;
        cy = ty;
        bx = tx + 20;
        by = ty - 20;
        this.cursorButterfly?.classList.add('is-visible');
      }
      if (this.cursorDot) {
        this.cursorDot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      }
      trail.unshift({ x: tx, y: ty, life: 1.0 });
      if (trail.length > maxPoints) trail.pop();
      scheduleTick();
    });

    window.addEventListener('pointerdown', () => {
      this.cursor?.classList.add('is-pressed');
      this.cursorDot?.classList.add('is-pressed');
    });

    window.addEventListener('pointerup', () => {
      this.cursor?.classList.remove('is-pressed');
      this.cursorDot?.classList.remove('is-pressed');
    });

    const tick = () => {
      rafId = null;
      flutterTime += 0.032;

      const vx = tx - cx;
      const vy = ty - cy;
      cx += vx * 0.18;
      cy += vy * 0.18;

      const speed = Math.min(Math.hypot(vx, vy), 45);
      const stretch = 1 + speed * 0.008;
      const squeeze = 1 / Math.sqrt(stretch);
      const angle = Math.atan2(vy, vx);

      if (this.cursor) {
        this.cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) rotate(${angle}rad) scale(${stretch}, ${squeeze})`;
      }
      if (this.cursorLabel) {
        this.cursorLabel.style.transform = `rotate(${-angle}rad)`;
      }

      // Organic Butterfly flight orbiting just beside the cursor
      if (hasMovedPointer && this.cursorButterfly) {
        const hoverOffX = 20 + Math.sin(flutterTime * 1.15) * 6;
        const hoverOffY = -20 + Math.cos(flutterTime * 1.45) * 5;
        const bvx = tx + hoverOffX - bx;
        const bvy = ty + hoverOffY - by;
        bx += bvx * 0.085;
        by += bvy * 0.085;

        const bSpeed = Math.hypot(bvx, bvy);
        if (bSpeed > 0.6) {
          const targetAngle = Math.atan2(bvy, bvx) + Math.PI * 0.5;
          let diff = targetAngle - bAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          bAngle += diff * 0.14;
        } else {
          // Gentle perched tilt when resting
          bAngle += (-0.28 - bAngle) * 0.05;
        }

        flapPhase += 0.075 + Math.min(bSpeed, 28) * 0.012;
        const wingOpen = 0.3 + 0.7 * Math.abs(Math.cos(flapPhase));

        this.cursorButterfly.style.transform = `translate3d(${bx}px, ${by}px, 0) rotate(${bAngle}rad)`;
        if (this.bfWingLeft) this.bfWingLeft.style.transform = `scaleX(${wingOpen})`;
        if (this.bfWingRight) this.bfWingRight.style.transform = `scaleX(${wingOpen})`;
      }

      if (ctx) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= 0.07;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }

        if (trail.length > 1) {
          const rgb = getRibbonColor();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let i = 0; i < trail.length - 1; i++) {
            const p0 = trail[i];
            const p1 = trail[i + 1];
            const t = 1 - i / trail.length;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.strokeStyle = `rgba(${rgb}, ${p0.life * t * 0.42})`;
            ctx.lineWidth = Math.max(0.4, t * 2.4);
            ctx.stroke();
          }
        }
      }

      if (hasMovedPointer) {
        scheduleTick();
      }
    };

    document.querySelectorAll('button, label, a').forEach((el) => {
      el.addEventListener('pointerenter', () => this.setCursorState({ interactive: true }));
      el.addEventListener('pointerleave', () => this.setCursorState({ interactive: false }));
    });
  }

  setCursorState({ interactive = false, dragging = false, label = '' }) {
    this.cursor?.classList.toggle('is-interactive', interactive);
    this.cursor?.classList.toggle('is-dragging', dragging);
    this.cursor?.classList.toggle('has-label', Boolean(label));
    this.cursorDot?.classList.toggle('has-label', Boolean(label));
    if (this.cursorLabel) {
      this.cursorLabel.textContent = label;
    }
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

  initWhatsAppLinks() {
    const { whatsappNumber, whatsappMessage } = STORY_CONFIG.couple;
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;
    const finaleLink = document.getElementById('whatsapp-finale-link');
    const letterLink = document.getElementById('whatsapp-letter-link');
    if (finaleLink) finaleLink.href = url;
    if (letterLink) letterLink.href = url;
  }

  bindUIEvents() {
    this.passwordEyeBtn?.addEventListener('click', () => {
      if (!this.entryPasswordInput) return;
      const isHidden = this.entryPasswordInput.type === 'password';
      this.entryPasswordInput.type = isHidden ? 'text' : 'password';
      this.passwordEyeBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    });

    this.entryPasswordInput?.addEventListener('input', () => {
      this.passwordInputRow?.classList.remove('is-error');
      if (this.passwordError) this.passwordError.textContent = '';
    });

    const unlockExperience = () => {
      if (this.enterBtn.disabled) return;
      const entered = (this.entryPasswordInput?.value || '').trim().toLowerCase();
      if (entered !== 'harsha') {
        this.passwordInputRow?.classList.remove('is-error');
        void this.passwordInputRow?.offsetWidth;
        this.passwordInputRow?.classList.add('is-error');
        if (this.passwordError) {
          this.passwordError.textContent = 'Incorrect password. Hint: it’s you and me combined.';
        }
        this.entryPasswordInput?.focus();
        return;
      }

      if (this.passwordError) this.passwordError.textContent = '';
      this.entryPasswordInput?.blur();
      this.preloader.classList.add('is-hidden');
      this.experience.setEntered(true);
      const isOn = this.soundscape.enable();
      this.updateSoundButton(isOn);
      this.soundscape.playWishArpeggio();
    };

    if (this.passwordGate) {
      this.passwordGate.addEventListener('submit', (e) => {
        e.preventDefault();
        unlockExperience();
      });
    } else {
      this.enterBtn.addEventListener('click', unlockExperience);
    }

    this.soundToggleBtn.addEventListener('click', () => {
      const isOn = this.soundscape.toggle();
      this.updateSoundButton(isOn);
    });

    this.letterShortcutBtn.addEventListener('click', () => this.openLetterModal());
    this.openLetterBtn.addEventListener('click', () => this.openLetterModal());

    this.letterClose.addEventListener('click', () => this.closeModals());
    this.memoryClose.addEventListener('click', () => this.closeModals());

    this.memoryPrev.addEventListener('click', () => this.stepMemory(-1));
    this.memoryNext.addEventListener('click', () => this.stepMemory(1));

    [this.memoryModal, this.letterModal, this.wishModal].forEach((modal) => {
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

    this.themeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.applyTheme(btn.dataset.theme, true);
      });
    });

    this.restartJourneyBtn?.addEventListener('click', () => {
      this.closeModals();
      this.experience.jumpToProgress(0);
      this.soundscape.playChime(523.25, 1.2);
    });

    this.brandHomeBtn?.addEventListener('click', () => {
      this.closeModals();
      this.experience.jumpToProgress(0);
      this.soundscape.playChime(523.25, 1.2);
    });

    this.makeWishBtn.addEventListener('click', () => {
      if (this.makeWishBtn.disabled) return;
      this.openWishModal();
    });

    this.ironmanToggleBtn?.addEventListener('click', () => {
      const active = this.experience.toggleIronMan();
      this.ironmanToggleBtn.classList.toggle('is-active', active);
      if (active) {
        this.syncCakeUI(false);
        this.soundscape.playStarkPowerUp();
        if (this.wishToast) {
          this.wishToast.textContent = 'I love you 3000';
          this.wishToast.classList.add('is-visible');
          setTimeout(() => this.wishToast?.classList.remove('is-visible'), 3600);
        }
      }
    });

    this.launchIronmanBtn?.addEventListener('click', () => {
      this.closeModals();
      this.syncCakeUI(false);
      this.experience.jumpToProgress(0.985);
      this.experience.setIronManActive(true);
      this.ironmanToggleBtn?.classList.add('is-active');
      this.soundscape.playStarkPowerUp();
      if (this.wishToast) {
        this.wishToast.textContent = 'I love you 3000';
        this.wishToast.classList.add('is-visible');
        setTimeout(() => this.wishToast?.classList.remove('is-visible'), 3800);
      }
    });

    this.cutCakeBtn?.addEventListener('click', () => {
      const active = this.experience.toggleCake();
      this.syncCakeUI(active);
      if (active) {
        this.soundscape.playChime(659.25, 1.2);
        if (this.wishToast) {
          this.wishToast.textContent = 'Tap the cake or press Blow Candles & Cut.';
          this.wishToast.classList.add('is-visible');
          setTimeout(() => this.wishToast?.classList.remove('is-visible'), 3200);
        }
      }
    });

    this.sliceCakeNowBtn?.addEventListener('click', () => {
      this.handleCakeCut();
    });

    this.closeCakeBtn?.addEventListener('click', () => {
      this.experience.setCakeActive(false);
      this.syncCakeUI(false);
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
    const isCake = this.experience.isCakeShown();
    const showMoonDock = isFinale && !isCake;
    this.heartStudio.classList.toggle('is-visible', showMoonDock);
    this.heartStudio.setAttribute('aria-hidden', String(!showMoonDock));
    this.storyOverlay.classList.toggle('is-finale-compact', isFinale);
    const showCakeBar = isFinale && isCake;
    this.cakeActionBar?.classList.toggle('is-visible', showCakeBar);
    this.cakeActionBar?.setAttribute('aria-hidden', String(!showCakeBar));
  }

  updateChapter(idx, chapter) {
    this.railItems.forEach((btn, i) => btn.classList.toggle('is-active', i === idx));
    this.mobileDotItems.forEach((dot, i) => dot.classList.toggle('is-active', i === idx));

    this.storyOverlay.style.opacity = '0';
    setTimeout(() => {
      const isAvengersFinale =
        idx === STORY_CONFIG.chapters.length - 1 && this.experience.themeId === 'avengers';
      this.chapterBadge.textContent = isAvengersFinale ? 'STARK TOWER FINALE' : chapter.badge;
      this.chapterHeading.textContent = isAvengersFinale
        ? 'Even Avengers Tower shines for you.'
        : chapter.heading;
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

  renderSheetMetaHTML(mem, index, total) {
    return `
      <div class="book-sheet-meta">
        <span class="memory-date">${mem.date}</span>
        <h3 class="memory-title">${mem.title}</h3>
        <p class="memory-note">${mem.note}</p>
        <div class="memory-nav-row">
          <span class="nav-mini-btn">&larr; Prev</span>
          <span class="memory-index">${index + 1} / ${total}</span>
          <span class="nav-mini-btn">Next &rarr;</span>
        </div>
      </div>
    `;
  }

  getMemorySrc(mem) {
    return mem.customDataUrl || (mem.hasRealPhoto ? mem.src : mem.fallbackDataUrl);
  }

  stepMemory(dir) {
    if (this.isFlippingPage) return;
    const total = STORY_CONFIG.memories.length;
    const prevIdx = this.currentMemoryIndex;
    const nextIdx = (prevIdx + dir + total) % total;
    const currentMem = STORY_CONFIG.memories[prevIdx];
    const nextMem = STORY_CONFIG.memories[nextIdx];
    if (!currentMem || !nextMem) return;

    const isMobile = window.innerWidth <= 820;
    if (!this.bookFlipSheet || !this.bookSheetFront || !this.bookSheetBack || isMobile) {
      this.memoryImg.style.opacity = '0.25';
      this.openMemoryModal(nextIdx);
      requestAnimationFrame(() => {
        this.memoryImg.style.transition = 'opacity 0.35s ease';
        this.memoryImg.style.opacity = '1';
      });
      return;
    }

    this.isFlippingPage = true;
    const currentSrc = this.getMemorySrc(currentMem);
    const nextSrc = this.getMemorySrc(nextMem);

    // Preload next photo before starting flip so the back face is crisp immediately
    const preloader = new Image();
    preloader.src = nextSrc;

    const startTurn = () => {
      if (dir > 0) {
        // Flip right page -> left page: Front = current text, Back = next photo
        this.bookSheetFront.innerHTML = this.renderSheetMetaHTML(currentMem, prevIdx, total);
        this.bookSheetBack.innerHTML = `<img class="book-sheet-photo" src="${nextSrc}" alt="" />`;

        // Reveal next text underneath right away while left keeps current photo until landing
        this.memoryDate.textContent = nextMem.date;
        this.memoryTitle.textContent = nextMem.title;
        this.memoryNote.textContent = nextMem.note;
        this.memoryIndexLabel.textContent = `${nextIdx + 1} / ${total}`;
      } else {
        // Flip left page -> right page: Front = current photo, Back = previous text
        this.bookSheetFront.innerHTML = `<img class="book-sheet-photo" src="${currentSrc}" alt="" />`;
        this.bookSheetBack.innerHTML = this.renderSheetMetaHTML(nextMem, nextIdx, total);

        // Reveal previous photo underneath on left while right keeps current text until landing
        this.memoryImg.src = nextSrc;
        this.memoryImg.alt = nextMem.title;
      }

      const animClass = dir > 0 ? 'is-flipping-next' : 'is-flipping-prev';
      this.bookFlipSheet.classList.remove('is-flipping-next', 'is-flipping-prev');
      void this.bookFlipSheet.offsetWidth;
      this.bookFlipSheet.classList.add(animClass);
      this.soundscape.playPageTurn?.(dir);

      setTimeout(() => {
        this.currentMemoryIndex = nextIdx;
        this.memoryDate.textContent = nextMem.date;
        this.memoryTitle.textContent = nextMem.title;
        this.memoryNote.textContent = nextMem.note;
        this.memoryIndexLabel.textContent = `${nextIdx + 1} / ${total}`;
        this.memoryImg.src = nextSrc;
        this.memoryImg.alt = nextMem.title;

        this.bookFlipSheet.classList.remove('is-flipping-next', 'is-flipping-prev');
        this.isFlippingPage = false;
      }, 720);
    };

    if (preloader.complete) {
      startTurn();
    } else {
      preloader.onload = startTurn;
      preloader.onerror = startTurn;
    }
  }

  initWishOptions() {
    if (!this.wishList) return;
    this.wishList.innerHTML = '';
    STORY_CONFIG.wishes.forEach((wishText) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wish-option-btn';
      btn.innerHTML = `<span>${wishText}</span><span class="wish-option-arrow">&rarr;</span>`;
      btn.addEventListener('click', () => this.launchWishComet(wishText));
      this.wishList.appendChild(btn);
    });
  }

  launchWishComet(wishText) {
    this.closeModals();
    const span = this.makeWishBtn.querySelector('span');
    this.makeWishBtn.disabled = true;
    span.textContent = 'Sending...';
    this.soundscape.playCometApproach();

    if (this.wishToast) {
      this.wishToast.textContent = `Sending wish: “${wishText}”`;
      this.wishToast.classList.add('is-visible');
    }

    this.experience.triggerWishBurst(() => {
      this.soundscape.playWishArpeggio();
      span.textContent = 'Wish Sent';
      if (this.wishToast) {
        this.wishToast.textContent = `Wish sent: “${wishText}”`;
      }
      setTimeout(() => {
        this.makeWishBtn.disabled = false;
        span.textContent = 'Make a Wish';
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
    [this.memoryModal, this.letterModal, this.wishModal].forEach((m) => {
      if (!m) return;
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });
    this.experience.setModalOpen(false);
  }
}
