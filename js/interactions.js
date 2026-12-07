/**
 * Slide-specific interactive visualizers, simulators, filters, speaker cues,
 * bibliography modal, and accessible photo lightbox.
 */

import { initThreePresentation } from './three/index.js';

let threeDirector = null;
const bridge = {};

/* --------------------------------------------------------------------------
   Shared DOM Helpers
   -------------------------------------------------------------------------- */
function setBoldCue(el, prefix, text) {
  if (!el) return;
  el.textContent = '';
  const strong = document.createElement('strong');
  strong.textContent = prefix;
  el.append(strong, document.createTextNode(text));
}

function renderCueChips(container, items) {
  if (!container) return;
  container.textContent = '';
  items.forEach((label) => {
    const span = document.createElement('span');
    span.className = 'cue-chip';
    span.textContent = label;
    container.appendChild(span);
  });
}

function updateTabSelection(buttons, attr, activeVal) {
  buttons.forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset[attr] === activeVal));
  });
}

/* --------------------------------------------------------------------------
   1. Slide 1: Interactive PCB Component Inspector
   -------------------------------------------------------------------------- */
const PCB_INFO = {
  cpu: { name: 'CPU Socket', detail: 'Orientasi segitiga wajib sejajar sebelum penguncian soket.' },
  ram: { name: 'RAM Dual-Channel', detail: 'Pasang di slot berpasangan agar bandwidth memori optimal.' },
  nvme: { name: 'SSD M.2 NVMe', detail: 'Penyimpanan kecepatan tinggi untuk sistem operasi dan aplikasi.' },
  gpu: { name: 'PCIe GPU / VGA', detail: 'Dipasang setelah kabel utama rapi agar sirkulasi udara lancar.' },
  psu: { name: 'Catu Daya (PSU)', detail: 'Menyalurkan daya 24-pin ATX, CPU 4/8-pin, PCIe VGA & front panel.' },
};

function initPcbBlueprint() {
  const readoutTitle = document.getElementById('pcbReadoutTitle');
  if (!readoutTitle) return;

  function selectNode(key) {
    const info = PCB_INFO[key];
    if (!info) return;
    setBoldCue(readoutTitle, info.name, ` — ${info.detail}`);
  }

  bridge.onPcbSelect = selectNode;
}

/* --------------------------------------------------------------------------
   2. Slide 2: Dual-Location & Omnichannel Ecosystem Switcher
   -------------------------------------------------------------------------- */
const LOCATION_DATA = {
  toko: {
    title: 'Toko · BTM Mall Lt. 2 Blok AA 34',
    badge: 'Fokus Layanan Tatap Muka',
    chips: ['Konsultasi Spek & Anggaran', 'Penjualan & Ambil Unit', 'Edukasi Pelanggan Awam'],
  },
  gudang: {
    title: 'Gudang · Jl. Cisaranten Kulon III No. 24',
    badge: 'Pusat Stok & Perakitan',
    chips: ['Stok Resmi AMD & Intel', 'Rakit Massal & Khusus', 'Uji POST & Packing Kirim'],
  },
  daring: {
    title: 'Kanal Daring · Omnichannel Bandung ke Luar Kota',
    badge: 'IG · TikTok · Tokopedia · Shopee',
    chips: ['@nenet.computer & @nenetcomputer2', 'Ribuan Transaksi Daring', 'Kirim Aman Luar Kota'],
  },
};

function initLocationTopology() {
  const tabs = Array.from(document.querySelectorAll('[data-loc]'));
  const titleEl = document.getElementById('locTitle');
  const badgeEl = document.getElementById('locBadge');
  const chipsEl = document.getElementById('locChips');
  if (!tabs.length || !titleEl) return;

  function selectLocation(key, sync3d = true) {
    const data = LOCATION_DATA[key];
    if (!data) return;

    updateTabSelection(tabs, 'loc', key);
    titleEl.textContent = data.title;
    if (badgeEl) badgeEl.textContent = data.badge;
    renderCueChips(chipsEl, data.chips);
    if (sync3d) threeDirector?.setSlideState(1, 'loc', key);
  }

  tabs.forEach((tab) => tab.addEventListener('click', () => selectLocation(tab.dataset.loc)));
  bridge.onLocSelect = (key) => selectLocation(key, false);
}

/* --------------------------------------------------------------------------
   3. Slide 3: 4-Month Journal Scrubber
   -------------------------------------------------------------------------- */
const MONTH_DATA = [
  {
    title: 'Fase 1: Jul – Agu 2026 · Adaptasi & PC Kantor',
    locTag: 'Rotasi Gudang & Toko',
    progress: 0.25,
    rotations: ['gudang', 'toko'],
    chips: ['Pengenalan alur kerja & stok', 'Cek kelengkapan part pesanan', 'Rakit PC standar / kantor'],
    photo: 'img/foto%20ber4%20%231.jpeg',
    caption: 'Dokumentasi Jul–Agu 2026 bersama komponen RTX, motherboard A520M, dan Intel Core',
    label: 'Dokumentasi Jul–Agu 2026',
  },
  {
    title: 'Fase 2: Sep 2026 · PC Gaming & Uji POST',
    locTag: 'Fokus Gudang Cisaranten',
    progress: 0.52,
    rotations: ['gudang'],
    chips: ['Rakit PC gaming & editing rutin', 'Perapian manajemen kabel', 'Pengujian nyala awal (POST/BIOS)'],
    photo: 'img/foto%20ber3%20%231.jpeg',
    caption: 'Dokumentasi September 2026 perakitan dan pengkabelan casing di Gudang Cisaranten',
    label: 'Dokumentasi Sep 2026',
  },
  {
    title: 'Fase 3: Okt 2026 · Konsultasi & Proyek Kreator',
    locTag: 'Toko BTM & Gudang',
    progress: 0.78,
    rotations: ['toko', 'gudang'],
    chips: ['Konsultasi pelanggan tatap muka', 'Proyek PC High-End @abahicanreal2', 'Presisi clearance VGA & airflow'],
    photo: 'img/foto%20bersama%20abah%20Ican.jpeg',
    caption: 'Dokumentasi Oktober 2026 penyerahan PC High-End bersama klien @abahicanreal2',
    label: 'Proyek @abahicanreal2 (Okt)',
  },
  {
    title: 'Fase 4: Nov 2026 · Finalisasi & Penutupan',
    locTag: 'Toko & Gudang',
    progress: 1,
    rotations: ['toko', 'gudang'],
    chips: ['Perakitan pesanan harian stabil', 'Pengecekan akhir kualitas unit', 'Penyusunan laporan & penutupan'],
    photo: 'img/foto%20ber4%20%232.jpeg',
    caption: 'Dokumentasi November 2026 kerja tim perakitan komponen motherboard sebelum penutupan PKL',
    label: 'Dokumentasi Nov 2026',
  },
];

function initMonthScrubber() {
  const btns = Array.from(document.querySelectorAll('[data-month]'));
  const titleEl = document.getElementById('monthTitle');
  const locEl = document.getElementById('monthLocTag');
  const fillEl = document.getElementById('monthProgressFill');
  const chipsEl = document.getElementById('monthChips');
  const rotBox = document.getElementById('monthRotationBox');
  const photoTrigger = document.getElementById('monthPhotoTrigger');
  const photoImg = document.getElementById('monthPhotoImg');
  const photoLabel = document.getElementById('monthPhotoLabel');
  if (!btns.length || !titleEl) return;

  function selectMonth(idxStr, sync3d = true) {
    const data = MONTH_DATA[Number(idxStr)];
    if (!data) return;

    updateTabSelection(btns, 'month', idxStr);
    titleEl.textContent = data.title;
    if (locEl) locEl.textContent = data.locTag;
    if (fillEl) fillEl.style.transform = `scaleX(${data.progress})`;
    renderCueChips(chipsEl, data.chips);

    if (rotBox) {
      rotBox.querySelectorAll('.rot-pill').forEach((pill) => {
        pill.classList.toggle('is-active', data.rotations.includes(pill.dataset.rot));
      });
    }

    if (photoImg) photoImg.src = data.photo;
    if (photoLabel) photoLabel.textContent = data.label;
    if (photoTrigger) {
      photoTrigger.dataset.lightboxSrc = data.photo;
      photoTrigger.dataset.lightboxCaption = data.caption;
    }
    if (sync3d) threeDirector?.setSlideState(2, 'month', idxStr);
  }

  btns.forEach((btn) => btn.addEventListener('click', () => selectMonth(btn.dataset.month)));
  bridge.onMonthSelect = (idxStr) => selectMonth(idxStr, false);
}

