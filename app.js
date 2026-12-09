'use strict';
const $=id=>document.getElementById(id), el=(tag,value)=>{const n=document.createElement(tag);if(value)n.textContent=value;return n;}, view=$('canvas');
const starter={title:'Studio plan',cards:[{id:'a',x:45,y:70,title:'Collect ideas',date:'STEP 01',body:'Add notes, then connect related ideas.'},{id:'b',x:360,y:70,title:'Plan the work',date:'STEP 02',body:'Move cards to change the layout.'},{id:'c',x:675,y:70,title:'Share a clean copy',date:'STEP 03',body:'Send a text-only copy to the review queue from the toolbar.'}],edges:[['a','b'],['b','c']]};
const PALETTES={forest:{canvas:'#0d1711',card:'#17251d',accent:'#a5e7bd'},ocean:{canvas:'#101a29',card:'#1c2d43',accent:'#9bc7fb'},violet:{canvas:'#1b1424',card:'#2c213c',accent:'#dab5fa'},ember:{canvas:'#241713',card:'#38261f',accent:'#ffc69c'},rose:{canvas:'#241722',card:'#382435',accent:'#ffb6d3'},mono:{canvas:'#14181c',card:'#242b32',accent:'#bdc9d7'}};
const color=(value,fallback)=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:fallback;
const palette=t=>({canvas:color(t?.canvas,PALETTES.forest.canvas),card:color(t?.card,PALETTES.forest.card),accent:color(t?.accent,PALETTES.forest.accent),effect:['grid','glow','drift','plain'].includes(t?.effect)?t.effect:'grid'});
const blank=()=>({title:'',cards:[],edges:[],theme:palette()});
function importCanvas(raw,name){
 if(!Array.isArray(raw?.nodes)||!Array.isArray(raw?.edges))return valid(raw);
 const nodes=raw.nodes.filter(n=>n?.type==='text'&&typeof n.text==='string').slice(0,80), keys=new Map();
 const cards=nodes.map((n,i)=>{const id='import-'+i;keys.set(n.id,id);const [head,...copy]=n.text.trim().split(/\r?\n/);return {id,x:n.x,y:n.y,title:(head||'Untitled card').slice(0,80),body:copy.join('\n').slice(0,800),date:''};});
 const edges=raw.edges.filter(e=>keys.has(e?.fromNode)&&keys.has(e?.toNode)&&e.fromNode!==e.toNode).slice(0,240).map(e=>[keys.get(e.fromNode),keys.get(e.toNode)]);
 return valid({title:name.replace(/\.canvas$/i,'').slice(0,80),cards,edges});
}
function valid(b){
 if(!b||typeof b.title!=='string'||b.title.length>80||!Array.isArray(b.cards)||!Array.isArray(b.edges)||b.cards.length>80||b.edges.length>240)throw Error('That file is not a Threadloom board.');
 const ids=new Set();const cards=b.cards.map(c=>{if(!c||typeof c.id!=='string'||!/^[-\w]{1,60}$/.test(c.id)||ids.has(c.id)||!['x','y'].every(k=>Number.isFinite(c[k])&&Math.abs(c[k])<60000)||!['title','date','body'].every(k=>typeof c[k]==='string'))throw Error('Invalid card in this board.');ids.add(c.id);return {id:c.id,x:c.x,y:c.y,title:c.title.slice(0,80),date:c.date.slice(0,40),body:c.body.slice(0,800)};});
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
function draw(){
 const t=board.theme;$('quickTheme').value=activePalette(t);view.dataset.effect=t.effect;document.documentElement.dataset.palette=activePalette(t);document.documentElement.style.setProperty('--active-accent',t.accent);view.style.setProperty('--canvas',t.canvas);view.style.setProperty('--card',t.card);view.style.setProperty('--mint',t.accent);$('arrow').firstElementChild.setAttribute('fill',t.accent);
 $('boardTitle').value=board.title;$('nodes').replaceChildren();
 for(const c of board.cards){const n=el('article');n.className='node'+(c.id===from?' selected':'');n.dataset.id=c.id;n.style.left=c.x+'px';n.style.top=c.y+'px';n.tabIndex=0;const date=el('div',c.date||'Note');date.className='kicker';const b=el('button','Edit');b.onclick=()=>showCard(c);n.append(date,el('b',c.title),el('p',c.body),b);n.onclick=e=>{if(link&&e.target!==b)connect(c.id);};n.onkeydown=e=>{if(e.key==='Enter'&&e.target===n)link?connect(c.id):showCard(c);};$('nodes').append(n);}
 wires();transform();
}
function fit(){if(!board.cards.length){x=25;y=25;z=1;transform();return;}
 const minX=Math.min(...board.cards.map(c=>c.x)),minY=Math.min(...board.cards.map(c=>c.y));const w=Math.max(...board.cards.map(c=>c.x))+245-minX,h=Math.max(...board.cards.map(c=>c.y))+155-minY;
 z=Math.max(.12,Math.min(1,(view.clientWidth-28)/w,(view.clientHeight-28)/h));x=(view.clientWidth-w*z)/2-minX*z;y=(view.clientHeight-h*z)/2-minY*z+15;transform();}
function zoom(f,px=view.clientWidth/2,py=view.clientHeight/2){const nz=Math.min(2.5,Math.max(.12,z*f));x=px-(px-x)*nz/z;y=py-(py-y)*nz/z;z=nz;transform();}
function connect(id){if(!from){from=id;tell('Choose the second card. Choosing the same arrow again removes it.');}else if(from!==id){const i=board.edges.findIndex(e=>e[0]===from&&e[1]===id);if(i>=0)board.edges.splice(i,1);else if(board.edges.length<240)board.edges.push([from,id]);from='';save();tell(i>=0?'Arrow removed.':'Arrow added.');}draw();}
function showCard(c){edit=c?.id||'';$('cardTitle').value=c?.title||'';$('cardDate').value=c?.date||'';$('cardBody').value=c?.body||'';$('remove').hidden=!edit;$('cardDialog').showModal();}
$('cardForm').onsubmit=e=>{e.preventDefault();const title=$('cardTitle').value.trim();if(!title)return;let c=board.cards.find(c=>c.id===edit);if(!c){if(board.cards.length>=80)return;c={id:crypto.randomUUID(),x:Math.round((45-x)/z),y:Math.round((45-y)/z)};board.cards.push(c);}Object.assign(c,{title,date:$('cardDate').value.trim(),body:$('cardBody').value.trim()});$('cardDialog').close();save();draw();};
$('cancelCard').onclick=()=>$('cardDialog').close();$('remove').onclick=()=>{if(!confirm('Remove this card and its arrows?'))return;board.cards=board.cards.filter(c=>c.id!==edit);board.edges=board.edges.filter(e=>!e.includes(edit));$('cardDialog').close();save();draw();};
$('boardTitle').oninput=e=>{board.title=e.target.value;save();};$('add').onclick=()=>showCard();$('connect').onclick=()=>{link=!link;from='';$('connect').setAttribute('aria-pressed',link);tell(link?'Choose a card to start an arrow.':'Connection mode off.');draw();};
$('fit').onclick=fit;$('less').onclick=()=>zoom(.83);$('more').onclick=()=>zoom(1.2);$('fresh').onclick=()=>{if(confirm('Replace this local draft? Export it first if you want to keep it.')){board=blank();currentID='';save();draw();fit();}};
view.addEventListener('wheel',e=>{e.preventDefault();const r=view.getBoundingClientRect();zoom(e.deltaY>0?.89:1.12,e.clientX-r.left,e.clientY-r.top);},{passive:false});
view.onpointerdown=e=>{const n=e.target.closest('.node');if(e.button!==0||e.target.closest('button')||n&&link)return;const c=n&&board.cards.find(c=>c.id===n.dataset.id);drag={id:e.pointerId,c,n,sx:e.clientX,sy:e.clientY,ax:c?.x??x,ay:c?.y??y};view.setPointerCapture(e.pointerId);};
view.onpointermove=e=>{if(e.pointerId!==drag?.id)return;const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;if(drag.c){drag.c.x=drag.ax+dx/z;drag.c.y=drag.ay+dy/z;drag.n.style.left=drag.c.x+'px';drag.n.style.top=drag.c.y+'px';wires();}else{x=drag.ax+dx;y=drag.ay+dy;transform();}};
function end(e){if(e.pointerId===drag?.id){if(drag.c)save();drag=null;}}view.onpointerup=end;view.onpointercancel=end;
$('out').onclick=()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(board,null,2)],{type:'application/json'}));a.download='Threadloom-board.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('in').onclick=()=>$('file').click();$('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>110000)throw Error('Board file is too large.');const b=importCanvas(JSON.parse(await f.text()),f.name);if(confirm('Replace the current draft?')){board=b;currentID='';save();draw();fit();if(f.name.endsWith('.canvas'))tell('Imported text cards and their arrows. Images and embeds were not imported.');}}catch(err){tell(err.message);}finally{e.target.value='';}};
const setPickers=p=>{$('canvasColor').value=p.canvas;$('cardColor').value=p.card;$('accentColor').value=p.accent;};
$('theme').onclick=()=>{setPickers(board.theme);$('themeEffect').value=board.theme.effect;$('palette').value=activePalette(board.theme);$('themeDialog').showModal();};
$('quickTheme').onchange=e=>{const p=PALETTES[e.target.value];if(p){board.theme=palette({...p,effect:board.theme.effect});save();draw();}else $('theme').click();};
$('palette').onchange=e=>{if(PALETTES[e.target.value])setPickers(PALETTES[e.target.value]);};
for(const id of ['canvasColor','cardColor','accentColor'])$(id).oninput=()=>$('palette').value='custom';
$('themeForm').onsubmit=e=>{e.preventDefault();board.theme=palette({canvas:$('canvasColor').value,card:$('cardColor').value,accent:$('accentColor').value,effect:$('themeEffect').value});$('themeDialog').close();save();draw();};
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
$('bookmark').onclick=()=>{if(!board.title.trim()||!board.cards.length){tell('Name the board and add a card first.');return;}let r=collection.find(r=>r.id===currentID);if(r)r.board=valid(board);else{if(collection.length>=30){tell('My Boards is full. Export or remove one board first.');return;}currentID=crypto.randomUUID();collection.unshift({id:currentID,board:valid(board)});}save();tell(keepCollection()?'Saved in My Boards.':'Could not save to this browser. Export to keep a copy.');};

