const key='threadloom-pause-fx';
export function createMotionPreference(env){
 const media=env.matchMedia('(prefers-reduced-motion: reduce)');
 const read=()=>{try{return env.localStorage.getItem(key)==='1';}catch{return false;}};
 let manual=read();
 const subscribers=new Set();
 const emit=()=>{for(const fn of subscribers)fn();};
 const onStorage=e=>{if(e.key===key||e.key===null){manual=read();emit();}};
 media.addEventListener('change',emit);env.addEventListener('storage',onStorage);
 return {
  isPaused:()=>manual||media.matches,
  isSystemPaused:()=>media.matches,
  setPaused(value){manual=Boolean(value);try{env.localStorage.setItem(key,manual?'1':'0');}catch{}emit();},
  subscribe(fn){subscribers.add(fn);return()=>subscribers.delete(fn);}
 };
}
// Both separately bundled entry points share the same store in a page.
const slot=Symbol.for('threadloom.motion-preference');
export const motion=typeof window==='undefined'?null:(window[slot]??=createMotionPreference(window));

