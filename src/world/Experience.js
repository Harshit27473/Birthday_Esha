import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { STORY_CONFIG } from '../config/story.js';
import { createSkyDome } from '../shaders/skyShader.js';
import { createStardustField } from '../shaders/particlesShader.js';
import { FilmVignetteShader } from '../shaders/postProcessShader.js';
import { createTwilightEnvironment } from './ProceduralEnvironment.js';
import { createSpaceCosmos } from './SpaceCosmos.js';
import { createFloatingPetals } from './FloatingPetals.js';
import { createChapterPortals } from './Portals.js';
import { createMemoryGallery } from './MemoryGallery.js';
import { createMoonSanctuary } from './MoonSanctuary.js';
import { createIronManHologram } from './IronManHologram.js';
import { createTulipGarden } from './TulipGarden.js';

export class Experience {
  constructor({ container, onProgress, onChapterChange, onMemoryClick, onHoverState, onReady }) {
    this.container = container;
    this.onProgress = onProgress;
    this.onChapterChange = onChapterChange;
    this.onMemoryClick = onMemoryClick;
    this.onHoverState = onHoverState;
    this.onReady = onReady;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio, 2);

    this.targetProgress = 0;
    this.currentProgress = 0;
    this.prevProgress = 0;
    this.activeChapterIndex = 0;
    this.isModalOpen = false;
    this.isEntered = false;

    this.pointerNDC = new THREE.Vector2(0, 0);
    this.smoothPointer = new THREE.Vector2(0, 0);
    this.isDraggingHeart = false;
    this.lastDrag = { x: 0, y: 0 };
    this.hoveredMemoryIndex = -1;

    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();

