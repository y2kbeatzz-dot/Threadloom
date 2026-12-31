import React, { Component, useState } from 'react';
import { createRoot } from 'react-dom/client';
import MicroSlats from './vendor/react-bits/effects/MicroSlats.jsx';
import Galaxy from './vendor/react-bits/effects/Galaxy.jsx';
import Dither from './vendor/react-bits/effects/Dither.jsx';
import DotField from './vendor/react-bits/effects/DotField.jsx';
import DotGrid from './vendor/react-bits/effects/DotGrid.jsx';
import Waves from './vendor/react-bits/effects/Waves.jsx';
import ShapeGrid from './vendor/react-bits/effects/ShapeGrid.jsx';
import Heatwave from './vendor/react-bits/effects/Heatwave.jsx';
import Ribbons from './vendor/react-bits/effects/Ribbons.jsx';
import SplashCursor from './vendor/react-bits/effects/SplashCursor.jsx';
import Crosshair from './vendor/react-bits/effects/Crosshair.jsx';
import GhostCursor from './vendor/react-bits/effects/GhostCursor.jsx';
import TargetCursor from './vendor/react-bits/effects/TargetCursor.jsx';
import ASCIIText from './vendor/react-bits/effects/ASCIIText.jsx';
import TextType from './vendor/react-bits/effects/TextType.jsx';
import EchoText from './vendor/react-bits/effects/EchoText.jsx';
import WarpText from './vendor/react-bits/effects/WarpText.jsx';
import TechText from './vendor/react-bits/effects/TechText.jsx';
import CountUp from './vendor/react-bits/effects/CountUp.jsx';
import './threadloom-chrome.jsx';
import { motion } from './motion-preference.mjs';
import ReflectiveCard from './vendor/react-bits/effects/ReflectiveCard.jsx';
import TiltedCard, { TiltedCardLayer } from './vendor/react-bits/effects/TiltedCard.jsx';

