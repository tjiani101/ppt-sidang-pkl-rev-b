import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { getSharedMaterials } from './materials.js';
import { createBiosScreenTexture, getCpuIhsTexture, getGpuBadgeTexture } from './textures.js';

/**
 * Helper to create a curved-blade semi-realistic axial fan assembly.
 * Returns { group, rotor } so scenes can spin rotor.rotation.z or .y smoothly.
 */
export function buildAxialFan({
  radius = 0.42,
  depth = 0.14,
  blades = 7,
  withFrame = true,
  translucent = false,
  axis = 'z',
} = {}) {
  const m = getSharedMaterials();
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);

  if (withFrame) {
    const outerSize = radius * 2.18;
    const frameGeo = new RoundedBoxGeometry(outerSize, outerSize, depth, 2, 0.04);
    const frameMat = m.anodizedBlack;
    // Hollow ring illusion via dark recessed core + shroud ring
    const ringGeo = new THREE.TorusGeometry(radius * 1.03, depth * 0.36, 12, 32);
    const ring = new THREE.Mesh(ringGeo, frameMat);
    ring.castShadow = true;
    ring.receiveShadow = true;

    // 4 corner mounting ears
    const cornerOffset = radius * 0.96;
    const earGeo = new THREE.CylinderGeometry(0.06, 0.06, depth * 0.9, 12);
    earGeo.rotateX(Math.PI / 2);
    [
      [-cornerOffset, -cornerOffset],
      [cornerOffset, -cornerOffset],
      [-cornerOffset, cornerOffset],
      [cornerOffset, cornerOffset],
    ].forEach(([cx, cy]) => {
      const ear = new THREE.Mesh(earGeo, frameMat);
      ear.position.set(cx, cy, 0);
      ear.castShadow = true;
      inner.add(ear);
    });

    // Subtle LED inner ring if translucent RGB fan
    if (translucent) {
      const ledRing = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.98, 0.014, 8, 36),
        m.ledCobalt
      );
      ledRing.position.z = depth * 0.3;
      inner.add(ledRing);
    }

    const backPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.98, radius * 0.98, 0.012, 24),
      m.mattePlastic
    );
    backPlate.rotation.x = Math.PI / 2;
    backPlate.position.z = -depth * 0.42;
    backPlate.visible = false; // keep open-air pass-through look
    inner.add(ring);
  }

  const rotor = new THREE.Group();
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.32, radius * 0.34, depth * 0.72, 20),
    m.anodizedSlate
  );
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  // Metallic center cap
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.21, radius * 0.21, depth * 0.76, 20),
    m.brushedAluminum
  );
  cap.rotation.x = Math.PI / 2;
  rotor.add(cap);

  // Swept aerofoil fan blades
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.02);
  bladeShape.quadraticCurveTo(radius * 0.48, -0.07, radius * 0.88, -0.025);
  bladeShape.lineTo(radius * 0.9, 0.075);
  bladeShape.quadraticCurveTo(radius * 0.46, 0.04, 0, 0.04);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });

  const bladeMat = translucent ? m.fanBladeTranslucent : m.fanBlade;
  for (let i = 0; i < blades; i++) {
    const angle = (i / blades) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.z = angle;

    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(radius * 0.16, 0, -0.006);
    blade.rotation.x = 0.48; // realistic pitch
    blade.castShadow = true;
    holder.add(blade);
    rotor.add(holder);
  }

  inner.add(rotor);

  if (axis === 'y') {
    inner.rotation.x = -Math.PI / 2;
  } else if (axis === 'x') {
    inner.rotation.y = Math.PI / 2;
  }

  return { group, rotor };
}

/**
 * Semi-realistic ESD anti-static workbench mat.
 */
export function buildEsdWorkbench(width = 7.6, depth = 5.2) {
  const m = getSharedMaterials();
  const group = new THREE.Group();
  const mat = new THREE.Mesh(new RoundedBoxGeometry(width, 0.05, depth, 2, 0.02), m.esdMat);
  mat.position.y = -0.025;
  mat.receiveShadow = true;
  group.add(mat);

  // Subtle metallic trim rim under the mat
  const base = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, 0.02, depth + 0.14), m.anodizedBlack);
  base.position.y = -0.055;
  base.receiveShadow = true;
  group.add(base);
  return group;
}

/**
 * Semi-realistic Motherboard (mATX proportions) lying flat in XZ plane (Y up).
 */
