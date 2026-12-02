/* Кадры и анимация: таймлайн, переключение, воспроизведение и призрачный кадр. */
import { S, rt } from './state.js';
import { dom as D } from './dom.js';
import { canvas as C } from './canvas.js';
import { history as H } from './history.js';
import { util as U } from './utils.js';
import { audio as A, toast } from './feedback.js';
import { storage as St } from './storage.js';
import { config } from './config.js';

const MAX = config.MAX_FRAMES || 32;

let thumbs = [];
let lastCount = 0, lastDim = '';
let onionCanvas = null, onionCtx = null;

function blank(){ return new Uint8ClampedArray(S.w*S.h*4); }

function ensure(){
  const size = S.w*S.h*4;
  let list = Array.isArray(S.frames) ? S.frames.filter(f=>f && f.length===size) : [];
  if(!list.length){
    list = [S.px && S.px.length===size ? S.px : new Uint8ClampedArray(size)];
  }
  if(list.length>MAX)list = list.slice(0,MAX);
  S.frames = list;
  S.frameIndex = U.clamp(S.frameIndex|0,0,list.length-1);
  S.px = S.frames[S.frameIndex];
  S.fps = U.clamp(Math.round(S.fps)||8,1,24);
  S.onion = !!S.onion;
}

function paintThumb(i){
  const cv = thumbs[i];
  if(!cv)return;
  if(cv.width!==S.w||cv.height!==S.h){cv.width=S.w;cv.height=S.h;}
  const px = S.frames[i];
  if(!px || px.length!==S.w*S.h*4)return;
  cv.getContext('2d').putImageData(new ImageData(px,S.w,S.h),0,0);
}

function paintAll(){ for(let i=0;i<S.frames.length;i++)paintThumb(i); }

function updatePlayBtn(){
  if(!D.playBtn)return;
  D.playUse.setAttribute('href',rt.playing?'#i-pause':'#i-play');
  D.playBtn.title=rt.playing?'Пауза (P)':'Играть (P)';
  D.playBtn.classList.toggle('on',rt.playing);
  D.playBtn.setAttribute('aria-pressed',String(rt.playing));
}

function syncList(){
  const n = S.frames.length;
  for(const b of D.frameList.children){
    const on=+b.dataset.i===S.frameIndex;
    b.classList.toggle('on',on);
    b.setAttribute('aria-pressed',String(on));
  }
  D.frameVal.textContent=(S.frameIndex+1)+'/'+n;
  D.footFrame.textContent='кадр '+(S.frameIndex+1)+'/'+n;
  D.frameDel.disabled=n<=1;
  D.frameDup.disabled=n>=MAX;
  D.frameAdd.disabled=n>=MAX;
  updatePlayBtn();
}

function rebuildList(){
  D.frameList.innerHTML='';
  thumbs=[];
  const frag=document.createDocumentFragment();
  S.frames.forEach((_,i)=>{
    const b=document.createElement('button');
    b.className='frm';b.dataset.i=i;b.title='Кадр '+(i+1);
    b.setAttribute('aria-label','Кадр '+(i+1));b.setAttribute('aria-pressed','false');
    const cv=document.createElement('canvas');
    cv.className='frm-cv';cv.width=S.w;cv.height=S.h;
    const num=document.createElement('span');
    num.className='frm-n';num.textContent=i+1;
    b.appendChild(cv);b.appendChild(num);
    frag.appendChild(b);thumbs.push(cv);
  });
  D.frameList.appendChild(frag);
  lastCount=S.frames.length;lastDim=S.w+'x'+S.h;
  paintAll();syncList();
}

function syncUI(full){
  if(!S.frames.length)return;
  if(S.frames.length!==lastCount||S.w+'x'+S.h!==lastDim){rebuildList();return;}
  paintThumb(S.frameIndex);
  if(full)paintAll();
  syncList();
}

function show(i){
  S.frameIndex=i;S.px=S.frames[i];
  C.rebuild();C.render();
}

function select(i,sound){
  pause();
  ensure();
  i=U.clamp(i|0,0,S.frames.length-1);
  if(i===S.frameIndex){syncUI();return;}
  show(i);
  if(sound)A.tick();
}

function step(d){ select((S.frameIndex+d+S.frames.length)%S.frames.length,true); }

function add(copy){
  pause();ensure();
  if(S.frames.length>=MAX){toast('Максимум '+MAX+' кадров','warn');A.err();return;}
  H.push();
  const src=copy?S.frames[S.frameIndex].slice():blank();
  S.frames.splice(S.frameIndex+1,0,src);
  S.frameIndex++;
  S.px=src;
  C.rebuild();C.render();
  St.queue();A.blip(560,.05,'square',.7);
  toast(copy?'Кадр дублирован':'Кадр добавлен','success');
}

