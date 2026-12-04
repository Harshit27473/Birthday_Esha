import * as THREE from 'three';

function createSpiritOfEcstasy(chromeMat) {
  const mascot = new THREE.Group();

  // Plinth base on top of Pantheon grille
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.045, 16), chromeMat);
  base.position.y = 0.02;
  mascot.add(base);

  // Leaning sculpted torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.11, 12), chromeMat);
  torso.position.set(0, 0.085, 0.015);
  torso.rotation.x = 0.28;
  mascot.add(torso);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), chromeMat);
  head.position.set(0, 0.145, 0.035);
  mascot.add(head);

  // Swept-back sculpted wings (iconic Spirit of Ecstasy silhouette)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.03, 0.06, 0.095, 0.095);
  wingShape.quadraticCurveTo(0.055, 0.02, 0.025, -0.025);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.008,
    bevelEnabled: false,
  });

  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(wingGeo, chromeMat);
    wing.position.set(side * 0.01, 0.08, -0.005);
    wing.rotation.y = side * 1.15;
    wing.rotation.z = side * -0.18;
    mascot.add(wing);
  });

  return mascot;
}

/**
 * First-person open-top Rolls-Royce hood, leather dash, steering wheel,
 * chrome Pantheon grille crest, Spirit of Ecstasy, and headlight beams
 * cruising down the Maxton Hall avenue.
 */
