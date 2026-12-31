'use strict';
(() => {
 const version='2026-12-v2', localKey='loom-terms', cookie='threadloom_terms';
 const dialog=document.getElementById('termsDialog'), form=document.getElementById('termsForm');
 let accepted=false;
 try{accepted=localStorage.getItem(localKey)===version;}catch{}
 try{if(!accepted)accepted=document.cookie.split(';').some(v=>v.trim()===cookie+'='+version);}catch{}
 window.ThreadloomTermsAccepted=accepted;
 const show=()=>{if(!dialog.open)dialog.showModal();};
 const update=()=>{const b=document.getElementById('termsLink'),label=accepted?'Terms accepted':'Terms';if(window.ThreadloomIcons)window.ThreadloomIcons.label(b,accepted?'check':'info',label);else{b.dataset.uiIcon=accepted?'check':'info';b.textContent=label;}};
 document.getElementById('termsLink').addEventListener('click',show);
 dialog.addEventListener('cancel',event=>{if(!accepted)event.preventDefault();});
 form.addEventListener('submit',event=>{
  event.preventDefault();
  accepted=true;window.ThreadloomTermsAccepted=true;
  let saved=false;
  try{localStorage.setItem(localKey,version);saved=localStorage.getItem(localKey)===version;}catch{}
  try{document.cookie=cookie+'='+version+'; Path=/Threadloom; Max-Age=31536000; SameSite=Lax; Secure';saved=document.cookie.split(';').some(v=>v.trim()===cookie+'='+version)||saved;}catch{}
  if(!saved){const note=document.getElementById('notice');if(note)note.textContent='This browser blocks saved preferences. It may ask you to agree again after a reload.';}
  update();dialog.close();window.dispatchEvent(new Event('threadloom:terms-accepted'));
 });
 update();
 if(!accepted)show();
})();
