/* Автосохранение в localStorage и восстановление состояния. */
(function (PL) {
'use strict';

const KEY = PL.config.LSKEY;

function doSave(){
  const { S, dom } = PL;
  try{
    localStorage.setItem(KEY,JSON.stringify({
      v:1,w:S.w,h:S.h,data:PL.util.b64(S.px),
      tool:S.tool,primary:S.primary,secondary:S.secondary,brush:S.brush,
      grid:S.grid,checker:S.checker,mirrorX:S.mirrorX,mirrorY:S.mirrorY,shapeFill:S.shapeFill,
      sound:S.sound,scale:S.scale,palette:S.palette,recent:S.recent
    }));
    dom.saveTxt.textContent='Сохранено';
    dom.saveInd.classList.remove('flash');void dom.saveInd.offsetWidth;dom.saveInd.classList.add('flash');
    setTimeout(()=>dom.saveInd.classList.remove('flash'),900);
  }catch(e){}
}

function queueSave(){
  clearTimeout(PL.rt.saveTimer);
  PL.rt.saveTimer=setTimeout(doSave,500);
}

function loadState(){
  const { S, config, util } = PL;
  try{
    const raw=localStorage.getItem(KEY);if(!raw)return false;
    const d=JSON.parse(raw);
    if(d.v!==1||!Number.isInteger(d.w)||!Number.isInteger(d.h)||d.w<4||d.w>64||d.h<4||d.h>64)return false;
    const px=util.unb64(d.data);if(px.length!==d.w*d.h*4)return false;
    S.w=d.w;S.h=d.h;S.px=px;
    if(config.PALETTES[d.palette])S.palette=d.palette;
    if(/^#[0-9a-f]{6}$/.test(d.primary))S.primary=d.primary;
    if(/^#[0-9a-f]{6}$/.test(d.secondary))S.secondary=d.secondary;
    if(config.TOOLS.some(t=>t.id===d.tool))S.tool=d.tool;
    S.brush=util.clamp(d.brush|0||1,1,4);
    S.grid=d.grid!==false;S.checker=d.checker!==false;
    S.mirrorX=!!d.mirrorX;S.mirrorY=!!d.mirrorY;S.shapeFill=!!d.shapeFill;
    S.sound=d.sound!==false;S.scale=[1,4,8,16].includes(d.scale)?d.scale:8;
    if(Array.isArray(d.recent))S.recent=d.recent.filter(c=>/^#[0-9a-f]{6}$/.test(c)).slice(0,10);
    return true;
  }catch(e){return false;}
}

PL.storage = { save:doSave, queue:queueSave, load:loadState };
})(window.PL = window.PL || {});
