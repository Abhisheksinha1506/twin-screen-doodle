'use strict';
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
  function draw(s) {
    // bottom "touch screen": the canvas itself
    ctx.fillStyle = '#101418'; ctx.fillRect(0, 0, 512, 384);
    ctx.save(); ctx.scale(2, 2); blit(s, ctx); ctx.restore();
    // toolbar strip (bottom 48px of 384 → inside 192*2? layout: canvas 512x384 shows 256x192 at 2x + toolbar)
    ctx.fillStyle = '#1c2430'; ctx.fillRect(0, 384 - 44, 512, 44);
    // tools
    const tools = ['PEN', 'FILL', 'ERASER', 'UNDO', 'CLEAR'];
    tools.forEach((t, i) => {
      const on = (t === 'PEN' && s.tool === 'pen') || (t === 'FILL' && s.tool === 'fill') || (t === 'ERASER' && s.tool === 'eraser');
      ctx.fillStyle = on ? '#ffd54f' : '#37474f';
      ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
      ctx.fillText(t, 40 + i * 92, 384 - 18);
    });
    // color row
    D.COLORS.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(60 + i * 26, 384 - 38, 20, 14);
      if (i === s.color && s.tool !== 'eraser') { ctx.strokeStyle = '#fff'; ctx.strokeRect(60 + i * 26, 384 - 38, 20, 14); }
    });
    // brush sizes
    D.BRUSHES.forEach((b, i) => {
      ctx.fillStyle = s.brush === b ? '#ffd54f' : '#90a4ae';
      ctx.font = '10px monospace'; ctx.textAlign = 'center';
      ctx.fillText('[' + b + ']', 460 + i * 18, 384 - 18);
    });
    // top screen: mini preview + status
    top.fillStyle = '#0a0e14'; top.fillRect(0, 0, 512, 384);
    top.save(); top.scale(2, 2);
    top.fillStyle = '#101418'; top.fillRect(0, 0, 256, 192);
    blit(s, top);
    top.restore();
    top.fillStyle = '#ffd54f'; top.font = 'bold 14px monospace'; top.textAlign = 'left';
    top.fillText('TWIN SCREEN DOODLE  v0.8.0329', 10, 24);
    top.fillStyle = '#90a4ae'; top.font = '11px monospace';
    top.fillText(`tool:${s.tool}  color:${D.COLORS[s.color]}  brush:${s.brush}  strokes:${s.strokes}  undo:${s.undo.length}`, 10, 44);
    top.fillText('DRAW SOMETHING BRILLIANT', 10, 170);
  }
  return { init, draw, blit };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
