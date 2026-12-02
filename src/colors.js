/* Основной и вторичный цвет, недавние цвета и палитры. */
import { S } from './state.js';
import { dom as D } from './dom.js';
import { storage as St } from './storage.js';
import { audio as A } from './feedback.js';
import { config } from './config.js';

function setPrimary(hex){
  S.primary=hex;D.swP.style.background=hex;
  if(D.colIn.value!==hex)D.colIn.value=hex;
  if(document.activeElement!==D.hexIn)D.hexIn.value=hex.slice(1).toUpperCase();
  refreshPalSel();St.queue();
}
function setSecondary(hex){S.secondary=hex;D.swS.style.background=hex;refreshPalSel();St.queue();}
function swapColors(){const a=S.primary;setPrimary(S.secondary);setSecondary(a);A.toggle();}

function recentPush(hex){
  const i=S.recent.indexOf(hex);
  if(i===0)return;
  if(i>0)S.recent.splice(i,1);
  S.recent.unshift(hex);if(S.recent.length>10)S.recent.pop();
  renderRecent();St.queue();
}

function renderRecent(){
  D.recentRow.innerHTML='';
  if(!S.recent.length){D.recentRow.innerHTML='<span class="empty">пока пусто</span>';return;}
  for(const c of S.recent){
    const b=document.createElement('button');
    b.style.background=c;b.dataset.c=c;b.title=c+' · ПКМ — вторичный';
    D.recentRow.appendChild(b);
  }
}

function refreshPalSel(){
  for(const b of D.palGrid.children){
    b.classList.toggle('on',b.dataset.c===S.primary);
    b.classList.toggle('s2',b.dataset.c===S.secondary);
  }
}

function buildPalette(){
  D.palGrid.innerHTML='';
  for(const c of config.PALETTES[S.palette].colors){
    const b=document.createElement('button');
    b.className='sw';b.style.background=c;b.dataset.c=c;b.title=c+' · ПКМ — вторичный';
    D.palGrid.appendChild(b);
  }
  refreshPalSel();
}

function init(){
  D.palGrid.addEventListener('click',e=>{const b=e.target.closest('.sw');if(!b)return;setPrimary(b.dataset.c);recentPush(b.dataset.c);A.pick();});
  D.palGrid.addEventListener('contextmenu',e=>{e.preventDefault();const b=e.target.closest('.sw');if(!b)return;setSecondary(b.dataset.c);A.pick();});
  D.recentRow.addEventListener('click',e=>{const b=e.target.closest('button[data-c]');if(!b)return;setPrimary(b.dataset.c);A.pick();});
  D.recentRow.addEventListener('contextmenu',e=>{e.preventDefault();const b=e.target.closest('button[data-c]');if(!b)return;setSecondary(b.dataset.c);A.pick();});

  D.colIn.addEventListener('input',()=>setPrimary(D.colIn.value));
  D.colIn.addEventListener('change',()=>{recentPush(D.colIn.value);A.pick();});

  D.hexIn.addEventListener('change',()=>{
    let v=D.hexIn.value.trim().replace(/^#/,'');
    if(/^[0-9a-fA-F]{3}$/.test(v))v=v.split('').map(ch=>ch+ch).join('');
    if(/^[0-9a-fA-F]{6}$/.test(v)){const hex='#'+v.toLowerCase();setPrimary(hex);recentPush(hex);A.pick();}
    else{D.hexWrap.classList.remove('err');void D.hexWrap.offsetWidth;D.hexWrap.classList.add('err');D.hexIn.value=S.primary.slice(1).toUpperCase();A.err();}
  });
  D.hexIn.addEventListener('keydown',e=>{if(e.key==='Enter')D.hexIn.blur();});

  D.swapBtn.addEventListener('click',swapColors);
  D.swS.addEventListener('click',swapColors);

  for(const key of Object.keys(config.PALETTES)){
    const o=document.createElement('option');o.value=key;o.textContent=config.PALETTES[key].name;D.palSel.appendChild(o);
  }
  D.palSel.addEventListener('change',()=>{S.palette=D.palSel.value;buildPalette();A.toggle();St.queue();});
}

export const colors = { setPrimary, setSecondary, swapColors, recentPush, renderRecent, refreshPalSel, buildPalette, init };