/* --------------------------------------------------------------------------
   4. Slide 4: Workday Clock-Arc Simulator
   -------------------------------------------------------------------------- */
const SHIFT_SCENARIOS = {
  standar: {
    offset: '180',
    stroke: 'var(--ok-ink)',
    dur: '8 Jam',
    range: '09.30 – 17.30 WIB',
    cuePrefix: 'Beban Ideal:',
    cueBody: ' Fokus perakitan terjaga, fisik siswa SMK tetap bugar.',
    badge: 'Proporsional',
  },
  rata: {
    offset: '102',
    stroke: 'var(--cobalt-400)',
    dur: '9,5–10,5 Jam',
    range: '09.30 – 19.00 / 20.00 WIB',
    cuePrefix: 'Kondisi Rutin:',
    cueBody: ' Melebihi jam kerja standar umum; perlu manajemen energi.',
    badge: 'Di Atas Standar',
  },
  padat: {
    offset: '24',
    stroke: 'var(--copper-300)',
    dur: '> 12 Jam',
    range: '09.30 – Mendekati 22.00 WIB',
    cuePrefix: 'Pesanan Padat:',
    cueBody: ' Menguras fisik siswa; menjadi dasar usulan pembagian shift.',
    badge: 'Beban Tinggi',
  },
};

function initWorkdayArc() {
  const tabs = Array.from(document.querySelectorAll('[data-shift]'));
  const durEl = document.getElementById('shiftArcDuration');
  const rangeEl = document.getElementById('shiftArcRange');
  const cueEl = document.getElementById('shiftCueText');
  const badgeEl = document.getElementById('shiftLoadBadge');
  if (!tabs.length) return;

  function selectScenario(key, sync3d = true) {
    const sc = SHIFT_SCENARIOS[key];
    if (!sc) return;

    updateTabSelection(tabs, 'shift', key);
    if (durEl) durEl.textContent = sc.dur;
    if (rangeEl) {
      rangeEl.textContent = sc.range;
      rangeEl.style.color = sc.stroke;
    }
    setBoldCue(cueEl, sc.cuePrefix, sc.cueBody);
    if (badgeEl) badgeEl.textContent = sc.badge;
    if (sync3d) threeDirector?.setSlideState(3, 'shift', key);
  }

  tabs.forEach((tab) => tab.addEventListener('click', () => selectScenario(tab.dataset.shift)));
  bridge.onShiftSelect = (key) => selectScenario(key, true);
}

/* --------------------------------------------------------------------------
   5. Slide 5: Hardware & Tool Workbench Inspector + Checklist
   -------------------------------------------------------------------------- */
const HW_INFO = {
  cpu: { name: 'Prosesor (CPU)', tip: 'Cocokkan seri AMD/Intel pada lembar pesanan & periksa keutuhan pin/pad.' },
  cooler: { name: 'CPU Cooler', tip: 'Pastikan bracket cocok dengan soket dan pasta termal siap pakai.' },
  mobo: { name: 'Motherboard', tip: 'Cek soket CPU, jumlah slot RAM, dan kelengkapan baut serta I/O shield.' },
  ram: { name: 'RAM DDR', tip: 'Verifikasi kapasitas dan frekuensi sesuai konfigurasi dual-channel.' },
  storage: { name: 'SSD NVMe / HDD', tip: 'Pastikan kapasitas drive sistem cepat (NVMe/SATA) sesuai pesanan.' },
  gpu: { name: 'GPU / VGA', tip: 'Cek segel garansi resmi, panjang kartu, serta konektor daya PCIe.' },
  psu: { name: 'Catu Daya (PSU)', tip: 'Pastikan watt cukup menopang VGA dan kabel daya 24-pin/CPU tersedia.' },
  fan: { name: 'Kipas Casing', tip: 'Atur arah hembusan intake depan dan exhaust belakang agar airflow optimal.' },
  casing: { name: 'Casing PC', tip: 'Cek ruang internal, kaca samping, baut standoff, serta jalur kabel belakang.' },
  obeng: { name: 'Obeng Plus Bermagnet', tip: 'Memudahkan pemasangan baut standoff, motherboard, PSU, dan kipas tanpa jatuh.' },
  cutter: { name: 'Cutter', tip: 'Membuka segel kardus komponen baru dengan rapi serta memotong sisa cable ties.' },
};

function initHardwareWorkbench() {
  const items = Array.from(document.querySelectorAll('.hw-item[data-hw]'));
  const allTargets = Array.from(document.querySelectorAll('[data-hw]'));
  const inspectorText = document.getElementById('hwInspectorText');
  const toggleBtn = document.getElementById('hwToggleItemBtn');
  const checkAllBtn = document.getElementById('hwCheckAllBtn');
  const counterEl = document.getElementById('hwCheckedCounter');
  if (!items.length || !inspectorText) return;

  let activeKey = 'cpu';

  const hwViewBtns = Array.from(document.querySelectorAll('[data-hw-view]'));
  const hw3dPanel = document.getElementById('hw3dPanel');
  const hwPhotoPanel = document.getElementById('hwPhotoPanel');

  function refreshCounter() {
    const checkedCount = items.filter((el) => el.classList.contains('is-checked')).length;
    if (counterEl) counterEl.textContent = `${checkedCount} / ${items.length} Terverifikasi`;
    if (checkAllBtn) {
      checkAllBtn.textContent = checkedCount === items.length ? 'Reset Ceklist' : 'Tandai Semua Siap';
    }
    const activeItem = items.find((el) => el.dataset.hw === activeKey);
    if (toggleBtn) {
      toggleBtn.hidden = !activeItem;
      if (activeItem) {
        toggleBtn.textContent = activeItem.classList.contains('is-checked') ? 'Sudah Dicek ✓' : 'Tandai Dicek';
      }
    }
    threeDirector?.setSlideState(4, 'checked', Boolean(activeItem?.classList.contains('is-checked')));
  }

  function selectHw(key) {
    const info = HW_INFO[key];
    if (!info) return;
    activeKey = key;
    allTargets.forEach((el) => el.classList.toggle('is-selected', el.dataset.hw === key));
    setBoldCue(inspectorText, info.name, ` — ${info.tip}`);
    threeDirector?.setSlideState(4, 'hw', key);
    refreshCounter();
  }

  hwViewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.hwView;
      updateTabSelection(hwViewBtns, 'hwView', mode);
      const showPhoto = mode === 'photo';
      if (hw3dPanel) hw3dPanel.hidden = showPhoto;
      if (hwPhotoPanel) hwPhotoPanel.hidden = !showPhoto;
      if (!showPhoto) threeDirector?.syncSize();
    });
  });

  allTargets.forEach((el) => {
    el.addEventListener('click', () => selectHw(el.dataset.hw));
  });

  toggleBtn?.addEventListener('click', () => {
    const target = items.find((el) => el.dataset.hw === activeKey);
    if (!target) return;
    target.classList.toggle('is-checked');
    refreshCounter();
  });

  checkAllBtn?.addEventListener('click', () => {
    const allDone = items.every((el) => el.classList.contains('is-checked'));
    items.forEach((el) => el.classList.toggle('is-checked', !allDone));
    refreshCounter();
  });

  refreshCounter();
}

