/* Диалог «Горячие клавиши». */
(function (PL) {
'use strict';
const D = PL.dom;

function openHelp(){
  if(!D.helpDlg.open){
    if(D.helpDlg.showModal)D.helpDlg.showModal();
    else D.helpDlg.setAttribute('open','');
    PL.audio.blip(660,.05,'triangle',.6);
  }
}

function init(){
  D.helpBtn.addEventListener('click',()=>{openHelp();});
  D.helpClose.addEventListener('click',()=>D.helpDlg.close());
  D.helpDlg.addEventListener('click',e=>{if(e.target===D.helpDlg)D.helpDlg.close();});
}

PL.help = { open:openHelp, init };
})(window.PL = window.PL || {});