function remove(){
  pause();ensure();
  if(S.frames.length<=1){toast('Нельзя удалить единственный кадр','warn');A.err();return;}
  H.push();
  S.frames.splice(S.frameIndex,1);
  S.frameIndex=Math.min(S.frameIndex,S.frames.length-1);
  S.px=S.frames[S.frameIndex];
  C.rebuild();C.render();
  St.queue();A.blip(260,.07,'square',.6);
  toast('Кадр удалён · Ctrl+Z — вернуть','warn');
}

function startTimer(){
  clearInterval(rt.playTimer);
  rt.playTimer=setInterval(()=>{
    if(!rt.playing)return;
    show((S.frameIndex+1)%S.frames.length);
  },1000/S.fps);
}

function play(){
  if(rt.playing)return;
  ensure();
  if(S.frames.length<2){toast('Для анимации нужно минимум 2 кадра','info');A.err();return;}
  rt.playing=true;updatePlayBtn();C.drawOverlay();startTimer();A.blip(660,.06,'square',.7);
}

function pause(){
  if(!rt.playing)return;
  rt.playing=false;clearInterval(rt.playTimer);rt.playTimer=0;
  updatePlayBtn();C.drawOverlay();St.queue();
}

function toggle(){ rt.playing?pause():play(); }

function resizeAll(nw,nh){
  ensure();
  if(nw===S.w&&nh===S.h)return;
  const ow=S.w,oh=S.h;
  const ox=Math.floor((nw-ow)/2),oy=Math.floor((nh-oh)/2);
  S.frames=S.frames.map(src=>{
    const np=new Uint8ClampedArray(nw*nh*4);
    for(let y=0;y<oh;y++){
      const ty=y+oy;if(ty<0||ty>=nh)continue;
      for(let x=0;x<ow;x++){
        const tx=x+ox;if(tx<0||tx>=nw)continue;
        const si=(y*ow+x)*4,ti=(ty*nw+tx)*4;
        np[ti]=src[si];np[ti+1]=src[si+1];np[ti+2]=src[si+2];np[ti+3]=src[si+3];
      }
    }
    return np;
  });
  S.w=nw;S.h=nh;S.px=S.frames[S.frameIndex];
}

function drawOnion(c,W,H){
  if(!S.onion||rt.playing||S.frames.length<2)return;
  const n=S.frames.length,prev=S.frames[(S.frameIndex-1+n)%n];
  if(!prev)return;
  if(!onionCanvas){
    onionCanvas=document.createElement('canvas');
    onionCtx=onionCanvas.getContext('2d');
  }
  if(onionCanvas.width!==S.w||onionCanvas.height!==S.h){
    onionCanvas.width=S.w;onionCanvas.height=S.h;
  }
  onionCtx.clearRect(0,0,S.w,S.h);
  onionCtx.putImageData(new ImageData(prev,S.w,S.h),0,0);
  c.save();
  c.globalAlpha=.32;c.imageSmoothingEnabled=false;
  c.drawImage(onionCanvas,0,0,W,H);
  c.restore();
}

function init(){
  ensure();
  onionCanvas=document.createElement('canvas');
  onionCtx=onionCanvas.getContext('2d');

  D.frameList.addEventListener('click',e=>{
    const b=e.target.closest('.frm');if(!b)return;
    select(+b.dataset.i,true);
  });
  D.frameAdd.addEventListener('click',()=>add(false));
  D.frameDup.addEventListener('click',()=>add(true));
  D.frameDel.addEventListener('click',remove);
  D.framePrev.addEventListener('click',()=>step(-1));
  D.frameNext.addEventListener('click',()=>step(1));
  D.playBtn.addEventListener('click',toggle);

  D.fpsR.value=S.fps;D.fpsVal.textContent=S.fps+' fps';U.syncRange(D.fpsR);
  D.fpsR.addEventListener('input',()=>{
    S.fps=U.clamp(+D.fpsR.value||8,1,24);
    D.fpsVal.textContent=S.fps+' fps';U.syncRange(D.fpsR);
    if(rt.playing)startTimer();
    St.queue();
  });
  D.fpsR.addEventListener('change',()=>A.toggle());

  D.tOnion.checked=S.onion;
  D.tOnion.addEventListener('change',()=>{
    S.onion=D.tOnion.checked;A.toggle();C.drawOverlay();St.queue();
  });

  syncUI(true);
}

export const frames = {
  init, ensure, select, step, add, remove, play, pause, toggle,
  syncUI, resizeAll, drawOnion
};
