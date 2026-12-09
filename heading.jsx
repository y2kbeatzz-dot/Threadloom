import React from 'react';
import { createRoot } from 'react-dom/client';
import GradientText from './vendor/react-bits/GradientText.jsx';
import { motion } from './motion-preference.mjs';
const slot=document.querySelector('[data-react-bits-heading]');
if(slot){
 const root=createRoot(slot);
 const paint=()=>{const accent=getComputedStyle(document.documentElement).getPropertyValue('--active-accent').trim()||'#a5e7bd';root.render(motion.isPaused()?<span className="loom-static-highlight">dots.</span>:<GradientText colors={[accent,'#f0f7ff','#b9a4f1']} animationSpeed={10} scale={2.8} pauseOnHover>dots.</GradientText>);};
 paint();motion.subscribe(paint);
 const watch=new MutationObserver(paint);watch.observe(document.documentElement,{attributes:true,attributeFilter:['data-palette','style']});
}

