'use strict';
// identified by docs as "a drawing app; DS homebrew paint tools use
// dual-screen paint program.
const DATA = (() => {
  const SCREEN = { w: 256, h: 192 };        // DS touch screen native res
  const TOP = { w: 256, h: 192 };            // DS top screen preview
  // dual-screen palette: 15 colors + eraser
  const COLORS = ['#000000', '#ffffff', '#ff3b30', '#ff9500', '#ffcc00', '#4cd964',
    '#5ac8fa', '#007aff', '#5856d6', '#ff2d55', '#8e8e93', '#a2845e', '#7a4a21',
    '#30d158', '#bf5af2'];
  const BRUSHES = [1, 2, 4, 8];
  return { SCREEN, TOP, COLORS, BRUSHES };
})();
if (typeof module !== 'undefined') module.exports = DATA;