export function buildMotherboard() {
  const m = getSharedMaterials();
  const group = new THREE.Group();

  // Main PCB 2.6 x 0.045 x 2.8
  const pcb = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.045, 2.8, 2, 0.015), m.pcb);
  pcb.position.y = 0.0225;
  pcb.castShadow = true;
  pcb.receiveShadow = true;
  group.add(pcb);

  // Rear I/O Aluminum Armor Shroud (left edge -X)
  const ioShroud = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.34, 1.15, 3, 0.03), m.anodizedSlate);
  ioShroud.position.set(-1.12, 0.21, -0.7);
  ioShroud.castShadow = true;
  group.add(ioShroud);

  // VRM Aluminum Heatsinks (top and left of socket)
  const vrmLeft = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.24, 0.95, 2, 0.02), m.brushedAluminum);
  vrmLeft.position.set(-0.78, 0.16, -0.58);
  vrmLeft.castShadow = true;
  group.add(vrmLeft);

  const vrmTop = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.22, 0.2, 2, 0.02), m.brushedAluminum);
  vrmTop.position.set(-0.15, 0.15, -1.16);
  vrmTop.castShadow = true;
  group.add(vrmTop);

  // CPU Socket Assembly (LGA/AM4 style with hinged retention lever)
  const socketGroup = new THREE.Group();
  socketGroup.position.set(-0.16, 0.045, -0.56);

  const socketBase = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.045, 0.68, 2, 0.01), m.mattePlastic);
  socketBase.position.y = 0.022;
  socketGroup.add(socketBase);

  const pinBed = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.048, 0.54), m.goldPin);
  pinBed.position.y = 0.025;
  socketGroup.add(pinBed);

  // Socket triangle indicator on corner
  const triGeo = new THREE.ConeGeometry(0.035, 0.015, 3);
  const tri = new THREE.Mesh(triGeo, m.ledCopper);
  tri.position.set(-0.3, 0.052, 0.3);
  tri.rotation.y = Math.PI * 0.75;
  socketGroup.add(tri);

  // Hinged metal retention lever
  const leverGroup = new THREE.Group();
  leverGroup.position.set(0.36, 0.04, -0.32);
  const leverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 8), m.chrome);
  leverArm.rotation.x = Math.PI / 2;
  leverArm.position.z = 0.36;
  leverGroup.add(leverArm);
  socketGroup.add(leverGroup);

  group.add(socketGroup);

  // 4x DDR4/5 DIMM Slots (A1, A2, B1, B2) on right of socket
  const dimmSlots = [];
  for (let i = 0; i < 4; i++) {
    const slotX = 0.45 + i * 0.14;
    const isPrimary = i === 1 || i === 3;
    const slotMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.09, 1.15),
      isPrimary ? m.anodizedSlate : m.mattePlastic
    );
    slotMesh.position.set(slotX, 0.085, -0.56);
    group.add(slotMesh);

    // Top/bottom latches
    [-0.6, 0.6].forEach((lz) => {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.11, 0.05), m.brushedAluminum);
      latch.position.set(slotX, 0.09, -0.56 + lz);
      group.add(latch);
    });
    dimmSlots.push(slotX);
  }

  // M.2 NVMe Slot + Standoff
  const m2Slot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.07), m.mattePlastic);
  m2Slot.position.set(-0.48, 0.065, 0.18);
  group.add(m2Slot);
  const m2Standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.055, 6), m.brass);
  m2Standoff.position.set(0.16, 0.065, 0.18);
  group.add(m2Standoff);

  // Reinforced Steel-Armor PCIe x16 Slot
  const pcieArmor = new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.09, 0.11, 2, 0.01), m.brushedAluminum);
  pcieArmor.position.set(-0.22, 0.085, 0.46);
  group.add(pcieArmor);
  const pcieInner = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.098, 0.045), m.mattePlastic);
  pcieInner.position.set(-0.22, 0.088, 0.46);
  group.add(pcieInner);

  // Secondary PCIe x1 slot
  const pcieSmall = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.075), m.mattePlastic);
  pcieSmall.position.set(-0.56, 0.08, 0.85);
  group.add(pcieSmall);

  // Chipset Brushed Aluminum Heatsink (bottom right)
  const chipset = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.14, 0.66, 3, 0.025), m.anodizedSlate);
  chipset.position.set(0.64, 0.11, 0.72);
  chipset.castShadow = true;
  group.add(chipset);

  // CR2032 Silver CMOS Battery
  const cmosRim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.045, 24), m.mattePlastic);
  cmosRim.position.set(-0.08, 0.065, 0.82);
  group.add(cmosRim);
  const cmosCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.052, 24), m.chrome);
  cmosCoin.position.set(-0.08, 0.07, 0.82);
  group.add(cmosCoin);

  // 24-Pin ATX Power Header (right edge) & 8-Pin EPS CPU Header (top-left)
  const atxHeader = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.13, 0.56, 2, 0.01), m.mattePlastic);
  atxHeader.position.set(1.16, 0.1, -0.35);
  group.add(atxHeader);

  const epsHeader = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.13, 0.16, 2, 0.01), m.mattePlastic);
  epsHeader.position.set(-0.92, 0.1, -1.24);
  group.add(epsHeader);

  // Solid Capacitors array near VRM
  const capGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.09, 12);
  for (let i = 0; i < 6; i++) {
    const cap = new THREE.Mesh(capGeo, m.brushedAluminum);
    cap.position.set(-0.62, 0.09, -0.92 + i * 0.12);
    group.add(cap);
  }

  // 4 Addressable EZ Debug LEDs (top-right edge)
  const debugLeds = {};
  ['cpu', 'dram', 'vga', 'boot'].forEach((key, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x10b981,
      emissiveIntensity: 0.0,
      roughness: 0.25,
    });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.05), mat);
    led.position.set(1.14, 0.065, -1.1 + idx * 0.09);
    group.add(led);
    debugLeds[key] = { mesh: led, material: mat };
  });

  // 4 Corner Mounting Holes
  const holeRingGeo = new THREE.TorusGeometry(0.042, 0.01, 8, 16);
  holeRingGeo.rotateX(Math.PI / 2);
  [
    [-1.16, -1.26],
    [1.16, -1.26],
    [-1.16, 1.26],
    [1.16, 1.26],
  ].forEach(([hx, hz]) => {
    const ring = new THREE.Mesh(holeRingGeo, m.goldPin);
    ring.position.set(hx, 0.046, hz);
    group.add(ring);
  });

  return {
    group,
    socketPos: new THREE.Vector3(-0.16, 0.095, -0.56),
    leverGroup,
    dimmPositions: dimmSlots.map((x) => new THREE.Vector3(x, 0.12, -0.56)),
    nvmePos: new THREE.Vector3(-0.16, 0.09, 0.18),
    pciePos: new THREE.Vector3(-0.22, 0.13, 0.46),
    atxHeaderPos: new THREE.Vector3(1.16, 0.16, -0.35),
    epsHeaderPos: new THREE.Vector3(-0.92, 0.16, -1.24),
    debugLeds,
    setDebugLed(key, state) {
      const target = debugLeds[key];
      if (!target) return;
      if (state === 'ok') {
        target.material.color.setHex(0x6ee7b7);
        target.material.emissive.setHex(0x10b981);
        target.material.emissiveIntensity = 1.8;
      } else if (state === 'fault') {
        target.material.color.setHex(0xf87171);
        target.material.emissive.setHex(0xef4444);
        target.material.emissiveIntensity = 2.6;
      } else if (state === 'warn') {
        target.material.color.setHex(0xfcd34d);
        target.material.emissive.setHex(0xd97706);
        target.material.emissiveIntensity = 2.2;
      } else {
        target.material.color.setHex(0x334155);
        target.material.emissiveIntensity = 0;
      }
    },
  };
}

