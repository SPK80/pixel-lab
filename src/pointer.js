/* Указатель: рисование, фигуры, пипетка, панорамирование, зум колесом. */
import { S, rt } from './state.js';
import { dom as D } from './dom.js';
import { pixels as P } from './pixels.js';
import { canvas as C } from './canvas.js';
import { history as H } from './history.js';
import { colors as Col } from './colors.js';
import { actions as Act } from './actions.js';
import { util as U } from './utils.js';
import { audio as A, toast } from './feedback.js';
import { frames } from './frames.js';

function evCell(e){const r=D.ov.getBoundingClientRect();return[Math.floor((e.clientX-r.left)/S.cell),Math.floor((e.clientY-r.top)/S.cell)];}
function updCoords(c){D.coords.textContent=(c&&P.inside(c[0],c[1]))?('X '+String(c[0]).padStart(2,'0')+' · Y '+String(c[1]).padStart(2,'0')):'X — · Y —';}
function resolveColor(button){return S.tool==='eraser'?[0,0,0,0]:U.hexRgba(button===2?S.secondary:S.primary);}

function pickAt(cell,button){
  const[x,y]=cell;
  if(!P.inside(x,y))return;
  const p=P.getPx(x,y);
  if(p[3]===0){toast('Прозрачная клетка — цвет не изменён','info');A.err();return;}
  const hex=U.rgbHex(p[0],p[1],p[2]);
  if(button===2)Col.setSecondary(hex);else Col.setPrimary(hex);
  Col.recentPush(hex);A.pick();
}

function init(){
  D.ov.addEventListener('pointerdown',e=>{
    if(rt.drag)return;
    frames.pause();
    A.actx();
    if(e.button===1||rt.spaceHeld){
      e.preventDefault();
      rt.drag={mode:'pan',pid:e.pointerId,sx:e.clientX,sy:e.clientY,sl:D.vp.scrollLeft,st:D.vp.scrollTop};
      D.ov.setPointerCapture(e.pointerId);D.vp.classList.add('panning');return;
    }
    if(e.button!==0&&e.button!==2)return;
    e.preventDefault();
    D.ov.setPointerCapture(e.pointerId);
    const cell=evCell(e);rt.hover=cell;updCoords(cell);
    if(e.altKey||S.tool==='picker'){pickAt(cell,e.button);rt.drag={mode:'pick',pid:e.pointerId};C.drawOverlay();return;}
    if(S.tool==='fill'){Act.fill(cell[0],cell[1],e.button===2?S.secondary:S.primary);rt.drag={mode:'pick',pid:e.pointerId};return;}
    if(S.tool==='line'||S.tool==='rect'||S.tool==='ellipse'){
      rt.drag={mode:'shape',pid:e.pointerId,start:cell,end:cell,button:e.button};A.tick();C.drawOverlay();return;
    }
    H.push();
    rt.drag={mode:'draw',pid:e.pointerId,last:cell,color:resolveColor(e.button)};
    if(S.tool==='spray')P.sprayAt(cell[0],cell[1],rt.drag.color);else P.plotBrush(cell[0],cell[1],rt.drag.color);
    if(S.tool!=='eraser')Col.recentPush(e.button===2?S.secondary:S.primary);
    C.render();C.drawOverlay();A.tick();
  });

  D.ov.addEventListener('pointermove',e=>{
    const cell=evCell(e);rt.hover=cell;updCoords(cell);
    if(!rt.drag){C.drawOverlay();return;}
    if(e.pointerId!==rt.drag.pid)return;
    if(rt.drag.mode==='pan'){D.vp.scrollLeft=rt.drag.sl-(e.clientX-rt.drag.sx);D.vp.scrollTop=rt.drag.st-(e.clientY-rt.drag.sy);return;}
    if(rt.drag.mode==='draw'){
      if(S.tool==='spray')P.sprayAt(cell[0],cell[1],rt.drag.color);
      else for(const[x,y]of P.lineCells(rt.drag.last[0],rt.drag.last[1],cell[0],cell[1]))P.plotBrush(x,y,rt.drag.color);
      rt.drag.last=cell;C.render();
    }else if(rt.drag.mode==='shape')rt.drag.end=cell;
    C.drawOverlay();
  });

  function endPointer(e){
    if(!rt.drag||e.pointerId!==rt.drag.pid)return;
    if(rt.drag.mode==='shape'){
      H.push();
      const hex=rt.drag.button===2?S.secondary:S.primary;
      const col=U.hexRgba(hex);
      for(const[x,y]of P.expandCells(P.shapeCells(S.tool,rt.drag.start,rt.drag.end)))P.setRaw(x,y,col);
      Col.recentPush(hex);C.render();A.blip(660,.05,'square',.6);
    }
    if(rt.drag.mode==='pan')D.vp.classList.remove('panning');
    rt.drag=null;C.drawOverlay();
  }

  D.ov.addEventListener('pointerup',endPointer);
  D.ov.addEventListener('pointercancel',e=>{if(rt.drag&&e.pointerId===rt.drag.pid){if(rt.drag.mode==='pan')D.vp.classList.remove('panning');rt.drag=null;C.drawOverlay();}});
  D.ov.addEventListener('pointerleave',()=>{if(!rt.drag){rt.hover=null;updCoords(null);C.drawOverlay();}});
  D.vp.addEventListener('contextmenu',e=>e.preventDefault());
  D.vp.addEventListener('wheel',e=>{
    e.preventDefault();
    if(rt.drag)return;
    C.setZoom(S.zoom*(e.deltaY<0?1.12:1/1.12),e.clientX,e.clientY);
  },{passive:false});
}

export const pointer = { init, pickAt };
