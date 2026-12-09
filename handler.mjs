import {validateAvatar} from './profile-portable.mjs';
import {cleanBoardMedia} from './media-links.mjs';
const WARNING_TYPES=new Set(['none','language','violence','sensitive','other']);
export function contentWarning(w){
 if(!w||!WARNING_TYPES.has(w.type))throw Error('Select a content warning or choose None needed.');
 const note=w.type==='none'?'':text(w.note,160);
 if(note===null||w.type==='other'&&!note||note&&badText(note))throw Error('Use a brief content note without identifying information.');
 return {type:w.type,note};
}
const CATEGORIES=new Set(['Research','Planning','Creative','Learning']);
const displayName=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{3,24}$/.test(s)&&!/^(?:admin|owner|threadloom|moderator|staff)(?:[_-]|\d|$)/i.test(s)?s:null;
const UUID=/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const text=(x,max)=>typeof x==='string'&&x.trim().length<=max?x.trim():null;
const badText=(x)=>/https?:|www\.|(?:^|\W)\w+\.(?:com|net|org|gg|io|dev|ru|co|me|ly|app)\b|@|\b\d{1,5}\s+[a-z\d ]{2,35}\s+(?:street|st|road|rd|avenue|ave|drive|dr|lane|ln|court|ct|way|blvd)\b|\b(?:doxx?(?:ing|ed)?|doxbin|home address|phone number|swatt?ing|kill yourself|social security)\b/i.test(x.normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g,'')) || /(?:\+?\d[ .()\-]*){7,}/.test(x.replace(/\b\d{4}-\d{2}-\d{2}\b/g, " "));
const BOARD_BACKGROUND=new Set(['classic','micro-slats','galaxy','dither','dot-field','dot-grid','waves','shape-grid','heatwave']);
const BOARD_CURSOR=new Set(['none','ribbons','splash','crosshair','ghost','target']);
const BOARD_CARD_STYLE=new Set(['plain','glass','shine','glass-shine']);
const BOARD_TEXT_EFFECT=new Set(['none','ascii','type','echo','warp','tech']);
export function postingProfile(value){
 if(value===undefined)return {};
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid posting profile.');
 const p=text(value.pronouns??'',32),bio=text(value.bio??'',180);
 if(p===null||p&&!/^[\p{L}\p{M} ./'’(),_–-]{1,32}$/u.test(p)||p&&badText(p))throw Error('Use up to 32 characters for pronouns, without links.');
 if(bio===null||bio&&badText(bio))throw Error('Use up to 180 characters for your bio, without links or contact details.');
 const avatar=value.avatar?validateAvatar(value.avatar):'';
 return {...(p?{pronouns:p}:{}),...(bio?{bio}:{}),...(avatar?{avatar}:{})};
}
export function sanitizedBoard(b){
 if(!b||!text(b.title,80)||!Array.isArray(b.cards)||!Array.isArray(b.edges)||b.cards.length===0||b.cards.length>50||b.edges.length>140)throw Error('Give the board a title and use 1–50 text cards.');
 const ids=new Set(),cards=b.cards.map(c=>{if(!c||typeof c.id!=='string'||!/^[-\w]{1,60}$/.test(c.id)||ids.has(c.id)||!text(c.title,80)||text(c.date,40)===null||text(c.body,800)===null||!['x','y'].every(k=>Number.isFinite(c[k])&&Math.abs(c[k])<60000))throw Error('A card has an invalid field.');ids.add(c.id);return {id:c.id,title:text(c.title,80),date:text(c.date,40),body:text(c.body,800),x:Math.round(c.x),y:Math.round(c.y),...Object.fromEntries(['textFx','labelFx','noteFx'].filter(k=>BOARD_TEXT_EFFECT.has(c[k])&&c[k]!=='none').map(k=>[k,c[k]])),...(c.media?{media:cleanBoardMedia(c.media)}:{})};});
 if(!b.edges.every(e=>Array.isArray(e)&&e.length===2&&e[0]!==e[1]&&e.every(id=>ids.has(id))))throw Error('The board contains an invalid connection.');
 if([b.title,...cards.flatMap(c=>[c.title,c.date,c.body])].some(badText))throw Error('Public boards cannot include links, contact details, or identifying claims about private people. Remove those details and try again.');
 const theme={};for(const k of ['canvas','card','accent','fxA','fxB'])if(typeof b.theme?.[k]==='string'&&/^#[0-9a-f]{6}$/i.test(b.theme[k]))theme[k]=b.theme[k];
 if(['grid','glow','drift','plain'].includes(b.theme?.effect))theme.effect=b.theme.effect;
 for(const [k,choices] of [['background',BOARD_BACKGROUND],['cursor',BOARD_CURSOR],['cardStyle',BOARD_CARD_STYLE],['titleFx',BOARD_TEXT_EFFECT]])if(choices.has(b.theme?.[k]))theme[k]=b.theme[k];
 if(Number.isFinite(b.theme?.saturation))theme.saturation=Math.max(0,Math.min(200,Math.round(b.theme.saturation)));
 return {title:text(b.title,80),cards,edges:b.edges,...(Object.keys(theme).length?{theme}:{})};
}
const FRONTEND='https://y2kbeatzz-dot.github.io';
const headers={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','access-control-allow-origin':FRONTEND,'access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'Content-Type, X-Threadloom-Acknowledgement, Authorization','content-security-policy':"default-src 'none'; frame-ancestors 'none'"};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...headers,'content-type':'application/json; charset=utf-8'}});
const deny=()=>json({error:'Not found.'},404);
const TOKEN=/^[A-Za-z0-9_-]{43}$/;
const token=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');
async function rateSecret(db){
 let row=await db.prepare("SELECT value FROM settings WHERE key='rate'").first();
 if(!row){await db.prepare("INSERT OR IGNORE INTO settings VALUES('rate',?)").bind(token()).run();row=await db.prepare("SELECT value FROM settings WHERE key='rate'").first();}
 return row.value;
}
function warningFor(board,warning){
 const w=contentWarning(warning||{type:'none',note:''});
 const general='This board was posted by a community member and has not been reviewed. It may contain strong language or sensitive themes.';
 if(w.type!=='none')return {...w,note:general+(w.note?' '+w.note:'')};
 const combined=board.cards.map(c=>c.title+' '+c.body).join(' ');
 if(/\b(?:sexual assault|self.harm|suicide|abuse|violence|abuse survivor)\b/i.test(combined))return {type:'sensitive',note:general+' Automatic check: sensitive themes may be discussed.'};
 return {type:'community',note:general};
}
async function read(req){
 if(req.headers.get('origin')!==FRONTEND||!req.headers.get('content-type')?.startsWith('application/json'))throw Error('Use the form on this website.');
 const bytes=await new Response(new ReadableStream({async start(controller){const reader=req.body?.getReader();if(!reader){controller.close();return;}let len=0;try{while(true){const {done,value}=await reader.read();if(done)break;len+=value.byteLength;if(len>65000){controller.error(Error('Board is too large.'));await reader.cancel();return;}controller.enqueue(value);}controller.close();}catch(err){controller.error(err);}}})).text();
 try{return JSON.parse(bytes);}catch{throw Error('Invalid board data.');}
}
export function createHandler(){return {async fetch(req,env,ctx){
 const path=new URL(req.url).pathname;const method=req.method;
 if(method==='OPTIONS'&&path.startsWith('/api/'))return new Response(null,{status:204,headers});
 if(path==='/health'&&method==='GET')return json({ok:true,publishing:!!env.DB&&env.PUBLIC_OPEN==='true'&&!!env.MODERATOR_KEY});

 if(!path.startsWith('/api/'))return deny();
 if(!path.startsWith('/api/owner/')&&(env.PUBLIC_OPEN!=='true'||!env.MODERATOR_KEY||env.MODERATOR_KEY.length<32))return json({error:'Threadloom is paused.'},503);
 if(!env.DB)return json({error:'The gallery is not connected yet. You can still save drafts and export boards.'},503);
 const db=env.DB;const now=Date.now();
 try{
 if(path==='/api/gallery'&&method==='GET'){const {results}=await db.prepare("SELECT id,title,category,json_extract(body,'$.warning') AS warning_json,json_extract(body,'$.author') AS author FROM boards WHERE status='approved' ORDER BY created DESC LIMIT 60").all();return json({boards:results.map(({warning_json,...r})=>{const warning=warning_json?JSON.parse(warning_json):null;return {...r,title:warning?.type&&warning.type!=='none'?'Board with a content warning':r.title,warning};})});}
 if(path.startsWith('/api/board/')&&method==='GET'){const id=path.slice(11);if(!UUID.test(id))return deny();const row=await db.prepare("SELECT body FROM boards WHERE id=? AND status='approved'").bind(id).first();if(!row)return deny();const board=JSON.parse(row.body);if(board.warning?.type&&req.headers.get('x-threadloom-acknowledgement')!=='view-v1')return json({error:'Confirm the content warning first.',warning:board.warning},428);return json({board});}
 if(path==='/api/submit'&&method==='POST'){
  let form,board;try{form=await read(req);if(form?.consent!==true||form.terms!=='2026-12-v2'||!CATEGORIES.has(form?.category)||form.website)throw Error('Choose a category and confirm that you can share this board.');board=sanitizedBoard(form.board);board.warning=warningFor(board,form.warning);board.author=displayName(form.author);const profile=postingProfile(form.profile);if(Object.keys(profile).length)board.profile=profile;if(!board.author)throw Error('Enter a display name using 3–24 letters, numbers, underscores or hyphens.');}catch(e){return json({error:e.message},400);}
  const day=Math.floor(now/86400000);const ip=req.headers.get('cf-connecting-ip')||'unknown';
  const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode((await rateSecret(db))+'|'+day+'|'+ip));
  const bucket=Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('');
  const expires=(day+1)*86400000;
  const budget=await db.prepare("INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET uses=uses+1 WHERE uses < 5 RETURNING uses").bind(bucket,expires).first();
  if(!budget)return json({error:'Daily submission limit reached. Your draft is still on this device.'},429);
  const id=crypto.randomUUID(),removeKey=token();const create=db.prepare("INSERT INTO boards SELECT ?,?,?,?,'approved',? WHERE (SELECT count(*) FROM boards WHERE status='approved' AND created>?) < 200") .bind(id,board.title,form.category,JSON.stringify(board),now,now-14*86400000);
  const ownershipWrite=db.prepare("INSERT INTO ownership SELECT ?,'board',? WHERE EXISTS(SELECT 1 FROM boards WHERE id=?)").bind(id,await digest(removeKey),id);
  const [res]=await db.batch([create,ownershipWrite]);
  if(!res.meta.changes)return json({error:'The gallery has reached its posting limit. Save your draft and try later.'},429);
  ctx?.waitUntil?.(db.batch([db.prepare("DELETE FROM limits WHERE expires < ?").bind(now),db.prepare("DELETE FROM boards WHERE status!='approved' AND created < ?").bind(now-14*86400000)]).catch(()=>{}));
  return json({id,status:'published',removeKey},201);
 }
 if(path.startsWith('/api/comments/')){
  const parent=path.slice('/api/comments/'.length);
  if(!UUID.test(parent)||!await db.prepare("SELECT id FROM boards WHERE id=? AND status='approved'").bind(parent).first())return deny();
  if(req.headers.get('x-threadloom-acknowledgement')!=='view-v1')return json({error:'Acknowledge the board warning first.'},428);
  if(method==='GET')return json({comments:(await db.prepare('SELECT id,body,created,author FROM comments WHERE board_id=? ORDER BY created DESC LIMIT 60').bind(parent).all()).results});
  if(method==='POST'){
   let form;try{form=await read(req);}catch(e){return json({error:e.message},400);}
   const body=text(form?.body,400),author=displayName(form?.author);
   if(!body||!author||form.terms!=='2026-12-v2'||badText(body))return json({error:'Use 1–400 characters without links, contact details or targeted abuse.'},400);
   const day=Math.floor(now/86400000),ip=req.headers.get('cf-connecting-ip')||'unknown';
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode((await rateSecret(db))+'|comment|'+day+'|'+ip));
   const key=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
   const budget=await db.prepare("INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET uses=uses+1 WHERE uses<12 RETURNING uses").bind(key,(day+1)*86400000).first();
   if(!budget)return json({error:'Daily comment limit reached.'},429);
   const id=crypto.randomUUID(),removeKey=token();
   const create=db.prepare('INSERT INTO comments (id,board_id,body,created,author) SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM comments WHERE board_id=?) < 300') .bind(id,parent,body,now,author,parent);
   const ownershipWrite=db.prepare("INSERT INTO ownership SELECT ?,'comment',? WHERE EXISTS(SELECT 1 FROM comments WHERE id=?)").bind(id,await digest(removeKey),id);
   const [saved]=await db.batch([create,ownershipWrite]);
   if(!saved.meta.changes)return json({error:'This board has reached its comment limit.'},429);
   ctx?.waitUntil?.(db.prepare("DELETE FROM limits WHERE expires < ?").bind(now).run().catch(()=>{}));
   return json({id,body,author,created:now,removeKey},201);
  }return deny();
 }
 if(path==='/api/report'&&method==='POST'){
  let r;try{r=await read(req);}catch(e){return json({error:e.message},400);}
  const kind=r?.kind,target=r?.id,reason=r?.reason;
  if(!['board','comment'].includes(kind)||!UUID.test(target||'')||!['private-information','harassment','threat','illegal','spam','other'].includes(reason))return json({error:'Choose a reason for this report.'},400);
  const item=kind==='board'
   ?await db.prepare("SELECT id FROM boards WHERE id=? AND status='approved'").bind(target).first()
   :await db.prepare("SELECT comments.id FROM comments JOIN boards ON boards.id=comments.board_id WHERE comments.id=? AND boards.status='approved'").bind(target).first();
  if(!item)return deny();
  const day=Math.floor(now/86400000),ip=req.headers.get('cf-connecting-ip')||'unknown',secret=await rateSecret(db);
  const fp=await digest(secret+'|report|'+day+'|'+ip),bucket=await digest(secret+'|report-rate|'+day+'|'+ip);
  const budget=await db.prepare("INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET uses=uses+1 WHERE uses < 12 RETURNING uses").bind(bucket,(day+1)*86400000).first();
  if(!budget)return json({error:'Daily report limit reached.'},429);
  await db.prepare("INSERT OR IGNORE INTO reports VALUES(?,?,?,?,?,'open',?)").bind(crypto.randomUUID(),kind,target,reason,fp,now).run();
  return json({ok:true},201);
 }
 if(path.startsWith('/api/owner/')){
  const secret=env.MODERATOR_KEY, raw=req.headers.get('authorization')||'';
  if(!secret||secret.length<32||!raw.startsWith('Bearer ')||raw.length>256)return deny();
  const hash=await digest(raw.slice(7)),master=await digest(secret);
  let match=0;for(let i=0;i<master.length;i++)match|=hash.charCodeAt(i)^master.charCodeAt(i);
  const isOwner=match===0;
  const staff=isOwner?{id:'owner'}:await db.prepare("SELECT id FROM staff WHERE digest=? AND active=1").bind(hash).first();
  if(!staff)return deny();
  if(path==='/api/owner/queue'&&method==='GET'){
   const {results}=await db.prepare("SELECT r.id,r.kind,r.reason,r.target,r.created,CASE WHEN r.kind='board' THEN b.body ELSE c.body END AS content FROM reports r LEFT JOIN boards b ON r.kind='board' AND b.id=r.target AND b.status='approved' LEFT JOIN comments c ON r.kind='comment' AND c.id=r.target WHERE r.state='open' ORDER BY r.created DESC LIMIT 75").all();
   const items=results.map(({content,...row})=>{if(row.kind!=='board'||!content)return {...row,excerpt:content?.slice(0,400)||''};let x;try{x=JSON.parse(content);}catch{}return {...row,excerpt:x?[x.title,...(x.cards||[]).slice(0,50).map(c=>c.title+'\n'+c.body)].join('\n\n').slice(0,41000):''};});
   return json({reports:items,owner:isOwner,paused:env.PUBLIC_OPEN!=='true'});
  }
  if(path==='/api/owner/staff'&&method==='GET'&&isOwner){
   const {results}=await db.prepare("SELECT id,name,active,created FROM staff ORDER BY created DESC LIMIT 50").all();return json({staff:results});
  }
  if(method!=='POST')return deny();
  let r;try{r=await read(req);}catch(err){return json({error:err.message},400);}
  const log=(action,target)=>db.prepare("INSERT INTO actions VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),staff.id,action,target,now);
  if(path==='/api/owner/staff'&&isOwner){
   const name=text(r?.name,40);
   if(r?.action==='create'&&name&&!badText(name)){
    const id=crypto.randomUUID(),key=token();
    const [created]=await db.batch([db.prepare("INSERT INTO staff SELECT ?,?,?,1,? WHERE (SELECT count(*) FROM staff WHERE active=1)<20").bind(id,name,await digest(key),now),log('staff_invite',id)]);
    if(!created.meta.changes)return json({error:'Moderator limit reached.'},429);
    return json({id,key},201);
   }
   if(r?.action==='revoke'&&UUID.test(r.id||'')){await db.batch([db.prepare("UPDATE staff SET active=0 WHERE id=?").bind(r.id),log('staff_revoke',r.id)]);return json({ok:true});}
   return json({error:'Enter a moderator name or choose a key to revoke.'},400);
  }
  if(path==='/api/owner/resolve'){
   if(!UUID.test(r?.id||'')||!['remove','dismiss'].includes(r?.action))return deny();
   const report=await db.prepare("SELECT kind,target FROM reports WHERE id=? AND state='open'").bind(r.id).first();
   if(!report)return deny();
   if(r.action==='dismiss'){await db.batch([db.prepare("UPDATE reports SET state='dismissed' WHERE id=? AND state='open'").bind(r.id),log('dismiss',report.target)]);return json({ok:true});}
   const target=report.target;
   const drop=report.kind==='board'?[
    db.prepare("DELETE FROM ownership WHERE id IN (SELECT id FROM comments WHERE board_id=?)").bind(target),
    db.prepare("UPDATE reports SET state='removed' WHERE kind='comment' AND target IN (SELECT id FROM comments WHERE board_id=?) AND state='open'").bind(target),
    db.prepare("DELETE FROM comments WHERE board_id=?").bind(target),
    db.prepare("UPDATE boards SET status='rejected',title='',body='{}' WHERE id=?").bind(target)
   ]:[db.prepare("DELETE FROM comments WHERE id=?").bind(target)];
   await db.batch([...drop,db.prepare("DELETE FROM ownership WHERE id=?").bind(target),db.prepare("UPDATE reports SET state='removed' WHERE kind=? AND target=? AND state='open'").bind(report.kind,target),log('remove',target)]);
   return json({ok:true});
  }
  return deny();
 }
 if(path==='/api/remove-own'&&method==='POST'){
  let r;try{r=await read(req);}catch(e){return json({error:e.message},400);}
  if(!UUID.test(r?.id||'')||!TOKEN.test(r?.key||''))return deny();
  const hash=await digest(r.key);
  const match=await db.prepare("SELECT kind FROM ownership WHERE id=? AND digest=?").bind(r.id,hash).first();
  if(!match)return deny();
  const remove=match.kind==='board'
   ?db.prepare("UPDATE boards SET status='rejected',body='{}',title='' WHERE id=? AND status='approved' AND EXISTS(SELECT 1 FROM ownership WHERE id=? AND digest=?)")
   :db.prepare("DELETE FROM comments WHERE id=? AND EXISTS(SELECT 1 FROM ownership WHERE id=? AND digest=?)");
  const done=db.prepare("DELETE FROM ownership WHERE id=? AND digest=?").bind(r.id,hash);
  const [removed]=await db.batch([remove.bind(r.id,r.id,hash),done]);
  return removed.meta.changes?json({ok:true}):deny();
 }
 return deny();
 }catch{return json({error:'Storage is unavailable right now. Your local draft is unchanged.'},503);}
}};}


