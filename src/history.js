/* История правок: undo/redo и синхронизация кнопок. Снимок хранит все кадры. */
import { S, rt } from './state.js';
import { dom as D } from './dom.js';
import { canvas as C } from './canvas.js';
import { audio as A } from './feedback.js';
import { frames } from './frames.js';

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
  frames.syncUI(true);
}

function historyUI(){D.unBtn.disabled=!rt.undoStack.length;D.reBtn.disabled=!rt.redoStack.length;}

function undo(){
  if(rt.drag||!rt.undoStack.length)return;
  frames.pause();
  rt.redoStack.push(snap());applySnap(rt.undoStack.pop());historyUI();A.undo();
}
function redo(){
  if(rt.drag||!rt.redoStack.length)return;
  frames.pause();
  rt.undoStack.push(snap());applySnap(rt.redoStack.pop());historyUI();A.redo();
}

export const history = { snap, push:pushHistory, applySnap, undo, redo, ui:historyUI };