function listLocal(){renderRemovals();const box=$('collectionList');box.replaceChildren();$('collectionNote').textContent=collection.length?'':'No saved boards yet. Use Save to My Boards in the editor.';for(const r of collection){const a=el('article');a.className='entry';const b=el('button','Open');b.onclick=()=>openDraft(r.board,r.id);const remove=el('button','Remove');remove.onclick=()=>{if(!confirm('Remove this local saved board?'))return;collection=collection.filter(x=>x.id!==r.id);if(currentID===r.id)currentID='';keepCollection();listLocal();};a.append(el('h2',r.board.title),el('p',r.board.cards.length+' cards'),b,remove);box.append(a);}}
let activeCommentBoard='';
const ownedKey='loom-owned-v1';
function validRemoval(r){return r&&/^[a-f0-9-]{36}$/i.test(r.id||'')&&/^[A-Za-z0-9_-]{43}$/.test(r.key||'')&&['board','comment'].includes(r.kind)&&typeof r.label==='string'&&r.label.length<=100;}
let owned=[];try{const data=JSON.parse(localStorage.getItem(ownedKey));if(Array.isArray(data))owned=data.filter(validRemoval).slice(0,500);}catch{}
function keepOwned(){try{localStorage.setItem(ownedKey,JSON.stringify(owned));return true;}catch{return false;}}
function downloadKeys(values){const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(values,null,2)],{type:'application/json'}));a.download='Threadloom private removal keys.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function rememberRemoval(result,kind,label){const r={id:result.id,key:result.removeKey,kind,label:label.slice(0,100)};if(!validRemoval(r))return;owned.unshift(r);if(!keepOwned())downloadKeys([r]);}
function renderRemovals(){
 $('ownPosts').hidden=!API;if(!API)return;
 const node=$('myPublicList');node.replaceChildren();
 $('removalNote').textContent=owned.length?'':'No public activity saved on this device.';
 for(const r of owned){const row=el('article');row.className='entry';
  const remove=el('button','Remove my '+r.kind);remove.onclick=async()=>{if(!confirm('Remove this public '+r.kind+'?'))return;remove.disabled=true;try{await api('remove-own',{id:r.id,key:r.key});owned=owned.filter(x=>x.id!==r.id);keepOwned();renderRemovals();$('removalNote').textContent='Removed.';}catch(err){$('removalNote').textContent=err.message;remove.disabled=false;}};
  row.append(el('span',r.kind),el('h2',r.label),remove);node.append(row);
 }
}
$('exportRemovals').onclick=()=>{if(owned.length)downloadKeys(owned);};
$('importRemovals').onclick=()=>$('removalFile').click();
$('removalFile').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>200000)throw Error('Removal key file is too large.');const values=JSON.parse(await file.text());if(!Array.isArray(values)||values.length>500||!values.every(validRemoval))throw Error('That is not a Threadloom removal key file.');const set=new Set(owned.map(r=>r.id));const add=values.filter(r=>{if(set.has(r.id))return false;set.add(r.id);return true;});owned=[...owned,...add].slice(0,500);keepOwned();renderRemovals();}catch(err){$('removalNote').textContent=err.message;}finally{e.target.value='';}};
function detail(b,c,id='',author=''){const v=valid(b);$('detailTitle').textContent=v.title;$('detailCategory').textContent=c;$('detailAuthor').textContent=author?'Shared by '+author+' · name is not verified':'';$('detailCards').replaceChildren();for(const card of v.cards){const a=el('article');a.className='entry';a.append(el('span',card.date),el('h2',card.title),el('p',card.body));$('detailCards').append(a);}$('editCopy').onclick=()=>openDraft(v);activeCommentBoard=id;$('commentsPane').hidden=!id;$('reportBoard').hidden=!id;$('reportBoard').onclick=()=>showReport('board',id);$('commentForm').reset();try{$('commentAuthor').value=localStorage.getItem('loom-display-name-v1')||'';}catch{}section('detail');if(id)loadComments(id);}

