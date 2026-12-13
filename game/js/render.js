'use strict';
// Twin Screen Doodle — canvas renderer.
// Dual "handheld" screens: bottom = touch paint surface + toolbar,
// top = live preview monitor. Hit zones must match game.js handleToolbar.
const RENDER = (() => {
  const D = DATA;
  let ctx, top;
  function init(cv, topCv) { ctx = cv.getContext('2d'); top = topCv.getContext('2d'); }
  let buffer;
  // putImageData ignores the canvas transform, so copy through a canvas that drawImage can scale
  function blit(s, target) {
    if (!buffer) { buffer = document.createElement('canvas'); buffer.width = s.w; buffer.height = s.h; }
    const b = buffer.getContext('2d'), img = b.createImageData(s.w, s.h);
    img.data.set(s.buf); b.putImageData(img, 0, 0);
    target.imageSmoothingEnabled = false; target.drawImage(buffer, 0, 0);
  }

  const C = {
    bg: '#0b0f16', panel: '#141a26', panel2: '#1b2434', line: '#2b3a52',
    txt: '#e8eef8', dim: '#8fa0bc', accent: '#ffd54f', accentDim: '#8a6d1f',
    danger: '#ff6b6b', ok: '#7ee08a',
  };
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function btn(c, x, y, w, h, on, col) {
    rr(c, x, y, w, h, 6); c.fillStyle = on ? (col || C.accent) : C.panel2; c.fill();
    c.strokeStyle = on ? 'rgba(0,0,0,0.4)' : C.line; c.lineWidth = 1.5; c.stroke();
    if (on) { c.fillStyle = 'rgba(255,255,255,0.25)'; rr(c, x + 2, y + 2, w - 4, h * 0.4, 5); c.fill(); }
  }
  function label(c, str, x, y, size, col, bold) {
    c.font = (bold ? 'bold ' : '') + size + 'px "Trebuchet MS","Segoe UI",sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(str, x, y);
  }

  // ---------- bottom: paint surface ----------
  function drawPaint(s) {
    // page behind artwork
    ctx.fillStyle = '#101418'; ctx.fillRect(0, 0, 512, 384);
    ctx.save(); ctx.scale(2, 2); blit(s, ctx); ctx.restore();

    // toolbar strip
    const TY = 340, TH = 44;
    const g = ctx.createLinearGradient(0, TY, 0, 384);
    g.addColorStop(0, '#232f42'); g.addColorStop(1, '#161e2c');
    ctx.fillStyle = g; ctx.fillRect(0, TY, 512, TH);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, TY, 512, 1.5);

    // tool buttons — hit zones: x 20..296 step 92 (y>352), undo 430-500, clear 500+
    const tools = [['PEN', 'pen'], ['FILL', 'fill'], ['ERASER', 'eraser']];
    tools.forEach((t, i) => {
      const x = 16 + i * 94, on = s.tool === t[1];
      btn(ctx, x, TY + 8, 86, 20, on, t[1] === 'eraser' ? '#9fb4d0' : C.accent);
      label(ctx, t[0], x + 43, TY + 18, 9, on ? '#1a1408' : C.txt, true);
      // tiny icon dot
      ctx.fillStyle = on ? 'rgba(0,0,0,0.5)' : C.dim;
      ctx.beginPath(); ctx.arc(x + 12, TY + 18, 3, 0, 7); ctx.fill();
    });
    // UNDO / CLEAR
    btn(ctx, 428, TY + 8, 68, 20, false); label(ctx, 'UNDO', 462, TY + 18, 9, C.txt, true);
    btn(ctx, 502, TY + 8, 60, 20, false, '#5a3a44'); label(ctx, 'CLEAR', 532, TY + 18, 9, '#ffb0b0', true);

    // color row — hit zone y 330..352, x 60.., swatch 20px at 26px pitch
    label(ctx, 'COLORS', 30, TY - 9, 8, C.dim, true);
    D.COLORS.forEach((c, i) => {
      const x = 60 + i * 26, y = TY - 24;
      ctx.fillStyle = c; ctx.fillRect(x, y, 20, 14);
      ctx.strokeStyle = i === s.color && s.tool !== 'eraser' ? '#fff' : 'rgba(0,0,0,0.6)';
      ctx.lineWidth = i === s.color && s.tool !== 'eraser' ? 2 : 1; ctx.strokeRect(x + 0.5, y + 0.5, 19, 13);
    });
    // brush sizes — decorative (keyboard 1-4)
    D.BRUSHES.forEach((b, i) => {
      const on = s.brush === b;
      ctx.fillStyle = on ? C.accent : C.dim;
      ctx.beginPath(); ctx.arc(496 + i * 14, TY - 17, Math.max(1.5, b / 3), 0, 7); ctx.fill();
      label(ctx, String(i + 1), 496 + i * 14, TY + 12, 8, on ? C.accent : C.dim);
    });
    // eraser hint
    if (s.tool === 'eraser') label(ctx, 'ERASER', 300, TY + 18, 9, '#9fb4d0', true);
    if (s.tool === 'fill') label(ctx, 'FILL', 300, TY + 18, 9, '#8fd0ff', true);
  }

  // ---------- top: preview monitor ----------
  function drawTop(s) {
    top.fillStyle = '#070a10'; top.fillRect(0, 0, 512, 384);
    // screen bezel
    const bx = 28, by = 34, bw = 456, bh = 316;
    {
      top.fillStyle = '#1a2230'; rr(top, bx - 8, by - 8, bw + 16, bh + 16, 10); top.fill();
      top.strokeStyle = '#33415c'; top.lineWidth = 2; top.stroke();
      // LCD area
      top.fillStyle = '#0d1119'; rr(top, bx, by, bw, bh, 6); top.fill();
      top.save(); rr(top, bx, by, bw, bh, 6); top.clip();
      top.fillStyle = '#101418'; top.fillRect(bx, by, bw, bh);
      top.imageSmoothingEnabled = false;
      // fit 256x192 into area preserving aspect
      const sc = Math.min(bw / 256, bh / 192), ox = bx + (bw - 256 * sc) / 2, oy = by + (bh - 192 * sc) / 2;
      top.save(); top.translate(ox, oy); top.scale(sc * 2, sc * 2); blit(s, top); top.restore();
      // scanlines + vignette
      top.fillStyle = 'rgba(0,0,0,0.10)';
      for (let y = by; y < by + bh; y += 4) top.fillRect(bx, y, bw, 1.5);
      const vg = top.createRadialGradient(bx + bw / 2, by + bh / 2, bh * 0.3, bx + bw / 2, by + bh / 2, bh * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
      top.fillStyle = vg; top.fillRect(bx, by, bw, bh);
      top.restore();
      // status bar under screen
      top.fillStyle = '#0d1420'; top.fillRect(bx, by + bh + 6, bw, 40);
      top.strokeStyle = '#22304a'; top.beginPath(); top.moveTo(bx, by + bh + 6); top.lineTo(bx + bw, by + bh + 6); top.stroke();
      // brand + readout
      label(top, 'TWIN SCREEN DOODLE', bx + 12, by + bh + 18, 11, C.accent, true);
      top.textAlign = 'right';
      top.font = '10px "Trebuchet MS",sans-serif'; top.fillStyle = C.dim;
      top.fillText(`tool:${s.tool} color:${D.COLORS[s.color]} brush:${s.brush}`, bx + bw - 12, by + bh + 16);
      top.fillText(`strokes:${s.strokes} undo:${s.undo.length}`, bx + bw - 12, by + bh + 32);
      // blinking REC dot
      if ((Date.now() / 500 | 0) % 2 === 0) { top.fillStyle = C.danger; top.beginPath(); top.arc(bx + bw - 12, by + bh + 24, 3, 0, 7); top.fill(); }
    }
    // corner screws
    top.fillStyle = '#3a4a66';
    for (const [sx, sy] of [[bx - 8, by - 8], [bx + bw + 8, by - 8], [bx - 8, by + bh + 8], [bx + bw + 8, by + bh + 8]]) {
      top.beginPath(); top.arc(sx, sy, 3, 0, 7); top.fill();
    }
    top.fillStyle = C.dim; top.font = '9px monospace'; top.textAlign = 'center';
    top.fillText('PREVIEW MONITOR', 256, 20);
  }

  function draw(s) {
    drawPaint(s);
    drawTop(s);
  }
  return { init, draw, blit };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
