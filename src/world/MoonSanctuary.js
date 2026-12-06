import * as THREE from 'three';
import { createHeroAvengersTower } from './HeroAvengersTower.js';

const MOON_PRESETS = {
  naturalCrescent: {
    sunDir: new THREE.Vector3(-0.78, 0.28, 0.56).normalize(),
    sunColor: '#fff5e4',
    earthshine: '#182438',
    rimColor: '#9ec4f0',
    tint: '#ffffff',
  },
  harvestGold: {
    sunDir: new THREE.Vector3(-0.62, 0.22, 0.75).normalize(),
    sunColor: '#ffd199',
    earthshine: '#241c24',
    rimColor: '#ffc88c',
    tint: '#ffe9d1',
  },
  silverFull: {
    sunDir: new THREE.Vector3(-0.28, 0.18, 0.94).normalize(),
    sunColor: '#f5f8ff',
    earthshine: '#1c2638',
    rimColor: '#c2dcff',
    tint: '#f4f7ff',
  },
  bloodEclipse: {
    sunDir: new THREE.Vector3(-0.84, 0.2, 0.5).normalize(),
    sunColor: '#ffad85',
    earthshine: '#381a1e',
    rimColor: '#ff8a6b',
    tint: '#ffd6c9',
  },
};

/**
 * Bakes a 2048x1024 seamless equirectangular Lunar Surface Map once on the GPU:
 *   R = terrain & multi-scale crater height
 *   G = surface albedo (Maria basalt seas vs bright Highlands + crater ejecta rays)
 *   B = crater rim ridge mask
 */