const enabled=()=>!motion.isPaused()&&!document.hidden;
class SafeFx extends Component{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?this.props.fallback||null:this.props.children;}
}
const first=(t,v)=>t.fxA||v;
const second=(t,v)=>t.fxB||v;
const normalized=(hex)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
function Background({t}){
  const a=v=>first(t,v),b=v=>second(t,v);
  switch(t.background){
    case 'micro-slats':return <MicroSlats preset="swell" color={a('#A855F7')} glintColor="#ffffff" backgroundColor={b('#000000')} slatWidth={10} slatHeight={25} gap={3} roundness={0.75} interactive cursorStrength={1} cursorSize={40} swirl={0} trail={1.4} lean={0} intro dpr={1}/>;
    case 'galaxy':return <Galaxy density={1} glowIntensity={0.3} flareIntensity={1} starSpeed={0.5} mouseRepulsion clickWarp starColors={[a('#c7cbff'),b('#86a9ff')]} dpr={1}/>;
    case 'dither':return <Dither waveColor={normalized(a('#bcbcbc'))} backgroundColor={normalized(b('#120f17'))} ditherMode="bayer" colorNum={4} pixelSize={2} waveSpeed={0.05} waveFrequency={3} waveAmplitude={0.3} mouseEffect="erase" mouseRadius={0.3} dpr={1}/>;
    case 'dot-field':return <DotField gradientFrom={a('#5227FF')} gradientTo={b('#FF9FFC')} dotRadius={1.5} dotSpacing={14} cursorRadius={240} bulgeStrength={0.6} glowRadius={160} dpr={1}/>;
    case 'dot-grid':return <DotGrid baseColor={a('#3a3446')} activeColor={b('#ffffff')} shape="circle" dotSize={5} gap={18} proximity={140} strength={1} bounce={0.6} tension={0.4} returnDuration={0.8} shockRadius={320} shockStrength={5} swell={0.8} stretch={0.5} glow={0.5} fade={0} intro dpr={1}/>;
    case 'waves':return <Waves lineColor={a('#ffffff')} spacing={10} amplitude={32} twist={1} speed={1} mouseRadius={175} mouseStrength={1} dpr={1}/>;
    case 'shape-grid':return <ShapeGrid shape="square" direction="diagonal" lineColor={a('#2a2734')} hoverColor={b('#ffffff')} hoverFillColor={b('#ffffff')} fillOpacity={0.15} cellSize={40} speed={0.5} tiltX={0} tiltY={0} rainbow={false} dpr={1}/>;
    case 'heatwave':return <Heatwave colors={[a('#4a3a9c'),b('#8eb2ea'),'#6e8c3c','#d6f2ef','#f2d48c']} source="bottom" spacing={1} spread={1} heat={1} speed={1} mouseInteraction clickWave dpr={1}/>;
    default:return null;
  }
}
function Cursor({t,scope}){
  switch(t.cursor){
    case 'ribbons':return <Ribbons colors={[first(t,'#3847ff'),second(t,'#7c84ff'),'#c7cbff']} thickness={30} length={1.4} shape="lens" spread={18} stiffness={0.5} bounce={0.5} wave={0} softness={0} opacity={1} fade={false}/>;
    case 'splash':return <SplashCursor rainbow size={1} force={1} swirl={3} trail={1} clickSplash contained quality="medium"/>;
    case 'crosshair':return <Crosshair containerRef={{current:scope}} color={first(t,'#ffffff')} targetEffect="lock" thickness={1} opacity={0.85} smoothing={0.35} showCoordinates/>;
    case 'ghost':return <GhostCursor color={first(t,'#B497CF')} size={80} trailLength={50} inertia={0.5} turbulence={0.5} drift={0.3} bloomStrength={0.6} grainIntensity={0.05}/>;
    case 'target':return <TargetCursor container={scope} targetSelector=".node, .entry, button" spinDuration={2} hideDefaultCursor={false} parallaxOn/>;
    default:return null;
  }
}
let current=null,theme=null,stage=null,root=null,key=null;
function surface(node,t){
  current=node;theme=t;
  const has=node&&t&&(t.background!=='classic'||t.cursor!=='none')&&enabled();
  const sig=has?JSON.stringify(t):null;
  if(stage?.parentNode===node&&sig===key)return;
  if(root){root.unmount();stage.remove();root=null;stage=null;}
  key=sig;
  if(!has)return;
  stage=document.createElement('div');stage.className='fx-stage';stage.setAttribute('aria-hidden','true');node.prepend(stage);
  root=createRoot(stage);
  root.render(<>
    <div className="fx-background" style={{filter:'saturate('+Math.max(0,Math.min(2,(t.saturation??100)/100))+')'}}>
      <SafeFx><Background t={t}/></SafeFx>
    </div>
    <div className="fx-cursor"><SafeFx><Cursor t={t} scope={node}/></SafeFx></div>
  </>);
}
let titleTarget=null,titleRoot=null,overlay=null;
function clearTitle(){
  if(titleRoot){titleRoot.unmount();overlay.remove();}
  titleTarget?.classList.remove('fx-text-running','fx-text-playing');
  titleRoot=null;overlay=null;titleTarget=null;
}
function HeadingFx({type,text,size}){
  switch(type){
    case 'ascii':return <ASCIIText text={text} asciiFontSize={6} textScale={0.65} blocks={0.9} waves={1} clickRipple idle interactive/>;
    case 'type':return <TextType text={[text]} typingSpeed={75} deletingSpeed={50} deleteMode="backspace" typeEffect="fade" mistakes={0} cursorStyle="bar" cursorGlide showCursor loop={false}/>;
    case 'echo':return <EchoText text={text} echoes={6} lag={0.24} offset={12} direction="right" fade={0.72} blur={2} tint="#7dd3fc" mode="both" trail="pointer" clickBurst cursorRadius={190} duration={900} fontSize={size} fontWeight={800}/>;
    case 'warp':return <WarpText text={text} warpStrength={0.08} warpScale={1.7} speed={0.55} lens="bulge" pointerInfluence={0.42} pointerStrength={0.38} refraction={0.018} chromatic={0.35} idleDrift={0.2} ripple clickRipple intro fontSize={size} fontWeight={800} style={{height:'100%'}}/>;
    case 'tech':return <TechText text={text} fontWeight={600} fontSize={Math.max(13,parseFloat(size))} reveal="letter" dashLength={4} dashGap={2} specks={15} intro="none" introDuration={2} clickKick guides={false}/>;
    default:return null;
  }
}
function activateTitle(target){
  if(!enabled()||!target?.dataset.fxTitle||target===titleTarget)return;
  clearTitle();titleTarget=target;
  target.classList.add('fx-text-playing');
  // Paragraphs keep a single, wrapping text layer. The preset animates that layer in CSS.
  if(target.dataset.fxPart==='notes')return;
  const size=getComputedStyle(target).fontSize;
  overlay=document.createElement('span');overlay.className='fx-heading-overlay';overlay.setAttribute('aria-hidden','true');target.appendChild(overlay);
  titleRoot=createRoot(overlay);
  // Keep native text visible for WebGL styles; the layers are decorative and may be unavailable.
  if(['type','echo','tech'].includes(target.dataset.textFx))target.classList.add('fx-text-running');
  const txt=target.dataset.fxTitle;
  titleRoot.render(<SafeFx fallback={<span className="fx-text-fallback">{txt}</span>}><HeadingFx type={target.dataset.textFx} text={txt} size={size}/></SafeFx>);
}
document.addEventListener('pointerover',e=>activateTitle(e.target.closest?.('.fx-text-target')));
document.addEventListener('pointerout',e=>{if(titleTarget?.contains(e.target)&&!titleTarget.contains(e.relatedTarget)&&!titleTarget.matches(':focus-visible'))clearTitle();});
document.addEventListener('focusin',e=>activateTitle(e.target.closest?.('.fx-text-target')));
document.addEventListener('focusout',e=>{if(titleTarget?.contains(e.target)&&!titleTarget.contains(e.relatedTarget))clearTitle();});
const counterRoots=new Map();
function count(node,n){
  if(!node)return;
  const v=Math.max(0,Math.floor(Number(n)||0));

  if(!enabled()){counterRoots.get(node)?.root.unmount();counterRoots.delete(node);node.textContent=v.toLocaleString();return;}
  for(const [el,entry] of counterRoots)if(!el.isConnected){entry.root.unmount();counterRoots.delete(el);}
  let entry=counterRoots.get(node);
  if(!entry){entry={root:createRoot(node),value:v};counterRoots.set(node,entry);}
  entry.value=v;
  entry.root.render(<SafeFx fallback={v.toLocaleString()}><CountUp from={0} to={v} mode="count" easing="easeOut" format="standard" separator="," direction="up" duration={1} trigger="view"/></SafeFx>);
}
let profileLayer=null,profileEffectRoot=null,profileEffectHost=null;
function reflective(node){
 profileLayer=node;
 if(profileEffectRoot&&profileEffectHost===node&&motion.isPaused()===false)return;
 if(profileEffectRoot){profileEffectRoot.unmount();profileEffectRoot=null;profileEffectHost=null;}
 if(!node||motion.isPaused())return;
 profileEffectHost=node;profileEffectRoot=createRoot(node);
 profileEffectRoot.render(<SafeFx><ReflectiveCard width="100%" height="100%" radius={12} webcam={false} badge="" status="" idLabel="" idValue="" tint="#ffffff" metalness={1} roughness={0.36} blurStrength={6} shine={0.62} glare={0.32} tiltStrength={3} intro={false}><span aria-hidden="true"/></ReflectiveCard></SafeFx>);
}
// Only one photo tilts at a time. The original image and zoom button stay in the DOM.
const tiltButtons=new WeakSet();
const fineHover=window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
let photoTilt=null;
function stopPhotoTilt(button){
  const current=photoTilt;
  if(!current||button&&current.button!==button)return;
  photoTilt=null;
  current.watcher.disconnect();
  current.resize?.disconnect();
  current.button.classList.remove('fx-photo-tilted');
  current.root.unmount();
  current.layer.remove();
}
function trackPhotoTilt(button,event){
  if(!event.isTrusted||(event.pointerType!=='mouse'&&event.pointerType!=='pen'))return;
  const current=photoTilt;
  if(!current||current.button!==button)return;
  const {clientX,clientY,pointerType}=event;
  // The decorative sibling never takes input. Pass position only, after real bubbling,
  // so the upstream figure gets its native hover motion without taking the zoom click.
  queueMicrotask(()=>{
    if(current!==photoTilt)return;
    current.layer.querySelector('.tilted-card')?.dispatchEvent(new PointerEvent('pointermove',{clientX,clientY,pointerType}));
  });
}
function tiltPhoto(button,image){
  if(!(button instanceof HTMLButtonElement)||!(image instanceof HTMLImageElement)||!button.contains(image)||tiltButtons.has(button))return;
  const frame=button.parentElement;
  if(!frame?.classList.contains('loom-photo-frame'))return;
  tiltButtons.add(button);
  const start=event=>{
    if(!event.isTrusted||!fineHover.matches||!enabled()||(event.pointerType!=='mouse'&&event.pointerType!=='pen')||
      button.getAttribute('aria-pressed')==='true'||!image.complete||!image.naturalWidth||!image.currentSrc)return;
    if(photoTilt?.button!==button){
      stopPhotoTilt();
      const layer=document.createElement('div');
      layer.className='fx-photo-tilt-layer';
      layer.setAttribute('aria-hidden','true');
      layer.inert=true;
      frame.append(layer);
      const watcher=new MutationObserver(()=>{
        if(!button.isConnected||!layer.isConnected||button.getAttribute('aria-pressed')==='true')stopPhotoTilt(button);
      });
      watcher.observe(button,{attributes:true,attributeFilter:['aria-pressed']});
      watcher.observe(document.body,{childList:true,subtree:true});
      const refreshSize=()=>{
        layer.style.left=(button.offsetLeft+image.offsetLeft)+'px';
        layer.style.top=(button.offsetTop+image.offsetTop)+'px';
        layer.style.width=image.offsetWidth+'px';
        layer.style.height=image.offsetHeight+'px';
      };
      const resize=typeof ResizeObserver==='function'?new ResizeObserver(refreshSize):null;
      resize?.observe(image);
      refreshSize();
      const root=createRoot(layer);
      photoTilt={button,layer,root,watcher,resize};
      root.render(<SafeFx><TiltedCard containerWidth="100%" containerHeight="100%" imageWidth="100%" imageHeight="100%"
        rotateAmplitude={12} scaleOnHover={1.05} glare={0.5} shadow={0.5} radius={12} flipOnClick={false}
        gyroscope={false} showTooltip={false} intro={false}>
        <img className="tilted-card__img tl-tilt-photo" src={image.currentSrc} alt="" draggable={false}
          referrerPolicy="no-referrer" decoding="async" style={{'--tc-depth':-8}}
          onLoad={()=>{if(photoTilt?.layer===layer){layer.dataset.ready='true';button.classList.add('fx-photo-tilted');}}}
          onError={()=>queueMicrotask(()=>{if(photoTilt?.layer===layer)stopPhotoTilt(button);})}/>
        <TiltedCardLayer depth={30}><span className="tl-tilt-photo-rim"/></TiltedCardLayer>
      </TiltedCard></SafeFx>);
    }
    trackPhotoTilt(button,event);
  };
  button.addEventListener('pointerenter',start);
  button.addEventListener('pointermove',start,{passive:true});
  for(const event of ['pointerleave','pointercancel','click'])button.addEventListener(event,()=>stopPhotoTilt(button));
  image.addEventListener('error',()=>stopPhotoTilt(button));
}
fineHover.addEventListener('change',()=>{if(!fineHover.matches)stopPhotoTilt();});
function refresh(){reflective(profileLayer);if(!enabled())stopPhotoTilt();
  const paused=motion.isPaused();
  document.documentElement.classList.toggle('fx-reduced',paused);
  clearTitle();surface(current,theme);
  if(paused)for(const [el,entry] of counterRoots){entry.root.unmount();el.textContent=entry.value.toLocaleString();counterRoots.delete(el);}
  const b=document.getElementById('fxMotion');
  if(b){b.setAttribute('aria-pressed',String(paused));const label=paused?'Effects paused':'Pause effects';if(window.ThreadloomIcons)window.ThreadloomIcons.label(b,paused?'play':'pause',label);else b.textContent=label;b.disabled=motion.isSystemPaused();}
}
const toggle=document.getElementById('fxMotion');
if(toggle)toggle.onclick=()=>motion.setPaused(!motion.isPaused());
motion.subscribe(refresh);document.addEventListener('visibilitychange',refresh);
window.ThreadloomFX={surface,clearTitle,count,enabled,reflective,tiltPhoto};
refresh();
window.dispatchEvent(new Event('threadloom-effects-ready'));

