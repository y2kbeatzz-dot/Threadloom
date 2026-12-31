import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(!/^\/(?:[\w.-]+)?$/.test(path)||path.includes('..'))return res.writeHead(404).end();
 const file=path==='/'?'index.html':path.slice(1);
 try{const data=await readFile('_site/'+file);res.writeHead(200,{'content-type':({html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'})[file.split('.').at(-1)]||'application/octet-stream'}).end(data);}
 catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const id='19e4fc52-d3c4-42a7-8f5a-50b7190da3d9',locked='29e4fc52-d3c4-42a7-8f5a-50b7190da3d9';
const board={title:'Test creative board',author:'SampleCreator',cards:[1,2,3].map(i=>({id:'a'+i,title:'Step '+i,body:'Example note '+i,date:'Card '+i,x:i*300,y:30})),edges:[]};
const warning={type:'sensitive',note:'Synthetic content warning.'};
let browser;
try{
 for(const [width,height,reduced] of [[390,844,true],[1280,900,false]]){
   browser=await chromium.launch({headless:true,...(process.env.THREADLOOM_CHROMIUM?{executablePath:process.env.THREADLOOM_CHROMIUM}:{})});
   const page=await browser.newPage({viewport:{width,height},reducedMotion:reduced?'reduce':'no-preference',hasTouch:width<500});
   page.setDefaultTimeout(12000);
   console.log('Checking '+width+'px social shell');
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   let reads=0,lockedReads=0,likes=0,reposts=0;const standard={type:'community',note:'Standard viewing notice.'};
   await page.route('https://threadloom-gallery.crystal999bots.workers.dev/**',async route=>{
     const req=route.request(),path=new URL(req.url()).pathname;let data={ok:true};
     if(path==='/api/gallery')data={boards:[{id,title:board.title,author:board.author,category:'Creative',warning:standard},{id:locked,title:'Board with a content warning',category:'Research',warning}]};
     if(path==='/api/reposts')data={reposts:[]};
     if(path==='/api/board/'+id){reads++;assert.equal(req.headers()['x-threadloom-acknowledgement'],'view-v1','standard notice must still be acknowledged');data={board:{...board,warning:standard}};}
     if(path==='/api/board/'+locked){
       lockedReads++;
       if(!req.headers()['x-threadloom-acknowledgement'])return route.fulfill({status:428,contentType:'application/json',body:JSON.stringify({warning,error:'Confirm warning'})});
       data={board:{...board,title:'Secret synthetic title',warning}};
     }
     if(path.startsWith('/api/comments/'))data={comments:[{author:'ExampleUser',body:'Synthetic reply',id:'comment-1',created:Date.now()}]};
     if(path.startsWith('/api/engagement/')){const action=req.postDataJSON()?.action;if(action==='like')likes=1;if(action==='unlike')likes=0;if(action==='repost')reposts=1;if(action==='remove-repost')reposts=0;data={views:2,likes,reposts,liked:!!likes,reposted:!!reposts};}
     await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
   });
   await page.goto(url);await page.locator('#enterSite').click();await page.locator('#threadloomReleaseCard button').click();
   await page.locator('.social-post').first().waitFor();assert.equal(await page.locator('#public').isVisible(),true);
   assert.equal(await page.locator('#gallery .social-post').count(),4);
   assert.equal(reads,0);assert.equal(lockedReads,0);assert.equal(await page.getByText('Secret synthetic title').count(),0);
   const card=page.locator('.social-post[data-board-key="'+id+'"]');
   assert.equal(await card.getByRole('heading',{name:board.title}).count(),1,'standard notice must not mask a public title');
   assert.equal(await page.locator('#galleryTab .tl-icon,#exploreTab .tl-icon,#editTab .tl-icon,#savedTab .tl-icon,#collectionTab .tl-icon').count(),5);
   assert.equal(await lockedPostCount(),1);
   async function lockedPostCount(){return page.locator('.social-post[data-board-key="'+locked+'"] .cover-lock .tl-icon').count();}
   await page.locator('#feedSearch').fill('creative');assert.equal(await page.locator('.social-post').count(),2);
   await page.locator('#feedSearch').fill('test creative');assert.equal(await page.locator('.social-post').count(),1);
   await page.locator('#feedSearch').fill('');
   await page.locator('#feedLayout').click();assert.equal(await page.locator('#gallery').evaluate(n=>n.classList.contains('is-grid')),true);
   await page.locator('#feedLayout').click();
   if(process.env.THREADLOOM_SCREENSHOT)await page.screenshot({path:'/tmp/threadloom-social-feed-'+width+'.png',fullPage:false});
   await card.getByRole('button',{name:'Save',exact:true}).click();
   await page.locator('#savedTab').click();await page.locator('#gallery .social-post').waitFor();assert.equal(await page.locator('.social-post').count(),1);
   await page.locator('#galleryTab').click();await page.waitForFunction(()=>document.querySelectorAll('.social-post').length===4);
   // Long press a cover; explicit menu has the same actions and doesn't fetch gated content.
   const lockedPost=page.locator('.social-post[data-board-key="'+locked+'"]');
   const cover=lockedPost.locator('.board-cover');
   // Center in the viewport to avoid the fixed mobile nav and sticky header.
   await cover.evaluate(node=>node.scrollIntoView({block:'center',inline:'center',behavior:'instant'}));
   await page.waitForFunction(key=>{
     const node=document.querySelector('[data-board-key="'+key+'"] .board-cover');if(!node)return false;
     const r=node.getBoundingClientRect();return node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   },locked);
   const bounds=await cover.boundingBox(),x=bounds.x+bounds.width/2,y=bounds.y+bounds.height/2;
   // Use a real touch pointer on mobile and mouse on desktop, and release only
   // once the hold opens the actions. This verifies the gesture itself.
   if(width<500){
     const cdp=await page.context().newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     await page.locator('#quickSheet').waitFor();await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
   }else{
     await page.mouse.move(x,y);await page.mouse.down();await page.locator('#quickSheet').waitFor();await page.mouse.up();
   }
   assert.equal(lockedReads,0);
   await page.locator('#quickActions').getByRole('button',{name:'View board'}).click();
   await page.locator('#warningDialog').waitFor();assert.equal(lockedReads,0);await page.locator('#cancelWarning').click();
   await page.locator('#boardTrails .trail-thought').click();await page.locator('#thoughtText').fill('My private thought');
   await page.getByRole('button',{name:'Save thought'}).click();assert.match(await page.locator('#boardTrails .trail-thought').innerText(),/My private thought/);assert.equal(await page.locator('#boardTrails .trail-thought .tl-icon').getAttribute('data-icon'),'note');
   await card.getByRole('button',{name:'Read comments for '+board.title}).click();await page.locator('#warningDialog').waitFor();assert.equal(reads,0);await page.locator('#acceptWarning').check();await page.locator('#warningForm button[type=submit],#warningForm button:not([type])').first().click();await page.locator('#communityActions').waitFor();await page.locator('#commentsSheet').waitFor();await page.getByRole('button',{name:'Close comments'}).click();await page.locator('#detail > #commentsPane').waitFor();
   assert.equal(reads,1);
   await page.locator('#readerSegments button').nth(2).click();await page.waitForFunction(()=>document.querySelector('#readerPosition').textContent==='Card 3 of 3');
   await page.locator('#readerFocus').click();await page.locator('#readerFocusSheet').waitFor();
   assert.equal(await page.locator('#focusReaderSlot #boardReader').count(),1);
   assert.equal(await page.locator('#focusRepost').isVisible(),true);assert.equal(await page.locator('#focusSave').isVisible(),true);assert.equal(await page.locator('#focusShare').isVisible(),true);
   await page.locator('#focusLike').click();await page.waitForFunction(()=>document.querySelector('#likeBoard').getAttribute('aria-pressed')==='true');
   await page.locator('#focusRepost').click();await page.locator('#repostDialog').waitFor();await page.locator('#repostAuthor').fill('TestCreator');await page.locator('#repostForm button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('#focusRepost').getAttribute('aria-pressed')==='true');
   await page.locator('#focusRepost').click();await page.waitForFunction(()=>document.querySelector('#focusRepost').getAttribute('aria-pressed')==='false');
   await page.locator('#focusComments').click();await page.locator('#commentsSheet').waitFor();
   assert.equal(await page.locator('#commentsSlot #commentsPane').count(),1);
   await page.getByText('Synthetic reply').waitFor();
   await page.locator('#commentBody').fill('Draft reply');
   await page.locator('#commentsHandle').click();assert.equal(await page.locator('#commentsHandle').getAttribute('aria-expanded'),'true');
   await page.locator('#commentsHandle').click();assert.equal(await page.locator('#commentsHandle').getAttribute('aria-expanded'),'false');
   // Drag the handle upward; draft text must survive moving the sheet.
   await page.locator('#commentsSheet').evaluate(async node=>{await Promise.all(node.getAnimations().map(a=>a.finished.catch(()=>{})));});
   await page.locator('#commentsHandle').click({trial:true});
   const h=await page.locator('#commentsHandle').boundingBox();await page.mouse.move(h.x+h.width/2,h.y+h.height/2);await page.mouse.down();await page.mouse.move(h.x+h.width/2,h.y+h.height/2-110,{steps:5});await page.mouse.up();
   await page.waitForFunction(()=>document.querySelector('#commentsHandle').getAttribute('aria-expanded')==='true');assert.equal(await page.locator('#commentBody').inputValue(),'Draft reply');
   await page.getByRole('button',{name:'Close comments'}).click();await page.getByRole('button',{name:'Exit focus view'}).click();
   await page.locator('#detailPreview #boardReader').waitFor();await page.locator('#detail > #commentsPane').waitFor();assert.equal(await page.locator('#commentBody').inputValue(),'Draft reply');
   if(process.env.THREADLOOM_SCREENSHOT)await page.screenshot({path:'/tmp/threadloom-social-reader-'+width+'.png',fullPage:false});
   await page.locator('#collectionTab').click();await page.locator('#postingProfile').click();await page.locator('#profileName').fill('TestCreator');await page.locator('#profileBio').fill('A local profile.');await page.locator('#profileSave').click();
   assert.equal(await page.locator('#profileHeroName').innerText(),'TestCreator');assert.equal(await page.locator('#profileSavedCount').innerText(),'1');
   await page.locator('#profileCardBtn').click();await page.locator('#profileFlip').click();assert.equal(await page.locator('#profileFlip').getAttribute('aria-pressed'),'true');
   await page.getByRole('button',{name:'Close profile card'}).click();
   await page.locator('#profileActivityTab').click();assert.equal(await page.locator('#ownPosts').isVisible(),true);await page.locator('#profileBoardsTab').click();
   if(process.env.THREADLOOM_SCREENSHOT)await page.screenshot({path:'/tmp/threadloom-social-profile-'+width+'.png',fullPage:false});
   await page.locator('#editTab').click();assert.equal(await page.locator('#editor').isVisible(),true);
   for(const name of ['add','theme','bookmark','post','in','out','fresh','connect','fit']){const b=page.locator('#'+name);assert.equal(await b.isVisible(),true,name+' is visible');assert.equal(await b.locator('svg.tl-icon').count(),1,name+' has icon');}
   await page.locator('#quickTheme').selectOption('ocean');assert.equal(await page.locator('#canvas').evaluate(n=>n.style.getPropertyValue('--canvas')),'#101a29');
   await page.locator('#workspaceEffects summary').click();await page.locator('#fxDock button').first().waitFor();
   await page.locator('#workspaceEffects summary').click();
   if(process.env.THREADLOOM_SCREENSHOT)await page.screenshot({path:'/tmp/threadloom-editor-'+width+'.png',fullPage:false});
   await page.goto(url+'/#view='+locked);await page.locator('#warningDialog').waitFor();
   assert.equal(lockedReads,1);assert.notEqual(await page.locator('#detailTitle').textContent(),'Secret synthetic title');
   await page.locator('#acceptWarning').check();await page.locator('#warningForm button[type=submit],#warningForm button:not([type])').first().click();
   await page.waitForFunction(()=>document.querySelector('#detailTitle').textContent==='Secret synthetic title');assert.equal(lockedReads,2);
   assert.deepEqual(errors,[]);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(overflow<=1,'page overflow '+overflow);
   console.log('Passed '+width+'px feed, grid, search, saved collection, long press, warning gate, note, focus reader, comments sheet, profile, editor and public link');
   await browser.close();browser=null;
 }
}finally{await browser?.close();server.close();}
