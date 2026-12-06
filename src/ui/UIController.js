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
    this.passwordHint = document.getElementById('password-hint');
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
    this.bookShortcutBtn = document.getElementById('book-shortcut-btn');
    this.letterShortcutBtn = document.getElementById('letter-shortcut-btn');
    this.openLetterBtn = document.getElementById('open-letter-btn');
    this.ironmanToggleBtn = document.getElementById('ironman-toggle-btn');
    this.launchIronmanBtn = document.getElementById('launch-ironman-btn');
    this.restartJourneyBtn = document.getElementById('restart-journey-btn');
    this.brandHomeBtn = document.getElementById('brand-home-btn');
    this.cutCakeBtn = document.getElementById('cut-cake-btn');
    this.cakeActionBar = document.getElementById('cake-action-bar');
    this.cakeSurpriseNote = document.getElementById('cake-surprise-note');
    this.sliceCakeNowBtn = document.getElementById('slice-cake-now-btn');
    this.closeCakeBtn = document.getElementById('close-cake-btn');
    this.themeButtons = Array.from(document.querySelectorAll('.theme-pill'));

    this.memoryModal = document.getElementById('memory-modal');
    this.bookSpread = document.getElementById('book-spread');
    this.bookCoverFlap = document.getElementById('book-cover-flap');
    this.bookCastShadow = document.getElementById('book-cast-shadow');
    this.bookFlipSheet = document.getElementById('book-flip-sheet');
    this.bookSheetFront = document.getElementById('book-sheet-front');
    this.bookSheetBack = document.getElementById('book-sheet-back');
    this.bookPageLeft = document.getElementById('book-page-left');
    this.bookPageRight = document.getElementById('book-page-right');
    this.memoryClose = document.getElementById('memory-close');
    this.memoryImgLeft = document.getElementById('memory-img-left');
    this.memoryImgRight = document.getElementById('memory-img-right');
    this.rightPhotoFrame = document.getElementById('right-photo-frame');
    this.bookDedication = document.getElementById('book-dedication');
    this.memoryDots = document.getElementById('memory-dots');
    this.memoryIndexLabel = document.getElementById('memory-index');
    this.memoryPrev = document.getElementById('memory-prev');
    this.memoryNext = document.getElementById('memory-next');

    this.letterModal = document.getElementById('letter-modal');
    this.letterClose = document.getElementById('letter-close');
    this.letterTitle = document.getElementById('letter-title');
    this.letterBody = document.getElementById('letter-body');
    this.letterSignature = document.getElementById('letter-signature');

    this.currentMemoryIndex = 0;
    this.spreadDots = [];
    this.railItems = [];
    this.mobileDotItems = [];

    this.initCursor();
    this.initChapterRail();
    this.initPhotoBookDots();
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
      this.cakeSurpriseNote?.classList.remove('is-visible');
      this.cakeSurpriseNote?.setAttribute('aria-hidden', 'true');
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
    this.cakeSurpriseNote?.classList.remove('is-visible');
    this.cakeSurpriseNote?.setAttribute('aria-hidden', 'true');

    this.soundscape.playCakeCelebration?.();
    this.experience.cutCake(() => {
      if (this.sliceCakeNowBtn) this.sliceCakeNowBtn.disabled = false;
      if (span) span.textContent = 'Replay';
      if (this.cakeSurpriseNote && this.experience.isCakeShown()) {
        this.cakeSurpriseNote.classList.add('is-visible');
        this.cakeSurpriseNote.setAttribute('aria-hidden', 'false');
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

    let wrongAttempts = 0;
    const unlockExperience = () => {
      if (this.enterBtn.disabled) return;
      const entered = (this.entryPasswordInput?.value || '').trim().toLowerCase();
      if (entered !== 'harsha') {
        wrongAttempts += 1;
        this.passwordInputRow?.classList.remove('is-error');
        void this.passwordInputRow?.offsetWidth;
        this.passwordInputRow?.classList.add('is-error');
        if (this.passwordHint) {
          this.passwordHint.textContent =
            wrongAttempts === 1
              ? 'Hint: It’s you and me combined — Harshit + Esha.'
              : 'Hint: Combine Harshit + Esha — try “harsha”.';
        }
        if (this.passwordError) {
          this.passwordError.textContent = 'Incorrect password — check the hint above.';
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

    this.bookShortcutBtn?.addEventListener('click', () => this.openMemoryModal(0));
    this.letterShortcutBtn.addEventListener('click', () => this.openLetterModal());
    this.openLetterBtn.addEventListener('click', () => this.openLetterModal());

    this.letterClose.addEventListener('click', () => this.closeModals());
    this.memoryClose.addEventListener('click', () => this.closeModals());

    this.memoryPrev.addEventListener('click', () => this.stepMemory(-1));
    this.memoryNext.addEventListener('click', () => this.stepMemory(1));
    this.bookPageLeft?.addEventListener('click', (e) => {
      if (window.innerWidth <= 820) {
        const rect = this.bookPageLeft.getBoundingClientRect();
        this.stepMemory(e.clientX - rect.left < rect.width * 0.32 ? -1 : 1);
      } else {
        this.stepMemory(-1);
      }
    });
    this.bookPageRight?.addEventListener('click', () => this.stepMemory(1));

    let bookSwipeStartX = 0;
    this.bookSpread?.addEventListener(
      'touchstart',
      (e) => {
        bookSwipeStartX = e.changedTouches[0]?.clientX ?? 0;
      },
      { passive: true }
    );
    this.bookSpread?.addEventListener(
      'touchend',
      (e) => {
        const endX = e.changedTouches[0]?.clientX ?? bookSwipeStartX;
        const dx = endX - bookSwipeStartX;
        if (Math.abs(dx) > 42) {
          this.stepMemory(dx < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );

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
      if (this.memoryModal?.classList.contains('is-open')) {
        if (e.key === 'ArrowRight') this.stepMemory(1);
        if (e.key === 'ArrowLeft') this.stepMemory(-1);
      }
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

  initPhotoBookDots() {
    if (!this.memoryDots) return;
    this.memoryDots.innerHTML = '';
    const spreadCount = Math.ceil(STORY_CONFIG.memories.length / 2);
    this.spreadDots = [];
    for (let s = 0; s < spreadCount; s++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'book-dot-btn';
      dot.setAttribute('aria-label', `Spread ${s + 1}`);
      dot.addEventListener('click', () => {
        if (this.isFlippingPage) return;
        this.openMemoryModal(s * 2);
      });
      this.memoryDots.appendChild(dot);
      this.spreadDots.push(dot);
    }
  }

  getMemorySrc(mem) {
    return mem.customDataUrl || (mem.hasRealPhoto ? mem.src : mem.fallbackDataUrl);
  }

  fillBookSide(side, mem) {
    if (side === 'left') {
      if (!mem) return;
      this.memoryImgLeft.src = this.getMemorySrc(mem);
      return;
    }

    if (mem) {
      this.rightPhotoFrame.style.display = '';
      this.bookDedication?.classList.remove('is-visible');
      this.memoryImgRight.src = this.getMemorySrc(mem);
    } else {
      this.rightPhotoFrame.style.display = 'none';
      this.bookDedication?.classList.add('is-visible');
    }
  }

  renderBookSpread(focusIdx) {
    const memories = STORY_CONFIG.memories;
    const total = memories.length;
    const isMobile = window.innerWidth <= 820;

    if (isMobile) {
      const mem = memories[focusIdx];
      if (!mem) return;
      this.fillBookSide('left', mem);
      this.bookPageLeft?.classList.add('is-selected-page');
      this.bookPageRight?.classList.remove('is-selected-page');
      this.memoryIndexLabel.textContent = `${focusIdx + 1} / ${total}`;
    } else {
      const leftIdx = focusIdx - (focusIdx % 2);
      const rightIdx = leftIdx + 1;
      const leftMem = memories[leftIdx];
      const rightMem = rightIdx < total ? memories[rightIdx] : null;

      this.fillBookSide('left', leftMem);
      this.fillBookSide('right', rightMem);
      this.memoryIndexLabel.textContent = rightMem
        ? `${leftIdx + 1}–${rightIdx + 1} / ${total}`
        : `${leftIdx + 1} / ${total}`;

      this.bookPageLeft?.classList.toggle('is-selected-page', focusIdx === leftIdx);
      this.bookPageRight?.classList.toggle('is-selected-page', focusIdx === rightIdx);

      const activeSpread = Math.floor(leftIdx / 2);
      this.spreadDots.forEach((dot, i) => dot.classList.toggle('is-active', i === activeSpread));
    }
  }

  openMemoryModal(index) {
    if (!STORY_CONFIG.memories[index]) return;
    this.currentMemoryIndex = index;
    this.isFlippingPage = false;
    this.bookFlipSheet?.classList.remove('is-flipping-next', 'is-flipping-prev');
    this.bookCastShadow?.classList.remove('is-active');
    this.renderBookSpread(index);

    this.memoryModal.classList.add('is-open');
    this.memoryModal.setAttribute('aria-hidden', 'false');
    this.experience.setModalOpen(true);

    if (this.bookCoverFlap) {
      this.bookCoverFlap.classList.remove('is-opening');
      void this.bookCoverFlap.offsetWidth;
      this.bookCoverFlap.classList.add('is-opening');
      const endOpen = () => {
        this.bookCoverFlap?.classList.remove('is-opening');
      };
      this.bookCoverFlap.addEventListener('animationend', endOpen, { once: true });
      setTimeout(endOpen, 920);
    }

    this.soundscape.playPageTurn?.(1);
    this.soundscape.playChime(659.25, 1.1);
  }

  renderSheetPhotoHTML(mem) {
    if (!mem) {
      return `
        <div class="book-endpaper is-visible">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2">
            <path d="M12 20.5s-7-4.6-9.2-8.7C1.1 8.5 3.1 4.5 6.8 4.5c2 0 3.7 1.1 5.2 3 1.5-1.9 3.2-3 5.2-3 3.7 0 5.7 4 4 7.3C19 15.9 12 20.5 12 20.5z" />
          </svg>
        </div>
      `;
    }
    return `
      <div class="photo-print-frame">
        <img src="${this.getMemorySrc(mem)}" alt="Memory photo" />
      </div>
    `;
  }

  stepMemory(dir) {
    if (this.isFlippingPage) return;
    const memories = STORY_CONFIG.memories;
    const total = memories.length;
    const isMobile = window.innerWidth <= 820;

    if (!this.bookFlipSheet || !this.bookSheetFront || !this.bookSheetBack) {
      const nextIdx = (this.currentMemoryIndex + dir + total) % total;
      this.currentMemoryIndex = nextIdx;
      this.renderBookSpread(nextIdx);
      return;
    }

    let nextFocusIdx;
    let toPreload;

    if (isMobile) {
      nextFocusIdx = (this.currentMemoryIndex + dir + total) % total;
      toPreload = [memories[nextFocusIdx]];
    } else {
      const curLeft = this.currentMemoryIndex - (this.currentMemoryIndex % 2);
      const maxSpreadLeft = total - (total % 2 === 0 ? 2 : 1);
      let nextLeft = curLeft + dir * 2;
      if (nextLeft > maxSpreadLeft) nextLeft = 0;
      if (nextLeft < 0) nextLeft = maxSpreadLeft;
      nextFocusIdx = nextLeft;
      toPreload = [memories[nextLeft], nextLeft + 1 < total ? memories[nextLeft + 1] : null].filter(Boolean);
    }

    this.isFlippingPage = true;
    let loaded = 0;
    let started = false;

    const startTurn = () => {
      if (started) return;
      started = true;

      if (isMobile) {
        const curMem = memories[this.currentMemoryIndex];
        const nextMem = memories[nextFocusIdx];
        if (dir > 0) {
          this.bookSheetFront.innerHTML = this.renderSheetPhotoHTML(curMem);
          this.bookSheetBack.innerHTML = this.renderSheetPhotoHTML(null);
          this.fillBookSide('left', nextMem);
        } else {
          this.bookSheetFront.innerHTML = this.renderSheetPhotoHTML(nextMem);
          this.bookSheetBack.innerHTML = this.renderSheetPhotoHTML(null);
        }
      } else {
        const curLeft = this.currentMemoryIndex - (this.currentMemoryIndex % 2);
        const outgoingRight = curLeft + 1 < total ? memories[curLeft + 1] : null;
        const outgoingLeft = memories[curLeft];
        const incomingLeft = memories[nextFocusIdx];
        const incomingRight = nextFocusIdx + 1 < total ? memories[nextFocusIdx + 1] : null;

        if (dir > 0) {
          this.bookSheetFront.innerHTML = this.renderSheetPhotoHTML(outgoingRight);
          this.bookSheetBack.innerHTML = this.renderSheetPhotoHTML(incomingLeft);
          this.fillBookSide('right', incomingRight);
        } else {
          this.bookSheetFront.innerHTML = this.renderSheetPhotoHTML(outgoingLeft);
          this.bookSheetBack.innerHTML = this.renderSheetPhotoHTML(incomingRight);
          this.fillBookSide('left', incomingLeft);
        }
      }

      const animClass = dir > 0 ? 'is-flipping-next' : 'is-flipping-prev';
      this.bookFlipSheet.classList.remove('is-flipping-next', 'is-flipping-prev');
      void this.bookFlipSheet.offsetWidth;
      this.bookFlipSheet.classList.add(animClass);
      this.bookCastShadow?.classList.add('is-active');
      this.soundscape.playPageTurn?.(dir);

      const finish = () => {
        this.bookFlipSheet.removeEventListener('animationend', finish);
        clearTimeout(fallbackTimer);
        this.currentMemoryIndex = nextFocusIdx;
        this.renderBookSpread(nextFocusIdx);
        this.bookFlipSheet.classList.remove('is-flipping-next', 'is-flipping-prev');
        this.bookCastShadow?.classList.remove('is-active');
        this.isFlippingPage = false;
      };
      this.bookFlipSheet.addEventListener('animationend', finish, { once: true });
      const fallbackTimer = setTimeout(finish, 840);
    };

    if (toPreload.length === 0) {
      startTurn();
      return;
    }

    toPreload.forEach((m) => {
      const img = new Image();
      let resolved = false;
      const doneOne = () => {
        if (resolved) return;
        resolved = true;
        loaded += 1;
        if (loaded >= toPreload.length) startTurn();
      };
      img.onload = doneOne;
      img.onerror = doneOne;
      img.src = this.getMemorySrc(m);
      if (img.complete) doneOne();
    });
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
    this.soundscape.playPageTurn?.(1);
    this.soundscape.playChime(587.33, 1.5);
  }

  closeModals() {
    this.isFlippingPage = false;
    this.bookCoverFlap?.classList.remove('is-opening');
    this.bookFlipSheet?.classList.remove('is-flipping-next', 'is-flipping-prev');
    this.bookCastShadow?.classList.remove('is-active');
    [this.memoryModal, this.letterModal, this.wishModal].forEach((m) => {
      if (!m) return;
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });
    this.experience.setModalOpen(false);
  }
}
