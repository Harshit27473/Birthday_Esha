import * as THREE from 'three';

function createThrusterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(240, 253, 255, 1)');
  g.addColorStop(0.35, 'rgba(110, 228, 255, 0.85)');
  g.addColorStop(0.7, 'rgba(255, 185, 90, 0.35)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Full-body Iron Man Mark LXXXV flying companion for the Avengers theme.
 * Flies ahead of the camera along the spline curve with glowing Arc Reactor,
 * swept-back repulsor arms, and blazing boot thruster plumes.
 */
export function createFlyingIronMan(curve) {
  const root = new THREE.Group();
  root.visible = false;

  const suit = new THREE.Group();
  // Orient suit horizontally so head points forward (-Z in suit local space after lookAt)
  suit.rotation.x = Math.PI * 0.5;
  root.add(suit);

  const redArmorMat = new THREE.MeshPhysicalMaterial({
    color: '#9e131a',
    metalness: 0.85,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: '#330508',
    emissiveIntensity: 0.35,
  });

  const goldArmorMat = new THREE.MeshPhysicalMaterial({
    color: '#f2c166',
    metalness: 0.9,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: '#e5fbff',
    emissive: '#7be8ff',
    emissiveIntensity: 3.0,
    roughness: 0.1,
  });

  // --- Helmet (pointing upward in suit local +Y -> forward in flight!) ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.86, 0.06);
  headGroup.rotation.x = -0.35; // Slight forward gaze while flying

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 18), redArmorMat);
  cranium.scale.set(0.86, 1.08, 0.94);
  headGroup.add(cranium);

  const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.16), goldArmorMat);
  faceplate.position.set(0, -0.02, 0.12);
  headGroup.add(faceplate);

  [-0.065, 0.065].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.024, 0.05), cyanGlowMat);
    eye.position.set(ex, 0.04, 0.2);
    headGroup.add(eye);
  });
  suit.add(headGroup);

  // --- Chest & Torso ---
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.62, 16), redArmorMat);
  chest.scale.set(1.18, 1.0, 0.72);
  chest.position.set(0, 0.38, 0);
  suit.add(chest);

  const absPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.34, 14), goldArmorMat);
  absPlate.scale.set(1.06, 1.0, 0.7);
  absPlate.position.set(0, -0.04, 0);
  suit.add(absPlate);

  // Glowing chest Arc Reactor
  const reactor = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16), cyanGlowMat);
  reactor.rotation.x = Math.PI / 2;
  reactor.position.set(0, 0.44, 0.23);
  suit.add(reactor);

  // Back flight stabilizer flaps
  [-0.18, 0.18].forEach((fx) => {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.04), goldArmorMat);
    flap.position.set(fx, 0.46, -0.24);
    flap.rotation.x = -0.35;
    flap.rotation.z = fx > 0 ? -0.25 : 0.25;
    suit.add(flap);
  });

  // --- Swept-back Arms with Palm Repulsors ---
  const handJets = [];
  [-1, 1].forEach((side) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.42, 0.56, -0.02);
    armGroup.rotation.z = side * 0.22;
    armGroup.rotation.x = -0.18;

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), redArmorMat);
    armGroup.add(shoulder);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.38, 12), goldArmorMat);
    upperArm.position.y = -0.22;
    armGroup.add(upperArm);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.4, 12), redArmorMat);
    forearm.position.y = -0.58;
    armGroup.add(forearm);

    const palmCore = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), cyanGlowMat);
    palmCore.position.y = -0.8;
    armGroup.add(palmCore);

    const palmFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.65, 12),
      new THREE.MeshBasicMaterial({
        color: '#9eeeff',
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    palmFlame.rotation.x = Math.PI;
    palmFlame.position.y = -1.12;
    armGroup.add(palmFlame);
    handJets.push(palmFlame);

    suit.add(armGroup);
  });

  // --- Armored Legs & Boot Thrusters ---
  const bootJets = [];
  [-1, 1].forEach((side) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.16, -0.22, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.48, 14), goldArmorMat);
    thigh.position.y = -0.26;
    legGroup.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.5, 14), redArmorMat);
    shin.position.y = -0.72;
    legGroup.add(shin);

    const bootGlow = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), cyanGlowMat);
    bootGlow.position.y = -0.99;
    legGroup.add(bootGlow);

    const bootPlume = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 1.35, 14),
      new THREE.MeshBasicMaterial({
        color: '#88ebff',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    bootPlume.rotation.x = Math.PI;
    bootPlume.position.y = -1.66;
    legGroup.add(bootPlume);
    bootJets.push(bootPlume);

    suit.add(legGroup);
  });

  // Soft cyan thruster halo light + sprite glow
  const thrusterTex = createThrusterTexture();
  const thrusterSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: thrusterTex,
      color: '#88ebff',
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  thrusterSprite.scale.set(2.4, 2.4, 1);
  suit.add(thrusterSprite);
  thrusterSprite.position.set(0, -1.25, 0);

  const suitLight = new THREE.PointLight('#7be8ff', 2.4, 9, 1.5);
  suitLight.position.set(0, 0.4, 0.5);
  suit.add(suitLight);

  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const basePos = new THREE.Vector3();
  const lookPt = new THREE.Vector3();
  const targetPos = new THREE.Vector3();
  const aimTarget = new THREE.Vector3();
  let lateralScale = 1.0;
  let initialized = false;

  function setViewportAspect(aspect) {
    lateralScale = aspect < 0.9 ? THREE.MathUtils.clamp(aspect * 1.18, 0.52, 0.95) : 1.0;
  }

  function update(elapsed, currentProgress, isAvengers) {
    if (!isAvengers) {
      root.visible = false;
      return;
    }

    // Fly ahead through Chapters 0-4, then bank smoothly away before the Moon finale
    const finaleFade = 1.0 - THREE.MathUtils.smoothstep(currentProgress, 0.84, 0.92);
    if (finaleFade <= 0.01) {
      root.visible = false;
      return;
    }
    root.visible = true;

    const leadT = THREE.MathUtils.clamp(currentProgress + 0.052, 0.02, 0.96);
    const aheadT = THREE.MathUtils.clamp(leadT + 0.02, 0.03, 0.98);
    curve.getPointAt(leadT, basePos);
    curve.getPointAt(aheadT, lookPt);
    curve.getTangentAt(leadT, tangent);

    right.crossVectors(tangent, up).normalize();

    const weaveX = (Math.sin(elapsed * 0.85) * 0.25 + 1.32) * lateralScale;
    const hoverY = Math.cos(elapsed * 1.35) * 0.14 - 0.36 + (1.0 - finaleFade) * 3.5;

    targetPos
      .copy(basePos)
      .addScaledVector(right, weaveX)
      .addScaledVector(up, hoverY);

    if (!initialized) {
      root.position.copy(targetPos);
      initialized = true;
    } else {
      root.position.lerp(targetPos, 0.14);
    }

    // Orient along flight tangent with subtle banking roll
    aimTarget
      .copy(lookPt)
      .addScaledVector(right, weaveX)
      .addScaledVector(up, hoverY);
    root.lookAt(aimTarget);
    root.rotateZ(Math.sin(elapsed * 0.85) * 0.16 - 0.12);
    root.scale.setScalar((lateralScale < 1 ? 0.78 : 0.86) * finaleFade);

    // Animate thruster flicker
    const flicker = 0.88 + Math.sin(elapsed * 38.0) * 0.14;
    bootJets.forEach((j) => {
      j.scale.set(1.0, flicker, 1.0);
    });
    handJets.forEach((j) => {
      j.scale.set(1.0, flicker * 0.95, 1.0);
    });
    thrusterSprite.scale.setScalar(2.1 * flicker);
  }

  return { root, setViewportAspect, update };
}