/* --------------------------------------------------------------------------
   6. Slide 6: 4-Stage PC Assembly Blueprint + Real Photo Toggle
   -------------------------------------------------------------------------- */
const STAGE_DATA = {
  '1': {
    reason: 'Mengurangi risiko pin CPU bengkok dan memudahkan pemasangan komponen inti di ruang datar.',
    photo: 'img/foto%20mobo%20%231.jpeg',
    caption: 'Tahap 1 · Pemasangan CPU & pasta termal di atas kardus motherboard',
  },
  '2': {
    reason: 'Memastikan posisi standoff sejajar agar motherboard terpasang presisi dan aman dari korsleting.',
    photo: 'img/foto%20ber4%20%232.jpeg',
    caption: 'Tahap 2 · Pengencangan baut dudukan motherboard & pemasangan PSU bersama tim',
  },
  '3': {
    reason: 'Merapikan jalur kabel daya utama sebelum VGA dipasang supaya sirkulasi udara tetap optimal.',
    photo: 'img/memegang%20RTX%2030%20Series.jpeg',
    caption: 'Tahap 3 · Persiapan unit VGA RTX 30 Series setelah jalur kabel utama tertata',
  },
  '4': {
    reason: 'Memastikan kabel di belakang tray terikat rapi dengan cable ties sebelum pengujian nyala awal (POST).',
    photo: 'img/foto%20ber3%20%231.jpeg',
    caption: 'Tahap 4 · Manajemen kabel di ruang casing sebelum uji nyala POST',
  },
};

function initAssemblyBlueprint() {
  const stageBtns = Array.from(document.querySelectorAll('[data-stage]'));
  const viewBtns = Array.from(document.querySelectorAll('[data-assembly-view]'));
  const layers = Array.from(document.querySelectorAll('.assembly-layer'));
  const reasonEl = document.getElementById('stageReasonText');
  const xrayPanel = document.getElementById('assemblyXrayPanel');
  const photoPanel = document.getElementById('assemblyPhotoPanel');
  const photoTrigger = document.getElementById('assemblyPhotoTrigger');
  const photoImg = document.getElementById('assemblyPhotoImg');
  const photoCaption = document.getElementById('assemblyPhotoCaption');
  const assemblySlide = document.querySelector('[data-slide="5"]');
  if (!stageBtns.length) return;

  function selectStage(stageNum) {
    const data = STAGE_DATA[stageNum];
    if (!data) return;

    updateTabSelection(stageBtns, 'stage', stageNum);
    layers.forEach((layer) => {
      const activeStages = (layer.dataset.layerStages || '').split(',');
      layer.classList.toggle('is-highlighted', activeStages.includes(stageNum));
    });

    setBoldCue(reasonEl, 'Tujuan Teknis: ', data.reason);

    if (photoImg) photoImg.src = data.photo;
    if (photoCaption) photoCaption.textContent = data.caption;
    if (photoTrigger) {
      photoTrigger.dataset.lightboxSrc = data.photo;
      photoTrigger.dataset.lightboxCaption = data.caption;
    }
    threeDirector?.setSlideState(5, 'stage', stageNum);
  }

  function setAssemblyView(mode) {
    updateTabSelection(viewBtns, 'assemblyView', mode);
    const showPhoto = mode === 'photo';
    if (xrayPanel) xrayPanel.hidden = showPhoto;
    if (photoPanel) photoPanel.hidden = !showPhoto;
    if (!showPhoto) threeDirector?.syncSize();
  }

  bridge.onStageSelect = selectStage;

  stageBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => selectStage(btn.dataset.stage));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        const nextBtn = stageBtns[(idx + delta + stageBtns.length) % stageBtns.length];
        nextBtn.focus();
        selectStage(nextBtn.dataset.stage);
      }
    });
  });

  viewBtns.forEach((btn) => btn.addEventListener('click', () => setAssemblyView(btn.dataset.assemblyView)));

  document.addEventListener('keydown', (e) => {
    if (!assemblySlide?.classList.contains('is-active')) return;
    if (document.querySelector('dialog[open]')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (['1', '2', '3', '4'].includes(e.key)) {
      selectStage(e.key);
    }
  });
}

/* --------------------------------------------------------------------------
   7. Slide 7: Live POST & BIOS Diagnostic Simulator
   -------------------------------------------------------------------------- */
const POST_CASES = {
  ok: {
    fanState: 'Putaran Kipas Normal',
    stalled: false,
    leds: { cpu: 'ok', dram: 'ok', vga: 'ok', boot: 'ok' },
    action: 'Seluruh kipas berputar stabil, lanjut verifikasi kapasitas di BIOS.',
    badgeText: 'DISPLAY OK',
    badgeOk: true,
    lines: [
      ['POST Power-On Self Test', '[PASS]', true],
      ['Processor Socket', 'Terdeteksi Normal', true],
      ['Memory Mode', 'Dual-Channel Aktif', true],
      ['Primary Storage', 'SSD M.2 NVMe Terbaca', true],
      ['Case & CPU Fans', 'RPM Stabil', true],
    ],
    summary: 'Unit siap masuk tahap instalasi OS / serah terima.',
  },
  ram: {
    fanState: 'Kipas Menyala, Layar Gelap',
    stalled: false,
    leds: { cpu: 'ok', dram: 'fault', vga: 'fault', boot: 'off' },
    action: 'Matikan PSU, lepas & pasang ulang keping RAM hingga klip pengunci berbunyi klik.',
    badgeText: 'NO DISPLAY',
    badgeOk: false,
    lines: [
      ['POST Power-On Self Test', '[HALT: DRAM]', false],
      ['Processor Socket', 'Daya Masuk', true],
      ['Memory Mode', 'Tidak Terbaca / Kurang Rapat', false],
      ['Display Output', 'Sinyal Monitor Kosong', false],
      ['Debug LED', 'Indikator DRAM Menyala', false],
    ],
    summary: 'Periksa kebersihan pin kuningan & posisi slot dual-channel.',
  },
  cpu: {
    fanState: 'Kipas Berhenti / Tidak Start',
    stalled: true,
    leds: { cpu: 'fault', dram: 'off', vga: 'off', boot: 'off' },
    action: 'Periksa kabel daya 4/8-pin EPS CPU dan konektor 24-pin ATX pada motherboard.',
    badgeText: 'POWER FAULT',
    badgeOk: false,
    lines: [
      ['POST Power-On Self Test', '[FAIL: CPU PWR]', false],
      ['Kabel CPU 4/8-Pin', 'Longgar / Belum Terpasang', false],
      ['Kabel 24-Pin ATX', 'Cek Kancing Konektor', false],
      ['Case & CPU Fans', 'Tidak Berputar Optimal', false],
      ['Debug LED', 'Indikator CPU Menyala', false],
    ],
    summary: 'Pastikan saklar PSU posisi ON dan seluruh kabel daya utama terkunci.',
  },
  boot: {
    fanState: 'Putaran Kipas Normal',
    stalled: false,
    leds: { cpu: 'ok', dram: 'ok', vga: 'ok', boot: 'fault' },
    action: 'Cek ulang dudukan baut SSD M.2 NVMe atau kabel daya & data SATA pada drive.',
    badgeText: 'BIOS ONLY',
    badgeOk: false,
    lines: [
      ['POST Power-On Self Test', '[PARTIAL]', true],
      ['Processor Socket', 'Terdeteksi Normal', true],
      ['Memory Mode', 'Dual-Channel Aktif', true],
      ['Primary Storage', 'Drive Tidak Terdeteksi', false],
      ['Debug LED', 'Indikator BOOT Menyala', false],
    ],
    summary: 'Display tampil, namun media penyimpanan belum terbaca di menu BIOS.',
  },
};

