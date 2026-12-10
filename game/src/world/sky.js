import * as THREE from '../../vendor/three.module.min.js';

export function createSunnyWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .98;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .08, 1600);
  scene.background = new THREE.Color(); scene.fog = new THREE.Fog(0x8dbfe8, 420, 1100);
  const ambient = new THREE.HemisphereLight(0xe1f1ff, 0x9c864c, 2);
  const sun = new THREE.DirectionalLight(0xfff0cc, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 115, bottom: -80, near: 1, far: 240 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  const fill = new THREE.DirectionalLight(0xe9f5ff, .6); fill.position.set(40, 35, -60);
  scene.add(ambient, sun, fill, camera);
  const shader = new THREE.ShaderMaterial({
    uniforms: { zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 direction; void main() { direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 zenith; uniform vec3 horizon; varying vec3 direction;
      void main() { float blend = smoothstep(0.0, 0.35, max(normalize(direction).y, 0.0));
        gl_FragColor = vec4(mix(horizon, zenith, blend), 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 12), shader);
  sky.renderOrder = -1000; sky.frustumCulled = false; scene.add(sky);
  const resize = () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  };
  addEventListener('resize', resize);
  return { renderer, scene, camera, sun, ambient, sky, resize };
}

export function updateSky(world, state) {
  const { sky, scene, camera, sun, ambient } = world;
  const dusk = state.minute >= 1020 || state.weather === 'Golden Dusk';
  const storm = ['Rain', 'Storm', 'Overcast'].includes(state.weather);
  const night = dusk && state.season === 3;
  const zenith = night ? 0x152e62 : dusk ? 0x886799 : storm ? 0x56748e : [0x2588d7, 0x187fce, 0x356da9, 0x80b3d4][state.season];
  const horizon = night ? 0x304b7b : dusk ? 0xffbc72 : storm ? 0xadb9c4 : 0x8dc1e7;
  sky.position.copy(camera.position);
  sky.material.uniforms.zenith.value.setHex(zenith);
  sky.material.uniforms.horizon.value.setHex(horizon);
  scene.background.setHex(zenith); scene.fog.color.setHex(horizon);
  sun.color.setHex(night ? 0xadcaff : dusk ? 0xffcc88 : 0xfff0cc);
  sun.intensity = night ? .45 : storm ? 1.35 : dusk ? 2.5 : 3;
  ambient.intensity = night ? .7 : dusk ? 1.35 : 2;
  const actor = state.driving ? state.vehicle : state.player;
  sun.position.set(actor.x - 65, dusk ? 32 : 85, actor.z + 35);
  sun.target.position.set(actor.x, 0, actor.z); sun.target.updateMatrixWorld();
}

export function batchBoxes(root) {
  const groups = new Map();
  for (const child of [...root.children]) {
    if (child.isInstancedMesh) continue;
    if (child.geometry?.type !== 'BoxGeometry') { batchBoxes(child); continue; }
    const m = child.material, key = [m.color.getHex(), m.opacity, m.emissive.getHex(), m.roughness, m.metalness].join('/');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(child);
  }
  const matrix = new THREE.Matrix4();
  for (const boxes of groups.values()) {
    if (boxes.length < 3) continue;
    const batch = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxes[0].material, boxes.length);
    batch.castShadow = batch.receiveShadow = true;
    boxes.forEach((box, i) => {
      const p = box.geometry.parameters;
      box.updateMatrix(); matrix.makeScale(p.width, p.height, p.depth).premultiply(box.matrix);
      batch.setMatrixAt(i, matrix); root.remove(box); box.geometry.dispose();
    });
    root.add(batch);
  }
}

export function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: .86, metalness: .02, ...extra });
}

export function groupAt(parent, x, y, z) {
  const group = new THREE.Group(); group.position.set(x, y, z);
  parent.add(group);
  return group;
}

export function box(parent, width, height, depth, color, x = 0, y = 0, z = 0) {
  return meshAt(parent, new THREE.BoxGeometry(width, height, depth), color, x, y, z);
}

export function cylinder(parent, radius, height, color, x = 0, y = 0, z = 0, segments = 12) {
  return meshAt(parent, new THREE.CylinderGeometry(radius, radius, height, segments), color, x, y, z);
}

export function beamBetween(parent, start, end, width, color) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end), middle = a.clone().add(b).multiplyScalar(.5);
  const mesh = box(parent, width, a.distanceTo(b), width, color, middle.x, middle.y, middle.z);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return mesh;
}

export function label(parent, text, x, y, z, width = 5) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#66432c'; ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#e9c67c'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, 502, 86);
  ctx.fillStyle = '#fff6df'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 32px Georgia'; ctx.fillText(text, 256, 50, 475);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  return meshAt(parent, new THREE.PlaneGeometry(width, width * 96 / 512), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }), x, y, z);
}

export function meshAt(parent, geometry, color, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, typeof color === 'number' ? material(color) : color);
  mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
