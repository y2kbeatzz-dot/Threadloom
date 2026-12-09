
const YT_ID=/^[A-Za-z0-9_-]{11}$/;
const FILE=/^[a-z0-9][a-z0-9._~%-]*$/i;
const raster=/\.(?:png|jpe?g|webp|gif|avif)$/i;
const audio=/\.(?:mp3|ogg|oga|opus|m4a|wav|flac)$/i;
const video=/\.(?:mp4|webm|ogv)$/i;
const ytHosts=new Set(['www.youtube.com','youtube.com','m.youtube.com','youtu.be']);
function parseURL(value){
 if(typeof value!=='string'||value.length>1200||!value.trim())throw Error('Paste a supported media link.');
 let u;try{u=new URL(value.trim());}catch{throw Error('Paste a valid HTTPS link.');}
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)throw Error('Use a public HTTPS media link without a fragment.');
 return u;
}
export function parseBoardMedia(kind, value){
 if(!['image','audio','video'].includes(kind))throw Error('Choose image, audio or video.');
 const u=parseURL(value), path=u.pathname.split('/').filter(Boolean);
 if(kind==='video'&&ytHosts.has(u.hostname)){
   const id=u.hostname==='youtu.be'&&path.length===1?path[0]:u.pathname==='/watch'?u.searchParams.get('v'):path.length===2&&['embed','shorts','live'].includes(path[0])?path[1]:'';
   if(!YT_ID.test(id||''))throw Error('Use a link to a single YouTube video.');
   return {kind,provider:'youtube',id};
 }
 if(kind==='video'&&['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(u.hostname)){
   const id=u.hostname==='player.vimeo.com'&&path[0]==='video'&&path.length===2?path[1]:path.length===1&&u.hostname!=='player.vimeo.com'?path[0]:'';
   if(!/^[0-9]{4,15}$/.test(id||'')||u.searchParams.has('h'))throw Error('Use a public Vimeo video with embedding enabled.');
   return {kind,provider:'vimeo',id};
 }
 const extension={image:raster,audio,video}[kind];
 const direct=!u.search&&path.length>=3&&path.length<=10&&path.every(p=>/^[a-z0-9][a-z0-9._~-]{0,150}$/i.test(p))&&extension.test(path.at(-1));
 if(direct&&u.hostname==='archive.org'&&path[0]==='download')return {kind,provider:'archive',id:path.join('/')};
 if(direct&&u.hostname==='res.cloudinary.com'&&path.length>=4&&path[1]===(kind==='image'?'image':'video')&&path[2]==='upload')return {kind,provider:'cloudinary',id:path.join('/')};
 if(kind==='audio'&&['soundcloud.com','www.soundcloud.com'].includes(u.hostname)){
   if(path.length!==2||!path.every(p=>/^[a-z0-9_-]{1,80}$/i.test(p))||path[1]==='sets')throw Error('Use a public SoundCloud track link.');
   return {kind,provider:'soundcloud',id:path.join('/')};
 }
 if(kind==='audio'&&u.hostname==='open.spotify.com'){
   if(path.length!==2||path[0]!=='track'||!/^[a-zA-Z0-9]{22}$/.test(path[1]))throw Error('Use a link to a single Spotify track.');
   return {kind,provider:'spotify',id:path[1]};
 }
 if(u.hostname==='upload.wikimedia.org'&&path.length>=4&&path[0]==='wikipedia'&&path.every(p=>FILE.test(p))){
   const ext={image:raster,audio,video}[kind];
   if(ext.test(path.at(-1)))return {kind,provider:'wikimedia',id:path.join('/')};
 }
 if(kind==='image'&&u.hostname==='images.unsplash.com'&&path.length===1&&/^photo-[a-z0-9-]{8,100}$/i.test(path[0]))return {kind,provider:'unsplash',id:path[0]};
 throw Error('This media host or file type isn’t supported.');
}
export function cleanBoardMedia(media){
 if(!media||typeof media!=='object'||Array.isArray(media)||typeof media.id!=='string')throw Error('That media item is invalid.');
 if(!['youtube','soundcloud','spotify','wikimedia','unsplash','vimeo','archive','cloudinary'].includes(media.provider))throw Error('Unsupported media provider.');
 const url={
 vimeo:()=> 'https://vimeo.com/'+media.id,
 archive:()=> 'https://archive.org/'+media.id,
 cloudinary:()=> 'https://res.cloudinary.com/'+media.id,
 youtube:()=> 'https://www.youtube.com/watch?v='+encodeURIComponent(media.id),
 soundcloud:()=> 'https://soundcloud.com/'+media.id,
 spotify:()=> 'https://open.spotify.com/track/'+media.id,
 wikimedia:()=> 'https://upload.wikimedia.org/'+media.id,
 unsplash:()=> 'https://images.unsplash.com/'+media.id,
 }[media.provider]?.();
 if(!url)throw Error('Unsupported media provider.');
 const safe=parseBoardMedia(media.kind,url);
 if(safe.provider!==media.provider||safe.id!==media.id)throw Error('Invalid media identifier.');
 return safe;
}
export function boardPlayer(media){
 const m=cleanBoardMedia(media);
 if(m.provider==='youtube')return {src:'https://www.youtube-nocookie.com/embed/'+m.id,embed:true,label:'YouTube'};
 if(m.provider==='vimeo')return {src:'https://player.vimeo.com/video/'+m.id,embed:true,label:'Vimeo'};
 if(m.provider==='archive')return {src:'https://archive.org/'+m.id,embed:false,label:'Internet Archive'};
 if(m.provider==='cloudinary')return {src:'https://res.cloudinary.com/'+m.id,embed:false,label:'Cloudinary'};
 if(m.provider==='spotify')return {src:'https://open.spotify.com/embed/track/'+m.id,embed:true,label:'Spotify'};
 if(m.provider==='soundcloud')return {src:'https://w.soundcloud.com/player/?url='+encodeURIComponent('https://soundcloud.com/'+m.id),embed:true,label:'SoundCloud'};
 if(m.provider==='wikimedia')return {src:'https://upload.wikimedia.org/'+m.id,embed:false,label:'Wikimedia'};
 return {src:'https://images.unsplash.com/'+m.id+'?w=1000&auto=format&fit=max',embed:false,label:'Unsplash'};
}

export function boardMediaLink(media){
 const m=cleanBoardMedia(media);
 if(m.provider==='vimeo')return 'https://vimeo.com/'+m.id;
 if(m.provider==='youtube')return 'https://www.youtube.com/watch?v='+m.id;
 if(m.provider==='soundcloud')return 'https://soundcloud.com/'+m.id;
 if(m.provider==='spotify')return 'https://open.spotify.com/track/'+m.id;
 return boardPlayer(m).src;
}

