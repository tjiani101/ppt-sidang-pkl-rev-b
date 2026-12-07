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
} from './parts.js';
import { buildSelectionRing, damp, FlowStream } from './anim.js';
import { getQrStickerTexture, loadImageTexture } from './textures.js';

export function registerPart3Scenes(director, callbacks = {}) {
  /* ------------------------------------------------------------------------
     SLIDE 10: USULAN 1 — LIVE REAL-TIME 3D CUSTOM PC CONFIGURATOR
     ------------------------------------------------------------------------ */
  director.registerScene(10, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    const bench = buildEsdWorkbench(5.4, 4.4);
    bench.position.y = -0.02;
    root.add(bench);

    const pcCase = buildPcCase({ width: 2.1, height: 3.55, depth: 3.55 });
    pcCase.glassPanel.material.opacity = 0.14;
    root.add(pcCase.group);

    const moboWrap = new THREE.Group();
    moboWrap.position.set(pcCase.trayX - 0.14, 2.2, -0.1);
    moboWrap.rotation.order = 'YXZ';
    moboWrap.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
    moboWrap.scale.setScalar(0.75);
    pcCase.group.add(moboWrap);

    const mobo = buildMotherboard();
    moboWrap.add(mobo.group);

    // Dual Platform CPUs (AMD / Intel swap)
    const cpuAmd = buildCpu('RYZEN');
    cpuAmd.position.copy(mobo.socketPos);
    const cpuIntel = buildCpu('INTEL');
    cpuIntel.position.copy(mobo.socketPos);
    cpuIntel.visible = false;
    moboWrap.add(cpuAmd, cpuIntel);

    // Dual Cooler variants (stock radial for kantor, tower for gaming/kreator)
    const coolerStock = buildCpuCooler({ tower: false });
    coolerStock.group.position.copy(mobo.socketPos).add(new THREE.Vector3(0, 0.08, 0));
    const coolerTower = buildCpuCooler({ tower: true });
    coolerTower.group.position.copy(mobo.socketPos).add(new THREE.Vector3(0, 0.08, 0));
    coolerTower.group.visible = false;
    moboWrap.add(coolerStock.group, coolerTower.group);

    // 4 RAM Sticks (A1, A2, B1, B2)
    const ramSticks = [0, 1, 2, 3].map((idx) => {
      const stick = buildRamStick({ accent: idx % 2 === 1 ? 'cobalt' : 'copper' });
      stick.position.copy(mobo.dimmPositions[idx]);
      moboWrap.add(stick);
      return stick;
    });

    // Storage: M.2 NVMe vs 2.5" SATA SSD
    const nvme = buildNvmeSsd();
    nvme.group.position.set(-0.48, 0.09, 0.18);
    moboWrap.add(nvme.group);

    const sataDrive = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.56, 0.78, 2, 0.02), m.ledCobalt);
    sataDrive.position.set(-0.1, 1.15, 0.95);
    sataDrive.visible = false;
    pcCase.group.add(sataDrive);

    // Dual GPU tiers (RTX Entry vs RTX High) mounted directly into mobo PCIe slot
    const gpuEntry = buildGpu({ tier: 'mid' });
    gpuEntry.group.position.set(-0.22, 0.46, 0.46);
    gpuEntry.group.rotation.x = -Math.PI / 2;
    gpuEntry.group.visible = false;

    const gpuHigh = buildGpu({ tier: 'high' });
    gpuHigh.group.position.set(-0.22, 0.46, 0.46);
    gpuHigh.group.rotation.x = -Math.PI / 2;
    gpuHigh.group.visible = false;
    moboWrap.add(gpuEntry.group, gpuHigh.group);

    // Empty PCIe advice ring if Gaming/Kreator + iGPU
    const warnRing = buildSelectionRing(0.55, 0xf87171);
    warnRing.rotation.z = Math.PI / 2;
    warnRing.position.set(-0.05, 1.72, 0.15);
    warnRing.visible = false;
    pcCase.group.add(warnRing);

    const psu = buildPsu();
    psu.group.position.set(-0.05, 0.1, -1.15);
    psu.group.scale.setScalar(0.88);
    pcCase.group.add(psu.group);

    const airflow = new FlowStream(
      [
        [-0.12, 1.65, 1.65],
        [-0.12, 1.7, 0.25],
        [-0.12, 2.3, -1.2],
      ],
      { count: 10, radius: 0.036, color: 0x60a5fa, speed: 0.65 }
    );
    pcCase.group.add(airflow.mesh);

    let cfg = {
      platform: 'AMD',
      tier: 'kantor',
      ram: '16GB Dual-Ch',
      storage: 'SSD M.2 NVMe',
      gpu: 'iGPU',
    };
    let popTimer = 0;

    function syncConfigVisuals() {
      const isIntel = cfg.platform === 'Intel';
      cpuAmd.visible = !isIntel;
      cpuIntel.visible = isIntel;

      const isTower = cfg.tier !== 'kantor';
      coolerStock.group.visible = !isTower;
      coolerTower.group.visible = isTower;

      // RAM count
      const ramMask =
        cfg.ram === '8GB Single'
          ? [false, true, false, false]
          : cfg.ram === '16GB Dual-Ch'
            ? [false, true, false, true]
            : [true, true, true, true];
      ramSticks.forEach((s, i) => (s.visible = ramMask[i]));

      // Storage
      const isNvme = cfg.storage === 'SSD M.2 NVMe';
      nvme.group.visible = isNvme;
      sataDrive.visible = !isNvme;

      // GPU
      gpuEntry.group.visible = cfg.gpu === 'RTX Entry';
      gpuHigh.group.visible = cfg.gpu === 'RTX High';

      // Advice ring
      warnRing.visible = (cfg.tier === 'gaming' || cfg.tier === 'kreator') && cfg.gpu === 'iGPU';
      airflow.setColor(cfg.tier === 'kreator' ? 0xfcd34d : 0x60a5fa);
      popTimer = 1;
    }
    syncConfigVisuals();

    return {
      enter() {
        director.setCameraView([-4.15, 2.35, 3.05], [-0.05, 1.75, 0.0], true);
      },
      resetCamera() {
        director.setCameraView([-4.15, 2.35, 3.05], [-0.05, 1.75, 0.0]);
      },
      setState(key, val) {
        if (key === 'config' && val) {
          cfg = { ...val };
          syncConfigVisuals();
        }
      },
      getInteractables() {
        return [];
      },
      update(dt, elapsed, reduceMotion) {
        if (popTimer > 0) popTimer = Math.max(0, popTimer - dt * 2.5);

        if (!reduceMotion) {
          coolerStock.rotor.rotation.z -= dt * 8;
          coolerTower.rotor.rotation.z -= dt * 8;
          pcCase.frontFans.forEach((f) => (f.rotor.rotation.z -= dt * 7));
          pcCase.rearFan.rotor.rotation.z -= dt * 7;
          gpuEntry.rotors.forEach((r) => (r.rotation.z -= dt * 7));
          gpuHigh.rotors.forEach((r) => (r.rotation.z -= dt * 7));
          psu.rotor.rotation.z -= dt * 5;
          pcCase.group.rotation.y = Math.sin(elapsed * 0.45) * 0.14;
          if (warnRing.visible) {
            warnRing.scale.setScalar(1 + Math.sin(elapsed * 7) * 0.12);
          }
        }
        airflow.update(dt, reduceMotion);
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 11: USULAN 2 & 3 — THERMAL DUST RIG & 3D LASER QR QC STICKER
     ------------------------------------------------------------------------ */
  director.registerScene(11, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    const bench = buildEsdWorkbench(6.6, 3.8);
    bench.position.y = -0.05;
    root.add(bench);

    // LEFT: Maintenance Thermal Heatsink & Dust Simulation
    const maintGroup = makeSelectableGroup(new THREE.Group(), 'maint', 'Simulasi Suhu & Debu Heatsink');
    maintGroup.position.set(-1.35, 0.02, 0);
    root.add(maintGroup);

    const cooler = buildCpuCooler({ tower: true });
    cooler.group.scale.setScalar(1.45);
    maintGroup.add(cooler.group);

    // Thermal shimmer glow block inside fins
    const heatMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xef4444,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.45,
      roughness: 0.4,
    });
    const heatCore = new THREE.Mesh(new RoundedBoxGeometry(0.65, 0.78, 0.82, 2, 0.04), heatMat);
    heatCore.position.set(0, 0.65, 0);
    maintGroup.add(heatCore);

    // Dust Cloud Particles (InstancedMesh)
    const dustCount = 44;
    const dustGeo = new THREE.SphereGeometry(0.032, 6, 6);
    const dustMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.95 });
    const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    const dustSeeds = [];
    for (let i = 0; i < dustCount; i++) {
      dustSeeds.push({
        x: ((i * 37) % 100) / 100 - 0.5,
        y: 0.25 + (((i * 61) % 100) / 100) * 0.95,
        z: ((i * 83) % 100) / 100 - 0.5,
        phase: i * 0.7,
      });
    }
    maintGroup.add(dustMesh);

    const airFlow = new FlowStream(
      [
        [1.15, 0.65, 0],
        [0.3, 0.68, 0],
        [-0.75, 0.78, 0],
      ],
      { count: 10, radius: 0.038, color: 0x60a5fa, speed: 0.65 }
    );
    maintGroup.add(airFlow.mesh);

    // RIGHT: Brushed Aluminum Chassis Side-Tag with Extruded Physical QR Code & Laser Scanner
    const qrGroup = makeSelectableGroup(new THREE.Group(), 'qr', 'Stiker QC Digital QR Code');
    qrGroup.position.set(1.55, 0.78, 0);
    qrGroup.rotation.y = -0.22;
    root.add(qrGroup);

    const tagPlate = new THREE.Mesh(new RoundedBoxGeometry(1.42, 1.48, 0.1, 3, 0.03), m.anodizedSlate);
    tagPlate.castShadow = true;
    const qrStickerMat = new THREE.MeshBasicMaterial({ map: getQrStickerTexture('kantor') });
    const qrFace = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.22), qrStickerMat);
    qrFace.position.z = 0.055;
    qrGroup.add(tagPlate, qrFace);

    // Sweeping Cobalt Volumetric Laser Scanner Plane
    const laserBar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.035, 0.14), m.ledCobalt);
    laserBar.position.set(0, 0.58, 0.09);
    qrGroup.add(laserBar);

    let maintState = 'kotor';
    let scanAnim = 0;
    const dummy = new THREE.Object3D();

    return {
      enter() {
        director.setCameraView([0.1, 1.95, 4.45], [0.1, 0.68, 0], true);
      },
      resetCamera() {
        director.setCameraView([0.1, 1.95, 4.45], [0.1, 0.68, 0]);
      },
      setState(key, val) {
        if (key === 'maint') {
          maintState = val;
          director.setCameraView([-1.15, 1.75, 3.35], [-1.35, 0.65, 0]);
        } else if (key === 'qc') {
          qrStickerMat.map = getQrStickerTexture(val);
          qrStickerMat.needsUpdate = true;
          scanAnim = 1;
          director.setCameraView([1.45, 1.55, 3.25], [1.55, 0.78, 0]);
        }
      },
      onSelect(id) {
        if (id === 'maint') director.setCameraView([-1.15, 1.75, 3.35], [-1.35, 0.65, 0]);
        if (id === 'qr') {
          scanAnim = 1;
          director.setCameraView([1.45, 1.55, 3.25], [1.55, 0.78, 0]);
        }
      },
      getInteractables() {
        return [maintGroup, qrGroup];
      },
      update(dt, elapsed, reduceMotion) {
        const isDirty = maintState === 'kotor';
        const isFresh = maintState === 'baru' || maintState === 'servis';

        // Fan speed & airflow color
        const fanSpeed = isDirty ? 2.1 : 9.5;
        if (!reduceMotion) {
          cooler.rotor.rotation.z -= dt * fanSpeed;
        }
        airFlow.speed = isDirty ? 0.25 : 0.75;
        airFlow.setColor(isDirty ? 0xf59e0b : maintState === 'servis' ? 0x6ee7b7 : 0x60a5fa);
        airFlow.update(dt, reduceMotion);

        // Thermal core intensity
        heatMat.opacity = damp(heatMat.opacity, isDirty ? 0.65 : 0.08, 6, dt);
        heatMat.emissive.lerp(new THREE.Color(isDirty ? 0xef4444 : 0x10b981), 0.12);

        // Dust particle cloud
        dustMesh.visible = isDirty;
        if (isDirty) {
          for (let i = 0; i < dustCount; i++) {
            const s = dustSeeds[i];
            const drift = reduceMotion ? 0 : Math.sin(elapsed * 2 + s.phase) * 0.06;
            dummy.position.set(s.x * 1.15 + drift, s.y, s.z * 1.05);
            dummy.scale.setScalar(1);
            dummy.updateMatrix();
            dustMesh.setMatrixAt(i, dummy.matrix);
          }
          dustMesh.instanceMatrix.needsUpdate = true;
        }

        // Laser scan sweep over QR tag
        if (scanAnim > 0) {
          scanAnim = Math.max(0, scanAnim - dt * 1.1);
          laserBar.visible = true;
          laserBar.position.y = -0.58 + Math.abs(Math.sin(scanAnim * Math.PI)) * 1.16;
        } else {
          laserBar.visible = false;
        }
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 12: EVALUASI JAM KERJA — 3D BALANCE FULCRUM & SHIFT BLOCKS
     ------------------------------------------------------------------------ */
  director.registerScene(12, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    // Fulcrum pedestal
    const base = new THREE.Mesh(new RoundedBoxGeometry(4.2, 0.14, 1.5, 2, 0.03), m.anodizedBlack);
    base.position.y = -0.75;
    const fulcrum = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.48, 4), m.brushedAluminum);
    fulcrum.rotation.y = Math.PI / 4;
    fulcrum.position.y = -0.46;
    root.add(base, fulcrum);

    // Balance Beam
    const beam = new THREE.Group();
    beam.position.y = -0.22;
    const bar = new THREE.Mesh(new RoundedBoxGeometry(3.8, 0.1, 0.72, 2, 0.02), m.anodizedSlate);
    bar.castShadow = true;
    beam.add(bar);

    // Single overloaded 12h+ block (on left/center leaning)
    const heavyBlock = new THREE.Mesh(new RoundedBoxGeometry(2.45, 0.62, 0.56, 3, 0.04), m.ledCopper);
    heavyBlock.position.set(-0.48, 0.36, 0);
    beam.add(heavyBlock);

    // Dual balanced 8h shift blocks (left + right symmetric)
    const shiftA = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.44, 0.56, 3, 0.04), m.ledEmerald);
    shiftA.position.set(-0.95, 0.27, 0);
    const shiftB = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.44, 0.56, 3, 0.04), m.ledCobalt);
    shiftB.position.set(0.95, 0.27, 0);
    shiftA.visible = false;
    shiftB.visible = false;
    beam.add(shiftA, shiftB);

    root.add(beam);

    let mode = 'now';

    return {
      enter() {
        director.setCameraView([0.15, 1.15, 4.15], [0, -0.1, 0], true);
      },
      resetCamera() {
        director.setCameraView([0.15, 1.15, 4.15], [0, -0.1, 0]);
      },
      setState(key, val) {
        if (key === 'shiftPlan') {
          mode = val;
          heavyBlock.visible = val === 'now';
          shiftA.visible = val !== 'now';
          shiftB.visible = val !== 'now';
        }
      },
      getInteractables() {
        return [];
      },
      update(dt, elapsed, reduceMotion) {
        const targetTilt = mode === 'now' ? 0.16 : 0.0;
        const sway = reduceMotion ? 0 : Math.sin(elapsed * 1.4) * (mode === 'now' ? 0.025 : 0.008);
        beam.rotation.z = damp(beam.rotation.z, targetTilt + sway, 6, dt);
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 13: PETA KOMPETENSI — 3D ROTATING 4-PILLAR ENGINEERING CORE
     ------------------------------------------------------------------------ */
  director.registerScene(13, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    // Central floating CPU Core
    const core = buildCpu('RYZEN');
    core.scale.setScalar(1.45);
    core.rotation.x = 0.25;
    root.add(core);

    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.02, 10, 64), m.ledCobalt);
    orbitRing.rotation.x = Math.PI / 2;
    root.add(orbitRing);

    const carousel = new THREE.Group();
    root.add(carousel);

    const pillars = [
      { key: 'rakit', label: 'Perakitan Terstruktur', angle: 0, part: buildMotherboard().group, scale: 0.24 },
      { key: 'post', label: 'Pengujian POST & BIOS', angle: Math.PI / 2, part: buildAxialFan({ radius: 0.34, translucent: true }).group, scale: 1.0 },
      { key: 'komunikasi', label: 'Komunikasi Konsultasi', angle: Math.PI, part: buildNvmeSsd().group, scale: 0.72 },
      { key: 'etos', label: 'Ketelitian & Etos Kerja', angle: (3 * Math.PI) / 2, part: buildGpu({ tier: 'mid' }).group, scale: 0.38 },
    ];

    const pillarNodes = pillars.map((p) => {
      const holder = makeSelectableGroup(new THREE.Group(), p.key, p.label);
      const x = Math.sin(p.angle) * 1.55;
      const z = Math.cos(p.angle) * 1.55;
      holder.position.set(x, 0, z);

      const ped = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.14, 0.75, 2, 0.03), m.anodizedSlate);
      ped.position.y = -0.18;
      p.part.scale.setScalar(p.scale);
      if (p.key === 'komunikasi') p.part.position.x = -0.25;
      if (p.key === 'etos') {
        p.part.rotation.x = -Math.PI / 2;
        p.part.position.y = 0.28;
      }
      if (p.key === 'post') p.part.position.y = 0.25;
      holder.add(ped, p.part);
      carousel.add(holder);
      return { ...p, holder };
    });

    let activeComp = 'rakit';
    let targetRotY = 0;

    return {
      enter() {
        director.setCameraView([0, 1.55, 4.15], [0, 0.05, 0], true);
      },
      resetCamera() {
        director.setCameraView([0, 1.55, 4.15], [0, 0.05, 0]);
      },
      setState(key, val) {
        if (key === 'comp') {
          activeComp = val;
          const found = pillars.find((p) => p.key === val);
          if (found) targetRotY = -found.angle;
        }
      },
      onSelect(id) {
        const found = pillars.find((p) => p.key === id);
        if (found) {
          activeComp = id;
          targetRotY = -found.angle;
          callbacks.onCompSelect?.(id);
        }
      },
      getInteractables() {
        return pillarNodes.map((n) => n.holder);
      },
      update(dt, elapsed, reduceMotion) {
        carousel.rotation.y = damp(carousel.rotation.y, targetRotY, 7, dt);
        if (!reduceMotion) {
          core.rotation.y += dt * 0.65;
          core.position.y = 0.15 + Math.sin(elapsed * 2.0) * 0.05;
        }
        pillarNodes.forEach((n) => {
          const isSel = n.key === activeComp;
          n.holder.position.y = damp(n.holder.position.y, isSel ? 0.18 : -0.05, 8, dt);
          const sc = damp(n.holder.scale.x, isSel ? 1.18 : 0.88, 8, dt);
          n.holder.scale.setScalar(sc);
        });
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 14: GRAND FINALE — COMPLETE ILLUMINATED PC SHOWCASE & PLAQUES
     ------------------------------------------------------------------------ */
  director.registerScene(14, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    // Circular studio presentation podium
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 0.22, 48), m.anodizedBlack);
    podium.position.y = -0.11;
    podium.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.025, 12, 64), m.ledCobalt);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.01;
    root.add(podium, rim);

    const showcase = new THREE.Group();
    root.add(showcase);

    const pcCase = buildPcCase({ width: 2.0, height: 3.3, depth: 3.3 });
    pcCase.group.position.set(0.32, 0, -0.2);
    showcase.add(pcCase.group);

    const moboWrap = new THREE.Group();
    moboWrap.position.set(pcCase.trayX - 0.14, 2.05, -0.1);
    moboWrap.rotation.order = 'YXZ';
    moboWrap.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
    moboWrap.scale.setScalar(0.72);
    pcCase.group.add(moboWrap);

    const mobo = buildMotherboard();
    moboWrap.add(mobo.group);

    const cooler = buildCpuCooler({ tower: true });
    cooler.group.position.copy(mobo.socketPos).add(new THREE.Vector3(0, 0.08, 0));
    moboWrap.add(cooler.group);

    const ram1 = buildRamStick({ accent: 'cobalt' });
    const ram2 = buildRamStick({ accent: 'cobalt' });
    ram1.position.copy(mobo.dimmPositions[1]);
    ram2.position.copy(mobo.dimmPositions[3]);
    moboWrap.add(ram1, ram2);

    const gpu = buildGpu({ tier: 'high' });
    gpu.group.position.set(-0.22, 0.46, 0.46);
    gpu.group.rotation.x = -Math.PI / 2;
    moboWrap.add(gpu.group);

    const psu = buildPsu();
    psu.group.position.set(-0.05, 0.1, -1.1);
    psu.group.scale.setScalar(0.86);
    pcCase.group.add(psu.group);

    // Flanking SMK MedikaCom & Nenet Computer Trophy Plaque beside PC
    const nenetTex = loadImageTexture('logo/logo%20nenet%20computer.jpeg');
    const plaqueGrp = new THREE.Group();
    plaqueGrp.position.set(-1.18, 0.62, 1.08);
    plaqueGrp.rotation.y = -0.62;
    const pBase = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.74, 0.07, 2, 0.02), m.anodizedSlate);
    const pNenet = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: nenetTex }));
    pNenet.position.set(0.28, 0, 0.04);
    const smkTex = loadImageTexture('logo/logo-smk.png.webp');
    const pSmk = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.5),
      new THREE.MeshBasicMaterial({ map: smkTex, transparent: true })
    );
    pSmk.position.set(-0.28, 0, 0.04);
    plaqueGrp.add(pBase, pNenet, pSmk);
    showcase.add(plaqueGrp);

    const airflow = new FlowStream(
      [
        [0.25, 1.5, 1.4],
        [0.25, 1.6, 0.0],
        [0.25, 2.3, -1.4],
      ],
      { count: 12, radius: 0.036, color: 0x6ee7b7, speed: 0.55 }
    );
    showcase.add(airflow.mesh);

    return {
      enter() {
        director.setCameraView([-3.95, 2.45, 4.35], [-0.1, 1.45, 0.1], true);
      },
      resetCamera() {
        director.setCameraView([-3.95, 2.45, 4.35], [-0.1, 1.45, 0.1]);
      },
      getInteractables() {
        return [];
      },
      update(dt, elapsed, reduceMotion) {
        if (!reduceMotion) {
          showcase.rotation.y = Math.sin(elapsed * 0.38) * 0.35;
          cooler.rotor.rotation.z -= dt * 8;
          pcCase.frontFans.forEach((f) => (f.rotor.rotation.z -= dt * 7));
          pcCase.rearFan.rotor.rotation.z -= dt * 7;
          gpu.rotors.forEach((r) => (r.rotation.z -= dt * 7));
          psu.rotor.rotation.z -= dt * 5;
        }
        airflow.update(dt, reduceMotion);
      },
    };
  });
}
