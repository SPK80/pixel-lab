/* Точка входа: восстановление состояния, стартовый спрайт и запуск модулей. */
import { S, rt } from './state.js';
import { dom as D } from './dom.js';
import { util as U } from './utils.js';
import { pixels as P } from './pixels.js';
import { storage } from './storage.js';
import { canvas } from './canvas.js';
import { tools } from './tools.js';
import { colors } from './colors.js';
import { audio, toast } from './feedback.js';
import { controls } from './controls.js';
import { actions } from './actions.js';
import { frames } from './frames.js';
import { pointer } from './pointer.js';
import { hotkeys } from './hotkeys.js';
import { help } from './help.js';
import { history } from './history.js';

function seedInvader(){
  const rows=['..X.....X..','...X...X...','..XXXXXXX..','.XX.XXX.XX.','XXXXXXXXXXX','X.XXXXXXX.X','X.X.....X.X','...XX.XX...'];
  const body=U.hexRgba('#a7f070'),shade=U.hexRgba('#38b764'),eye=U.hexRgba('#1a1c2c');
  const ox=5,oy=8;
  rows.forEach((row,ry)=>{
    for(let rx=0;rx<11;rx++){
      let col=null;
      if(row[rx]==='X')col=ry>=5?shade:body;
      else if(ry===3&&(rx===3||rx===7))col=eye;
      if(!col)continue;
      for(let sy=0;sy<2;sy++)for(let sx=0;sx<2;sx++)P.setRaw(ox+rx*2+sx,oy+ry*2+sy,col);
    }
  });
}

function boot(){
  const restored=storage.load();
  if(!restored)seedInvader();

  canvas.rebuild();
  tools.buildRail();
  colors.init();
  colors.buildPalette();
  colors.renderRecent();
  audio.init();
  controls.init();
  actions.init();
  frames.init();
  pointer.init();
  hotkeys.init();
  help.init();

  /* синхронизация контролов с состоянием */
  D.swP.style.background=S.primary;D.swS.style.background=S.secondary;
  D.colIn.value=S.primary;D.hexIn.value=S.primary.slice(1).toUpperCase();
  D.palSel.value=S.palette;
  D.brushR.value=S.brush;D.brushVal.textContent=S.brush+' px';U.syncRange(D.brushR);
  D.tFill.checked=S.shapeFill;D.tMirX.checked=S.mirrorX;D.tMirY.checked=S.mirrorY;
  D.tGrid.checked=S.grid;D.tChk.checked=S.checker;
  D.wrap.classList.toggle('solid',!S.checker);
  D.scaleSel.value=String(S.scale);

  audio.syncSound();canvas.syncSizeUI();tools.selectTool(S.tool,false);history.ui();
  canvas.computeFit();canvas.render();

  new ResizeObserver(()=>canvas.computeFit()).observe(D.vp);
  window.addEventListener('resize',()=>canvas.computeFit());
  window.addEventListener('beforeunload',()=>{clearTimeout(rt.saveTimer);storage.save();});

  if(restored)setTimeout(()=>toast(S.frames.length>1?'Рисунок и кадры восстановлены из автосохранения':'Рисунок восстановлен из автосохранения','info'),600);
  else setTimeout(()=>toast('Нарисуйте что-нибудь! N — новый кадр, «?» в шапке — все клавиши','info'),900);
}

boot();
