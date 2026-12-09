import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import { chromium } from 'playwright';
const allowed=/^\/(?:[\w.-]+)?$/;
const mime={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'};
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(!allowed.test(path)||path.includes('..')){res.writeHead(404).end();return;}
 const file=path==='/'?'index.html':path.slice(1);
 try{const data=await readFile('_site/'+file);res.writeHead(200,{'content-type':mime[file.split('.').at(-1)]||'application/octet-stream'}).end(data);}
 catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1100,height:880},reducedMotion:'reduce'});
 const failures=[];
 page.on('pageerror',err=>failures.push(err.message));
 await page.route('https://threadloom-gallery.crystal999bots.workers.dev/**',route=>route.fulfill({status:200,contentType:'application/json',body:'{"boards":[],"reposts":[],"ok":true}'}));
 await page.route('https://res.cloudinary.com/demo/image/upload/frame.png',route=>route.fulfill({path:'fixtures/media-fixture.png',contentType:'image/png'}));
 await page.route('https://res.cloudinary.com/demo/video/upload/clip.mp4',route=>route.fulfill({status:404}));
 await page.route('https://res.cloudinary.com/demo/video/upload/track.mp3',route=>route.fulfill({path:'fixtures/media-fixture.mp3',contentType:'audio/mpeg',headers:{'access-control-allow-origin':'*'}}));
 const url='http://127.0.0.1:'+server.address().port;
 await page.goto(url);
 assert.equal(await page.locator('#termsDialog').evaluate(d=>d.open),true);
 assert.equal(await page.locator('#threadloomReleaseCard').isVisible(),false);
 await page.locator('#termsForm button').first().click();
 await page.locator('#threadloomReleaseCard').waitFor();
 assert.match(await page.locator('#threadloomReleaseCard').innerText(),/Photo, music, and video cards/);
 await page.locator('#threadloomReleaseCard button').click();
 await page.reload();
 assert.equal(await page.locator('#threadloomReleaseCard').isVisible(),false);
 await page.getByRole('button',{name:'Updates',exact:true}).click();
 await page.locator('#threadloomReleaseCard').waitFor();
 await page.locator('#threadloomReleaseCard button').click();
 async function add(title,kind,source,file){
   await page.getByRole('button',{name:'Add card',exact:true}).click();
   await page.locator('#cardTitle').fill(title);
   await page.locator('#cardMediaType').selectOption(kind);
   await page.locator('#mediaLinkGuide summary').click();
   assert.match(await page.locator('#mediaGuideCopy').innerText(),({image:/Copy Image Address/,audio:/\.mp3/,video:/\.mp4/})[kind]);
   if(file)await page.locator('#cardMediaFile').setInputFiles(file);
   else await page.locator('#cardMediaURL').fill(source);
   await page.locator('#cardForm button[type=submit],#cardForm button:not([type])').last().click();
   await page.locator('#cardDialog').waitFor({state:'hidden'});
 }
 await add('Photo sample','image','https://res.cloudinary.com/demo/image/upload/frame.png');
 await page.getByRole('button',{name:'Show image: Photo sample'}).click();
 const zoom=page.getByRole('button',{name:'Zoom image: Photo sample'});
 await zoom.click();
 assert.equal(await page.getByRole('button',{name:'Reset zoom: Photo sample'}).getAttribute('aria-pressed'),'true');
 await page.locator('#closeBoardMedia').click();
 await add('Video sample','video','https://res.cloudinary.com/demo/video/upload/clip.mp4');
 await page.getByRole('button',{name:'Open video: Video sample'}).click();
 await page.locator('video-neutral-skin video').waitFor();
 await page.locator('#closeBoardMedia').click();
 await add('MP3 link','audio','https://res.cloudinary.com/demo/video/upload/track.mp3');
 await page.getByRole('button',{name:'Open audio: MP3 link'}).click();
 await page.waitForFunction(()=>document.querySelector('#mediaDialogSlot audio')?.duration>0);
 await page.locator('#closeBoardMedia').click();
 await add('Local MP3','audio',null,'fixtures/media-fixture.mp3');
 await page.reload();
 await page.getByRole('button',{name:'Open audio: Local MP3'}).click();
 await page.waitForFunction(()=>document.querySelector('#mediaDialogSlot audio')?.duration>0);
 assert.match(await page.locator('#mediaDialogSlot audio').getAttribute('src'),/^blob:/);
 assert.deepEqual(failures,[]);
 console.log('Verified Updates after Terms, dismiss and reopen, media guide, photo zoom, Neutral player, direct MP3, and local MP3 after reload.');
}finally{await browser?.close();server.close();}
