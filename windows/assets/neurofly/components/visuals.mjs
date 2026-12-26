/** Enhance an already static, accessible scene with pointer parallax.
 * Call after the scene mounts; returns a teardown function.
 * No global listeners survive teardown. Touch and reduced motion stay static.
 */
export function mountNeuroVisuals(scene) {
  if (!scene || typeof scene.addEventListener !== 'function') throw new TypeError('Expected a scene element');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(pointer: fine)');
  let frame = 0, x = 0, y = 0;
  const apply = () => {
    frame = 0;
    scene.style.setProperty('--nf-x', String(x));
    scene.style.setProperty('--nf-y', String(y));
  };
  const reset = () => { x = y = 0; if (frame) cancelAnimationFrame(frame); apply(); };
  const move = event => {
    if (media.matches || !pointer.matches) return;
    const rect = scene.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - .5) * 2));
    y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - .5) * 2));
    if (!frame) frame = requestAnimationFrame(apply);
  };
  scene.addEventListener('pointermove', move, {passive:true});
  scene.addEventListener('pointerleave', reset);
  media.addEventListener('change', reset);
  pointer.addEventListener('change', reset);
  return () => {
    scene.removeEventListener('pointermove', move);
    scene.removeEventListener('pointerleave', reset);
    media.removeEventListener('change', reset);
    pointer.removeEventListener('change', reset);
    reset();
  };
}
