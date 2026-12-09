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
export function sanitizedBoard(b){
 if(!b||!text(b.title,80)||!Array.isArray(b.cards)||!Array.isArray(b.edges)||b.cards.length===0||b.cards.length>50||b.edges.length>140)throw Error('Give the board a title and use 1–50 text cards.');
 const ids=new Set(),cards=b.cards.map(c=>{if(!c||typeof c.id!=='string'||!/^[-\w]{1,60}$/.test(c.id)||ids.has(c.id)||!text(c.title,80)||text(c.date,40)===null||text(c.body,800)===null||!['x','y'].every(k=>Number.isFinite(c[k])&&Math.abs(c[k])<60000))throw Error('A card has an invalid field.');ids.add(c.id);return {id:c.id,title:text(c.title,80),date:text(c.date,40),body:text(c.body,800),x:Math.round(c.x),y:Math.round(c.y)};});
 if(!b.edges.every(e=>Array.isArray(e)&&e.length===2&&e[0]!==e[1]&&e.every(id=>ids.has(id))))throw Error('The board contains an invalid connection.');
 if([b.title,...cards.flatMap(c=>[c.title,c.date,c.body])].some(badText))throw Error('Public boards cannot include links, contact details, or identifying claims about private people. Remove those details and try again.');
 const theme={};for(const k of ['canvas','card','accent'])if(typeof b.theme?.[k]==='string'&&/^#[0-9a-f]{6}$/i.test(b.theme[k]))theme[k]=b.theme[k];
 if(['grid','glow','drift','plain'].includes(b.theme?.effect))theme.effect=b.theme.effect;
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
 if(path==='/health'&&method==='GET')return json({ok:true,publishing:!!env.DB});

 if(!path.startsWith('/api/'))return deny();
 if(env.PUBLIC_OPEN!=='true')return json({error:'Threadloom is paused.'},503);
 if(!env.DB)return json({error:'The gallery is not connected yet. You can still save drafts and export boards.'},503);
 const db=env.DB;const now=Date.now();
 try{
 if(path==='/api/gallery'&&method==='GET'){const {results}=await db.prepare("SELECT id,title,category,json_extract(body,'$.warning') AS warning_json,json_extract(body,'$.author') AS author FROM boards WHERE status='approved' ORDER BY created DESC LIMIT 60").all();return json({boards:results.map(({warning_json,...r})=>{const warning=warning_json?JSON.parse(warning_json):null;return {...r,title:warning?.type&&warning.type!=='none'?'Board with a content warning':r.title,warning};})});}
 if(path.startsWith('/api/board/')&&method==='GET'){const id=path.slice(11);if(!UUID.test(id))return deny();const row=await db.prepare("SELECT body FROM boards WHERE id=? AND status='approved'").bind(id).first();if(!row)return deny();const board=JSON.parse(row.body);if(board.warning?.type&&req.headers.get('x-threadloom-acknowledgement')!=='view-v1')return json({error:'Confirm the content warning first.',warning:board.warning},428);return json({board});}
 if(path==='/api/submit'&&method==='POST'){
  let form,board;try{form=await read(req);if(form?.consent!==true||form.terms!=='2026-12-v2'||!CATEGORIES.has(form?.category)||form.website)throw Error('Choose a category and confirm that you can share this board.');board=sanitizedBoard(form.board);board.warning=warningFor(board,form.warning);board.author=displayName(form.author);if(!board.author)throw Error('Enter a display name using 3–24 letters, numbers, underscores or hyphens.');}catch(e){return json({error:e.message},400);}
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
