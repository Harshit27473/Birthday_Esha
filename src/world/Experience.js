import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { STORY_CONFIG } from '../config/story.js';
import { THEMES } from '../config/themes.js';
import { createSkyDome } from '../shaders/skyShader.js';
import { createStardustField } from '../shaders/particlesShader.js';
import { FilmVignetteShader } from '../shaders/postProcessShader.js';
import { createTwilightEnvironment } from './ProceduralEnvironment.js';
import { createSpaceCosmos } from './SpaceCosmos.js';
import { createAvengersWorld } from './AvengersWorld.js';
import { createMaxtonWorld } from './MaxtonWorld.js';
import { createFloatingPetals } from './FloatingPetals.js';
import { createChapterPortals } from './Portals.js';
import { createMemoryGallery } from './MemoryGallery.js';
import { createMoonSanctuary } from './MoonSanctuary.js';
import { createDrDoomHologram } from './DrDoomHologram.js';
import { createFlyingIronMan } from './FlyingIronMan.js';
import { createRollsRoyce } from './RollsRoyce.js';
import { createHeartGarden } from './HeartGarden.js';
import { createBirthdayCake } from './BirthdayCake.js';
import { createCakeScenery } from './CakeScenery.js';

export class Experience {
  constructor({
    container,
    onProgress,
    onChapterChange,
    onMemoryClick,
    onCakeClick,
    onHoverState,
    onReady,
  }) {
    this.container = container;
    this.onProgress = onProgress;
    this.onChapterChange = onChapterChange;
    this.onMemoryClick = onMemoryClick;
    this.onCakeClick = onCakeClick;
    this.onHoverState = onHoverState;
    this.onReady = onReady;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isMobile =
      this.width <= 820 || (navigator.maxTouchPoints > 0 && this.width <= 1024);
    this.hasFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? true;
    this.isPageHidden = false;
    this.isContextLost = false;
    this.hasWebGL = true;
    this.qualityTier = this.detectBaseQualityTier();
    this.dpr = this.getTierDpr(this.qualityTier);
    this.perfSampleCount = 0;
    this.perfFrameSum = 0;
    this.lastStepDownTime = 0;

    this.targetProgress = 0;
    this.currentProgress = 0;
    this.prevProgress = 0;
    this.activeChapterIndex = 0;
    this.themeId = 'space';
    this.isCakeMode = false;
    this.cakeCamBlend = 0;
    this.isModalOpen = false;
    this.isEntered = false;

    this.pointerNDC = new THREE.Vector2(0, 0);
    this.smoothPointer = new THREE.Vector2(0, 0);
    this.isDraggingHeart = false;
    this.lastDrag = { x: 0, y: 0 };
    this.hoveredMemoryIndex = -1;

    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();

    if (!this.initRenderer()) {
      this.hasWebGL = false;
      document.body.dataset.webglFallback = 'true';
      document.body.dataset.quality = 'low';
      this.bindFallbackEvents();
      this.onReady?.(100, true);
      return;
    }

    this.refineTierFromGPU();
    document.body.dataset.quality = this.qualityTier;
    this.initScene();
    this.initPostProcessing();
    this.bindEvents();
    this.animate();
  }

  detectBaseQualityTier() {
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 8;
    const saveData = Boolean(navigator.connection?.saveData);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
    if (saveData || reducedMotion || cores <= 2 || mem <= 2) {
      return 'low';
    }
    if (this.isMobile || cores <= 4 || mem <= 4) {
      return 'medium';
    }
    return 'high';
  }

  getTierDpr(tier) {
    const native = window.devicePixelRatio || 1;
    if (tier === 'low') return 1;
    if (tier === 'medium') return Math.min(native, 1.35);
    return Math.min(native, 2);
  }

