/* Обратная связь: 8-битные звуки, кнопка mute и тосты. */
(function (PL) {
'use strict';

/* ---------- звук ---------- */
let AC=null,master=null;

function actx(){
  if(!PL.S.sound)return null;
  try{
    if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.14;master.connect(AC.destination);}
    if(AC.state==='suspended')AC.resume();
    return AC;
  }catch(e){return null;}
}

function blip(f,d,type,g,when){
  const c=actx();if(!c)return;
  d=d||.06;type=type||'square';g=g==null?1:g;when=when||0;
  const t=c.currentTime+when,o=c.createOscillator(),gn=c.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);
  gn.gain.setValueAtTime(.0001,t);
  gn.gain.exponentialRampToValueAtTime(.5*g,t+.008);
  gn.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(gn);gn.connect(master);o.start(t);o.stop(t+d+.03);
}

const sTick  =()=>blip(740,.03,'square',.22);
const sPick  =()=>blip(880,.05,'triangle',.8);
const sToggle=()=>blip(600,.04,'square',.5);
const sErr   =()=>blip(140,.14,'sawtooth',.6);
const sUndo  =()=>{blip(392,.05,'square',.7);blip(262,.06,'square',.7,.055);};
const sRedo  =()=>{blip(262,.05,'square',.7);blip(392,.06,'square',.7,.055);};
const sClear =()=>blip(196,.13,'sawtooth',.5);
const sOk    =()=>{blip(523,.07,'square',.7);blip(659,.07,'square',.7,.07);blip(784,.1,'square',.7,.14);};
const sRand  =()=>{for(let i=0;i<4;i++)blip(330*Math.pow(1.26,Math.floor(Math.random()*5)),.07,'square',.6,i*.06);};

function syncSound(){
  const { S, dom } = PL;
  dom.sndUse.setAttribute('href',S.sound?'#i-snd':'#i-mute');
  dom.sndBtn.classList.toggle('on',S.sound);
  dom.sndBtn.setAttribute('aria-pressed',S.sound);
  dom.sndBtn.title=S.sound?'Звук: вкл (клик — выключить)':'Звук: выкл (клик — включить)';
}

function initSound(){
  PL.dom.sndBtn.addEventListener('click',()=>{
    PL.S.sound=!PL.S.sound;syncSound();
    if(PL.S.sound)sToggle();
    PL.storage.queue();
  });
}

/* ---------- тосты ---------- */
const TICONS={success:'#i-check',warn:'#i-alert',danger:'#i-alert',info:'#i-info'};

function toast(msg,type){
  type=type||'info';
  const box=PL.dom.toasts;
  while(box.children.length>=3)box.firstChild.remove();
  const el=document.createElement('div');
  el.className='toast t-'+type;
  el.innerHTML='<svg class="icon"><use href="'+TICONS[type]+'"/></svg><span></span>';
  el.lastChild.textContent=msg;
  box.appendChild(el);
  setTimeout(()=>{el.classList.add('bye');setTimeout(()=>el.remove(),260);},2800);
}

PL.audio = { actx, blip, tick:sTick, pick:sPick, toggle:sToggle, err:sErr, undo:sUndo, redo:sRedo, clear:sClear, ok:sOk, rand:sRand, syncSound, init:initSound };
PL.toast = toast;
})(window.PL = window.PL || {});
