import * as THREE from 'three';

const cache = new Map();

function getCached(key, factory) {
  if (cache.has(key)) return cache.get(key);
  const val = factory();
  cache.set(key, val);
  return val;
}

/**
 * Procedural Motherboard PCB texture pair (albedo + subtle roughness/bump map).
 * Includes authentic copper traces, solder pads, SMD dots, and silkscreen markings.
 */
export function getPcbTextures() {
  return getCached('pcb', () => {
    const size = 1024;
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const ctx = colorCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext('2d');

    // Deep obsidian-slate solder mask base
    ctx.fillStyle = '#0e1624';
    ctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#606060';
    bctx.fillRect(0, 0, size, size);

    // Subtle fiberglass weave micro-grid
    ctx.strokeStyle = 'rgba(30, 46, 72, 0.25)';
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    // Copper PCB trace buses (cobalt/copper-tinted dark traces)
    const drawBus = (points, count, spacing, color, bumpVal) => {
      for (let idx = 0; idx < count; idx++) {
        const offset = (idx - (count - 1) / 2) * spacing;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        points.forEach(([x, y], pIdx) => {
          if (pIdx === 0) ctx.moveTo(x + offset, y + offset * 0.5);
          else ctx.lineTo(x + offset, y + offset * 0.5);
        });
        ctx.stroke();

        bctx.strokeStyle = bumpVal;
        bctx.lineWidth = 2.6;
        bctx.beginPath();
        points.forEach(([x, y], pIdx) => {
          if (pIdx === 0) bctx.moveTo(x + offset, y + offset * 0.5);
          else bctx.lineTo(x + offset, y + offset * 0.5);
        });
        bctx.stroke();
      }
    };

    // CPU -> RAM buses
    drawBus(
      [
        [490, 310],
        [560, 310],
        [610, 270],
        [690, 270],
      ],
      10,
      9,
      'rgba(46, 98, 178, 0.55)',
      '#a8a8a8'
    );

    // CPU -> PCIe x16 buses
    drawBus(
      [
        [360, 420],
        [360, 560],
        [430, 620],
        [430, 710],
      ],
      12,
      8,
      'rgba(58, 120, 210, 0.45)',
      '#a0a0a0'
    );

    // Chipset -> SATA/Front Panel traces
    drawBus(
      [
        [660, 680],
        [760, 680],
        [840, 740],
        [920, 740],
      ],
      8,
      10,
      'rgba(180, 118, 56, 0.48)',
      '#9c9c9c'
    );

    // Audio isolation trace line
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(140, 650);
    ctx.lineTo(140, 960);
    ctx.stroke();

    // Gold via pads & SMD components
    for (let i = 0; i < 180; i++) {
      const vx = ((i * 197) % 920) + 52;
      const vy = ((i * 313) % 920) + 52;
      ctx.fillStyle = i % 5 === 0 ? '#d99a3c' : '#334866';
      ctx.beginPath();
      ctx.arc(vx, vy, i % 5 === 0 ? 3.2 : 2.1, 0, Math.PI * 2);
      ctx.fill();

      bctx.fillStyle = '#c8c8c8';
      bctx.beginPath();
      bctx.arc(vx, vy, 3, 0, Math.PI * 2);
      bctx.fill();
    }

    // Silkscreen technical labels
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.font = '600 18px "Fira Code", monospace';
    ctx.fillText('NENET-PRO B550M', 90, 935);
    ctx.font = '500 13px "Fira Code", monospace';
    ctx.fillText('CPU_FAN1', 420, 120);
    ctx.fillText('DDR4_A1 A2 B1 B2', 665, 118);
    ctx.fillText('M2_NVME_GEN4', 320, 560);
    ctx.fillText('PCIEX16_ARMOR', 240, 685);
    ctx.fillText('ATX_PWR_24P', 850, 390);
    ctx.fillText('EZ DEBUG LED', 835, 220);

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.anisotropy = 4;

    return { map, bumpMap };
  });
}

/**
 * Brushed anodized aluminum bump/roughness micro-grain texture.
 */
