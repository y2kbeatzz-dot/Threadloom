'use strict';
(() => {
 const routes=Object.freeze({editor:'editor',collection:'my-boards',public:'gallery',detail:'board'});
 const sections=['editor','collection','public','detail'];
 const links={editor:'editTab',collection:'collectionTab',public:'galleryTab',detail:'galleryTab'};
 const listeners=new Set();
 let selected=null, canShowDetail=false;
 const route=()=>Object.keys(routes).find(id=>routes[id]===location.hash.slice(1))||'public';
 const show=(id,force=false)=>{
  if(!sections.includes(id))id='public';
  if(id==='detail'&&!canShowDetail)id='public';
  const previous=selected;if(previous===id&&!force)return;
  selected=id;document.documentElement.dataset.route=id;
  for(const section of sections)document.getElementById(section).hidden=section!==id;
  for(const nav of ['editTab','collectionTab','galleryTab']){
   const tab=document.getElementById(nav);if(nav===links[id])tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');
  }
  if(previous&&previous!==id)window.scrollTo(0,0);
  for(const cb of listeners)cb(id);
 };
 window.ThreadloomNav={
  current(){return selected;},
  go(id){if(id==='detail')canShowDetail=true;if(routes[id]&&location.hash!=='#'+routes[id])history.pushState(null,'','#'+routes[id]);show(id);},
  onChange(cb){listeners.add(cb);cb(selected||'public');return()=>listeners.delete(cb);}
 };
 for(const id of ['editTab','collectionTab','galleryTab','backGallery']){
  document.getElementById(id).addEventListener('click',event=>{
   if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   event.preventDefault();window.ThreadloomNav.go({editTab:'editor',collectionTab:'collection',galleryTab:'public',backGallery:'public'}[id]);
  });
 }
 addEventListener('hashchange',()=>show(route()));addEventListener('popstate',()=>show(route()));
 show(route());
})();

