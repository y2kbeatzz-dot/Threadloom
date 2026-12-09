import React, {useEffect, useLayoutEffect, useRef, useSyncExternalStore} from 'react';
import {createRoot} from 'react-dom/client';
import {createPortal} from 'react-dom';
import GooeyNav from './vendor/react-bits/effects/GooeyNav.jsx';
import Dock from './vendor/react-bits/effects/Dock.jsx';
import GlassSurface from './vendor/react-bits/effects/GlassSurface.jsx';
import SpecularButton from './vendor/react-bits/effects/SpecularButton.jsx';
import ClickSpark from './vendor/react-bits/effects/ClickSpark.jsx';
import './threadloom-chrome.css';
import { motion } from './motion-preference.mjs';

const byId=id=>document.getElementById(id);
const useCalm=()=>useSyncExternalStore(motion.subscribe,motion.isPaused);
const navEntries=[
 {label:'Editor',href:'#editor',route:'editor'},
 {label:'My Boards',href:'#my-boards',route:'collection'},
 {label:'Public gallery',href:'#gallery',route:'public'}
];
let route='editor',root,cardObserver,cardMutationObserver,burst=null,host;
const entries=new Map();
const cardCSS=new Set(['glass','shine','glass-shine']);
const paths={
 add:<><path d="M12 5v14M5 12h14"/><rect x="2.5" y="2.5" width="19" height="19" rx="5"/></>,
 theme:<><path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 0-4h-.4a1.5 1.5 0 0 1 0-3H16a5 5 0 0 0 0-10z"/><path d="M7 11h.01M9 7h.01M14 7h.01"/></>,
 in:<path d="M5 15v5h14v-5M7 10l5 5 5-5M12 4v11"/>,
 out:<path d="M5 15v5h14v-5M7 9l5-5 5 5M12 4v11"/>,
 bookmark:<path d="M6 4h12v17l-6-4-6 4z"/>,
 post:<path d="M8 6H5a2 2 0 0 0-2 2v11h15v-4M11 13l9-9m0 0h-6m6 0v6"/>
};
const dockEntries=Object.entries({add:'Add card',theme:'Theme',in:'Import',out:'Export',bookmark:'Save board',post:'Share board'}).map(([id,label])=>({
 label,icon:<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[id]}</svg>,
 onClick:()=>byId(id)?.click()
}));

function Navigation({nav,calm}) {
 useLayoutEffect(()=>{
  const links=navEntries.map(({route})=>byId(({editor:'editTab',collection:'collectionTab',public:'galleryTab'})[route])).filter(Boolean);
  for(const link of links)link.classList.add('tl-nav-enhanced');
  return()=>{for(const link of links)link.classList.remove('tl-nav-enhanced');};
 },[nav]);
 return <GooeyNav items={navEntries} activeIndex={Math.max(0,navEntries.findIndex(x=>x.route===(route==='detail'?'public':route)))} theme="dark" size="sm" frame particleCount={calm?0:15} spread={56} animationTime={600} timeVariance={300} gooeyness={0.5} wobble={0.5} hoverEffect={!calm} />;
}

function StaticDock(){
 return <div className="tl-dock-static" role="toolbar" aria-label="Dock">{dockEntries.map(item=><button type="button" key={item.label} title={item.label} aria-label={item.label} onClick={item.onClick}>{item.icon}</button>)}</div>;
}
function Chrome(){
 const calm=useCalm();
 const sparks=useRef(null);
 useEffect(()=>{burst=sparks;return()=>{if(burst===sparks)burst=null;};},[]);
 const nav=byId('fxNav'), dock=byId('fxDock');
 return <>
  {!calm&&nav&&window.ThreadloomNav&&createPortal(<Navigation nav={nav} calm={false}/>,nav)}
  {dock&&createPortal(calm?<StaticDock/>:<Dock items={dockEntries} baseItemSize={45} magnification={63} panelHeight={54} bounce theme="dark" />,dock)}
  {!calm&&<div className="tl-spark-overlay" aria-hidden="true">
    <ClickSpark ref={sparks} sparkColor="#fff" shape="line" sparkCount={8} sparkSize={14} sparkRadius={30} duration={500}/>
  </div>}
  {[...entries.values()].filter(x=>x.visible).map(({id,layer,glass,shine,hover})=>createPortal(<>
    {glass&&!calm&&<GlassSurface width="100%" height="100%" borderRadius={14} blur={8} refraction={false} backgroundOpacity={0.11} />}
    {shine&&hover&&!calm&&<SpecularButton className="tl-shine" tabIndex={-1} aria-hidden="true" size="lg" radius={14} tintOpacity={0.035} lineColor="#ffffff" baseColor="#b8c5bc" shineSize={10} shineFade={34} intensity={0.68} idleIntensity={0.19} glow={0.72} thickness={1.2} proximity={160} followMouse><span /></SpecularButton>}
  </>,layer,id))}
 </>;
}
const render=()=>root?.render(<Chrome/>);
let serial=0;
function detach(node,entry){
 cardObserver?.unobserve(node);
 node.removeEventListener('pointerenter',entry.enter);
 node.removeEventListener('pointerleave',entry.leave);
 entry.layer.remove();
 delete node.dataset.fxCard;
 entries.delete(node);
}
function synchronize(id){ if(typeof id==='string')route=id; render(); }
function mount(){
 if(root)return;
 if(!document.body)return;
 host=document.createElement('div');host.className='tl-chrome-engine';document.body.append(host);
 root=createRoot(host);
 if(typeof IntersectionObserver==='function')cardObserver=new IntersectionObserver(records=>{
  let dirty=false;
  for(const {target,isIntersecting} of records){const e=entries.get(target);if(e&&e.visible!==isIntersecting){e.visible=isIntersecting;dirty=true;}}
  if(dirty)render();
 },{rootMargin:'80px'});
 cardMutationObserver=new MutationObserver(()=>{
  let dirty=false;
  for(const [node,entry] of entries){if(!node.isConnected){detach(node,entry);dirty=true;}}
  if(dirty)render();
 });
 cardMutationObserver.observe(document.body,{childList:true,subtree:true});
 window.ThreadloomNav?.onChange(synchronize);
 render();
}
function card(node,style){
 if(!(node instanceof HTMLElement))return;
 mount();
 const selected=cardCSS.has(style)?style:'solid';
 let e=entries.get(node);
 if(e?.style===selected)return;
 if(e)detach(node,e);
 if(selected==='solid'){render();return;}
 node.dataset.fxCard=selected;
 const layer=document.createElement('div');layer.className='tl-cardfx-layer';layer.setAttribute('aria-hidden','true');layer.inert=true;
 node.prepend(layer);
 e={id:++serial,style:selected,layer,glass:selected.includes('glass'),shine:selected.includes('shine'),visible:!cardObserver,hover:false};
 e.enter=ev=>{if(ev.pointerType==='touch'||!e.shine||motion.isPaused())return;e.hover=true;render();};
 e.leave=()=>{if(!e.hover)return;e.hover=false;render();};
 node.addEventListener('pointerenter',e.enter);
 node.addEventListener('pointerleave',e.leave);
 entries.set(node,e);
 cardObserver?.observe(node);
 render();
}
function spark(trigger){
 if(motion.isPaused()||!(trigger instanceof Element)||!trigger.isConnected)return;
 const bounds=trigger.getBoundingClientRect();
 if(bounds.width===0||bounds.height===0)return;
 burst?.current?.spark(bounds.left+bounds.width/2,bounds.top+bounds.height/2);
}
window.ThreadloomChrome={mount,synchronize,card,spark};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();