$('category').onchange=gallery;
let reportTarget=null;
function showReport(kind,id){reportTarget={kind,id};$('reportForm').reset();$('reportNote').textContent='';$('reportDialog').showModal();}
$('cancelReport').onclick=()=>$('reportDialog').close();
$('reportForm').onsubmit=async e=>{e.preventDefault();if(!reportTarget)return;$('sendReport').disabled=true;try{await api('report',{...reportTarget,reason:$('reportReason').value});$('reportNote').textContent='Report sent.';$('sendReport').hidden=true;}catch(err){$('reportNote').textContent=err.message;}finally{$('sendReport').disabled=false;}};
$('reportDialog').addEventListener('close',()=>{reportTarget=null;$('sendReport').hidden=false;});
async function loadComments(id){
 $('commentsList').replaceChildren();$('commentNote').textContent='Loading comments…';
 try{const data=await api('comments/'+id,null,true);if(activeCommentBoard!==id)return;
 $('commentNote').textContent=data.comments.length?'':'No comments yet.';
 for(const c of data.comments){const article=el('article');article.className='entry';article.append(el('b',(c.author||'Anonymous')+' · unverified'),el('p',c.body),el('small',new Date(c.created).toLocaleString()));const report=el('button','Report comment');report.onclick=()=>showReport('comment',c.id);article.append(report);$('commentsList').append(article);}
 }catch(e){if(activeCommentBoard===id)$('commentNote').textContent=e.message;}
}
$('commentForm').onsubmit=async e=>{e.preventDefault();const id=activeCommentBoard,body=$('commentBody').value.trim(),author=$('commentAuthor').value.trim();if(!id||!body)return;if(!nameOK(author)){$('commentNote').textContent='Enter a display name using 3–24 letters, numbers, underscores or hyphens.';return;}$('commentSubmit').disabled=true;try{const saved=await api('comments/'+id,{body,author,terms:TERMS_VERSION},true);rememberRemoval(saved,'comment',body.slice(0,70));if(activeCommentBoard===id){$('commentBody').value='';try{localStorage.setItem('loom-display-name-v1',author);}catch{}await loadComments(id);}}catch(e){if(activeCommentBoard===id)$('commentNote').textContent=e.message;}finally{$('commentSubmit').disabled=false;}};

