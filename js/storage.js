/* Автосохранение в localStorage и восстановление состояния (кадры + настройки). */
(function (PL) {
'use strict';

const KEY = PL.config.LSKEY;
const V = 2;

function frameList(){
  const { S } = PL;
  return S.frames && S.frames.length ? S.frames : [S.px];
}

function doSave(){
  const { S, dom } = PL;
  try{
    localStorage.setItem(KEY,JSON.stringify({
      v:V,w:S.w,h:S.h,
      frames:frameList().map(f=>PL.util.b64(f)),
      frameIndex:S.frameIndex,fps:S.fps,onion:S.onion,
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
    if((d.v!==1&&d.v!==2)||!Number.isInteger(d.w)||!Number.isInteger(d.h)||d.w<4||d.w>64||d.h<4||d.h>64)return false;

    let frames=null,index=0;
    if(d.v===2&&Array.isArray(d.frames)&&d.frames.length){
      if(d.frames.length>config.MAX_FRAMES)return false;
      frames=[];
      for(const item of d.frames){
        if(typeof item!=='string')return false;
        const px=util.unb64(item);
        if(px.length!==d.w*d.h*4)return false;
        frames.push(px);
      }
      index=util.clamp(d.frameIndex|0,0,frames.length-1);
    }else{
      const px=util.unb64(d.data);if(px.length!==d.w*d.h*4)return false;
      frames=[px];
    }

    S.w=d.w;S.h=d.h;
    S.frames=frames;S.frameIndex=index;S.px=frames[index];
    S.fps=util.clamp(Math.round(d.fps)||8,1,24);S.onion=!!d.onion;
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
