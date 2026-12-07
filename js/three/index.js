import { ThreeStageDirector } from './stage.js';
import { registerPart1Scenes } from './scenes-part1.js';
import { registerPart2Scenes } from './scenes-part2.js';
import { registerPart3Scenes } from './scenes-part3.js';

/**
 * Initialize the single-WebGLRenderer 3D presentation engine across all 15 slides.
 */
export function initThreePresentation(callbacks = {}) {
  const director = new ThreeStageDirector();

  if (!director.supported) {
    document.body.classList.add('no-webgl');
    return null;
  }

  registerPart1Scenes(director, callbacks);
  registerPart2Scenes(director, callbacks);
  registerPart3Scenes(director, callbacks);

  window.addEventListener('slidechange', (e) => {
    const idx = e.detail?.index ?? 0;
    director.mountToSlide(idx);
  });

  const activeSlide = document.querySelector('.slide.is-active');
  const initialIdx = Number(activeSlide?.dataset.slide || 0);
  director.mountToSlide(initialIdx);

  return director;
}
