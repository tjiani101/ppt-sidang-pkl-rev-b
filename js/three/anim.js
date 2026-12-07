import * as THREE from 'three';

export function damp(current, target, lambda, dt) {
  return THREE.MathUtils.damp(current, target, lambda, dt);
}

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Reusable InstancedMesh particle stream flowing smoothly along a 3D spline curve.
 */
export class FlowStream {
  constructor(points, { count = 12, radius = 0.036, color = 0x60a5fa, speed = 0.35 } = {}) {
    this.curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    this.count = count;
    this.speed = speed;
    this.phase = 0;

    const geo = new THREE.SphereGeometry(radius, 10, 10);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.dummy = new THREE.Object3D();
    this.tmpPos = new THREE.Vector3();
    this.setColor(color);
    this.update(0, false);
  }

  setColor(hex) {
    this.mesh.material.color.setHex(hex);
  }

  setVisible(visible) {
    this.mesh.visible = visible;
  }

  update(dt, reduceMotion = false) {
    if (!this.mesh.visible) return;
    if (!reduceMotion) {
      this.phase = (this.phase + dt * this.speed) % 1;
    }
    for (let i = 0; i < this.count; i++) {
      const t = (this.phase + i / this.count) % 1;
      this.curve.getPointAt(t, this.tmpPos);
      // Taper size cleanly at start and end of spline
      const edgeScale = Math.sin(t * Math.PI);
      const s = 0.35 + 0.85 * edgeScale;
      this.dummy.position.copy(this.tmpPos);
      this.dummy.scale.setScalar(s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Floating luminous selection halo ring that tracks active hardware parts.
 */
export function buildSelectionRing(radius = 0.65, color = 0xfcd34d) {
  const geo = new THREE.TorusGeometry(radius, 0.018, 10, 48);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.88,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return mesh;
}
