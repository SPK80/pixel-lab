/* Точка входа: восстановление состояния, стартовый спрайт и запуск модулей. */
(function (PL) {
'use strict';

function seedInvader(){
  const P = PL.pixels, U = PL.util;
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
  const S=PL.S, rt=PL.rt, D=PL.dom;

  const restored=PL.storage.load();
  if(!restored)seedInvader();

  PL.canvas.rebuild();
  PL.tools.buildRail();
  PL.colors.init();
  PL.colors.buildPalette();
  PL.colors.renderRecent();
  PL.audio.init();
  PL.controls.init();
  PL.actions.init();
  PL.frames.init();
  PL.pointer.init();
  PL.hotkeys.init();
  PL.help.init();

  /* синхронизация контролов с состоянием */
  D.swP.style.background=S.primary;D.swS.style.background=S.secondary;
  D.colIn.value=S.primary;D.hexIn.value=S.primary.slice(1).toUpperCase();
  D.palSel.value=S.palette;
  D.brushR.value=S.brush;D.brushVal.textContent=S.brush+' px';PL.util.syncRange(D.brushR);
  D.tFill.checked=S.shapeFill;D.tMirX.checked=S.mirrorX;D.tMirY.checked=S.mirrorY;
  D.tGrid.checked=S.grid;D.tChk.checked=S.checker;
  D.wrap.classList.toggle('solid',!S.checker);
  D.scaleSel.value=String(S.scale);

  PL.audio.syncSound();PL.canvas.syncSizeUI();PL.tools.selectTool(S.tool,false);PL.history.ui();
  PL.canvas.computeFit();PL.canvas.render();

  new ResizeObserver(()=>PL.canvas.computeFit()).observe(D.vp);
  window.addEventListener('resize',()=>PL.canvas.computeFit());
  window.addEventListener('beforeunload',()=>{clearTimeout(rt.saveTimer);PL.storage.save();});

  if(restored)setTimeout(()=>PL.toast(PL.S.frames.length>1?'Рисунок и кадры восстановлены из автосохранения':'Рисунок восстановлен из автосохранения','info'),600);
  else setTimeout(()=>PL.toast('Нарисуйте что-нибудь! N — новый кадр, «?» в шапке — все клавиши','info'),900);
}

boot();
})(window.PL = window.PL || {});
