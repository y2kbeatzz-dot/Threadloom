'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const paused=()=>document.documentElement.classList.contains('fx-reduced')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const tools=$('extraTools'),toggle=$('toolsToggle');
 function setTools(open){
   if(!open&&tools.contains(document.activeElement))toggle.focus();
   tools.classList.toggle('is-collapsed',!open);
   tools.inert=!open;
   toggle.setAttribute('aria-expanded',String(open));
   toggle.firstChild.textContent=open?'Fewer tools ':'More tools ';
 }
 setTools(true);
 toggle.onclick=()=>setTools(toggle.getAttribute('aria-expanded')!=='true');

 const segments=$('readerSegments'),cards=$('detailCards'), mode=$('readerMode'), controls=$('readerControls'), scrub=$('readerScrub'), pos=$('readerPosition'), prev=$('readerPrev'), next=$('readerNext');
 let reading=false,index=0,settle=0,scrubStart=null,scrubPointer=null,previewIndex=null,lastTap=null,down=null,burstTimer=0;
 const count=()=>cards.children.length;
 const clamp=i=>Math.min(Math.max(0,count()-1),Math.max(0,i));
 const offset=i=>(cards.children[i]?.offsetLeft||0)-(cards.children[0]?.offsetLeft||0);
 function scrollTo(i,instant=false){
   cards.scrollTo({left:offset(clamp(i)),behavior:instant||paused()?'instant':'smooth'});
 }
 function commit(i,{scroll=true,instant=false}={}){
   index=clamp(i);previewIndex=null;
   if(scroll)scrollTo(index,instant);
   scrub.value=String(index+1);
   pos.textContent=count()?'Card '+(index+1)+' of '+count():'No cards';
   scrub.setAttribute('aria-valuetext',pos.textContent);
   prev.disabled=index===0;next.disabled=index>=count()-1;
   for(let n=0;n<segments.children.length;n++){const segment=segments.children[n];segment.classList.toggle('is-past',n<index);if(n===index)segment.setAttribute('aria-current','true');else segment.removeAttribute('aria-current');}
   for(let n=0;n<count();n++){
     const card=cards.children[n];
     if(reading&&n!==index){
       if(card.contains(document.activeElement))mode.focus({preventScroll:true});
       for(const media of card.querySelectorAll('audio,video'))media.pause();
     }
     card.inert=reading&&n!==index;
   }
 }
 function setReader(enabled){
   clearTimeout(settle);scrubStart=null;scrubPointer=null;cards.classList.remove('is-scrubbing');lastTap=null;down=null;
   reading=!!enabled&&count()>1;cards.classList.toggle('reader-track',reading);
   mode.setAttribute('aria-pressed',String(reading));
   const text=reading?'View all cards':'Read one at a time';if(window.ThreadloomIcons)window.ThreadloomIcons.label(mode,reading?'grid':'list',text);else mode.textContent=text;
   controls.hidden=!reading;segments.hidden=!reading;
   commit(reading?index:0,{instant:true});
 }
 const nearest=()=>{let best=0,distance=Infinity;for(let i=0;i<count();i++){const d=Math.abs(cards.scrollLeft-offset(i));if(d<distance){distance=d;best=i;}}return best;};
 function resetReader(){
   index=0;mode.hidden=count()<2;scrub.max=String(Math.max(1,count()));segments.replaceChildren();
   for(let i=0;i<count();i++){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Card '+(i+1));b.onclick=()=>commit(i);segments.append(b);}
   setReader(count()>1);
 }
 mode.onclick=()=>setReader(!reading);
 prev.onclick=()=>commit(index-1);
 next.onclick=()=>commit(index+1);
 // Direct, fractional tracking while the pointer is held; the committed card
 // and live announcement change only when the user releases.
 function trackScrub(e){
   const bounds=scrub.getBoundingClientRect(),inset=8;
   const fraction=Math.max(0,Math.min(1,(e.clientX-bounds.left-inset)/Math.max(1,bounds.width-2*inset)));
   const position=fraction*Math.max(0,count()-1);
   previewIndex=clamp(Math.round(position));
   scrub.value=String(previewIndex+1);
   if(paused())scrollTo(previewIndex,true);
   else cards.scrollTo({left:fraction*offset(count()-1),behavior:'instant'});
 }
 function finishScrub(cancel){
   if(scrubStart===null)return;
   const final=cancel?scrubStart:previewIndex??scrubStart, pointer=scrubPointer;
   scrubStart=null;scrubPointer=null;cards.classList.remove('is-scrubbing');
   if(pointer!==null&&scrub.hasPointerCapture(pointer))scrub.releasePointerCapture(pointer);
   commit(final,{instant:cancel});
 }
 scrub.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||!reading)return;
   e.preventDefault();scrub.focus({preventScroll:true});clearTimeout(settle);
   scrubStart=index;scrubPointer=e.pointerId;cards.classList.add('is-scrubbing');
   scrub.setPointerCapture(e.pointerId);trackScrub(e);
 });
 scrub.addEventListener('pointermove',e=>{if(e.pointerId===scrubPointer)trackScrub(e);});
 scrub.addEventListener('pointerup',e=>{if(e.pointerId===scrubPointer){trackScrub(e);finishScrub(false);}});
 scrub.addEventListener('pointercancel',()=>finishScrub(true));
 scrub.addEventListener('lostpointercapture',()=>finishScrub(true));
 scrub.addEventListener('input',()=>{if(scrubStart===null)commit(clamp(Number(scrub.value)-1));});
 cards.addEventListener('scroll',()=>{
   if(!reading||scrubStart!==null)return;
   clearTimeout(settle);
   settle=setTimeout(()=>{if(reading&&scrubStart===null)commit(nearest(),{scroll:false});},180);
 },{passive:true});
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(reading&&scrubStart===null&&cards.clientWidth)scrollTo(index,true);}).observe(cards);
 const interactive=e=>e.target.closest('button,a,input,textarea,select,audio,video,[contenteditable],[role="button"],[data-board-player]');
 cards.addEventListener('pointerdown',e=>{
   // Native horizontal scrolling remains available; never intercept media actions or swipes.
   down=e.isPrimary&&e.button===0&&!interactive(e)?{x:e.clientX,y:e.clientY,id:e.pointerId,at:performance.now()}:null;
 });
 cards.addEventListener('pointercancel',()=>{down=null;lastTap=null;});
 cards.addEventListener('pointerup',e=>{
   const start=down;down=null;
   if(!start||start.id!==e.pointerId||interactive(e)||Math.hypot(e.clientX-start.x,e.clientY-start.y)>12||performance.now()-start.at>400){lastTap=null;return;}
   // Do not treat selecting text as a like.
   if(e.pointerType==='mouse'&&e.target.closest('p,h2,.fx-text-target')&&window.getSelection()?.toString()){lastTap=null;return;}
   const tap={x:e.clientX,y:e.clientY,at:performance.now(),card:e.target.closest('article')};
   if(tap.card&&lastTap?.card===tap.card&&tap.at-lastTap.at<350&&Math.hypot(tap.x-lastTap.x,tap.y-lastTap.y)<32){
     lastTap=null;cards.dispatchEvent(new CustomEvent('threadloom:doubletap'));
   }else lastTap=tap;
 });
 const reaction=$('boardReaction');
 function clearReaction(){clearTimeout(burstTimer);reaction.replaceChildren();}
 function react(){
   clearReaction();if(paused()||$('detail').hidden)return;
   for(let i=0;i<7;i++){
     const dot=document.createElement('span');
     dot.textContent=i===0?'♥':'✦';dot.style.setProperty('--angle',((i-1)*60-90)+'deg');dot.style.setProperty('--delay',(i===0?0:45+i*18)+'ms');
     reaction.append(dot);
   }
   burstTimer=setTimeout(clearReaction,950);
 }
 function leaveReader(){clearTimeout(settle);finishScrub(true);down=null;lastTap=null;clearReaction();}
 window.ThreadloomInteractions={resetReader,react,leaveReader,realign:()=>{if(reading)scrollTo(index,true);}};
})();
