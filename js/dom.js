/* Ссылки на DOM-элементы и контексты канвасов. */
(function (PL) {
'use strict';
const $ = PL.util.$;

const art = $('art'), ov = $('ov'), pv = $('pv');

PL.dom = {
  vp:$('vp'), wrap:$('wrap'),
  art, ov, pv,
  artCtx:art.getContext('2d'), ovCtx:ov.getContext('2d'), pvCtx:pv.getContext('2d'),

  rail:$('rail'), hint:$('hint'), toolName:$('toolName'), coords:$('coords'),
  unBtn:$('unBtn'), reBtn:$('reBtn'),

  swP:$('swP'), swS:$('swS'), colIn:$('colIn'), hexIn:$('hexIn'), hexWrap:$('hexWrap'),
  swapBtn:$('swapBtn'), recentRow:$('recentRow'),

  palSel:$('palSel'), palGrid:$('palGrid'),

  brushR:$('brushR'), brushVal:$('brushVal'), zoomR:$('zoomR'), zoomVal:$('zoomVal'),
  wIn:$('wIn'), hIn:$('hIn'), chips:$('chips'),
  wMinus:$('wMinus'), wPlus:$('wPlus'), hMinus:$('hMinus'), hPlus:$('hPlus'),
  zMinus:$('zMinus'), zPlus:$('zPlus'), zFit:$('zFit'),

  frameList:$('frameList'), frameAdd:$('frameAdd'), frameDup:$('frameDup'), frameDel:$('frameDel'),
  framePrev:$('framePrev'), frameNext:$('frameNext'), frameVal:$('frameVal'),
  playBtn:$('playBtn'), playUse:$('playUse'), fpsR:$('fpsR'), fpsVal:$('fpsVal'), tOnion:$('tOnion'),

  tFill:$('tFill'), tMirX:$('tMirX'), tMirY:$('tMirY'), tGrid:$('tGrid'), tChk:$('tChk'),

  footSize:$('footSize'), footZoom:$('footZoom'), footFrame:$('footFrame'), pvF:$('pvF'), pvS:$('pvS'),

  clrBtn:$('clrBtn'), rndBtn:$('rndBtn'),
  scaleSel:$('scaleSel'), dlBtn:$('dlBtn'), dlTop:$('dlTop'), copyBtn:$('copyBtn'), sheetBtn:$('sheetBtn'),

  sndBtn:$('sndBtn'), sndUse:$('sndUse'),
  helpBtn:$('helpBtn'), helpClose:$('helpClose'), helpDlg:$('helpDlg'),

  toasts:$('toasts'), saveInd:$('saveInd'), saveTxt:$('saveTxt')
};
})(window.PL = window.PL || {});