  refineTierFromGPU() {
    if (!this.renderer) return;
    try {
      const gl = this.renderer.getContext();
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const gpuStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      const isLowGPU =
        maxTex <= 4096 ||
        /swiftshader|llvmpipe|softpipe|software|mali-4|adreno\s*[234]\d|powervr|intel\(r\) hd graphics [234]/i.test(
          gpuStr
        );
      if (isLowGPU && this.qualityTier !== 'low') {
        this.qualityTier = 'low';
        this.dpr = 1;
        this.renderer.setPixelRatio(1);
      }
    } catch {
      // Driver inspection blocked; keep hardware-based tier
    }
  }

  stepDownQuality() {
    if (this.qualityTier === 'low') return;
    if (this.bloomPass && this.bloomPass.enabled) {
      this.bloomPass.enabled = false;
    }
    if (this.dpr > 1) {
      this.dpr = 1;
      this.renderer.setPixelRatio(1);
      this.composer?.setPixelRatio(1);
      if (this.stardust) this.stardust.material.uniforms.uPixelRatio.value = 1;
    }
    this.qualityTier = 'low';
    document.body.dataset.quality = 'low';
  }

  bindFallbackEvents() {
    window.addEventListener('resize', () => {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
    });
  }

  initRenderer() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: this.qualityTier === 'high' && !this.isMobile,
        powerPreference: this.qualityTier === 'low' ? 'default' : 'high-performance',
        failIfMajorPerformanceCaveat: false,
      });
    } catch {
      return false;
    }

    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.isContextLost = true;
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.isContextLost = false;
      this.clock.getDelta();
    });
    this.container.appendChild(this.renderer.domElement);
    return true;
  }

  getResponsiveFov(aspect) {
    if (aspect >= 1) return 48;
    return THREE.MathUtils.clamp(48 / Math.pow(aspect, 0.38), 52, 72);
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#040814', 0.0042);
    this.scene.environment = createTwilightEnvironment(this.renderer);

    const aspect = this.width / this.height;
    this.baseFov = this.getResponsiveFov(aspect);
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.1, 380);

    this.curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.35, 14),
      new THREE.Vector3(-1.3, 0.7, -12),
      new THREE.Vector3(1.5, -0.2, -38),
      new THREE.Vector3(-1.4, 0.75, -64),
      new THREE.Vector3(1.3, -0.1, -90),
      new THREE.Vector3(0, 0.35, -114),
    ]);

    this.skyDome = createSkyDome();
    this.scene.add(this.skyDome);

    this.spaceCosmos = createSpaceCosmos(this.curve);
    this.scene.add(this.spaceCosmos.group);

    this.floatingPetals = createFloatingPetals(
      this.qualityTier === 'low' ? 68 : this.qualityTier === 'medium' ? 140 : 260,
      this.qualityTier === 'low' ? 24 : this.qualityTier === 'medium' ? 45 : 90
    );
    this.scene.add(this.floatingPetals.mesh);

    // Subtle deep-space starlight illumination
    this.ambientLight = new THREE.AmbientLight('#cdd9eb', 0.72);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight('#fff0d6', 2.2);
    this.keyLight.position.set(-12, 10, 14);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#7ea8dc', 1.4);
    this.rimLight.position.set(12, -4, -14);
    this.scene.add(this.rimLight);

    this.stardust = createStardustField(
      this.qualityTier === 'low' ? 280 : this.qualityTier === 'medium' ? 520 : 950
    );
    this.scene.add(this.stardust);

    this.portals = createChapterPortals(this.curve, STORY_CONFIG.chapters);
    this.scene.add(this.portals.group);

    let loadedAssets = 0;
    const totalAssets = STORY_CONFIG.memories.length;
    this.memories = createMemoryGallery(this.curve, STORY_CONFIG.memories, () => {
      loadedAssets += 1;
      const pct = Math.round((loadedAssets / totalAssets) * 100);
      this.onReady?.(pct, loadedAssets >= totalAssets);
    });
    this.memories.setViewportAspect(aspect);
    this.scene.add(this.memories.group);

    const endPoint = this.curve.getPointAt(1.0);
    const sanctuaryPos = endPoint.clone().add(new THREE.Vector3(0, 0.25, -9.8));
    this.avengersWorld = createAvengersWorld(this.curve, sanctuaryPos);
    this.scene.add(this.avengersWorld.group);

    this.maxtonWorld = createMaxtonWorld(this.curve, sanctuaryPos);
    this.scene.add(this.maxtonWorld.group);

    this.moonSanctuary = createMoonSanctuary(sanctuaryPos, this.renderer, this.qualityTier);
    this.scene.add(this.moonSanctuary.root);

    this.flyingIronMan = createFlyingIronMan(this.curve);
    this.flyingIronMan.setViewportAspect(aspect);
    this.scene.add(this.flyingIronMan.root);

    this.rollsRoyce = createRollsRoyce(this.curve);
    this.scene.add(this.rollsRoyce.root);

    this.drDoomHologram = createDrDoomHologram(
      sanctuaryPos.clone().add(new THREE.Vector3(0, 0.15, 3.3))
    );
    this.drDoomHologram.setViewportAspect(aspect);
    this.scene.add(this.drDoomHologram.root);

    this.cakeStagePos = endPoint.clone().add(new THREE.Vector3(0, -0.35, -7.2));
    this.cakeLookTarget = this.cakeStagePos.clone().add(new THREE.Vector3(0, 0.12, 0));
    this.cakeScenery = createCakeScenery(this.cakeStagePos);
    this.scene.add(this.cakeScenery.group);

    this.birthdayCake = createBirthdayCake(
      this.cakeStagePos.clone().add(new THREE.Vector3(0, 0.12, 0))
    );
    this.birthdayCake.setViewportAspect(aspect);
    this.scene.add(this.birthdayCake.root);

    this.holoLight = new THREE.PointLight('#5ef28e', 2.8, 14, 1.4);
    this.holoLight.position.copy(sanctuaryPos).add(new THREE.Vector3(0, 1.2, 5.2));
    this.scene.add(this.holoLight);

    this.hearts = createHeartGarden(this.curve, sanctuaryPos);
    this.hearts.setViewportAspect(aspect);
    this.scene.add(this.hearts.group);

    this.moonLight = new THREE.PointLight('#ffe7cc', 4.8, 28, 1.3);
    this.moonLight.position.copy(sanctuaryPos).add(new THREE.Vector3(-4.5, 2.5, 4.8));
    this.scene.add(this.moonLight);

    this.moonRim = new THREE.PointLight('#9ec4f0', 3.4, 22, 1.4);
    this.moonRim.position.copy(sanctuaryPos).add(new THREE.Vector3(4.5, -1.5, -2.5));
    this.scene.add(this.moonRim);

    this.tmpNebAA = new THREE.Color();
    this.tmpNebAB = new THREE.Color();
    this.tmpNebBA = new THREE.Color();
    this.tmpNebBB = new THREE.Color();
    this.tmpGlowA = new THREE.Color();
    this.tmpGlowB = new THREE.Color();
  }

  initPostProcessing() {
    if (this.qualityTier === 'low') {
      this.composer = null;
      this.bloomPass = null;
      this.filmPass = null;
      return;
    }

    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this.dpr);
    this.composer.setSize(this.width, this.height);

    this.composer.addPass(new RenderPass(this.scene, this.camera));

    const bloomW = this.qualityTier === 'medium' ? Math.max(256, Math.floor(this.width * 0.5)) : this.width;
    const bloomH = this.qualityTier === 'medium' ? Math.max(256, Math.floor(this.height * 0.5)) : this.height;
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(bloomW, bloomH),
      0.26,
      0.48,
      0.82
    );
    this.composer.addPass(this.bloomPass);

    this.filmPass = new ShaderPass(FilmVignetteShader);
    this.composer.addPass(this.filmPass);

    this.composer.addPass(new OutputPass());
  }

  bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('wheel', this.handleWheel, { passive: false });
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('keydown', this.handleKeyDown);

    this.touchState = null;
    this.renderer.domElement.addEventListener(
      'touchstart',
      (e) => {
        if (!this.isEntered || this.isModalOpen) return;
        if (e.touches.length === 1) {
          const t = e.touches[0];
          this.touchState = {
            startX: t.clientX,
            startY: t.clientY,
            lastX: t.clientX,
            lastY: t.clientY,
            moved: false,
          };
        }
      },
      { passive: true }
    );
    this.renderer.domElement.addEventListener(
      'touchmove',
      (e) => {
        if (!this.isEntered || this.isModalOpen || !this.touchState || e.touches.length !== 1) return;
        e.preventDefault();
        const t = e.touches[0];
        const dx = t.clientX - this.touchState.lastX;
        const dy = this.touchState.lastY - t.clientY;
        if (
          Math.hypot(t.clientX - this.touchState.startX, t.clientY - this.touchState.startY) > 8
        ) {
          this.touchState.moved = true;
        }
        this.touchState.lastX = t.clientX;
        this.touchState.lastY = t.clientY;

        if (this.currentProgress >= 0.89) {
          if (Math.abs(dy) > Math.abs(dx) && dy < -1.5) {
            // Vertical downward swipe at the Moon scrolls back up the journey
            this.nudgeProgress(dy * 0.0012);
          } else {
            this.moonSanctuary.addDragDelta(dx, -dy);
          }
        } else {
          this.nudgeProgress(dy * 0.00085);
        }
      },
      { passive: false }
    );
    this.renderer.domElement.addEventListener(
      'touchend',
      () => {
        if (!this.isEntered || this.isModalOpen || !this.touchState) return;
        if (!this.touchState.moved) {
          const ndc = new THREE.Vector2(
            (this.touchState.startX / this.width) * 2 - 1,
            -(this.touchState.startY / this.height) * 2 + 1
          );
          this.raycaster.setFromCamera(ndc, this.camera);
          if (this.birthdayCake.isShown()) {
            const cakeHits = this.raycaster.intersectObjects(this.birthdayCake.interactiveMeshes, false);
            if (cakeHits.length > 0 && cakeHits[0].distance < 20) {
              this.onCakeClick?.();
              this.touchState = null;
              return;
            }
          }
          const hits = this.raycaster
            .intersectObjects(this.memories.interactiveMeshes, false)
            .filter((h) => h.object.parent?.visible && this.memories.group.visible);
          if (hits.length > 0 && hits[0].distance < 32) {
            this.onMemoryClick?.(hits[0].object.userData.memoryIndex);
          }
        }
        this.touchState = null;
      },
      { passive: true }
    );
  }

  handleVisibilityChange = () => {
    this.isPageHidden = document.visibilityState === 'hidden';
    if (!this.isPageHidden) {
      this.clock.getDelta();
    }
  };

  handleResize = () => {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isMobile =
      this.width <= 820 || (navigator.maxTouchPoints > 0 && this.width <= 1024);
    if (!this.hasWebGL) return;
    this.dpr = this.getTierDpr(this.qualityTier);

    const aspect = this.width / this.height;
    this.baseFov = this.getResponsiveFov(aspect);
    this.camera.aspect = aspect;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.memories.setViewportAspect(aspect);
    this.hearts.setViewportAspect(aspect);
    this.flyingIronMan.setViewportAspect(aspect);
    this.drDoomHologram.setViewportAspect(aspect);
    this.birthdayCake.setViewportAspect(aspect);

    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(this.dpr);
    this.composer?.setSize(this.width, this.height);
    this.composer?.setPixelRatio(this.dpr);
    this.stardust.material.uniforms.uPixelRatio.value = this.dpr;
  };

  handleWheel = (e) => {
    if (!this.isEntered || this.isModalOpen) return;
    e.preventDefault();
    this.nudgeProgress(e.deltaY * 0.00032);
  };

  handleKeyDown = (e) => {
    if (!this.isEntered || this.isModalOpen) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      this.nudgeProgress(0.04);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      this.nudgeProgress(-0.04);
    }
  };

  handlePointerMove = (e) => {
    this.pointerNDC.x = (e.clientX / this.width) * 2 - 1;
    this.pointerNDC.y = -(e.clientY / this.height) * 2 + 1;

    if (this.isDraggingHeart) {
      const dx = e.clientX - this.lastDrag.x;
      const dy = e.clientY - this.lastDrag.y;
      this.lastDrag.x = e.clientX;
      this.lastDrag.y = e.clientY;
      this.moonSanctuary.addDragDelta(dx, dy);
    }
  };

  handlePointerDown = (e) => {
    if (!this.hasWebGL || !this.isEntered || this.isModalOpen) return;
    if (e.target.closest('button, input, label, .modal-backdrop, .heart-studio, .chapter-rail, .hud-top')) {
      return;
    }

    if (this.birthdayCake.isShown()) {
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const cakeHits = this.raycaster.intersectObjects(this.birthdayCake.interactiveMeshes, false);
      if (cakeHits.length > 0 && cakeHits[0].distance < 20) {
        this.onCakeClick?.();
        return;
      }
    }

    if (this.hoveredMemoryIndex >= 0) {
      this.onMemoryClick?.(this.hoveredMemoryIndex);
      return;
    }

    if (this.currentProgress > 0.88 && e.pointerType !== 'touch') {
      this.isDraggingHeart = true;
      this.lastDrag.x = e.clientX;
      this.lastDrag.y = e.clientY;
      this.onHoverState?.({ interactive: true, dragging: true, label: '' });
    }
  };

  handlePointerUp = () => {
    if (this.isDraggingHeart) {
      this.isDraggingHeart = false;
      this.onHoverState?.({ interactive: false, dragging: false, label: '' });
    }
  };

  nudgeProgress(delta) {
    this.targetProgress = THREE.MathUtils.clamp(this.targetProgress + delta, 0, 1);
    if (!this.hasWebGL) this.syncFallbackProgress();
  }

  jumpToProgress(t) {
    this.targetProgress = THREE.MathUtils.clamp(t, 0, 1);
    if (!this.hasWebGL) this.syncFallbackProgress();
  }

  syncFallbackProgress() {
    this.currentProgress = this.targetProgress;
    const chapters = STORY_CONFIG.chapters;
    let closestIdx = 0;
    let bestDist = Infinity;
    chapters.forEach((ch, i) => {
      const d = Math.abs(this.currentProgress - ch.t);
      if (d < bestDist) {
        bestDist = d;
        closestIdx = i;
      }
    });
    if (closestIdx !== this.activeChapterIndex) {
      this.activeChapterIndex = closestIdx;
      this.onChapterChange?.(closestIdx, chapters[closestIdx]);
    }
    this.onProgress?.(this.currentProgress, this.activeChapterIndex);
  }

  resetToStart() {
    this.setCakeActive(false);
    this.targetProgress = 0;
    this.currentProgress = 0;
    this.prevProgress = 0;
    this.isDraggingHeart = false;
    if (this.hasWebGL) this.updateAtmosphere(0);
    this.onProgress?.(0, 0);
  }

  setEntered(val) {
    this.isEntered = val;
  }

  setModalOpen(val) {
    this.isModalOpen = val;
  }

  setSanctuaryPreset(preset) {
    if (!this.hasWebGL) return;
    this.moonSanctuary.setPreset(preset);
  }

  triggerWishBurst(onGranted) {
    if (!this.hasWebGL) {
      setTimeout(() => onGranted?.(), 600);
      return;
    }
    this.moonSanctuary.triggerWishBurst(onGranted);
  }

  setIronManActive(active) {
    if (!this.hasWebGL) return;
    if (active && this.isCakeMode) this.setCakeActive(false);
    this.drDoomHologram.setActive(active);
  }

  toggleIronMan() {
    if (!this.hasWebGL) return false;
    if (this.isCakeMode) this.setCakeActive(false);
    return this.drDoomHologram.toggle();
  }

  toggleCake() {
    if (!this.hasWebGL) return false;
    this.setCakeActive(!this.isCakeMode);
    return this.isCakeMode;
  }

  setCakeActive(active) {
    if (!this.hasWebGL) return;
    const next = Boolean(active);
    if (this.isCakeMode === next) return;
    this.isCakeMode = next;

    if (next) {
      this.drDoomHologram.setActive(false);
      this.moonSanctuary.root.visible = false;
      this.hearts.group.visible = false;
      this.portals.group.visible = false;
      this.memories.group.visible = false;
      this.spaceCosmos.group.visible = false;
      this.avengersWorld.group.visible = false;
      this.maxtonWorld.group.visible = false;
      this.flyingIronMan.root.visible = false;
      this.rollsRoyce.root.visible = false;

      this.skyDome.material.uniforms.uThemeMode.value = 0.0;
      this.scene.fog.color.set('#0d0814');
      this.scene.fog.density = 0.0042;

      // Turn off nearby moon/hologram point lights and soften global light + bloom so the cake isn't blown out
      this.moonLight.visible = false;
      this.moonRim.visible = false;
      this.holoLight.visible = false;
      this.ambientLight.intensity = 0.34;
      this.keyLight.intensity = 0.78;
      this.rimLight.intensity = 0.55;
      this.renderer.toneMappingExposure = 0.96;
      if (this.bloomPass) {
        this.bloomPass.strength = 0.14;
        this.bloomPass.threshold = 0.92;
      }

      this.cakeScenery.group.visible = true;
      this.birthdayCake.resetSlice();
      this.birthdayCake.show();
    } else {
      this.cakeScenery.group.visible = false;
      this.birthdayCake.hide();

      this.moonLight.visible = true;
      this.moonRim.visible = true;
      this.holoLight.visible = true;
      this.ambientLight.intensity = 0.72;
      this.keyLight.intensity = 2.2;
      this.rimLight.intensity = 1.4;
      this.renderer.toneMappingExposure = 1.18;
      if (this.bloomPass) {
        this.bloomPass.strength = 0.26;
        this.bloomPass.threshold = 0.82;
      }

      this.moonSanctuary.root.visible = true;
      this.hearts.group.visible = true;
      this.portals.group.visible = true;
      this.memories.group.visible = true;

      const theme = THEMES[this.themeId] || THEMES.space;
      this.scene.fog.color.set(theme.fog);
      this.scene.fog.density = this.themeId === 'avengers' ? 0.0032 : 0.0042;
      this.skyDome.material.uniforms.uThemeMode.value =
        this.themeId === 'avengers' ? 1.0 : this.themeId === 'maxton' ? 2.0 : 0.0;
      this.spaceCosmos.group.visible = this.themeId === 'space';
      this.avengersWorld.group.visible = this.themeId === 'avengers';
      this.maxtonWorld.group.visible = this.themeId === 'maxton';
    }
  }

  cutCake(onComplete) {
    if (!this.hasWebGL) {
      setTimeout(() => onComplete?.(), 500);
      return;
    }
    if (!this.isCakeMode) this.setCakeActive(true);
    this.birthdayCake.triggerCut(onComplete);
  }

  isCakeShown() {
    return this.isCakeMode;
  }

  setTheme(themeId) {
    const theme = THEMES[themeId];
    if (!theme) return null;
    this.themeId = themeId;
    if (!this.hasWebGL) return theme;

    this.scene.fog.color.set(theme.fog);
    this.scene.fog.density = themeId === 'avengers' ? 0.0032 : 0.0042;
    this.skyDome.material.uniforms.uThemeMode.value =
      themeId === 'avengers' ? 1.0 : themeId === 'maxton' ? 2.0 : 0.0;
    this.skyDome.material.uniforms.uSpaceBase.value.set(theme.spaceBase);
    this.stardust.material.uniforms.uColorA.value.set(theme.stardustA);
    this.stardust.material.uniforms.uColorB.value.set(theme.stardustB);

    this.spaceCosmos.group.visible = themeId === 'space';
    this.avengersWorld.group.visible = themeId === 'avengers';
    this.maxtonWorld.group.visible = themeId === 'maxton';
    this.floatingPetals.mesh.visible = true;

    this.keyLight.color.set(theme.keyLight);
    this.rimLight.color.set(theme.rimLight);
    this.moonLight.color.set(theme.moonLight);
    this.moonRim.color.set(theme.moonRim);

    this.spaceCosmos.setPalette(theme.cloudColors, theme.planetRing, theme.meteorColor);
    this.portals.setThemeColors(theme.portalRing, theme.portalOuter, theme.portalGlow, themeId);
    this.moonSanctuary.setCenterpieceMode(themeId === 'avengers' ? 'tower' : 'moon');
    this.moonSanctuary.setPreset(theme.moonPreset);
    this.drDoomHologram.setActive(theme.autoIronMan);

    return theme;
  }

  applyCustomPhoto(index, dataUrl) {
    if (!this.hasWebGL) return;
    this.memories.applyCustomPhoto(index, dataUrl);
  }

  updateAtmosphere(progress) {
    const chapters = STORY_CONFIG.chapters;
    let idxA = 0;
    for (let i = 0; i < chapters.length - 1; i++) {
      if (progress >= chapters[i].t) idxA = i;
    }
    const idxB = Math.min(idxA + 1, chapters.length - 1);
    const chA = chapters[idxA];
    const chB = chapters[idxB];

    const span = Math.max(chB.t - chA.t, 0.0001);
    const alpha = idxA === idxB ? 0 : THREE.MathUtils.clamp((progress - chA.t) / span, 0, 1);

    const skyU = this.skyDome.material.uniforms;
    if (this.isCakeMode) {
      skyU.uNebulaA.value.set('#1a1026');
      skyU.uNebulaB.value.set('#5e323d');
      skyU.uGlowColor.value.set('#ffd9a8');
      return;
    }
    skyU.uNebulaA.value.copy(this.tmpNebAA.set(chA.nebulaA)).lerp(this.tmpNebAB.set(chB.nebulaA), alpha);
    skyU.uNebulaB.value.copy(this.tmpNebBA.set(chA.nebulaB)).lerp(this.tmpNebBB.set(chB.nebulaB), alpha);
    skyU.uGlowColor.value
      .copy(this.tmpGlowA.set(chA.glow))
      .lerp(this.tmpGlowB.set(chB.glow), alpha);

    const override = THEMES[this.themeId]?.nebulaOverride;
    if (override) {
      skyU.uNebulaA.value.lerp(this.tmpNebAB.set(override.nebulaA), 0.78);
      skyU.uNebulaB.value.lerp(this.tmpNebBB.set(override.nebulaB), 0.78);
      skyU.uGlowColor.value.lerp(this.tmpGlowB.set(override.glow), 0.78);
    }

    let closestIdx = 0;
    let bestDist = Infinity;
    chapters.forEach((ch, i) => {
      const d = Math.abs(progress - ch.t);
      if (d < bestDist) {
        bestDist = d;
        closestIdx = i;
      }
    });

    if (closestIdx !== this.activeChapterIndex) {
      this.activeChapterIndex = closestIdx;
      this.onChapterChange?.(closestIdx, chapters[closestIdx]);
    }
  }

  animate = () => {
    requestAnimationFrame(this.animate);
    if (this.isPageHidden || this.isContextLost || !this.hasWebGL) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    // Live FPS guard: automatically step down bloom & DPR on struggling hardware
    if (this.isEntered && this.qualityTier !== 'low' && elapsed - this.lastStepDownTime > 4) {
      this.perfFrameSum += rawDt;
      this.perfSampleCount += 1;
      if (this.perfSampleCount >= 45) {
        const avgDt = this.perfFrameSum / this.perfSampleCount;
        this.perfSampleCount = 0;
        this.perfFrameSum = 0;
        if (avgDt > 0.045) {
          this.lastStepDownTime = elapsed;
          this.stepDownQuality();
        }
      }
    }

    this.prevProgress = this.currentProgress;
    this.currentProgress += (this.targetProgress - this.currentProgress) * 0.055;
    const scrollSpeed = this.currentProgress - this.prevProgress;

    this.smoothPointer.lerp(this.pointerNDC, 0.08);

    const camPos = this.curve.getPointAt(THREE.MathUtils.clamp(this.currentProgress, 0, 0.998));
    const lookT = THREE.MathUtils.clamp(this.currentProgress + 0.028, 0.01, 1.0);
    const lookPos = this.curve.getPointAt(lookT);

    if (this.isCakeMode && this.currentProgress < 0.85) {
      this.setCakeActive(false);
    }

    this.cakeCamBlend += ((this.isCakeMode ? 1 : 0) - this.cakeCamBlend) * Math.min(1, dt * 4.5);

    if (this.currentProgress > 0.9) {
      const blend = THREE.MathUtils.smoothstep(this.currentProgress, 0.9, 0.985);
      const targetFocus = this.isCakeMode ? this.cakeLookTarget : this.moonSanctuary.root.position;
      lookPos.lerp(targetFocus, blend);
    }

    if (this.cakeCamBlend > 0.002) {
      camPos.y += 2.35 * this.cakeCamBlend;
      camPos.z += 0.65 * this.cakeCamBlend;
    }

    camPos.x += this.smoothPointer.x * 0.42 + Math.sin(elapsed * 0.45) * 0.08;
    camPos.y += this.smoothPointer.y * 0.28 + Math.cos(elapsed * 0.38) * 0.06;

    // Subtle speed-reactive FOV boost during flight
    const targetFov = this.baseFov + Math.min(Math.abs(scrollSpeed) * 900, 3.2);
    if (Math.abs(this.camera.fov - targetFov) > 0.01) {
      this.camera.fov += (targetFov - this.camera.fov) * 0.1;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(camPos);
    this.camera.lookAt(lookPos);

    this.skyDome.position.copy(this.camera.position);
    this.skyDome.material.uniforms.uTime.value = elapsed;
    this.skyDome.material.uniforms.uMouse.value.copy(this.smoothPointer);

    this.updateAtmosphere(this.currentProgress);
    this.spaceCosmos.update(elapsed);
    this.avengersWorld.update(elapsed);
    this.maxtonWorld.update(elapsed);
    this.floatingPetals.update(elapsed);
    this.stardust.material.uniforms.uTime.value = elapsed;
    this.stardust.material.uniforms.uScrollSpeed.value = scrollSpeed;
    this.portals.update(elapsed, this.currentProgress);

    let nextHovered = -1;
    if (this.hasFinePointer && this.isEntered && !this.isModalOpen && !this.isDraggingHeart) {
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster
        .intersectObjects(this.memories.interactiveMeshes, false)
        .filter((h) => h.object.parent?.visible && this.memories.group.visible);
      if (hits.length > 0 && hits[0].distance < 28) {
        nextHovered = hits[0].object.userData.memoryIndex;
      }
    }

    if (nextHovered !== this.hoveredMemoryIndex) {
      this.hoveredMemoryIndex = nextHovered;
      if (nextHovered >= 0) {
        this.onHoverState?.({ interactive: true, dragging: false, label: 'View' });
      } else {
        this.onHoverState?.({ interactive: false, dragging: false, label: '' });
      }
    }

    this.memories.update(elapsed, this.hoveredMemoryIndex, this.smoothPointer, this.currentProgress);
    this.moonSanctuary.update(elapsed, dt, this.isDraggingHeart);
    this.flyingIronMan.update(elapsed, this.currentProgress, this.themeId === 'avengers');
    this.rollsRoyce.update(elapsed, this.currentProgress, scrollSpeed, this.themeId === 'maxton');
    this.drDoomHologram.update(elapsed, dt);
    this.cakeScenery.update(elapsed);
    this.birthdayCake.update(elapsed, dt);
    this.hearts.update(elapsed);

    this.onProgress?.(this.currentProgress, this.activeChapterIndex);

    if (this.composer) {
      this.filmPass.uniforms.uTime.value = elapsed;
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  };
}