function initPostSimulator() {
  const tabs = Array.from(document.querySelectorAll('[data-post-case]'));
  const fanStateEl = document.getElementById('postFanState');
  const fanGraphic = document.getElementById('postFanGraphic');
  const actionEl = document.getElementById('postActionCue');
  const badgeEl = document.getElementById('biosScreenBadge');
  const bodyEl = document.getElementById('biosScreenBody');
  const summaryEl = document.getElementById('biosSummaryNote');
  const ledMap = {
    cpu: document.getElementById('ledCpu'),
    dram: document.getElementById('ledDram'),
    vga: document.getElementById('ledVga'),
    boot: document.getElementById('ledBoot'),
  };
  if (!tabs.length || !bodyEl) return;

  function applyCase(key) {
    const data = POST_CASES[key];
    if (!data) return;

    updateTabSelection(tabs, 'postCase', key);
    if (fanStateEl) fanStateEl.textContent = data.fanState;
    if (fanGraphic) fanGraphic.classList.toggle('is-stalled', data.stalled);
    setBoldCue(actionEl, 'Tindakan Teknisi: ', data.action);

    Object.entries(ledMap).forEach(([ledKey, el]) => {
      if (!el) return;
      const state = data.leds[ledKey];
      el.classList.toggle('is-ok', state === 'ok');
      el.classList.toggle('is-fault', state === 'fault');
    });

    if (badgeEl) {
      badgeEl.textContent = data.badgeText;
      badgeEl.classList.toggle('is-ok', data.badgeOk);
      badgeEl.classList.toggle('is-fault', !data.badgeOk);
    }

    bodyEl.textContent = '';
    data.lines.forEach(([k, v, ok]) => {
      const row = document.createElement('div');
      row.className = 'bios-line';
      const label = document.createElement('span');
      label.textContent = k;
      const val = document.createElement('span');
      val.className = ok ? 'bios-val-ok' : 'bios-val-fault';
      val.textContent = v;
      row.append(label, val);
      bodyEl.appendChild(row);
    });

    if (summaryEl) summaryEl.textContent = data.summary;
    threeDirector?.setSlideState(6, 'postCase', key);
  }

  tabs.forEach((tab) => tab.addEventListener('click', () => applyCase(tab.dataset.postCase)));
  bridge.onPostSelect = applyCase;
}

/* --------------------------------------------------------------------------
   8. Slide 8: Client Consultation Profiler & Edu Demos (NVMe Speed Race)
   -------------------------------------------------------------------------- */
const CLIENT_PROFILES = {
  kantor: {
    title: 'Kantor & Administrasi Kasir',
    desc: 'Respons sistem cepat untuk kasir dan dokumen dengan anggaran hemat.',
    storage: { scale: 0.75, label: 'Tinggi' },
    cpu: { scale: 0.55, label: 'Seimbang' },
    gpu: { scale: 0.3, label: 'Dasar' },
  },
  sekolah: {
    title: 'Tugas Sekolah & Lab UNBK',
    desc: 'Prosesor harian stabil, SSD responsif, plus ruang ekspansi RAM.',
    storage: { scale: 0.7, label: 'Cukup' },
    cpu: { scale: 0.6, label: 'Seimbang' },
    gpu: { scale: 0.35, label: 'Ringan' },
  },
  gaming: {
    title: 'Gim Kompetitif & Esports',
    desc: 'Keseimbangan kartu grafis diskrit, sirkulasi casing, dan watt PSU aman.',
    storage: { scale: 0.85, label: 'NVMe Cepat' },
    cpu: { scale: 0.82, label: 'Tinggi' },
    gpu: { scale: 0.9, label: 'Utama' },
  },
  editing: {
    title: 'Penyuntingan & Rendering Video',
    desc: 'Kapasitas RAM dual-channel lega, NVMe kencang, dan pendinginan optimal.',
    storage: { scale: 0.95, label: 'Maksimal' },
    cpu: { scale: 0.95, label: 'Maksimal' },
    gpu: { scale: 0.92, label: 'Tinggi' },
  },
};

function initClientAndEduDemos() {
  const clientTabs = Array.from(document.querySelectorAll('[data-client]'));
  const titleEl = document.getElementById('clientProfileTitle');
  const descEl = document.getElementById('clientProfileDesc');
  const barStorage = document.getElementById('clientBarStorage');
  const valStorage = document.getElementById('clientValStorage');
  const barCpu = document.getElementById('clientBarCpu');
  const valCpu = document.getElementById('clientValCpu');
  const barGpu = document.getElementById('clientBarGpu');
  const valGpu = document.getElementById('clientValGpu');

  clientTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const profile = CLIENT_PROFILES[tab.dataset.client];
      if (!profile) return;
      updateTabSelection(clientTabs, 'client', tab.dataset.client);
      if (titleEl) titleEl.textContent = profile.title;
      if (descEl) descEl.textContent = profile.desc;
      if (barStorage && valStorage) {
        barStorage.style.transform = `scaleX(${profile.storage.scale})`;
        valStorage.textContent = profile.storage.label;
      }
      if (barCpu && valCpu) {
        barCpu.style.transform = `scaleX(${profile.cpu.scale})`;
        valCpu.textContent = profile.cpu.label;
      }
      if (barGpu && valGpu) {
        barGpu.style.transform = `scaleX(${profile.gpu.scale})`;
        valGpu.textContent = profile.gpu.label;
      }
    });
  });

  // Edu sub-tabs
  const eduTabs = Array.from(document.querySelectorAll('[data-edu]'));
  const eduPanels = {
    nvme: document.getElementById('eduPanelNvme'),
    psu: document.getElementById('eduPanelPsu'),
    upgrade: document.getElementById('eduPanelUpgrade'),
  };

  eduTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.edu;
      updateTabSelection(eduTabs, 'edu', target);
      Object.entries(eduPanels).forEach(([k, panel]) => {
        if (panel) panel.hidden = k !== target;
      });
      threeDirector?.setSlideState(7, 'edu', target);
    });
  });

  // Live NVMe vs HDD race simulation
  const raceBtn = document.getElementById('runStorageRaceBtn');
  const raceNvme = document.getElementById('raceBarNvme');
  const raceHdd = document.getElementById('raceBarHdd');
  const statNvme = document.getElementById('raceStatNvme');
  const statHdd = document.getElementById('raceStatHdd');
  let raceTimerA = null;
  let raceTimerB = null;

  raceBtn?.addEventListener('click', () => {
    threeDirector?.setSlideState(7, 'race', Date.now());
    clearTimeout(raceTimerA);
    clearTimeout(raceTimerB);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (raceNvme && raceHdd) {
      raceNvme.style.transition = 'none';
      raceHdd.style.transition = 'none';
      raceNvme.style.transform = 'scaleX(0)';
      raceHdd.style.transform = 'scaleX(0)';
      if (statNvme) statNvme.textContent = 'Memuat...';
      if (statHdd) statHdd.textContent = 'Memuat...';

      void raceNvme.offsetWidth;

      raceNvme.style.transition = reduce ? 'transform 140ms ease-out' : 'transform 360ms cubic-bezier(0.23, 1, 0.32, 1)';
      raceHdd.style.transition = reduce ? 'transform 140ms ease-out' : 'transform 1900ms cubic-bezier(0.23, 1, 0.32, 1)';
      raceNvme.style.transform = 'scaleX(1)';
      raceHdd.style.transform = 'scaleX(1)';

      raceTimerA = setTimeout(() => {
        if (statNvme) statNvme.textContent = 'Selesai Cepat';
      }, reduce ? 150 : 380);

      raceTimerB = setTimeout(() => {
        if (statHdd) statHdd.textContent = 'Lebih Lambat';
      }, reduce ? 160 : 1920);
    }
  });
}

