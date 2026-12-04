import * as THREE from 'three';

/**
 * Multi-theme Sky Dome:
 *   uThemeMode = 0.0 -> Space (Milky Way galactic core + nebulae + multi-magnitude stars)
 *   uThemeMode = 1.0 -> Avengers (Endgame stormy crimson-indigo clouds + golden horizon + Stark atmospheric energy)
 *   uThemeMode = 2.0 -> Maxton Hall (Royal midnight velvet night + subtle stars + misty emerald-gold estate horizon)
 */
export function createSkyDome() {
  const geometry = new THREE.SphereGeometry(280, 64, 40);

  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uThemeMode: { value: 0.0 },
      uSpaceBase: { value: new THREE.Color('#03050a') },
      uNebulaA: { value: new THREE.Color('#13294b') },
      uNebulaB: { value: new THREE.Color('#6b483b') },
      uGlowColor: { value: new THREE.Color('#ffdfb8') },
      uMouse: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uThemeMode;
      uniform vec3 uSpaceBase;
      uniform vec3 uNebulaA;
      uniform vec3 uNebulaB;
      uniform vec3 uGlowColor;
      uniform vec2 uMouse;

      varying vec3 vWorldDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = p * 2.04 + vec3(0.21, 0.37, 0.14);
          a *= 0.5;
        }
        return v;
      }

      float starLayer(vec3 dir, float gridScale, float threshold, float time) {
        vec3 cell = floor(dir * gridScale);
        float rnd = hash(cell);
        if (rnd < threshold) return 0.0;
        vec3 starCenter = normalize(cell + 0.5 + (vec3(hash(cell + 1.0), hash(cell + 2.0), hash(cell + 3.0)) - 0.5) * 0.5);
        float d = length(dir - starCenter) * gridScale;
        float twinkle = 0.65 + 0.35 * sin(time * (1.2 + fract(rnd * 19.0) * 2.0) + rnd * 90.0);
        return exp(-d * d * 7.5) * twinkle;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        vec3 col = uSpaceBase;

        if (uThemeMode < 0.5) {
          // --- SPACE THEME: Diagonal Milky Way & Emission Nebulae ---
          vec3 galDir = normalize(vec3(
            dir.x * 0.85 - dir.y * 0.52,
            dir.x * 0.52 + dir.y * 0.85,
            dir.z
          ));

          float band = exp(-pow(galDir.y * 3.1, 2.0));
          float neb1 = fbm(galDir * 2.6 + vec3(uTime * 0.004, 0.0, uTime * 0.003));
          float neb2 = fbm(galDir * 5.2 + vec3(3.1, 1.7, 0.9));

          float dustRift = smoothstep(0.42, 0.68, fbm(galDir * 4.4 + vec3(1.2, 4.5, 2.1)));
          float milkyDensity = band * smoothstep(0.32, 0.82, neb1) * (1.0 - dustRift * 0.62);

          vec3 nebCol = mix(uNebulaA, uNebulaB, smoothstep(0.35, 0.78, neb2));
          vec3 coreDir = normalize(vec3(0.28 + uMouse.x * 0.05, 0.08 + uMouse.y * 0.05, -1.0));
          float coreFocus = pow(max(dot(dir, coreDir), 0.0), 4.0);

          col += nebCol * milkyDensity * 0.72;
          col += uGlowColor * milkyDensity * coreFocus * 0.34;

          float wisp = smoothstep(0.55, 0.9, fbm(dir * 2.1 + vec3(5.2, 2.1, 3.4)));
          col += uNebulaA * wisp * 0.16;

          float s1 = starLayer(dir, 130.0, 0.9935, uTime);
          float s2 = starLayer(dir, 240.0, 0.9915, uTime * 0.8);
          float s3 = starLayer(dir, 380.0, 0.988, uTime * 0.5);

          vec3 starTint1 = mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.9, 0.76), fract(hash(floor(dir * 130.0)) * 53.0));
          vec3 starTint2 = mix(vec3(0.84, 0.9, 1.0), vec3(1.0, 0.94, 0.86), fract(hash(floor(dir * 240.0)) * 31.0));

          col += starTint1 * s1 * 1.35;
          col += starTint2 * s2 * 0.65;
          col += vec3(0.85, 0.9, 1.0) * s3 * 0.28;
        } else if (uThemeMode < 1.5) {
          // --- AVENGERS THEME: Endgame Stormy Battle Twilight & Stark Horizon ---
          float elev = dir.y;
          vec3 zenith = vec3(0.03, 0.04, 0.09);
          vec3 midSky = vec3(0.14, 0.06, 0.11);
          vec3 horizon = vec3(0.32, 0.12, 0.09);

          col = mix(midSky, zenith, smoothstep(0.0, 0.65, elev));
          float horizonBand = exp(-pow((elev + 0.02) * 5.2, 2.0));
          col = mix(col, horizon, horizonBand * 0.85);

          // Swirling battle storm clouds lit by orange/crimson fire & cyan arc energy
          vec3 cloudCoord = vec3(dir.x * 2.4 + uTime * 0.012, dir.y * 4.5, dir.z * 2.4 - uTime * 0.008);
          float storm1 = fbm(cloudCoord);
          float storm2 = fbm(cloudCoord * 2.1 + vec3(2.4, 1.1, 4.2));
          float cloudMask = smoothstep(0.36, 0.78, storm1);

          col += vec3(0.55, 0.16, 0.12) * cloudMask * (0.35 + 0.45 * horizonBand);
          col += vec3(0.12, 0.46, 0.66) * smoothstep(0.52, 0.84, storm2) * (0.28 + 0.25 * max(elev, 0.0));

          // Distant golden-cyan horizon flash
          vec3 focusDir = normalize(vec3(0.15 + uMouse.x * 0.05, 0.02, -1.0));
          float glow = pow(max(dot(dir, focusDir), 0.0), 5.0);
          col += vec3(0.95, 0.65, 0.32) * glow * 0.28;
        } else {
          // --- MAXTON HALL THEME: Royal Velvet Night, Moonlit Clouds & Candlelight Mist ---
          float elev = dir.y;
          vec3 zenith = vec3(0.015, 0.035, 0.065);
          vec3 midSky = vec3(0.035, 0.085, 0.085);
          vec3 estateMist = vec3(0.11, 0.16, 0.13);

          col = mix(midSky, zenith, smoothstep(0.02, 0.65, elev));
          float mistBand = exp(-pow((elev + 0.04) * 5.5, 2.0));
          col = mix(col, estateMist, mistBand * 0.9);

          // Soft moonlit clouds drifting behind the castle spires
          float clouds = fbm(vec3(dir.x * 3.0 + uTime * 0.006, dir.y * 5.5, dir.z * 3.0));
          float cloudLit = smoothstep(0.45, 0.82, clouds) * smoothstep(-0.1, 0.55, elev);
          col += vec3(0.14, 0.20, 0.22) * cloudLit * 0.45;

          // Warm golden estate glow along the lower horizon
          col += vec3(0.45, 0.34, 0.18) * exp(-pow((elev + 0.06) * 8.5, 2.0)) * 0.42;

          // Delicate upper night sky stars (subtle, no Milky Way)
          float skyMask = smoothstep(0.05, 0.4, elev);
          float s1 = starLayer(dir, 145.0, 0.9945, uTime) * skyMask;
          float s2 = starLayer(dir, 260.0, 0.993, uTime * 0.7) * skyMask;
          col += vec3(1.0, 0.95, 0.86) * (s1 * 1.1 + s2 * 0.45);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