/**
 * Semi-realistic CPU with substrate PCB, gold contact pads, and laser-etched IHS + corner triangle.
 */
export function buildCpu(brand = 'RYZEN') {
  const m = getSharedMaterials();
  const group = new THREE.Group();

  const substrate = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.025, 0.52, 2, 0.01), m.pcbGreen);
  substrate.position.y = 0.0125;
  group.add(substrate);

  const goldPads = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.008, 0.46), m.goldPin);
  goldPads.position.y = 0.004;
  group.add(goldPads);

  const ihsTex = getCpuIhsTexture(brand);
  const ihsMat = new THREE.MeshStandardMaterial({
    map: ihsTex,
    roughness: 0.24,
    metalness: 0.85,
  });
  const ihs = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.04, 0.44, 2, 0.012), ihsMat);
  ihs.position.y = 0.042;
  ihs.castShadow = true;
  group.add(ihs);

  return group;
}

/**
 * Semi-realistic DDR4/5 RAM module with aluminum heatspreader and RGB diffuser strip.
 */
export function buildRamStick({ accent = 'cobalt' } = {}) {
  const m = getSharedMaterials();
  const group = new THREE.Group();

  // Gold edge connector
  const contacts = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.05, 1.04), m.goldPin);
  contacts.position.y = 0.025;
  group.add(contacts);

  // PCB body
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.24, 1.08), m.pcbDark);
  pcb.position.y = 0.14;
  group.add(pcb);

  // Sculpted brushed aluminum heatspreader
  const spreader = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.26, 1.12, 2, 0.01), m.anodizedSlate);
  spreader.position.y = 0.16;
  spreader.castShadow = true;
  group.add(spreader);

  // Top light-bar diffuser
  const barMat = accent === 'copper' ? m.ledCopper : m.ledCobalt;
  const lightBar = new THREE.Mesh(new RoundedBoxGeometry(0.044, 0.042, 1.1, 2, 0.008), barMat);
  lightBar.position.y = 0.295;
  group.add(lightBar);

  return group;
}

/**
 * Semi-realistic M.2 2280 NVMe SSD with controller, NAND chips, copper label & screw.
 */
export function buildNvmeSsd() {
  const m = getSharedMaterials();
  const group = new THREE.Group();

  // PCB (length 0.72 along +X from M-key slot at x=0)
  const pcb = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.018, 0.22, 1, 0.005), m.pcbDark);
  pcb.position.set(0.35, 0.01, 0);
  pcb.castShadow = true;
  group.add(pcb);

  // Gold M-key fingers
  const pins = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.19), m.goldPin);
  pins.position.set(0.02, 0.01, 0);
  group.add(pins);

  // Controller IC + NAND chips + Copper thermal label
  const controller = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.14), m.brushedAluminum);
  controller.position.set(0.16, 0.024, 0);
  group.add(controller);

  const label = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.014, 0.19, 1, 0.003), m.copper);
  label.position.set(0.42, 0.024, 0);
  group.add(label);

  // M.2 mounting screw at far end
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.026, 12), m.chrome);
  screw.position.set(0.68, 0.025, 0);
  group.add(screw);

  return { group, screw };
}

/**
 * Semi-realistic Tower CPU Cooler with copper heatpipes, instanced aluminum fins & curved fan.
 */
