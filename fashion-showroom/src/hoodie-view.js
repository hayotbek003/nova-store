import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createHoodie } from './hoodie.js';

export function createHoodieView(canvas, controlsPanel) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x282923);
  scene.fog = new THREE.FogExp2(0x282923, .09);
  const camera = new THREE.PerspectiveCamera(34, 1, .05, 55);
  const renderCamera = camera.clone();
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, .861, -.025);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = .11;
  controls.rotateSpeed = .72;
  controls.zoomSpeed = .66;
  controls.minPolarAngle = .69;
  controls.maxPolarAngle = 1.84;

  scene.add(new THREE.HemisphereLight(0xf5f0e8, 0x696864, 1.58));
  const key = new THREE.DirectionalLight(0xfff9ef, 2.55);
  key.position.set(-3.4, 5.6, 4.6);
  key.target.position.set(0, .65, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.9, right: 1.9, top: 1.8, bottom: -1.8, near: .5, far: 11 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .012;
  key.shadow.bias = -.00012;
  key.shadow.radius = 2.2;
  key.shadow.intensity = .74;
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = true;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xe3eafb, .66);
  fill.position.set(3, 2, 4);
  const rim = new THREE.DirectionalLight(0xfff1dc, 1.75);
  rim.position.set(2, 4, -4);
  scene.add(fill, rim);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshStandardMaterial({ color: 0x36362d, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.475;
  const shadowCanvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const shadowContext = shadowCanvas.getContext('2d');
  const falloff = shadowContext.createRadialGradient(64, 64, 2, 64, 64, 64);
  falloff.addColorStop(0, 'rgba(12, 12, 10, .59)');
  falloff.addColorStop(.43, 'rgba(12, 12, 10, .38)');
  falloff.addColorStop(.77, 'rgba(12, 12, 10, .12)');
  falloff.addColorStop(1, 'rgba(12, 12, 10, 0)');
  shadowContext.fillStyle = falloff;
  shadowContext.fillRect(0, 0, 128, 128);
  const shadowMap = new THREE.CanvasTexture(shadowCanvas);
  shadowMap.colorSpace = THREE.SRGBColorSpace;
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(3.38, 1.84), new THREE.MeshBasicMaterial({
    map: shadowMap, transparent: true, depthWrite: false,
  }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(.16, floor.position.y + .002, -.28);
  scene.add(floor, contact, createHoodie());

  const home = new THREE.Vector3(.185, .067, 1).normalize();
  let fitDistance = 0;
  let needsRender = true;
  canvas.addEventListener('webglcontextrestored', () => {
    key.shadow.needsUpdate = true;
    needsRender = true;
  });
  function reset() {
    camera.position.copy(controls.target).addScaledVector(home, fitDistance);
    controls.update();
    renderCamera.position.copy(camera.position);
  }

  function resize(aspect) {
    const nextFit = Math.max(4.72, 4.26 / aspect);
    if (fitDistance) camera.position.sub(controls.target).multiplyScalar(nextFit / fitDistance).add(controls.target);
    controls.minDistance = nextFit * .57;
    controls.maxDistance = nextFit * 1.36;
    camera.aspect = renderCamera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderCamera.updateProjectionMatrix();
    fitDistance = nextFit;
    needsRender = true;
    if (!controls.enabled) reset();
  }

  function zoom(factor) {
    const offset = camera.position.clone().sub(controls.target);
    const distance = THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
    camera.position.copy(controls.target).add(offset.setLength(distance));
    controls.update();
  }

  function setActive(active) {
    if (active && !controls.enabled) needsRender = true;
    controls.enabled = active;
    controlsPanel.hidden = !active;
    canvas.style.touchAction = active ? 'none' : '';
    if (active) canvas.tabIndex = 0;
    else canvas.removeAttribute('tabindex');
  }

  controlsPanel.querySelector('[data-zoom="in"]').onclick = () => zoom(.84);
  controlsPanel.querySelector('[data-zoom="out"]').onclick = () => zoom(1 / .84);
  canvas.addEventListener('keydown', event => {
    if (!controls.enabled) return;
    if (event.key === '+' || event.key === '=') zoom(.84);
    else if (event.key === '-') zoom(1 / .84);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const offset = camera.position.sub(controls.target);
      offset.applyAxisAngle(camera.up, event.key === 'ArrowLeft' ? -.18 : .18).add(controls.target);
      controls.update();
    } else return;
    event.preventDefault();
  });

  setActive(false);
  return { resize, setActive, render(renderer, delta) {
    controls.update(delta);
    const moving = renderCamera.position.distanceToSquared(camera.position) > .0000001;
    if (!moving && !needsRender) return;
    if (moving) renderCamera.position.lerp(camera.position, 1 - Math.exp(-delta * 19));
    else renderCamera.position.copy(camera.position);
    renderCamera.lookAt(controls.target);
    renderer.render(scene, renderCamera);
    needsRender = moving;
  } };
}
