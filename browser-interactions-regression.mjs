import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(!/^\/(?:[\w.-]+)?$/.test(path)||path.includes('..'))return res.writeHead(404).end();
 const file=path==='/'?'index.html':path.slice(1);
 try{res.writeHead(200,{'content-type':({html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'})[file.split('.').at(-1)]||'application/octet-stream'}).end(await readFile('_site/'+file));}
 catch{res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 const id='test-board',card=(i)=>({id:'c'+i,title:'Card '+i,date:'Step '+i,body:'Example note '+i,x:i*300,y:20});
 const board={title:'Interaction test board',cards:[card(1),card(2),card(3)],edges:[]};
 for(const [width,height,reduced] of [[390,844,true],[1280,900,false]]){
   browser=await chromium.launch({headless:true,...(process.env.THREADLOOM_CHROMIUM?{executablePath:process.env.THREADLOOM_CHROMIUM}:{})});
   const page=await browser.newPage({viewport:{width,height},reducedMotion:reduced?'reduce':'no-preference',hasTouch:width<500});
   page.setDefaultTimeout(10000);console.log('Checking '+width+'px reader');
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   let likes=0,requests=0,failNext=false;
   await page.route('https://threadloom-gallery.crystal999bots.workers.dev/**',async route=>{
     const path=new URL(route.request().url()).pathname;
     let data={ok:true};
     if(path==='/api/gallery')data={boards:[{id,title:board.title,category:'Creative'}]};
     if(path==='/api/board/'+id)data={board};
     if(path.startsWith('/api/comments/'))data={comments:[]};
     if(path.startsWith('/api/engagement/')){
       const action=route.request().postDataJSON()?.action;
       if(action==='like'){requests++;if(failNext){failNext=false;return route.fulfill({status:500,contentType:'application/json',body:'{"error":"Test failure"}'});}likes=1;}
       if(action==='unlike')likes=0;
       data={views:1,likes,reposts:0,liked:!!likes,reposted:false};
     }
     await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
   });
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.locator('#enterSite').click();
   await page.locator('#threadloomReleaseCard button').click();
   await page.evaluate(()=>window.ThreadloomNav.go('editor'));
   for(const id of ['add','connect','theme','bookmark','post','fresh','in','out','fit','quickTheme'])assert.equal(await page.locator('#'+id).isVisible(),true,id+' must be visible');
   const toggle=page.locator('#toolsToggle');
   assert.equal(await toggle.getAttribute('aria-expanded'),'true');
   await toggle.click();
   assert.equal(await page.locator('#extraTools').evaluate(n=>n.inert),true);
   await toggle.click();await toggle.click();await toggle.click();
   assert.equal(await toggle.getAttribute('aria-expanded'),'true');
   console.log('Toolbar checked');await page.evaluate(()=>window.ThreadloomNav.go('public'));
   await page.getByRole('heading',{name:board.title}).waitFor();
   await page.getByRole('article').filter({has:page.getByRole('heading',{name:board.title})}).getByRole('button',{name:'View board'}).click();
   await page.locator('#communityActions').waitFor();
   const pos=page.locator('#readerPosition'),scrub=page.locator('#readerScrub');
   const check=async i=>{
     await page.waitForFunction(i=>document.querySelector('#readerPosition').textContent==='Card '+i+' of 3',i);
     await page.waitForFunction(i=>{const t=document.querySelector('#detailCards');return Math.abs(t.scrollLeft-(t.children[i-1].offsetLeft-t.children[0].offsetLeft))<3;},i);
     assert.equal(await page.locator('#detailCards .entry').evaluateAll(els=>els.filter(n=>!n.inert).length),1);
   };
   await check(1);console.log('Board reader opened');
   await page.locator('#readerNext').click();await check(2);
   await scrub.focus();await scrub.press('End');await check(3);
   await scrub.press('Home');await check(1);
   const box=await scrub.boundingBox();
   await page.mouse.move(box.x+box.width*.5,box.y+box.height/2);await page.mouse.down();
   await page.mouse.move(box.x+box.width-5,box.y+box.height/2);
   await scrub.dispatchEvent('pointercancel');await page.mouse.up();
   await check(1);
   await page.mouse.move(box.x+8,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width-8,box.y+box.height/2,{steps:5});await page.mouse.up();await check(3);
   await scrub.press('Home');await check(1);console.log('Scrub cancellation and commit checked');
   await page.locator('#readerMode').click();
   assert.equal(await page.locator('#readerControls').isVisible(),false);
   assert.equal(await page.locator('#detailCards .entry').evaluateAll(els=>els.every(n=>!n.inert)),true);
   await page.locator('#readerMode').click();await check(1);
   // Trigger the real double-tap gesture on the blank area in the card, outside all controls.
   if(process.env.THREADLOOM_SCREENSHOT){await page.screenshot({path:'/tmp/threadloom-reader-'+width+'.png',fullPage:true});}
   const first=page.locator('#detailCards .entry').first();
   await first.scrollIntoViewIfNeeded();const f=await first.boundingBox();
   const doubleTap=async()=>{const x=f.width-22,y=f.height-20;if(width<500){await page.touchscreen.tap(f.x+x,f.y+y);await page.touchscreen.tap(f.x+x,f.y+y);}else{await page.mouse.dblclick(f.x+x,f.y+y);}};
   console.log('Reader mode checked');failNext=true;
   await doubleTap();
   await page.waitForFunction(()=>document.querySelector('#engagementNote').textContent==='Test failure');
   assert.equal(await page.locator('#likeBoard').getAttribute('aria-pressed'),'false');
   assert.equal(await page.locator('#boardReaction span').count(),0);
   await doubleTap();
   await page.waitForFunction(()=>document.querySelector('#likeBoard').getAttribute('aria-pressed')==='true');
   if(reduced)assert.equal(await page.locator('#boardReaction span').count(),0);
   else assert.equal(await page.locator('#boardReaction span').count(),7);
   await doubleTap();assert.equal(requests,2);
   await page.locator('#likeBoard').click();
   await page.waitForFunction(()=>document.querySelector('#likeBoard').getAttribute('aria-pressed')==='false');
   await page.locator('#likeBoard').focus();await page.keyboard.press('Enter');
   await page.waitForFunction(()=>document.querySelector('#likeBoard').getAttribute('aria-pressed')==='true');
   await page.locator('#backGallery').click();
   // Warnings remain a hard gate, independent of the reader.
   await page.getByRole('heading',{name:'Board with a content warning'}).waitFor();
   await page.getByRole('article').filter({has:page.getByRole('heading',{name:'Board with a content warning'})}).getByRole('button',{name:'View board'}).click();
   assert.equal(await page.locator('#warningDialog').evaluate(d=>d.open),true);
   assert.equal(await page.locator('#detail').isVisible(),false);
   await page.locator('#cancelWarning').click();
   assert.deepEqual(errors,[]);
   if(process.env.THREADLOOM_SCREENSHOT){await page.screenshot({path:'/tmp/threadloom-'+width+'.png',fullPage:true});}
   await browser.close();browser=null;
 }
 console.log('Passed narrow/wide toolbar, reader controls, scrub cancellation, keyboard, reaction success/failure/duplicate prevention, reduced motion and warning gate.');
}finally{await browser?.close();server.close();}
