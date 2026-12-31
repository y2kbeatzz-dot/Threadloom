'use strict';
const $=id=>document.getElementById(id), el=(tag,value)=>{const n=document.createElement(tag);if(value)n.textContent=value;return n;}, view=$('canvas');
const starter={title:'Studio plan',cards:[{id:'a',x:45,y:70,title:'Collect ideas',date:'STEP 01',body:'Add notes, then connect related ideas.'},{id:'b',x:360,y:70,title:'Plan the work',date:'STEP 02',body:'Move cards to change the layout.'},{id:'c',x:675,y:70,title:'Share a clean copy',date:'STEP 03',body:'Publish a text-only copy from the toolbar.'}],edges:[['a','b'],['b','c']]};
const PALETTES={forest:{canvas:'#0d1711',card:'#17251d',accent:'#a5e7bd'},ocean:{canvas:'#101a29',card:'#1c2d43',accent:'#9bc7fb'},violet:{canvas:'#1b1424',card:'#2c213c',accent:'#dab5fa'},ember:{canvas:'#241713',card:'#38261f',accent:'#ffc69c'},rose:{canvas:'#241722',card:'#382435',accent:'#ffb6d3'},mono:{canvas:'#14181c',card:'#242b32',accent:'#bdc9d7'}};
const color=(value,fallback)=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:fallback;
const opts={background:['classic','micro-slats','galaxy','dither','dot-field','dot-grid','waves','shape-grid','heatwave'],cursor:['none','ribbons','splash','crosshair','ghost','target'],card:['plain','glass','shine','glass-shine'],text:['none','ascii','type','echo','warp','tech']};
const choice=(values,v)=>values.includes(v)?v:values[0];
const fxColor=v=>color(v,'');
const palette=t=>({canvas:color(t?.canvas,PALETTES.forest.canvas),card:color(t?.card,PALETTES.forest.card),accent:color(t?.accent,PALETTES.forest.accent),effect:['grid','glow','drift','plain'].includes(t?.effect)?t.effect:'grid',background:choice(opts.background,t?.background),cursor:choice(opts.cursor,t?.cursor),cardStyle:choice(opts.card,t?.cardStyle),titleFx:choice(opts.text,t?.titleFx),fxA:fxColor(t?.fxA),fxB:fxColor(t?.fxB),saturation:Number.isFinite(t?.saturation)?Math.max(0,Math.min(200,Math.round(t.saturation))):100});
const blank=()=>({title:'',cards:[],edges:[],theme:palette()});
function importCanvas(raw,name){
 if(!Array.isArray(raw?.nodes)||!Array.isArray(raw?.edges))return valid(raw);
 const nodes=raw.nodes.filter(n=>n?.type==='text'&&typeof n.text==='string').slice(0,80), keys=new Map();
 const cards=nodes.map((n,i)=>{const id='import-'+i;keys.set(n.id,id);const [head,...copy]=n.text.trim().split(/\r?\n/);return {id,x:n.x,y:n.y,title:(head||'Untitled card').slice(0,80),body:copy.join('\n').slice(0,800),date:''};});
 const edges=raw.edges.filter(e=>keys.has(e?.fromNode)&&keys.has(e?.toNode)&&e.fromNode!==e.toNode).slice(0,240).map(e=>[keys.get(e.fromNode),keys.get(e.toNode)]);
 return valid({title:name.replace(/\.canvas$/i,'').slice(0,80),cards,edges});
}
const draftMediaTools=()=>window.ThreadloomBoardTools;
function cleanCardMedia(media){
 if(media.provider==='local')return draftMediaTools().cleanDraftDescriptor(media);
 return draftMediaTools().cleanBoardMedia(media);
}
function valid(b){
 if(!b||typeof b.title!=='string'||b.title.length>80||!Array.isArray(b.cards)||!Array.isArray(b.edges)||b.cards.length>80||b.edges.length>240)throw Error('That file is not a Threadloom board.');
 const ids=new Set();const cards=b.cards.map(c=>{if(!c||typeof c.id!=='string'||!/^[-\w]{1,60}$/.test(c.id)||ids.has(c.id)||!['x','y'].every(k=>Number.isFinite(c[k])&&Math.abs(c[k])<60000)||!['title','date','body'].every(k=>typeof c[k]==='string'))throw Error('Invalid card in this board.');ids.add(c.id);return {id:c.id,x:c.x,y:c.y,title:c.title.slice(0,80),date:c.date.slice(0,40),body:c.body.slice(0,800),textFx:choice(opts.text,c.textFx),labelFx:choice(opts.text,c.labelFx),noteFx:choice(opts.text,c.noteFx),...(c.media?{media:cleanCardMedia(c.media)}:{})};});
 if(!b.edges.every(e=>Array.isArray(e)&&e.length===2&&e[0]!==e[1]&&e.every(id=>ids.has(id))))throw Error('Invalid arrow in this board.');
 return {title:b.title,cards,edges:b.edges,theme:palette(b.theme)};
}
let board;try{board=valid(JSON.parse(localStorage.getItem('loom-draft-v1'))||starter);}catch{board=structuredClone(starter);}
board.theme=palette(board.theme);
let x=0,y=0,z=1,link=false,from='',edit='',drag=null;
function tell(s){$('notice').textContent=s;}
function save(){try{localStorage.setItem('loom-draft-v1',JSON.stringify(board));localStorage.setItem('loom-current-board-v1',currentID);}catch{tell('Browser storage is off. Export a copy to keep your work.');}}
function transform(){$('world').style.transform='translate('+x+'px,'+y+'px) scale('+z+')';}
function wires(){
 $('paths').replaceChildren();
 const by=new Map(board.cards.map(c=>[c.id,c]));
 for(const [a,b] of board.edges){const s=by.get(a),t=by.get(b);if(!s||!t)continue;const p=document.createElementNS('http://www.w3.org/2000/svg','path');let d;
 if(Math.abs(t.x-s.x)>=Math.abs(t.y-s.y)){const right=t.x>s.x,ax=s.x+(right?245:0),bx=t.x+(right?0:245),ay=s.y+78,by=t.y+78,m=(ax+bx)/2;d='M'+ax+' '+ay+' C'+m+' '+ay+' '+m+' '+by+' '+bx+' '+by;}
 else{const down=t.y>s.y,ay=s.y+(down?155:0),by=t.y+(down?0:155),ax=s.x+122,bx=t.x+122,m=(ay+by)/2;d='M'+ax+' '+ay+' C'+ax+' '+m+' '+bx+' '+m+' '+bx+' '+by;}
 for(const [k,v] of Object.entries({d,stroke:board.theme.accent,'stroke-width':2,fill:'none','marker-end':'url(#arrow)'}))p.setAttribute(k,v);$('paths').append(p);}
}
const activePalette=t=>Object.keys(PALETTES).find(k=>['canvas','card','accent'].every(v=>PALETTES[k][v]===t[v]))||'custom';
let displayedTheme=null;
function cardDecoration(n,style){n.dataset.cardStyle=style;window.ThreadloomChrome?.card(n,style);}
function fxHeading(tag,title,type,part='title'){const n=el(tag,title);if(title&&type&&type!=='none'){n.dataset.textFx=type;n.dataset.fxTitle=title;n.dataset.fxPart=part;n.classList.add('fx-text-target');n.tabIndex=0;}return n;}
function activeFX(){const now=window.ThreadloomNav?.current?.();if(now==='editor'||!now&&!$('editor').hidden)window.ThreadloomFX?.surface(view,board.theme);else if(now==='detail'||!now&&!$('detail').hidden)window.ThreadloomFX?.surface($('readerFocusSheet').open?$('readerFocusSheet'):$('detailPreview'),displayedTheme);else window.ThreadloomFX?.surface(null);}
window.addEventListener('threadloom:focus-change',activeFX);
let noteMeasure=0;
function refreshNoteButtons(){
 cancelAnimationFrame(noteMeasure);noteMeasure=requestAnimationFrame(()=>{
  if($('editor').hidden)return;
  for(const n of $('nodes').children){
   const note=n.querySelector('p'),read=n.querySelector('.note-read');
   if(!note||!read)continue;
   n.removeAttribute('data-note-overflow');
   const over=note.scrollHeight>note.clientHeight+1||note.offsetTop+note.offsetHeight>n.clientHeight-(n.dataset.hasMedia==='yes'?24:6);
   read.hidden=!over;
   if(over)n.dataset.noteOverflow='';
  }
 });
}
function readNote(card,trigger){
 $('readerTitle').textContent=card.title;
 $('readerLabel').textContent=card.date||'Note';
 $('readerBody').textContent=card.body;
 window.ThreadloomFX?.clearTitle();
 const dialog=$('readerDialog');
 dialog.showModal();
 dialog.addEventListener('close',()=>trigger?.isConnected&&trigger.focus({preventScroll:true}),{once:true});
}
$('closeReader').onclick=()=>$('readerDialog').close();
if(typeof ResizeObserver==='function')new ResizeObserver(refreshNoteButtons).observe(view);
function draw(){window.ThreadloomFX?.clearTitle();
 const t=board.theme;$('quickTheme').value=activePalette(t);view.dataset.effect=t.effect;document.documentElement.dataset.palette=activePalette(t);document.documentElement.style.setProperty('--active-accent',t.accent);view.style.setProperty('--canvas',t.canvas);view.style.setProperty('--card',t.card);view.style.setProperty('--mint',t.accent);$('arrow').firstElementChild.setAttribute('fill',t.accent);
 $('boardTitle').value=board.title;$('nodes').replaceChildren();
 for(const c of board.cards){const n=el('article');n.className='node'+(c.id===from?' selected':'');n.dataset.id=c.id;n.style.left=c.x+'px';n.style.top=c.y+'px';n.tabIndex=0;const date=fxHeading('div',c.date||'Note',c.labelFx,'label');date.classList.add('kicker');const b=el('button','Edit');window.ThreadloomIcons?.label(b,'edit','Edit');b.type='button';b.onclick=()=>showCard(c);const read=el('button','Read full note');window.ThreadloomIcons?.label(read,'note','Read full note');read.type='button';read.className='note-read';read.hidden=true;read.setAttribute('aria-label','Read full note: '+c.title);read.onclick=()=>readNote(c,read);n.append(date,fxHeading('b',c.title,c.textFx),fxHeading('p',c.body,c.noteFx,'notes'),b,read);if(c.media){n.dataset.hasMedia='yes';n.append(boardMediaButton(c,true));}n.onclick=e=>{if(link&&!e.target.closest('button'))connect(c.id);};n.onkeydown=e=>{if(e.key==='Enter'&&e.target===n){if(link)connect(c.id);else if(!read.hidden)readNote(c,n);else showCard(c);}};$('nodes').append(n);cardDecoration(n,t.cardStyle);}
 wires();transform();if(!$('editor').hidden){activeFX();refreshNoteButtons();}
}
function fit(){if(!board.cards.length){x=25;y=25;z=1;transform();return;}
 const minX=Math.min(...board.cards.map(c=>c.x)),minY=Math.min(...board.cards.map(c=>c.y));const w=Math.max(...board.cards.map(c=>c.x))+245-minX,h=Math.max(...board.cards.map(c=>c.y))+155-minY;
 z=Math.max(.12,Math.min(1,(view.clientWidth-28)/w,(view.clientHeight-28)/h));x=(view.clientWidth-w*z)/2-minX*z;y=(view.clientHeight-h*z)/2-minY*z+15;transform();}