export function buildCpuCooler({ tower = true } = {}) {
  const m = getSharedMaterials();
  const group = new THREE.Group();

  // Copper coldplate
  const coldplate = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.07, 0.36, 2, 0.01), m.copper);
  coldplate.position.y = 0.035;
  group.add(coldplate);

  if (tower) {
    // 4 U-shaped Copper Heatpipes
    [-0.12, -0.04, 0.04, 0.12].forEach((zOff) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.14, 0.68, zOff),
        new THREE.Vector3(-0.14, 0.1, zOff * 0.6),
        new THREE.Vector3(0, 0.04, zOff * 0.5),
        new THREE.Vector3(0.14, 0.1, zOff * 0.6),
        new THREE.Vector3(0.14, 0.68, zOff),
      ]);
      const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.02, 8, false), m.copper);
      pipe.castShadow = true;
      group.add(pipe);
    });

    // Stacked aluminum fin array (14 crisp fins)
    const finGeo = new THREE.BoxGeometry(0.42, 0.012, 0.52);
    const finCount = 14;
    const fins = new THREE.InstancedMesh(finGeo, m.brushedAluminum, finCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < finCount; i++) {
      dummy.position.set(0, 0.18 + i * 0.036, 0);
      dummy.updateMatrix();
      fins.setMatrixAt(i, dummy.matrix);
    }
    fins.castShadow = true;
    fins.receiveShadow = true;
    group.add(fins);

    // Top anodized cap plate
    const topCap = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.025, 0.54, 2, 0.008), m.anodizedBlack);
    topCap.position.y = 0.695;
    group.add(topCap);

    // Side-mounted cooling fan
    const { group: fanGroup, rotor } = buildAxialFan({
      radius: 0.23,
      depth: 0.09,
      blades: 7,
      translucent: true,
      axis: 'x',
    });
    fanGroup.position.set(0.26, 0.43, 0);
    group.add(fanGroup);

    return { group, rotor };
  }

  // Compact radial stock cooler
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.14, 24), m.brushedAluminum);
  core.position.y = 0.12;
  core.castShadow = true;
  group.add(core);

  const { group: fanGroup, rotor } = buildAxialFan({
    radius: 0.24,
    depth: 0.08,
    blades: 7,
    translucent: false,
    axis: 'y',
  });
  fanGroup.position.y = 0.22;
  group.add(fanGroup);

  return { group, rotor };
}

/**
 * Semi-realistic GEFORCE RTX Graphics Card (dual or triple fan).
 */
export function buildGpu({ tier = 'high', accent = 'cobalt' } = {}) {
  const m = getSharedMaterials();
  const group = new THREE.Group();
  const length = tier === 'high' ? 1.82 : 1.38;
  const fanCount = tier === 'high' ? 3 : 2;
  const rgbMat = accent === 'emerald' ? m.ledEmerald : accent === 'copper' ? m.ledCopper : m.ledCobalt;

  // Main shroud body
  const shroud = new THREE.Mesh(new RoundedBoxGeometry(length, 0.26, 0.68, 3, 0.03), m.anodizedBlack);
  shroud.position.set(length * 0.22, 0.18, 0);
  shroud.castShadow = true;
  shroud.receiveShadow = true;
  group.add(shroud);

  // Brushed gunmetal backplate
  const backplate = new THREE.Mesh(new RoundedBoxGeometry(length - 0.04, 0.024, 0.65, 2, 0.01), m.anodizedSlate);
  backplate.position.set(length * 0.22, 0.318, 0);
  group.add(backplate);

  // Exposed heatsink fins & copper heatpipes along front edge
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-length * 0.24, 0.18, 0.34),
    new THREE.Vector3(length * 0.22, 0.18, 0.35),
    new THREE.Vector3(length * 0.68, 0.18, 0.34),
  ]);
  const heatpipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 16, 0.022, 8, false), m.copper);
  group.add(heatpipe);

  // GEFORCE RTX illuminated side badge
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.12),
    new THREE.MeshBasicMaterial({ map: getGpuBadgeTexture() })
  );
  badge.position.set(length * 0.18, 0.22, 0.345);
  group.add(badge);

  const rgbLine = new THREE.Mesh(new THREE.BoxGeometry(length * 0.55, 0.016, 0.018), rgbMat);
  rgbLine.position.set(length * 0.2, 0.285, 0.342);
  group.add(rgbLine);

  // PCIe x16 Gold Fingers (along -Z PCB edge so -Z seats into PCIe slot!)
  const pcieFingers = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.036, 0.08), m.goldPin);
  pcieFingers.position.set(-0.08, 0.18, -0.35);
  group.add(pcieFingers);

  // Rear DisplayPort/HDMI bracket (at -X)
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 0.72), m.brushedAluminum);
  bracket.position.set(-length * 0.28, 0.18, 0.02);
  group.add(bracket);

  // 8-pin PCIe Power Connector socket on top-right
  const powerSocket = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.08, 0.11, 1, 0.01), m.mattePlastic);
  powerSocket.position.set(length * 0.52, 0.32, 0.26);
  group.add(powerSocket);

  // Axial Fans underneath shroud (pointing downward when upright in PCIe, or outward on showcase)
  const rotors = [];
  const startX = -length * 0.14;
  const span = length * 0.72;
  for (let i = 0; i < fanCount; i++) {
    const fx = startX + (fanCount === 1 ? 0 : (i / (fanCount - 1)) * span);
    const { group: fanGrp, rotor } = buildAxialFan({
      radius: tier === 'high' ? 0.22 : 0.24,
      depth: 0.05,
      blades: 7,
      withFrame: false,
      axis: 'y',
    });
    fanGrp.position.set(fx, 0.045, 0.02);
    fanGrp.rotation.x = Math.PI; // face downward
    group.add(fanGrp);
    rotors.push(rotor);
  }

  return { group, rotors, powerSocketLocal: new THREE.Vector3(length * 0.52, 0.34, 0.26) };
}

