/* Состояние приложения и рантайм (стек истории, указатель, кэш DPR). */
(function (PL) {
'use strict';

PL.S = {
  w:32, h:32, px:new Uint8ClampedArray(32*32*4), img:null,
  frames:[], frameIndex:0, fps:8, onion:false,
  tool:'pencil', primary:'#73eff7', secondary:'#1a1c2c',
  brush:1, zoom:1, grid:true, checker:true, mirrorX:false, mirrorY:false, shapeFill:false,
  sound:true, scale:8, palette:'sweetie',
  recent:['#73eff7','#a7f070','#ffcd75','#b13e53','#41a6f6'],
  fitCell:12, cell:12
};

PL.rt = {
  undoStack:[], redoStack:[],
  drag:null, hover:null, spaceHeld:false,
  playing:false, playTimer:0,
  ovDpr:1, saveTimer:0
};
})(window.PL = window.PL || {});
