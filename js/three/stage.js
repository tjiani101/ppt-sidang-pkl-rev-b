import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

function createZoomSvg(pathD) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '12');
  svg.setAttribute('height', '12');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', pathD);
  svg.appendChild(path);
  return svg;
}

/**
 * Single-WebGLRenderer Stage Director across all 15 presentation slides.
 * Ensures zero WebGL context loss, instant outgoing freeze-frames during transitions,
 * damped OrbitControls, raycast hover/click inspection, and studio PBR lighting.
 */
export class ThreeStageDirector {
  constructor() {
    this.supported = true;
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!gl) this.supported = false;
    } catch {
      this.supported = false;
    }

    if (!this.supported) return;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.canvas = this.renderer.domElement;
    this.canvas.className = 'stage-3d-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');

    // Shared procedural studio environment map for realistic metal & glass reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.035);
    roomEnv.dispose();
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(38, 16 / 10, 0.1, 80);
    this.camera.position.set(4.5, 3.6, 5.2);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 11.5;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.rotateSpeed = 0.72;

    this.scenes = new Map();
    this.factories = new Map();
    this.viewports = new Map();
    this.activeSlideIndex = -1;
    this.activeController = null;
    this.activeScene = null;
    this.activeContainer = null;

    // Smooth camera tween target
    this.camGoalPos = null;
    this.camGoalTarget = null;
    this.userInteracting = false;

    this.controls.addEventListener('start', () => {
      this.userInteracting = true;
      this.camGoalPos = null;
      this.camGoalTarget = null;
    });
    this.controls.addEventListener('end', () => {
      this.userInteracting = false;
      this.syncZoomButtons();
    });

    // Raycaster & pointer tracking
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-99, -99);
    this.downPos = { x: 0, y: 0 };
    this.hoveredId = null;

    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.clock = new THREE.Clock();
    this.rafId = 0;
    this.lastWidth = 0;
    this.lastHeight = 0;

    this.resizeObserver = new ResizeObserver(() => this.syncSize());
    this.bindCanvasEvents();
  }

  /**
   * Register a slide's 3D scene factory lazily.
   * @param {number} slideIndex
   * @param {Function} factory (ctx) => controller
   */
  registerScene(slideIndex, factory) {
    if (!this.supported) return;
    this.factories.set(slideIndex, factory);
  }

  /**
   * Build studio lights inside each newly created Three.js Scene.
   */
  createBaseScene(theme = 'dark') {
    const scene = new THREE.Scene();
    scene.environment = this.envRT.texture;
    scene.environmentIntensity = theme === 'light' ? 1.05 : 1.15;

    const hemi = new THREE.HemisphereLight(
      theme === 'light' ? 0xf8fafc : 0xdbeafe,
      theme === 'light' ? 0xcbd5e1 : 0x0f172a,
      theme === 'light' ? 0.75 : 0.55
    );
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ed, 2.1);
    key.position.set(4.5, 7.2, 5.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 22;
    const d = 4.8;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x60a5fa, 1.35);
    rim.position.set(-5.2, 3.8, -4.4);
    scene.add(rim);

    const fillCopper = new THREE.DirectionalLight(0xf59e0b, 0.55);
    fillCopper.position.set(3.8, 1.6, -4.5);
    scene.add(fillCopper);

    return scene;
  }

  /**
   * Create or return cached overlay UI (hover tag, reset camera, optional stage actions) inside viewport.
   */
  ensureViewportOverlay(container, slideIndex) {
    if (this.viewports.has(slideIndex)) return this.viewports.get(slideIndex);

    container.dataset.ready = 'true';
    const freezeCanvas = document.createElement('canvas');
    freezeCanvas.className = 'stage-3d-freeze';
    freezeCanvas.setAttribute('aria-hidden', 'true');
    freezeCanvas.hidden = true;

    const hoverPill = document.createElement('div');
    hoverPill.className = 'stage-3d-hover-pill';
    hoverPill.hidden = true;

    const hud = document.createElement('div');
    hud.className = 'stage-3d-hud';

    const hint = document.createElement('span');
    hint.className = 'stage-3d-hint';
    hint.textContent = 'Seret putar 3D';

    const actions = document.createElement('div');
    actions.className = 'stage-3d-actions';

    const zoomGroup = document.createElement('div');
    zoomGroup.className = 'stage-3d-zoom';
    zoomGroup.setAttribute('role', 'group');
    zoomGroup.setAttribute('aria-label', 'Kontrol zoom tampilan 3D');

    const zoomOutBtn = document.createElement('button');
    zoomOutBtn.type = 'button';
    zoomOutBtn.className = 'stage-3d-btn stage-3d-btn--icon';
    zoomOutBtn.setAttribute('aria-label', 'Perkecil tampilan 3D (Zoom Out)');
    zoomOutBtn.title = 'Zoom Out (-)';
    zoomOutBtn.appendChild(createZoomSvg('M5 12h14'));
    zoomOutBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.zoomBy(1 / 0.78);
    });

    const zoomInBtn = document.createElement('button');
    zoomInBtn.type = 'button';
    zoomInBtn.className = 'stage-3d-btn stage-3d-btn--icon';
    zoomInBtn.setAttribute('aria-label', 'Perbesar tampilan 3D (Zoom In)');
    zoomInBtn.title = 'Zoom In (+)';
    zoomInBtn.appendChild(createZoomSvg('M12 5v14M5 12h14'));
    zoomInBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.zoomBy(0.78);
    });

    zoomGroup.append(zoomOutBtn, zoomInBtn);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'stage-3d-btn';
    resetBtn.textContent = 'Reset Kamera';
    resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.activeController?.resetCamera?.();
    });

    actions.appendChild(resetBtn);
    hud.append(hint, actions);
    container.append(freezeCanvas, hoverPill, zoomGroup, hud);

    const meta = { container, freezeCanvas, hoverPill, hud, actions, hint, zoomGroup, zoomOutBtn, zoomInBtn, resetBtn };
    this.viewports.set(slideIndex, meta);
    return meta;
  }

  /**
   * Attach extra action button (e.g. "Putar Ulang", "X-Ray", "Exploded") to a slide's 3D HUD.
   */
  addViewportAction(slideIndex, label, onClick, { toggle = false, active = false } = {}) {
    const container = document.querySelector(`[data-stage-3d="${slideIndex}"]`);
    if (!container) return null;
    const meta = this.ensureViewportOverlay(container, slideIndex);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stage-3d-btn';
    btn.textContent = label;
    if (toggle) {
      btn.setAttribute('aria-pressed', String(active));
    }
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const nextState = toggle ? btn.getAttribute('aria-pressed') !== 'true' : undefined;
      if (toggle) btn.setAttribute('aria-pressed', String(nextState));
      onClick(nextState, btn);
    });
    meta.actions.insertBefore(btn, meta.resetBtn);
    return btn;
  }

  /**
   * Smoothly zoom camera toward or away from current orbit target via + / - controls.
   */
  zoomBy(factor) {
    if (!this.supported || !this.activeScene) return;
    const lookTarget = (this.camGoalTarget || this.controls.target).clone();
    const basePos = (this.camGoalPos || this.camera.position).clone();
    const offset = basePos.sub(lookTarget);
    const currentDist = offset.length();
    if (currentDist < 0.001) return;

    const minDist = this.controls.minDistance || 1.4;
    const maxDist = this.controls.maxDistance || 11.5;
    const nextDist = Math.max(minDist, Math.min(maxDist, currentDist * factor));
    const nextPos = offset.setLength(nextDist).add(lookTarget);

    if (this.reducedMotionQuery.matches) {
      this.camera.position.copy(nextPos);
      this.controls.target.copy(lookTarget);
      this.controls.update();
      this.camGoalPos = null;
      this.camGoalTarget = null;
      this.renderer.render(this.activeScene, this.camera);
    } else {
      this.camGoalPos = nextPos;
      this.camGoalTarget = lookTarget;
    }

    this.syncZoomButtons();
  }

  /**
   * Sync + / - button disabled state against minDistance and maxDistance bounds.
   */
  syncZoomButtons() {
    const meta = this.viewports.get(this.activeSlideIndex);
    if (!meta) return;
    const lookTarget = this.camGoalTarget || this.controls.target;
    const pos = this.camGoalPos || this.camera.position;
    const dist = pos.distanceTo(lookTarget);
    const minDist = this.controls.minDistance || 1.4;
    const maxDist = this.controls.maxDistance || 11.5;
    meta.zoomInBtn.disabled = dist <= minDist + 0.03;
    meta.zoomOutBtn.disabled = dist >= maxDist - 0.03;
  }

  /**
   * Smoothly move camera & orbit target to new coordinates.
   */
  setCameraView(pos, target, immediate = false) {
    const targetPos = new THREE.Vector3(...pos);
    const targetLook = new THREE.Vector3(...target);
    if (immediate || this.reducedMotionQuery.matches) {
      this.camera.position.copy(targetPos);
      this.controls.target.copy(targetLook);
      this.controls.update();
      this.camGoalPos = null;
      this.camGoalTarget = null;
    } else {
      this.camGoalPos = targetPos;
      this.camGoalTarget = targetLook;
    }
    this.syncZoomButtons();
  }

  /**
   * Snapshot outgoing canvas into its slide container's freeze canvas so WAAPI fade-out stays crisp.
   */
  freezeOutgoingSlide() {
    if (this.activeSlideIndex < 0 || !this.activeScene || !this.activeContainer) return;
    const prevMeta = this.viewports.get(this.activeSlideIndex);
    if (!prevMeta) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    if (w > 0 && h > 0) {
      this.renderer.render(this.activeScene, this.camera);
      const { freezeCanvas } = prevMeta;
      freezeCanvas.width = w;
      freezeCanvas.height = h;
      const ctx = freezeCanvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(this.canvas, 0, 0, w, h);
        freezeCanvas.hidden = false;
      }
    }
  }

  /**
   * Activate and mount the shared WebGL canvas onto a slide's 3D stage slot.
   */
  mountToSlide(slideIndex) {
    if (!this.supported) return;
    const container = document.querySelector(`[data-stage-3d="${slideIndex}"]`);
    if (!container) {
      this.pauseLoop();
      return;
    }

    if (this.activeSlideIndex === slideIndex && this.canvas.parentElement === container) {
      this.syncSize();
      return;
    }

    this.freezeOutgoingSlide();
    this.resizeObserver.disconnect();

    const meta = this.ensureViewportOverlay(container, slideIndex);
    meta.freezeCanvas.hidden = true;
    meta.hoverPill.hidden = true;
    this.hoveredId = null;

    if (!this.scenes.has(slideIndex)) {
      const factory = this.factories.get(slideIndex);
      if (!factory) return;
      const slideEl = container.closest('.slide');
      const theme = slideEl?.dataset.theme === 'light' ? 'light' : 'dark';
      const scene = this.createBaseScene(theme);
      const controller = factory({
        scene,
        director: this,
        slideIndex,
        theme,
        addAction: (label, cb, opts) => this.addViewportAction(slideIndex, label, cb, opts),
      });
      this.scenes.set(slideIndex, { scene, controller });
    }

    const entry = this.scenes.get(slideIndex);
    this.activeSlideIndex = slideIndex;
    this.activeScene = entry.scene;
    this.activeController = entry.controller;
    this.activeContainer = container;

    container.prepend(this.canvas);
    this.resizeObserver.observe(container);
    this.syncSize();

    this.controls.maxPolarAngle = entry.controller.allowBackOrbit ? Math.PI * 0.68 : Math.PI * 0.52;
    this.camGoalPos = null;
    this.camGoalTarget = null;
    entry.controller.enter?.();
    this.syncZoomButtons();
    this.renderer.render(this.activeScene, this.camera);
    this.startLoop();
  }

  /**
   * Forward state updates from slide tabs/buttons into the corresponding 3D scene.
   */
  setSlideState(slideIndex, key, value) {
    if (!this.supported) return;
    const entry = this.scenes.get(slideIndex);
    if (!entry) return;
    entry.controller.setState?.(key, value);
    if (slideIndex === this.activeSlideIndex && this.activeScene) {
      this.renderer.render(this.activeScene, this.camera);
    }
  }

  syncSize() {
    if (!this.activeContainer) return;
    const rect = this.activeContainer.getBoundingClientRect();
    const width = Math.max(120, Math.round(rect.width));
    const height = Math.max(120, Math.round(rect.height));
    if (width === this.lastWidth && height === this.lastHeight) return;

    this.lastWidth = width;
    this.lastHeight = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  bindCanvasEvents() {
    const updatePointer = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      this.downPos = { x: e.clientX, y: e.clientY };
      updatePointer(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      updatePointer(e.clientX, e.clientY);
      this.checkHover(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoveredId = null;
      this.canvas.style.cursor = 'grab';
      const meta = this.viewports.get(this.activeSlideIndex);
      if (meta) meta.hoverPill.hidden = true;
    });

    this.canvas.addEventListener('click', (e) => {
      const dist = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
      if (dist > 6) return; // Dragged to orbit, ignore click
      updatePointer(e.clientX, e.clientY);
      this.checkClick();
    });

    // Prevent slide-deck touch swipe when rotating 3D models
    this.canvas.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    this.canvas.addEventListener('touchend', (e) => e.stopPropagation(), { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pauseLoop();
      else if (this.activeScene) this.startLoop();
    });
  }

  getHitInteractable() {
    if (!this.activeScene || !this.activeController?.getInteractables) return null;
    const list = this.activeController.getInteractables();
    if (!list || !list.length) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(list, true);
    if (!hits.length) return null;

    let obj = hits[0].object;
    while (obj && !obj.userData.interactId) {
      obj = obj.parent;
    }
    if (!obj || !obj.userData.interactId) return null;
    return {
      id: obj.userData.interactId,
      label: obj.userData.interactLabel || obj.userData.interactId,
    };
  }

  checkHover(clientX, clientY) {
    if (this.userInteracting) return;
    const hit = this.getHitInteractable();
    const meta = this.viewports.get(this.activeSlideIndex);
    if (hit) {
      this.hoveredId = hit.id;
      this.canvas.style.cursor = 'pointer';
      if (meta) {
        const rect = this.activeContainer.getBoundingClientRect();
        meta.hoverPill.textContent = hit.label;
        meta.hoverPill.style.transform = `translate3d(${Math.min(rect.width - 140, Math.max(10, clientX - rect.left + 12))}px, ${Math.max(10, clientY - rect.top - 32)}px, 0)`;
        meta.hoverPill.hidden = false;
      }
    } else {
      this.hoveredId = null;
      this.canvas.style.cursor = 'grab';
      if (meta) meta.hoverPill.hidden = true;
    }
  }

  checkClick() {
    const hit = this.getHitInteractable();
    if (hit && this.activeController?.onSelect) {
      this.activeController.onSelect(hit.id);
    }
  }

  startLoop() {
    if (this.rafId) return;
    this.clock.getDelta();
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      if (document.hidden || !this.activeScene) return;

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;
      const reduceMotion = this.reducedMotionQuery.matches;

      // Smoothly interpolate camera toward target view if active
      if (this.camGoalPos && this.camGoalTarget) {
        const alpha = 1 - Math.exp(-6.5 * dt);
        this.camera.position.lerp(this.camGoalPos, alpha);
        this.controls.target.lerp(this.camGoalTarget, alpha);
        if (
          this.camera.position.distanceTo(this.camGoalPos) < 0.015 &&
          this.controls.target.distanceTo(this.camGoalTarget) < 0.015
        ) {
          this.camera.position.copy(this.camGoalPos);
          this.controls.target.copy(this.camGoalTarget);
          this.camGoalPos = null;
          this.camGoalTarget = null;
        }
      }

      this.controls.update();
      this.activeController?.update?.(dt, elapsed, reduceMotion, this.hoveredId);
      this.renderer.render(this.activeScene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  pauseLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }
}