function zoom(f,px=view.clientWidth/2,py=view.clientHeight/2){const nz=Math.min(2.5,Math.max(.12,z*f));x=px-(px-x)*nz/z;y=py-(py-y)*nz/z;z=nz;transform();}
function connect(id){if(!from){from=id;tell('Choose the second card. Choosing the same arrow again removes it.');}else if(from!==id){const i=board.edges.findIndex(e=>e[0]===from&&e[1]===id);if(i>=0)board.edges.splice(i,1);else if(board.edges.length<240)board.edges.push([from,id]);from='';save();tell(i>=0?'Arrow removed.':'Arrow added.');}draw();}
const mediaTips={image:'Use a direct photo link from Wikimedia, Unsplash, Cloudinary or Internet Archive.',audio:'Use a public SoundCloud or Spotify track, or direct audio from Wikimedia, Cloudinary or Internet Archive.',video:'Use a public YouTube or Vimeo link, or a direct MP4/WebM from a supported host.'};
const mediaGuideText={
 image:['Upload an image you’re allowed to share to a supported host such as Cloudinary, or open an image already hosted on Wikimedia Commons.','Open the actual image and use Copy Image Address. Choose a public JPG, PNG, WebP, GIF or AVIF link, not the page around the image.'],
 audio:['Upload audio you’re allowed to share to Cloudinary, Internet Archive, or another supported host.','Copy the direct public .mp3 link (for example, https://res.cloudinary.com/demo/video/upload/track.mp3), or copy the share link for a public SoundCloud or Spotify track.'],
 video:['Upload a video you’re allowed to share to YouTube or Vimeo and allow embedding, or use a supported direct-file host such as Cloudinary.','Copy the video’s share link. On a direct-file host, copy the public .mp4 or .webm address, not the page around the video.']
};
$('cardMediaType').onchange=()=>{
 const type=$('cardMediaType').value;
 $('mediaSourceWrap').hidden=!type;$('mediaHelp').hidden=!type;
 $('mediaHelp').textContent=mediaTips[type]||'';$('mediaError').textContent='';
 $('mediaFileWrap').hidden=!type;
 $('mediaLinkGuide').hidden=!type;
 if(mediaGuideText[type]){
   $('mediaGuideHost').textContent=mediaGuideText[type][0];
   $('mediaGuideCopy').textContent=mediaGuideText[type][1];
 }
 $('mediaLinkGuide').open=false;
 $('cardMediaFile').accept=draftMediaTools().draftFileAccept(type);
 $('cardMediaFile').value='';
 $('attachedMediaFile').hidden=true;
 const current=board.cards.find(c=>c.id===edit)?.media;
 if(current?.kind===type&&current.provider==='local'){
   $('attachedMediaFile').hidden=false;
   $('attachedMediaFile').textContent='Local file attached. Choose another file or paste a link to replace it.';
 }
 $('cardMediaURL').required=false;
};
const mediaBlobURLs=new WeakMap();
function clearMediaCard(slot){
 const active=slot.querySelector('[data-board-player]'),url=mediaBlobURLs.get(slot);
 if(active){for(const media of active.matches('audio,video')?[active]:active.querySelectorAll('audio,video'))media.pause();active.querySelector('.loom-waveform')?.dispatchEvent(new Event('threadloom:close-player'));active.remove();}
 slot.querySelector('.loom-open-source')?.remove();
 if(url){URL.revokeObjectURL(url);mediaBlobURLs.delete(slot);}
}
function mediaSpec(card){
 if(card.media.provider==='local')return {label:'this browser'};
 return draftMediaTools().boardPlayer(card.media);
}
async function openMediaCard(card,slot){
 const spec=mediaSpec(card);
 if(slot.querySelector('[data-board-player]')){clearMediaCard(slot);return false;}
 if(card.media.provider==='local'){
   const file=await draftMediaTools().getDraftFile(card.media.id);
   if(!slot.isConnected)return false;
   spec.src=URL.createObjectURL(file.blob);mediaBlobURLs.set(slot,spec.src);
 }
 if(!spec.src)throw Error('This file is no longer available.');
 slot.querySelector('.loom-open-source')?.remove();
 const player=document.createElement(spec.embed?'iframe':card.media.kind==='image'?'img':card.media.kind);
 player.dataset.boardPlayer='';
 player.className='loom-media-player';
 player.referrerPolicy=spec.embed?'strict-origin-when-cross-origin':'no-referrer';
 if(spec.embed){
   player.title=spec.label+' media: '+card.title;
   player.allow='encrypted-media; fullscreen; picture-in-picture';
   player.allowFullscreen=true;
   player.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
   if(card.media.kind==='audio')player.classList.add('loom-music-frame');
 }else if(card.media.kind==='image'){player.alt=card.title;player.loading='lazy';player.decoding='async';}
 else{player.controls=true;player.preload='metadata';if(card.media.kind==='video')player.playsInline=true;}
 player.src=spec.src;
 if(!spec.embed&&card.media.kind==='video'){
   const mount=document.createElement('div');
   mount.dataset.boardPlayer='';
   mount.className='loom-neutral-mount';
   mount.append(player);
   slot.append(mount);
   import('./neutral-video.js?v=1').then(({mountNeutralVideo})=>{
     if(mount.isConnected)mountNeutralVideo(mount,player);
   }).catch(()=>{}); // Native controls remain if the skin cannot load.
 }else if(!spec.embed&&card.media.kind==='audio'){
   const mount=el('div');mount.dataset.boardPlayer='';mount.className='loom-audio-mount';
   const waveform=el('div');waveform.className='loom-waveform';waveform.dataset.pending='';
   waveform.setAttribute('aria-hidden','true');
   mount.append(waveform,player);slot.append(mount);
   import('./media-waveform.js?v=1').then(({mountWaveform})=>{if(mount.isConnected)return mountWaveform(waveform,player);}).catch(()=>{});
 }else if(!spec.embed&&card.media.kind==='image'){
   const frame=el('div');frame.dataset.boardPlayer='';frame.className='loom-photo-frame';
   const trigger=el('button');trigger.type='button';trigger.className='loom-photo-zoom';trigger.setAttribute('aria-label','Zoom image: '+card.title);trigger.setAttribute('aria-pressed','false');
   const hint=el('span','Zoom in');hint.className='loom-photo-hint';
   trigger.onclick=()=>{
     const zoomed=trigger.getAttribute('aria-pressed')!=='true';
     trigger.setAttribute('aria-pressed',String(zoomed));
     trigger.setAttribute('aria-label',(zoomed?'Reset zoom: ':'Zoom image: ')+card.title);
     hint.textContent=zoomed?'Reset zoom':'Zoom in';
     if(!zoomed)frame.scrollTo(0,0);
   };
   trigger.append(player,hint);frame.append(trigger);slot.append(frame);window.ThreadloomFX?.tiltPhoto?.(trigger,player);
 }else slot.append(player);
 if(spec.embed){
   const source=el('a','Open at '+spec.label);source.className='loom-open-source';source.href=draftMediaTools().boardMediaLink(card.media);
   source.target='_blank';source.rel='noopener noreferrer';slot.append(source);
 }
 return true;
}
function boardMediaButton(card,inEditor){
 const spec=mediaSpec(card);
 const wrap=el('div');wrap.className=inEditor?'loom-card-media-action':'loom-inline-media';
 const b=el('button',card.media.kind==='image'?'Show image':card.media.kind==='audio'?'Open audio':'Open video');
 b.type='button';b.setAttribute('aria-label',b.textContent+': '+card.title);
 const slot=el('div');
 b.onclick=async()=>{
   b.disabled=true;
   try{
   if(inEditor){
     $('mediaDialogTitle').textContent=card.title;
     $('mediaAttribution').textContent='Loads from '+spec.label+'.';
     const dialog=$('boardMediaDialog'), target=$('mediaDialogSlot');
     clearMediaCard(target);target.replaceChildren();
     dialog.showModal();
     try{await openMediaCard(card,target);if(!dialog.open)clearMediaCard(target);}
     catch(err){target.textContent=err.message;}
   }else{
     const opening=await openMediaCard(card,slot);b.setAttribute('aria-expanded',String(opening));
     b.textContent=opening?'Close media':card.media.kind==='image'?'Show image':card.media.kind==='audio'?'Open audio':'Open video';
   }
   }catch(err){slot.textContent=err.message;}finally{b.disabled=false;}
 };
 b.title='Loads from '+spec.label;
 if(!inEditor){b.setAttribute('aria-expanded','false');wrap.append(b,slot);}else wrap.append(b);
 return wrap;
}
$('closeBoardMedia').onclick=()=>$('boardMediaDialog').close();
$('boardMediaDialog').addEventListener('close',()=>{const slot=$('mediaDialogSlot');clearMediaCard(slot);slot.replaceChildren();});
function showCard(c){edit=c?.id||'';$('cardTitle').value=c?.title||'';$('cardDate').value=c?.date||'';$('cardBody').value=c?.body||'';$('cardTextFx').value=choice(opts.text,c?.textFx);$('cardLabelFx').value=choice(opts.text,c?.labelFx);$('cardNoteFx').value=choice(opts.text,c?.noteFx);$('cardMediaType').value=c?.media?.kind||'';$('cardMediaURL').value=c?.media&&c.media.provider!=='local'?draftMediaTools().boardMediaLink(c.media):'';$('cardMediaType').onchange();$('remove').hidden=!edit;$('cardDialog').showModal();}
$('cardForm').onsubmit=async e=>{
 e.preventDefault();
 const title=$('cardTitle').value.trim();if(!title)return;
 const type=$('cardMediaType').value,url=$('cardMediaURL').value.trim(),file=$('cardMediaFile').files[0];
 let c=board.cards.find(c=>c.id===edit),media;
 if(!c&&board.cards.length>=80)return;
 const submit=e.submitter;
 if(submit)submit.disabled=true;
 try{
   if(type){
     if(file&&url)throw Error('Choose a file or a link, not both.');
     if(file)media=await draftMediaTools().saveDraftFile(type,file);
     else if(url)media=draftMediaTools().parseBoardMedia(type,url);
     else if(c?.media?.kind===type&&c.media.provider==='local')media=c.media;
     else throw Error('Choose a file or enter a media link.');
   }
   if(!c){c={id:crypto.randomUUID(),x:Math.round((45-x)/z),y:Math.round((45-y)/z)};board.cards.push(c);}
   Object.assign(c,{title,date:$('cardDate').value.trim(),body:$('cardBody').value.trim(),textFx:choice(opts.text,$('cardTextFx').value),labelFx:choice(opts.text,$('cardLabelFx').value),noteFx:choice(opts.text,$('cardNoteFx').value)});
   if(media)c.media=media;else delete c.media;
   $('cardDialog').close();save();draw();
 }catch(err){$('mediaError').textContent=err.message;}finally{if(submit)submit.disabled=false;}
};
$('cancelCard').onclick=()=>$('cardDialog').close();$('remove').onclick=()=>{if(!confirm('Remove this card and its arrows?'))return;board.cards=board.cards.filter(c=>c.id!==edit);board.edges=board.edges.filter(e=>!e.includes(edit));$('cardDialog').close();save();draw();};
$('boardTitle').oninput=e=>{board.title=e.target.value;save();};$('add').onclick=()=>showCard();$('connect').onclick=()=>{link=!link;from='';$('connect').setAttribute('aria-pressed',link);tell(link?'Choose a card to start an arrow.':'Connection mode off.');draw();};
$('fit').onclick=fit;$('less').onclick=()=>zoom(.83);$('more').onclick=()=>zoom(1.2);$('fresh').onclick=()=>{if(confirm('Replace this local draft? Export it first if you want to keep it.')){board=blank();currentID='';save();draw();fit();}};
view.addEventListener('wheel',e=>{e.preventDefault();const r=view.getBoundingClientRect();zoom(e.deltaY>0?.89:1.12,e.clientX-r.left,e.clientY-r.top);},{passive:false});
view.onpointerdown=e=>{const n=e.target.closest('.node');if(e.button!==0||e.target.closest('button')||n&&link)return;const c=n&&board.cards.find(c=>c.id===n.dataset.id);drag={id:e.pointerId,c,n,sx:e.clientX,sy:e.clientY,ax:c?.x??x,ay:c?.y??y};view.setPointerCapture(e.pointerId);};
view.onpointermove=e=>{if(e.pointerId!==drag?.id)return;const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;if(drag.c){drag.c.x=drag.ax+dx/z;drag.c.y=drag.ay+dy/z;drag.n.style.left=drag.c.x+'px';drag.n.style.top=drag.c.y+'px';wires();}else{x=drag.ax+dx;y=drag.ay+dy;transform();}};
function end(e){if(e.pointerId===drag?.id){if(drag.c)save();drag=null;}}view.onpointerup=end;view.onpointercancel=end;
function exportFileName(input){
 let name=String(input||'').normalize('NFKC').trim().replace(/(?:\.json)+$/i,'').replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g,'-').replace(/^[.\s-]+|[.\s-]+$/gu,'').replace(/\s+/gu,' ');
 name=Array.from(name).slice(0,54).join('').replace(/[.\s-]+$/gu,'')||'Untitled-Threadloom-board';
 if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name))name='Threadloom-'+name;
 return name+'.json';
}
const exportableBoard=board=>({...board,cards:board.cards.map(card=>{if(card.media?.provider!=='local')return card;const {media,...rest}=card;return rest;})});
let pendingExport=null;
$('out').onclick=()=>{
 const hasLocal=board.cards.some(card=>card.media?.provider==='local');
 $('exportMediaNote').hidden=!hasLocal;
 pendingExport=JSON.stringify(exportableBoard(board),null,2);
 $('exportName').value=exportFileName(board.title);
 $('exportDialog').showModal();
 $('exportName').select();
};
$('cancelExport').onclick=()=>$('exportDialog').close();
$('exportDialog').addEventListener('close',()=>{pendingExport=null;});
$('exportForm').onsubmit=e=>{
 e.preventDefault();if(pendingExport===null)return;
 const file=exportFileName($('exportName').value),a=el('a');
 const url=URL.createObjectURL(new Blob([pendingExport],{type:'application/json'}));
 a.href=url;a.download=file;
 document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
 $('exportDialog').close();tell('Download requested: '+file);
};
$('in').onclick=()=>$('file').click();$('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>110000)throw Error('Board file is too large.');const b=importCanvas(JSON.parse(await f.text()),f.name);if(confirm('Replace the current draft?')){board=b;currentID='';save();draw();fit();if(f.name.endsWith('.canvas'))tell('Imported text cards and their arrows. Images and embeds were not imported.');}}catch(err){tell(err.message);}finally{e.target.value='';}};
const setPickers=p=>{$('canvasColor').value=p.canvas;$('cardColor').value=p.card;$('accentColor').value=p.accent;};
const themeKeys={background:'fxBackground',cursor:'fxCursor',cardStyle:'fxCardStyle',titleFx:'fxTitleStyle',saturation:'fxSaturation'};
function fillFx(t){for(const [key,id] of Object.entries(themeKeys))$(id).value=t[key];$('fxCustomColors').checked=!!(t.fxA||t.fxB);$('fxPrimary').value=t.fxA||t.accent;$('fxSecondary').value=t.fxB||t.canvas;updateFxColorVisibility();}
function updateFxColorVisibility(){$('fxColorRows').hidden=!$('fxCustomColors').checked;}
$('fxCustomColors').onchange=updateFxColorVisibility;
$('theme').onclick=()=>{fillFx(board.theme);setPickers(board.theme);$('themeEffect').value=board.theme.effect;$('palette').value=activePalette(board.theme);$('themeDialog').showModal();};
$('quickTheme').onchange=e=>{const p=PALETTES[e.target.value];if(p){board.theme=palette({...board.theme,...p});save();draw();}else $('theme').click();};
$('palette').onchange=e=>{if(PALETTES[e.target.value])setPickers(PALETTES[e.target.value]);};
for(const id of ['canvasColor','cardColor','accentColor'])$(id).oninput=()=>$('palette').value='custom';
$('themeForm').onsubmit=e=>{e.preventDefault();board.theme=palette({canvas:$('canvasColor').value,card:$('cardColor').value,accent:$('accentColor').value,effect:$('themeEffect').value,background:$('fxBackground').value,cursor:$('fxCursor').value,cardStyle:$('fxCardStyle').value,titleFx:$('fxTitleStyle').value,saturation:Number($('fxSaturation').value),fxA:$('fxCustomColors').checked?$('fxPrimary').value:'',fxB:$('fxCustomColors').checked?$('fxSecondary').value:''});$('themeDialog').close();save();draw();};
$('cancelTheme').onclick=()=>$('themeDialog').close();
const TERMS_VERSION='2026-12-v2';
const labels={language:'Strong language',violence:'Discussion of violence',sensitive:'Sensitive themes',other:'Content notice'};
let proceed=null;
$('warningForm').onsubmit=e=>{e.preventDefault();if(!$('acceptWarning').checked||!proceed)return;const fn=proceed;proceed=null;$('warningDialog').close();fn();};
$('cancelWarning').onclick=()=>{proceed=null;$('warningDialog').close();};
$('warningDialog').addEventListener('cancel',()=>{proceed=null;});
function warn(w,open){$('warningForm').reset();$('warningLabel').textContent=labels[w.type]||'Unreviewed community board';$('warningBody').textContent=w.note||'';proceed=open;$('warningDialog').showModal();}
$('warningType').onchange=()=>{const type=$('warningType').value;$('warningNoteWrap').hidden=!type||type==='none';$('warningNote').required=type==='other';};
const API=(()=>{try{const u=new URL(window.THREADLOOM_API_ORIGIN);return u.protocol==='https:'&&u.pathname==='/'&&!u.username&&!u.password&&!u.search&&!u.hash?u.origin:'';}catch{return '';}})();
async function api(path,body,ack=false){if(!API)throw Error('Public submissions are not connected yet. You can still save and export boards.');const r=await fetch(API+'/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json',...(ack?{'X-Threadloom-Acknowledgement':'view-v1'}:{})},body:JSON.stringify(body)}:{headers:{Accept:'application/json',...(ack?{'X-Threadloom-Acknowledgement':'view-v1'}:{})}});const a=await r.json();if(!r.ok)throw Error(a.error||'Try again later.');return a;}
function section(id){window.ThreadloomNav.go(id);}
let collection=[];try{const raw=JSON.parse(localStorage.getItem('loom-library-v1'));if(Array.isArray(raw))collection=raw.slice(0,30).map(r=>({id:r.id,board:valid(r.board)}));}catch{}
let currentID='';try{const savedID=localStorage.getItem('loom-current-board-v1');if(collection.some(r=>r.id===savedID))currentID=savedID;}catch{}
function keepCollection(){try{localStorage.setItem('loom-library-v1',JSON.stringify(collection));return true;}catch{return false;}}
function openDraft(b,id=''){if(!confirm('Replace the editor draft? Saved boards won’t change until you save them again.'))return;board=valid(b);currentID=id;save();draw();section('editor');}
$('bookmark').onclick=()=>{if(!board.title.trim()||!board.cards.length){tell('Name the board and add a card first.');return;}let r=collection.find(r=>r.id===currentID);if(r)r.board=valid(board);else{if(collection.length>=30){tell('My Boards is full. Export or remove one board first.');return;}currentID=crypto.randomUUID();collection.unshift({id:currentID,board:valid(board)});}save();const saved=keepCollection();tell(saved?'Saved in My Boards.':'Could not save to this browser. Export to keep a copy.');if(saved){window.ThreadloomSocial?.toast('Board saved in your profile');refreshSocialProfile();}};

