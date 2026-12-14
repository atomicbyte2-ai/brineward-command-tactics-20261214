// Mouse and keyboard input, scaled into the 1280x800 logical canvas.
// Click select / move / attack, hover previews, Tab cycles ready wardens,
// 1-3 abilities and wait, Space ends turn, D danger zone, arrows + Enter
// drive the keyboard cursor, Esc cancels or pauses.

export function attachInput(canvas, handlers) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
  }
  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    handlers.onMove(p.x, p.y);
  });
  canvas.addEventListener('click', (event) => {
    const p = toLogical(event);
    handlers.onClick(p.x, p.y);
  });
  window.addEventListener('keydown', (event) => {
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    handlers.onKey(event.code, event.key);
  });
}
