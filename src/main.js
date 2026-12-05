import './styles/main.css';
import { Experience } from './world/Experience.js';
import { Soundscape } from './audio/Soundscape.js';
import { UIController } from './ui/UIController.js';

const root = document.getElementById('webgl-root');
const soundscape = new Soundscape();

let ui = null;

const experience = new Experience({
  container: root,
  onReady: (pct, done) => ui?.updatePreloader(pct, done),
  onProgress: (progress, activeIdx) => ui?.updateProgress(progress, activeIdx),
  onChapterChange: (idx, chapter) => ui?.updateChapter(idx, chapter),
  onMemoryClick: (idx) => ui?.openMemoryModal(idx),
  onCakeClick: () => ui?.handleCakeCut(),
  onHoverState: (state) => ui?.setCursorState(state),
});

ui = new UIController({ experience, soundscape });

// Ensure preloader reaches 100% smoothly even if asset callbacks resolve synchronously
setTimeout(() => ui.updatePreloader(100, true), 450);
