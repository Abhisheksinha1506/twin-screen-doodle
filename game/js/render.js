'use strict';
/* Twin Screen Doodle renderer: two screens of a handheld sketchbook. The
   top screen hangs the drawing in a gallery frame with a status strip; the
   bottom screen is the canvas with a tool dock whose buttons sit exactly on
   the areas game.js listens to. Reads the state and draws it; it never
   changes the rules.

   Each canvas keeps its 512 x 384 stage at a fixed shape, because game.js
   turns pointer positions into paint positions with that size. */
const RENDER = (() => {
  const D = DATA;
  const SW = 512, SH = 384;
  const DOCK = 44;
  const INK = '#0c1018';
  const UI = "'Trebuchet MS',Verdana,sans-serif";
  const TOOLS = [['pen', 'Pen'], ['fill', 'Fill'], ['eraser', 'Eraser']];
  let ctx, top, buffer, last = null;

  function init(cv, topCv) {
    ctx = cv.getContext('2d'); top = topCv.getContext('2d');
    window.addEventListener('resize', () => { if (last) draw(last); });
  }

  /** Sizes one canvas to its CSS box and maps the 512 x 384 stage onto it. */
  function begin(g) {
    const c = g.canvas, ratio = Math.min(2, window.devicePixelRatio || 1), r = c.getBoundingClientRect();
    const pw = Math.max(1, Math.round((r.width || SW) * ratio)), ph = Math.max(1, Math.round((r.height || SH) * ratio));
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    const k = Math.min(pw / SW, ph / SH);
    g.setTransform(k, 0, 0, k, 0, 0);
    g.globalAlpha = 1; g.lineJoin = 'round'; g.lineCap = 'round';
  }

  // putImageData ignores the canvas transform, so copy through a canvas that drawImage can scale
  function blit(s, target, x, y, w, h) {
    if (!buffer) { buffer = document.createElement('canvas'); buffer.width = s.w; buffer.height = s.h; }
    const b = buffer.getContext('2d'), img = b.createImageData(s.w, s.h);
    img.data.set(s.buf); b.putImageData(img, 0, 0);
    target.imageSmoothingEnabled = false;
    target.drawImage(buffer, x || 0, y || 0, w || s.w, h || s.h);
    target.imageSmoothingEnabled = true;
  }

  function button(g, x, y, w, h, on, label, icon) {
    FX.box(g, x, y, w, h, 8);
    FX.ink(g, on ? FX.fade(g, 0, y, 0, y + h, ['#ffe082', '#ffb300']) : FX.fade(g, 0, y, 0, y + h, ['#3a4656', '#252e3a']), 1.5, on ? '#fff3c4' : 'rgba(255,255,255,.14)');
    g.save(); g.translate(x + 15, y + h / 2); icon(g, on ? INK : '#cfd8dc'); g.restore();
    if (label) FX.text(g, label, x + 26, y + h / 2 + 0.5, { size: 11, weight: 700, font: UI, align: 'left', color: on ? INK : '#cfd8dc' });
  }
  const ICONS = {
    pen(g, c) { g.rotate(-0.7); g.fillStyle = c; g.fillRect(-7, -2, 11, 4); FX.poly(g, [4, -2, 8, 0, 4, 2]); g.fill(); },
    fill(g, c) { g.fillStyle = c; g.rotate(0.3); g.fillRect(-5, -4, 9, 8); g.beginPath(); g.arc(6, 4, 2, 0, Math.PI * 2); g.fill(); },
    eraser(g, c) { g.rotate(-0.6); g.fillStyle = c; g.fillRect(-7, -3.5, 14, 7); g.fillStyle = '#ef9a9a'; g.fillRect(2, -3.5, 5, 7); },
    undo(g, c) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(1, 1, 5, Math.PI * 1.1, Math.PI * 0.4); g.stroke(); g.fillStyle = c; FX.poly(g, [-7, -3, -2, -5, -4, 1]); g.fill(); },
    clear(g, c) { g.strokeStyle = c; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-3, -3); g.lineTo(3, 3); g.moveTo(3, -3); g.lineTo(-3, 3); g.stroke(); },
  };

  /** Bottom screen: the paint surface and the dock. */
  function drawPaint(s) {
    begin(ctx);
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(0, 0, SW, SH);
    blit(s, ctx, 0, 0, SW, SH);
    // dock
    const y = SH - DOCK;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(0, y - 4, SW, 4);
    ctx.fillStyle = FX.fade(ctx, 0, y, 0, SH, ['#2a3442', '#161c26']); ctx.fillRect(0, y, SW, DOCK);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, y, SW, 1);
    // colours: game.js row y 330..352, x = 60 + i * 26
    D.COLORS.forEach((c, i) => {
      const cx = 60 + i * 26, sel = i === s.color && s.tool !== 'eraser';
      FX.box(ctx, cx + 1, 333, 20, 15, 5); FX.ink(ctx, c, sel ? 2.5 : 1.2, sel ? '#ffffff' : 'rgba(0,0,0,.55)');
      if (sel) { FX.poly(ctx, [cx + 11, 329, cx + 7, 324, cx + 15, 324]); ctx.fillStyle = '#fff'; ctx.fill(); }
    });
    // tools: game.js row y > 352, x = 20 + i * 92 for pen, fill, eraser; undo 430..500; clear 500..512
    TOOLS.forEach(([id, label], i) => button(ctx, 22 + i * 92, 355, 88, 26, s.tool === id, label, ICONS[id]));
    // brush size (keys 1-4)
    const bx = 304;
    FX.text(ctx, 'SIZE', bx, 368, { size: 9, weight: 700, font: UI, align: 'left', color: '#90a4ae' });
    D.BRUSHES.forEach((b, i) => {
      const cx = bx + 40 + i * 21, on = s.brush === b;
      FX.disc(ctx, cx, 368, Math.max(1.6, b * 0.9)); ctx.fillStyle = on ? '#ffd54f' : '#607d8b'; ctx.fill();
      FX.text(ctx, String(i + 1), cx, 380, { size: 7, weight: 700, font: UI, color: on ? '#ffd54f' : '#546e7a' });
    });
    button(ctx, 432, 355, 66, 26, false, 'Undo', ICONS.undo);
    FX.box(ctx, 500, 355, 11, 26, 4); FX.ink(ctx, FX.fade(ctx, 0, 355, 0, 381, ['#e57373', '#b71c1c']), 1, 'rgba(255,255,255,.25)');
    ctx.save(); ctx.translate(505.5, 368); ctx.scale(0.75, 0.75); ICONS.clear(ctx, '#fff'); ctx.restore();
  }

  /** Top screen: the drawing framed on a gallery wall, with a status strip. */
  function drawTop(s) {
    begin(top);
    const g = top;
    g.fillStyle = FX.fade(g, 0, 0, 0, SH, ['#2b2f3a', '#1b1e26']); g.fillRect(0, 0, SW, SH);
    g.strokeStyle = 'rgba(255,255,255,.03)'; g.lineWidth = 1;
    for (let x = 0; x < SW; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, SH); g.stroke(); }
    const spot = g.createRadialGradient(SW / 2, 40, 10, SW / 2, 160, 260); spot.addColorStop(0, 'rgba(255,240,200,.22)'); spot.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = spot; g.fillRect(0, 0, SW, SH);
    // header
    FX.text(g, 'Twin Screen Doodle', 18, 26, { size: 20, weight: 900, font: UI, align: 'left', color: '#ffd54f', line: INK, width: 4 });
    FX.text(g, 'v0.8.0329', 214, 28, { size: 10, weight: 700, font: UI, align: 'left', color: '#78909c' });
    FX.text(g, 'Draw something brilliant', SW - 18, 27, { size: 12, weight: 700, font: UI, align: 'right', color: '#b0bec5' });
    // frame
    const fw = 288, fh = 216, fx = (SW - fw) / 2, fy = 52;
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 22; g.shadowOffsetY = 10;
    g.fillStyle = '#6d4c2f'; g.fillRect(fx - 16, fy - 16, fw + 32, fh + 32); g.restore();
    g.fillStyle = FX.fade(g, fx - 16, fy - 16, fx + fw + 16, fy + fh + 16, ['#c8a165', '#7a5530', '#b58a52']); g.fillRect(fx - 16, fy - 16, fw + 32, fh + 32);
    g.fillStyle = '#efe9dc'; g.fillRect(fx - 6, fy - 6, fw + 12, fh + 12);
    blit(s, g, fx, fy, fw, fh);
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.strokeRect(fx - 0.5, fy - 0.5, fw + 1, fh + 1);
    // status strip
    const y = SH - 64;
    FX.box(g, 14, y, SW - 28, 50, 12); FX.ink(g, 'rgba(10,13,20,.85)', 1.5, 'rgba(255,255,255,.1)');
    const cell = (i, label, value, swatch) => {
      const x = 30 + i * 96;
      FX.text(g, label, x, y + 16, { size: 9, weight: 700, font: UI, align: 'left', color: '#78909c' });
      if (swatch) { FX.box(g, x, y + 25, 22, 14, 4); FX.ink(g, swatch, 1.2, '#fff'); }
      FX.text(g, value, x + (swatch ? 28 : 0), y + 33, { size: 13, weight: 700, font: UI, align: 'left', color: '#eceff1', fit: swatch ? 58 : 84 });
    };
    const tool = TOOLS.find(([id]) => id === s.tool);
    cell(0, 'TOOL', tool ? tool[1] : s.tool);
    cell(1, 'COLOUR', s.tool === 'eraser' ? 'eraser' : D.COLORS[s.color], s.tool === 'eraser' ? '#ffffff' : D.COLORS[s.color]);
    cell(2, 'BRUSH', s.brush + ' px');
    cell(3, 'STROKES', String(s.strokes));
    cell(4, 'UNDO', String(s.undo.length));
  }

  function draw(s) { last = s; drawPaint(s); drawTop(s); }

  return { init, draw, blit };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
