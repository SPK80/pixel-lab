/* Горячие клавиши. */
(function (PL) {
'use strict';
const S = PL.S, rt = PL.rt, D = PL.dom, C = PL.canvas, H = PL.history,
      Col = PL.colors, T = PL.tools, Act = PL.actions, U = PL.util, A = PL.audio;

function init(){
  document.addEventListener('keydown',e=>{
    if(e.target.closest&&e.target.closest('input,select,textarea')){
      if(e.key==='Escape')e.target.blur();
      return;
    }
    if(e.key==='Escape'&&D.helpDlg.open){D.helpDlg.close();return;}
    if(e.ctrlKey||e.metaKey){
      if(e.code==='KeyZ'){e.preventDefault();e.shiftKey?H.redo():H.undo();}
      else if(e.code==='KeyY'){e.preventDefault();H.redo();}
      else if(e.code==='KeyS'){e.preventDefault();Act.exportPNG();}
      return;
    }
    if(rt.drag)return;
    if(e.code==='Space'){e.preventDefault();if(!rt.spaceHeld){rt.spaceHeld=true;D.vp.classList.add('can-pan');C.drawOverlay();}return;}
    if(e.key==='?'){PL.help.open();return;}
    const t=PL.config.TOOLS.find(t=>t.code===e.code);
    if(t){T.selectTool(t.id,true);return;}
    const FK=PL.config.FRAME_KEYS||{};
    if(PL.frames){
      if(e.code===FK.play){PL.frames.toggle();return;}
      if(e.code===FK.prev){PL.frames.step(-1);return;}
      if(e.code===FK.next){PL.frames.step(1);return;}
      if(e.code===FK.add){PL.frames.add(e.shiftKey);return;}
    }
    switch(e.code){
      case 'KeyX':Col.swapColors();break;
      case 'KeyM':D.tMirX.checked=!D.tMirX.checked;S.mirrorX=D.tMirX.checked;C.drawOverlay();A.toggle();PL.storage.queue();break;
      case 'BracketLeft':D.brushR.value=U.clamp(S.brush-1,1,4);D.brushR.dispatchEvent(new Event('input'));A.toggle();break;
      case 'BracketRight':D.brushR.value=U.clamp(S.brush+1,1,4);D.brushR.dispatchEvent(new Event('input'));A.toggle();break;
      case 'Delete':Act.clear();break;
      case 'Equal':case 'NumpadAdd':C.setZoom(S.zoom*1.25);break;
      case 'Minus':case 'NumpadSubtract':C.setZoom(S.zoom/1.25);break;
      case 'Digit0':case 'Numpad0':C.setZoom(1);break;
    }
  });

  document.addEventListener('keyup',e=>{
    if(e.code==='Space'){rt.spaceHeld=false;D.vp.classList.remove('can-pan');C.drawOverlay();}
  });
}

PL.hotkeys = { init };
})(window.PL = window.PL || {});