function listLocal(){
 renderRemovals();const box=$('collectionList');box.replaceChildren();
 $('collectionNote').textContent=collection.length?'':'No saved boards yet. Use Save to My Boards in the editor.';
 for(const r of collection){
   const open=()=>openDraft(r.board,r.id);
   const remove=()=>{if(!confirm('Remove this local saved board?'))return;collection=collection.filter(x=>x.id!==r.id);if(currentID===r.id)currentID='';keepCollection();listLocal();};
   box.append(window.ThreadloomSocial.localBoard(r,open,remove));
 }
 refreshSocialProfile();
}
function refreshSocialProfile(){window.ThreadloomSocial?.refreshProfile(getPostingProfile(),collection.length,owned.length);}
let activeCommentBoard='';
const ownedKey='loom-owned-v1';
function validRemoval(r){return r&&/^[a-f0-9-]{36}$/i.test(r.id||'')&&/^[A-Za-z0-9_-]{43}$/.test(r.key||'')&&['board','comment'].includes(r.kind)&&typeof r.label==='string'&&r.label.length<=100;}
let owned=[];try{const data=JSON.parse(localStorage.getItem(ownedKey));if(Array.isArray(data))owned=data.filter(validRemoval).slice(0,500);}catch{}
function keepOwned(){try{localStorage.setItem(ownedKey,JSON.stringify(owned));return true;}catch{return false;}}
function downloadKeys(values){const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(values,null,2)],{type:'application/json'}));a.download='Threadloom private removal keys.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function rememberRemoval(result,kind,label){const r={id:result.id,key:result.removeKey,kind,label:label.slice(0,100)};if(!validRemoval(r))return;owned.unshift(r);if(!keepOwned())downloadKeys([r]);}
function renderRemovals(){
 if(!API){$('ownPosts').hidden=true;return;}
 $('ownPosts').hidden=$('profileActivityTab').getAttribute('aria-pressed')!=='true';
 const node=$('myPublicList');node.replaceChildren();
 $('removalNote').textContent=owned.length?'':'No public activity saved on this device.';
 for(const r of owned){const row=el('article');row.className='entry';
  const remove=el('button','Remove my '+r.kind);window.ThreadloomIcons?.label(remove,'delete','Remove my '+r.kind);remove.onclick=async()=>{if(!confirm('Remove this public '+r.kind+'?'))return;remove.disabled=true;try{await api('remove-own',{id:r.id,key:r.key});owned=owned.filter(x=>x.id!==r.id);keepOwned();renderRemovals();refreshSocialProfile();$('removalNote').textContent='Removed.';}catch(err){$('removalNote').textContent=err.message;remove.disabled=false;}};
  row.append(el('span',r.kind),el('h2',r.label),remove);node.append(row);
 }
}
$('exportRemovals').onclick=()=>{if(owned.length)downloadKeys(owned);};
$('importRemovals').onclick=()=>$('removalFile').click();
$('removalFile').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>200000)throw Error('Removal key file is too large.');const values=JSON.parse(await file.text());if(!Array.isArray(values)||values.length>500||!values.every(validRemoval))throw Error('That is not a Threadloom removal key file.');const set=new Set(owned.map(r=>r.id));const add=values.filter(r=>{if(set.has(r.id))return false;set.add(r.id);return true;});owned=[...owned,...add].slice(0,500);keepOwned();renderRemovals();refreshSocialProfile();}catch(err){$('removalNote').textContent=err.message;}finally{e.target.value='';}};
function communityActor(){
  const bytes=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
  try{const k='threadloom-community-browser-v1', existing=localStorage.getItem(k);if(/^[A-Za-z0-9_-]{43}$/.test(existing||''))return existing;const id=bytes();localStorage.setItem(k,id);return id;}catch{return bytes();}
}
const actor=communityActor();
let communityBoard='',communityFlags={liked:false,reposted:false},communityRevision=0;
function updateCommunity(res){
  communityFlags={liked:!!res.liked,reposted:!!res.reposted};
  const views=$('viewCount');
  if(window.ThreadloomFX)window.ThreadloomFX.count(views,res.views);
  else views.textContent=String(res.views??0);
  window.ThreadloomIcons.label($('likeBoard'),'heart',(res.liked?'Liked':'Like')+' · '+(res.likes??0));
  window.ThreadloomIcons.label($('repostBoard'),'repost',(res.reposted?'Remove repost':'Repost')+' · '+(res.reposts??0));
  $('likeBoard').setAttribute('aria-pressed',String(!!res.liked));
  $('repostBoard').setAttribute('aria-pressed',String(!!res.reposted));
}
async function attachCommunity(id){
  const revision=++communityRevision; communityBoard=id; $('communityActions').hidden=true; $('engagementRetry').hidden=true; $('likeBoard').hidden=false; $('repostBoard').hidden=false;$('viewCount').parentElement.hidden=false; $('readerHint').hidden=true; $('engagementNote').textContent='';
  if(!id||!API)return;
  try{
    let r;
    try{r=await api('engagement/'+id,{action:'view',actor},true);}
    catch{r=await api('engagement/'+id);}
    if(communityBoard!==id||revision!==communityRevision)return;
    updateCommunity(r);$('communityActions').hidden=false;$('readerHint').hidden=!$('detailCards').children.length;
  }catch{if(communityBoard===id&&revision===communityRevision){$('communityActions').hidden=false;$('likeBoard').hidden=true;$('repostBoard').hidden=true;$('viewCount').parentElement.hidden=true;$('engagementRetry').hidden=false;$('engagementNote').textContent='Reactions are unavailable right now. You can still read and comment.';}}
}
$('engagementRetry').onclick=()=>{if(activeCommentBoard)attachCommunity(activeCommentBoard);};
async function engage(action,button,author){
  const id=communityBoard,revision=communityRevision;if(!id||button.disabled)return;
  button.disabled=true;$('engagementNote').textContent='';
  try{
    const response=await api('engagement/'+id,{action,actor,...(author?{author}:{})},true);
    if(communityBoard!==id||revision!==communityRevision)return;
    updateCommunity(response);
    if(action==='like'&&response.liked)window.ThreadloomInteractions?.react();
    if(action==='like'||action==='repost')window.ThreadloomChrome?.spark(button);
    if(action==='repost')$('engagementNote').textContent='Added to Reposts. The original board stays linked.';
    if(action==='remove-repost')$('engagementNote').textContent='Repost removed. The original board is unchanged.';
  }catch(e){if(communityBoard===id&&revision===communityRevision)$('engagementNote').textContent=e.message;}
  finally{button.disabled=false;}
}
$('detailCards').addEventListener('threadloom:doubletap',()=>{if(!$('communityActions').hidden&&!$('likeBoard').hidden&&!communityFlags.liked&&!$('likeBoard').disabled)engage('like',$('likeBoard'));});
$('likeBoard').onclick=()=>engage(communityFlags.liked?'unlike':'like',$('likeBoard'));
$('repostBoard').onclick=()=>{
  if(communityFlags.reposted){engage('remove-repost',$('repostBoard'));return;}
  let name='';try{name=localStorage.getItem('loom-display-name-v1')||'';}catch{}
  $('repostAuthor').value=name;$('repostNote').textContent='';$('repostDialog').showModal();
};
$('cancelRepost').onclick=()=>$('repostDialog').close();
$('repostForm').onsubmit=e=>{
  e.preventDefault();const author=$('repostAuthor').value.trim();
  if(!nameOK(author)){$('repostNote').textContent='Use a 3–24 character display name.';return;}
  try{localStorage.setItem('loom-display-name-v1',author);}catch{}
  $('repostDialog').close();engage('repost',$('repostBoard'),author);
};
let repostMode=false, galleryMode='boards',galleryRequest=0;
function showGalleryMode(mode){
 if(!['boards','reposts','saved'].includes(mode))mode='boards';
 const changed=mode!==galleryMode;galleryMode=mode;repostMode=mode==='reposts';
 for(const [id,value] of [['boardsMode','boards'],['repostsMode','reposts'],['savedMode','saved']])$(id).setAttribute('aria-pressed',String(value===mode));
 $('galleryHeading').textContent=mode==='reposts'?'Reposts':mode==='saved'?'Saved boards':'Your feed';
 $('categoryWrap').hidden=repostMode;
 if(routePublic()&&changed)(repostMode?reposts():gallery());
 window.ThreadloomSocial?.setActive();
}
const routePublic=()=>window.ThreadloomNav.current()==='public';
$('boardsMode').onclick=()=>showGalleryMode('boards');
$('repostsMode').onclick=()=>showGalleryMode('reposts');
$('savedMode').onclick=()=>showGalleryMode('saved');
function isSensitiveWarning(warning){return !!warning&&!['none','community'].includes(warning.type);}
function publicTitle(row,warning=row.warning){if(isSensitiveWarning(warning))return 'Board with a content warning';const title=String(row.title||'Untitled board');return title==='Board with a content warning'?(row.category||'Community')+' board':title;}
function galleryEntry(row,repost=false){
 const id=repost?row.boardId:row.id;
 const warning=repost?(row.warning||shareWarning('none','')):row.warning;
 const sensitive=isSensitiveWarning(warning);
 const item={id,title:publicTitle(row,warning),sensitive,
  category:row.category,author:row.author||'',warning,warningLabel:warning?(labels[warning.type]||'Unreviewed community board'):'',example:!repost&&!!row.board,repost,
  coverTitles:!warning&&row.board?row.board.cards.map(c=>c.title):[]};
 const load=async(action)=>{
  try{
   const result=!repost&&row.board?{board:row.board}:await api('board/'+id,null,!!warning);
   if(!routePublic())return;
   detail(result.board,row.category,item.example?'':id,result.board.author||'',result.board.profile,id);
   if(action==='comments'&&!$('detailCommentBtn').hidden)$('detailCommentBtn').click();
  }catch(err){$('pubNote').textContent=err.message;}
 };
 item.open=(action)=>warning?warn(warning,()=>load(action)):load(action);
 return item;
}
async function reposts(){
 const token=++galleryRequest;$('pubNote').textContent='Loading reposts…';$('gallery').replaceChildren();
 try{
  const data=await api('reposts');
  if(!repostMode||token!==galleryRequest||!routePublic())return;
  window.ThreadloomSocial.renderFeed(data.reposts.map(row=>galleryEntry(row,true)),'reposts');
  $('pubNote').textContent=data.reposts.length?'':'No reposts yet.';
 }catch(e){if(token===galleryRequest&&routePublic()){$('pubNote').textContent=e.message;window.ThreadloomSocial.renderFeed([],'reposts');}}
}