/* --------------------------------------------------------------------------
   9. Slide 9: Dual-PC @abahicanreal2 Spotlight Turntable & Spec Switcher
   -------------------------------------------------------------------------- */
let activeIcanPc = 'utama';

const ICAN_PC_DATA = {
  utama: {
    readoutPrefix: 'Spotlight Aktif · PC Utama: ',
    readoutText: 'Live TikTok, gaming, dan live jualan — klik PC Karyawan di 3D untuk memutar panggung.',
    title: 'PC 1 · Utama (Pribadi @abahicanreal2)',
    roleBadge: 'Live TikTok & Gaming',
    needDesc:
      'Dipakai Abah Ican untuk live TikTok sambil gaming, live ngobrol santai, dan live jualan dengan tampilan estetik di kamera.',
    highlights: [
      ['Ryzen 7 7800X3D + 32GB DDR5: ', 'Performa CPU gaming kencang agar FPS tetap mulus saat live berjalan bersamaan.'],
      ['Casing Hyte Y70 (Hitam): ', 'Kaca panoramik 3 sisi berjalur rapi yang menonjolkan komponen di frame kamera.'],
      ['Paradox 1000W 80+ Gold: ', 'Cadangan daya lega & stabil untuk menopang RTX 5070 12GB dalam sesi live panjang.'],
    ],
    specHeading: 'Spesifikasi 7 Komponen · PC Utama',
    specTag: 'Setup Pribadi',
    specs: [
      ['Prosesor', 'AMD Ryzen 7 7800X3D', true],
      ['Memori RAM', '32GB DDR5 (2×16GB)', false],
      ['Kartu Grafis', 'RTX 5070 12GB', true],
      ['SSD Utama', 'M.2 NVMe 1TB Gen 4', false],
      ['Hard Disk', '2× 500GB (Total 1TB)', false],
      ['Casing', 'Hyte Y70 (Hitam)', true],
      ['PSU', 'Paradox 1000W 80+ Gold', false],
    ],
    cueLabel: 'PC Utama',
    cues: [
      'Buka topik: Abah Ican memesan 2 unit PC sekaligus — fokus pertama di spotlight ini adalah PC Utama untuk pemakaian pribadi beliau.',
      'Jelaskan kebutuhan: dipakai live TikTok sambil gaming, live ngobrol santai, atau live jualan—butuh performa stabil sekaligus estetik di kamera.',
      'Bacakan spek inti: Ryzen 7 7800X3D, RAM 32GB DDR5 (2×16GB), RTX 5070 12GB, SSD NVMe 1TB Gen 4, dan 2× HDD 500GB (total 1TB).',
      'Sorot casing & daya: Casing Hyte Y70 hitam berkaca panoramik agar tampak rapi saat live, plus PSU Paradox 1000W 80+ Gold.',
      'Lanjut ke PC ke-2: klik PC Karyawan pada panggung 3D (atau tombol PC 2 di atas) untuk memutar spotlight.',
    ],
  },
  karyawan: {
    readoutPrefix: 'Spotlight Aktif · PC Karyawan: ',
    readoutText: 'Editing Adobe Premiere Pro & grafis (VRAM 16GB lega) — klik PC Utama di 3D untuk kembali.',
    title: 'PC 2 · Karyawan (Workstation Editing)',
    roleBadge: 'Premiere Pro & Grafis',
    needDesc:
      'Unit khusus karyawan untuk editing video di Adobe Premiere Pro dan pekerjaan grafis harian dengan kapasitas VRAM lebih lega.',
    highlights: [
      ['Sengaja pilih RTX 5060 Ti 16GB: ', 'VRAM 16GB lebih besar dari RTX 5070 (12GB) untuk menampung timeline, efek, dan layer grafis berat di Premiere Pro.'],
      ['Ryzen 5 5600 + 32GB DDR4: ', 'Kombinasi efisien untuk multitasking editing video & grafis agar tetap lancar tanpa bottleneck RAM.'],
      ['SSD NVMe 1TB + HDD 500GB: ', 'Memisahkan project aktif di NVMe cepat dan arsip file kerja di HDD 500GB.'],
    ],
    specHeading: 'Spesifikasi 7 Komponen · PC Karyawan',
    specTag: 'Setup Produksi',
    specs: [
      ['Prosesor', 'AMD Ryzen 5 5600', false],
      ['Memori RAM', '32GB DDR4 (2×16GB)', false],
      ['Kartu Grafis', 'RTX 5060 Ti 16GB (VRAM 16GB)', true],
      ['SSD Utama', 'M.2 NVMe 1TB', false],
      ['Hard Disk', '500GB', false],
      ['Casing', 'N/A', false],
      ['PSU', 'Paradox 750W 80+ Bronze', false],
    ],
    cueLabel: 'PC Karyawan',
    cues: [
      'Sekarang fokus pindah ke PC ke-2, yaitu unit kerja untuk karyawan Abah Ican yang menangani produksi konten.',
      'Jelaskan kebutuhannya: fokus untuk editing video di Adobe Premiere Pro dan pekerjaan grafis lainnya.',
      'Tekankan alasan GPU: sengaja memilih RTX 5060 Ti 16GB karena VRAM 16GB-nya lebih besar daripada RTX 5070 (12GB) agar lancar mengolah timeline dan efek berat di Premiere Pro.',
      'Sebutkan sisa speknya: Ryzen 5 5600, RAM 32GB DDR4 (2×16GB), SSD NVMe 1TB, HDD 500GB, PSU Paradox 750W 80+ Bronze, dan catatan casing N/A.',
      'Jika penguji ingin melihat bukti penyerahan unit, klik tombol Foto @abahicanreal2 di pojok kanan bawah stage 3D.',
    ],
  },
};

function initAbahIcanDualShowcase() {
  const tabs = Array.from(document.querySelectorAll('[data-ican-pc]'));
  const readoutEl = document.getElementById('icanReadoutText');
  const detailPanel = document.getElementById('icanDetailPanel');
  const titleEl = document.getElementById('icanPcTitle');
  const badgeEl = document.getElementById('icanPcRoleBadge');
  const needDescEl = document.getElementById('icanPcNeedDesc');
  const highlightsEl = document.getElementById('icanPcHighlights');
  const specHeadingEl = document.getElementById('icanSpecHeading');
  const specTagEl = document.getElementById('icanSpecTag');
  const specGridEl = document.getElementById('icanSpecGrid');
  if (!tabs.length || !detailPanel) return;

  function renderHighlights(items) {
    if (!highlightsEl) return;
    highlightsEl.textContent = '';
    items.forEach(([prefix, text]) => {
      const li = document.createElement('li');
      const strong = document.createElement('strong');
      strong.textContent = prefix;
      li.append(strong, document.createTextNode(text));
      highlightsEl.appendChild(li);
    });
  }

  function renderSpecs(rows) {
    if (!specGridEl) return;
    specGridEl.textContent = '';
    rows.forEach(([label, val, featured]) => {
      const row = document.createElement('div');
      row.className = featured ? 'ican-spec-row is-featured' : 'ican-spec-row';
      const dt = document.createElement('dt');
      dt.className = 'ican-spec-label';
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.className = 'ican-spec-val';
      dd.textContent = val;
      row.append(dt, dd);
      specGridEl.appendChild(row);
    });
  }

  function selectPc(key, sync3d = true) {
    const data = ICAN_PC_DATA[key];
    if (!data) return;
    const changed = activeIcanPc !== key;
    activeIcanPc = key;

    updateTabSelection(tabs, 'icanPc', key);
    detailPanel.dataset.pc = key;
    setBoldCue(readoutEl, data.readoutPrefix, data.readoutText);
    if (titleEl) titleEl.textContent = data.title;
    if (badgeEl) badgeEl.textContent = data.roleBadge;
    if (needDescEl) needDescEl.textContent = data.needDesc;
    if (specHeadingEl) specHeadingEl.textContent = data.specHeading;
    if (specTagEl) specTagEl.textContent = data.specTag;

    renderHighlights(data.highlights);
    renderSpecs(data.specs);

    if (changed) {
      detailPanel.classList.remove('is-switching');
      void detailPanel.offsetWidth;
      detailPanel.classList.add('is-switching');
    }

    if (sync3d) threeDirector?.setSlideState(8, 'pc', key);
    window.dispatchEvent(new CustomEvent('icanpcchange', { detail: { key } }));
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => selectPc(tab.dataset.icanPc));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const nextTab = tabs[(idx + delta + tabs.length) % tabs.length];
        nextTab.focus();
        selectPc(nextTab.dataset.icanPc);
      }
    });
  });

  bridge.onIcanPcSelect = (key) => selectPc(key, false);
}

