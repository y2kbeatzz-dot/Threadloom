import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const lock=JSON.parse(await readFile(new URL('./react-bits.lock.json',import.meta.url),'utf8'));
if(!/^[a-f0-9]{40}$/.test(lock.revision))throw Error('Unpinned component source');
const root=new URL('./vendor/react-bits/effects/',import.meta.url);
await mkdir(root,{recursive:true});
const files=Object.entries(lock.files);
for(let i=0;i<files.length;i+=6){
 await Promise.all(files.slice(i,i+6).map(async ([name,entry])=>{
   if(!/^[a-zA-Z0-9-]+\.(?:jsx|css|md)$/.test(name)||!/^(?:LICENSE\.md|src\/content\/(?:Backgrounds|Animations|Components|TextAnimations)\/[a-zA-Z0-9]+\/[a-zA-Z0-9]+\.(?:jsx|css))$/.test(entry.source))throw Error('Invalid component source');
   const path=new URL(name,root);
   const hash=b=>createHash('sha256').update(b).digest('hex');
   const known=await readFile(path).catch(()=>null);
   if(known&&hash(known)===entry.sha256)return;
   const url='https://raw.githubusercontent.com/DavidHDev/react-bits/'+lock.revision+'/'+entry.source;
   let last;
   for(let tries=0;tries<3;tries++){
     try{
       const r=await fetch(url,{signal:AbortSignal.timeout(20000),redirect:'error'});
       if(!r.ok)throw Error('Source HTTP '+r.status);
       const b=Buffer.from(await r.arrayBuffer());
       if(hash(b)!==entry.sha256)throw Error('Source hash mismatch');
       await writeFile(path,b);return;
     }catch(e){last=e;}
   }
   throw Error('Could not fetch '+name+': '+last.message);
 }));
}
