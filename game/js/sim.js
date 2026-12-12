'use strict';
const SIM = (() => {
  const D = DATA;
  const W = D.SCREEN.w, H = D.SCREEN.h;

  function create() {
    const buf = new Uint8Array(W * H * 4); // RGBA, starts transparent→white on export
    // default white canvas
    for (let i = 0; i < W * H; i++) { buf[i * 4] = 255; buf[i * 4 + 1] = 255; buf[i * 4 + 2] = 255; buf[i * 4 + 3] = 255; }
    return {
      w: W, h: H, buf,
      tool: 'pen', color: 6, brush: 2,      // color index into COLORS
      undo: [], strokes: 0,
      last: null, drawing: false,
    };
  }
  function snapshot(s) { return s.buf.slice(); }
  function restore(s, snap) { s.buf.set(snap); }
  function pushUndo(s) { s.undo.push(snapshot(s)); if (s.undo.length > 30) s.undo.shift(); }
  function hexToRgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  }
  function setPx(s, x, y, rgba) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    s.buf[i] = rgba[0]; s.buf[i + 1] = rgba[1]; s.buf[i + 2] = rgba[2]; s.buf[i + 3] = 255;
  }
  function stamp(s, x, y) {
    const size = s.tool === 'eraser' ? s.brush * 2 : s.brush;
    const col = s.tool === 'eraser' ? [255, 255, 255] : hexToRgb(D.COLORS[s.color]);
    const r = Math.max(0, Math.floor(size / 2));
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r * r + r) setPx(s, x + dx, y + dy, col);
    }
  }
  function line(s, x0, y0, x1, y1) {
    // pointer positions are fractional; the loop below only ends on whole pixels
    x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.floor(x1); y1 = Math.floor(y1);
    // Bresenham with stamps for smooth strokes
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, x = x0, y = y0;
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const gap = Math.max(1, Math.floor(steps / 400)); // stamp every N px
    let n = 0;
    for (;;) {
      if (n++ % gap === 0) stamp(s, x, y);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
    stamp(s, x1, y1);
  }
  function down(s, x, y) {
    pushUndo(s);
    s.drawing = true; s.strokes++;
    s.last = { x, y };
    stamp(s, x, y);
  }
  function move(s, x, y) {
    if (!s.drawing || !s.last) return;
    line(s, s.last.x, s.last.y, x, y);
    s.last = { x, y };
  }
  function up(s) { s.drawing = false; s.last = null; }
  function floodFill(s, x, y) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    pushUndo(s); s.strokes++;
    const i0 = (y * W + x) * 4;
    const tr = s.buf[i0], tg = s.buf[i0 + 1], tb = s.buf[i0 + 2];
    const col = s.tool === 'eraser' ? [255, 255, 255] : hexToRgb(D.COLORS[s.color]);
    if (tr === col[0] && tg === col[1] && tb === col[2]) return;
    const stack = [[x, y]];
    const seen = new Uint8Array(W * H);
    while (stack.length) {
      const [cx, cy] = stack.pop();
      if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue;
      const idx = cy * W + cx;
      if (seen[idx]) continue;
      const i = idx * 4;
      if (s.buf[i] !== tr || s.buf[i + 1] !== tg || s.buf[i + 2] !== tb) continue;
      seen[idx] = 1;
      s.buf[i] = col[0]; s.buf[i + 1] = col[1]; s.buf[i + 2] = col[2]; s.buf[i + 3] = 255;
      stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
  }
  function undo(s) {
    const snap = s.undo.pop();
    if (snap) { restore(s, snap); return true; }
    return false;
  }
  function clear(s) { pushUndo(s); for (let i = 0; i < W * H; i++) { s.buf[i * 4] = 255; s.buf[i * 4 + 1] = 255; s.buf[i * 4 + 2] = 255; s.buf[i * 4 + 3] = 255; } }
  function toDataURL(s) {
    // PPM→data URL via canvas-free approach: return raw base64 PNG impossible w/o canvas;
    // browser path uses canvas; headless returns a simple marker + checksum.
    if (typeof document === 'undefined') {
      let h = 0; for (let i = 0; i < s.buf.length; i += 97) h = (h * 31 + s.buf[i]) >>> 0;
      return 'paint-checksum:' + h.toString(16);
    }
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const cx = c.getContext('2d');
    const img = cx.createImageData(W, H); img.data.set(s.buf); cx.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }
  return { create, down, move, up, floodFill, undo, clear, toDataURL, hexToRgb, stamp };
})();
if (typeof module !== 'undefined') module.exports = SIM;
