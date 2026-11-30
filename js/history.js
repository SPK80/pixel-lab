/* История правок: undo/redo и синхронизация кнопок. Снимок хранит все кадры. */
(function (PL) {
'use strict';
const S = PL.S, rt = PL.rt, D = PL.dom, C = PL.canvas, A = PL.audio;

const snap=()=>({
  w:S.w,h:S.h,index:S.frameIndex,
  frames:(S.frames&&S.frames.length?S.frames:[S.px]).map(f=>f.slice())
});

function pushHistory(){
  rt.undoStack.push(snap());
  if(rt.undoStack.length>100)rt.undoStack.shift();
  rt.redoStack.length=0;
  historyUI();
}

function applySnap(s){
  S.w=s.w;S.h=s.h;
  if(s.frames&&s.frames.length){
    S.frames=s.frames;
    S.frameIndex=Math.min(s.index||0,S.frames.length-1);
    S.px=S.frames[S.frameIndex];
  }else{
    S.px=s.data;
    if(S.frames&&S.frames.length)S.frames[S.frameIndex]=S.px;
  }
  C.rebuild();C.computeFit();C.render();C.syncSizeUI();
  if(PL.frames)PL.frames.syncUI(true);
}

function historyUI(){D.unBtn.disabled=!rt.undoStack.length;D.reBtn.disabled=!rt.redoStack.length;}

function undo(){
  if(rt.drag||!rt.undoStack.length)return;
  if(PL.frames)PL.frames.pause();
  rt.redoStack.push(snap());applySnap(rt.undoStack.pop());historyUI();A.undo();
}
function redo(){
  if(rt.drag||!rt.redoStack.length)return;
  if(PL.frames)PL.frames.pause();
  rt.undoStack.push(snap());applySnap(rt.redoStack.pop());historyUI();A.redo();
}

PL.history = { snap, push:pushHistory, applySnap, undo, redo, ui:historyUI };
})(window.PL = window.PL || {});