/**
 * Semi-realistic ATX Power Supply Unit (PSU) with fan grille & AC switch.
 */
export function buildPsu({ accent = 'copper' } = {}) {
  const m = getSharedMaterials();
  const group = new THREE.Group();

  const housing = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.62, 1.05, 3, 0.025), m.anodizedBlack);
  housing.position.y = 0.31;
  housing.castShadow = true;
  housing.receiveShadow = true;
  group.add(housing);

  // Top grille + visible spinning fan
  const { group: fanGrp, rotor } = buildAxialFan({
    radius: 0.38,
    depth: 0.06,
    blades: 7,
    withFrame: false,
    axis: 'y',
  });
  fanGrp.position.y = 0.61;
  group.add(fanGrp);

  // Concentric wire grille rings
  [0.18, 0.3, 0.41].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 8, 28), m.chrome);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.628;
    group.add(ring);
  });

  // Side specification plate (copper/cobalt accent)
  const labelPlate = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.38, 0.015, 2, 0.01), m.anodizedSlate);
  labelPlate.position.set(0, 0.31, 0.526);
  group.add(labelPlate);

  const accentMat = accent === 'cobalt' ? m.ledCobalt : accent === 'emerald' ? m.ledEmerald : m.ledCopper;
  const accentStripe = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.018), accentMat);
  accentStripe.position.set(0, 0.42, 0.528);
  group.add(accentStripe);

  // Rear AC rocker switch
  const acSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.08), m.ledCrimson);
  acSwitch.position.set(-0.58, 0.24, 0.28);
  group.add(acSwitch);

  return { group, rotor, acSwitch };
}

/**
 * Mid-Tower ATX PC Case with brass standoffs, front/rear fans, cable tray, and tempered glass panel.
 */
export function buildPcCase({ width = 2.05, height = 3.55, depth = 3.6 } = {}) {
  const m = getSharedMaterials();
  const group = new THREE.Group();

  // Base floor & rubber feet
  const floor = new THREE.Mesh(new RoundedBoxGeometry(width, 0.09, depth, 2, 0.02), m.anodizedBlack);
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  group.add(floor);

  [
    [-width * 0.4, -depth * 0.42],
    [width * 0.4, -depth * 0.42],
    [-width * 0.4, depth * 0.42],
    [width * 0.4, depth * 0.42],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 16), m.mattePlastic);
    foot.position.set(fx, 0.04, fz);
    group.add(foot);
  });

  // Top ventilated panel
  const topPanel = new THREE.Mesh(new RoundedBoxGeometry(width, 0.09, depth, 2, 0.02), m.anodizedBlack);
  topPanel.position.y = height;
  topPanel.castShadow = true;
  group.add(topPanel);

  // Rear back wall (-Z)
  const rearPanel = new THREE.Mesh(new RoundedBoxGeometry(width, height - 0.1, 0.08, 2, 0.015), m.anodizedSlate);
  rearPanel.position.set(0, height * 0.5 + 0.04, -depth * 0.5 + 0.04);
  rearPanel.castShadow = true;
  group.add(rearPanel);

  // Front open-airflow bezel frame (+Z) — 4 perimeter rails so glowing intake fans remain visible!
  const railW = 0.14;
  const frontLeft = new THREE.Mesh(new RoundedBoxGeometry(railW, height - 0.1, 0.12, 2, 0.015), m.anodizedBlack);
  frontLeft.position.set(-width * 0.5 + railW * 0.5, height * 0.5 + 0.04, depth * 0.5 - 0.06);
  const frontRight = new THREE.Mesh(new RoundedBoxGeometry(railW, height - 0.1, 0.12, 2, 0.015), m.anodizedBlack);
  frontRight.position.set(width * 0.5 - railW * 0.5, height * 0.5 + 0.04, depth * 0.5 - 0.06);
  const frontBottom = new THREE.Mesh(new RoundedBoxGeometry(width, 0.65, 0.12, 2, 0.015), m.anodizedBlack);
  frontBottom.position.set(0, 0.38, depth * 0.5 - 0.06);
  const frontTop = new THREE.Mesh(new RoundedBoxGeometry(width, 0.22, 0.12, 2, 0.015), m.anodizedBlack);
  frontTop.position.set(0, height - 0.08, depth * 0.5 - 0.06);
  group.add(frontLeft, frontRight, frontBottom, frontTop);

  // Motherboard internal tray (+X side, leaving cable management space behind tray on +X!)
  const trayX = width * 0.24;
  const mbTray = new THREE.Mesh(new THREE.BoxGeometry(0.05, height - 0.85, depth - 0.45), m.anodizedSlate);
  mbTray.position.set(trayX, height * 0.58, -0.05);
  mbTray.receiveShadow = true;
  group.add(mbTray);

  // PSU Shroud basement
  const shroud = new THREE.Mesh(new RoundedBoxGeometry(width - 0.14, 0.72, depth - 0.26, 2, 0.02), m.anodizedBlack);
  shroud.position.set(0, 0.48, -0.04);
  shroud.receiveShadow = true;
  group.add(shroud);

  // 4 Hexagonal Brass Standoffs on Motherboard Tray (facing -X interior)
  const standoffs = [];
  const standoffGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.12, 6);
  standoffGeo.rotateZ(Math.PI / 2);
  [
    [height * 0.76, -1.05],
    [height * 0.76, 0.45],
    [height * 0.36, -1.05],
    [height * 0.36, 0.45],
  ].forEach(([sy, sz]) => {
    const so = new THREE.Mesh(standoffGeo, m.brass);
    so.position.set(trayX - 0.075, sy, sz);
    group.add(so);
    standoffs.push(so);
  });

  // Snap-in I/O Shield on rear wall
  const ioShield = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.95, 0.04, 1, 0.008), m.brushedAluminum);
  ioShield.position.set(trayX - 0.24, height * 0.66, -depth * 0.5 + 0.09);
  group.add(ioShield);

  // 2 Front Intake Fans + 1 Rear Exhaust Fan (scaled to chassis dimensions)
  const fanRadius = Math.min(width * 0.26, height * 0.14);
  const frontFans = [];
  [height * 0.68, height * 0.42].forEach((fy) => {
    const { group: fGrp, rotor } = buildAxialFan({
      radius: fanRadius,
      depth: 0.12,
      blades: 7,
      translucent: true,
      axis: 'z',
    });
    fGrp.position.set(-0.12, fy, depth * 0.5 - 0.16);
    group.add(fGrp);
    frontFans.push({ group: fGrp, rotor });
  });

  const rearFan = buildAxialFan({
    radius: fanRadius * 0.9,
    depth: 0.12,
    blades: 7,
    translucent: true,
    axis: 'z',
  });
  rearFan.group.position.set(-0.16, height * 0.76, -depth * 0.5 + 0.14);
  group.add(rearFan.group);

  // Tempered Glass Side Panel (authentic ATX left side -X)
  const glassPanel = new THREE.Mesh(
    new RoundedBoxGeometry(0.035, height - 0.16, depth - 0.16, 2, 0.01),
    m.temperedGlass
  );
  glassPanel.position.set(-width * 0.5 + 0.02, height * 0.5 + 0.04, 0);
  group.add(glassPanel);

  // Solid Rear Cable-Side Panel (+X side, hidden by default for cable tray inspection)
  const backSidePanel = new THREE.Mesh(
    new RoundedBoxGeometry(0.035, height - 0.16, depth - 0.16, 2, 0.01),
    m.anodizedBlack
  );
  backSidePanel.position.set(width * 0.5 - 0.02, height * 0.5 + 0.04, 0);
  backSidePanel.visible = false;
  group.add(backSidePanel);

  return {
    group,
    trayX,
    standoffs,
    ioShield,
    frontFans,
    rearFan,
    glassPanel,
    backSidePanel,
    shroud,
  };
}

