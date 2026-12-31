const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAFAAAABQCAIAAAABc2X6AAAACXBIWXMAAAABAAAAAQBPJcTWAAAAc0lEQVR4nO3PAQkAMAzAsCn/rV/GoQtUQDN3zqrm+wEwMDAwMDDwmoDrAdcDrgdcD7gecD3gesD1gOsB1wOuB1wPuB5wPeB6wPWA6wHXA64HXA+4HnA94HrA9YDrAdcDrgdcD7gecD3gesD1gOsB1wOu9wCzGrZpe3VQBAAAAABJRU5ErkJggg==','base64');
const mp3=Buffer.from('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','base64');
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
 browser=await chromium.launch({headless:true,...(process.env.THREADLOOM_CHROMIUM?{executablePath:process.env.THREADLOOM_CHROMIUM}:{})});
 const page=await browser.newPage({viewport:{width:1100,height:880},reducedMotion:'reduce'});
 const failures=[];
 page.on('pageerror',err=>failures.push(err.message));
 await page.route('https://threadloom-gallery.crystal999bots.workers.dev/**',route=>route.fulfill({status:200,contentType:'application/json',body:'{"boards":[],"reposts":[],"ok":true}'}));
 await page.route('https://res.cloudinary.com/demo/image/upload/frame.png',route=>route.fulfill({body:png,contentType:'image/png'}));
 await page.route('https://res.cloudinary.com/demo/video/upload/clip.mp4',route=>route.fulfill({status:404}));
 await page.route('https://res.cloudinary.com/demo/video/upload/track.mp3',route=>route.fulfill({body:mp3,contentType:'audio/mpeg',headers:{'access-control-allow-origin':'*'}}));
 const url='http://127.0.0.1:'+server.address().port;
 await page.goto(url);
 assert.equal(await page.locator('#termsDialog').evaluate(d=>d.open),true);
 assert.equal(await page.locator('#threadloomReleaseCard').isVisible(),false);
 await page.locator('#termsForm button').first().click();
 await page.locator('#threadloomReleaseCard').waitFor();
 assert.match(await page.locator('#threadloomReleaseCard').innerText(),/Photo, music, and video cards/);
 assert.match(await page.locator('#threadloomReleaseCard').innerText(),/Threadloom Social/);
 await page.locator('#threadloomReleaseCard button').click();
 await page.reload();
 assert.equal(await page.locator('#threadloomReleaseCard').isVisible(),false);
 await page.getByRole('button',{name:'Updates',exact:true}).click();
 await page.locator('#threadloomReleaseCard').waitFor();
 await page.locator('#threadloomReleaseCard button').click();
 await page.evaluate(()=>window.ThreadloomNav.go('editor'));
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
 await add('Local MP3','audio',null,{name:'tone.mp3',mimeType:'audio/mpeg',buffer:mp3});
 await page.reload();
 await page.getByRole('button',{name:'Open audio: Local MP3'}).click();
 await page.waitForFunction(()=>document.querySelector('#mediaDialogSlot audio')?.duration>0);
 assert.match(await page.locator('#mediaDialogSlot audio').getAttribute('src'),/^blob:/);
 await page.locator('#closeBoardMedia').click();
 await page.locator('#collectionTab').click();
 await page.locator('#postingProfile').click();
 await page.locator('#profileName').fill('PictureCheck');
 // Exercise the fallback when the browser cannot bitmap-decode or emit a usable JPEG.
 await page.evaluate(()=>{window.createImageBitmap=undefined;HTMLCanvasElement.prototype.toDataURL=()=> 'data:image/png;base64,';});
 await page.locator('#avatarFile').setInputFiles({name:'avatar.png',mimeType:'application/octet-stream',buffer:png});
 await page.waitForFunction(()=>document.querySelector('#profileNote')?.textContent.startsWith('Picture ready.'));
 assert.match(await page.locator('#profileAvatarPreview').getAttribute('src'),/^data:image\/jpeg;base64,/);
 await page.locator('#profileSave').click();
 await page.locator('#postingProfile').click();
 assert.equal(await page.locator('#profileName').inputValue(),'PictureCheck');
 assert.equal(await page.locator('#profileAvatarPreview').isVisible(),true);
 assert.deepEqual(failures,[]);
 console.log('Verified Updates after Terms, dismiss and reopen, media guide, photo zoom, Neutral player, direct MP3, and local MP3 after reload.');
}finally{await browser?.close();server.close();}