export function createRollsRoyce(curve) {
  const root = new THREE.Group();
  root.visible = false;

  // Car rig aligned so +Z is forward along the curve
  const car = new THREE.Group();
  root.add(car);

  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    color: '#071c15', // Bespoke Maxton Midnight British Racing Emerald
    metalness: 0.55,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.8,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: '#eef3f8',
    metalness: 0.96,
    roughness: 0.08,
    clearcoat: 1.0,
    envMapIntensity: 2.0,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#1f1410', // Saddle espresso leather
    roughness: 0.65,
    metalness: 0.06,
  });

  const woodTrimMat = new THREE.MeshPhysicalMaterial({
    color: '#3d1e12', // Polished walnut veneer
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.9,
  });

  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: '#ebd197',
    emissive: '#ebd197',
    emissiveIntensity: 0.35,
    metalness: 0.85,
    roughness: 0.2,
  });

  // --- Long Sweeping Rolls-Royce Bonnet / Hood ---
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.12, 2.25), bodyPaintMat);
  hood.position.set(0, -0.84, 2.58);
  hood.rotation.x = 0.19;
  car.add(hood);

  // Subtle center chrome bonnet strip
  const hoodSpine = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 2.18), chromeMat);
  hoodSpine.position.set(0, -0.775, 2.58);
  hoodSpine.rotation.x = 0.19;
  car.add(hoodSpine);

  // Sculpted front fenders flanking the hood
  [-0.84, 0.84].forEach((fx) => {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 2.2), bodyPaintMat);
    fender.position.set(fx, -0.83, 2.55);
    fender.rotation.x = 0.18;
    car.add(fender);

    // Warm LED headlight bar glow at front tips
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.04, 0.05),
      new THREE.MeshBasicMaterial({ color: '#fff3d6' })
    );
    lamp.position.set(fx * 0.92, -1.06, 3.66);
    car.add(lamp);
  });

  // --- Chrome Pantheon Grille Crown & Spirit of Ecstasy ---
  const grilleCrown = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.075, 0.14), chromeMat);
  grilleCrown.position.set(0, -1.06, 3.68);
  car.add(grilleCrown);

  const spirit = createSpiritOfEcstasy(chromeMat);
  spirit.position.set(0, -1.015, 3.67);
  car.add(spirit);

  // --- Luxury Leather Dashboard, Walnut Veneer & Steering Wheel ---
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.2, 0.48), leatherMat);
  dash.position.set(0, -0.62, 1.34);
  car.add(dash);

  const walnutStrip = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.05, 0.06), woodTrimMat);
  walnutStrip.position.set(0, -0.57, 1.1);
  car.add(walnutStrip);

  // Subtle golden analog clock dial in center dash
  const clockDial = new THREE.Mesh(new THREE.RingGeometry(0.022, 0.03, 24), goldAccentMat);
  clockDial.rotation.y = Math.PI;
  clockDial.position.set(0, -0.57, 1.065);
  car.add(clockDial);

  // Classic thin-rim Rolls-Royce Steering Wheel
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(-0.38, -0.58, 1.12);
  steeringPivot.rotation.x = -0.36;

  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.016, 12, 40), leatherMat);
  steeringPivot.add(wheelRim);

  const wheelChrome = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.005, 8, 36), chromeMat);
  steeringPivot.add(wheelChrome);

  const hornPad = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 20), leatherMat);
  hornPad.rotation.x = Math.PI / 2;
  steeringPivot.add(hornPad);

  const spokeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.015), chromeMat);
  spokeLeft.position.x = -0.07;
  steeringPivot.add(spokeLeft);

  const spokeRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.015), chromeMat);
  spokeRight.position.x = 0.07;
  steeringPivot.add(spokeRight);

  const spokeBottom = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.14, 0.015), chromeMat);
  spokeBottom.position.y = -0.08;
  steeringPivot.add(spokeBottom);

  car.add(steeringPivot);

  // Sleek chrome-trimmed open-top windscreen frame pillars at far sides
  [-0.95, 0.95].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.85, 10), chromeMat);
    pillar.position.set(px, -0.26, 1.32);
    pillar.rotation.x = -0.58;
    pillar.rotation.z = px > 0 ? 0.16 : -0.16;
    car.add(pillar);
  });

  // Twin soft headlight beams illuminating the avenue ahead
  const beamGeo = new THREE.ConeGeometry(1.85, 14.0, 20, 1, true);
  beamGeo.rotateX(Math.PI * 0.5);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe8bf',
    transparent: true,
    opacity: 0.055,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  [-0.78, 0.78].forEach((bx) => {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(bx, -0.95, 10.6);
    car.add(beam);
  });

  const headlight = new THREE.SpotLight('#ffebc4', 5.5, 42, 0.55, 0.65, 1.2);
  headlight.position.set(0, -0.65, 3.8);
  const headlightTarget = new THREE.Object3D();
  headlightTarget.position.set(0, -2.5, 22.0);
  car.add(headlight);
  car.add(headlightTarget);
  headlight.target = headlightTarget;

  const tangent = new THREE.Vector3();
  const nextTangent = new THREE.Vector3();

  function update(elapsed, currentProgress, scrollSpeed, isMaxton) {
    if (!isMaxton) {
      root.visible = false;
      return;
    }

    // Smoothly pull down / step out of the car upon arriving at the Moon Sanctuary
    const finaleExit = THREE.MathUtils.smoothstep(currentProgress, 0.84, 0.91);
    if (finaleExit >= 0.99) {
      root.visible = false;
      return;
    }
    root.visible = true;

    const camT = THREE.MathUtils.clamp(currentProgress, 0, 0.995);
    const lookT = THREE.MathUtils.clamp(currentProgress + 0.028, 0.01, 1.0);
    const camPos = curve.getPointAt(camT);
    const lookPos = curve.getPointAt(lookT);

    root.position.copy(camPos);
    root.lookAt(lookPos);

    // Subtle steering & road suspension feel tied to curve bend & motion
    tangent.copy(curve.getTangentAt(camT));
    nextTangent.copy(curve.getTangentAt(THREE.MathUtils.clamp(camT + 0.04, 0, 1)));
    const turnAngle = (nextTangent.x - tangent.x) * 2.4;

    const roadBob = Math.sin(elapsed * 4.5 + currentProgress * 120.0) * 0.008;
    car.position.y = roadBob - finaleExit * 1.45;
    car.rotation.z = THREE.MathUtils.clamp(-turnAngle * 0.12, -0.05, 0.05);
    steeringPivot.rotation.z = THREE.MathUtils.clamp(turnAngle * 1.8, -0.35, 0.35);
  }

  return { root, update };
}
