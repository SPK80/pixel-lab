/* Диалог «Горячие клавиши». */
import { dom as D } from './dom.js';
import { audio } from './feedback.js';

function openHelp(){
  if(!D.helpDlg.open){
    if(D.helpDlg.showModal)D.helpDlg.showModal();
    else D.helpDlg.setAttribute('open','');
    audio.blip(660,.05,'triangle',.6);
  }
}

function init(){
  D.helpBtn.addEventListener('click',()=>{openHelp();});
  D.helpClose.addEventListener('click',()=>D.helpDlg.close());
  D.helpDlg.addEventListener('click',e=>{if(e.target===D.helpDlg)D.helpDlg.close();});
}

export const help = { open:openHelp, init };