/**
 * Pitch-Black HYTE Y70 Dual-Chamber Panoramic Case with 45-degree chamfered corner,
 * 3-piece pillarless glass, chamfered front I/O, louvered side/top vents, and vertical GPU riser.
 */
export function buildHyteY70Case({ width = 2.65, height = 3.55, depth = 3.85 } = {}) {
  const m = getSharedMaterials();
  const group = new THREE.Group();

  const pitchBlack = new THREE.MeshStandardMaterial({
    color: 0x0d1118,
    roughness: 0.44,
    metalness: 0.52,
  });
  const louverDark = new THREE.MeshStandardMaterial({
    color: 0x1a2232,
    roughness: 0.38,
    metalness: 0.62,
  });
  const panoramicGlass = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.14,
    roughness: 0.05,
    metalness: 0.08,
    reflectivity: 0.96,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const hw = width * 0.5;
  const hd = depth * 0.5;
  const chamfer = 0.88;

  const footprint = new THREE.Shape();
  footprint.moveTo(-hw, -hd);
  footprint.lineTo(-hw, hd - chamfer);
  footprint.lineTo(-hw + chamfer, hd);
  footprint.lineTo(hw, hd);
  footprint.lineTo(hw, -hd);
  footprint.closePath();

  const capGeo = new THREE.ExtrudeGeometry(footprint, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 2,
  });

  // Base plinth (y = 0.06..0.28)
  const basePlinth = new THREE.Mesh(capGeo, pitchBlack);
  basePlinth.rotation.x = Math.PI / 2;
  basePlinth.position.y = 0.28;
  basePlinth.receiveShadow = true;
  basePlinth.castShadow = true;
  group.add(basePlinth);

  // Recessed case feet
  [
    [-hw * 0.68, -hd * 0.72],
    [hw * 0.68, -hd * 0.72],
    [-hw * 0.32, hd * 0.68],
    [hw * 0.68, hd * 0.68],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.08, 0.28, 2, 0.02), m.mattePlastic);
    foot.position.set(fx, 0.04, fz);
    group.add(foot);
  });

  // Top ventilated shroud cap (y = height-0.22..height)
  const topCap = new THREE.Mesh(capGeo, pitchBlack);
  topCap.rotation.x = Math.PI / 2;
  topCap.position.y = height;
  topCap.castShadow = true;
  group.add(topCap);

  // Top linear louver stripes (signature HYTE Y70 grille)
  for (let i = -5; i <= 5; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.015, 0.04), louverDark);
    slat.position.set(0.14, height + 0.026, i * 0.26);
    group.add(slat);
  }

  // Rear chamber wall (-Z)
  const rearWall = new THREE.Mesh(new RoundedBoxGeometry(width, height - 0.3, 0.09, 2, 0.015), pitchBlack);
  rearWall.position.set(0, height * 0.5, -hd + 0.045);
  rearWall.castShadow = true;
  group.add(rearWall);

  // Right solid dual-chamber side panel (+X) with signature HYTE louver ribs
  const rightWall = new THREE.Mesh(new RoundedBoxGeometry(0.08, height - 0.3, depth - 0.08, 2, 0.015), pitchBlack);
  rightWall.position.set(hw - 0.04, height * 0.5, 0);
  rightWall.castShadow = true;
  group.add(rightWall);

  for (let i = 0; i < 11; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.016, height - 0.65, 0.045), louverDark);
    rib.position.set(hw + 0.005, height * 0.5, -hd + 0.45 + i * 0.28);
    group.add(rib);
  }

  // Front-right slim corner pillar
  const rightPillar = new THREE.Mesh(new RoundedBoxGeometry(0.12, height - 0.3, 0.12, 2, 0.015), pitchBlack);
  rightPillar.position.set(hw - 0.06, height * 0.5, hd - 0.06);
  group.add(rightPillar);

  // Internal dual-chamber motherboard spine (trayX = 0.22 leaves rear chamber on +X for PSU & 2x HDD)
  const trayX = 0.22;
  const mbTray = new THREE.Mesh(new THREE.BoxGeometry(0.06, height - 0.52, depth - 0.95), louverDark);
  mbTray.position.set(trayX, height * 0.5, -0.32);
  mbTray.receiveShadow = true;
  group.add(mbTray);

  // Side intake bracket angled inside the front-right chamber (+Z side of tray)
  const sideFans = [];
  [height * 0.66, height * 0.38].forEach((fy) => {
    const { group: fGrp, rotor } = buildAxialFan({
      radius: 0.38,
      depth: 0.11,
      blades: 7,
      translucent: true,
      axis: 'x',
    });
    fGrp.position.set(0.36, fy, 1.15);
    fGrp.rotation.y = -0.32;
    group.add(fGrp);
    sideFans.push({ group: fGrp, rotor });
  });

  // Rear exhaust fan (-Z)
  const rearFan = buildAxialFan({
    radius: 0.36,
    depth: 0.11,
    blades: 7,
    translucent: true,
    axis: 'z',
  });
  rearFan.group.position.set(-0.46, height * 0.69, -hd + 0.16);
  group.add(rearFan.group);

  // Signature HYTE vertical GPU riser shelf + 3-lane black PCIe ribbon cable
  const riserShelf = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.06, 0.78, 2, 0.015), louverDark);
  riserShelf.position.set(-0.30, 0.96, -1.08);
  const riserSlot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.66), m.mattePlastic);
  riserSlot.position.set(-0.32, 1.01, -1.08);
  group.add(riserShelf, riserSlot);

  [-1.28, -1.08, -0.88].forEach((rz) => {
    const ribbon = buildCableTube(
      [
        [trayX - 0.08, 1.45, rz],
        [-0.08, 1.18, rz],
        [-0.31, 0.99, rz],
      ],
      0.022,
      'default'
    );
    group.add(ribbon);
  });

  // Signature front-left 45-degree chamfered bottom I/O panel (power button + USB ports)
  const ioGroup = new THREE.Group();
  ioGroup.position.set(-hw + chamfer * 0.5 - 0.018, 0.18, hd - chamfer * 0.5 + 0.018);
  ioGroup.rotation.y = -Math.PI / 4;
  const ioPlate = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.11, 0.02, 1, 0.006), louverDark);
  const pwrBtn = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.028), m.ledCobalt);
  const usbA1 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.06, 0.026), m.brushedAluminum);
  usbA1.position.x = -0.14;
  const usbA2 = usbA1.clone();
  usbA2.position.x = 0.14;
  const usbC = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.044, 0.026), m.brushedAluminum);
  usbC.position.x = 0.24;
  ioGroup.add(ioPlate, pwrBtn, usbA1, usbA2, usbC);
  group.add(ioGroup);

  // 3-Piece Pillarless Panoramic Tempered Glass (Left, 45° Corner, Front)
  const glassH = height - 0.46;
  const glassY = height * 0.5;

  const leftGlassLen = depth - chamfer - 0.12;
  const leftGlass = new THREE.Mesh(new RoundedBoxGeometry(0.026, glassH, leftGlassLen, 1, 0.006), panoramicGlass);
  leftGlass.position.set(-hw + 0.022, glassY, (-hd + 0.12 + (hd - chamfer)) * 0.5);

  const cornerGlassW = chamfer * Math.SQRT2 - 0.02;
  const cornerGlass = new THREE.Mesh(new RoundedBoxGeometry(cornerGlassW, glassH, 0.026, 1, 0.006), panoramicGlass);
  cornerGlass.position.set(-hw + chamfer * 0.5, glassY, hd - chamfer * 0.5);
  cornerGlass.rotation.y = -Math.PI / 4;

  const frontGlassW = width - chamfer - 0.14;
  const frontGlass = new THREE.Mesh(new RoundedBoxGeometry(frontGlassW, glassH, 0.026, 1, 0.006), panoramicGlass);
  frontGlass.position.set((-hw + chamfer + (hw - 0.14)) * 0.5, glassY, hd - 0.022);

  group.add(leftGlass, cornerGlass, frontGlass);

  return {
    group,
    trayX,
    sideFans,
    rearFan,
    glassPanels: [leftGlass, cornerGlass, frontGlass],
  };
}

