import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHandler,sanitizedBoard,contentWarning} from './handler.mjs';
const openGallery={PUBLIC_OPEN:'true',MODERATOR_KEY:'fixture-only-owner-key-01234567890123456789'};
const b={title:'Release plan',cards:[{id:'one',title:'Draft',date:'2026-12-09',body:'Write the outline.',x:5,y:6}],edges:[]};
test('allows ordinary dated text cards',()=>assert.deepEqual(sanitizedBoard(b),b));
test('filters common private info, URLs and contact data',()=>{for(const v of ['name@example.com','call 555-012-3950','42 Green Street','https://example.com','doxbin'])assert.throws(()=>sanitizedBoard({...b,title:v}));});
test('does not publish extra metadata',()=>assert.equal(sanitizedBoard({...b,hidden:'secret'}).hidden,undefined));
test('fails closed if storage or moderator is not configured',async()=>{const h=createHandler('test','');const a=await h.fetch(new Request('https://localhost/health'),{}),q=await h.fetch(new Request('https://localhost/api/submit',{method:'POST'}),{});assert.equal((await a.json()).publishing,false);assert.equal(q.status,503);});
test('anonymous users cannot see review queue',async()=>{const h=createHandler('test','');const r=await h.fetch(new Request('https://localhost/api/review'),{...openGallery,DB:{}});assert.equal(r.status,404);});
test('pending boards never load in public API',async()=>{let statement='';const DB={prepare(q){statement=q;return {bind(){return {first:async()=>null}}}}};const h=createHandler('test','');const r=await h.fetch(new Request('https://localhost/api/board/19e4fc52-d3c4-42a7-8f5a-50b7190da3d9'),{...openGallery,DB});assert.equal(r.status,404);assert.match(statement,/status='approved'/);});

test('retains validated per-board colors only',()=>assert.deepEqual(sanitizedBoard({...b,theme:{canvas:'#224455',card:'style()',accent:'#AABBCC',other:'#AABBCC'}}).theme,{canvas:'#224455',accent:'#AABBCC'}));

test('requires an author warning or explicitly none',()=>{assert.throws(()=>contentWarning(null));assert.throws(()=>contentWarning({type:'other',note:''}));assert.deepEqual(contentWarning({type:'none',note:''}),{type:'none',note:''});});
test('never returns a warned board body before acknowledgement',async()=>{const row={body:JSON.stringify({...b,warning:{type:'sensitive',note:'Themes of grief'}})};const DB={prepare(){return {bind(){return {first:async()=>row}}}}};const h=createHandler('test','');const url='https://localhost/api/board/19e4fc52-d3c4-42a7-8f5a-50b7190da3d9';const first=await h.fetch(new Request(url),{...openGallery,DB});assert.equal(first.status,428);assert.equal((await first.json()).board,undefined);const second=await h.fetch(new Request(url,{headers:{'X-Threadloom-Acknowledgement':'view-v1'}}),{...openGallery,DB});assert.equal(second.status,200);});
