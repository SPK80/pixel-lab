/* Панель управления: кисть, зум, тумблеры, размер холста, чипы. */
import { S } from './state.js';
import { dom as D } from './dom.js';
import { canvas as C } from './canvas.js';
import { history as H } from './history.js';
import { storage as St } from './storage.js';
import { audio as A } from './feedback.js';
import { util as U } from './utils.js';
import { frames } from './frames.js';

function bindToggle(el,key,after){
  el.addEventListener('change',()=>{S[key]=el.checked;A.toggle();if(after)after();St.queue();});
}

function resizeCanvas(nw,nh){
  nw=U.clamp(Math.round(nw)||S.w,4,64);nh=U.clamp(Math.round(nh)||S.h,4,64);
  if(nw===S.w&&nh===S.h){C.syncSizeUI();return;}
  frames.pause();
  H.push();
  frames.resizeAll(nw,nh);
  C.rebuild();C.computeFit();C.render();C.syncSizeUI();A.toggle();
}

function init(){
  D.brushR.addEventListener('input',()=>{S.brush=+D.brushR.value;D.brushVal.textContent=S.brush+' px';U.syncRange(D.brushR);C.drawOverlay();St.queue();});
  D.zoomR.addEventListener('input',()=>C.setZoom(+D.zoomR.value/100));
  D.zMinus.addEventListener('click',()=>{C.setZoom(S.zoom/1.25);A.toggle();});
  D.zPlus.addEventListener('click',()=>{C.setZoom(S.zoom*1.25);A.toggle();});
  D.zFit.addEventListener('click',()=>{C.setZoom(1);A.toggle();});

  bindToggle(D.tFill,'shapeFill');
  bindToggle(D.tMirX,'mirrorX',C.drawOverlay);
  bindToggle(D.tMirY,'mirrorY',C.drawOverlay);
  bindToggle(D.tGrid,'grid',C.drawOverlay);
  bindToggle(D.tChk,'checker',()=>D.wrap.classList.toggle('solid',!S.checker));

  D.wIn.addEventListener('change',()=>resizeCanvas(+D.wIn.value,S.h));
  D.hIn.addEventListener('change',()=>resizeCanvas(S.w,+D.hIn.value));
  D.wMinus.addEventListener('click',()=>resizeCanvas(S.w-1,S.h));
  D.wPlus.addEventListener('click',()=>resizeCanvas(S.w+1,S.h));
  D.hMinus.addEventListener('click',()=>resizeCanvas(S.w,S.h-1));
  D.hPlus.addEventListener('click',()=>resizeCanvas(S.w,S.h+1));

  [8,16,32,48,64].forEach(n=>{
    const b=document.createElement('button');
    b.className='chip';b.dataset.n=n;b.textContent=n;b.title=n+'×'+n;
    b.addEventListener('click',()=>resizeCanvas(n,n));
    D.chips.appendChild(b);
  });
}

export const controls = { init, resize:resizeCanvas };