    this.initRenderer();
    this.initScene();
    this.initPostProcessing();
    this.bindEvents();
    this.animate();
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);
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

    this.floatingPetals = createFloatingPetals(200);
    this.scene.add(this.floatingPetals.mesh);

    // Subtle deep-space starlight illumination
    const ambient = new THREE.AmbientLight('#cdd9eb', 0.72);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#fff0d6', 2.2);
    keyLight.position.set(-12, 10, 14);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#7ea8dc', 1.4);
    rimLight.position.set(12, -4, -14);
    this.scene.add(rimLight);

    this.stardust = createStardustField(950);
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
    this.moonSanctuary = createMoonSanctuary(sanctuaryPos, this.renderer);
    this.scene.add(this.moonSanctuary.root);

    this.ironManHologram = createIronManHologram(
      sanctuaryPos.clone().add(new THREE.Vector3(0, 0.15, 3.3))
    );
    this.scene.add(this.ironManHologram.root);

    const holoLight = new THREE.PointLight('#7be8ff', 2.8, 14, 1.4);
    holoLight.position.copy(sanctuaryPos).add(new THREE.Vector3(0, 1.2, 5.2));
    this.scene.add(holoLight);

    this.tulips = createTulipGarden(this.curve, sanctuaryPos);
    this.tulips.setViewportAspect(aspect);
    this.scene.add(this.tulips.group);

    const moonLight = new THREE.PointLight('#ffe7cc', 4.8, 28, 1.3);
    moonLight.position.copy(sanctuaryPos).add(new THREE.Vector3(-4.5, 2.5, 4.8));
    this.scene.add(moonLight);

    const moonRim = new THREE.PointLight('#9ec4f0', 3.4, 22, 1.4);
    moonRim.position.copy(sanctuaryPos).add(new THREE.Vector3(4.5, -1.5, -2.5));
    this.scene.add(moonRim);

    this.tmpNebAA = new THREE.Color();
    this.tmpNebAB = new THREE.Color();
    this.tmpNebBA = new THREE.Color();
    this.tmpNebBB = new THREE.Color();
    this.tmpGlowA = new THREE.Color();
    this.tmpGlowB = new THREE.Color();
  }

  initPostProcessing() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this.dpr);
    this.composer.setSize(this.width, this.height);

    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      0.42,
      0.65,
      0.72
    );
    this.composer.addPass(this.bloomPass);

    this.filmPass = new ShaderPass(FilmVignetteShader);
    this.composer.addPass(this.filmPass);

    this.composer.addPass(new OutputPass());
  }

  bindEvents() {
    window.addEventListener('resize', this.handleResize);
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
          this.moonSanctuary.addDragDelta(dx, -dy);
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
          const hits = this.raycaster.intersectObjects(this.memories.interactiveMeshes, false);
          if (hits.length > 0 && hits[0].distance < 32) {
            this.onMemoryClick?.(hits[0].object.userData.memoryIndex);
          }
        }
        this.touchState = null;
      },
      { passive: true }
    );
  }

  handleResize = () => {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio, 2);

    const aspect = this.width / this.height;
    this.baseFov = this.getResponsiveFov(aspect);
    this.camera.aspect = aspect;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.memories.setViewportAspect(aspect);
    this.tulips.setViewportAspect(aspect);

    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(this.dpr);
    this.composer.setSize(this.width, this.height);
    this.composer.setPixelRatio(this.dpr);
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
    if (!this.isEntered || this.isModalOpen) return;
    if (e.target.closest('button, input, label, .modal-backdrop, .heart-studio, .chapter-rail, .hud-top')) {
      return;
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
  }

  jumpToProgress(t) {
    this.targetProgress = THREE.MathUtils.clamp(t, 0, 1);
  }

  setEntered(val) {
    this.isEntered = val;
  }

  setModalOpen(val) {
    this.isModalOpen = val;
  }

  setSanctuaryPreset(preset) {
    this.moonSanctuary.setPreset(preset);
  }

  triggerWishBurst(onGranted) {
    this.moonSanctuary.triggerWishBurst(onGranted);
  }

  setIronManActive(active) {
    this.ironManHologram.setActive(active);
  }

  toggleIronMan() {
    return this.ironManHologram.toggle();
  }

  applyCustomPhoto(index, dataUrl) {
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
    skyU.uNebulaA.value.copy(this.tmpNebAA.set(chA.nebulaA)).lerp(this.tmpNebAB.set(chB.nebulaA), alpha);
    skyU.uNebulaB.value.copy(this.tmpNebBA.set(chA.nebulaB)).lerp(this.tmpNebBB.set(chB.nebulaB), alpha);
    skyU.uGlowColor.value
      .copy(this.tmpGlowA.set(chA.glow))
      .lerp(this.tmpGlowB.set(chB.glow), alpha);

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

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.prevProgress = this.currentProgress;
    this.currentProgress += (this.targetProgress - this.currentProgress) * 0.055;
    const scrollSpeed = this.currentProgress - this.prevProgress;

    this.smoothPointer.lerp(this.pointerNDC, 0.08);

    const camPos = this.curve.getPointAt(THREE.MathUtils.clamp(this.currentProgress, 0, 0.998));
    const lookT = THREE.MathUtils.clamp(this.currentProgress + 0.028, 0.01, 1.0);
    const lookPos = this.curve.getPointAt(lookT);

    if (this.currentProgress > 0.9) {
      const blend = THREE.MathUtils.smoothstep(this.currentProgress, 0.9, 0.985);
      lookPos.lerp(this.moonSanctuary.root.position, blend);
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
    this.floatingPetals.update(elapsed);
    this.stardust.material.uniforms.uTime.value = elapsed;
    this.stardust.material.uniforms.uScrollSpeed.value = scrollSpeed;
    this.portals.update(elapsed, this.currentProgress);

    let nextHovered = -1;
    if (this.isEntered && !this.isModalOpen && !this.isDraggingHeart) {
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.memories.interactiveMeshes, false);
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

    this.memories.update(elapsed, this.hoveredMemoryIndex, this.smoothPointer);
    this.moonSanctuary.update(elapsed, dt, this.isDraggingHeart);
    this.ironManHologram.update(elapsed, dt);
    this.tulips.update(elapsed);

    this.onProgress?.(this.currentProgress, this.activeChapterIndex);

    this.filmPass.uniforms.uTime.value = elapsed;
    this.composer.render();
  };
}