/**
 * Curved 3D braided power cable bundle helper.
 */
export function buildCableTube(points, radius = 0.045, materialType = 'default') {
  const m = getSharedMaterials();
  const mat =
    materialType === 'cobalt'
      ? m.braidedCobalt
      : materialType === 'copper'
        ? m.braidedCopper
        : m.braidedCable;
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 24, radius, 10, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Semi-realistic Magnetic Phillips Screwdriver & Utility Cutter tools.
 */
export function buildTools() {
  const m = getSharedMaterials();

  // 1. Magnetic Phillips Screwdriver
  const screwdriver = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.92, 8), m.cobaltHandle);
  handle.rotation.z = Math.PI / 2;
  handle.position.x = -0.58;
  handle.castShadow = true;
  screwdriver.add(handle);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 16), m.mattePlastic);
  collar.rotation.z = Math.PI / 2;
  collar.position.x = -0.06;
  screwdriver.add(collar);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.12, 16), m.chrome);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = 0.56;
  shaft.castShadow = true;
  screwdriver.add(shaft);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 4), m.anodizedSlate);
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = 1.18;
  screwdriver.add(tip);

  // Magnetized screw hovering/clinging to the tip
  const screw = new THREE.Group();
  const sHead = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.024, 12), m.anodizedBlack);
  sHead.rotation.z = Math.PI / 2;
  const sThread = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 10), m.chrome);
  sThread.rotation.z = Math.PI / 2;
  sThread.position.x = 0.05;
  screw.add(sHead, sThread);
  screw.position.x = 1.25;
  screwdriver.add(screw);

  // 2. Utility Cutter
  const cutter = new THREE.Group();
  const cutterBody = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.14, 0.28, 2, 0.03), m.amberHandle);
  cutterBody.castShadow = true;
  cutter.add(cutterBody);

  const grip = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.155, 0.24, 2, 0.02), m.mattePlastic);
  grip.position.x = -0.15;
  cutter.add(grip);

  const slider = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.05, 0.14, 1, 0.01), m.mattePlastic);
  slider.position.set(0.18, 0.085, 0);
  cutter.add(slider);

  // Retractable segmented steel blade
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.075);
  bladeShape.lineTo(0.45, -0.075);
  bladeShape.lineTo(0.58, 0.075);
  bladeShape.lineTo(0, 0.075);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.014, bevelEnabled: false });
  const blade = new THREE.Mesh(bladeGeo, m.chrome);
  blade.rotation.x = Math.PI / 2;
  blade.position.set(0.48, 0.007, 0);
  cutter.add(blade);

  return { screwdriver, screw, cutter, blade, slider };
}