function bakeLunarMap(renderer, width = 1536, height = 768) {

  const target = new THREE.WebGLRenderTarget(width, height, {
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    generateMipmaps: true,
  });

  const bakeScene = new THREE.Scene();
  const bakeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const bakeMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      const float PI = 3.14159265359;

      vec3 hash33(vec3 p) {
        p = vec3(
          dot(p, vec3(127.1, 311.7, 74.7)),
          dot(p, vec3(269.5, 183.3, 246.1)),
          dot(p, vec3(113.5, 271.9, 124.6))
        );
        return fract(sin(p) * 43758.5453123);
      }

      float hash31(vec3 p) {
        return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
              mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
              mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 6; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(1.7, 9.2, 4.3);
          a *= 0.5;
        }
        return v;
      }

      // Computes realistic impact craters at a given 3D spatial frequency
      // Returns vec2(heightContribution, rayEjecta)
      vec2 craterLayer(vec3 p, float scale, float density) {
        vec3 sp = p * scale;
        vec3 ip = floor(sp);
        vec3 fp = fract(sp);

        float h = 0.0;
        float rays = 0.0;

        for (int z = -1; z <= 1; z++) {
          for (int y = -1; y <= 1; y++) {
            for (int x = -1; x <= 1; x++) {
              vec3 neighbor = vec3(float(x), float(y), float(z));
              vec3 cell = ip + neighbor;
              vec3 rnd = hash33(cell);
              if (rnd.x > density) continue;

              vec3 center = neighbor + 0.18 + 0.64 * rnd;
              vec3 diff = fp - center;
              float dist = length(diff);
              float rad = 0.22 + 0.34 * rnd.y;

              if (dist < rad * 1.85) {
                float nr = dist / rad;
                // Parabolic crater bowl inside rim
                float bowl = smoothstep(1.0, 0.0, nr);
                bowl = -bowl * bowl * 0.85;
                // Sharp raised crater rim crest
                float rim = exp(-pow((nr - 0.96) * 4.5, 2.0)) * 0.42;
                // Subtle central peak for larger craters
                float peak = exp(-pow(nr * 5.2, 2.0)) * 0.16 * step(0.35, rnd.y);

                h += bowl + rim + peak;

                // Bright radial ejecta streaks around fresh craters
                if (rnd.z > 0.68) {
                  float ang = atan(diff.y + diff.z * 0.4, diff.x);
                  float streak = 0.5 + 0.5 * sin(ang * 11.0 + rnd.x * 30.0) * cos(ang * 7.0);
                  float falloff = smoothstep(1.85, 0.88, nr) * smoothstep(0.65, 1.0, nr);
                  rays += streak * falloff * 0.45;
                }
              }
            }
          }
        }
        return vec2(h, rays);
      }

      void main() {
        float lon = vUv.x * 2.0 * PI;
        float lat = (vUv.y - 0.5) * PI;
        vec3 dir = vec3(
          cos(lat) * cos(lon),
          sin(lat),
          cos(lat) * sin(lon)
        );

        // Large basalt Maria basins vs bright Highlands
        float mariaNoise = fbm(dir * 1.9 + vec3(0.4, -0.7, 1.2));
        float mariaMask = smoothstep(0.42, 0.58, mariaNoise);

        // Fine regolith surface roughness
        float micro = fbm(dir * 26.0);
        float meso = fbm(dir * 7.5);

        // 3 octaves of multi-scale impact craters (fast startup across all GPUs)
        vec2 c1 = craterLayer(dir, 3.6, 0.55);
        vec2 c2 = craterLayer(dir + vec3(2.1), 8.2, 0.62);
        vec2 c3 = craterLayer(dir + vec3(5.3), 18.5, 0.72);

        // Maria plains are flatter & darker; highlands are rugged & brighter
        float craterH = c1.x * 0.58 + c2.x * 0.34 + c3.x * 0.18;
        float heightVal = 0.5 + craterH * (0.28 + 0.16 * mariaMask) + (meso - 0.5) * 0.18 + (micro - 0.5) * 0.08;
        heightVal = clamp(heightVal, 0.0, 1.0);

        // Albedo: dark basalt Maria (0.24) vs dusty Highland anorthosite (0.76) + bright rays
        float mariaAlbedo = mix(0.24, 0.74, mariaMask);
        float ejecta = clamp(c1.y * 0.6 + c2.y * 0.5 + c3.y * 0.35, 0.0, 0.55);
        float rimHighlight = clamp((c1.x + c2.x) * 0.35, 0.0, 0.2);
        float albedo = clamp(mariaAlbedo + (micro - 0.5) * 0.14 + ejecta * 0.42 + rimHighlight, 0.1, 0.96);

        float detailMask = clamp(0.5 + (c2.x + c3.x) * 0.45, 0.0, 1.0);
        gl_FragColor = vec4(heightVal, albedo, detailMask, 1.0);
      }
    `,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bakeMat);
  bakeScene.add(quad);

  const prevTarget = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(bakeScene, bakeCam);
  renderer.setRenderTarget(prevTarget);

  quad.geometry.dispose();
  bakeMat.dispose();

  return target;
}

function createFloatingLanterns(count = 16) {
  const group = new THREE.Group();
  const lanterns = [];

  const bodyGeo = new THREE.CylinderGeometry(0.12, 0.08, 0.28, 14, 1, false);
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#ffe8c2',
    emissive: '#ffb86c',
    emissiveIntensity: 1.5,
    roughness: 0.45,
    transparent: true,
    opacity: 0.9,
  });

  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(bodyGeo, lanternMat);
    const angle = (i / count) * Math.PI * 1.6 - Math.PI * 0.8;
    const dist = 6.2 + (i % 4) * 2.6;
    const x = Math.sin(angle) * dist;
    const z = -Math.cos(angle) * dist - 2.5;
    const baseY = -2.8 + (i % 5) * 1.5;
    mesh.position.set(x, baseY, z);
    mesh.scale.setScalar(0.75 + (i % 3) * 0.2);
    group.add(mesh);

    lanterns.push({
      mesh,
      baseX: x,
      baseY,
      speed: 0.2 + (i % 4) * 0.06,
      phase: i * 1.1,
    });
  }

  function update(elapsed) {
    for (const l of lanterns) {
      const cycle = ((l.baseY + elapsed * l.speed + 3.0) % 10.0) - 3.0;
      l.mesh.position.y = cycle;
      l.mesh.position.x = l.baseX + Math.sin(elapsed * 0.45 + l.phase) * 0.3;
      l.mesh.rotation.z = Math.sin(elapsed * 0.65 + l.phase) * 0.06;
    }
  }

  return { group, update };
}

export function createMoonSanctuary(position, renderer, quality = 'high') {
  const tier = quality === true ? 'medium' : quality === false ? 'high' : quality;
  const root = new THREE.Group();
  root.position.copy(position);

  const moonPivot = new THREE.Group();
  root.add(moonPivot);

  const bakeW = tier === 'low' ? 512 : tier === 'medium' ? 1024 : 1536;
  const bakeH = tier === 'low' ? 256 : tier === 'medium' ? 512 : 768;
  const lunarTarget = bakeLunarMap(renderer, bakeW, bakeH);
  const initial = MOON_PRESETS.naturalCrescent;

  // High-density sphere scaled appropriately for high, mid, or low-spec GPUs
  const moonGeo = new THREE.SphereGeometry(
    2.48,
    tier === 'low' ? 52 : tier === 'medium' ? 80 : 128,
    tier === 'low' ? 36 : tier === 'medium' ? 56 : 96
  );

  const moonMat = new THREE.ShaderMaterial({
    uniforms: {
      uLunarMap: { value: lunarTarget.texture },
      uMoonPhoto: { value: null },
      uHasMoonPhoto: { value: 0 },
      uSunDir: { value: initial.sunDir.clone() },
      uSunColor: { value: new THREE.Color(initial.sunColor) },
      uEarthshine: { value: new THREE.Color(initial.earthshine) },
      uRimColor: { value: new THREE.Color(initial.rimColor) },
      uTint: { value: new THREE.Color(initial.tint) },
      uTexelSize: { value: new THREE.Vector2(1 / bakeW, 1 / bakeH) },
      uWishBoost: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform sampler2D uLunarMap;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalDir;

      void main() {
        vUv = uv;
        vLocalDir = normalize(position);

        float h = texture2D(uLunarMap, uv).r;
        vec3 displaced = position + normal * (h - 0.5) * 0.14;

        vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uLunarMap;
      uniform sampler2D uMoonPhoto;
      uniform float uHasMoonPhoto;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uEarthshine;
      uniform vec3 uRimColor;
      uniform vec3 uTint;
      uniform vec2 uTexelSize;
      uniform float uWishBoost;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalDir;

      void main() {
        vec4 mapData = texture2D(uLunarMap, vUv);
        float h = mapData.r;
        float albedo = mapData.g;

        // Compute tangent-frame normal perturbation from neighboring height samples
        float hR = texture2D(uLunarMap, vUv + vec2(uTexelSize.x * 1.5, 0.0)).r;
        float hU = texture2D(uLunarMap, vUv + vec2(0.0, uTexelSize.y * 1.5)).r;

        vec3 n = normalize(vWorldNormal);
        vec3 upRef = abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 tangent = normalize(cross(upRef, n));
        vec3 bitangent = cross(n, tangent);

        float bumpStrength = 5.4;
        vec3 bumpedNormal = normalize(n - tangent * (hR - h) * bumpStrength - bitangent * (hU - h) * bumpStrength);

        vec3 sun = normalize(uSunDir);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);

        // Lommel-Seeliger + Oren-Nayar style lunar regolith shading (realistic retro-reflection & sharp terminator)
        float ndotl = max(dot(bumpedNormal, sun), 0.0);
        float ndotv = max(dot(bumpedNormal, viewDir), 0.05);
        float macroNdotL = dot(n, sun);

        // Soft shadow falloff near the geometric terminator
        float terminator = smoothstep(-0.08, 0.14, macroNdotL);
        float regolith = (ndotl / (ndotl + ndotv + 0.35)) * 1.65;
        float lit = mix(ndotl, regolith, 0.55) * terminator;

        // Subtle warm/gray lunar color variation
        vec3 rockColor = mix(vec3(0.58, 0.57, 0.56), vec3(0.86, 0.85, 0.83), albedo) * uTint;

        // Faint cool Earthshine on the unlit night side so the sphere silhouette reads clearly
        float earthLit = 0.32 + 0.68 * max(dot(bumpedNormal, vec3(0.25, 0.2, 0.95)), 0.0);
        vec3 nightCol = rockColor * uEarthshine * earthLit;

        vec3 dayCol = rockColor * uSunColor * lit * 1.48;

        // Delicate illuminated limb glow along the sunlit edge
        float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 3.6);
        vec3 limb = uRimColor * fresnel * (0.28 * terminator + 0.06 + uWishBoost * 0.45);

        vec3 finalCol = dayCol + nightCol + limb;

        if (uHasMoonPhoto > 0.5 && vLocalDir.z > 0.05) {
          vec3 pDir = normalize(vLocalDir);
          vec2 pPlane = pDir.xy;
          float r = length(pPlane);
          vec2 photoUv = vec2(
            pPlane.x / (1.58 * 1.3333) + 0.40,
            pPlane.y / 1.58 + 0.48
          );

          float frontFacing = smoothstep(0.08, 0.52, pDir.z);
          float radialMask = 1.0 - smoothstep(0.36, 0.74, r);
          float inBounds =
            step(0.01, photoUv.x) *
            step(photoUv.x, 0.99) *
            step(0.01, photoUv.y) *
            step(photoUv.y, 0.99);
          float photoMask = frontFacing * radialMask * inBounds;

          vec3 photoCol = texture2D(uMoonPhoto, clamp(photoUv, 0.0, 1.0)).rgb;
          float lunarGrain = mix(0.88, 1.06, albedo) * mix(0.84, 1.06, h);
          vec3 litPortrait = photoCol * lunarGrain * uTint * (0.72 + 0.34 * lit + uWishBoost * 0.25);

          finalCol = mix(finalCol, litPortrait + limb * 0.35, photoMask * 0.92);
        }

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });

  const photoLoader = new THREE.TextureLoader();
  photoLoader.load('/photos/moon-portrait.jpg', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    moonMat.uniforms.uMoonPhoto.value = tex;
    moonMat.uniforms.uHasMoonPhoto.value = 1;
  });

  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.rotation.y = 0;
  moonPivot.add(moonMesh);

  // Hero 3D Avengers Tower centerpiece (replaces Moon when Avengers theme is active)
  const heroTower = createHeroAvengersTower(photoLoader);
  moonPivot.add(heroTower.group);

  // Subtle atmospheric lunar corona glow behind the Moon
  const coronaMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#c8dcf4') },
      uBoost: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        // Ring peak just outside lunar radius (~0.62) fading softly outward
        float rimGlow = exp(-pow((d - 0.56) * 4.5, 2.0)) * (0.22 + uBoost * 0.4);
        float outerHalo = exp(-d * d * 2.8) * 0.14;
        float alpha = (rimGlow + outerHalo) * smoothstep(1.0, 0.4, d);
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const coronaPlane = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), coronaMat);
  coronaPlane.position.z = -0.4;
  root.add(coronaPlane);

  // Thin orbital celestial ring around the Moon
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.55, 0.009, 12, 160),
    new THREE.MeshBasicMaterial({
      color: '#ffe2bd',
      transparent: true,
      opacity: 0.35,
    })
  );
  orbitRing.rotation.x = Math.PI * 0.42;
  orbitRing.rotation.y = 0.22;
  root.add(orbitRing);

  // Rising warm birthday lanterns in the distant cosmos
  const lanterns = createFloatingLanterns(tier === 'low' ? 8 : tier === 'medium' ? 12 : 16);
  root.add(lanterns.group);

  // Expanding lunar shockwave on Birthday Wish
  const shockMat = new THREE.MeshBasicMaterial({
    color: '#ffe6c4',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.94, 1.0, 72), shockMat);
  shockRing.rotation.x = Math.PI * 0.42;
  shockRing.rotation.y = 0.22;
  root.add(shockRing);

  // Soft radial bokeh sprite for Birthday Wish Burst
  const spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = 64;
  spriteCanvas.height = 64;
  const sCtx = spriteCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  sGrad.addColorStop(0, 'rgba(255, 252, 244, 1)');
  sGrad.addColorStop(0.32, 'rgba(255, 214, 185, 0.8)');
  sGrad.addColorStop(1, 'rgba(255, 214, 185, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 64, 64);
  const spriteTex = new THREE.CanvasTexture(spriteCanvas);

  const burstCount = tier === 'low' ? 180 : tier === 'medium' ? 320 : 480;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVel = [];
  for (let i = 0; i < burstCount; i++) {
    burstVel.push(new THREE.Vector3());
  }
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));

  const burstMat = new THREE.PointsMaterial({
    color: '#ffe8cc',
    map: spriteTex,
    size: 0.34,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  root.add(burstPoints);

  // --- 3D Wish Comet System ---
  const cometCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(16.0, 10.8, -26.0),
    new THREE.Vector3(6.8, 5.1, -11.0),
    new THREE.Vector3(1.4, 2.0, -2.2),
    new THREE.Vector3(-1.35, 0.75, 2.05),
  ]);

  const cometGroup = new THREE.Group();
  cometGroup.visible = false;
  root.add(cometGroup);

  const cometCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 20, 20),
    new THREE.MeshBasicMaterial({ color: '#fffcf2' })
  );
  cometGroup.add(cometCore);

  const cometGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: spriteTex,
      color: '#ffd7a3',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  cometGlow.scale.set(1.9, 1.9, 1);
  cometGroup.add(cometGlow);

  const cometIonGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: spriteTex,
      color: '#a8d4ff',
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  cometIonGlow.scale.set(2.8, 2.8, 1);
  cometGroup.add(cometIonGlow);

  const cometLight = new THREE.PointLight('#ffdfb8', 0, 16, 1.4);
  cometGroup.add(cometLight);

  // 240-particle trailing comet tail
  const tailCount = 240;
  const tailPos = new Float32Array(tailCount * 3);
  const tailVel = Array.from({ length: tailCount }, () => new THREE.Vector3());
  const tailLife = new Float32Array(tailCount);
  const tailGeo = new THREE.BufferGeometry();
  tailGeo.setAttribute('position', new THREE.BufferAttribute(tailPos, 3));
  const tailMat = new THREE.PointsMaterial({
    color: '#ffe2b8',
    map: spriteTex,
    size: 0.36,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tailPoints = new THREE.Points(tailGeo, tailMat);
  root.add(tailPoints);

  let tailCursor = 0;
  let cometActive = false;
  let cometProgress = 0;
  let onWishGrantedCallback = null;
  const cometDuration = 1.35;
  const tmpCometPos = new THREE.Vector3();
  const tmpCometTan = new THREE.Vector3();

  let burstEnergy = 0;
  let shockScale = 1;
  let targetRotX = 0;
  let targetRotY = 0;
  let currentRotX = 0;
  let currentRotY = 0;
  let centerpieceMode = 'moon';

  function setCenterpieceMode(mode) {
    centerpieceMode = mode === 'tower' ? 'tower' : 'moon';
    const isTower = centerpieceMode === 'tower';
    moonMesh.visible = !isTower;
    coronaPlane.visible = !isTower;
    orbitRing.visible = !isTower;
    heroTower.group.visible = isTower;
    shockMat.color.set(isTower ? '#7be8ff' : '#ffe6c4');
    burstMat.color.set(isTower ? '#9eeeff' : '#ffe8cc');
    cometGlow.material.color.set(isTower ? '#7be8ff' : '#ffd7a3');
  }

  function setPreset(name) {
    const preset = MOON_PRESETS[name];
    if (!preset) return;
    moonMat.uniforms.uSunDir.value.copy(preset.sunDir);
    moonMat.uniforms.uSunColor.value.set(preset.sunColor);
    moonMat.uniforms.uEarthshine.value.set(preset.earthshine);
    moonMat.uniforms.uRimColor.value.set(preset.rimColor);
    moonMat.uniforms.uTint.value.set(preset.tint);
    coronaMat.uniforms.uColor.value.set(preset.rimColor);
  }

  function addDragDelta(dx, dy) {
    targetRotY += dx * 0.0065;
    targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.0055, -0.65, 0.65);
  }

  function igniteBurstAt(origin) {
    burstEnergy = 1.0;
    shockScale = 2.6;
    const posAttr = burstGeo.attributes.position;
    for (let i = 0; i < burstCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      // Mix particles bursting from comet impact point and radiating from the lunar rim
      const fromImpact = i < burstCount * 0.55;
      if (fromImpact) {
        posAttr.setXYZ(
          i,
          origin.x + (Math.random() - 0.5) * 0.4,
          origin.y + (Math.random() - 0.5) * 0.4,
          origin.z + (Math.random() - 0.5) * 0.4
        );
      } else {
        const r0 = 2.55;
        posAttr.setXYZ(
          i,
          Math.sin(phi) * Math.cos(theta) * r0,
          Math.sin(phi) * Math.sin(theta) * r0,
          Math.cos(phi) * r0
        );
      }
      const speed = 2.2 + Math.random() * 5.6;
      burstVel[i].set(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.sin(phi) * Math.sin(theta) * speed + 0.35,
        Math.cos(phi) * speed
      );
    }
    posAttr.needsUpdate = true;
  }

  function triggerWishBurst(onGranted) {
    onWishGrantedCallback = onGranted || null;
    cometActive = true;
    cometProgress = 0;
    cometGroup.visible = true;
    cometLight.intensity = 6.0;
  }

  function update(elapsed, dt, isDragging) {
    if (!isDragging) {
      const idleY = Math.sin(elapsed * 0.35) * 0.14;
      const idleX = centerpieceMode === 'tower' ? 0 : Math.cos(elapsed * 0.28) * 0.05;
      targetRotY += (idleY - targetRotY) * Math.min(1, dt * 0.55);
      targetRotX += (idleX - targetRotX) * Math.min(1, dt * 0.55);
    }

    currentRotX += (targetRotX - currentRotX) * 0.08;
    currentRotY += (targetRotY - currentRotY) * 0.08;

    moonPivot.rotation.set(currentRotX, currentRotY, 0);
    moonPivot.position.y = Math.sin(elapsed * 0.75) * 0.08;

    heroTower.update(elapsed);

    moonMat.uniforms.uWishBoost.value = burstEnergy;
    coronaMat.uniforms.uBoost.value = burstEnergy;
    orbitRing.rotation.z = elapsed * 0.08;

    lanterns.update(elapsed);

    // Update approaching Wish Comet & wake particles
    if (cometActive) {
      cometProgress = Math.min(1, cometProgress + dt / cometDuration);
      const eased = Math.pow(cometProgress, 1.35);

      cometCurve.getPointAt(eased, tmpCometPos);
      cometCurve.getTangentAt(eased, tmpCometTan);
      cometGroup.position.copy(tmpCometPos);

      const pulseScale = 1.0 + Math.sin(elapsed * 28.0) * 0.12;
      cometCore.scale.setScalar(pulseScale);
      cometGlow.scale.setScalar(1.9 * pulseScale);

      // Emit glowing trail particles backward along comet tangent
      const tailAttr = tailGeo.attributes.position;
      for (let s = 0; s < 5; s++) {
        const idx = tailCursor % tailCount;
        tailCursor += 1;
        tailAttr.setXYZ(
          idx,
          tmpCometPos.x + (Math.random() - 0.5) * 0.14,
          tmpCometPos.y + (Math.random() - 0.5) * 0.14,
          tmpCometPos.z + (Math.random() - 0.5) * 0.14
        );
        tailVel[idx]
          .copy(tmpCometTan)
          .multiplyScalar(-2.2 - Math.random() * 1.8)
          .add(
            new THREE.Vector3(
              (Math.random() - 0.5) * 0.7,
              (Math.random() - 0.5) * 0.7,
              (Math.random() - 0.5) * 0.7
            )
          );
        tailLife[idx] = 1.0;
      }
      tailAttr.needsUpdate = true;

      if (cometProgress >= 1) {
        cometActive = false;
        cometGroup.visible = false;
        cometLight.intensity = 0;
        igniteBurstAt(tmpCometPos);
        onWishGrantedCallback?.();
        onWishGrantedCallback = null;
      }
    }

    // Fade and drift existing comet tail particles
    let hasTail = false;
    const tailAttr = tailGeo.attributes.position;
    for (let i = 0; i < tailCount; i++) {
      if (tailLife[i] > 0.01) {
        hasTail = true;
        tailLife[i] *= 0.945;
        tailAttr.setXYZ(
          i,
          tailAttr.getX(i) + tailVel[i].x * dt,
          tailAttr.getY(i) + tailVel[i].y * dt,
          tailAttr.getZ(i) + tailVel[i].z * dt
        );
        tailVel[i].multiplyScalar(0.96);
      } else {
        tailAttr.setXYZ(i, 9999, 9999, 9999);
      }
    }
    if (hasTail) {
      tailAttr.needsUpdate = true;
      tailPoints.visible = true;
    } else {
      tailPoints.visible = false;
    }

    if (burstEnergy > 0.005) {
      const posAttr = burstGeo.attributes.position;
      for (let i = 0; i < burstCount; i++) {
        posAttr.setXYZ(
          i,
          posAttr.getX(i) + burstVel[i].x * dt,
          posAttr.getY(i) + burstVel[i].y * dt,
          posAttr.getZ(i) + burstVel[i].z * dt
        );
        burstVel[i].multiplyScalar(0.976);
      }
      posAttr.needsUpdate = true;
      burstEnergy *= 0.982;
      burstMat.opacity = Math.min(burstEnergy * 1.25, 0.96);

      shockScale += dt * 9.5;
      shockRing.scale.setScalar(shockScale);
      shockMat.opacity = burstEnergy * 0.52;
    } else {
      burstMat.opacity = 0;
      shockMat.opacity = 0;
    }
  }

  return {
    root,
    setCenterpieceMode,
    setPreset,
    addDragDelta,
    triggerWishBurst,
    update,
  };
}
