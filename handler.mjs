const WARNING_TYPES=new Set(['none','language','violence','sensitive','other']);
export function contentWarning(w){
 if(!w||!WARNING_TYPES.has(w.type))throw Error('Select a content warning or choose None needed.');
 const note=w.type==='none'?'':text(w.note,160);
 if(note===null||w.type==='other'&&!note||note&&badText(note))throw Error('Use a brief content note without identifying information.');
 return {type:w.type,note};
}
const CATEGORIES=new Set(['Research','Planning','Creative','Learning']);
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
const headers={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','permissions-policy':'camera=(), microphone=(), geolocation=()','content-security-policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'"};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...headers,'content-type':'application/json; charset=utf-8'}});
const deny=()=>json({error:'Not found.'},404);
function mod(req,env){return !!env.MODERATOR_EMAIL&&!!req.headers.get('oai-authenticated-user-id')&&req.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.MODERATOR_EMAIL.toLowerCase();}
async function read(req){
 if(req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/json'))throw Error('Use the form on this website.');
 const bytes=await new Response(new ReadableStream({async start(controller){const reader=req.body?.getReader();if(!reader){controller.close();return;}let len=0;try{while(true){const {done,value}=await reader.read();if(done)break;len+=value.byteLength;if(len>65000){controller.error(Error('Board is too large.'));await reader.cancel();return;}controller.enqueue(value);}controller.close();}catch(err){controller.error(err);}}})).text();
 try{return JSON.parse(bytes);}catch{throw Error('Invalid board data.');}
}
export function createHandler(html,js){return {async fetch(req,env,ctx){
 const path=new URL(req.url).pathname;const method=req.method;
 if(method==='GET'&&(path==='/'||path==='/app.js'))return new Response(path==='/'?html:js,{headers:{...headers,'content-type':path==='/'?'text/html; charset=utf-8':'application/javascript; charset=utf-8'}});
 if(path==='/health'&&method==='GET')return json({ok:true,publishing:!!env.DB&&!!env.MODERATOR_EMAIL&&!!env.RATE_KEY});
 if(path==='/api/viewer'&&method==='GET')return json({moderator:mod(req,env)});
 if(!path.startsWith('/api/'))return deny();
 if(!env.DB)return json({error:'The gallery is not connected yet. You can still save drafts and export boards.'},503);
 const db=env.DB;const now=Date.now();
 try{
 if(path==='/api/gallery'&&method==='GET'){const {results}=await db.prepare("SELECT id,title,category,json_extract(body,'$.warning') AS warning_json FROM boards WHERE status='approved' ORDER BY created DESC LIMIT 60").all();return json({boards:results.map(({warning_json,...r})=>{const warning=warning_json?JSON.parse(warning_json):null;return {...r,title:warning?.type&&warning.type!=='none'?'Board with a content warning':r.title,warning};})});}
 if(path.startsWith('/api/board/')&&method==='GET'){const id=path.slice(11);if(!UUID.test(id))return deny();const row=await db.prepare("SELECT body FROM boards WHERE id=? AND status='approved'").bind(id).first();if(!row)return deny();const board=JSON.parse(row.body);if(board.warning?.type&&board.warning.type!=='none'&&req.headers.get('x-threadloom-acknowledgement')!=='view-v1')return json({error:'Confirm the content warning first.',warning:board.warning},428);return json({board});}
 if(path==='/api/submit'&&method==='POST'){
  if(!env.MODERATOR_EMAIL||!env.RATE_KEY)return json({error:'Submissions are not open yet.'},503);
  let form,board;try{form=await read(req);if(form?.consent!==true||form.terms!=='2026-12-v2'||!CATEGORIES.has(form?.category)||form.website)throw Error('Choose a category and confirm that you can share this board.');board=sanitizedBoard(form.board);board.warning=contentWarning(form.warning);}catch(e){return json({error:e.message},400);}
  const day=Math.floor(now/86400000);const ip=req.headers.get('cf-connecting-ip')||'unknown';
  const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.RATE_KEY+'|'+day+'|'+ip));
  const bucket=Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('');
  const expires=(day+1)*86400000;
  const budget=await db.prepare("INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET uses=uses+1 WHERE uses < 5 RETURNING uses").bind(bucket,expires).first();
  if(!budget)return json({error:'Daily submission limit reached. Your draft is still on this device.'},429);
  const id=crypto.randomUUID();const res=await db.prepare("INSERT INTO boards SELECT ?,?,?,?,'pending',? WHERE (SELECT count(*) FROM boards WHERE status='pending' AND created>?) < 200").bind(id,board.title,form.category,JSON.stringify(board),now,now-14*86400000).run();
  if(!res.meta.changes)return json({error:'The review queue is full. Save your draft and try later.'},429);
  ctx?.waitUntil?.(db.batch([db.prepare("DELETE FROM limits WHERE expires < ?").bind(now),db.prepare("DELETE FROM boards WHERE status!='approved' AND created < ?").bind(now-14*86400000)]).catch(()=>{}));
  return json({id,status:'pending'},201);
 }
 if(path==='/api/review'&&(method==='GET'||method==='POST')){
  if(!mod(req,env))return deny();
  if(method==='GET'){const {results}=await db.prepare("SELECT id,title,category,status,body FROM boards WHERE status='approved' OR (status='pending' AND created>?) ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, created DESC LIMIT 100").bind(now-14*86400000).all();return json({boards:results.map(({body,...row})=>({...row,board:JSON.parse(body)}))});}
  let form;try{form=await read(req);}catch(e){return json({error:e.message},400);}
  const next={approve:'approved',reject:'rejected',remove:'rejected'}[form?.action];
  if(!next||!UUID.test(form?.id||''))return json({error:'Invalid review action.'},400);
  const expected=form.action==='remove'?'approved':'pending';const result=await db.prepare("UPDATE boards SET status=? WHERE id=? AND status=?").bind(next,form.id,expected).run();
  return result.meta.changes?json({ok:true}):deny();
 }
 return deny();
 }catch{return json({error:'Storage is unavailable right now. Your local draft is unchanged.'},503);}
}};}