/* --------------------------------------------------------------------------
   10. Slide 10: Filterable Gallery + 3D Curved Gallery Wall
   -------------------------------------------------------------------------- */
function initGalleryFilter() {
  const filterTabs = Array.from(document.querySelectorAll('[data-gallery-filter]'));
  const viewTabs = Array.from(document.querySelectorAll('[data-gallery-view]'));
  const gallery3dPanel = document.getElementById('gallery3dPanel');
  const galleryGrid = document.getElementById('galleryGrid');
  const items = Array.from(document.querySelectorAll('#galleryGrid [data-gallery-cat]'));
  if (!filterTabs.length || !items.length) return;

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const cat = tab.dataset.galleryFilter;
      updateTabSelection(filterTabs, 'galleryFilter', cat);
      items.forEach((item) => {
        item.hidden = cat !== 'all' && item.dataset.galleryCat !== cat;
      });
      threeDirector?.setSlideState(9, 'filter', cat);
    });
  });

  viewTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.galleryView;
      updateTabSelection(viewTabs, 'galleryView', mode);
      const showGrid = mode === 'grid';
      if (gallery3dPanel) gallery3dPanel.hidden = showGrid;
      if (galleryGrid) galleryGrid.hidden = !showGrid;
      if (!showGrid) threeDirector?.syncSize();
    });
  });

  bridge.onGalleryPhotoClick = (idx) => {
    const target = items[idx];
    if (target) {
      target.click();
    }
  };
}

/* --------------------------------------------------------------------------
   11. Slide 11: Prototype Custom PC Configurator
   -------------------------------------------------------------------------- */
function initPcConfigurator() {
  const cfgBtns = Array.from(document.querySelectorAll('[data-cfg-key]'));
  const presetBtn = document.getElementById('cfgPresetCreatorBtn');
  const compatBadge = document.getElementById('cfgCompatBadge');
  const summaryBuild = document.getElementById('cfgSummaryBuild');
  const psuClass = document.getElementById('cfgPsuClass');
  const caseClass = document.getElementById('cfgCaseClass');
  const memNote = document.getElementById('cfgMemNote');
  const waPreview = document.getElementById('cfgWaPreview');
  if (!cfgBtns.length) return;

  const state = {
    platform: 'AMD',
    tier: 'kantor',
    ram: '16GB Dual-Ch',
    storage: 'SSD M.2 NVMe',
    gpu: 'iGPU',
  };

  const TIER_LABELS = {
    kantor: 'Kantor / Kasir',
    gaming: 'Gaming Kompetitif',
    kreator: 'Kreator / Rendering',
  };

  function renderConfig() {
    cfgBtns.forEach((btn) => {
      const active = state[btn.dataset.cfgKey] === btn.dataset.cfgVal;
      btn.setAttribute('aria-pressed', String(active));
    });

    const isHeavy = state.gpu === 'RTX High' || state.tier === 'kreator';
    const isMid = state.gpu === 'RTX Entry' || state.tier === 'gaming';

    if (summaryBuild) {
      summaryBuild.textContent = `${state.platform === 'AMD' ? 'AMD Ryzen' : 'Intel Core'} · ${TIER_LABELS[state.tier]}`;
    }
    if (psuClass) {
      psuClass.textContent = isHeavy
        ? '650W+ (Headroom Beban Tinggi)'
        : isMid
          ? '550W (Sesuai VGA Diskrit)'
          : '450W Bersertifikat (Efisien)';
    }
    if (caseClass) {
      caseClass.textContent = isHeavy
        ? 'Airflow Lega + Cek Clearance VGA'
        : 'Mid-Tower Standar + Kipas Cukup';
    }
    if (memNote) {
      const memText = state.ram === '8GB Single' ? 'Single-Channel (Opsi Upgrade)' : `${state.ram} Optimal`;
      const storText = state.storage === 'SSD M.2 NVMe' ? 'Booting Kencang NVMe' : 'SATA Responsif';
      memNote.textContent = `${memText} · ${storText}`;
    }
    if (compatBadge) {
      const needsGpuAdvice = (state.tier === 'gaming' || state.tier === 'kreator') && state.gpu === 'iGPU';
      compatBadge.textContent = needsGpuAdvice ? 'Disarankan VGA Diskrit' : 'Kompatibel ✓';
      compatBadge.classList.toggle('is-ok', !needsGpuAdvice);
      compatBadge.classList.toggle('is-fault', needsGpuAdvice);
    }
    if (waPreview) {
      waPreview.textContent = `"Halo Nenet Computer, saya simulasi rakit PC ${state.platform} untuk ${TIER_LABELS[state.tier]} (${state.ram}, ${state.storage}, ${state.gpu}). Mohon cek stok part resmi & estimasi harga."`;
    }
    threeDirector?.setSlideState(10, 'config', state);
  }

  cfgBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state[btn.dataset.cfgKey] = btn.dataset.cfgVal;
      renderConfig();
    });
  });

  presetBtn?.addEventListener('click', () => {
    state.platform = 'Intel';
    state.tier = 'kreator';
    state.ram = '32GB Dual-Ch';
    state.storage = 'SSD M.2 NVMe';
    state.gpu = 'RTX High';
    renderConfig();
  });

  renderConfig();
}

/* --------------------------------------------------------------------------
   12. Slide 12: Maintenance Thermal Simulator & QR QC Scanner
   -------------------------------------------------------------------------- */
const MAINT_STATES = {
  baru: {
    airflowScale: 0.96,
    airflowText: 'Optimal',
    heatScale: 0.35,
    heatText: 'Suhu Terjaga',
    chips: ['Thermal paste segar', 'Sirkulasi udara bersih', 'Kabel tray tertata rapi'],
  },
  kotor: {
    airflowScale: 0.45,
    airflowText: 'Terhambat',
    heatScale: 0.88,
    heatText: 'Tinggi',
    chips: ['Cleaning debu menyeluruh', 'Re-paste thermal CPU/GPU', 'Rapikan kabel & cek SSD'],
  },
  servis: {
    airflowScale: 0.94,
    airflowText: 'Pulih Bersih',
    heatScale: 0.38,
    heatText: 'Stabil Kembali',
    chips: ['Pasta termal baru terpasang', 'Debu kipas & heatsink bersih', 'Kesehatan SSD & suhu lolos'],
  },
};

const QC_UNITS = {
  kantor: {
    unit: 'PC Administrasi Kantor (Contoh)',
    status: 'Gudang Cisaranten · POST Lolos',
    spec: 'CPU Kantor + Dual-Ch RAM + NVMe',
    note: 'Lacak riwayat teknisi & klaim resmi',
  },
  gaming: {
    unit: 'PC Gaming Kompetitif (Contoh)',
    status: 'Gudang Cisaranten · Uji Airflow Lolos',
    spec: 'VGA Diskrit + PSU Sesuai Beban + NVMe',
    note: 'Catat tanggal rakit & garansi per part',
  },
  kreator: {
    unit: 'PC High-End Kreator (@abahicanreal2)',
    status: 'Toko & Gudang · Nyala Awal Lolos',
    spec: 'GPU Kelas Atas + Pendingin Berat + Rapi',
    note: 'Pengingat jadwal perawatan 6–12 bulan',
  },
};

