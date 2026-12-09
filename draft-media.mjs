const MIME = Object.freeze({
  'image/jpeg':'image','image/png':'image','image/webp':'image','image/gif':'image','image/avif':'image',
  'audio/mpeg':'audio','audio/mp4':'audio','audio/aac':'audio','audio/wav':'audio','audio/ogg':'audio','audio/flac':'audio','audio/webm':'audio',
  'video/mp4':'video','video/webm':'video','video/ogg':'video','video/quicktime':'video',
});
const MAX = {image:6*1024*1024,audio:16*1024*1024,video:32*1024*1024};
export const draftFileAccept = kind => Object.keys(MIME).filter(type=>MIME[type]===kind).join(',');
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function checkDraftFile(kind,file){
  if(MIME[file?.type]!==kind)throw Error('This file format isn’t supported for this media type.');
  if(!file.size||file.size>MAX[kind])throw Error('Choose a nonempty file up to '+MAX[kind]/1048576+' MB.');
}
export function cleanDraftDescriptor(ref){
  if(ref?.provider!=='local'||!Object.hasOwn(MAX,ref.kind)||!UUID.test(ref.id))throw Error('Invalid draft media.');
  return {kind:ref.kind,provider:'local',id:ref.id};
}
async function access(mode,action){
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('threadloom-draft-media-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('files');
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  try{return await new Promise((resolve,reject)=>{
    const tx=db.transaction('files',mode),req=action(tx.objectStore('files'));
    tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error||Error('Could not keep draft media.'));
  });}finally{db.close();}
}
export async function saveDraftFile(kind,file){
  checkDraftFile(kind,file);
  const id=crypto.randomUUID();
  await access('readwrite',files=>files.add({name:file.name.slice(0,160),blob:file},id));
  return {kind,provider:'local',id};
}
export async function getDraftFile(id){
  if(!UUID.test(id))throw Error('Invalid draft file.');
  const file=await access('readonly',files=>files.get(id));
  if(!file)throw Error('This file is not on this device. Reattach it to the card.');
  return file;
}
