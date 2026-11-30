/* Панель управления: кисть, зум, тумблеры, размер холста, чипы. */
(function (PL) {
'use strict';
const S = PL.S, D = PL.dom, C = PL.canvas, H = PL.history, St = PL.storage, A = PL.audio, U = PL.util;

function bindToggle(el,key,after){
  el.addEventListener('change',()=>{S[key]=el.checked;A.toggle();if(after)after();St.queue();});
}

function resizeCanvas(nw,nh){
  nw=U.clamp(Math.round(nw)||S.w,4,64);nh=U.clamp(Math.round(nh)||S.h,4,64);
  if(nw===S.w&&nh===S.h){C.syncSizeUI();return;}
  if(PL.frames)PL.frames.pause();
  H.push();
  if(PL.frames){
    PL.frames.resizeAll(nw,nh);
  }else{
    const np=new Uint8ClampedArray(nw*nh*4);
    const ox=Math.floor((nw-S.w)/2),oy=Math.floor((nh-S.h)/2);
    for(let y=0;y<S.h;y++){
      const ty=y+oy;if(ty<0||ty>=nh)continue;
      for(let x=0;x<S.w;x++){
        const tx=x+ox;if(tx<0||tx>=nw)continue;
        const si=(y*S.w+x)*4,ti=(ty*nw+tx)*4;
        np[ti]=S.px[si];np[ti+1]=S.px[si+1];np[ti+2]=S.px[si+2];np[ti+3]=S.px[si+3];
      }
    }
    S.w=nw;S.h=nh;S.px=np;
  }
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

PL.controls = { init, resize:resizeCanvas };
})(window.PL = window.PL || {});