function initMaintenanceAndQr() {
  const maintTabs = Array.from(document.querySelectorAll('[data-maint]'));
  const barAir = document.getElementById('maintBarAirflow');
  const valAir = document.getElementById('maintValAirflow');
  const barHeat = document.getElementById('maintBarHeat');
  const valHeat = document.getElementById('maintValHeat');
  const chipsEl = document.getElementById('maintChips');

  maintTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const data = MAINT_STATES[tab.dataset.maint];
      if (!data) return;
      updateTabSelection(maintTabs, 'maint', tab.dataset.maint);
      if (barAir) barAir.style.transform = `scaleX(${data.airflowScale})`;
      if (valAir) valAir.textContent = data.airflowText;
      if (barHeat) barHeat.style.transform = `scaleX(${data.heatScale})`;
      if (valHeat) valHeat.textContent = data.heatText;
      renderCueChips(chipsEl, data.chips);
      threeDirector?.setSlideState(11, 'maint', tab.dataset.maint);
    });
  });

  const qcTabs = Array.from(document.querySelectorAll('[data-qc]'));
  const beam = document.getElementById('qrScanBeam');
  const unitEl = document.getElementById('qcUnit');
  const statusEl = document.getElementById('qcStatus');
  const specEl = document.getElementById('qcSpec');
  const noteEl = document.getElementById('qcNote');

  qcTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const data = QC_UNITS[tab.dataset.qc];
      if (!data) return;
      updateTabSelection(qcTabs, 'qc', tab.dataset.qc);

      if (beam) {
        beam.classList.remove('is-scanning');
        void beam.offsetWidth;
        beam.classList.add('is-scanning');
      }

      if (unitEl) unitEl.textContent = data.unit;
      if (statusEl) statusEl.textContent = data.status;
      if (specEl) specEl.textContent = data.spec;
      if (noteEl) noteEl.textContent = data.note;
      threeDirector?.setSlideState(11, 'qc', tab.dataset.qc);
    });
  });
}

/* --------------------------------------------------------------------------
   13. Slide 13: Stakeholder Evaluation & Shift Pattern Comparator
   -------------------------------------------------------------------------- */
function initEvaluationPanels() {
  const evalTabs = Array.from(document.querySelectorAll('[data-eval]'));
  const panels = {
    industri: document.getElementById('evalPanelIndustri'),
    sekolah: document.getElementById('evalPanelSekolah'),
    siswa: document.getElementById('evalPanelSiswa'),
  };

  evalTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.eval;
      updateTabSelection(evalTabs, 'eval', key);
      Object.entries(panels).forEach(([k, panel]) => {
        if (panel) panel.hidden = k !== key;
      });
      if (key === 'industri') threeDirector?.syncSize();
    });
  });

  const shiftPlanTabs = Array.from(document.querySelectorAll('[data-shift-plan]'));
  const shiftPlanVisual = document.getElementById('shiftPlanVisual');

  shiftPlanTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.shiftPlan;
      updateTabSelection(shiftPlanTabs, 'shiftPlan', mode);
      threeDirector?.setSlideState(12, 'shiftPlan', mode);
      if (!shiftPlanVisual) return;

      shiftPlanVisual.textContent = '';
      if (mode === 'now') {
        const block = document.createElement('div');
        block.className = 'shift-block is-long';
        const strong = document.createElement('strong');
        strong.textContent = '1 Sesi Penuh: 09.30 – 20.00 / 22.00 WIB';
        const span = document.createElement('span');
        span.textContent = '9,5 hingga >12 jam kerja tanpa pergantian · Risiko lelah';
        block.append(strong, span);
        shiftPlanVisual.appendChild(block);
      } else {
        const shifts = [
          ['Shift Pagi (~8 Jam): 09.30 – 17.30 WIB', 'Stamina & ketelitian perakitan tetap optimal'],
          ['Shift Siang (~8 Jam): 13.00 – 21.00 WIB', 'Menutup jam ramai toko & pesanan malam'],
        ];
        shifts.forEach(([heading, detail]) => {
          const block = document.createElement('div');
          block.className = 'shift-block is-balanced';
          const strong = document.createElement('strong');
          strong.textContent = heading;
          const span = document.createElement('span');
          span.textContent = detail;
          block.append(strong, span);
          shiftPlanVisual.appendChild(block);
        });
      }
    });
  });
}

/* --------------------------------------------------------------------------
   14. Slide 14: Competency Evidence Hub & Pustaka Modal
   -------------------------------------------------------------------------- */
const COMP_EVIDENCE = {
  rakit: {
    title: 'Bukti Lapangan: Perakitan Terstruktur',
    loc: 'Gudang Cisaranten',
    chips: ['4 Tahap SOP bebas benturan', 'Pemasangan inti di luar casing', 'Unit high-end @abahicanreal2'],
  },
  post: {
    title: 'Bukti Lapangan: Pengujian POST & BIOS',
    loc: 'Meja Uji Gudang & Toko',
    chips: ['Verifikasi putaran seluruh kipas', 'Cek display monitor tampil POST', 'Cek pembacaan CPU, RAM & NVMe'],
  },
  komunikasi: {
    title: 'Bukti Lapangan: Komunikasi Konsultasi',
    loc: 'Gerai Toko BTM Mall',
    chips: ['Bahasa awam NVMe vs HDD', 'Edukasi daya PSU sesuai VGA', 'Rekomendasi jalur upgrade'],
  },
  etos: {
    title: 'Bukti Lapangan: Ketelitian & Etos Kerja',
    loc: 'Toko & Gudang',
    chips: ['Manajemen kabel belakang tray', 'Keamanan part mahal bernilai tinggi', 'Disiplin rotasi harian'],
  },
};

function initCompetencyAndPustaka() {
  const tabs = Array.from(document.querySelectorAll('[data-comp]'));
  const titleEl = document.getElementById('compEvidenceTitle');
  const locEl = document.getElementById('compEvidenceLoc');
  const chipsEl = document.getElementById('compEvidenceChips');

  function selectComp(key) {
    const data = COMP_EVIDENCE[key];
    if (!data) return;
    updateTabSelection(tabs, 'comp', key);
    if (titleEl) titleEl.textContent = data.title;
    if (locEl) locEl.textContent = data.loc;
    renderCueChips(chipsEl, data.chips);
    threeDirector?.setSlideState(13, 'comp', key);
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => selectComp(tab.dataset.comp));
  });
  bridge.onCompSelect = selectComp;

  const openPustakaBtn = document.getElementById('openPustakaBtn');
  const pustakaDialog = document.getElementById('pustakaDialog');
  openPustakaBtn?.addEventListener('click', () => {
    if (pustakaDialog && !pustakaDialog.open) pustakaDialog.showModal();
  });
}

/* --------------------------------------------------------------------------
   15. Global: Speaker Cue Drawer Sync & Accessible Photo Lightbox
   -------------------------------------------------------------------------- */
