/* Команды холста: заливка, очистка, случайный спрайт, экспорт PNG. */
import { S, rt } from './state.js';
import { dom as D } from './dom.js';
import { pixels as P } from './pixels.js';
import { canvas as C } from './canvas.js';
import { history as H } from './history.js';
import { util as U } from './utils.js';
import { audio as A, toast } from './feedback.js';
import { storage as St } from './storage.js';
import { colors } from './colors.js';
import { frames } from './frames.js';
import { config } from './config.js';

function doFill(x,y,hex){
  if(!P.inside(x,y))return;
  const c=U.hexRgba(hex),seeds=P.mirrorPts(x,y);
  const will=seeds.some(([sx,sy])=>{if(!P.inside(sx,sy))return false;const t=P.getPx(sx,sy);return t[0]!==c[0]||t[1]!==c[1]||t[2]!==c[2]||t[3]!==c[3];});
  if(!will)return;
  H.push();
  for(const[sx,sy]of seeds)if(P.inside(sx,sy))P.fillRegion(sx,sy,c);
  colors.recentPush(hex);C.render();C.drawOverlay();A.blip(520,.07,'triangle',.8);
}

function clearCanvas(){
  if(rt.drag)return;
  frames.pause();
  if(!S.px.some(v=>v!==0)){toast('Кадр уже пуст','info');return;}
  H.push();S.px.fill(0);C.render();C.drawOverlay();
  const many=S.frames&&S.frames.length>1;
  toast((many?'Кадр очищен':'Холст очищен')+' · Ctrl+Z — вернуть','warn');A.clear();
}

function genSprite(){
  const cols=config.PALETTES[S.palette].colors.filter(c=>{
    const[r,g,b]=U.hexRgb(c),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;
    return mx-mn>50&&l>55&&l<205;
  });
  const bodyHex=cols.length?cols[Math.floor(Math.random()*cols.length)]:'#a7f070';
  const body=U.hexRgba(bodyHex),shade=U.hexRgba(U.darken(bodyHex,.6)),outc=U.hexRgba(U.darken(bodyHex,.3));
  const white=U.hexRgba('#f4f4f4'),pupil=U.hexRgba('#1a1c2c');
  const w=S.w,h=S.h;S.px.fill(0);
  const mx=Math.max(1,Math.round(w*.16)),my=Math.max(1,Math.round(h*.16));
  const iw=w-2*mx,ih=h-2*my,half=Math.ceil(iw/2);
  let count=0;
  for(let yy=0;yy<ih;yy++){
    const rowP=.4+.28*Math.sin(Math.PI*(yy+.5)/ih);
    for(let xx=0;xx<half;xx++){
      const p=xx>=half-2?.72:rowP;
      if(Math.random()<p){
        const X=mx+xx,Y=my+yy;
        P.setRaw(X,Y,body);P.setRaw(w-1-X,Y,body);count++;
      }
    }
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    if(S.px[i+3]>0&&y>=my+ih*.62&&Math.random()<.6){S.px[i]=shade[0];S.px[i+1]=shade[1];S.px[i+2]=shade[2];}
  }
  const outline=[];
  const bodyAt=(x,y)=>P.inside(x,y)&&S.px[(y*w+x)*4+3]>0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(S.px[(y*w+x)*4+3]>0)continue;
    if(bodyAt(x-1,y)||bodyAt(x+1,y)||bodyAt(x,y-1)||bodyAt(x,y+1))outline.push([x,y]);
  }
  for(const[x,y]of outline)P.setRaw(x,y,outc);
  const cx=Math.floor(w/2),off=Math.max(1,Math.round(iw*.18));
  const ex=cx-off,eyBase=my+Math.max(1,Math.round(ih*.3));
  outer:
  for(const dy of[0,-1,1,-2,2,3])for(const dx of[0,-1,1,-2,2]){
    const X=ex+dx,Y=eyBase+dy;
    if(bodyAt(X,Y)){
      P.setRaw(X,Y,white);P.setRaw(w-1-X,Y,white);
      if(iw>=14&&X+1<cx){P.setRaw(X+1,Y,pupil);P.setRaw(w-2-X,Y,pupil);}
      break outer;
    }
  }
  return count;
}

