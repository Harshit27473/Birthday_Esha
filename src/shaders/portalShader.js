import * as THREE from 'three';

export function createPortalVeilMaterial(portalColor = '#f2d2b6', glowColor = '#e8b4bc') {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(portalColor) },
      uColorB: { value: new THREE.Color(glowColor) },
      uIntensity: { value: 0.95 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uIntensity;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float angle = atan(p.y, p.x);

        // Swirling iridescent energy ring + subtle center mist
        float wave = sin(angle * 5.0 - uTime * 1.4 + r * 6.0) * 0.5 + 0.5;
        float wave2 = cos(angle * 3.0 + uTime * 0.9 - r * 4.0) * 0.5 + 0.5;

        float ring = exp(-pow((r - 0.78) * 5.5, 2.0));
        float innerGlow = smoothstep(0.95, 0.0, r) * 0.18;
        float shimmer = mix(0.65, 1.25, wave * 0.6 + wave2 * 0.4);

        vec3 col = mix(uColorB, uColorA, wave * 0.7 + (1.0 - r) * 0.3);
        float alpha = (ring * 0.72 * shimmer + innerGlow) * smoothstep(1.0, 0.88, r) * uIntensity;

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}
