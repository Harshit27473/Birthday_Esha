import * as THREE from 'three';

function createAstrolabeHaloShader(glowColor) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(glowColor) },
      uIntensity: { value: 1.0 },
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
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ang = atan(p.y, p.x);

        float arc1 = smoothstep(0.025, 0.0, abs(r - 0.92)) * (0.5 + 0.5 * sin(ang * 3.0 - uTime * 0.8));
        float arc2 = smoothstep(0.018, 0.0, abs(r - 0.84)) * (0.5 + 0.5 * cos(ang * 5.0 + uTime * 0.6));
        float glow = exp(-pow((r - 0.9) * 8.0, 2.0)) * 0.28;

        float alpha = (arc1 * 0.45 + arc2 * 0.35 + glow) * smoothstep(1.0, 0.88, r) * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

/**
 * Precision Celestial Astrolabe Portals along the space flight path.
 */
export function createChapterPortals(curve, chapters) {
  const group = new THREE.Group();
  const portals = [];

  const mainRingGeo = new THREE.TorusGeometry(4.9, 0.042, 24, 160);
  const outerRingGeo = new THREE.TorusGeometry(5.35, 0.018, 16, 160);
  const haloGeo = new THREE.CircleGeometry(5.2, 72);
  const nodeGeo = new THREE.SphereGeometry(0.075, 16, 16);

  chapters.forEach((chapter, index) => {
    const portalGroup = new THREE.Group();
    const pos = curve.getPointAt(Math.min(chapter.t + 0.03, 0.99));
    const tangent = curve.getTangentAt(Math.min(chapter.t + 0.03, 0.99));

    portalGroup.position.copy(pos);
    portalGroup.lookAt(pos.clone().add(tangent));

    // Brushed champagne-gold precision astrolabe ring
    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#efd3b4'),
      metalness: 0.92,
      roughness: 0.18,
      emissive: new THREE.Color(chapter.glow),
      emissiveIntensity: 0.18,
    });
    const mainRing = new THREE.Mesh(mainRingGeo, ringMat);
    portalGroup.add(mainRing);

    // Outer tilted dark-silver orbital hairline
    const outerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#a4b6cc'),
      metalness: 0.85,
      roughness: 0.22,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerMat);
    outerRing.rotation.x = 0.2;
    outerRing.rotation.y = -0.15;
    portalGroup.add(outerRing);

    // Subtle cosmic ring shimmer
    const haloMat = createAstrolabeHaloShader(chapter.glow);
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    portalGroup.add(haloMesh);

    // 12 precision celestial clock-face nodes
    const nodes = new THREE.Group();
    const nodeMat = new THREE.MeshStandardMaterial({
      color: '#fff5e4',
      emissive: new THREE.Color(chapter.glow),
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * Math.PI * 2;
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.set(Math.cos(a) * 4.9, Math.sin(a) * 4.9, 0);
      node.scale.setScalar(n % 3 === 0 ? 1.25 : 0.65);
      nodes.add(node);
    }
    portalGroup.add(nodes);

    group.add(portalGroup);
    portals.push({
      index,
      t: chapter.t,
      outerRing,
      nodes,
      haloMat,
    });
  });

  function update(elapsed, currentProgress) {
    for (const p of portals) {
      p.haloMat.uniforms.uTime.value = elapsed + p.index * 1.1;
      p.outerRing.rotation.z = elapsed * 0.08 + p.index;
      p.nodes.rotation.z = -elapsed * 0.04;

      const distT = Math.abs(currentProgress - (p.t + 0.03));
      const fade = THREE.MathUtils.smoothstep(distT, 0.004, 0.045);
      p.haloMat.uniforms.uIntensity.value = 0.15 + fade * 0.85;
    }
  }

  return { group, update };
}
