/* Пиксельные примитивы: буфер, кисть, симметрия, фигуры, спрей, заливка. */
(function (PL) {
'use strict';
const S = PL.S;

const inside=(x,y)=>x>=0&&y>=0&&x<S.w&&y<S.h;

function setRaw(x,y,c){if(!inside(x,y))return;const i=(y*S.w+x)*4;S.px[i]=c[0];S.px[i+1]=c[1];S.px[i+2]=c[2];S.px[i+3]=c[3];}
function getPx(x,y){const i=(y*S.w+x)*4;return[S.px[i],S.px[i+1],S.px[i+2],S.px[i+3]];}
function brushOffs(){const n=S.brush,s=-Math.floor((n-1)/2),o=[];for(let i=0;i<n;i++)o.push(s+i);return o;}
function mirrorPts(x,y){
  const p=[[x,y]];
  if(S.mirrorX)p.push([S.w-1-x,y]);
  if(S.mirrorY)p.push([x,S.h-1-y]);
  if(S.mirrorX&&S.mirrorY)p.push([S.w-1-x,S.h-1-y]);
  return p;
}
function plotBrush(x,y,c){const o=brushOffs();for(const dy of o)for(const dx of o)for(const[mx,my]of mirrorPts(x+dx,y+dy))setRaw(mx,my,c);}
function lineCells(x0,y0,x1,y1){
  const pts=[];let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;
  for(;;){pts.push([x0,y0]);if(x0===x1&&y0===y1)break;const e2=2*err;if(e2>=dy){err+=dy;x0+=sx;}if(e2<=dx){err+=dx;y0+=sy;}}
  return pts;
}
function rectCells(x0,y0,x1,y1,filled){
  const a=Math.min(x0,x1),b=Math.max(x0,x1),c=Math.min(y0,y1),d=Math.max(y0,y1),out=[];
  for(let y=c;y<=d;y++)for(let x=a;x<=b;x++)if(filled||x===a||x===b||y===c||y===d)out.push([x,y]);
  return out;
}
function ellipseCells(x0,y0,x1,y1,filled){
  const a=Math.min(x0,x1),b=Math.max(x0,x1),c=Math.min(y0,y1),d=Math.max(y0,y1);
  if(a===b||c===d)return lineCells(x0,y0,x1,y1);
  const cx=(a+b)/2,cy=(c+d)/2,rx=(b-a)/2+.25,ry=(d-c)/2+.25;
  const ins=(x,y)=>{const u=(x-cx)/rx,v=(y-cy)/ry;return u*u+v*v<=1;};
  const out=[];
  for(let y=c;y<=d;y++)for(let x=a;x<=b;x++){
    if(!ins(x,y))continue;
    if(filled||!ins(x-1,y)||!ins(x+1,y)||!ins(x,y-1)||!ins(x,y+1))out.push([x,y]);
  }
  return out;
}
function shapeCells(type,s,e){
  if(type==='line')return lineCells(s[0],s[1],e[0],e[1]);
  if(type==='rect')return rectCells(s[0],s[1],e[0],e[1],S.shapeFill);
  return ellipseCells(s[0],s[1],e[0],e[1],S.shapeFill);
}
function expandCells(cells){
  const out=[],seen=new Set(),o=brushOffs();
  for(const[x,y]of cells)for(const dy of o)for(const dx of o)for(const[mx,my]of mirrorPts(x+dx,y+dy)){
    if(!inside(mx,my))continue;
    const k=my*S.w+mx;if(seen.has(k))continue;seen.add(k);out.push([mx,my]);
  }
  return out;
}
function sprayAt(x,y,c){
  const r=S.brush+1,n=S.brush*4;
  for(let i=0;i<n;i++){
    const dx=Math.floor(Math.random()*(2*r+1))-r,dy=Math.floor(Math.random()*(2*r+1))-r;
    if(dx*dx+dy*dy<=r*r&&Math.random()<.6)for(const[mx,my]of mirrorPts(x+dx,y+dy))setRaw(mx,my,c);
  }
}
function fillRegion(sx,sy,c){
  const w=S.w,h=S.h,px=S.px,si=(sy*w+sx)*4;
  const tr=px[si],tg=px[si+1],tb=px[si+2],ta=px[si+3];
  if(tr===c[0]&&tg===c[1]&&tb===c[2]&&ta===c[3])return false;
  const st=[sx,sy];
  while(st.length){
    const y=st.pop(),x=st.pop(),i=(y*w+x)*4;
    if(px[i]!==tr||px[i+1]!==tg||px[i+2]!==tb||px[i+3]!==ta)continue;
    px[i]=c[0];px[i+1]=c[1];px[i+2]=c[2];px[i+3]=c[3];
    if(x>0)st.push(x-1,y);if(x<w-1)st.push(x+1,y);
    if(y>0)st.push(x,y-1);if(y<h-1)st.push(x,y+1);
  }
  return true;
}

PL.pixels = { inside, setRaw, getPx, brushOffs, mirrorPts, plotBrush, lineCells, rectCells, ellipseCells, shapeCells, expandCells, sprayAt, fillRegion };
})(window.PL = window.PL || {});
