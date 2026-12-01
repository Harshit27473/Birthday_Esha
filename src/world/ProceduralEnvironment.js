import * as THREE from 'three';

/**
 * Natural golden-hour & twilight studio environment map via PMREMGenerator.
 * Produces crisp daylight-amber, sky-blue, and soft pearl reflections on glass and botanicals.
 */
export function createTwilightEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  const domeGeo = new THREE.SphereGeometry(30, 48, 32);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float y = d.y * 0.5 + 0.5;

        // Natural earth-to-sky studio tones: soft warm sand -> twilight slate-blue -> deep night sky
        vec3 colLow = vec3(0.28, 0.25, 0.23);
        vec3 colMid = vec3(0.45, 0.54, 0.64);
        vec3 colTop = vec3(0.14, 0.20, 0.32);

        vec3 col = mix(colLow, colMid, smoothstep(0.18, 0.55, y));
        col = mix(col, colTop, smoothstep(0.55, 0.94, y));

        // Warm golden-hour sun key + cool sky fill + soft ivory rim
        float keySpot = pow(max(dot(d, normalize(vec3(0.6, 0.62, 0.5))), 0.0), 10.0);
        float fillSpot = pow(max(dot(d, normalize(vec3(-0.75, 0.4, -0.45))), 0.0), 8.0);
        float rimSpot = pow(max(dot(d, normalize(vec3(0.0, -0.4, -0.9))), 0.0), 10.0);

        col += vec3(1.0, 0.90, 0.76) * keySpot * 2.4;
        col += vec3(0.72, 0.84, 1.0) * fillSpot * 1.6;
        col += vec3(0.95, 0.86, 0.78) * rimSpot * 1.3;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  envScene.add(new THREE.Mesh(domeGeo, domeMat));
  const renderTarget = pmrem.fromScene(envScene, 0.025);

  pmrem.dispose();
  domeGeo.dispose();
  domeMat.dispose();

  return renderTarget.texture;
}
