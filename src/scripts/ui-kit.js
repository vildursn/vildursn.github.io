export const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const openers = new WeakMap();

export function openDlg(d, onOpen) {
  openers.set(d, document.activeElement);
  if (onOpen) onOpen();
  d.showModal();
}

export function wireDlg(d, prev, next, outside, onClose) {
  d.addEventListener('close', () => {
    if (onClose) onClose();
    const o = openers.get(d);
    openers.delete(d);
    if (o && o !== document.body && o.isConnected) o.focus({ preventScroll: true });
  });
  d.addEventListener('click', (e) => {
    if (e.target === d || (outside && e.target.matches(outside))) d.close();
  });
  d.querySelector('.x').addEventListener('click', () => d.close());
  d.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prev();
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    }
  });
  let x0 = null;
  d.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  d.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 40) (dx < 0 ? next : prev)();
  }, { passive: true });
}
