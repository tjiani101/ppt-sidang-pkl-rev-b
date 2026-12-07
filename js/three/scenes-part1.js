import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { getSharedMaterials, makeSelectableGroup } from './materials.js';
import {
  buildAxialFan,
  buildCableTube,
  buildCpu,
  buildCpuCooler,
  buildEsdWorkbench,
  buildGpu,
  buildMotherboard,
  buildNvmeSsd,
  buildPcCase,
  buildPsu,
  buildRamStick,
  buildTools,
} from './parts.js';
import { buildSelectionRing, damp, FlowStream } from './anim.js';
import { getQrStickerTexture, loadImageTexture } from './textures.js';

export function registerPart1Scenes(director, callbacks = {}) {
  /* ------------------------------------------------------------------------
     SLIDE 0: COVER — EXPLODED 3D MOTHERBOARD ARCHITECTURE
     ------------------------------------------------------------------------ */
  director.registerScene(0, ({ scene, addAction }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    const bench = buildEsdWorkbench(5.8, 4.4);
    bench.position.y = -0.18;
    root.add(bench);

    // Brass standoffs under motherboard
    const standoffGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.16, 6);
    [
      [-1.16, -1.26],
      [1.16, -1.26],
      [-1.16, 1.26],
      [1.16, 1.26],
    ].forEach(([sx, sz]) => {
      const so = new THREE.Mesh(standoffGeo, m.brass);
      so.position.set(sx, -0.09, sz);
      root.add(so);
    });

    const mobo = buildMotherboard();
    root.add(mobo.group);

    // CPU + Socket interaction group
    const cpuObj = buildCpu('RYZEN');
    const cpuGrp = makeSelectableGroup(cpuObj, 'cpu', 'CPU Socket');
    cpuGrp.position.copy(mobo.socketPos).add(new THREE.Vector3(0, 0.42, 0));
    root.add(cpuGrp);

    // Dual-Channel RAM group (A2 & B2)
    const ramGrp = makeSelectableGroup(new THREE.Group(), 'ram', 'RAM Dual-Channel');
    const ramA = buildRamStick({ accent: 'cobalt' });
    const ramB = buildRamStick({ accent: 'cobalt' });
    ramA.position.copy(mobo.dimmPositions[1]).add(new THREE.Vector3(0, 0.48, 0));
    ramB.position.copy(mobo.dimmPositions[3]).add(new THREE.Vector3(0, 0.48, 0));
    ramGrp.add(ramA, ramB);
    root.add(ramGrp);

    // M.2 NVMe SSD
    const nvme = buildNvmeSsd();
    const nvmeGrp = makeSelectableGroup(nvme.group, 'nvme', 'SSD M.2 NVMe');
    nvmeGrp.position.set(-0.48, 0.44, 0.18);
    root.add(nvmeGrp);

    // RTX GPU hovering cleanly above PCIe slot
    const gpu = buildGpu({ tier: 'mid' });
    const gpuGrp = makeSelectableGroup(gpu.group, 'gpu', 'PCIe GPU / VGA');
    gpuGrp.rotation.x = -Math.PI / 2; // upright into PCIe x16, GEFORCE RTX facing up!
    gpuGrp.position.set(-0.22, 0.95, 0.46);
    root.add(gpuGrp);

    // PSU + 24-pin & EPS cables
    const psu = buildPsu();
    const psuGrp = makeSelectableGroup(psu.group, 'psu', 'Catu Daya (PSU)');
    psuGrp.position.set(2.05, -0.15, 0.55);
    psuGrp.scale.setScalar(0.84);
    root.add(psuGrp);

    const cable24 = buildCableTube(
      [
        [1.7, 0.15, 0.1],
        [1.62, 0.42, -0.2],
        [1.32, 0.34, -0.35],
        [1.16, 0.16, -0.35],
      ],
      0.048,
      'cobalt'
    );
    const cableEps = buildCableTube(
      [
        [1.58, 0.12, 0.18],
        [1.42, 0.25, -1.28],
        [-0.45, 0.36, -1.45],
        [-0.92, 0.16, -1.24],
      ],
      0.036,
      'copper'
    );
    root.add(cable24, cableEps);

    // Animated signal/power particle streams along PCB buses
    const streamCpuRam = new FlowStream(
      [
        [-0.16, 0.08, -0.56],
        [0.25, 0.08, -0.56],
        [0.6, 0.08, -0.56],
        [0.86, 0.08, -0.56],
      ],
      { count: 8, radius: 0.025, color: 0x60a5fa, speed: 0.55 }
    );
    const streamPwr = new FlowStream(
      [
        [1.7, 0.15, 0.1],
        [1.62, 0.42, -0.2],
        [1.32, 0.34, -0.35],
        [1.16, 0.16, -0.35],
      ],
      { count: 7, radius: 0.028, color: 0x6ee7b7, speed: 0.48 }
    );
    root.add(streamCpuRam.mesh, streamPwr.mesh);

    const selRing = buildSelectionRing(0.58, 0xfcd34d);
    root.add(selRing);

    let exploded = true;
    let selectedKey = 'cpu';

    const partGoals = {
      cpu: {
        exploded: [-0.16, 0.46, -0.56],
        assembled: [-0.16, 0.1, -0.56],
        cam: [2.9, 2.8, 3.3],
        look: [-0.1, 0.25, -0.3],
        ringPos: [-0.16, 0.12, -0.56],
        ringScale: 0.85,
      },
      ram: {
        exploded: [0, 0.42, 0],
        assembled: [0, 0, 0],
        cam: [3.6, 2.6, 2.8],
        look: [0.65, 0.28, -0.5],
        ringPos: [0.73, 0.12, -0.56],
        ringScale: 0.9,
      },
      nvme: {
        exploded: [-0.48, 0.42, 0.18],
        assembled: [-0.48, 0.09, 0.18],
        cam: [2.6, 2.7, 3.6],
        look: [-0.2, 0.15, 0.18],
        ringPos: [-0.15, 0.12, 0.18],
        ringScale: 0.8,
      },
      gpu: {
        exploded: [-0.22, 0.95, 0.46],
        assembled: [-0.22, 0.44, 0.46],
        cam: [3.2, 2.3, 4.1],
        look: [0.0, 0.45, 0.45],
        ringPos: [0.05, 0.12, 0.46],
        ringScale: 1.55,
      },
      psu: {
        exploded: [2.05, -0.15, 0.55],
        assembled: [2.05, -0.15, 0.55],
        cam: [4.2, 2.5, 4.1],
        look: [1.5, 0.2, 0.35],
        ringPos: [2.05, -0.12, 0.55],
        ringScale: 1.25,
      },
    };

    const defaultCam = [4.0, 3.25, 4.45];
    const defaultLook = [0.25, 0.2, 0.05];

    addAction(
      'Rakit / Exploded',
      (state) => {
        exploded = !state;
      },
      { toggle: true, active: false }
    );

    const interactables = [cpuGrp, ramGrp, nvmeGrp, gpuGrp, psuGrp];

    return {
      enter() {
        director.setCameraView(defaultCam, defaultLook, true);
      },
      resetCamera() {
        director.setCameraView(defaultCam, defaultLook);
      },
      setState(key, val) {
        if (key === 'pcbKey' && partGoals[val]) {
          selectedKey = val;
          const g = partGoals[val];
          director.setCameraView(g.cam, g.look);
        }
      },
      onSelect(id) {
        if (partGoals[id]) {
          selectedKey = id;
          const g = partGoals[id];
          director.setCameraView(g.cam, g.look);
          callbacks.onPcbSelect?.(id);
        }
      },
      getInteractables() {
        return interactables;
      },
      update(dt, elapsed, reduceMotion) {
        const hoverBob = reduceMotion ? 0 : Math.sin(elapsed * 2.1) * 0.035;
        const exp = exploded ? 1 : 0;

        cpuGrp.position.y = damp(
          cpuGrp.position.y,
          (exploded ? partGoals.cpu.exploded[1] : partGoals.cpu.assembled[1]) + (selectedKey === 'cpu' && exploded ? 0.14 : 0) + exp * hoverBob,
          7,
          dt
        );
        const ramTargetY = (exploded ? 0.42 : 0.0) + (selectedKey === 'ram' && exploded ? 0.14 : 0) + exp * Math.sin(elapsed * 2.1 + 1) * 0.03;
        ramA.position.y = damp(ramA.position.y, mobo.dimmPositions[1].y + ramTargetY, 7, dt);
        ramB.position.y = damp(ramB.position.y, mobo.dimmPositions[3].y + ramTargetY, 7, dt);

        nvmeGrp.position.y = damp(
          nvmeGrp.position.y,
          (exploded ? partGoals.nvme.exploded[1] : partGoals.nvme.assembled[1]) + (selectedKey === 'nvme' && exploded ? 0.14 : 0) + exp * hoverBob * 0.8,
          7,
          dt
        );
        nvmeGrp.rotation.z = damp(nvmeGrp.rotation.z, exploded ? 0.16 : 0, 7, dt);

        gpuGrp.position.y = damp(
          gpuGrp.position.y,
          (exploded ? partGoals.gpu.exploded[1] : partGoals.gpu.assembled[1]) + (selectedKey === 'gpu' && exploded ? 0.16 : 0) + exp * hoverBob,
          7,
          dt
        );

        // Spin GPU fans & PSU fan continuously
        if (!reduceMotion) {
          gpu.rotors.forEach((r) => (r.rotation.z -= dt * 7.5));
          psu.rotor.rotation.z -= dt * 4.5;
          root.rotation.y = Math.sin(elapsed * 0.35) * 0.08;
        }

        // Selection ring smooth follow
        const sg = partGoals[selectedKey];
        if (sg) {
          selRing.position.x = damp(selRing.position.x, sg.ringPos[0], 9, dt);
          selRing.position.y = damp(selRing.position.y, sg.ringPos[1], 9, dt);
          selRing.position.z = damp(selRing.position.z, sg.ringPos[2], 9, dt);
          const s = damp(selRing.scale.x, sg.ringScale, 9, dt);
          selRing.scale.setScalar(s);
        }

        streamCpuRam.update(dt, reduceMotion);
        streamPwr.update(dt, reduceMotion);
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 1: EKOSISTEM DUAL-LOKASI & OMNICHANNEL DIORAMA
     ------------------------------------------------------------------------ */
  director.registerScene(1, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    // Base architectural plinth
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(6.8, 0.16, 3.2, 3, 0.04), m.anodizedBlack);
    plinth.position.y = -0.08;
    plinth.receiveShadow = true;
    root.add(plinth);

    const buildHubPad = (x, colorMat) => {
      const pad = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.1, 2.2, 2, 0.03), m.anodizedSlate);
      pad.position.set(x, 0.05, 0);
      pad.receiveShadow = true;
      pad.castShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.025, 2.06), colorMat);
      trim.position.set(x, 0.105, 0);
      root.add(pad, trim);
    };

    // 1. Kanal Daring (Left: -2.2)
    buildHubPad(-2.2, m.ledCobalt);
    const daringGrp = makeSelectableGroup(new THREE.Group(), 'daring', 'Kanal Daring Omnichannel');
    daringGrp.position.set(-2.2, 0.12, 0);
    const phoneBody = new THREE.Mesh(new RoundedBoxGeometry(0.62, 1.05, 0.08, 3, 0.025), m.anodizedBlack);
    phoneBody.position.set(0, 0.62, -0.2);
    phoneBody.rotation.y = 0.2;
    const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.9), m.ledCobalt);
    phoneScreen.position.set(0.01, 0.62, -0.155);
    phoneScreen.rotation.y = 0.2;
    // Parcel shipping boxes
    const parcel1 = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.36, 0.45, 2, 0.02), m.cardboard);
    parcel1.position.set(-0.35, 0.18, 0.42);
    const parcel2 = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.28, 0.38, 2, 0.02), m.cardboard);
    parcel2.position.set(0.28, 0.14, 0.46);
    daringGrp.add(phoneBody, phoneScreen, parcel1, parcel2);
    root.add(daringGrp);

    // 2. Toko BTM Mall (Center: 0)
    buildHubPad(0, m.ledEmerald);
    const tokoGrp = makeSelectableGroup(new THREE.Group(), 'toko', 'Toko BTM Mall Lt. 2');
    tokoGrp.position.set(0, 0.12, 0);
    // Counter desk
    const counter = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.52, 0.5, 2, 0.02), m.lightStudioCard);
    counter.position.set(0, 0.26, 0.25);
    counter.castShadow = true;
    // Store showcase PC tower on counter
    const miniPc = buildPcCase();
    miniPc.group.scale.setScalar(0.22);
    miniPc.group.position.set(0.32, 0.52, 0.24);
    // Store backdrop sign with Nenet Logo
    const signBoard = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.92, 0.08, 2, 0.02), m.anodizedBlack);
    signBoard.position.set(0, 0.58, -0.58);
    const logoTex = loadImageTexture('logo/logo%20nenet%20computer.jpeg');
    const logoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.68),
      new THREE.MeshBasicMaterial({ map: logoTex })
    );
    logoPlane.position.set(0, 0.58, -0.53);
    tokoGrp.add(counter, miniPc.group, signBoard, logoPlane);
    root.add(tokoGrp);

    // 3. Gudang Cisaranten (Right: +2.2)
    buildHubPad(2.2, m.ledCopper);
    const gudangGrp = makeSelectableGroup(new THREE.Group(), 'gudang', 'Gudang Cisaranten Kulon');
    gudangGrp.position.set(2.2, 0.12, 0);
    // Stock shelving rack
    const rack = new THREE.Mesh(new RoundedBoxGeometry(1.3, 1.05, 0.48, 2, 0.015), m.anodizedBlack);
    rack.position.set(0, 0.52, -0.52);
    // Stacked component boxes
    for (let i = 0; i < 3; i++) {
      const box = new THREE.Mesh(
        new RoundedBoxGeometry(0.34, 0.26, 0.34, 1, 0.015),
        i === 1 ? m.ledCopper : m.cardboard
      );
      box.position.set(-0.38 + i * 0.38, 0.72, -0.52);
      gudangGrp.add(box);
    }
    // Assembly ESD workbench + PC under assembly
    const gBench = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.42, 0.66, 2, 0.02), m.anodizedSlate);
    gBench.position.set(0, 0.21, 0.32);
    const gMobo = buildMotherboard();
    gMobo.group.scale.setScalar(0.28);
    gMobo.group.position.set(-0.12, 0.42, 0.34);
    gudangGrp.add(rack, gBench, gMobo.group);
    root.add(gudangGrp);

    // Bridges + FlowStreams between hubs
    const stream1 = new FlowStream(
      [
        [-1.35, 0.32, 0],
        [-1.0, 0.68, 0],
        [-0.65, 0.32, 0],
      ],
      { count: 7, radius: 0.038, color: 0x60a5fa, speed: 0.55 }
    );
    const stream2 = new FlowStream(
      [
        [0.65, 0.32, 0],
        [1.0, 0.68, 0],
        [1.35, 0.32, 0],
      ],
      { count: 7, radius: 0.038, color: 0xfcd34d, speed: 0.55 }
    );
    root.add(stream1.mesh, stream2.mesh);

    const selRing = buildSelectionRing(1.05, 0x2563eb);
    selRing.position.set(0, 0.14, 0);
    root.add(selRing);

    const camViews = {
      daring: { pos: [-2.6, 2.75, 3.85], look: [-1.85, 0.45, 0], x: -2.2, color: 0x60a5fa },
      toko: { pos: [0.0, 2.85, 4.3], look: [0, 0.45, 0], x: 0, color: 0x2563eb },
      gudang: { pos: [2.6, 2.75, 3.85], look: [1.85, 0.45, 0], x: 2.2, color: 0xd97706 },
    };
    let activeKey = 'toko';

    return {
      enter() {
        director.setCameraView([0.3, 3.15, 5.25], [0, 0.45, 0], true);
      },
      resetCamera() {
        director.setCameraView([0.3, 3.15, 5.25], [0, 0.45, 0]);
      },
      setState(key, val) {
        if (key === 'loc' && camViews[val]) {
          activeKey = val;
          selRing.material.color.setHex(camViews[val].color);
          director.setCameraView(camViews[val].pos, camViews[val].look);
        }
      },
      onSelect(id) {
        if (camViews[id]) {
          activeKey = id;
          selRing.material.color.setHex(camViews[id].color);
          director.setCameraView(camViews[id].pos, camViews[id].look);
          callbacks.onLocSelect?.(id);
        }
      },
      getInteractables() {
        return [daringGrp, tokoGrp, gudangGrp];
      },
      update(dt, elapsed, reduceMotion) {
        const v = camViews[activeKey];
        selRing.position.x = damp(selRing.position.x, v.x, 8, dt);
        if (!reduceMotion) {
          daringGrp.position.y = 0.12 + (activeKey === 'daring' ? 0.08 + Math.sin(elapsed * 2.5) * 0.03 : 0);
          tokoGrp.position.y = 0.12 + (activeKey === 'toko' ? 0.08 + Math.sin(elapsed * 2.5) * 0.03 : 0);
          gudangGrp.position.y = 0.12 + (activeKey === 'gudang' ? 0.08 + Math.sin(elapsed * 2.5) * 0.03 : 0);
          miniPc.frontFans.forEach((f) => (f.rotor.rotation.z -= dt * 6));
        }
        stream1.update(dt, reduceMotion);
        stream2.update(dt, reduceMotion);
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 2: SEJARAH & 4-MONTH PKL HARDWARE EVOLUTION TIMELINE
     ------------------------------------------------------------------------ */
  director.registerScene(2, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    // Sleek dark track rail spanning 4 chronological bays
    const track = new THREE.Mesh(new RoundedBoxGeometry(7.2, 0.12, 2.0, 2, 0.03), m.anodizedBlack);
    track.position.y = -0.06;
    track.receiveShadow = true;
    root.add(track);

    const xs = [-2.4, -0.8, 0.8, 2.4];
    const phaseNodes = [];

    // Phase 0: Jul-Agu (Stok & Office PC)
    const p0 = makeSelectableGroup(new THREE.Group(), '0', 'Jul–Agu: Adaptasi & PC Kantor');
    p0.position.set(xs[0], 0.02, 0);
    const p0Box = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.38, 0.54, 2, 0.02), m.cardboard);
    p0Box.position.set(-0.22, 0.19, 0);
    const p0Case = buildPcCase();
    p0Case.group.scale.setScalar(0.24);
    p0Case.group.position.set(0.24, 0, 0);
    p0.add(p0Box, p0Case.group);

    // Phase 1: Sep (PC Gaming & Uji POST)
    const p1 = makeSelectableGroup(new THREE.Group(), '1', 'Sep: PC Gaming & Uji POST');
    p1.position.set(xs[1], 0.02, 0);
    const p1Case = buildPcCase();
    p1Case.group.scale.setScalar(0.27);
    const p1Gpu = buildGpu({ tier: 'mid' });
    p1Gpu.group.scale.setScalar(0.28);
    p1Gpu.group.rotation.y = -Math.PI / 2;
    p1Gpu.group.position.set(-0.02, 0.42, -0.02);
    p1.add(p1Case.group, p1Gpu.group);

    // Phase 2: Okt (High-End Creator @abahicanreal2)
    const p2 = makeSelectableGroup(new THREE.Group(), '2', 'Okt: PC Kreator @abahicanreal2');
    p2.position.set(xs[2], 0.02, 0);
    const p2Case = buildPcCase();
    p2Case.group.scale.setScalar(0.31);
    const p2Gpu = buildGpu({ tier: 'high' });
    p2Gpu.group.scale.setScalar(0.34);
    p2Gpu.group.rotation.y = -Math.PI / 2;
    p2Gpu.group.position.set(-0.02, 0.48, -0.02);
    p2.add(p2Case.group, p2Gpu.group);

    // Phase 3: Nov (Finalisasi & QC)
    const p3 = makeSelectableGroup(new THREE.Group(), '3', 'Nov: Finalisasi & QC');
    p3.position.set(xs[3], 0.02, 0);
    const p3Case = buildPcCase();
    p3Case.group.scale.setScalar(0.28);
    const p3Badge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.42),
      new THREE.MeshBasicMaterial({ map: getQrStickerTexture('kreator') })
    );
    p3Badge.position.set(-0.32, 0.55, 0);
    p3Badge.rotation.y = -Math.PI / 2;
    p3.add(p3Case.group, p3Badge);

    [p0, p1, p2, p3].forEach((grp, idx) => {
      const marker = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.48, 0.04, 24),
        idx === 0 ? m.ledCobalt : m.anodizedSlate
      );
      marker.position.set(xs[idx], 0.02, 0);
      root.add(marker, grp);
      phaseNodes.push({ grp, marker });
    });

    const ring = buildSelectionRing(0.68, 0x2563eb);
    ring.position.set(xs[0], 0.06, 0);
    root.add(ring);

    let activeMonth = 0;

    return {
      enter() {
        director.setCameraView([0.2, 2.2, 4.4], [0, 0.45, 0], true);
      },
      resetCamera() {
        director.setCameraView([0.2, 2.2, 4.4], [0, 0.45, 0]);
      },
      setState(key, val) {
        if (key === 'month') {
          activeMonth = Number(val) || 0;
          director.setCameraView([xs[activeMonth] * 0.55, 2.0, 3.9], [xs[activeMonth] * 0.65, 0.45, 0]);
        }
      },
      onSelect(id) {
        const idx = Number(id);
        if (!Number.isNaN(idx)) {
          activeMonth = idx;
          director.setCameraView([xs[idx] * 0.55, 2.0, 3.9], [xs[idx] * 0.65, 0.45, 0]);
          callbacks.onMonthSelect?.(String(idx));
        }
      },
      getInteractables() {
        return [p0, p1, p2, p3];
      },
      update(dt, elapsed, reduceMotion) {
        ring.position.x = damp(ring.position.x, xs[activeMonth], 9, dt);
        phaseNodes.forEach(({ grp, marker }, i) => {
          const isSel = i === activeMonth;
          const targetScale = isSel ? 1.14 : 0.88;
          const sc = damp(grp.scale.x, targetScale, 8, dt);
          grp.scale.setScalar(sc);
          grp.position.y = damp(grp.position.y, isSel ? 0.14 : 0.02, 8, dt);
          marker.material = isSel ? m.ledCobalt : m.anodizedSlate;
          if (!reduceMotion && isSel) {
            grp.rotation.y = Math.sin(elapsed * 0.9) * 0.25;
          } else {
            grp.rotation.y = damp(grp.rotation.y, 0, 6, dt);
          }
        });
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 3: WORKDAY VOLUMETRIC 3D CHRONOMETER & STAMINA GAUGE
     ------------------------------------------------------------------------ */
  director.registerScene(3, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    // Tilted brushed aluminum chronometer dial
    const dialGroup = new THREE.Group();
    dialGroup.rotation.x = -0.35;
    dialGroup.position.set(-0.35, 0.15, 0);
    root.add(dialGroup);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.1, 20, 64), m.brushedAluminum);
    dialGroup.add(bezel);

    const backPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 48), m.anodizedBlack);
    backPlate.rotation.x = Math.PI / 2;
    backPlate.position.z = -0.06;
    dialGroup.add(backPlate);

    // Hour markers (14 hours arc from 09:30 to 23:30)
    for (let i = 0; i <= 14; i++) {
      const ang = Math.PI * 0.85 - (i / 14) * Math.PI * 1.7;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(i % 2 === 0 ? 0.045 : 0.025, i % 2 === 0 ? 0.16 : 0.1, 0.04),
        i <= 8 ? m.ledEmerald : i <= 11 ? m.ledCobalt : m.ledCopper
      );
      tick.position.set(Math.cos(ang) * 1.2, Math.sin(ang) * 1.2, 0.01);
      tick.rotation.z = ang - Math.PI / 2;
      dialGroup.add(tick);
    }

    // Dynamic segmented arc rings (32 arc segments that light up progressively)
    const arcSegments = [];
    const arcCount = 32;
    for (let i = 0; i < arcCount; i++) {
      const t = i / (arcCount - 1);
      const ang = Math.PI * 0.85 - t * Math.PI * 1.7;
      const mat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: 0x10b981,
        emissiveIntensity: 0.1,
        roughness: 0.25,
      });
      const seg = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.18, 0.09, 2, 0.02), mat);
      seg.position.set(Math.cos(ang) * 0.96, Math.sin(ang) * 0.96, 0.04);
      seg.rotation.z = ang - Math.PI / 2;
      dialGroup.add(seg);
      arcSegments.push({ seg, mat, t });
    }

    // Precision sweeping clock hand
    const handPivot = new THREE.Group();
    handPivot.position.z = 0.08;
    const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 24), m.brushedAluminum);
    centerCap.rotation.x = Math.PI / 2;
    const pointer = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.95, 0.04, 1, 0.01), m.copper);
    pointer.position.y = 0.42;
    handPivot.add(centerCap, pointer);
    dialGroup.add(handPivot);

    // Side Energy / Stamina Vertical Column Gauge
    const colBase = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.12, 0.6, 2, 0.02), m.anodizedSlate);
    colBase.position.set(1.85, -0.95, 0);
    const colGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.8, 24), m.temperedGlass);
    colGlass.position.set(1.85, 0.0, 0);
    const energyFillMat = new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const energyFill = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.65, 24), energyFillMat);
    energyFill.position.set(1.85, -0.82, 0);
    root.add(colBase, colGlass, energyFill);

    // Interactive invisible hit buttons for the 3 zones
    const hitStandar = makeSelectableGroup(
      new THREE.Mesh(new THREE.SphereGeometry(0.45), new THREE.MeshBasicMaterial({ visible: false })),
      'standar',
      'Standar 8 Jam'
    );
    hitStandar.position.set(-1.15, 0.6, 0.2);

    const hitRata = makeSelectableGroup(
      new THREE.Mesh(new THREE.SphereGeometry(0.45), new THREE.MeshBasicMaterial({ visible: false })),
      'rata',
      'Rata-rata 9,5–10,5 Jam'
    );
    hitRata.position.set(0.35, 0.85, 0.2);

    const hitPadat = makeSelectableGroup(
      new THREE.Mesh(new THREE.SphereGeometry(0.45), new THREE.MeshBasicMaterial({ visible: false })),
      'padat',
      'Pesanan Padat >12 Jam'
    );
    hitPadat.position.set(0.75, -0.45, 0.2);
    dialGroup.add(hitStandar, hitRata, hitPadat);

    const scenarios = {
      standar: { ratio: 8 / 14, color: 0x10b981, stamina: 0.92 },
      rata: { ratio: 10.2 / 14, color: 0x2563eb, stamina: 0.64 },
      padat: { ratio: 12.8 / 14, color: 0xd97706, stamina: 0.34 },
    };
    let currentRatio = scenarios.standar.ratio;
    let targetRatio = scenarios.standar.ratio;
    let targetColor = new THREE.Color(scenarios.standar.color);
    let currentStamina = scenarios.standar.stamina;
    let targetStamina = scenarios.standar.stamina;

    return {
      enter() {
        director.setCameraView([0.35, 1.3, 4.4], [0.25, 0.05, 0], true);
      },
      resetCamera() {
        director.setCameraView([0.35, 1.3, 4.4], [0.25, 0.05, 0]);
      },
      setState(key, val) {
        if (key === 'shift' && scenarios[val]) {
          targetRatio = scenarios[val].ratio;
          targetColor.setHex(scenarios[val].color);
          targetStamina = scenarios[val].stamina;
        }
      },
      onSelect(id) {
        if (scenarios[id]) {
          callbacks.onShiftSelect?.(id);
        }
      },
      getInteractables() {
        return [hitStandar, hitRata, hitPadat];
      },
      update(dt, elapsed, reduceMotion) {
        currentRatio = damp(currentRatio, targetRatio, 7, dt);
        currentStamina = damp(currentStamina, targetStamina, 7, dt);

        // Rotate hand along 14h dial
        const handAngle = Math.PI * 0.85 - currentRatio * Math.PI * 1.7 - Math.PI / 2;
        handPivot.rotation.z = handAngle;

        arcSegments.forEach(({ mat, t }) => {
          const active = t <= currentRatio;
          mat.emissive.lerp(targetColor, 0.18);
          mat.color.lerp(active ? targetColor : new THREE.Color(0x1e293b), 0.18);
          mat.emissiveIntensity = damp(mat.emissiveIntensity, active ? 1.35 : 0.04, 10, dt);
        });

        energyFill.scale.y = Math.max(0.08, currentStamina);
        energyFill.position.y = -0.82 + currentStamina * 0.82;
        energyFillMat.color.lerp(targetColor, 0.15);
        energyFillMat.emissive.lerp(targetColor, 0.15);

        if (!reduceMotion) {
          dialGroup.rotation.y = Math.sin(elapsed * 0.6) * 0.08;
        }
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 4: ESD WORKBENCH — 9 HARDWARE COMPONENTS & 2 TOOLS TURNTABLE
     ------------------------------------------------------------------------ */
  director.registerScene(4, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    const bench = buildEsdWorkbench(5.2, 4.0);
    bench.position.y = -0.25;
    root.add(bench);

    // Circular precision ESD inspection turntable
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.14, 48), m.anodizedSlate);
    platter.position.y = -0.18;
    platter.receiveShadow = true;
    root.add(platter);

    const statusRimMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x2563eb,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    });
    const statusRim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.025, 12, 64), statusRimMat);
    statusRim.rotation.x = Math.PI / 2;
    statusRim.position.y = -0.1;
    root.add(statusRim);

    const stageSlot = new THREE.Group();
    stageSlot.position.y = -0.08;
    root.add(stageSlot);

    // Holographic emerald scan plane for verification feedback
    const scanRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.25, 0.022, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0 })
    );
    scanRing.rotation.x = Math.PI / 2;
    root.add(scanRing);

    // Prebuild all 9 components + 2 tools cleanly inside groups
    const items = {};
    const animRefs = {};

    // 1. CPU
    const cpuGrp = new THREE.Group();
    const cpuMesh = buildCpu('RYZEN');
    cpuMesh.scale.setScalar(2.6);
    cpuGrp.add(cpuMesh);
    items.cpu = cpuGrp;

    // 2. Cooler
    const coolerObj = buildCpuCooler({ tower: true });
    coolerObj.group.scale.setScalar(1.45);
    items.cooler = coolerObj.group;
    animRefs.coolerRotor = coolerObj.rotor;

    // 3. Motherboard
    const moboObj = buildMotherboard();
    moboObj.group.scale.setScalar(0.76);
    items.mobo = moboObj.group;

    // 4. RAM Dual-Ch
    const ramGrp = new THREE.Group();
    const r1 = buildRamStick({ accent: 'cobalt' });
    const r2 = buildRamStick({ accent: 'cobalt' });
    r1.position.set(-0.22, 0, 0);
    r2.position.set(0.22, 0, 0);
    ramGrp.add(r1, r2);
    ramGrp.scale.setScalar(1.55);
    items.ram = ramGrp;

    // 5. NVMe SSD
    const nvmeObj = buildNvmeSsd();
    nvmeObj.group.position.set(-0.35, 0.15, 0);
    const nvmeWrap = new THREE.Group();
    nvmeWrap.add(nvmeObj.group);
    nvmeWrap.scale.setScalar(2.0);
    items.storage = nvmeWrap;

    // 6. GPU RTX
    const gpuObj = buildGpu({ tier: 'high' });
    gpuObj.group.position.set(-0.4, 0.48, 0);
    gpuObj.group.rotation.x = -Math.PI / 2;
    const gpuWrap = new THREE.Group();
    gpuWrap.add(gpuObj.group);
    gpuWrap.scale.setScalar(1.02);
    items.gpu = gpuWrap;
    animRefs.gpuRotors = gpuObj.rotors;

    // 7. PSU
    const psuObj = buildPsu();
    psuObj.group.scale.setScalar(1.25);
    items.psu = psuObj.group;
    animRefs.psuRotor = psuObj.rotor;

    // 8. Case Fan
    const fanObj = buildAxialFan({ radius: 0.72, depth: 0.22, blades: 7, translucent: true });
    fanObj.group.position.y = 0.85;
    items.fan = fanObj.group;
    animRefs.caseFanRotor = fanObj.rotor;

    // 9. PC Case
    const caseObj = buildPcCase({ width: 1.05, height: 1.78, depth: 1.75 });
    items.casing = caseObj.group;
    animRefs.caseFans = caseObj.frontFans;

    // 10 & 11. Tools (Obeng + Cutter)
    const tools = buildTools();
    tools.screwdriver.position.set(-0.2, 0.35, 0);
    tools.screwdriver.scale.setScalar(1.15);
    items.obeng = tools.screwdriver;

    tools.cutter.position.set(-0.2, 0.32, 0);
    tools.cutter.scale.setScalar(1.3);
    items.cutter = tools.cutter;

    Object.entries(items).forEach(([key, grp]) => {
      grp.visible = key === 'cpu';
      stageSlot.add(grp);
    });

    let activeHw = 'cpu';
    let isChecked = false;
    let scanPulse = 0;

    const getNominalScale = (k) =>
      k === 'cpu'
        ? 2.6
        : k === 'cooler'
          ? 1.45
          : k === 'mobo'
            ? 0.76
            : k === 'ram'
              ? 1.55
              : k === 'storage'
                ? 2.0
                : k === 'gpu'
                  ? 1.02
                  : k === 'psu'
                    ? 1.25
                    : k === 'obeng'
                      ? 1.15
                      : k === 'cutter'
                        ? 1.3
                        : 1.0;

    return {
      enter() {
        director.setCameraView([2.6, 2.15, 3.25], [0, 0.35, 0], true);
      },
      resetCamera() {
        director.setCameraView([2.6, 2.15, 3.25], [0, 0.35, 0]);
      },
      setState(key, val) {
        if (key === 'hw' && items[val]) {
          activeHw = val;
          Object.entries(items).forEach(([k, grp]) => {
            grp.visible = k === val;
            if (k === val) grp.scale.setScalar(getNominalScale(k) * 0.86);
          });
        } else if (key === 'checked') {
          isChecked = Boolean(val);
          if (isChecked) scanPulse = 1;
        }
      },
      getInteractables() {
        return [items[activeHw]];
      },
      update(dt, elapsed, reduceMotion) {
        const currentGrp = items[activeHw];
        if (!currentGrp) return;

        const nominal = getNominalScale(activeHw);

        const nextS = damp(currentGrp.scale.x, nominal, 10, dt);
        currentGrp.scale.setScalar(nextS);

        // Turntable slow rotation & part-specific motion
        if (!reduceMotion) {
          stageSlot.rotation.y += dt * 0.45;
          animRefs.coolerRotor.rotation.z -= dt * 7;
          animRefs.gpuRotors.forEach((r) => (r.rotation.z -= dt * 8));
          animRefs.psuRotor.rotation.z -= dt * 5;
          animRefs.caseFanRotor.rotation.z -= dt * 8.5;
          animRefs.caseFans.forEach((f) => (f.rotor.rotation.z -= dt * 6.5));

          // Magnetic screw float on screwdriver tip
          tools.screw.position.x = 1.25 + Math.sin(elapsed * 4) * 0.04;
          tools.screw.rotation.x += dt * 3;
          // Cutter blade slide demo
          const ext = 0.44 + Math.sin(elapsed * 2.2) * 0.14;
          tools.blade.position.x = ext;
          tools.slider.position.x = 0.12 + Math.sin(elapsed * 2.2) * 0.08;
        }

        // Verification color & laser sweep
        const targetCol = isChecked ? new THREE.Color(0x10b981) : new THREE.Color(0x2563eb);
        statusRimMat.color.lerp(targetCol, 0.15);
        statusRimMat.emissive.lerp(targetCol, 0.15);

        if (scanPulse > 0) {
          scanPulse = Math.max(0, scanPulse - dt * 1.4);
          scanRing.position.y = (1 - scanPulse) * 1.45;
          scanRing.material.opacity = Math.sin(scanPulse * Math.PI) * 0.95;
        } else {
          scanRing.material.opacity = 0;
        }
      },
    };
  });
}