export function getBrushedMetalTexture() {
  return getCached('brushedMetal', () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#909090';
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y++) {
      const shade = 120 + Math.floor(Math.sin(y * 1.7) * 18 + ((y * 73) % 32));
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, size, 1);
    }

    // Subtle streak variation
    for (let i = 0; i < 650; i++) {
      const x = (i * 89) % size;
      const y = (i * 47) % size;
      const w = 40 + (i % 120);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(x, y, w, 1);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  });
}

/**
 * Anti-static ESD Workbench Mat texture with technical ruler grid.
 */
export function getEsdMatTexture() {
  return getCached('esdMat', () => {
    const w = 1024;
    const h = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0f1623';
    ctx.fillRect(0, 0, w, h);

    // Subtle 32px technical mat grid
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= w; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }

    // Border & ruler marks
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.24)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.font = '600 18px "Fira Code", monospace';
    ctx.fillText('ESD ANTI-STATIC WORKSTATION · NENET COMPUTER LAB', 46, h - 42);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

/**
 * Braided nylon cable weave bump/albedo pattern.
 */
export function getBraidedCableTexture() {
  return getCached('braidedCable', () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1b2230';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 4;
    for (let i = -size; i < size * 2; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + size, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/**
 * CPU IHS laser-etched top texture with gold alignment corner triangle.
 */
export function getCpuIhsTexture(brand = 'RYZEN') {
  return getCached(`cpuIhs_${brand}`, () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#cfd8e3');
    grad.addColorStop(0.5, '#e2e8f0');
    grad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle horizontal brushed sheen
    for (let y = 0; y < size; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)';
      ctx.fillRect(0, y, size, 1);
    }

    // Laser-etched hardware markings
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.font = '700 44px "IBM Plex Sans", sans-serif';
    ctx.fillText(brand === 'INTEL' ? 'CORE' : 'RYZEN', size / 2, 220);
    ctx.font = '600 22px "Fira Code", monospace';
    ctx.fillText(brand === 'INTEL' ? 'i7 · LGA1700' : '5000 SERIES', size / 2, 265);
    ctx.font = '500 16px "Fira Code", monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText('NENET LAB VERIFIED', size / 2, 315);

    // Prominent gold orientation triangle in bottom-left corner
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(28, size - 28);
    ctx.lineTo(96, size - 28);
    ctx.lineTo(28, size - 96);
    ctx.closePath();
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

/**
 * RTX Shroud / Label texture with GEFORCE RTX typography.
 */
export function getGpuBadgeTexture() {
  return getCached('gpuBadge', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 44px "IBM Plex Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GEFORCE RTX', 256, 64);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

/**
 * Dynamic UEFI / BIOS 3D Monitor CanvasTexture updater.
 */
export function createBiosScreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  function update(mode = 'ok') {
    ctx.fillStyle = '#070d18';
    ctx.fillRect(0, 0, 640, 400);

    // Top bar
    ctx.fillStyle = '#111c33';
    ctx.fillRect(0, 0, 640, 52);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 18px "Fira Code", monospace';
    ctx.fillText('NENET UEFI BIOS UTILITY · POST', 24, 32);

    const isOk = mode === 'ok';
    ctx.fillStyle = isOk ? '#064e3b' : '#7f1d1d';
    ctx.fillRect(465, 11, 152, 30);
    ctx.fillStyle = isOk ? '#6ee7b7' : '#fca5a5';
    ctx.font = '700 15px "Fira Code", monospace';
    const badge = mode === 'ok' ? 'DISPLAY OK' : mode === 'ram' ? 'NO SIGNAL' : mode === 'cpu' ? 'PWR FAULT' : 'BOOT ERR';
    ctx.fillText(badge, 488, 31);

    if (mode === 'ram' || mode === 'cpu') {
      // No signal monitor look
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.strokeRect(140, 130, 360, 160);
      ctx.fillStyle = '#f87171';
      ctx.font = '700 28px "Fira Code", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(mode === 'ram' ? 'NO DISPLAY SIGNAL' : 'SYSTEM POWER HALT', 320, 195);
      ctx.font = '500 16px "IBM Plex Sans", sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(mode === 'ram' ? 'Check DRAM Slot A2 / B2 Seating' : 'Check 4/8-Pin EPS CPU Power', 320, 240);
      ctx.textAlign = 'left';
    } else {
      const rows =
        mode === 'ok'
          ? [
              ['POST Self-Test', '[PASS]', true],
              ['CPU Socket', 'AMD Ryzen / Intel OK', true],
              ['Memory Dual-Ch', '16384 MB DDR4 OK', true],
              ['M.2 NVMe Drive', 'Detected Gen4 SSD', true],
              ['Fan Telemetry', '1280 RPM Stable', true],
            ]
          : [
              ['POST Self-Test', '[PARTIAL]', true],
              ['CPU Socket', 'Detected Normal', true],
              ['Memory Dual-Ch', '16384 MB DDR4 OK', true],
              ['Boot Storage', 'NOT DETECTED!', false],
              ['EZ Debug LED', 'BOOT LED LIT', false],
            ];

      rows.forEach(([k, v, ok], idx) => {
        const y = 104 + idx * 54;
        ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
        ctx.fillRect(24, y - 28, 592, 42);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 17px "Fira Code", monospace';
        ctx.fillText(k, 40, y);
        ctx.fillStyle = ok ? '#6ee7b7' : '#f87171';
        ctx.font = '700 17px "Fira Code", monospace';
        ctx.fillText(v, 360, y);
      });
    }

    tex.needsUpdate = true;
  }

  update('ok');
  return { texture: tex, update };
}

/**
 * 3D Printed QC QR Sticker Texture for Slide 12.
 */
export function getQrStickerTexture(profile = 'kantor') {
  return getCached(`qr_${profile}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(20, 20, 472, 68);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px "IBM Plex Sans", sans-serif';
    ctx.fillText('NENET COMPUTER · QC PASS', 42, 62);

    // Deterministic QR matrix pattern
    const cell = 14;
    const startX = 78;
    const startY = 114;
    const grid = 25;
    const seed = profile === 'gaming' ? 7 : profile === 'kreator' ? 13 : 3;

    const drawFinder = (gx, gy) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(startX + gx * cell, startY + gy * cell, 7 * cell, 7 * cell);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(startX + (gx + 1) * cell, startY + (gy + 1) * cell, 5 * cell, 5 * cell);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(startX + (gx + 2) * cell, startY + (gy + 2) * cell, 3 * cell, 3 * cell);
    };

    drawFinder(0, 0);
    drawFinder(grid - 7, 0);
    drawFinder(0, grid - 7);

    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const inFinder = (r < 8 && c < 8) || (r < 8 && c >= grid - 8) || (r >= grid - 8 && c < 8);
        if (inFinder) continue;
        if (((r * 31 + c * 17 + seed * 11) % 7) < 3) {
          ctx.fillStyle = (r + c) % 9 === 0 ? '#1d4ed8' : '#0f172a';
          ctx.fillRect(startX + c * cell, startY + r * cell, cell - 1, cell - 1);
        }
      }
    }

    ctx.fillStyle = '#1e293b';
    ctx.font = '600 18px "Fira Code", monospace';
    const tag = profile === 'kreator' ? 'UNIT: HIGH-END @abahicanreal2' : profile === 'gaming' ? 'UNIT: GAMING KOMPETITIF' : 'UNIT: KANTOR & KASIR';
    ctx.fillText(tag, 42, 488);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

/**
 * Soft radial particle sprite for airflow streams, dust, and ambient depth.
 */
export function getSoftParticleTexture() {
  return getCached('particle', () => {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  });
}

const textureLoader = new THREE.TextureLoader();

/**
 * Load an actual workspace photo or logo as an sRGB texture cleanly.
 */
export function loadImageTexture(url) {
  return getCached(`img_${url}`, () => {
    const tex = textureLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}