const SPEAKER_CUES = [
  ['Perkenalkan tim PKL kelas XII TKJ-A SMK MedikaCom (Abdul Ghani, Gilang, Azmi, dan Viki) di Nenet Computer Bandung.', 'Tekankan periode 4 bulan penuh (20 Jul – 20 Nov 2026) serta pembimbing sekolah & industri.', 'Klik komponen pada model 3D motherboard di kanan atau putar sudut pandang 3D secara langsung.'],
  ['Jelaskan bisnis utama Nenet Computer (rakit, jual, upgrade, servis PC baru bergaransi resmi).', 'Klik node pada diagram untuk menunjukkan pemisahan peran Toko BTM (konsultasi) & Gudang (stok/rakit).', 'Sebutkan ekspansi omnichannel (Shopee, Tokopedia, IG, TikTok) yang menjangkau luar kota.'],
  ['Ceritakan sejarah singkat sejak ~2017 di sentra BTM Mall hingga punya gudang terpisah.', 'Klik tiap fase bulan (Jul–Agu sampai Nov) sesuai jurnal kegiatan di laporan.', 'Tunjukkan bahwa tugas berjalan secara rotasi aktif di dua lokasi.'],
  ['Sampaikan fakta masuk 09.30 WIB dan rata-rata pulang pukul 19.00–20.00 WIB.', 'Klik tab Pesanan Padat untuk menunjukkan kondisi mendekati 22.00 WIB (>12 jam).', 'Gunakan visual busur ini sebagai pengantar evaluasi jam kerja di akhir presentasi.'],
  ['Klik komponen pada meja kerja untuk menjelaskan cek kelengkapan sesuai lembar pesanan.', 'Soroti dua alat kerja andalan: obeng plus bermagnet dan cutter (segel & cable ties).', 'Tekankan kebiasaan cek fisik dan segel garansi sebelum membuka komponen.'],
  ['Jelaskan urutan 4 tahap secara kronologis agar pin CPU aman dan kabel tidak menghalangi VGA.', 'Ubah mode ke Foto Lapangan untuk membuktikan praktik langsung saat merakit di gudang.', 'Jika penguji bertanya soal standoff atau VGA terakhir, langsung klik tahap 2 dan 3.'],
  ['Gunakan simulator ini untuk memperagakan alur uji nyala awal (POST) di monitor & BIOS.', 'Klik tab RAM Kurang Rapat atau Kabel CPU Lepas untuk menjelaskan langkah troubleshooting.', 'Tekankan pemeriksaan kipas berputar, display tampil, dan terbaca di BIOS.'],
  ['Tunjukkan cara menggali kebutuhan konsumen di toko BTM (kantor, sekolah, gaming, editing).', 'Tekan tombol Jalankan Simulasi di panel kanan untuk memperagakan beda kecepatan NVMe vs HDD.', 'Jelaskan juga pentingnya PSU sesuai beban VGA dan menyisakan slot untuk upgrade.'],
  ICAN_PC_DATA.utama.cues,
  ['Gunakan filter kategori untuk menunjukkan bukti foto di gudang, toko, maupun bersama klien.', 'Klik foto mana pun untuk memperbesar di proyektor saat sesi tanya jawab.', 'Pastikan tetap ringkas dan arahkan perhatian penguji ke aktivitas teknis di foto.'],
  ['Perkenalkan usulan pertama: halaman simulasi rakit PC online agar konsultasi lebih cepat.', 'Ubah-ubah pilihan Platform/RAM/GPU atau klik Preset Kreator untuk demo langsung.', 'Tekankan bahwa output-nya membantu estimasi kebutuhan sebelum pelanggan datang atau chat WA.'],
  ['Jelaskan potensi paket perawatan berkala 6–12 bulan (cleaning, re-pasting, cek SSD & suhu).', 'Klik status kondisi debu vs pasca servis untuk memperlihatkan dampak suhu ke pelanggan.', 'Simulasikan scan QR QC Code untuk menunjukkan pencatatan riwayat unit dan garansi.'],
  ['Sampaikan kritik secara santun: lingkungan kerja positif, namun durasi >12 jam perlu penyesuaian.', 'Klik Usulan 2 Shift untuk memperlihatkan alternatif pembagian jam kerja ~8 jam yang realistis.', 'Buka tab Sekolah dan Adik Kelas untuk menyampaikan saran peningkatan praktik hardware terbaru.'],
  ['Klik keempat pilar kompetensi untuk merangkum keterampilan teknis dan soft-skill yang didapat.', 'Tunjukkan kaitan antara SOP 4 tahap, uji POST, komunikasi pelanggan, dan etos kerja.', 'Jika penguji menanyakan sumber teori atau ringkasan jurnal, klik tombol Daftar Pustaka & Jurnal.'],
  ['Ucapkan terima kasih kepada Kepala Sekolah Ibu Iis Ismawati, pembimbing, pimpinan DUDI, dan penguji.', 'Gunakan tombol Lompat Cepat Topik Penguji jika ada pertanyaan teknis spesifik dari penguji.', 'Tekan G kapan saja untuk melihat seluruh peta 15 slide secara cepat.'],
];

function initSpeakerCueSync() {
  const titleEl = document.getElementById('speakerDrawerTitle');
  const listEl = document.getElementById('speakerCueList');
  if (!titleEl || !listEl) return;

  function renderCues(idx) {
    const num = String(idx + 1).padStart(2, '0');
    let cues = SPEAKER_CUES[idx] || [];
    let labelSuffix = '';

    if (idx === 8) {
      const pcData = ICAN_PC_DATA[activeIcanPc] || ICAN_PC_DATA.utama;
      cues = pcData.cues;
      labelSuffix = ` · ${pcData.cueLabel}`;
    }

    titleEl.textContent = `Cue Bicara · Slide ${num}${labelSuffix}`;
    listEl.textContent = '';
    cues.forEach((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      listEl.appendChild(li);
    });
  }

  const getActiveIndex = () => Number(document.querySelector('.slide.is-active')?.dataset.slide || 0);
  renderCues(getActiveIndex());

  window.addEventListener('slidechange', (e) => {
    renderCues(e.detail?.index ?? 0);
  });

  window.addEventListener('icanpcchange', () => {
    if (getActiveIndex() === 8) {
      renderCues(8);
    }
  });
}

function initLightbox() {
  const triggers = Array.from(document.querySelectorAll('[data-lightbox-src]'));
  const dialog = document.getElementById('lightboxDialog');
  const imgEl = document.getElementById('lightboxImg');
  const captionEl = document.getElementById('lightboxCaption');
  const prevBtn = document.getElementById('lightboxPrevBtn');
  const nextBtn = document.getElementById('lightboxNextBtn');
  if (!triggers.length || !dialog || !imgEl || !captionEl) return;

  let activePhotoIndex = 0;

  function getAvailableTriggers() {
    return triggers.filter((el) => !el.hidden);
  }

  function showPhoto(targetEl) {
    const available = getAvailableTriggers();
    if (!available.length) return;
    activePhotoIndex = Math.max(0, available.indexOf(targetEl));
    const item = available[activePhotoIndex];
    const sourceImg = item.querySelector('img');
    imgEl.src = item.dataset.lightboxSrc;
    imgEl.alt = sourceImg?.alt || item.dataset.lightboxCaption || 'Dokumentasi foto PKL';
    captionEl.textContent = item.dataset.lightboxCaption || '';
  }

  function stepPhoto(delta) {
    const available = getAvailableTriggers();
    if (!available.length) return;
    activePhotoIndex = (activePhotoIndex + delta + available.length) % available.length;
    showPhoto(available[activePhotoIndex]);
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      showPhoto(trigger);
      if (!dialog.open) dialog.showModal();
    });
  });

  prevBtn?.addEventListener('click', () => stepPhoto(-1));
  nextBtn?.addEventListener('click', () => stepPhoto(1));

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepPhoto(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepPhoto(-1);
    }
  });
}

initPcbBlueprint();
initLocationTopology();
initMonthScrubber();
initWorkdayArc();
initHardwareWorkbench();
initAssemblyBlueprint();
initPostSimulator();
initClientAndEduDemos();
initAbahIcanDualShowcase();
initGalleryFilter();
initPcConfigurator();
initMaintenanceAndQr();
initEvaluationPanels();
initCompetencyAndPustaka();
initSpeakerCueSync();
initLightbox();
threeDirector = initThreePresentation(bridge);
