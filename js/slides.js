/**
 * Slide deck controller with interruptible WAAPI directional transitions,
 * keyboard/swipe navigation, URL hash sync, speaker cue drawer, laser pointer,
 * and accessible 15-slide overview.
 */

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const DUR_IN = 320;
const DUR_OUT = 220;

const slides = Array.from(document.querySelectorAll('.slide'));
const totalSlides = slides.length;

const progressFill = document.getElementById('progressFill');
const currentSlideNum = document.getElementById('currentSlideNum');
const totalSlideNum = document.getElementById('totalSlideNum');
const prevSlideBtn = document.getElementById('prevSlideBtn');
const nextSlideBtn = document.getElementById('nextSlideBtn');
const slideAnnouncer = document.getElementById('slideAnnouncer');
const overviewDialog = document.getElementById('overviewDialog');
const overviewGrid = document.getElementById('overviewGrid');
const startDeckBtn = document.getElementById('startDeckBtn');
const restartDeckBtn = document.getElementById('restartDeckBtn');
const speakerDrawer = document.getElementById('speakerDrawer');
const toggleNotesBtn = document.getElementById('toggleNotesBtn');
const toggleLaserBtn = document.getElementById('toggleLaserBtn');
const laserDot = document.getElementById('laserDot');

const defenseTimer = document.getElementById('defenseTimer');
const timerToggleBtn = document.getElementById('timerToggleBtn');
const timerDisplay = document.getElementById('timerDisplay');
const timerStatusLabel = document.getElementById('timerStatusLabel');
const timerResetBtn = document.getElementById('timerResetBtn');
const timerSoundBtn = document.getElementById('timerSoundBtn');
const timerTestBtn = document.getElementById('timerTestBtn');
const timerStopLabel = document.getElementById('timerStopLabel');
const timerAnnouncer = document.getElementById('timerAnnouncer');
const timerPlayIcon = timerToggleBtn?.querySelector('.timer-icon--play');
const timerPauseIcon = timerToggleBtn?.querySelector('.timer-icon--pause');
const timerSoundOnIcon = timerSoundBtn?.querySelector('.timer-sound-icon--on');
const timerSoundOffIcon = timerSoundBtn?.querySelector('.timer-sound-icon--off');

const DEFENSE_TOTAL_MS = 32 * 60 * 1000;
const TIMER_WARNING_MS = 5 * 60 * 1000;
const TIMER_HEADROOM_MS = 2 * 60 * 1000;
const TIMER_STORAGE_KEY = 'sidang-pkl-timer-v1';

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const activeAnimations = new WeakMap();

let currentIndex = 0;
let laserEnabled = false;
let toggleDefenseTimer = () => {};

/** Format two-digit slide number with leading zero. */
function padTwo(num) {
  return String(num).padStart(2, '0');
}

/** Cancel any in-flight WAAPI animations on an element. */
function cancelAnimations(el) {
  const prevAnim = activeAnimations.get(el);
  if (prevAnim) {
    prevAnim.cancel();
    activeAnimations.delete(el);
  }
}

/** Sync HUD theme, progress scale, counters, buttons, and overview active tile. */
function syncChrome(index) {
  const activeSlide = slides[index];
  const isDark = activeSlide.dataset.theme === 'dark';

  document.body.classList.toggle('is-dark-slide', isDark);

  if (progressFill) {
    progressFill.style.transform = `scaleX(${(index + 1) / totalSlides})`;
  }
  if (currentSlideNum) {
    currentSlideNum.textContent = padTwo(index + 1);
  }
  if (totalSlideNum) {
    totalSlideNum.textContent = padTwo(totalSlides);
  }
  if (prevSlideBtn) {
    prevSlideBtn.disabled = index === 0;
  }
  if (nextSlideBtn) {
    nextSlideBtn.disabled = index === totalSlides - 1;
  }

  const title = activeSlide.dataset.title || `Slide ${index + 1}`;
  if (slideAnnouncer) {
    slideAnnouncer.textContent = `Slide ${index + 1} dari ${totalSlides}: ${title}`;
  }

  if (overviewGrid) {
    overviewGrid.querySelectorAll('.overview-card').forEach((card, i) => {
      card.classList.toggle('is-current', i === index);
      card.setAttribute('aria-current', i === index ? 'page' : 'false');
    });
  }

  const targetHash = `#slide-${index + 1}`;
  if (window.location.hash !== targetHash) {
    history.replaceState(null, '', targetHash);
  }

  window.dispatchEvent(new CustomEvent('slidechange', { detail: { index, title } }));
}

