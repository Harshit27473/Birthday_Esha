import * as THREE from 'three';

/**
 * Creates a lush generative abstract watercolor/aurora keepsake painting
 * when a memory slot does not yet have a custom photo. Zero debug text.
 */
function makeArtisticArtworkTexture(memory, index) {
  const isLandscape = memory.aspect > 1.05;
  const width = isLandscape ? 1024 : 800;
  const height = isLandscape ? 780 : 1000;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const palettes = [
    ['#09101d', '#1b2b46', '#72655c'],
    ['#0a141c', '#1c363e', '#768274'],
    ['#0f0e1a', '#28263e', '#8c6e58'],
    ['#080e1a', '#172740', '#69626e'],
  ];
  const pal = palettes[memory.chapterIndex % palettes.length] || palettes[0];

  // Deep cosmos twilight canvas gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, pal[0]);
  grad.addColorStop(0.58, pal[1]);
  grad.addColorStop(1, pal[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Soft celestial moonlight orbs
  const orbs = [
    { x: 0.3 + (index % 3) * 0.18, y: 0.34, r: 0.45, c: 'rgba(255, 232, 198, 0.24)' },
    { x: 0.68 - (index % 2) * 0.22, y: 0.62, r: 0.42, c: 'rgba(160, 200, 240, 0.18)' },
    { x: 0.5, y: 0.44, r: 0.22, c: 'rgba(255, 246, 228, 0.28)' },
  ];

  orbs.forEach((o) => {
    const g = ctx.createRadialGradient(
      width * o.x,
      height * o.y,
      10,
      width * o.x,
      height * o.y,
      width * o.r
    );
    g.addColorStop(0, o.c);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  });

  // Delicate botanical tulip silhouette in warm gold hairline
  ctx.strokeStyle = 'rgba(255, 242, 224, 0.38)';
  ctx.lineWidth = 2;
  const cx = width * 0.5;
  const cy = height * 0.46;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 125);
  ctx.quadraticCurveTo(cx + 8, cy + 45, cx, cy);
  ctx.stroke();

  // Tulip cup petals
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.bezierCurveTo(cx - 58, cy - 12, cx - 54, cy - 86, cx - 18, cy - 104);
  ctx.quadraticCurveTo(cx, cy - 78, cx, cy - 92);
  ctx.quadraticCurveTo(cx, cy - 78, cx + 18, cy - 104);
  ctx.bezierCurveTo(cx + 54, cy - 86, cx + 58, cy - 12, cx, cy);
  ctx.stroke();

  // Fine editorial inner hairline frame (pure visual placeholder without text overlay)
  ctx.strokeStyle = 'rgba(255, 240, 220, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(32, 32, width - 64, height - 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  return { texture, dataUrl: canvas.toDataURL('image/png') };
}

function createRoundedSlabGeometry(width, height, radius = 0.16, depth = 0.08) {
  const x = -width / 2;
  const y = -height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.028,
    bevelSegments: 6,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

function createPhotoShaderMaterial(texture) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uMap: { value: texture },
      uHover: { value: 0 },
      uTime: { value: 0 },
      uFade: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uHover;
      uniform float uTime;
      uniform float uFade;
      varying vec2 vUv;

      float roundedBoxSDF(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      }

      void main() {
        vec2 centered = vUv - 0.5;
        float dist = roundedBoxSDF(centered, vec2(0.492), 0.055);
        float mask = 1.0 - smoothstep(-0.008, 0.008, dist);
        if (mask < 0.01 || uFade < 0.02) discard;

        vec4 tex = texture2D(uMap, vUv);

        // Subtle hover-only highlight without synthetic continuous sweep
        float sheen = exp(-pow((vUv.x + vUv.y - 1.0) * 3.0, 2.0)) * (uHover * 0.08);
        vec3 col = tex.rgb * (0.98 + uHover * 0.08) + vec3(1.0, 0.96, 0.9) * sheen;

        gl_FragColor = vec4(col, mask * 0.99 * uFade);
      }
    `,
  });
}

export function createMemoryGallery(curve, memories, onAssetReady) {
  const group = new THREE.Group();
  const cards = [];
  const interactiveMeshes = [];
  const loader = new THREE.TextureLoader();

  const glassSlabMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#161c28'),
    roughness: 0.2,
    metalness: 0.35,
    transparent: true,
    opacity: 0.78,
    iridescence: 0.22,
    clearcoat: 0.85,
    envMapIntensity: 1.35,
  });

  const goldRimMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f7d8bc'),
    metalness: 0.85,
    roughness: 0.18,
    iridescence: 0.5,
  });

  memories.forEach((mem, idx) => {
    const cardGroup = new THREE.Group();
    const basePos = curve.getPointAt(mem.t);
    const tangent = curve.getTangentAt(mem.t);
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const worldPos = basePos
      .clone()
      .addScaledVector(right, mem.offset[0])
      .addScaledVector(up, mem.offset[1]);
    cardGroup.position.copy(worldPos);

    cardGroup.lookAt(basePos.clone().addScaledVector(tangent, -6));
    cardGroup.rotateY(mem.rotY);

    const cardHeight = mem.aspect > 1.05 ? 1.72 : 2.08;
    const cardWidth = cardHeight * mem.aspect;

    const artwork = makeArtisticArtworkTexture(mem, idx);
    mem.fallbackDataUrl = artwork.dataUrl;
    mem.hasRealPhoto = false;
    mem.customDataUrl = null;

    const photoGeo = new THREE.PlaneGeometry(cardWidth, cardHeight);
    const photoMat = createPhotoShaderMaterial(artwork.texture);
    const photoMesh = new THREE.Mesh(photoGeo, photoMat);
    photoMesh.position.z = 0.068;
    photoMesh.userData.memoryIndex = idx;
    cardGroup.add(photoMesh);
    interactiveMeshes.push(photoMesh);

    // Sculpted beveled glass monolith backing (per-card material opacity for smooth window fade)
    const cardSlabMat = glassSlabMat.clone();
    const slabGeo = createRoundedSlabGeometry(cardWidth + 0.22, cardHeight + 0.22, 0.14, 0.075);
    const slabMesh = new THREE.Mesh(slabGeo, cardSlabMat);
    slabMesh.position.z = -0.01;
    cardGroup.add(slabMesh);

    // Subtle pearl/gold floating pin above frame
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), goldRimMat);
    pin.position.set(0, cardHeight * 0.5 + 0.22, 0.02);
    cardGroup.add(pin);

    group.add(cardGroup);

    cards.push({
      group: cardGroup,
      photoMat,
      slabMat: cardSlabMat,
      pin,
      artworkTex: artwork.texture,
      t: mem.t,
      basePos: basePos.clone(),
      right: right.clone(),
      up: up.clone(),
      offset: mem.offset,
      baseY: worldPos.y,
      baseRotY: cardGroup.rotation.y,
      baseRotX: cardGroup.rotation.x,
      baseScale: 1.0,
      phase: idx * 0.9,
      hoverAmount: 0,
    });

    // Try loading static photo from /public/photos/
    loader.load(
      mem.src,
      (loadedTex) => {
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        photoMat.uniforms.uMap.value = loadedTex;
        mem.hasRealPhoto = true;
        onAssetReady?.();
      },
      undefined,
      () => {
        onAssetReady?.();
      }
    );
  });

  function applyCustomPhoto(index, dataUrl) {
    const card = cards[index];
    const mem = memories[index];
    if (!card || !mem) return;

    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      card.photoMat.uniforms.uMap.value = tex;
      mem.customDataUrl = dataUrl;
      mem.hasRealPhoto = true;
    };
    img.src = dataUrl;
  }

  function setViewportAspect(aspect) {
    const isPortrait = aspect < 0.95;
    const lateralScale = isPortrait ? THREE.MathUtils.clamp(aspect * 1.02, 0.44, 0.88) : 1.12;
    const cardScale = isPortrait ? 0.82 : 1.0;

    cards.forEach((card) => {
      const nextPos = card.basePos
        .clone()
        .addScaledVector(card.right, card.offset[0] * lateralScale)
        .addScaledVector(card.up, card.offset[1]);
      card.group.position.x = nextPos.x;
      card.group.position.z = nextPos.z;
      card.baseY = nextPos.y;
      card.baseScale = cardScale;
    });
  }

  function update(elapsed, hoveredIndex, pointerNDC, currentProgress = 0) {
    cards.forEach((card, idx) => {
      // Only show a gentle 2-3 card corridor window ahead so photos never crowd the view
      const deltaT = card.t - currentProgress;
      const fadeIn = THREE.MathUtils.smoothstep(deltaT, -0.025, 0.005);
      const fadeOut = 1.0 - THREE.MathUtils.smoothstep(deltaT, 0.085, 0.145);
      const visibility = fadeIn * fadeOut;

      card.group.visible = visibility > 0.02;
      if (!card.group.visible) return;

      const isHovered = hoveredIndex === idx;
      card.hoverAmount += ((isHovered ? 1 : 0) - card.hoverAmount) * 0.12;

      card.photoMat.uniforms.uTime.value = elapsed;
      card.photoMat.uniforms.uHover.value = card.hoverAmount;
      card.photoMat.uniforms.uFade.value = visibility;
      card.slabMat.opacity = visibility * 0.78;
      card.pin.visible = visibility > 0.35;

      card.group.position.y = card.baseY + Math.sin(elapsed * 0.8 + card.phase) * 0.12;

      const targetRotY = card.baseRotY + card.hoverAmount * pointerNDC.x * 0.18;
      const targetRotX = card.baseRotX - card.hoverAmount * pointerNDC.y * 0.12;
      card.group.rotation.y += (targetRotY - card.group.rotation.y) * 0.1;
      card.group.rotation.x += (targetRotX - card.group.rotation.x) * 0.1;

      const scale = card.baseScale * (0.94 + visibility * 0.06 + card.hoverAmount * 0.075);
      card.group.scale.setScalar(scale);
    });
  }

  return { group, interactiveMeshes, applyCustomPhoto, setViewportAspect, update };
}
