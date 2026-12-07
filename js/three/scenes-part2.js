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
  buildHdd,
  buildHyteY70Case,
  buildMonitor,
  buildMotherboard,
  buildNvmeSsd,
  buildPcCase,
  buildPsu,
  buildRamStick,
  buildTools,
} from './parts.js';
import { buildSelectionRing, clamp01, damp, easeOutCubic, FlowStream } from './anim.js';
import { loadImageTexture } from './textures.js';

export function registerPart2Scenes(director, callbacks = {}) {
  /* ------------------------------------------------------------------------
     SLIDE 5: SOP PERAKITAN 4 TAHAP (FULL ANIMATED 3D ASSEMBLY!)
     ------------------------------------------------------------------------ */
  director.registerScene(5, ({ scene, addAction }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    const bench = buildEsdWorkbench(7.2, 5.2);
    bench.position.y = -0.02;
    root.add(bench);

    // Stage 1 Platform: Motherboard retail cardboard box on left-front ESD mat
    const boxPad = new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.28, 3.1, 2, 0.03), m.cardboard);
    boxPad.position.set(-1.35, 0.14, 0.25);
    boxPad.castShadow = true;
    boxPad.receiveShadow = true;
    root.add(boxPad);

    // Core sub-assembly (Motherboard + CPU + RAM + NVMe + Cooler) that moves from box into case!
    const coreAssembly = new THREE.Group();
    const mobo = buildMotherboard();
    coreAssembly.add(mobo.group);

    const cpu = buildCpu('RYZEN');
    coreAssembly.add(cpu);

    const pasteBead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), m.thermalPaste);
    pasteBead.scale.set(1.2, 0.35, 1.2);
    pasteBead.position.set(-0.16, 0.17, -0.56);
    coreAssembly.add(pasteBead);

    const cooler = buildCpuCooler({ tower: true });
    coreAssembly.add(cooler.group);

    const ramA = buildRamStick({ accent: 'cobalt' });
    const ramB = buildRamStick({ accent: 'cobalt' });
    coreAssembly.add(ramA, ramB);

    const nvme = buildNvmeSsd();
    coreAssembly.add(nvme.group);

    root.add(coreAssembly);

    // Mid-Tower PC Case standing cleanly on right side of workbench
    const pcCase = buildPcCase({ width: 2.15, height: 3.65, depth: 3.65 });
    pcCase.group.position.set(1.35, 0.0, 0);
    root.add(pcCase.group);

    // PSU inside bottom shroud
    const psu = buildPsu();
    psu.group.scale.setScalar(0.88);
    pcCase.group.add(psu.group);

    // RTX GPU (installed in Stage 3 after cables!)
    const gpu = buildGpu({ tier: 'high' });
    gpu.group.scale.setScalar(0.82);
    gpu.group.rotation.set(0, -Math.PI / 2, 0);
    pcCase.group.add(gpu.group);

    // Braided Cables inside Case (24-pin, EPS CPU, PCIe GPU)
    const cable24 = buildCableTube(
      [
        [0.05, 0.65, 0.25],
        [0.58, 1.35, 0.48],
        [0.45, 2.0, 0.62],
        [0.24, 2.1, 0.6],
      ],
      0.044,
      'cobalt'
    );
    const cableEps = buildCableTube(
      [
        [0.35, 0.65, -0.8],
        [0.58, 2.5, -1.05],
        [0.24, 3.0, -0.92],
      ],
      0.036,
      'copper'
    );
    const cableGpu = buildCableTube(
      [
        [-0.1, 0.65, 0.35],
        [-0.45, 1.1, 0.72],
        [-0.24, 1.52, 0.68],
      ],
      0.038,
      'cobalt'
    );
    pcCase.group.add(cable24, cableEps, cableGpu);

    // Rear Cable Tray Tidy Bundles + Zip-Ties (visible in Stage 4 behind +X motherboard tray!)
    const rearCableBundle = buildCableTube(
      [
        [0.72, 0.65, -0.45],
        [0.72, 1.55, -0.2],
        [0.72, 2.45, -0.2],
        [0.68, 2.95, -0.75],
      ],
      0.055,
      'default'
    );
    pcCase.group.add(rearCableBundle);

    const cableTies = [];
    [1.15, 1.75, 2.35].forEach((ty) => {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 18), m.ledEmerald);
      tie.rotation.x = Math.PI / 2;
      tie.position.set(0.72, ty, -0.2);
      pcCase.group.add(tie);
      cableTies.push(tie);
    });

    // Tools for Stage 2 fastening & Stage 4 trimming
    const tools = buildTools();
    tools.screwdriver.scale.setScalar(0.75);
    tools.screwdriver.rotation.z = Math.PI * 0.42;
    pcCase.group.add(tools.screwdriver);

    tools.cutter.scale.setScalar(0.78);
    tools.cutter.rotation.y = -Math.PI * 0.5;
    pcCase.group.add(tools.cutter);

    // Airflow stream across GPU (Stage 3 & 4)
    const airflow = new FlowStream(
      [
        [1.2, 1.75, 1.55],
        [1.2, 1.7, 0.4],
        [1.2, 2.1, -0.5],
        [1.2, 2.75, -1.55],
      ],
      { count: 14, radius: 0.04, color: 0x60a5fa, speed: 0.65 }
    );
    root.add(airflow.mesh);

    let activeStage = 1;
    let stageClock = 0;
    let xrayMode = false;

    const stageCams = {
      1: { pos: [-1.35, 3.45, 3.75], look: [-1.35, 0.38, 0.25] },
      2: { pos: [-4.1, 2.65, 3.15], look: [1.1, 1.8, 0.0] },
      3: { pos: [-3.75, 2.25, 2.75], look: [1.25, 1.75, 0.05] },
      4: { pos: [5.45, 2.55, 1.75], look: [1.35, 1.75, -0.15] },
    };

    function applyXray(enabled) {
      xrayMode = enabled;
      pcCase.group.traverse((obj) => {
        if (obj.isMesh && obj !== pcCase.glassPanel && obj.material === m.anodizedBlack) {
          obj.material = enabled ? m.temperedGlass : m.anodizedBlack;
        }
      });
    }

    addAction('Putar Ulang Tahap', () => {
      stageClock = 0;
      const sc = stageCams[activeStage];
      director.setCameraView(sc.pos, sc.look);
    });

    addAction(
      'Mode X-Ray',
      (next) => {
        applyXray(next);
      },
      { toggle: true, active: false }
    );

    const interactables = [
      makeSelectableGroup(boxPad, '1', 'Tahap 1: Inti di Luar Casing'),
      makeSelectableGroup(pcCase.group, '2', 'Casing & Perakitan Internal'),
    ];

    return {
      allowBackOrbit: true,
      enter() {
        stageClock = 0;
        const sc = stageCams[activeStage];
        director.setCameraView(sc.pos, sc.look, true);
      },
      resetCamera() {
        const sc = stageCams[activeStage];
        director.setCameraView(sc.pos, sc.look);
      },
      setState(key, val) {
        if (key === 'stage') {
          activeStage = Number(val) || 1;
          stageClock = 0;
          const sc = stageCams[activeStage];
          director.setCameraView(sc.pos, sc.look);
        }
      },
      onSelect(id) {
        if (id === '1') callbacks.onStageSelect?.('1');
      },
      getInteractables() {
        return interactables;
      },
      update(dt, elapsed, reduceMotion) {
        stageClock = reduceMotion ? 10 : stageClock + dt;

        // 1. Core Sub-assembly placement (on box in Stage 1, inside case in Stages 2–4)
        if (activeStage === 1) {
          boxPad.visible = true;
          coreAssembly.position.set(-1.35, 0.28, 0.25);
          coreAssembly.rotation.set(0, 0, 0);
          coreAssembly.scale.setScalar(0.88);

          const tCpu = easeOutCubic(clamp01(stageClock / 0.8));
          cpu.position.set(-0.16, 0.095 + (1 - tCpu) * 0.75, -0.56);
          mobo.leverGroup.rotation.x = stageClock > 0.7 ? 0 : -0.8;

          const tRam = easeOutCubic(clamp01((stageClock - 0.75) / 0.7));
          ramA.position.set(mobo.dimmPositions[1].x, 0.12 + (1 - tRam) * 0.68, -0.56);
          ramB.position.set(mobo.dimmPositions[3].x, 0.12 + (1 - tRam) * 0.82, -0.56);

          const tNvme = easeOutCubic(clamp01((stageClock - 1.4) / 0.7));
          nvme.group.position.set(-0.48, 0.09 + (1 - tNvme) * 0.45, 0.18);
          nvme.group.rotation.z = (1 - tNvme) * 0.35;

          const tPaste = easeOutCubic(clamp01((stageClock - 2.0) / 0.3));
          pasteBead.visible = stageClock > 2.0 && stageClock < 2.7;
          pasteBead.scale.set(1.2 * tPaste, 0.35, 1.2 * tPaste);

          const tCooler = easeOutCubic(clamp01((stageClock - 2.3) / 0.8));
          cooler.group.position.set(-0.16, 0.17 + (1 - tCooler) * 1.1, -0.56);
        } else {
          boxPad.visible = false;
          // Core mounted vertically inside PC case tray (-X facing out toward glass)!
          const tMount = activeStage === 2 ? easeOutCubic(clamp01((stageClock - 0.7) / 1.1)) : 1;
          const targetX = pcCase.group.position.x + pcCase.trayX - 0.15;
          const startX = targetX - 1.45 * (1 - tMount);
          coreAssembly.position.set(startX, 2.25, -0.12);
          coreAssembly.rotation.order = 'YXZ';
          coreAssembly.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
          coreAssembly.scale.setScalar(0.76);

          cpu.position.set(-0.16, 0.095, -0.56);
          mobo.leverGroup.rotation.x = 0;
          ramA.position.set(mobo.dimmPositions[1].x, 0.12, -0.56);
          ramB.position.set(mobo.dimmPositions[3].x, 0.12, -0.56);
          nvme.group.position.set(-0.48, 0.09, 0.18);
          nvme.group.rotation.z = 0;
          pasteBead.visible = false;
          cooler.group.position.set(-0.16, 0.17, -0.56);
        }

        // 2. Standoffs & PSU (Stage 2+)
        const standPulse = activeStage === 2 && !reduceMotion ? 1 + Math.sin(elapsed * 8) * 0.25 : 1;
        pcCase.standoffs.forEach((so) => so.scale.setScalar(standPulse));

        if (activeStage === 1) {
          psu.group.visible = false;
          pcCase.ioShield.visible = false;
        } else if (activeStage === 2) {
          pcCase.ioShield.visible = stageClock > 0.25;
          psu.group.visible = true;
          const tPsu = easeOutCubic(clamp01((stageClock - 2.2) / 0.8));
          psu.group.position.set(0.05, 0.1, -1.15 - (1 - tPsu) * 1.1);
        } else {
          pcCase.ioShield.visible = true;
          psu.group.visible = true;
          psu.group.position.set(0.05, 0.1, -1.15);
        }

        // Screwdriver animation in Stage 2
        tools.screwdriver.visible = activeStage === 2 && stageClock > 1.7 && stageClock < 2.8;
        if (tools.screwdriver.visible) {
          tools.screwdriver.position.set(-0.45, 2.2 + Math.sin(stageClock * 12) * 0.04, 0.2);
        }

        // 3. Cables, Fans & GPU Last (Stage 3+)
        const showCables = activeStage >= 3;
        const tCab = activeStage === 3 ? easeOutCubic(clamp01(stageClock / 0.9)) : 1;
        cable24.visible = showCables;
        cableEps.visible = showCables;
        cable24.scale.setScalar(tCab);
        cableEps.scale.setScalar(tCab);

        if (activeStage >= 3) {
          gpu.group.visible = true;
          const tGpu = activeStage === 3 ? easeOutCubic(clamp01((stageClock - 1.45) / 0.95)) : 1;
          gpu.group.position.set(0.06 - (1 - tGpu) * 1.35, 1.72, -0.02);
          cableGpu.visible = activeStage === 4 || stageClock > 2.4;
        } else {
          gpu.group.visible = false;
          cableGpu.visible = false;
        }

        // 4. Rear Cable Ties & Cutter (Stage 4) + Glass Panel Close
        rearCableBundle.visible = activeStage === 4;
        cableTies.forEach((tie, i) => {
          tie.visible = activeStage === 4;
          if (activeStage === 4) {
            const tTie = easeOutCubic(clamp01((stageClock - i * 0.25) / 0.5));
            tie.scale.setScalar(1.4 - 0.4 * tTie);
          }
        });
        tools.cutter.visible = activeStage === 4 && stageClock > 0.9 && stageClock < 2.1;
        if (tools.cutter.visible) {
          tools.cutter.position.set(0.88, 1.5 + Math.sin(stageClock * 8) * 0.2, -0.2);
        }

        // Tempered glass panel slides open during assembly (1–3), closes cleanly at end of Stage 4
        const glassOpen = activeStage < 4 || stageClock < 2.2;
        pcCase.glassPanel.position.z = damp(pcCase.glassPanel.position.z, glassOpen ? 2.6 : 0, 6, dt);
        pcCase.glassPanel.material.opacity = damp(pcCase.glassPanel.material.opacity, glassOpen ? 0.08 : 0.24, 6, dt);

        // Fans & Airflow streams active in Stage 3 (after cable/GPU) and Stage 4!
        const fansSpinning = (activeStage === 3 && stageClock > 1.0) || activeStage === 4;
        airflow.setVisible(activeStage >= 3 && stageClock > 2.2);
        airflow.update(dt, reduceMotion);

        if (!reduceMotion && fansSpinning) {
          cooler.rotor.rotation.z -= dt * 8;
          pcCase.frontFans.forEach((f) => (f.rotor.rotation.z -= dt * 7));
          pcCase.rearFan.rotor.rotation.z -= dt * 7;
          gpu.rotors.forEach((r) => (r.rotation.z -= dt * 6));
          psu.rotor.rotation.z -= dt * 5;
        }
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 6: LIVE POST & BIOS DIAGNOSTIC SIMULATOR
     ------------------------------------------------------------------------ */
  director.registerScene(6, ({ scene }) => {
    const root = new THREE.Group();
    scene.add(root);

    const bench = buildEsdWorkbench(7.2, 4.6);
    bench.position.y = -0.02;
    root.add(bench);

    // Open-View Diagnostic PC Rig angled cleanly toward camera on Left
    const pcCase = buildPcCase({ width: 1.9, height: 3.2, depth: 3.1 });
    pcCase.group.position.set(-1.35, 0, 0.15);
    pcCase.group.rotation.y = 0.48;
    pcCase.glassPanel.visible = false; // Open bench access for testing!
    root.add(pcCase.group);

    const moboWrap = new THREE.Group();
    moboWrap.position.set(pcCase.trayX - 0.14, 1.95, -0.05);
    moboWrap.rotation.order = 'YXZ';
    moboWrap.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
    moboWrap.scale.setScalar(0.72);
    pcCase.group.add(moboWrap);

    const mobo = buildMotherboard();
    moboWrap.add(mobo.group);

    const cpu = buildCpu('RYZEN');
    cpu.position.copy(mobo.socketPos);
    moboWrap.add(cpu);

    const cooler = buildCpuCooler({ tower: false });
    cooler.group.position.copy(mobo.socketPos).add(new THREE.Vector3(0, 0.08, 0));
    moboWrap.add(cooler.group);

    const ramA = buildRamStick({ accent: 'cobalt' });
    const ramB = buildRamStick({ accent: 'cobalt' });
    ramA.position.copy(mobo.dimmPositions[1]);
    ramB.position.copy(mobo.dimmPositions[3]);
    moboWrap.add(ramA, ramB);

    const nvme = buildNvmeSsd();
    nvme.group.position.set(-0.48, 0.09, 0.18);
    moboWrap.add(nvme.group);

    const gpu = buildGpu({ tier: 'mid' });
    gpu.group.position.set(-0.22, 0.46, 0.46);
    gpu.group.rotation.x = -Math.PI / 2;
    moboWrap.add(gpu.group);

    // Detachable 8-pin EPS CPU connector plug
    const epsPlug = new THREE.Mesh(
      new RoundedBoxGeometry(0.32, 0.18, 0.2, 2, 0.02),
      getSharedMaterials().ledCopper
    );
    epsPlug.position.copy(mobo.epsHeaderPos).add(new THREE.Vector3(0, 0.14, 0));
    moboWrap.add(epsPlug);

    // 3D Live UEFI/BIOS Monitor on Right!
    const monitor = buildMonitor();
    monitor.group.position.set(1.55, 0.0, 0.2);
    monitor.group.rotation.y = -0.26;
    monitor.group.scale.setScalar(1.12);
    root.add(monitor.group);

    // DisplayPort Signal Stream from PC GPU -> Monitor
    const dpStream = new FlowStream(
      [
        [-1.35, 1.75, -1.45],
        [0.0, 0.65, -1.2],
        [1.4, 0.95, 0.1],
      ],
      { count: 10, radius: 0.036, color: 0x6ee7b7, speed: 0.7 }
    );
    root.add(dpStream.mesh);

    let postCase = 'ok';
    let fanVelocity = 9.0;

    function applyLeds() {
      if (postCase === 'ok') {
        mobo.setDebugLed('cpu', 'ok');
        mobo.setDebugLed('dram', 'ok');
        mobo.setDebugLed('vga', 'ok');
        mobo.setDebugLed('boot', 'ok');
      } else if (postCase === 'ram') {
        mobo.setDebugLed('cpu', 'ok');
        mobo.setDebugLed('dram', 'fault');
        mobo.setDebugLed('vga', 'fault');
        mobo.setDebugLed('boot', 'off');
      } else if (postCase === 'cpu') {
        mobo.setDebugLed('cpu', 'fault');
        mobo.setDebugLed('dram', 'off');
        mobo.setDebugLed('vga', 'off');
        mobo.setDebugLed('boot', 'off');
      } else {
        mobo.setDebugLed('cpu', 'ok');
        mobo.setDebugLed('dram', 'ok');
        mobo.setDebugLed('vga', 'ok');
        mobo.setDebugLed('boot', 'warn');
      }
    }
    applyLeds();

    return {
      enter() {
        director.setCameraView([-2.45, 2.35, 5.25], [0.05, 1.32, 0.05], true);
      },
      resetCamera() {
        director.setCameraView([-2.45, 2.35, 5.25], [0.05, 1.32, 0.05]);
      },
      setState(key, val) {
        if (key === 'postCase') {
          postCase = val;
          monitor.updateScreen(val);
          applyLeds();
          if (val === 'ram') {
            director.setCameraView([-2.85, 2.35, 3.65], [-1.05, 2.0, 0.15]);
          } else if (val === 'cpu') {
            director.setCameraView([-3.1, 2.8, 3.25], [-1.25, 2.35, -0.25]);
          } else {
            director.setCameraView([-2.45, 2.35, 5.25], [0.05, 1.32, 0.05]);
          }
        }
      },
      getInteractables() {
        return [
          makeSelectableGroup(ramB, 'ram', 'Slot RAM Dual-Channel'),
          makeSelectableGroup(epsPlug, 'cpu', 'Konektor Daya EPS 8-Pin'),
          makeSelectableGroup(nvme.group, 'boot', 'SSD M.2 NVMe'),
        ];
      },
      onSelect(id) {
        callbacks.onPostSelect?.(id);
      },
      update(dt, elapsed, reduceMotion) {
        // Fault animations:
        // RAM unseated slightly in 'ram' mode
        const ramFault = postCase === 'ram';
        ramB.position.y = damp(ramB.position.y, mobo.dimmPositions[3].y + (ramFault ? 0.14 : 0), 9, dt);
        ramB.rotation.x = damp(ramB.rotation.x, ramFault ? 0.14 : 0, 9, dt);

        // CPU EPS power plug detached in 'cpu' mode
        const cpuFault = postCase === 'cpu';
        epsPlug.position.y = damp(epsPlug.position.y, mobo.epsHeaderPos.y + (cpuFault ? 0.34 : 0.14), 9, dt);
        epsPlug.rotation.z = damp(epsPlug.rotation.z, cpuFault ? 0.25 : 0, 9, dt);

        // NVMe lifts slightly in 'boot' mode
        const bootFault = postCase === 'boot';
        nvme.group.rotation.z = damp(nvme.group.rotation.z, bootFault ? 0.28 : 0, 9, dt);

        // Fan inertia deceleration on power fault!
        const targetVel = cpuFault ? 0 : 9.0;
        fanVelocity = damp(fanVelocity, targetVel, cpuFault ? 2.5 : 5.0, dt);

        if (!reduceMotion && fanVelocity > 0.02) {
          cooler.rotor.rotation.z -= dt * fanVelocity;
          pcCase.frontFans.forEach((f) => (f.rotor.rotation.z -= dt * fanVelocity * 0.85));
          pcCase.rearFan.rotor.rotation.z -= dt * fanVelocity * 0.85;
          gpu.rotors.forEach((r) => (r.rotation.z -= dt * fanVelocity * 0.75));
        }

        // DisplayPort signal visibility
        dpStream.setVisible(postCase === 'ok' || postCase === 'boot');
        dpStream.setColor(postCase === 'ok' ? 0x6ee7b7 : 0xfcd34d);
        dpStream.update(dt, reduceMotion);

        // Blinking fault Debug LEDs
        if (!reduceMotion) {
          const pulse = 1.4 + Math.sin(elapsed * 8) * 1.1;
          if (postCase === 'ram') mobo.debugLeds.dram.material.emissiveIntensity = pulse;
          if (postCase === 'cpu') mobo.debugLeds.cpu.material.emissiveIntensity = pulse;
          if (postCase === 'boot') mobo.debugLeds.boot.material.emissiveIntensity = pulse;
        }
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 7: KONSULTASI & EDUKASI 3D (NVMe vs HDD RACE / PSU / UPGRADE)
     ------------------------------------------------------------------------ */
  director.registerScene(7, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    const bench = buildEsdWorkbench(6.0, 3.8);
    bench.position.y = -0.1;
    root.add(bench);

    // Mode 1: NVMe vs Mechanical HDD Race!
    const nvmeRaceGroup = new THREE.Group();
    const nvmeObj = buildNvmeSsd();
    nvmeObj.group.scale.setScalar(1.9);
    nvmeObj.group.position.set(-1.6, 0.16, -0.75);
    nvmeRaceGroup.add(nvmeObj.group);

    const hdd = buildHdd();
    hdd.group.position.set(-1.05, 0.0, 0.65);
    hdd.group.rotation.y = Math.PI / 2;
    nvmeRaceGroup.add(hdd.group);

    // 3D Data race progress lanes
    const nvmeFill = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.12, 0.24, 2, 0.02), m.ledEmerald);
    nvmeFill.position.set(1.15, 0.14, -0.75);
    const hddFill = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.12, 0.24, 2, 0.02), m.ledCopper);
    hddFill.position.set(1.15, 0.14, 0.65);

    const nvmePacket = new FlowStream(
      [
        [-0.25, 0.24, -0.75],
        [2.35, 0.24, -0.75],
      ],
      { count: 10, radius: 0.04, color: 0x6ee7b7, speed: 1.4 }
    );
    const hddPacket = new FlowStream(
      [
        [-0.25, 0.24, 0.65],
        [2.35, 0.24, 0.65],
      ],
      { count: 4, radius: 0.036, color: 0xfcd34d, speed: 0.32 }
    );
    nvmeRaceGroup.add(nvmeFill, hddFill, nvmePacket.mesh, hddPacket.mesh);
    root.add(nvmeRaceGroup);

    // Mode 2: PSU Safety Headroom Demo
    const psuGroup = new THREE.Group();
    psuGroup.visible = false;
    const psu = buildPsu();
    psu.group.position.set(-1.3, 0, 0);
    psu.group.scale.setScalar(1.15);
    const gpuLoad = buildGpu({ tier: 'mid' });
    gpuLoad.group.position.set(1.15, 0.45, 0);
    gpuLoad.group.rotation.x = -Math.PI / 2;
    gpuLoad.group.scale.setScalar(0.92);
    const pwrFlow = new FlowStream(
      [
        [-0.65, 0.35, 0.25],
        [0.15, 0.65, 0.25],
        [1.15, 0.72, 0.1],
      ],
      { count: 12, radius: 0.04, color: 0x6ee7b7, speed: 0.65 }
    );
    psuGroup.add(psu.group, gpuLoad.group, pwrFlow.mesh);
    root.add(psuGroup);

    // Mode 3: Motherboard Upgrade Path (Slot B2 + M.2 #2)
    const upgradeGroup = new THREE.Group();
    upgradeGroup.visible = false;
    const upMobo = buildMotherboard();
    upMobo.group.scale.setScalar(1.0);
    upgradeGroup.add(upMobo.group);

    const ramFilled = buildRamStick({ accent: 'cobalt' });
    ramFilled.position.copy(upMobo.dimmPositions[1]);
    const ramUpgrade = buildRamStick({ accent: 'copper' });
    ramUpgrade.position.copy(upMobo.dimmPositions[3]);
    const m2Filled = buildNvmeSsd();
    m2Filled.group.position.set(-0.48, 0.09, 0.18);
    upgradeGroup.add(ramFilled, ramUpgrade, m2Filled.group);
    root.add(upgradeGroup);

    let eduMode = 'nvme';
    let raceProgressNvme = 0.2;
    let raceProgressHdd = 0.2;
    let racing = false;
    let raceTimer = 0;

    return {
      enter() {
        director.setCameraView([0.35, 2.65, 4.15], [0.1, 0.25, 0], true);
      },
      resetCamera() {
        director.setCameraView([0.35, 2.65, 4.15], [0.1, 0.25, 0]);
      },
      setState(key, val) {
        if (key === 'edu') {
          eduMode = val;
          nvmeRaceGroup.visible = val === 'nvme';
          psuGroup.visible = val === 'psu';
          upgradeGroup.visible = val === 'upgrade';
          if (val === 'upgrade') {
            director.setCameraView([1.8, 2.1, 2.5], [0.25, 0.2, -0.25]);
          } else {
            director.setCameraView([0.35, 2.65, 4.15], [0.1, 0.25, 0]);
          }
        } else if (key === 'race') {
          racing = true;
          raceTimer = 0;
          raceProgressNvme = 0.02;
          raceProgressHdd = 0.02;
        }
      },
      getInteractables() {
        return [];
      },
      update(dt, elapsed, reduceMotion) {
        if (eduMode === 'nvme') {
          if (racing) {
            raceTimer += dt;
            raceProgressNvme = clamp01(raceTimer / 0.42);
            raceProgressHdd = clamp01(raceTimer / 2.1);
            if (raceTimer > 2.2) racing = false;
          } else {
            raceProgressNvme = damp(raceProgressNvme, 1.0, 4, dt);
            raceProgressHdd = damp(raceProgressHdd, 1.0, 1.8, dt);
          }

          nvmeFill.scale.x = Math.max(0.04, raceProgressNvme);
          nvmeFill.position.x = -0.05 + raceProgressNvme * 1.2;

          hddFill.scale.x = Math.max(0.04, raceProgressHdd);
          hddFill.position.x = -0.05 + raceProgressHdd * 1.2;

          if (!reduceMotion) {
            hdd.platter.rotation.y += dt * 11;
            hdd.armPivot.rotation.y = Math.sin(elapsed * 9) * 0.22;
          }
          nvmePacket.update(dt, reduceMotion);
          hddPacket.update(dt, reduceMotion);
        } else if (eduMode === 'psu') {
          if (!reduceMotion) {
            psu.rotor.rotation.z -= dt * 6;
            gpuLoad.rotors.forEach((r) => (r.rotation.z -= dt * 7));
          }
          pwrFlow.update(dt, reduceMotion);
        } else if (eduMode === 'upgrade') {
          if (!reduceMotion) {
            ramUpgrade.position.y = upMobo.dimmPositions[3].y + 0.18 + Math.sin(elapsed * 2.4) * 0.14;
          }
        }
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 8: DUAL PC SHOWCASE @abahicanreal2 (2-PC SPOTLIGHT TURNTABLE)
     ------------------------------------------------------------------------ */
  director.registerScene(8, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);
    scene.environmentIntensity = 0.78;

    // Circular exhibition stage floor
    const stageFloor = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.6, 0.16, 48), m.anodizedBlack);
    stageFloor.position.y = -0.08;
    stageFloor.receiveShadow = true;
    root.add(stageFloor);

    const orbitTrack = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.018, 10, 64), m.anodizedSlate);
    orbitTrack.rotation.x = Math.PI / 2;
    orbitTrack.position.y = 0.01;
    root.add(orbitTrack);

    // Front spotlight halo ring + illuminated floor pool at z = +1.8
    const spotlightRing = buildSelectionRing(1.42, 0x60a5fa);
    spotlightRing.position.set(0, 0.025, 1.8);
    root.add(spotlightRing);

    const spotlightPoolMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const spotlightPool = new THREE.Mesh(new THREE.CircleGeometry(1.38, 48), spotlightPoolMat);
    spotlightPool.rotation.x = -Math.PI / 2;
    spotlightPool.position.set(0, 0.014, 1.8);
    root.add(spotlightPool);

    // Overhead studio SpotLight + soft volumetric beam illuminating the active foreground PC
    const spotLight = new THREE.SpotLight(0xf8fafc, 32, 16, Math.PI / 5, 0.68, 1.25);
    spotLight.position.set(-0.6, 6.2, 2.8);
    spotLight.target.position.set(0, 1.0, 1.8);
    root.add(spotLight, spotLight.target);

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.045,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const spotBeam = new THREE.Mesh(new THREE.ConeGeometry(1.48, 4.6, 36, 1, true), beamMat);
    spotBeam.position.set(0, 2.35, 1.8);
    root.add(spotBeam);

    const carousel = new THREE.Group();
    root.add(carousel);

    // 1. PC UTAMA (Pribadi) — Pitch-Black HYTE Y70 + Ryzen 7 7800X3D + RTX 5070 12GB + 2x HDD + Paradox 1000W Gold
    const utamaHolder = makeSelectableGroup(new THREE.Group(), 'utama', 'PC 1 · Utama (Hyte Y70 Hitam)');
    utamaHolder.position.set(0, 0, 1.8);
    utamaHolder.rotation.y = -0.08;
    carousel.add(utamaHolder);

    const utamaPedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.34, 0.1, 40), m.anodizedSlate);
    utamaPedestal.position.y = 0.05;
    utamaPedestal.receiveShadow = true;
    utamaHolder.add(utamaPedestal);

    const hyte = buildHyteY70Case({ width: 2.55, height: 3.4, depth: 3.7 });
    hyte.group.scale.setScalar(0.62);
    hyte.group.position.y = 0.1;
    utamaHolder.add(hyte.group);

    const utamaMoboWrap = new THREE.Group();
    utamaMoboWrap.position.set(hyte.trayX - 0.16, 2.15, -0.35);
    utamaMoboWrap.rotation.order = 'YXZ';
    utamaMoboWrap.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
    utamaMoboWrap.scale.setScalar(0.74);
    hyte.group.add(utamaMoboWrap);

    const utamaMobo = buildMotherboard();
    utamaMoboWrap.add(utamaMobo.group);

    const cpu7800 = buildCpu('RYZEN');
    cpu7800.position.copy(utamaMobo.socketPos);
    utamaMoboWrap.add(cpu7800);

    const utamaCooler = buildCpuCooler({ tower: true });
    utamaCooler.group.position.copy(utamaMobo.socketPos).add(new THREE.Vector3(0, 0.08, 0));
    utamaMoboWrap.add(utamaCooler.group);

    const ddr5A = buildRamStick({ accent: 'copper' });
    const ddr5B = buildRamStick({ accent: 'copper' });
    ddr5A.position.copy(utamaMobo.dimmPositions[1]);
    ddr5B.position.copy(utamaMobo.dimmPositions[3]);
    utamaMoboWrap.add(ddr5A, ddr5B);

    const nvmeUtama = buildNvmeSsd();
    nvmeUtama.group.position.set(-0.48, 0.09, 0.18);
    utamaMoboWrap.add(nvmeUtama.group);

    // Vertically mounted RTX 5070 12GB on the signature HYTE riser shelf (length along Z, fans facing -X glass, top badge up +Y)
    const rtx5070 = buildGpu({ tier: 'high', accent: 'cobalt' });
    rtx5070.group.scale.setScalar(0.86);
    rtx5070.group.position.set(-0.47, 1.32, -1.01);
    const vertGpuBasis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 1, 0)
    );
    rtx5070.group.quaternion.setFromRotationMatrix(vertGpuBasis);
    hyte.group.add(rtx5070.group);

    // Rear dual-chamber: Paradox 1000W 80+ Gold PSU + 2x 500GB HDD
    const psu1000 = buildPsu({ accent: 'copper' });
    psu1000.group.scale.setScalar(0.76);
    psu1000.group.position.set(0.74, 0.36, -0.95);
    psu1000.group.rotation.y = Math.PI / 2;
    hyte.group.add(psu1000.group);

    const hdd1 = buildHdd();
    hdd1.group.scale.setScalar(0.55);
    hdd1.group.position.set(0.74, 1.38, -0.78);
    hdd1.group.rotation.z = Math.PI / 2;
    const hdd2 = buildHdd();
    hdd2.group.scale.setScalar(0.55);
    hdd2.group.position.set(0.74, 1.38, -1.25);
    hdd2.group.rotation.z = Math.PI / 2;
    hyte.group.add(hdd1.group, hdd2.group);

    // Ensure newly added internal meshes inherit selectable IDs
    makeSelectableGroup(utamaHolder, 'utama', 'PC 1 · Utama (Hyte Y70 Hitam)');

    // 2. PC KARYAWAN — Standard Mid-Tower + Ryzen 5 5600 + RTX 5060 Ti 16GB + HDD 500GB + Paradox 750W Bronze
    const karyawanHolder = makeSelectableGroup(new THREE.Group(), 'karyawan', 'PC 2 · Karyawan (Editing Premiere)');
    karyawanHolder.position.set(0, 0, -1.8);
    karyawanHolder.rotation.y = Math.PI - 0.08;
    carousel.add(karyawanHolder);

    const karyawanPedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.3, 0.1, 40), m.anodizedSlate);
    karyawanPedestal.position.y = 0.05;
    karyawanPedestal.receiveShadow = true;
    karyawanHolder.add(karyawanPedestal);

    const stdCase = buildPcCase({ width: 2.05, height: 3.45, depth: 3.55 });
    stdCase.glassPanel.material.opacity = 0.16;
    stdCase.group.scale.setScalar(0.62);
    stdCase.group.position.y = 0.1;
    karyawanHolder.add(stdCase.group);

    const karMoboWrap = new THREE.Group();
    karMoboWrap.position.set(stdCase.trayX - 0.14, 2.15, -0.1);
    karMoboWrap.rotation.order = 'YXZ';
    karMoboWrap.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
    karMoboWrap.scale.setScalar(0.74);
    stdCase.group.add(karMoboWrap);

    const karMobo = buildMotherboard();
    karMoboWrap.add(karMobo.group);

    const cpu5600 = buildCpu('RYZEN');
    cpu5600.position.copy(karMobo.socketPos);
    karMoboWrap.add(cpu5600);

    const karCooler = buildCpuCooler({ tower: false });
    karCooler.group.position.copy(karMobo.socketPos).add(new THREE.Vector3(0, 0.08, 0));
    karMoboWrap.add(karCooler.group);

    const ddr4A = buildRamStick({ accent: 'cobalt' });
    const ddr4B = buildRamStick({ accent: 'cobalt' });
    ddr4A.position.copy(karMobo.dimmPositions[1]);
    ddr4B.position.copy(karMobo.dimmPositions[3]);
    karMoboWrap.add(ddr4A, ddr4B);

    const nvmeKar = buildNvmeSsd();
    nvmeKar.group.position.set(-0.48, 0.09, 0.18);
    karMoboWrap.add(nvmeKar.group);

    // Horizontal RTX 5060 Ti 16GB (emerald accent to distinguish 16GB VRAM workstation build)
    const rtx5060ti = buildGpu({ tier: 'mid', accent: 'emerald' });
    rtx5060ti.group.position.set(-0.22, 0.46, 0.46);
    rtx5060ti.group.rotation.x = -Math.PI / 2;
    karMoboWrap.add(rtx5060ti.group);

    const hdd500 = buildHdd();
    hdd500.group.scale.setScalar(0.55);
    hdd500.group.position.set(0.05, 0.9, 0.95);
    stdCase.group.add(hdd500.group);

    const psu750 = buildPsu({ accent: 'cobalt' });
    psu750.group.scale.setScalar(0.84);
    psu750.group.position.set(-0.05, 0.1, -1.12);
    stdCase.group.add(psu750.group);

    makeSelectableGroup(karyawanHolder, 'karyawan', 'PC 2 · Karyawan (Editing Premiere)');

    let activePc = 'utama';
    let targetRotY = 0;

    const defaultCam = { pos: [-3.05, 2.95, 5.45], look: [-0.15, 1.08, 0.05] };

    function syncAccentColors() {
      const isUtama = activePc === 'utama';
      const ringCol = isUtama ? 0x60a5fa : 0x6ee7b7;
      spotlightRing.material.color.setHex(ringCol);
      spotlightPoolMat.color.setHex(isUtama ? 0x3b82f6 : 0x10b981);
      beamMat.color.setHex(ringCol);
      spotLight.color.setHex(isUtama ? 0xf8fafc : 0xecfdf5);
    }
    syncAccentColors();

    return {
      allowBackOrbit: true,
      enter() {
        director.setCameraView(defaultCam.pos, defaultCam.look, true);
      },
      resetCamera() {
        director.setCameraView(defaultCam.pos, defaultCam.look);
      },
      setState(key, val) {
        if (key === 'pc' && (val === 'utama' || val === 'karyawan')) {
          if (val !== activePc) {
            targetRotY += Math.PI;
            activePc = val;
          }
          syncAccentColors();
        }
      },
      onSelect(id) {
        if (id === 'utama' || id === 'karyawan') {
          if (id !== activePc) {
            targetRotY += Math.PI;
            activePc = id;
          }
          syncAccentColors();
          callbacks.onIcanPcSelect?.(id);
        }
      },
      getInteractables() {
        return [utamaHolder, karyawanHolder];
      },
      update(dt, elapsed, reduceMotion, hoveredId) {
        carousel.rotation.y = reduceMotion
          ? targetRotY
          : damp(carousel.rotation.y, targetRotY, 6.2, dt);

        const isUtama = activePc === 'utama';
        const utScaleTarget = isUtama ? 1.12 : hoveredId === 'utama' ? 0.87 : 0.8;
        const karScaleTarget = !isUtama ? 1.12 : hoveredId === 'karyawan' ? 0.87 : 0.8;

        const utScale = reduceMotion ? utScaleTarget : damp(utamaHolder.scale.x, utScaleTarget, 7, dt);
        const karScale = reduceMotion ? karScaleTarget : damp(karyawanHolder.scale.x, karScaleTarget, 7, dt);
        utamaHolder.scale.setScalar(utScale);
        karyawanHolder.scale.setScalar(karScale);

        const utYTarget = isUtama ? 0.12 : hoveredId === 'utama' ? 0.04 : -0.02;
        const karYTarget = !isUtama ? 0.12 : hoveredId === 'karyawan' ? 0.04 : -0.02;
        utamaHolder.position.y = reduceMotion ? utYTarget : damp(utamaHolder.position.y, utYTarget, 7, dt);
        karyawanHolder.position.y = reduceMotion ? karYTarget : damp(karyawanHolder.position.y, karYTarget, 7, dt);

        if (!reduceMotion) {
          const utamaSpeed = isUtama ? 8.5 : 2.2;
          const karSpeed = !isUtama ? 8.5 : 2.2;

          utamaCooler.rotor.rotation.z -= dt * utamaSpeed;
          hyte.sideFans.forEach((f) => (f.rotor.rotation.z -= dt * utamaSpeed * 0.85));
          hyte.rearFan.rotor.rotation.z -= dt * utamaSpeed * 0.85;
          rtx5070.rotors.forEach((r) => (r.rotation.z -= dt * utamaSpeed * 0.8));
          psu1000.rotor.rotation.z -= dt * utamaSpeed * 0.55;

          karCooler.rotor.rotation.z -= dt * karSpeed;
          stdCase.frontFans.forEach((f) => (f.rotor.rotation.z -= dt * karSpeed * 0.85));
          stdCase.rearFan.rotor.rotation.z -= dt * karSpeed * 0.85;
          rtx5060ti.rotors.forEach((r) => (r.rotation.z -= dt * karSpeed * 0.8));
          psu750.rotor.rotation.z -= dt * karSpeed * 0.55;

          // Subtle showcase turntable sway on the foreground spotlight PC
          utamaHolder.rotation.y = damp(
            utamaHolder.rotation.y,
            -0.08 + (isUtama ? Math.sin(elapsed * 0.55) * 0.12 : 0),
            5,
            dt
          );
          karyawanHolder.rotation.y = damp(
            karyawanHolder.rotation.y,
            Math.PI - 0.08 + (!isUtama ? Math.sin(elapsed * 0.55) * 0.12 : 0),
            5,
            dt
          );
          spotlightRing.scale.setScalar(1 + Math.sin(elapsed * 2.4) * 0.018);
        }
      },
    };
  });

  /* ------------------------------------------------------------------------
     SLIDE 9: GALERI DOKUMENTASI LAPANGAN — 3D CURVED PHOTO WALL
     ------------------------------------------------------------------------ */
  director.registerScene(9, ({ scene }) => {
    const m = getSharedMaterials();
    const root = new THREE.Group();
    scene.add(root);

    // Reflective exhibition stage floor
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.4, 0.14, 48), m.anodizedBlack);
    floor.position.y = -0.95;
    floor.receiveShadow = true;
    root.add(floor);

    const photos = [
      { idx: 0, cat: 'rakit', src: 'img/foto%20ber4%20%232.jpeg', title: 'Perakitan Motherboard' },
      { idx: 1, cat: 'rakit', src: 'img/foto%20ber3%20%231.jpeg', title: 'Rakit di Gudang Cisaranten' },
      { idx: 2, cat: 'rakit', src: 'img/foto%20mobo%20%231.jpeg', title: 'Persiapan Mobo & CPU' },
      { idx: 3, cat: 'toko', src: 'img/foto%20bersama%20abah%20Ican.jpeg', title: 'Klien @abahicanreal2' },
      { idx: 4, cat: 'toko', src: 'img/foto%20ber2%20di%20toko%20%231.jpeg', title: 'Jaga Toko BTM Mall' },
      { idx: 5, cat: 'tim', src: 'img/foto%20ber4%20%231.jpeg', title: 'Pengecekan Stok Baru' },
      { idx: 6, cat: 'rakit', src: 'img/memegang%20RTX%2030%20Series.jpeg', title: 'Unit VGA RTX 30 Series' },
      { idx: 7, cat: 'tim', src: 'img/foto%20ber4%20%233.jpeg', title: 'Kebersamaan Tim PKL' },
    ];

    const carousel = new THREE.Group();
    root.add(carousel);

    const frames = photos.map((p) => {
      const holder = makeSelectableGroup(new THREE.Group(), `photo_${p.idx}`, `Klik Perbesar: ${p.title}`);
      const bezel = new THREE.Mesh(new RoundedBoxGeometry(1.56, 1.24, 0.08, 2, 0.025), m.anodizedSlate);
      const tex = loadImageTexture(p.src);
      const pic = new THREE.Mesh(
        new THREE.PlaneGeometry(1.42, 1.08),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      pic.position.z = 0.044;
      holder.add(bezel, pic);
      carousel.add(holder);
      return { ...p, holder };
    });

    let activeFilter = 'all';

    function layoutArc() {
      const visible = frames.filter((f) => activeFilter === 'all' || f.cat === activeFilter);
      frames.forEach((f) => {
        const idx = visible.indexOf(f);
        f.holder.visible = idx !== -1;
        if (idx !== -1) {
          const span = Math.min(Math.PI * 0.92, (visible.length - 1) * 0.36);
          const angle = visible.length === 1 ? 0 : -span / 2 + (idx / (visible.length - 1)) * span;
          const radius = 4.35;
          f.targetPos = new THREE.Vector3(Math.sin(angle) * radius, 0.15, -Math.cos(angle) * radius + 2.35);
          f.targetRotY = -angle;
        }
      });
    }
    layoutArc();

    return {
      enter() {
        director.setCameraView([0, 0.72, 4.35], [0, 0.15, -0.65], true);
      },
      resetCamera() {
        director.setCameraView([0, 0.72, 4.35], [0, 0.15, -0.65]);
      },
      setState(key, val) {
        if (key === 'filter') {
          activeFilter = val;
          layoutArc();
        }
      },
      onSelect(id) {
        if (id.startsWith('photo_')) {
          const idx = Number(id.replace('photo_', ''));
          callbacks.onGalleryPhotoClick?.(idx);
        }
      },
      getInteractables() {
        return frames.filter((f) => f.holder.visible).map((f) => f.holder);
      },
      update(dt, elapsed, reduceMotion, hoveredId) {
        frames.forEach((f, i) => {
          if (!f.holder.visible || !f.targetPos) return;
          const isHov = hoveredId === `photo_${f.idx}`;
          const hoverBob = reduceMotion ? 0 : Math.sin(elapsed * 1.8 + i) * 0.03;
          f.holder.position.x = damp(f.holder.position.x, f.targetPos.x, 8, dt);
          f.holder.position.y = damp(f.holder.position.y, f.targetPos.y + (isHov ? 0.16 : 0) + hoverBob, 8, dt);
          f.holder.position.z = damp(f.holder.position.z, f.targetPos.z + (isHov ? 0.25 : 0), 8, dt);
          f.holder.rotation.y = damp(f.holder.rotation.y, f.targetRotY, 8, dt);
          const s = damp(f.holder.scale.x, isHov ? 1.08 : 1.0, 9, dt);
          f.holder.scale.setScalar(s);
        });
      },
    };
  });
}
