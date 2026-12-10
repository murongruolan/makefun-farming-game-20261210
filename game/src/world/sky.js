export function createSunnyWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb7dce4);
  scene.fog = new THREE.Fog(0xdde5bd, 85, 175);
  const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.08, 240);
  camera.position.set(43, 37, 49);
  camera.lookAt(-2, 0, 0);
  const ambient = new THREE.HemisphereLight(0xe1f1ff, 0x9c864c, 2.2);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffdda1, 3.1);
  sun.position.set(-32, 48, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 1, far: 140 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.045;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xe9f5ff, 0.8);
  fill.position.set(20, 15, -35);
  scene.add(fill);
  const clouds = new THREE.Group();
  const white = material(0xfff4df);
  for (let index = 0; index < 13; index += 1) {
    const cloud = new THREE.Group();
    for (let puff = 0; puff < 4; puff += 1) {
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3 + puff % 2, 1), white);
      mesh.position.set(puff * 2.2, Math.sin(puff * 2) * 0.5, 0);
      mesh.scale.set(1.5, 0.6, 0.8);
      cloud.add(mesh);
    }
    cloud.position.set(-75 + index * 15, 25 + index % 3 * 3, -50 - index % 4 * 10);
    clouds.add(cloud);
  }
  scene.add(clouds);
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }
  addEventListener('resize', resize);
  return { renderer, scene, camera, sun, ambient, clouds, resize };
}

export function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0.02, ...extra });
}

export function box(parent, width, height, depth, color, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), typeof color === 'number' ? material(color) : color);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function cylinder(parent, radius, height, color, x = 0, y = 0, z = 0, segments = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), typeof color === 'number' ? material(color) : color);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function label(parent, text, x, y, z, width = 5, background = '#193c32') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const context = canvas.getContext('2d');
  context.fillStyle = background;
  context.fillRect(0, 0, 512, 96);
  context.strokeStyle = '#e9c67c';
  context.lineWidth = 6;
  context.strokeRect(5, 5, 502, 86);
  context.fillStyle = '#fff6df';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = 'bold 32px Georgia';
  context.fillText(text, 256, 50, 475);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 96 / 512), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function beamBetween(parent, start, end, width, color) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const midpoint = a.clone().add(b).multiplyScalar(0.5);
  const mesh = box(parent, width, a.distanceTo(b), width, color, midpoint.x, midpoint.y, midpoint.z);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return mesh;
}

export function updateSky(world, delta, state) {
  world.clouds.position.x = Math.sin(state.totalTime * 0.012) * 5;
  const daylight = state.minute > 1140 ? 0.75 : 1;
  world.sun.intensity = world.sun.userData.intensity * daylight || 3.1;
}

export function rendererDiagnostics(world) {
  const context = world.renderer.getContext();
  return {
    webglVersion: context.getParameter(context.VERSION),
    shadingVersion: context.getParameter(context.SHADING_LANGUAGE_VERSION),
    maxTextureSize: context.getParameter(context.MAX_TEXTURE_SIZE),
    shadowResolution: world.sun.shadow.mapSize.x,
    drawCalls: world.renderer.info.render.calls,
    triangles: world.renderer.info.render.triangles,
    pixelRatio: world.renderer.getPixelRatio(),
  };
}

import * as THREE from '../../vendor/three.module.min.js';
