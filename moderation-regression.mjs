import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';import {createHandler} from './handler.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync('schema.sql','utf8'));
function wrap(q,p=[]){const k=sql.prepare(q);return {bind(...a){return wrap(q,a)},async first(){return k.get(...p)},async all(){return {results:k.all(...p)}},async run(){return {meta:k.run(...p)}}};}
const DB={prepare:wrap,async batch(a){sql.exec('BEGIN');try{const out=[];for(const stmt of a)out.push(await stmt.run());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
const origin='https://y2kbeatzz-dot.github.io',owner='synthetic-fixture-owner-key-longer-than-32';
const env={DB,MODERATOR_KEY:owner,PUBLIC_OPEN:'false'},h=createHandler();
const api=(path,{body,key,ack=false,source=origin,state=env,cookie}={})=>h.fetch(new Request('https://synthetic.test/api/'+path,{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,headers:{origin:source,'content-type':'application/json',...(key?{authorization:'Bearer '+key}:{}),...(ack?{'x-threadloom-acknowledgement':'view-v1'}:{}),...(cookie?{cookie}:{})}}),state);
const want=async(path,expected,args)=>{const r=await api(path,args);assert.equal(r.status,expected,path+' '+await r.clone().text());assert.equal(r.headers.get('cache-control'),'no-store');return r.json();};
for(const path of ['gallery','comments/abc'])await want(path,503);
await want('submit',503,{body:{}});await want('report',503,{body:{}});
await want('owner/queue',404);await want('owner/queue',404,{key:'wrong'});
await want('owner/queue',404,{cookie:'threadloom_terms=2026-12-v2'});
assert.equal((await want('owner/queue',200,{key:owner})).paused,true);
const m=await want('owner/staff',201,{key:owner,body:{action:'create',name:'Test reviewer'}});assert.match(m.key,/^[A-Za-z0-9_-]{43}$/);
const users=await want('owner/staff',200,{key:owner});assert.equal(users.staff[0].key,undefined);
assert.equal(sql.prepare('SELECT digest FROM staff').get().digest.length,64);
await want('owner/staff',404,{key:m.key});await want('owner/staff',404,{key:m.key,body:{action:'create',name:'Other'}});
await want('owner/resolve',400,{key:m.key,source:'https://another.test',body:{id:'x',action:'remove'}});
const open={...env,PUBLIC_OPEN:'true'};
await want('gallery',503,{state:{DB,PUBLIC_OPEN:'true'}});
const b={title:'Test board',cards:[{id:'a',title:'Plan',date:'2026-12-09',body:'Use test data.',x:0,y:0}],edges:[]},terms='2026-12-v2',author='test_user';
const post=await want('submit',201,{state:open,body:{board:b,category:'Planning',terms,consent:true,author}});
await want('board/'+post.id,428,{state:open});
const c=await want('comments/'+post.id,201,{state:open,ack:true,body:{terms,author,body:'Test comment'}});
for(let i=0;i<2;i++)await want('report',201,{state:open,body:{id:c.id,kind:'comment',reason:'spam'}});
await want('report',201,{state:open,body:{id:post.id,kind:'board',reason:'other'}});
const q=await want('owner/queue',200,{key:m.key});assert.equal(q.reports.length,2);assert.equal(q.reports[0].fingerprint,undefined);
const cr=q.reports.find(q=>q.kind==='comment'),br=q.reports.find(q=>q.kind==='board');
await want('owner/resolve',404,{key:post.removeKey,body:{id:br.id,action:'remove'}});
await want('owner/resolve',200,{key:m.key,body:{id:cr.id,action:'remove'}});
assert.equal((await want('comments/'+post.id,200,{state:open,ack:true})).comments.length,0);
await want('owner/staff',200,{key:owner,body:{action:'revoke',id:m.id}});
await want('owner/queue',404,{key:m.key});
await want('owner/resolve',404,{key:m.key,body:{id:br.id,action:'remove'}});
await want('owner/resolve',200,{key:owner,body:{id:br.id,action:'remove'}});
await want('board/'+post.id,404,{state:open,ack:true});
assert.ok(sql.prepare('SELECT count(*) n FROM actions').get().n>=4);
for(const file of ['moderation.js','app.js']){const source=readFileSync(file,'utf8');assert.ok(!source.includes(owner)&&!source.includes(m.key));}
assert.doesNotMatch(readFileSync('moderation.js','utf8'),/localStorage|sessionStorage|document\.cookie/);

for(const path of ['owner','host','manage','owner/unknown','owner/queue?role=owner','owner/staff?role=host','owner/resolve?run=remove'])await want(path,path.startsWith('owner/')?404:503);
for(const path of ['owner/queue','owner/staff','owner/resolve'])await want(path,404,{body:{role:'owner',action:'remove',id:br.id}});
for(const path of ['owner/queue','owner/staff','owner/resolve'])await want(path,404,{state:open,cookie:'threadloom_terms=2026-12-v2'});
await want('owner/queue',404,{state:open,key:m.key,cookie:'threadloom_terms=2026-12-v2'});

console.log('Passed pause, guest denial, visitor cookie isolation, role separation, key revocation, origin checks, report deduplication, removals, audit log and client-secret checks.');