$('post').onclick=()=>{if(!board.title.trim()||!board.cards.length){tell('Give your board a title and add at least one card.');return;}$('postForm').reset();try{$('postAuthor').value=localStorage.getItem('loom-display-name-v1')||'';}catch{}$('warningType').onchange();$('postNote').textContent='';$('postDialog').showModal();};$('cancelPost').onclick=()=>$('postDialog').close();
const shareWarning=(type,note)=>({type:type&&type!=='none'?type:'community',note:'This board was shared by a community member and hasn’t been reviewed. It may contain sensitive material.'+(note?' '+note:'')});
const nameOK=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{3,24}$/.test(s)&&!/^(?:admin|owner|threadloom|moderator|staff)(?:[_-]|\d|$)/i.test(s);
const sensitiveText=x=>/(?:https?:|www\.|@|\b\d{1,5}\s+[a-z\d ]{2,35}\s+(?:street|st|road|rd|avenue|ave|drive|dr|lane|ln|court|ct|way|blvd)\b|\b(?:doxbin|home address|phone number|social security|kill yourself)\b)/i.test(x.normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g,''))||/(?:\+?\d[ .()\-]*){7,}/.test(x.replace(/\b\d{4}-\d{2}-\d{2}\b/g,' '));
function shareInput(board,name,category,type,note){
 const clean=valid(board);
 if(!clean.title.trim()||!clean.cards.length||!nameOK(name))throw Error('Enter a display name using 3–24 letters, numbers, underscores or hyphens.');
 if(!['Research','Planning','Creative','Learning'].includes(category)||!['none','language','violence','sensitive','other'].includes(type)||typeof note!=='string'||note.length>160||type==='other'&&!note.trim())throw Error('Choose a category and add a short note for Other.');
 if([clean.title,note,...clean.cards.flatMap(c=>[c.title,c.date,c.body])].some(sensitiveText))throw Error('Remove private information, contact details, and links before sharing.');
 return {v:1,board:clean,name,category,type,note:note.trim()};
}
function encodeShare(v){const bytes=new TextEncoder().encode(JSON.stringify(v));if(bytes.length>3900)throw Error('This board is too large for a link. Use Export to share the board file instead.');return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');}
function decodeShare(token){if(token.length>5200||!/^[A-Za-z0-9_-]+$/.test(token))throw Error('Invalid share link.');const bin=atob(token.replaceAll('-','+').replaceAll('_','/'));const val=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bin,c=>c.charCodeAt(0))));if(val?.v!==1)throw Error('Unsupported board link.');return shareInput(val.board,val.name,val.category,val.type,val.note);}
$('postForm').onsubmit=async e=>{e.preventDefault();if(!$('consent').checked)return;try{const name=$('postAuthor').value.trim();const type=$('warningType').value;const raw=shareInput(board,name,$('postCategory').value,type,type==='none'?'':$('warningNote').value);if(API){const b=$('postSubmit');b.disabled=true;try{const saved=await api('submit',{board:raw.board,category:raw.category,terms:TERMS_VERSION,warning:{type:raw.type,note:raw.note},author:raw.name,consent:true,website:''});rememberRemoval(saved,'board',raw.board.title);try{localStorage.setItem('loom-display-name-v1',name);}catch{}$('postDialog').close();section('public');}finally{b.disabled=false;}return;}const u=new URL(location.href);u.search='';u.hash='share='+encodeShare(raw);$('shareUrl').value=u.href;try{localStorage.setItem('loom-display-name-v1',name);}catch{}$('postDialog').close();$('copyNote').textContent='';$('shareDialog').showModal();$('shareUrl').select();}catch(err){$('postNote').textContent=err.message;}};
$('copyShare').onclick=async()=>{try{await navigator.clipboard.writeText($('shareUrl').value);$('copyNote').textContent='Link copied.';}catch{$('shareUrl').select();$('copyNote').textContent='Copy the selected link.';}};
let seenLink='';
function openSharedLink(){
 if(!window.ThreadloomTermsAccepted||!location.hash.startsWith('#share=')||location.hash===seenLink)return;
 seenLink=location.hash;
 try{const v=decodeShare(location.hash.slice(7));warn(shareWarning(v.type,v.note),()=>detail(v.board,v.category,'',v.name));}
 catch{tell('This shared board link is invalid or no longer supported.');}
}
window.addEventListener('threadloom:terms-accepted',openSharedLink);
window.addEventListener('hashchange',openSharedLink);
const examples=[{id:'example-plan',title:'Studio plan',category:'Planning',board:starter},{id:'example-story',title:'Story outline',category:'Creative',warning:{type:'sensitive',note:'Brief discussion of grief in a fictional story.'},board:{title:'Story outline',cards:[{id:'a',title:'Opening',date:'PART 1',body:'A fictional character returns home after a loss.',x:30,y:50},{id:'b',title:'Closing',date:'PART 2',body:'The character decides how to remember an old friend.',x:340,y:50}],edges:[['a','b']]}}];
async function gallery(){const list=$('gallery');list.replaceChildren();$('pubNote').textContent='Loading approved boards…';try{const rowsOnline=API?(await api('gallery')).boards:[];const cat=$('category').value;const rows=[...rowsOnline,...examples].filter(b=>!cat||cat===b.category);$('pubNote').textContent=!API?'Examples only. Share your own board by link from the editor.':rows.length?'':'No public boards in this category yet.';for(const row of rows){let entry=el('article');entry.className='entry';const flagged=!!row.warning;const title=el('h2',flagged?'Board with a content warning':row.title),c=el('span',row.category),b=el('button','View board');const open=async()=>{try{const q=row.board?{board:row.board}:await api('board/'+row.id,null,!!flagged);detail(q.board,row.category,row.board?'':row.id,q.board.author||'');}catch(err){$('pubNote').textContent=err.message;}};b.onclick=()=>flagged?warn(row.warning,open):open();entry.append(c,title);if(flagged)entry.append(el('p',labels[row.warning.type]||'Unreviewed community board'));entry.append(b);list.append(entry);}}catch(err){$('pubNote').textContent=err.message;}}

