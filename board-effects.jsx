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

const mq = matchMedia('(prefers-reduced-motion: reduce)');
let disabled=false;
try{disabled=localStorage.getItem('threadloom-pause-fx')==='1';}catch{}
const enabled=()=>!disabled&&!mq.matches&&!document.hidden;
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
const counterRoots=new WeakMap();
function count(node,n){
  if(!node)return;
  const v=Math.max(0,Math.floor(Number(n)||0));
  if(!enabled()){counterRoots.get(node)?.unmount();counterRoots.delete(node);node.textContent=v.toLocaleString();return;}
  let r=counterRoots.get(node);
  if(!r){r=createRoot(node);counterRoots.set(node,r);}
  r.render(<SafeFx fallback={v.toLocaleString()}><CountUp from={0} to={v} mode="count" easing="easeOut" format="standard" separator="," direction="up" duration={1} trigger="view"/></SafeFx>);
}
function refresh(){
  clearTitle();surface(current,theme);
  const b=document.getElementById('fxMotion');if(b){b.setAttribute('aria-pressed',String(disabled||mq.matches));b.textContent=disabled||mq.matches?'Effects paused':'Pause effects';b.disabled=mq.matches;}
  document.documentElement.classList.toggle('fx-reduced',disabled||mq.matches);
}
const toggle=document.getElementById('fxMotion');
if(toggle)toggle.onclick=()=>{disabled=!disabled;try{localStorage.setItem('threadloom-pause-fx',disabled?'1':'0');}catch{}refresh();};
mq.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);
window.ThreadloomFX={surface,clearTitle,count,enabled};
refresh();
window.dispatchEvent(new Event('threadloom-effects-ready'));