/** Navigate to target slide index with directional spatial choreography. */
export function goToSlide(targetIndex, { immediate = false } = {}) {
  const clamped = Math.max(0, Math.min(totalSlides - 1, targetIndex));
  if (clamped === currentIndex && !immediate) return;

  const outgoing = slides[currentIndex];
  const incoming = slides[clamped];
  const direction = clamped > currentIndex ? 1 : -1;
  const reduceMotion = reducedMotionQuery.matches || immediate;

  slides.forEach((slide) => {
    cancelAnimations(slide);
    if (slide !== outgoing && slide !== incoming) {
      slide.classList.remove('is-active', 'is-transitioning');
      slide.style.opacity = '';
      slide.style.transform = '';
    }
  });

  currentIndex = clamped;
  incoming.scrollTop = 0;
  syncChrome(clamped);

  if (reduceMotion) {
    if (outgoing && outgoing !== incoming) {
      outgoing.classList.remove('is-active', 'is-transitioning');
      outgoing.style.opacity = '';
      outgoing.style.transform = '';
    }
    incoming.classList.add('is-active');
    incoming.style.opacity = '';
    incoming.style.transform = '';
    return;
  }

  if (outgoing && outgoing !== incoming) {
    outgoing.classList.remove('is-active');
    outgoing.classList.add('is-transitioning');

    const outAnim = outgoing.animate(
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        { opacity: 0, transform: `translate3d(${-28 * direction}px, 0, 0)` },
      ],
      { duration: DUR_OUT, easing: EASE_OUT, fill: 'forwards' }
    );

    activeAnimations.set(outgoing, outAnim);
    outAnim.onfinish = () => {
      outgoing.classList.remove('is-transitioning');
      outgoing.style.opacity = '';
      outgoing.style.transform = '';
      outAnim.cancel();
      activeAnimations.delete(outgoing);
    };
  }

  incoming.classList.add('is-active', 'is-transitioning');
  const inAnim = incoming.animate(
    [
      { opacity: 0, transform: `translate3d(${34 * direction}px, 0, 0)` },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' },
    ],
    { duration: DUR_IN, easing: EASE_OUT, fill: 'forwards' }
  );

  activeAnimations.set(incoming, inAnim);
  inAnim.onfinish = () => {
    incoming.classList.remove('is-transitioning');
    incoming.style.opacity = '';
    incoming.style.transform = '';
    inAnim.cancel();
    activeAnimations.delete(incoming);
  };
}

/** Toggle discreet speaker cue drawer visibility. */
function toggleSpeakerNotes(forceState) {
  if (!speakerDrawer) return;
  const shouldOpen = typeof forceState === 'boolean' ? forceState : speakerDrawer.hidden;
  speakerDrawer.hidden = !shouldOpen;
  if (toggleNotesBtn) {
    toggleNotesBtn.setAttribute('aria-pressed', String(shouldOpen));
  }
}

/** Toggle virtual laser pointer overlay for projector presentation. */
function toggleLaserPointer(forceState) {
  if (!laserDot) return;
  laserEnabled = typeof forceState === 'boolean' ? forceState : !laserEnabled;
  if (!laserEnabled) {
    laserDot.classList.remove('is-visible');
  }
  if (toggleLaserBtn) {
    toggleLaserBtn.setAttribute('aria-pressed', String(laserEnabled));
  }
}

/** Build Overview grid cards dynamically from slide sections. */
function initOverviewGrid() {
  if (!overviewGrid) return;
  overviewGrid.textContent = '';

  slides.forEach((slide, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'overview-card';

    const numSpan = document.createElement('span');
    numSpan.className = 'overview-num';
    numSpan.textContent = padTwo(index + 1);

    const titleSpan = document.createElement('span');
    titleSpan.className = 'overview-title';
    titleSpan.textContent = slide.dataset.title || `Slide ${index + 1}`;

    btn.append(numSpan, titleSpan);
    btn.addEventListener('click', () => {
      overviewDialog?.close();
      goToSlide(index);
    });
    overviewGrid.appendChild(btn);
  });
}

