// IntroModal.js — The "About this constellation" box: shown on the first visit,
// reopened with the ? button. (Moved here from an inline <script> in index.html
// so the Content Security Policy can forbid inline scripts.)

const STORAGE_KEY = 'constellation_hide_intro';

// localStorage can throw (e.g. blocked storage inside an embedded iframe),
// so reading and writing it never takes the modal down with it
const getHidden = () => {
  try { return localStorage.getItem(STORAGE_KEY) === 'true'; } catch { return false; }
};
const setHidden = () => {
  try { localStorage.setItem(STORAGE_KEY, 'true'); } catch { /* ignore */ }
};

export function initIntroModal() {
  const modal = document.getElementById('intro-modal');
  const closeBtn = document.getElementById('intro-modal-close');
  const checkbox = document.getElementById('dont-show-again');
  const helpBtn = document.getElementById('help-toggle');
  if (!modal || !closeBtn || !helpBtn) return;

  const openModal = () => modal.classList.remove('hidden');
  const closeModal = () => {
    if (checkbox?.checked) setHidden();
    modal.classList.add('hidden');
  };

  closeBtn.addEventListener('click', closeModal);
  helpBtn.addEventListener('click', openModal);

  // Dismiss on backdrop click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // Dismiss with Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
  });

  // Show on first visit (after a brief pause for the scene to start loading)
  if (!getHidden()) setTimeout(openModal, 600);
}
