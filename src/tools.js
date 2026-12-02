/* Рейл инструментов: построение кнопок и выбор инструмента. */
import { S } from './state.js';
import { dom as D } from './dom.js';
import { canvas as C } from './canvas.js';
import { storage as St } from './storage.js';
import { audio as A } from './feedback.js';
import { config } from './config.js';

const { TOOLS } = config;

function buildRail(){
  D.rail.innerHTML='';
  TOOLS.forEach((t,i)=>{
    if(i===5){const hr=document.createElement('hr');D.rail.appendChild(hr);}
    const b=document.createElement('button');
    b.className='tool';b.dataset.tool=t.id;b.style.setProperty('--i',i);
    b.title=t.name+' ('+t.key+')';b.setAttribute('aria-pressed','false');
    b.innerHTML='<svg class="icon" style="width:22px;height:22px"><use href="#i-'+t.id+'"/></svg><span class="key">'+t.key+'</span>';
    b.addEventListener('click',()=>selectTool(t.id,true));
    D.rail.appendChild(b);
  });
}

function selectTool(id,sound){
  S.tool=id;
  const t=TOOLS.find(t=>t.id===id);
  for(const b of D.rail.querySelectorAll('.tool')){
    const on=b.dataset.tool===id;
    b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);
  }
  D.hint.textContent=t.hint;D.toolName.textContent=t.name;
  C.drawOverlay();St.queue();
  if(sound)A.blip(300+TOOLS.indexOf(t)*60,.05,'square',.6);
}

export const tools = { buildRail, selectTool };