/** Wire modal open/close triggers cleanly. */
function initDialogs() {
  document.querySelectorAll('[data-open-overview]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      if (overviewDialog && !overviewDialog.open) {
        overviewDialog.showModal();
      }
    });
  });

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.closeDialog);
      target?.close();
    });
  });

  document.querySelectorAll('dialog.modal-dialog').forEach((dialog) => {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) {
        dialog.close();
      }
    });
  });
}

/** Wire keyboard, button, pointer, and swipe navigation. */
function initInputNavigation() {
  prevSlideBtn?.addEventListener('click', () => goToSlide(currentIndex - 1));
  nextSlideBtn?.addEventListener('click', () => goToSlide(currentIndex + 1));
  startDeckBtn?.addEventListener('click', () => goToSlide(1));
  restartDeckBtn?.addEventListener('click', () => goToSlide(0));

  document.querySelectorAll('[data-jump-slide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.jumpSlide);
      if (!Number.isNaN(idx)) goToSlide(idx);
    });
  });

  document.querySelectorAll('[data-toggle-notes]').forEach((btn) => {
    btn.addEventListener('click', () => toggleSpeakerNotes());
  });

  toggleLaserBtn?.addEventListener('click', () => toggleLaserPointer());

  window.addEventListener('pointermove', (e) => {
    if (!laserEnabled || !laserDot) return;
    laserDot.classList.add('is-visible');
    laserDot.style.transform = `translate3d(${e.clientX - 7}px, ${e.clientY - 7}px, 0)`;
  });

  document.addEventListener('pointerleave', () => {
    laserDot?.classList.remove('is-visible');
  });

  document.addEventListener('keydown', (e) => {
    const anyDialogOpen = Boolean(document.querySelector('dialog[open]'));
    const keyLower = e.key.toLowerCase();
    const tag = e.target?.tagName;
    const isEditable =
      e.target?.isContentEditable ||
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT';

    if (keyLower === 'g' && !e.metaKey && !e.ctrlKey && !e.altKey && !isEditable) {
      e.preventDefault();
      if (overviewDialog?.open) {
        overviewDialog.close();
      } else if (!anyDialogOpen) {
        overviewDialog?.showModal();
      }
      return;
    }

    if (keyLower === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey && !anyDialogOpen && !isEditable) {
      e.preventDefault();
      toggleSpeakerNotes();
      return;
    }

    if (keyLower === 'l' && !e.metaKey && !e.ctrlKey && !e.altKey && !anyDialogOpen && !isEditable) {
      e.preventDefault();
      toggleLaserPointer();
      return;
    }

    if (keyLower === 't' && !e.metaKey && !e.ctrlKey && !e.altKey && !anyDialogOpen && !isEditable) {
      e.preventDefault();
      toggleDefenseTimer();
      return;
    }

    if (e.key === 'Escape' && !anyDialogOpen && speakerDrawer && !speakerDrawer.hidden) {
      toggleSpeakerNotes(false);
      return;
    }

    if (anyDialogOpen || isEditable) return;

    const isInteractive =
      tag === 'BUTTON' ||
      tag === 'A' ||
      tag === 'INPUT' ||
      e.target?.getAttribute?.('role') === 'tab' ||
      e.target?.getAttribute?.('role') === 'button';

    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      goToSlide(currentIndex + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      goToSlide(currentIndex - 1);
    } else if (e.key === ' ' && !isInteractive) {
      e.preventDefault();
      goToSlide(currentIndex + 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      goToSlide(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goToSlide(totalSlides - 1);
    }
  });

  // Touch swipe support for mobile/tablet
  let touchStartX = 0;
  let touchStartY = 0;

  document.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1 || document.querySelector('dialog[open]')) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  document.addEventListener(
    'touchend',
    (e) => {
      if (e.changedTouches.length !== 1 || document.querySelector('dialog[open]')) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;

      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) goToSlide(currentIndex + 1);
        else goToSlide(currentIndex - 1);
      }
    },
    { passive: true }
  );
}

/** Attach loading & fallback handlers on all slide photos. */
function initImageStates() {
  document.querySelectorAll('.photo-frame img').forEach((img) => {
    const frame = img.closest('.photo-frame');
    if (!frame) return;

    if (img.complete) {
      if (img.naturalWidth === 0) frame.classList.add('is-error');
      return;
    }

    frame.classList.add('is-loading');
    img.addEventListener('load', () => {
      frame.classList.remove('is-loading', 'is-error');
    });
    img.addEventListener('error', () => {
      frame.classList.remove('is-loading');
      frame.classList.add('is-error');
    });
  });
}