function detail(b,c,id='',author='',profile=b?.profile,sourceKey=id){const v=valid(b);displayedTheme=v.theme;for(const scope of [$('detailPreview'),$('readerFocusSheet')]){scope.style.setProperty('--reader-card',v.theme.card);scope.style.setProperty('--reader-canvas',v.theme.canvas);scope.style.setProperty('--reader-accent',v.theme.accent);scope.style.setProperty('--active-accent',v.theme.accent);}window.ThreadloomFX?.clearTitle();const title=$('detailTitle');title.textContent=v.title;title.dataset.textFx=v.theme.titleFx;title.dataset.fxTitle=v.title;title.classList.toggle('fx-text-target',v.theme.titleFx!=='none');if(v.theme.titleFx!=='none')title.tabIndex=0;else title.removeAttribute('tabindex');$('detailCategory').textContent=c;$('detailAuthor').textContent=author?'Shared by '+author+' · name is not verified':'';showPostingProfile(profile);for(const player of $('detailCards').querySelectorAll('[data-board-player]'))clearMediaCard(player.parentElement);$('detailCards').replaceChildren();for(const card of v.cards){const a=el('article');a.className='entry';a.append(fxHeading('span',card.date,card.labelFx,'label'),fxHeading('h2',card.title,card.textFx),fxHeading('p',card.body,card.noteFx,'notes'));if(card.media)a.append(boardMediaButton(card,false));$('detailCards').append(a);cardDecoration(a,v.theme.cardStyle);}$('editCopy').onclick=()=>openDraft(v);activeCommentBoard=id;$('commentsPane').hidden=!id;$('reportBoard').hidden=!id;$('reportBoard').onclick=()=>showReport('board',id);$('commentForm').reset();try{$('commentAuthor').value=localStorage.getItem('loom-display-name-v1')||'';}catch{}window.ThreadloomSocial?.setDetail({id:sourceKey,title:v.title},!!id);attachCommunity(id);section('detail');window.ThreadloomInteractions?.resetReader();activeFX();if(id)loadComments(id);}


