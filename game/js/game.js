'use strict';
(function () {
  const D = DATA;
  const cv = document.getElementById('paint');
  const top = document.getElementById('top');
  RENDER.init(cv, top);
  const s = SIM.create();
  // load saved artwork
  try { const sv = localStorage.getItem('dspaint_save'); if (sv) { const a = JSON.parse(sv); if (a.buf) { s.buf.set(new Uint8Array(a.buf)); s.strokes = a.strokes || 0; } } } catch (e) {}
  let dirty = true;
  function toPaint(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 256, y: (e.clientY - r.top) / r.height * 192 };
  }
  cv.addEventListener('pointerdown', (e) => {
    const p = toPaint(e);
    // toolbar zones (bottom 44px of 384 → y>340 screen → paint y>170)
    const gy = (e.clientY - cv.getBoundingClientRect().top) / cv.getBoundingClientRect().height * 384;
    if (gy > 340) { handleToolbar(e); return; }
    if (s.tool === 'fill') SIM.floodFill(s, p.x, p.y);
    else { SIM.down(s, p.x, p.y); }
    dirty = true;
  });
  cv.addEventListener('pointermove', (e) => {
    if (!s.drawing) return;
    const p = toPaint(e); SIM.move(s, p.x, p.y); dirty = true;
  });
  window.addEventListener('pointerup', () => { if (s.drawing) { SIM.up(s); save(); dirty = true; } });
  function handleToolbar(e) {
    const r = cv.getBoundingClientRect();
    const gx = (e.clientX - r.left) / r.width * 512;
    const gy = (e.clientY - r.top) / r.height * 384;
    // tools row y≈366
    if (gy > 352) {
      const tools = ['pen', 'fill', 'eraser'];
      const idx = Math.floor((gx - 20) / 92);
      if (idx >= 0 && idx < 3) { s.tool = tools[idx]; dirty = true; return; }
      if (gx > 430) { // undo / clear
        if (gx < 500) { SIM.undo(s); } else { SIM.clear(s); }
        save(); dirty = true; return;
      }
    }
    if (gy > 330 && gy <= 352 && gx > 50 && gx < 460) {
      const i = Math.floor((gx - 60) / 26);
      if (i >= 0 && i < D.COLORS.length) { s.color = i; s.tool = 'pen'; dirty = true; return; }
    }
    // brush sizes row? bottom-right small buttons handled above; brushes on same row as colors? keep simple: 1/2/3 keys
  }
  window.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= '4') { s.brush = D.BRUSHES[+e.key - 1]; dirty = true; }
    if (e.key === 'z' || e.key === 'Z') { SIM.undo(s); save(); dirty = true; }
    if (e.key === 'e' || e.key === 'E') { s.tool = s.tool === 'eraser' ? 'pen' : 'eraser'; dirty = true; }
    if (e.key === 'f' || e.key === 'F') { s.tool = s.tool === 'fill' ? 'pen' : 'fill'; dirty = true; }
    if (e.key === 's' || e.key === 'S') save();
  });
  function save() {
    try { localStorage.setItem('dspaint_save', JSON.stringify({ buf: Array.from(s.buf), strokes: s.strokes })); } catch (e) {}
  }
  function frame() { if (dirty) { RENDER.draw(s); dirty = false; } requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
})();
