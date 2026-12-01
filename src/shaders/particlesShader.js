import * as THREE from 'three';

export function createStardustField(count = 2400) {
  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const phases = new Float32Array(count);
  const tints = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const radius = 2.2 + Math.pow(Math.random(), 0.7) * 26.0;
    const theta = Math.random() * Math.PI * 2;
    positions[i3] = Math.cos(theta) * radius;
    positions[i3 + 1] = Math.sin(theta) * radius * 0.72 + (Math.random() - 0.5) * 4.0;
    // Distributed along the entire camera flight corridor from z = 22 to z = -135
    positions[i3 + 2] = 22 - Math.random() * 158;

    scales[i] = 0.4 + Math.random() * 2.2;
    phases[i] = Math.random() * Math.PI * 2;
    tints[i] = Math.random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aTint', new THREE.BufferAttribute(tints, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uScrollSpeed: { value: 0 },
      uColorA: { value: new THREE.Color('#ffe6c8') },
      uColorB: { value: new THREE.Color('#dbe6f2') },
    },
    vertexShader: /* glsl */ `
      attribute float aScale;
      attribute float aPhase;
      attribute float aTint;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uScrollSpeed;

      varying float vAlpha;
      varying float vTint;

      void main() {
        vec3 pos = position;
        pos.x += sin(uTime * 0.35 + aPhase) * 0.35;
        pos.y += cos(uTime * 0.28 + aPhase * 1.3) * 0.3;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float dist = max(-mvPosition.z, 1.0);
        float twinkle = 0.55 + 0.45 * sin(uTime * 1.6 + aPhase * 3.0);
        float boost = 1.0 + clamp(abs(uScrollSpeed) * 28.0, 0.0, 1.5);

        gl_PointSize = aScale * 17.5 * uPixelRatio * boost * (1.0 / dist);
        vAlpha = twinkle * smoothstep(95.0, 14.0, dist) * smoothstep(0.6, 3.0, dist);
        vTint = aTint;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying float vAlpha;
      varying float vTint;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;

        // Soft glowing bokeh core + halo
        float core = smoothstep(0.5, 0.0, d);
        core = pow(core, 2.5);

        vec3 col = mix(uColorA, uColorB, vTint);
        gl_FragColor = vec4(col, core * vAlpha * 0.62);
      }
    `,
  });

  return new THREE.Points(geometry, material);
}