let reportTarget=null;
function showReport(kind,id){reportTarget={kind,id};$('reportForm').reset();$('reportNote').textContent='';$('reportDialog').showModal();}
$('cancelReport').onclick=()=>$('reportDialog').close();
$('reportForm').onsubmit=async e=>{e.preventDefault();if(!reportTarget)return;$('sendReport').disabled=true;try{await api('report',{...reportTarget,reason:$('reportReason').value});$('reportNote').textContent='Report sent.';$('sendReport').hidden=true;}catch(err){$('reportNote').textContent=err.message;}finally{$('sendReport').disabled=false;}};
$('reportDialog').addEventListener('close',()=>{reportTarget=null;$('sendReport').hidden=false;});
async function loadComments(id){
 $('commentsList').replaceChildren();$('commentNote').textContent='Loading comments…';
 try{const data=await api('comments/'+id,null,true);if(activeCommentBoard!==id)return;
 $('commentNote').textContent=data.comments.length?'':'No comments yet.';
 for(const c of data.comments){const article=el('article');article.className='entry';article.append(el('b',(c.author||'Anonymous')+' · unverified'),el('p',c.body),el('small',new Date(c.created).toLocaleString()));const report=el('button','Report comment');window.ThreadloomIcons?.label(report,'warning','Report comment');report.onclick=()=>showReport('comment',c.id);article.append(report);$('commentsList').append(article);}
 }catch(e){if(activeCommentBoard===id)$('commentNote').textContent=e.message;}
}
$('commentForm').onsubmit=async e=>{e.preventDefault();const id=activeCommentBoard,body=$('commentBody').value.trim(),author=$('commentAuthor').value.trim();if(!id||!body)return;if(!nameOK(author)){$('commentNote').textContent='Enter a display name using 3–24 letters, numbers, underscores or hyphens.';return;}$('commentSubmit').disabled=true;try{const saved=await api('comments/'+id,{body,author,terms:TERMS_VERSION},true);rememberRemoval(saved,'comment',body.slice(0,70));if(activeCommentBoard===id){$('commentBody').value='';try{localStorage.setItem('loom-display-name-v1',author);}catch{}window.ThreadloomChrome?.spark($('commentSubmit'));await loadComments(id);}}catch(e){if(activeCommentBoard===id)$('commentNote').textContent=e.message;}finally{$('commentSubmit').disabled=false;}};