async function review(){const list=$('queue');list.replaceChildren();$('revNote').textContent='Loading…';try{const a=await api('review');$('revNote').textContent=a.boards.length?'':'Nothing to review.';for(const item of a.boards){const entry=el('article');entry.className='entry';entry.append(el('span',item.category+' · '+item.status),el('h2',item.title));for(const c of item.board.cards){entry.append(el('b',c.title),el('p',c.date+' '+c.body));}for(const action of item.status==='pending'?['Approve','Reject']:['Remove']){const b=el('button',action);b.onclick=async()=>{if(!confirm(action+' this board?'))return;try{await api('review',{id:item.id,action:action.toLowerCase()});await review();}catch(err){$('revNote').textContent=err.message;}};entry.append(b);}list.append(entry);}}catch(err){$('revNote').textContent=err.message;}}
if(!API)$('pubNote').textContent='Gallery examples are available. Use Share board to send your own board directly.';
else{$('post').textContent='Publish board';$('postHeading').textContent='Publish to the gallery';$('postDescription').textContent='Anyone can open this board after its warning. Your display name is public and not verified. Do not share private material.';$('postSubmit').textContent='Publish to gallery';}

draw();window.ThreadloomNav.onChange(id=>{if(id==='editor')fit();else if(id==='collection')listLocal();else if(id==='public')gallery();});

openSharedLink();