/** Initialize slide state from URL hash (#slide-N) and respond to hash changes. */
function initInitialSlide() {
  const applyHash = (immediate = false) => {
    const match = window.location.hash.match(/^#slide-(\d+)$/);
    const idx = match ? Math.max(0, Math.min(totalSlides - 1, Number(match[1]) - 1)) : 0;
    goToSlide(idx, { immediate });
  };

  applyHash(true);
  window.addEventListener('hashchange', () => applyHash(false));
}

/** Initialize 32-minute defense countdown timer (30m defense + 2m headroom) with looping voice/chime alert. */
function initDefenseTimer() {
  if (!defenseTimer || !timerToggleBtn || !timerDisplay || !timerResetBtn) return;

  let isRunning = false;
  let remainingMs = DEFENSE_TOTAL_MS;
  let endTimestamp = 0;
  let tickInterval = 0;
  let lastPhase = 'idle';

  let audioCtx = null;
  let isMuted = false;
  let isAlarmRinging = false;
  let alarmSilencedForRun = false;
  let alarmSessionId = 0;
  let alarmCycleTimeout = 0;
  let isTestingAudio = false;
  let testTimeout = 0;

  function ensureAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function scheduleTone(ctx, freq, startOffset, duration, peakGain = 0.2) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playAlertChime(urgent = false) {
    if (isMuted) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (urgent) {
      scheduleTone(ctx, 880, 0, 0.24, 0.24);
      scheduleTone(ctx, 1174.66, 0.16, 0.24, 0.24);
      scheduleTone(ctx, 1318.51, 0.32, 0.38, 0.26);
      scheduleTone(ctx, 1760, 0.32, 0.32, 0.08);
    } else {
      scheduleTone(ctx, 783.99, 0, 0.22, 0.16);
      scheduleTone(ctx, 1046.5, 0.16, 0.34, 0.18);
    }
  }

  function cancelSpeech() {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancellation errors
      }
    }
  }

  function speakIndonesian(text, onComplete) {
    if (isMuted || !('speechSynthesis' in window)) {
      onComplete?.();
      return;
    }

    let settled = false;
    let fallbackTimer = 0;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      onComplete?.();
    };

    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume?.();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'id-ID';
      utter.rate = 0.96;
      utter.pitch = 1.0;
      utter.volume = 1.0;

      const voices = window.speechSynthesis.getVoices?.() || [];
      const idVoice =
        voices.find((v) => v.lang?.toLowerCase() === 'id-id') ||
        voices.find((v) => v.lang?.toLowerCase().startsWith('id'));
      if (idVoice) utter.voice = idVoice;

      utter.onend = finish;
      utter.onerror = finish;
      fallbackTimer = window.setTimeout(finish, 4200);
      window.speechSynthesis.speak(utter);
    } catch {
      finish();
    }
  }

  function syncAudioControls() {
    defenseTimer.dataset.muted = String(isMuted);
    defenseTimer.dataset.alarm = String(isAlarmRinging);

    if (timerSoundBtn) {
      const showOff = isMuted && !isAlarmRinging;
      if (timerSoundOnIcon) timerSoundOnIcon.hidden = showOff;
      if (timerSoundOffIcon) timerSoundOffIcon.hidden = !showOff;
      if (timerStopLabel) timerStopLabel.hidden = !isAlarmRinging;

      timerSoundBtn.setAttribute('aria-pressed', String(isMuted && !isAlarmRinging));
      timerSoundBtn.setAttribute(
        'aria-label',
        isAlarmRinging
          ? 'Hentikan suara alarm waktu habis'
          : isMuted
            ? 'Suara alarm dibisukan, klik untuk aktifkan'
            : 'Suara alarm aktif, klik untuk bisukan'
      );
      timerSoundBtn.title = isAlarmRinging
        ? 'Hentikan suara alarm'
        : isMuted
          ? 'Suara dibisukan · Klik untuk aktifkan'
          : 'Suara aktif · Klik untuk bisukan';
    }

    if (timerTestBtn) {
      timerTestBtn.setAttribute('aria-pressed', String(isTestingAudio));
    }
  }

  function stopTestAudio() {
    if (testTimeout) {
      clearTimeout(testTimeout);
      testTimeout = 0;
    }
    if (isTestingAudio) {
      isTestingAudio = false;
      if (!isAlarmRinging) cancelSpeech();
      syncAudioControls();
    }
  }

  function stopAlarmLoop() {
    alarmSessionId += 1;
    if (alarmCycleTimeout) {
      clearTimeout(alarmCycleTimeout);
      alarmCycleTimeout = 0;
    }
    if (isAlarmRinging) {
      isAlarmRinging = false;
      cancelSpeech();
    }
    syncAudioControls();
  }

  function runAlarmCycle(sessionId) {
    if (!isAlarmRinging || sessionId !== alarmSessionId || isMuted) return;
    playAlertChime(true);

    alarmCycleTimeout = window.setTimeout(() => {
      if (!isAlarmRinging || sessionId !== alarmSessionId || isMuted) return;
      speakIndonesian('Waktu 30 menit telah habis', () => {
        if (!isAlarmRinging || sessionId !== alarmSessionId || isMuted) return;
        alarmCycleTimeout = window.setTimeout(() => runAlarmCycle(sessionId), 1500);
      });
    }, 520);
  }

  function startAlarmLoop() {
    if (isAlarmRinging || isMuted || alarmSilencedForRun) return;
    stopTestAudio();
    isAlarmRinging = true;
    alarmSessionId += 1;
    const sessionId = alarmSessionId;
    syncAudioControls();
    runAlarmCycle(sessionId);
  }

  function formatTimer(ms) {
    if (ms <= -1000) {
      const overSec = Math.floor(Math.abs(ms) / 1000);
      const mins = Math.floor(overSec / 60);
      const secs = overSec % 60;
      return `-${padTwo(mins)}:${padTwo(secs)}`;
    }
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${padTwo(mins)}:${padTwo(secs)}`;
  }

  function getRemainingMs() {
    return isRunning ? endTimestamp - Date.now() : remainingMs;
  }

  function persistState() {
    try {
      if (!isRunning && remainingMs === DEFENSE_TOTAL_MS) {
        sessionStorage.removeItem(TIMER_STORAGE_KEY);
      } else {
        sessionStorage.setItem(
          TIMER_STORAGE_KEY,
          JSON.stringify({ isRunning, remainingMs, endTimestamp })
        );
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function announce(msg) {
    if (timerAnnouncer) {
      timerAnnouncer.textContent = msg;
    }
  }

  function renderTimer() {
    const rem = getRemainingMs();
    const formatted = formatTimer(rem);
    if (timerDisplay.textContent !== formatted) {
      timerDisplay.textContent = formatted;
    }

    let phase = 'idle';
    if (rem <= 0) {
      phase = 'overtime';
    } else if (rem <= TIMER_HEADROOM_MS) {
      phase = 'headroom';
    } else if (rem <= TIMER_WARNING_MS) {
      phase = 'warning';
    } else if (isRunning) {
      phase = 'running';
    } else if (rem < DEFENSE_TOTAL_MS) {
      phase = 'paused';
    }

    defenseTimer.dataset.state = phase;
    defenseTimer.dataset.running = String(isRunning);
    timerToggleBtn.setAttribute('aria-pressed', String(isRunning));
    if (timerPlayIcon) timerPlayIcon.hidden = isRunning;
    if (timerPauseIcon) timerPauseIcon.hidden = !isRunning;

    const isAtDefault = !isRunning && rem === DEFENSE_TOTAL_MS;
    timerResetBtn.disabled = isAtDefault;

    if (timerStatusLabel) {
      timerStatusLabel.textContent =
        phase === 'overtime'
          ? 'Waktu habis!'
          : phase === 'headroom'
            ? isRunning
              ? 'Cadangan 2m'
              : 'Cadangan · Dijeda'
            : phase === 'warning'
              ? isRunning
                ? 'Sisa < 5 menit'
                : 'Sisa < 5m · Dijeda'
              : isRunning
                ? 'Berjalan · 30+2m'
                : isAtDefault
                  ? 'Siap · 30m + 2m'
                  : 'Dijeda';
    }

    const statusLabel =
      phase === 'overtime'
        ? `Waktu habis (${formatted})`
        : phase === 'headroom'
          ? `Cadangan 2 menit (${formatted})`
          : phase === 'warning'
            ? `Mendekati batas 30 menit (${formatted})`
            : isRunning
              ? `Timer berjalan (${formatted})`
              : isAtDefault
                ? 'Timer siap 32 menit'
                : `Timer dijeda (${formatted})`;

    timerToggleBtn.setAttribute(
      'aria-label',
      isRunning ? `Jeda timer sidang, ${statusLabel} (T)` : `Mulai timer sidang, ${statusLabel} (T)`
    );
    timerToggleBtn.title = `${statusLabel} · 30m + 2m cadangan · Pintasan: T`;

    if (isRunning && phase !== lastPhase) {
      if (phase === 'warning') {
        announce('Perhatian, sisa waktu sidang 5 menit.');
      } else if (phase === 'headroom') {
        announce('Waktu utama 30 menit selesai, sisa 2 menit cadangan.');
        playAlertChime(false);
        window.setTimeout(() => {
          if (isRunning && !isAlarmRinging && !isMuted) {
            speakIndonesian('Waktu 30 menit telah habis, tersisa 2 menit cadangan');
          }
        }, 380);
      } else if (phase === 'overtime') {
        announce('Waktu sidang 32 menit telah habis.');
        startAlarmLoop();
      }
    }
    lastPhase = phase;
  }

  function startTicking() {
    if (tickInterval) return;
    tickInterval = window.setInterval(renderTimer, 250);
  }

  function stopTicking() {
    if (tickInterval) {
      clearInterval(tickInterval);
      tickInterval = 0;
    }
  }

  function startTimer() {
    if (isRunning) return;
    ensureAudioContext();
    stopTestAudio();
    isRunning = true;
    endTimestamp = Date.now() + remainingMs;
    persistState();
    startTicking();
    renderTimer();
    if (remainingMs <= 0 && !alarmSilencedForRun && !isMuted) {
      startAlarmLoop();
    }
    announce('Timer sidang dimulai.');
  }

  function pauseTimer() {
    if (!isRunning) return;
    remainingMs = endTimestamp - Date.now();
    isRunning = false;
    stopTicking();
    stopAlarmLoop();
    persistState();
    renderTimer();
    announce(`Timer sidang dijeda pada ${formatTimer(remainingMs)}.`);
  }

  function resetTimer() {
    isRunning = false;
    remainingMs = DEFENSE_TOTAL_MS;
    endTimestamp = 0;
    lastPhase = 'idle';
    alarmSilencedForRun = false;
    stopTicking();
    stopTestAudio();
    stopAlarmLoop();
    persistState();
    renderTimer();
    announce('Timer sidang direset ke 32 menit.');
  }

  toggleDefenseTimer = () => {
    if (isRunning) pauseTimer();
    else startTimer();
  };

  timerToggleBtn.addEventListener('click', toggleDefenseTimer);
  timerResetBtn.addEventListener('click', resetTimer);

  timerSoundBtn?.addEventListener('click', () => {
    ensureAudioContext();
    if (isAlarmRinging) {
      alarmSilencedForRun = true;
      stopAlarmLoop();
      announce('Suara alarm dihentikan.');
      return;
    }
    isMuted = !isMuted;
    if (isMuted) {
      stopTestAudio();
      cancelSpeech();
    }
    syncAudioControls();
  });

  timerTestBtn?.addEventListener('click', () => {
    ensureAudioContext();
    if (isTestingAudio) {
      stopTestAudio();
      return;
    }
    if (isAlarmRinging) {
      alarmSilencedForRun = true;
      stopAlarmLoop();
    }
    isMuted = false;
    isTestingAudio = true;
    syncAudioControls();
    playAlertChime(true);
    testTimeout = window.setTimeout(() => {
      if (!isTestingAudio) return;
      speakIndonesian('Waktu 30 menit telah habis', () => {
        isTestingAudio = false;
        syncAudioControls();
      });
    }, 520);
  });

  if ('speechSynthesis' in window) {
    window.speechSynthesis.getVoices?.();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      window.speechSynthesis.getVoices?.();
    });
  }

  try {
    const raw = sessionStorage.getItem(TIMER_STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (typeof saved.remainingMs === 'number' && Number.isFinite(saved.remainingMs)) {
        remainingMs = saved.remainingMs;
      }
      if (saved.isRunning && typeof saved.endTimestamp === 'number' && Number.isFinite(saved.endTimestamp)) {
        isRunning = true;
        endTimestamp = saved.endTimestamp;
        startTicking();
      }
    }
  } catch {
    // Fallback to clean 32:00 initial state
  }

  syncAudioControls();
  renderTimer();
}

initOverviewGrid();
initDialogs();
initDefenseTimer();
initInputNavigation();
initImageStates();
initInitialSlide();
