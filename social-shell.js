'use strict';
(() => {
 const $=id=>document.getElementById(id), el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
 const button=(text,fn,cls)=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;};
 const query=(id,fn)=>$(id).addEventListener('click',fn);
 const UI=window.ThreadloomIcons;
 const icon=(name)=>UI.icon(name);
 const label=(node,name,text)=>UI.label(node,name,text);
 const iconOnly=(node,name,text)=>{UI.only(node,name);node.setAttribute('aria-label',text);node.title=text;return node;};
 const route=()=>window.ThreadloomNav.current();
 const go=id=>window.ThreadloomNav.go(id);
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}};
 const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
 const savedKey='threadloom-social-saved-v1',thoughtKey='threadloom-private-thought-v1';
 const initial=read(savedKey,[]);let saved=new Set(Array.isArray(initial)?initial.filter(x=>typeof x==='string'&&x.length<=80).slice(0,300):[]);
 let thought=read(thoughtKey,'');if(typeof thought!=='string')thought='';thought=thought.slice(0,80);
 let config={},items=[],feedMode='boards',isGrid=false,detailItem=null,profile={},boardCount=0,activityCount=0,toastTimer=0;
 const paused=()=>document.documentElement.classList.contains('fx-reduced')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const uid=id=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id||'');
 function toast(message){
   const node=$('socialToast');clearTimeout(toastTimer);node.textContent=message;node.hidden=false;
   toastTimer=setTimeout(()=>node.hidden=true,2400);
 }
 function avatar(node,person){
   const name=person.name||'Threadloom';node.replaceChildren();
   if(person.avatar){const img=el('img');img.alt='';img.src=person.avatar;node.append(img);}
   else if(node.id==='navProfileBadge')node.append(icon('user'));else node.textContent=name.trim().slice(0,1).toUpperCase()||'T';
 }
 function refreshProfile(person=profile,boards=boardCount,activity=activityCount){
   profile=person;boardCount=boards;activityCount=activity;
   for(const id of ['feedAvatar','profileHeroAvatar','navProfileBadge','thoughtAvatar','flipAvatar'])avatar($(id),person);
   $('feedName').textContent=person.name||'Your space';$('feedProfileCaption').textContent=person.name?'Your posting profile':'Set up your posting profile';
   $('profileHeroName').textContent=person.name||'Your profile';
   $('profileHeroBio').textContent=[person.pronouns,person.bio].filter(Boolean).join(' · ')||'Your posting profile and private boards live on this device.';
   $('profileBoardCount').textContent=String(boards);$('profileSavedCount').textContent=String(saved.size);$('profileActivityCount').textContent=String(activity);
   $('socialNoteLabel').textContent=thought||'Add a private thought';
   $('flipName').textContent=person.name||'Your profile';$('flipBackName').textContent=person.name||'Your profile';
   $('flipBio').textContent=[person.pronouns,person.bio].filter(Boolean).join(' · ')||'Add a bio and pronouns in Edit profile.';
 }
 function isSaved(id){return saved.has(id);}
 function toggleSave(id){
   if(!id)return;
   const next=new Set(saved);if(next.has(id))next.delete(id);else{if(next.size>=300){toast('Saved collection is full. Remove a board first.');return;}next.add(id);}
   if(!write(savedKey,[...next])){toast('Could not save on this device.');return;}
   saved=next;refreshProfile();syncSaveButtons();toast(saved.has(id)?'Saved to your collection':'Removed from saved boards');
   syncDetailActions();if(feedMode==='saved'&&route()==='public')render();
 }
 function syncSaveButtons(){
   for(const b of document.querySelectorAll('[data-save-key]')){
     const isOn=isSaved(b.dataset.saveKey);b.setAttribute('aria-pressed',String(isOn));
     const txt=b.querySelector('.save-label');if(txt){txt.textContent=isOn?'Saved':'Save';b.setAttribute('aria-label',isOn?'Saved':'Save');b.title=isOn?'Remove bookmark':'Save board';}else label(b,'bookmark',isOn?'Saved board':'Save board');
   }
 }
 const palettes={Planning:'#275d59',Creative:'#77528e',Research:'#315b83',Learning:'#735d37',default:'#465574'};
 const colorFor=category=>palettes[category]||palettes.default;
 function cover(item,open,local=false){
   const b=button('',open,'board-cover');b.style.setProperty('--cover',colorFor(item.category));
   b.setAttribute('aria-label',local?'Open '+item.title:'Open board preview: '+item.title);
   const category=el('span',item.category||'Board','cover-category'),visual=el('div','','cover-visual');
   visual.setAttribute('aria-hidden','true');
   if(item.sensitive){visual.classList.add('is-locked');const lock=el('span','','cover-lock');lock.append(icon('lock'));visual.append(lock,el('span','Review the content warning to open','cover-lock-text'));}
   else{
     const names=Array.isArray(item.coverTitles)?item.coverTitles.slice(0,3):[];
     for(let i=0;i<3;i++){const n=el('span','','cover-node');n.style.setProperty('--node-offset',i===1?'-14px':'10px');if(names[i])n.append(el('b',names[i]));visual.append(n);}
   }
   const call=el('span','','cover-call');call.append(el('span',item.sensitive?'Content warning':item.warning?'Review before opening':item.example?'Example board':local?'Open in editor':'Explore board'),icon('open'));
   b.append(category,visual,call);return b;
 }
 function saveButton(id){
   const b=button('',()=>toggleSave(id),'post-action');b.dataset.saveKey=id;
   b.append(icon('bookmark'),el('span','Save','save-label'));b.setAttribute('aria-label','Save');return b;
 }
 function openModal(dialog,opener){
   if(dialog.open)return;
   dialog.returnTarget=opener||document.activeElement;dialog.showModal();
 }
 function closeThen(dialog,fn){dialog.close();setTimeout(fn,0);}
 for(const b of document.querySelectorAll('[data-social-close]'))b.onclick=()=>$(b.dataset.socialClose).close();
 for(const d of document.querySelectorAll('dialog.social-sheet,dialog.focus-sheet'))d.addEventListener('close',()=>{
   const focus=d.returnTarget;d.returnTarget=null;if(focus?.isConnected&&!focus.closest('[hidden]'))focus.focus({preventScroll:true});
 });
 function quick(item,opener,detail=false){
   const d=$('quickSheet');if(d.open)return;
   $('quickSubtitle').textContent=item?.title||'Choose a board action';
   const list=$('quickActions');list.replaceChildren();
   const action=(name,text,fn)=>{const b=button('',()=>closeThen(d,fn));const glyph=el('span','','quick-icon');glyph.append(icon(name));b.append(glyph,el('span',text));list.append(b);};
   if(detail){
     if(!$('communityActions').hidden&&!$('likeBoard').hidden)action('heart',$('likeBoard').getAttribute('aria-pressed')==='true'?'Unlike board':'Like board',()=>$('likeBoard').click());
     if(!$('communityActions').hidden&&!$('likeBoard').hidden)action('repost',$('repostBoard').getAttribute('aria-pressed')==='true'?'Remove repost':'Repost',()=>$('repostBoard').click());
     if(!$('detailCommentBtn').hidden)action('comment','Comments',()=>$('detailCommentBtn').click());
     if(item?.id)action('bookmark',isSaved(item.id)?'Remove bookmark':'Save board',()=>toggleSave(item.id));
     if(uid(item?.id))action('open','Share link',()=>share(item.id));
     action('copy','Make editable copy',()=>$('editCopy').click());
     if(!$('reportBoard').hidden)action('warning','Report board',()=>$('reportBoard').click());
   }else{
     action('open','View board',item.open);
     if(uid(item.id))action('comment','Read comments',()=>item.open('comments'));
     action('bookmark',isSaved(item.id)?'Remove bookmark':'Save board',()=>toggleSave(item.id));
     if(uid(item.id))action('share','Share link',()=>share(item.id));
   }
   openModal(d,opener);
 }
 // Explicit menu button mirrors long-press; a drag or cancellation cannot trigger it.
 function longPress(node,fn,allow=()=>true){
   let timer=0,tracking=null,suppressUntil=0;
   const stop=()=>{clearTimeout(timer);tracking=null;};
   node.addEventListener('pointerdown',e=>{
     stop();if(!e.isPrimary||e.button!==0||!allow(e))return;
     tracking={x:e.clientX,y:e.clientY,id:e.pointerId};
     timer=setTimeout(()=>{if(!tracking)return;suppressUntil=performance.now()+950;tracking=null;fn();},480);
   });
   node.addEventListener('pointermove',e=>{if(tracking&&Math.hypot(e.clientX-tracking.x,e.clientY-tracking.y)>12)stop();});
   for(const evt of ['pointerup','pointercancel','pointerleave'])node.addEventListener(evt,stop);
   node.addEventListener('contextmenu',e=>{if(allow(e))e.preventDefault();});
   node.addEventListener('click',e=>{if(performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
 }
 function buildPost(item){
   const post=el('article','','social-post');post.dataset.boardKey=item.id;
   const head=el('div','','post-meta'),author=el('div','','social-avatar');avatar(author,{name:item.author||'Threadloom'});
   const info=el('div','','post-meta-copy');info.append(el('b',item.author|| (item.example?'Threadloom examples':'Community board')),el('small',item.repost?'Reposted · unverified':item.example?'Fictional example':'Public board · unverified'));
   const more=button('',()=>quick(item,more),'post-more');iconOnly(more,'more','More actions for '+item.title);
   head.append(author,info,more);
   const image=cover(item,item.open),body=el('div','','post-body');
   const heading=el('h2',item.title,'post-title');
   if(item.sensitive)body.append(el('p',item.warningLabel||'Content warning'));
   else if(item.example)body.append(el('p',item.coverTitles?.length+' cards · Tap to read'));
   else body.append(el('p',item.category||'Public board'));
   const actions=el('div','','post-actions'),open=button(item.repost?'Open original board':'View board',item.open,'post-action');
   open.setAttribute('aria-label',open.textContent);
   label(open,'open',open.textContent);actions.append(open);
   if(uid(item.id)){const comments=button('',()=>item.open('comments'),'post-action post-icon-action');iconOnly(comments,'comment','Read comments for '+item.title);const shareBtn=button('',()=>share(item.id),'post-action post-icon-action');iconOnly(shareBtn,'share','Share '+item.title);actions.append(comments,shareBtn);}
   const save=saveButton(item.id);actions.append(save);
   body.append(actions);post.append(head,heading,image,body);longPress(image,()=>quick(item,image));return post;
 }
 function buildTrail(item){
   const b=button('',item.open,'trail-item');b.setAttribute('aria-label','Explore '+item.title);
   const glyph=el('span','','trail-icon');glyph.style.setProperty('--cover',colorFor(item.category));glyph.setAttribute('aria-hidden','true');glyph.append(icon(item.sensitive?'lock':'board'));b.append(glyph,el('span',item.sensitive?'Warning':item.title,'trail-label'));return b;
 }
 function render(){
   const box=$('gallery'),rail=$('boardTrails');box.replaceChildren();rail.replaceChildren();
   const note=button('',()=>showThought(),'trail-item trail-thought');note.setAttribute('aria-label','Add or edit private thought');const glyph=el('span','','trail-icon');glyph.setAttribute('aria-hidden','true');glyph.append(icon(thought?'note':'add'));note.append(glyph,el('span',thought||'Your thought','trail-label'));rail.append(note);
   for(const item of items.slice(0,8))rail.append(buildTrail(item));
   const search=$('feedSearch').value.trim().toLocaleLowerCase(),category=$('category').value;
   const shown=items.filter(item=>(feedMode!=='saved'||isSaved(item.id))&&(feedMode==='reposts'||!category||item.category===category)&&(!search||[item.title,item.author,item.category].some(v=>String(v||'').toLocaleLowerCase().includes(search))));
   box.classList.toggle('is-grid',isGrid);
   for(const item of shown)box.append(buildPost(item));
   syncSaveButtons();
   if(!shown.length){const empty=el('div','','feed-empty');empty.append(el('h2',feedMode==='saved'?'No matching saved boards':'No matching boards'),el('p',feedMode==='saved'?'Save a board from the feed to find it here.':'Try a different search or category.'));box.append(empty);}
 }
 function renderFeed(rows,mode){items=rows;feedMode=mode;render();setActive();}
 function setGrid(grid){
   isGrid=!!grid;$('feedLayout').setAttribute('aria-pressed',String(isGrid));$('feedLayout').setAttribute('aria-label',isGrid?'Switch to feed view':'Switch to grid view');$('feedLayout').title=$('feedLayout').getAttribute('aria-label');UI.only($('feedLayout'),isGrid?'list':'grid');
   $('gallery').classList.toggle('is-grid',isGrid);setActive();
 }
 function setActive(){
   const here=route();
   for(const id of ['galleryTab','exploreTab','savedTab']){
     const b=$(id),selected=(here==='public'&&(id===(feedMode==='saved'?'savedTab':isGrid?'exploreTab':'galleryTab')))||(here==='detail'&&id==='galleryTab');
     if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
   }
 }
 function navigateFeed(mode,grid,focus=false){
   setGrid(grid);config.selectMode?.(mode);
   go('public');setActive();if(focus)requestAnimationFrame(()=>$('feedSearch').focus({preventScroll:false}));
 }
 $('galleryTab').addEventListener('click',()=>{setGrid(false);config.selectMode?.('boards');});
 document.querySelector('.social-nav .brand').addEventListener('click',e=>{e.preventDefault();navigateFeed('boards',false);});
 query('exploreTab',()=>navigateFeed('boards',true,true));query('navSearch',()=>navigateFeed('boards',true,true));
 query('savedTab',()=>navigateFeed('saved',false));query('feedLayout',()=>setGrid(!isGrid));
 $('feedSearch').addEventListener('input',render);
 $('category').addEventListener('change',render);
 for(const id of ['feedCreate','sideCreate','profileCreate'])query(id,()=>go('editor'));
 query('feedProfile',()=>go('collection'));
 function profilePanel(activity){
   $('profileBoardsTab').setAttribute('aria-pressed',String(!activity));$('profileActivityTab').setAttribute('aria-pressed',String(activity));
   $('profileBoardsPane').hidden=activity;
   $('ownPosts').hidden=!activity||!config.hasAPI?.();
 }
 query('profileBoardsTab',()=>profilePanel(false));query('profileActivityTab',()=>profilePanel(true));query('profileKeysBtn',()=>profilePanel(true));
 function localBoard(record,open,remove){
   const item={title:record.board.title,category:'Your board',coverTitles:record.board.cards.map(c=>c.title)};
   const entry=el('article','','entry local-board');const b=cover(item,open,true),body=el('div','','post-body');
   body.append(el('h2',item.title),el('p',record.board.cards.length+' cards'));
   const actions=el('div','','post-actions'),openBtn=button('Open',open,'post-action'),removeBtn=button('Remove',remove,'post-action');label(openBtn,'open','Open');label(removeBtn,'delete','Remove');actions.append(openBtn,removeBtn);body.append(actions);entry.append(b,body);return entry;
 }
 function showThought(){
   $('thoughtText').value=thought;openModal($('thoughtSheet'),document.activeElement);$('thoughtText').focus();
 }
 query('socialNoteBtn',showThought);
 $('thoughtForm').onsubmit=e=>{e.preventDefault();const value=$('thoughtText').value.trim();if(!write(thoughtKey,value)){toast('Could not save on this device.');return;}thought=value;refreshProfile();render();$('thoughtSheet').close();toast('Private thought saved');};
 query('clearThought',()=>{$('thoughtText').value='';$('thoughtText').focus();});
 query('profileCardBtn',()=>{$('profileFlip').setAttribute('aria-pressed','false');openModal($('profileCardSheet'));});
 const flip=$('profileFlip');const doFlip=()=>flip.setAttribute('aria-pressed',String(flip.getAttribute('aria-pressed')!=='true'));
 let flipX=null,skipFlip=0;
 flip.onclick=()=>{if(performance.now()>skipFlip)doFlip();};
 flip.addEventListener('pointerdown',e=>{if(e.isPrimary)flipX=e.clientX;});
 flip.addEventListener('pointerup',e=>{if(flipX!==null&&Math.abs(e.clientX-flipX)>32){skipFlip=performance.now()+500;doFlip();}flipX=null;});
 flip.addEventListener('pointercancel',()=>flipX=null);
 query('flipEdit',()=>closeThen($('profileCardSheet'),()=>$('postingProfile').click()));
 const reader=$('boardReader'),readerHome=reader.parentElement,focus=$('readerFocusSheet'),comments=$('commentsPane'),commentHome=comments.parentElement,commentSheet=$('commentsSheet');
 query('readerFocus',()=>{
   if(focus.open)return;
   $('focusSheetTitle').textContent=$('detailTitle').textContent||'Board reader';
   $('focusReaderSlot').append(reader);syncDetailActions();openModal(focus,$('readerFocus'));window.dispatchEvent(new Event('threadloom:focus-change'));
 });
 focus.addEventListener('close',()=>{readerHome.append(reader);window.dispatchEvent(new Event('threadloom:focus-change'));requestAnimationFrame(()=>{window.ThreadloomInteractions?.realign();if(route()==='detail')$('readerFocus').focus({preventScroll:true});});});
 query('readerQuick',()=>quick(detailItem,$('readerQuick'),true));
 longPress($('detailCards'),()=>quick(detailItem,$('readerQuick'),true),e=>!e.target.closest('button,a,input,textarea,select,audio,video,[data-board-player]'));
 function showComments(opener){
   if(comments.hidden||commentSheet.open)return;
   commentSheet.classList.remove('is-expanded');$('commentsHandle').setAttribute('aria-expanded','false');$('commentsHandle').setAttribute('aria-label','Expand comments');commentSheet.style.removeProperty('height');
   $('commentsSlot').append(comments);openModal(commentSheet,opener);
 }
 query('detailCommentBtn',()=>showComments($('detailCommentBtn')));
 query('focusComments',()=>showComments($('focusComments')));
 commentSheet.addEventListener('close',()=>commentHome.append(comments));
 const handle=$('commentsHandle');let drag=null,skipHandle=0;
 function expand(open){commentSheet.classList.toggle('is-expanded',open);handle.setAttribute('aria-expanded',String(open));handle.setAttribute('aria-label',open?'Collapse comments':'Expand comments');commentSheet.style.removeProperty('height');}
 handle.onclick=()=>{if(performance.now()>skipHandle)expand(!commentSheet.classList.contains('is-expanded'));};
 handle.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;drag={y:e.clientY,height:commentSheet.getBoundingClientRect().height,expanded:commentSheet.classList.contains('is-expanded'),id:e.pointerId};handle.setPointerCapture(e.pointerId);commentSheet.style.height=drag.height+'px';commentSheet.classList.add('is-dragging');});
 handle.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;commentSheet.style.height=Math.min(innerHeight*.93,Math.max(innerHeight*.25,drag.height+drag.y-e.clientY))+'px';});
 function endSheet(e,cancel=false){if(!drag)return;const d=drag;drag=null;commentSheet.classList.remove('is-dragging');if(cancel){expand(d.expanded);return;}const delta=e.clientY-d.y;if(Math.abs(delta)>35)skipHandle=performance.now()+500;if(delta>125&&!d.expanded){commentSheet.close();return;}expand(delta<-35?true:delta>35?false:d.expanded);}
 handle.addEventListener('pointerup',e=>endSheet(e));handle.addEventListener('pointercancel',e=>endSheet(e,true));handle.addEventListener('lostpointercapture',e=>endSheet(e,true));
 query('focusLike',()=>$('likeBoard').click());query('focusRepost',()=>$('repostBoard').click());query('focusSave',()=>$('detailSave').click());query('focusShare',()=>$('detailShare').click());
 function syncDetailActions(){
   $('focusComments').hidden=$('detailCommentBtn').hidden;
   const blocked=$('communityActions').hidden||!$('engagementRetry').hidden;
   for(const [to,from,glyph] of [['focusLike','likeBoard','heart'],['focusRepost','repostBoard','repost']]){const b=$(to),src=$(from);b.hidden=blocked;b.disabled=src.disabled;label(b,glyph,src.textContent);b.setAttribute('aria-pressed',src.getAttribute('aria-pressed'));}
   $('focusSave').hidden=$('detailSave').hidden;$('focusShare').hidden=$('detailShare').hidden;
   label($('focusSave'),'bookmark',isSaved(detailItem?.id)?'Saved':'Save');$('focusSave').setAttribute('aria-pressed',String(isSaved(detailItem?.id)));
 }
 new MutationObserver(syncDetailActions).observe($('communityActions'),{attributes:true,childList:true,subtree:true});
 function setDetail(item,hasComments){
   detailItem=item;$('detailCommentBtn').hidden=!hasComments;
   $('detailSave').hidden=!item?.id;$('detailSave').dataset.saveKey=item?.id||'';
   $('detailShare').hidden=!uid(item?.id);syncSaveButtons();syncDetailActions();
 }
 query('detailSave',()=>toggleSave(detailItem?.id));query('detailShare',()=>share(detailItem?.id));
 async function share(id){
   if(!uid(id))return;
   const url=new URL(location.href);url.hash='view='+id;
   // No board data is put in this URL; the receiver still sees its warning.
   try{await navigator.clipboard.writeText(url.href);toast('Board link copied');}
   catch{const box=$('shareUrl');box.value=url.href;$('copyNote').textContent='Copy this link to the original board.';if(!$('shareDialog').open)$('shareDialog').showModal();box.select();}
 }
 const steps=[
   ['board','Explore boards','Tap a board trail or cover to open its reader. Boards with a content warning stay locked until you confirm.'],
   ['open','Read at your pace','Swipe across cards, use the segmented progress strip or scrub through the board. Focus view puts the reader in an immersive window.'],
   ['bookmark','Keep what matters','Hold a board for quick actions or use its menu. Saved boards and your private thought stay on this device.']
 ];
 let tourIndex=0;
 function tourStep(){const [symbol,title,body]=steps[tourIndex];UI.only($('tourIllustration').firstElementChild,symbol);$('tourStepTitle').textContent=title;$('tourStepBody').textContent=body;$('tourProgress').textContent=(tourIndex+1)+' of '+steps.length;$('tourPrev').disabled=tourIndex===0;label($('tourNext'),tourIndex===steps.length-1?'check':'next',tourIndex===steps.length-1?'Got it':'Next');}
 function tour(){tourIndex=0;tourStep();openModal($('tourSheet'));}
 query('feedTour',tour);query('tourPrev',()=>{tourIndex=Math.max(0,tourIndex-1);tourStep();});query('tourNext',()=>{if(tourIndex===steps.length-1)$('tourSheet').close();else{tourIndex++;tourStep();}});
 query('navSettings',()=>{const b=$('settingsMotion');label(b,paused()?'play':'pause',paused()?'Effects paused':'Pause effects');b.disabled=$('fxMotion').disabled;openModal($('settingsSheet'));});
 query('settingsTerms',()=>closeThen($('settingsSheet'),()=>$('termsLink').click()));
 query('settingsUpdates',()=>closeThen($('settingsSheet'),()=>$('threadloomWhatsNew').click()));
 query('settingsMotion',()=>{$('fxMotion').click();label($('settingsMotion'),paused()?'play':'pause',paused()?'Effects paused':'Pause effects');});
 query('settingsTour',()=>closeThen($('settingsSheet'),tour));
 window.ThreadloomNav.onChange(id=>{
   setActive();
   if(id!=='detail'){if(commentSheet.open){commentSheet.close();commentHome.append(comments);}if(focus.open){focus.close();readerHome.append(reader);}if($('quickSheet').open)$('quickSheet').close();}
   if(id==='collection')profilePanel(false);
 });
 window.ThreadloomSocial={configure:c=>{config=c;const available=!!config.hasAPI?.();$('profileKeysBtn').hidden=!available;$('profileActivityTab').hidden=!available;},renderFeed,setGrid,setActive,refreshProfile,localBoard,setDetail,toast,isSaved,render,profilePanel,mode:()=>feedMode};
})();
