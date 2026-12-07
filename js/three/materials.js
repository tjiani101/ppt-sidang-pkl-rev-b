import * as THREE from 'three';
import {
  getBraidedCableTexture,
  getBrushedMetalTexture,
  getEsdMatTexture,
  getPcbTextures,
} from './textures.js';

let sharedMaterials = null;

/**
 * Shared semi-realistic PBR material palette aligned with tokens.css.
 */
export function getSharedMaterials() {
  if (sharedMaterials) return sharedMaterials;

  const pcbTex = getPcbTextures();
  const brushed = getBrushedMetalTexture();
  const esdTex = getEsdMatTexture();
  const cableTex = getBraidedCableTexture();

  sharedMaterials = {
    esdMat: new THREE.MeshStandardMaterial({
      map: esdTex,
      roughness: 0.84,
      metalness: 0.04,
    }),

    pcb: new THREE.MeshStandardMaterial({
      map: pcbTex.map,
      bumpMap: pcbTex.bumpMap,
      bumpScale: 0.012,
      roughness: 0.52,
      metalness: 0.2,
    }),

    pcbDark: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.58,
      metalness: 0.16,
    }),

    pcbGreen: new THREE.MeshStandardMaterial({
      color: 0x0b4f3a,
      roughness: 0.55,
      metalness: 0.14,
    }),

    anodizedBlack: new THREE.MeshStandardMaterial({
      color: 0x161e2e,
      bumpMap: brushed,
      bumpScale: 0.004,
      roughness: 0.42,
      metalness: 0.58,
    }),

    anodizedSlate: new THREE.MeshStandardMaterial({
      color: 0x243044,
      bumpMap: brushed,
      bumpScale: 0.005,
      roughness: 0.36,
      metalness: 0.68,
    }),

    brushedAluminum: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      bumpMap: brushed,
      bumpScale: 0.008,
      roughness: 0.25,
      metalness: 0.9,
    }),

    chrome: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.12,
      metalness: 0.96,
    }),

    copper: new THREE.MeshStandardMaterial({
      color: 0xd98648,
      roughness: 0.22,
      metalness: 0.92,
    }),

    brass: new THREE.MeshStandardMaterial({
      color: 0xd4a438,
      roughness: 0.24,
      metalness: 0.9,
    }),

    goldPin: new THREE.MeshStandardMaterial({
      color: 0xf5b942,
      roughness: 0.18,
      metalness: 0.95,
    }),

    mattePlastic: new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.72,
      metalness: 0.06,
    }),

    fanBlade: new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.32,
      metalness: 0.12,
      clearcoat: 0.4,
    }),

    fanBladeTranslucent: new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      roughness: 0.2,
      metalness: 0.05,
      transparent: true,
      opacity: 0.85,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.25,
    }),

    temperedGlass: new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.22,
      roughness: 0.06,
      metalness: 0.08,
      reflectivity: 0.95,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),

    braidedCable: new THREE.MeshStandardMaterial({
      map: cableTex,
      bumpMap: cableTex,
      bumpScale: 0.015,
      roughness: 0.76,
      metalness: 0.08,
    }),

    braidedCobalt: new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      bumpMap: cableTex,
      bumpScale: 0.014,
      roughness: 0.7,
      metalness: 0.12,
    }),

    braidedCopper: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      bumpMap: cableTex,
      bumpScale: 0.014,
      roughness: 0.68,
      metalness: 0.12,
    }),

    cardboard: new THREE.MeshStandardMaterial({
      color: 0x8b6748,
      roughness: 0.88,
      metalness: 0.02,
    }),

    thermalPaste: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.3,
      metalness: 0.55,
    }),

    cobaltHandle: new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.88,
    }),

    amberHandle: new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      roughness: 0.2,
      metalness: 0.05,
      clearcoat: 0.8,
    }),

    ledCobalt: new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x2563eb,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    }),

    ledEmerald: new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    }),

    ledCopper: new THREE.MeshStandardMaterial({
      color: 0xfcd34d,
      emissive: 0xd97706,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),

    ledCrimson: new THREE.MeshStandardMaterial({
      color: 0xf87171,
      emissive: 0xef4444,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    }),

    lightStudioCard: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.52,
      metalness: 0.12,
    }),
  };

  return sharedMaterials;
}

/**
 * Create a per-object emissive highlight clone only for interactive selectable hardware
 * so highlighting one component doesn't flash unrelated instances.
 */
export function makeSelectableGroup(root, id, label) {
  root.userData.interactId = id;
  root.userData.interactLabel = label;
  root.traverse((child) => {
    if (child.isMesh) {
      child.userData.interactId = id;
      child.userData.interactLabel = label;
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return root;
}