function randomSprite(){
  if(rt.drag)return;
  frames.pause();
  H.push();
  let n=0,tries=0;
  do{n=genSprite();tries++;}while(n<Math.max(8,S.w*S.h*.05)&&tries<6);
  C.render();C.drawOverlay();
  toast('Случайный спрайт готов ✦','success');A.rand();
}

function makeExportCanvas(){
  const c=document.createElement('canvas');
  c.width=S.w*S.scale;c.height=S.h*S.scale;
  const x=c.getContext('2d');x.imageSmoothingEnabled=false;
  x.drawImage(D.art,0,0,c.width,c.height);
  return c;
}

function makeSheetCanvas(){
  const framesList=S.frames&&S.frames.length?S.frames:[S.px];
  const n=framesList.length;
  const scale=Math.max(1,Math.min(S.scale,Math.floor(8192/(S.w*n))||1));
  const c=document.createElement('canvas');
  c.width=S.w*n*scale;c.height=S.h*scale;
  const x=c.getContext('2d');x.imageSmoothingEnabled=false;
  const tmp=document.createElement('canvas');
  tmp.width=S.w;tmp.height=S.h;
  const tx=tmp.getContext('2d');
  framesList.forEach((px,i)=>{
    tx.putImageData(new ImageData(px,S.w,S.h),0,0);
    x.drawImage(tmp,i*S.w*scale,0,S.w*scale,S.h*scale);
  });
  return {c,scale,n};
}

function downloadCanvas(c,name,msg){
  const save=url=>{
    const a=document.createElement('a');a.href=url;a.download=name;
    document.body.appendChild(a);a.click();a.remove();
    toast(msg,'success');A.ok();
  };
  c.toBlob(b=>{
    if(!b){save(c.toDataURL('image/png'));return;}
    const u=URL.createObjectURL(b);save(u);
    setTimeout(()=>URL.revokeObjectURL(u),4000);
  },'image/png');
}

function exportPNG(){
  const c=makeExportCanvas(),name='pixel-lab_'+S.w+'x'+S.h+'_x'+S.scale+'.png';
  downloadCanvas(c,name,'PNG '+c.width+'×'+c.height+' сохранён');
}

function exportSheet(){
  const {c,scale,n}=makeSheetCanvas();
  const name='pixel-lab_sheet_'+n+'f_'+S.w+'x'+S.h+'_x'+scale+'.png';
  downloadCanvas(c,name,'Спрайт-лист '+n+' кадр(ов) сохранён');
}

async function copyImage(){
  try{
    if(!navigator.clipboard||!window.ClipboardItem)throw new Error('no');
    const c=makeExportCanvas();
    const b=await new Promise(r=>c.toBlob(r,'image/png'));
    if(!b)throw new Error('blob');
    await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);
    toast('PNG скопирован в буфер','success');A.ok();
  }catch(e){toast('Буфер недоступен — используйте «Скачать PNG»','warn');A.err();}
}

function init(){
  D.unBtn.addEventListener('click',()=>H.undo());
  D.reBtn.addEventListener('click',()=>H.redo());
  D.clrBtn.addEventListener('click',clearCanvas);
  D.rndBtn.addEventListener('click',randomSprite);
  D.scaleSel.addEventListener('change',()=>{S.scale=+D.scaleSel.value;A.toggle();St.queue();});
  D.dlBtn.addEventListener('click',exportPNG);
  D.dlTop.addEventListener('click',exportPNG);
  D.copyBtn.addEventListener('click',copyImage);
  D.sheetBtn.addEventListener('click',exportSheet);
}

export const actions = { init, clear:clearCanvas, fill:doFill, randomSprite, exportPNG, exportSheet, copy:copyImage };
