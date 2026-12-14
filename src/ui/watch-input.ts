/**
 * Keeps two facts about the device on the root element, for CSS to use:
 * - `data-input`: whether the last action came from the keyboard, so that feedback can appear without motion.
 * - `--keyboard`: how much of the page an on-screen keyboard covers. Android resizes the page itself, iOS does not.
 */
export function watchInput(): void {
  const root = document.documentElement;
  window.addEventListener('keydown', () => { root.dataset.input = 'keyboard'; }, true);
  window.addEventListener('pointerdown', () => { root.dataset.input = 'pointer'; }, true);

  const view = window.visualViewport;
  if (!view) return;
  const update = () => {
    // Zooming in also shrinks the visible part of the page, but no keyboard is open then.
    const covered = view.scale > 1.01 ? 0 : window.innerHeight - view.height - view.offsetTop;
    root.style.setProperty('--keyboard', `${Math.max(0, Math.round(covered))}px`);
  };
  view.addEventListener('resize', update);
  view.addEventListener('scroll', update);
}