const profileKey='threadloom-posting-profile-v1';
function cleanProfile(value={}){
 const p=typeof value?.pronouns==='string'?value.pronouns.trim():'',bio=typeof value?.bio==='string'?value.bio.trim():'';
 if(p&&(!/^[\p{L}\p{M} ./'’(),_–-]{1,32}$/u.test(p)||sensitiveText(p)))throw Error('Use up to 32 characters for pronouns, without links.');
 if(bio&&(bio.length>180||sensitiveText(bio)))throw Error('Use up to 180 characters for your bio, without links or contact details.');
 const avatar=value?.avatar?window.ThreadloomBoardTools.validateAvatar(value.avatar):'';
 return {...(p?{pronouns:p}:{}),...(bio?{bio}:{}),...(avatar?{avatar}:{})};
}
function getPostingProfile(){
 try{return {name:localStorage.getItem('loom-display-name-v1')||'',...cleanProfile(JSON.parse(localStorage.getItem(profileKey)||'{}'))};}catch{return {};}
}
function showPostingProfile(profile){
 let value={};try{value=cleanProfile(profile);}catch{}
 $('detailPronouns').hidden=!value.pronouns;$('detailBio').hidden=!value.bio;
 $('detailPronouns').textContent=value.pronouns?'Pronouns: '+value.pronouns:'';
 $('detailBio').textContent=value.bio||'';setAvatarImage($('detailAvatar'),value.avatar);$('detailProfile').hidden=!value.pronouns&&!value.bio&&!value.avatar;window.ThreadloomFX?.reflective($('detailProfile').hidden?null:$('reflectiveProfile'));
}
let profileAvatar='',avatarJob=0,avatarPending=false;
function setAvatarImage(img,src){if(src){img.src=src;img.hidden=false;}else{img.removeAttribute('src');img.hidden=true;}}
function showProfileDraftAvatar(){setAvatarImage($('profileAvatarPreview'),profileAvatar);$('profileRemoveAvatar').hidden=!profileAvatar;}
function profileFromForm(){return {name:$('profileName').value.trim(),...cleanProfile({pronouns:$('profilePronouns').value,bio:$('profileBio').value,avatar:profileAvatar})};}
function applyProfileDraft(p){$('profileName').value=p.name||'';$('profilePronouns').value=p.pronouns||'';$('profileBio').value=p.bio||'';profileAvatar=p.avatar||'';showProfileDraftAvatar();}
$('avatarFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 const job=++avatarJob;avatarPending=true;$('profileSave').disabled=true;$('profileNote').textContent='Preparing the image…';
 try{const pic=await window.ThreadloomBoardTools.prepareAvatar(file);if(job===avatarJob){profileAvatar=pic;showProfileDraftAvatar();$('profileNote').textContent='Picture ready. Save your profile to keep it.';}}
 catch(err){if(job===avatarJob)$('profileNote').textContent=err.message;}
 finally{if(job===avatarJob){avatarPending=false;$('profileSave').disabled=false;}}
};
$('profileRemoveAvatar').onclick=()=>{++avatarJob;avatarPending=false;$('profileSave').disabled=false;profileAvatar='';showProfileDraftAvatar();};
$('profileDialog').addEventListener('close',()=>{++avatarJob;avatarPending=false;$('profileSave').disabled=false;});
$('profileExport').onclick=()=>{
 try{
  if(avatarPending)return;
  const profile=profileFromForm(),json=window.ThreadloomBoardTools.serializePostingProfile(profile);
  if(!confirm('Download your posting profile? It can contain the picture, pronouns, and bio you entered.'))return;
  const link=el('a');link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));link.download=exportFileName(profile.name+'-Threadloom-profile');document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }catch(err){$('profileNote').textContent=err.message;}
};
$('profileImport').onclick=()=>$('profileFile').click();
$('profileFile').onchange=async e=>{
 try{
  const file=e.target.files[0];if(!file)return;if(file.size>24000)throw Error('This posting profile is too large.');
  const job=++avatarJob;avatarPending=false;$('profileSave').disabled=false;
  const incoming=window.ThreadloomBoardTools.parsePostingProfile(await file.text());
  if(job!==avatarJob||!$('profileDialog').open)return;
  applyProfileDraft({name:incoming.name,...cleanProfile(incoming)});
  $('profileNote').textContent='Profile imported. Click Save profile to keep it on this device.';
 }catch(err){$('profileNote').textContent=err.message;}finally{e.target.value='';}
};
$('postingProfile').onclick=()=>{
 applyProfileDraft(getPostingProfile());$('profileNote').textContent='';$('profileDialog').showModal();
};
$('cancelProfile').onclick=()=>$('profileDialog').close();
$('profileForm').onsubmit=e=>{
 e.preventDefault();
 try{
  const name=$('profileName').value.trim();if(!nameOK(name))throw Error('Choose a display name using 3–24 letters, numbers, underscores, or hyphens.');
  const {name:_,...profile}=profileFromForm();
  localStorage.setItem('loom-display-name-v1',name);localStorage.setItem(profileKey,JSON.stringify(profile));$('profileDialog').close();refreshSocialProfile();window.ThreadloomSocial?.toast('Profile updated');
 }catch(err){$('profileNote').textContent=err.message;}
};
$('post').onclick=()=>{if(!board.title.trim()||!board.cards.length){tell('Give your board a title and add at least one card.');return;}$('postForm').reset();const prof=getPostingProfile();$('postAuthor').value=prof.name||'';$('postPronouns').value=prof.pronouns||'';$('postBio').value=prof.bio||'';setAvatarImage($('postAvatarPreview'),prof.avatar);$('warningType').onchange();$('postNote').textContent='';$('postDialog').showModal();};$('cancelPost').onclick=()=>$('postDialog').close();
const shareWarning=(type,note)=>({type:type&&type!=='none'?type:'community',note:'This board was shared by a community member and hasn’t been reviewed. It may contain sensitive material.'+(note?' '+note:'')});
const nameOK=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{3,24}$/.test(s)&&!/^(?:admin|owner|threadloom|moderator|staff)(?:[_-]|\d|$)/i.test(s);
const sensitiveText=x=>/(?:https?:|www\.|@|\b\d{1,5}\s+[a-z\d ]{2,35}\s+(?:street|st|road|rd|avenue|ave|drive|dr|lane|ln|court|ct|way|blvd)\b|\b(?:doxbin|home address|phone number|social security|kill yourself)\b)/i.test(x.normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g,''))||/(?:\+?\d[ .()\-]*){7,}/.test(x.replace(/\b\d{4}-\d{2}-\d{2}\b/g,' '));
function shareInput(board,name,category,type,note,profile){
 const clean=valid(board);
 if(clean.cards.some(card=>card.media?.provider==='local'))throw Error('This board has a file saved on this device. Replace it with a public media link before publishing.');
 if(!clean.title.trim()||!clean.cards.length||!nameOK(name))throw Error('Enter a display name using 3–24 letters, numbers, underscores or hyphens.');
 if(!['Research','Planning','Creative','Learning'].includes(category)||!['none','language','violence','sensitive','other'].includes(type)||typeof note!=='string'||note.length>160||type==='other'&&!note.trim())throw Error('Choose a category and add a short note for Other.');
 if([clean.title,note,...clean.cards.flatMap(c=>[c.title,c.date,c.body])].some(sensitiveText))throw Error('Remove private information, contact details, and links before sharing.');
 const info=cleanProfile(profile);return {v:1,board:clean,name,category,type,note:note.trim(),...(Object.keys(info).length?{profile:info}:{})};
}
function encodeShare(v){const bytes=new TextEncoder().encode(JSON.stringify(v));if(bytes.length>3900)throw Error('This board is too large for a link. Use Export to share the board file instead.');return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');}
function decodeShare(token){if(token.length>5200||!/^[A-Za-z0-9_-]+$/.test(token))throw Error('Invalid share link.');const bin=atob(token.replaceAll('-','+').replaceAll('_','/'));const val=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bin,c=>c.charCodeAt(0))));if(val?.v!==1)throw Error('Unsupported board link.');return shareInput(val.board,val.name,val.category,val.type,val.note,val.profile);}
$('postForm').onsubmit=async e=>{e.preventDefault();if(!$('consent').checked)return;try{const name=$('postAuthor').value.trim();const type=$('warningType').value;const raw=shareInput(board,name,$('postCategory').value,type,type==='none'?'':$('warningNote').value,$('includeProfile').checked?{pronouns:$('postPronouns').value,bio:$('postBio').value,avatar:getPostingProfile().avatar}:undefined);if(API){const b=$('postSubmit');b.disabled=true;try{const saved=await api('submit',{board:raw.board,category:raw.category,terms:TERMS_VERSION,warning:{type:raw.type,note:raw.note},author:raw.name,profile:raw.profile,consent:true,website:''});rememberRemoval(saved,'board',raw.board.title);try{localStorage.setItem('loom-display-name-v1',name);}catch{}$('postDialog').close();section('public');}finally{b.disabled=false;}return;}const u=new URL(location.href);u.search='';u.hash='share='+encodeShare(raw);$('shareUrl').value=u.href;try{localStorage.setItem('loom-display-name-v1',name);}catch{}$('postDialog').close();$('copyNote').textContent='';$('shareDialog').showModal();$('shareUrl').select();}catch(err){$('postNote').textContent=err.message;}};
$('copyShare').onclick=async()=>{try{await navigator.clipboard.writeText($('shareUrl').value);$('copyNote').textContent='Link copied.';}catch{$('shareUrl').select();$('copyNote').textContent='Copy the selected link.';}};
let seenLink='';
function openSharedLink(){
 if(!window.ThreadloomTermsAccepted||!location.hash.startsWith('#share=')||location.hash===seenLink)return;
 seenLink=location.hash;
 try{const v=decodeShare(location.hash.slice(7));warn(shareWarning(v.type,v.note),()=>detail(v.board,v.category,'',v.name,v.profile));}
 catch{$('pubNote').textContent='This shared board link is invalid or no longer supported.';}
}
let seenPublicLink='';
async function openPublicLink(){
 const hash=location.hash;
 if(!window.ThreadloomTermsAccepted||!API||!hash.startsWith('#view=')||hash===seenPublicLink)return;
 const id=hash.slice(6);seenPublicLink=hash;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){$('pubNote').textContent='Invalid board link.';return;}
 try{
   const response=await fetch(API+'/api/board/'+id,{headers:{Accept:'application/json'}});
   const initial=await response.json();
   if(location.hash!==hash)return;
   if(!response.ok&&response.status!==428)throw Error(initial.error||'Board unavailable.');
   const warning=initial.warning||initial.board?.warning||shareWarning('none','');
   warn(warning,async()=>{try{const data=await api('board/'+id,null,true);if(location.hash===hash)detail(data.board,data.board.category||'Public board',id,data.board.author||'',data.board.profile,id);}catch(e){$('pubNote').textContent=e.message;}});
 }catch(e){$('pubNote').textContent=e.message;}
}
window.addEventListener('threadloom:terms-accepted',openPublicLink);
window.addEventListener('hashchange',openPublicLink);
window.addEventListener('threadloom:terms-accepted',openSharedLink);
window.addEventListener('hashchange',openSharedLink);
const examples=[{id:'example-plan',title:'Studio plan',category:'Planning',board:starter},{id:'example-story',title:'Story outline',category:'Creative',warning:{type:'sensitive',note:'Brief discussion of grief in a fictional story.'},board:{title:'Story outline',cards:[{id:'a',title:'Opening',date:'PART 1',body:'A fictional character returns home after a loss.',x:30,y:50},{id:'b',title:'Closing',date:'PART 2',body:'The character decides how to remember an old friend.',x:340,y:50}],edges:[['a','b']]}}];
async function gallery(){
 const token=++galleryRequest,mode=galleryMode;
 $('pubNote').textContent='Loading public boards…';$('gallery').replaceChildren();
 let rows=[],failure='';
 try{rows=API?(await api('gallery')).boards:[];}catch(err){failure=err.message;}
 if(!routePublic()||token!==galleryRequest||repostMode||mode!==galleryMode)return;
 window.ThreadloomSocial.renderFeed([...rows,...examples].map(row=>galleryEntry(row)),mode);
 $('pubNote').textContent=failure?'Community service unavailable. Showing example boards.':!API?'Examples only. Share your own board by link from the editor.':'';
 refreshSocialProfile();
}