/**
 * Thin-bezel 24" studio monitor with live dynamic BIOS/POST CanvasTexture.
 */
export function buildMonitor() {
  const m = getSharedMaterials();
  const group = new THREE.Group();
  const screenTex = createBiosScreenTexture();

  const base = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.04, 0.62, 2, 0.012), m.anodizedSlate);
  base.position.y = 0.02;
  group.add(base);

  const neck = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.68, 0.09, 2, 0.015), m.anodizedSlate);
  neck.position.set(0, 0.36, -0.18);
  group.add(neck);

  const bezel = new THREE.Mesh(new RoundedBoxGeometry(2.26, 1.38, 0.09, 3, 0.02), m.anodizedBlack);
  bezel.position.set(0, 1.02, -0.1);
  bezel.castShadow = true;
  group.add(bezel);

  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex.texture });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 1.24), screenMat);
  screen.position.set(0, 1.02, -0.052);
  group.add(screen);

  return { group, updateScreen: screenTex.update };
}

/**
 * Cutaway 3.5" Mechanical HDD with spinning platter and oscillating actuator arm.
 */
export function buildHdd() {
  const m = getSharedMaterials();
  const group = new THREE.Group();

  const chassis = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.16, 1.52, 2, 0.02), m.anodizedSlate);
  chassis.position.y = 0.08;
  chassis.castShadow = true;
  group.add(chassis);

  const recess = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.02, 1.36), m.mattePlastic);
  recess.position.y = 0.155;
  group.add(recess);

  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 32), m.chrome);
  platter.position.set(0, 0.175, -0.18);
  group.add(platter);

  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.032, 20), m.brushedAluminum);
  spindle.position.set(0, 0.182, -0.18);
  group.add(spindle);

  const armPivot = new THREE.Group();
  armPivot.position.set(-0.34, 0.19, 0.48);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 0.56), m.brushedAluminum);
  arm.position.set(0.11, 0, -0.25);
  arm.rotation.y = -0.35;
  armPivot.add(arm);
  group.add(armPivot);

  return { group, platter, armPivot };
}
