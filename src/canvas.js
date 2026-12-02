/* Рендер холста, вписывание/масштаб, оверлей (сетка, симметрия, кисть) и превью. */
import { S, rt } from './state.js';
import { dom as D } from './dom.js';
import { pixels as P } from './pixels.js';
import { util as U } from './utils.js';
import { frames } from './frames.js';
import { storage } from './storage.js';

function rebuildImage(){D.art.width=S.w;D.art.height=S.h;S.img=new ImageData(S.px,S.w,S.h);}
function render(){D.artCtx.putImageData(S.img,0,0);drawPreview();frames.syncUI();storage.queue();}

function computeFit(){
  const aw=Math.max(40,D.vp.clientWidth-56),ah=Math.max(40,D.vp.clientHeight-56);
  S.fitCell=Math.max(1,Math.floor(Math.min(aw/S.w,ah/S.h)));
  applyCell();
}

function applyCell(){
  S.cell=Math.max(1,Math.round(S.fitCell*S.zoom));
  const cw=S.w*S.cell,ch=S.h*S.cell;
  D.wrap.style.setProperty('--cell',S.cell+'px');
  D.wrap.style.width=cw+'px';D.wrap.style.height=ch+'px';
  D.art.style.width=cw+'px';D.art.style.height=ch+'px';
  rt.ovDpr=Math.min(window.devicePixelRatio||1,2,4096/cw,4096/ch);
  D.ov.width=Math.max(1,Math.round(cw*rt.ovDpr));D.ov.height=Math.max(1,Math.round(ch*rt.ovDpr));
  D.ov.style.width=cw+'px';D.ov.style.height=ch+'px';
  drawOverlay();syncZoomUI();
}

function setZoom(z,cx,cy){
  z=U.clamp(z,.25,4);
  const r=D.vp.getBoundingClientRect();
  const ax=cx==null?r.width/2:cx-r.left,ay=cy==null?r.height/2:cy-r.top;
  const fx=(D.vp.scrollLeft+ax)/Math.max(1,D.vp.scrollWidth),fy=(D.vp.scrollTop+ay)/Math.max(1,D.vp.scrollHeight);
  S.zoom=z;applyCell();
  D.vp.scrollLeft=fx*D.vp.scrollWidth-ax;D.vp.scrollTop=fy*D.vp.scrollHeight-ay;
  storage.queue();
}

function syncZoomUI(){
  const p=Math.round(S.zoom*100);
  D.zoomR.value=U.clamp(p,25,400);U.syncRange(D.zoomR);
  D.zoomVal.textContent=p+'%';D.footZoom.textContent=p+'%';
}

function syncSizeUI(){
  D.wIn.value=S.w;D.hIn.value=S.h;D.footSize.textContent=S.w+'×'+S.h;
  for(const b of D.chips.children)b.classList.toggle('on',S.w===+b.dataset.n&&S.h===+b.dataset.n);
}

function drawOverlay(){
  const c=D.ovCtx,W=S.w*S.cell,H=S.h*S.cell;
  c.setTransform(rt.ovDpr,0,0,rt.ovDpr,0,0);
  c.clearRect(0,0,W,H);
  frames.drawOnion(c,W,H);
  if(S.grid&&S.cell>=4){
    c.lineWidth=1;
    c.strokeStyle='rgba(148,176,194,.11)';c.beginPath();
    for(let x=1;x<S.w;x++){if(x%8===0)continue;const p=x*S.cell+.5;c.moveTo(p,0);c.lineTo(p,H);}
    for(let y=1;y<S.h;y++){if(y%8===0)continue;const p=y*S.cell+.5;c.moveTo(0,p);c.lineTo(W,p);}
    c.stroke();
    c.strokeStyle='rgba(148,176,194,.24)';c.beginPath();
    for(let x=8;x<S.w;x+=8){const p=x*S.cell+.5;c.moveTo(p,0);c.lineTo(p,H);}
    for(let y=8;y<S.h;y+=8){const p=y*S.cell+.5;c.moveTo(0,p);c.lineTo(W,p);}
    c.stroke();
  }
  c.setLineDash([5,4]);c.lineWidth=1;
  if(S.mirrorX){c.strokeStyle='rgba(255,77,157,.75)';c.beginPath();const p=Math.round(W/2)+.5;c.moveTo(p,0);c.lineTo(p,H);c.stroke();}
  if(S.mirrorY){c.strokeStyle='rgba(82,229,255,.75)';c.beginPath();const p=Math.round(H/2)+.5;c.moveTo(0,p);c.lineTo(W,p);c.stroke();}
  c.setLineDash([]);
  if(rt.drag&&rt.drag.mode==='shape'){
    const cells=P.expandCells(P.shapeCells(S.tool,rt.drag.start,rt.drag.end));
    const col=rt.drag.button===2?S.secondary:S.primary;
    c.globalAlpha=.55;c.fillStyle=col;
    for(const[x,y]of cells)c.fillRect(x*S.cell,y*S.cell,S.cell,S.cell);
    c.globalAlpha=1;
    return;
  }
  if(rt.hover&&!rt.spaceHeld&&(!rt.drag||rt.drag.mode==='draw')){
    const[hx,hy]=rt.hover;let x0=hx,y0=hy,n=1;
    if(S.tool==='pencil'||S.tool==='eraser'){const o=P.brushOffs();x0=hx+o[0];y0=hy+o[0];n=S.brush;}
    else if(S.tool==='spray'){const r=S.brush+1;x0=hx-r;y0=hy-r;n=2*r+1;}
    const rx=x0*S.cell+.5,ry=y0*S.cell+.5,rw=n*S.cell-1,rh=n*S.cell-1;
    if(S.tool==='eraser'){c.fillStyle='rgba(255,90,110,.16)';c.strokeStyle='rgba(255,90,110,.9)';}
    else if(S.tool==='picker'){c.fillStyle='rgba(255,205,117,.15)';c.strokeStyle='rgba(255,205,117,.95)';}
    else{c.fillStyle='rgba(82,229,255,.13)';c.strokeStyle='rgba(244,244,255,.9)';}
    c.fillRect(rx,ry,rw,rh);c.lineWidth=1.5;c.strokeRect(rx,ry,rw,rh);
  }
}

function drawPreview(){
  const f=Math.max(1,Math.floor(96/Math.max(S.w,S.h)));
  D.pvCtx.imageSmoothingEnabled=false;
  D.pvCtx.clearRect(0,0,96,96);
  D.pvCtx.drawImage(D.art,(96-S.w*f)/2,(96-S.h*f)/2,S.w*f,S.h*f);
  D.pvF.textContent='×'+f;D.pvS.textContent=S.w+'×'+S.h;
}

export const canvas = { rebuild:rebuildImage, render, computeFit, applyCell, setZoom, drawOverlay, drawPreview, syncZoomUI, syncSizeUI };