if(!API)$('pubNote').textContent='Gallery examples are available. Use Share board to send your own board directly.';
else{window.ThreadloomIcons.label($('post'),'share','Publish board');$('postHeading').textContent='Publish to the gallery';$('postDescription').textContent='Anyone can open this board after its warning. Your display name is public and not verified. Do not share private material.';$('postSubmit').textContent='Publish to gallery';}

window.addEventListener('threadloom-effects-ready',()=>{activeFX();for(const n of $('nodes').children)cardDecoration(n,board.theme.cardStyle);});
window.ThreadloomSocial.configure({selectMode:showGalleryMode,hasAPI:()=>!!API});
refreshSocialProfile();draw();window.ThreadloomNav.onChange(id=>{activeFX();if(id!=='detail'){communityBoard='';++communityRevision;$('readerHint').hidden=true;window.ThreadloomInteractions?.leaveReader();for(const player of $('detailCards').querySelectorAll('[data-board-player]'))clearMediaCard(player.parentElement);window.ThreadloomFX?.reflective(null);}if(id==='editor'){fit();refreshNoteButtons();}else if(id==='collection')listLocal();else if(id==='public'){refreshSocialProfile();repostMode?reposts():gallery();}else if(id==='detail'&&activeCommentBoard&&communityBoard!==activeCommentBoard)attachCommunity(activeCommentBoard);});

openSharedLink();openPublicLink();


