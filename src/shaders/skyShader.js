import * as THREE from 'three';

/**
 * Deep Space Sky Dome featuring a sweeping diagonal Milky Way galactic core,
 * interstellar dark dust lanes, emission nebulae, and multi-magnitude stars.
 */
export function createSkyDome() {
  const geometry = new THREE.SphereGeometry(280, 64, 40);

  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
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

        // Deep cosmos void base
        vec3 spaceBase = vec3(0.012, 0.018, 0.038);

        // Tilt coordinates to create a sweeping diagonal Milky Way band across the sky
        vec3 galDir = normalize(vec3(
          dir.x * 0.85 - dir.y * 0.52,
          dir.x * 0.52 + dir.y * 0.85,
          dir.z
        ));

        float band = exp(-pow(galDir.y * 3.1, 2.0));
        float neb1 = fbm(galDir * 2.6 + vec3(uTime * 0.004, 0.0, uTime * 0.003));
        float neb2 = fbm(galDir * 5.2 + vec3(3.1, 1.7, 0.9));

        // Dark interstellar dust rifts cutting through the galactic band
        float dustRift = smoothstep(0.42, 0.68, fbm(galDir * 4.4 + vec3(1.2, 4.5, 2.1)));
        float milkyDensity = band * smoothstep(0.32, 0.82, neb1) * (1.0 - dustRift * 0.62);

        // Galactic core warm amber-gold glow + outer sapphire-teal nebula clouds
        vec3 nebCol = mix(uNebulaA, uNebulaB, smoothstep(0.35, 0.78, neb2));
        vec3 coreDir = normalize(vec3(0.28 + uMouse.x * 0.05, 0.08 + uMouse.y * 0.05, -1.0));
        float coreFocus = pow(max(dot(dir, coreDir), 0.0), 4.0);

        vec3 col = spaceBase;
        col += nebCol * milkyDensity * 0.72;
        col += uGlowColor * milkyDensity * coreFocus * 0.34;

        // Subtle secondary cosmic nebula wisps throughout the dome
        float wisp = smoothstep(0.55, 0.9, fbm(dir * 2.1 + vec3(5.2, 2.1, 3.4)));
        col += uNebulaA * wisp * 0.16;

        // Sparse, natural multi-magnitude starfield with clean dark negative space
        float s1 = starLayer(dir, 130.0, 0.9935, uTime);
        float s2 = starLayer(dir, 240.0, 0.9915, uTime * 0.8);
        float s3 = starLayer(dir, 380.0, 0.988, uTime * 0.5);

        vec3 starTint1 = mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.9, 0.76), fract(hash(floor(dir * 130.0)) * 53.0));
        vec3 starTint2 = mix(vec3(0.84, 0.9, 1.0), vec3(1.0, 0.94, 0.86), fract(hash(floor(dir * 240.0)) * 31.0));

        col += starTint1 * s1 * 1.35;
        col += starTint2 * s2 * 0.65;
        col += vec3(0.85, 0.9, 1.0) * s3 * 0.28;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
