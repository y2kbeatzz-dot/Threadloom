'use strict';
const $=id=>document.getElementById(id);
const el=(tag,v)=>{const n=document.createElement(tag);if(v)n.textContent=v;return n;};
const url=(()=>{try{const x=new URL(window.THREADLOOM_API_ORIGIN);return x.protocol==='https:'&&x.pathname==='/'&&!x.username&&!x.password&&!x.search&&!x.hash?x.origin:'';}catch{return '';}})();
let key='';
const say=value=>$('notice').textContent=value;
async function request(path,body){
 if(!url)throw Error('The gallery backend is not connected.');
 const r=await fetch(url+'/api/owner/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+key,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,referrerPolicy:'no-referrer'});
 const a=await r.json();if(!r.ok)throw Error(r.status===404?'The moderator key was not recognized.':a.error||'Try again.');return a;
}
const button=(name,fn)=>{const b=el('button',name);b.onclick=fn;return b;};
async function refresh(){
 try{
  const q=await request('queue');$('queue').hidden=false;$('staff').hidden=!q.owner;$('signIn').hidden=true;
  const list=$('reports');list.replaceChildren();say(q.paused?'Public posting is paused.':'Public posting is open.');
  if(!q.reports.length)list.append(el('p','No open reports.'));
  for(const r of q.reports){const a=el('article');a.append(el('h3',r.kind+' · '+r.reason),el('p',new Date(r.created).toLocaleString()),el('pre',r.excerpt||'Content no longer available.'));
   for(const action of ['remove','dismiss'])a.append(button(action==='remove'?'Remove content':'Dismiss report',async()=>{if(!confirm(action==='remove'?'Remove this item from public view?':'Dismiss this report without removing the content?'))return;try{await request('resolve',{id:r.id,action});await refresh();}catch(e){say(e.message);}}));
   list.append(a);
  }
  if(q.owner){const a=await request('staff'),list=$('staffList');list.replaceChildren();for(const m of a.staff){const row=el('article');row.append(el('b',m.name),el('p',m.active?'Active':'Revoked'));if(m.active)row.append(button('Revoke key',async()=>{if(!confirm('Revoke access for this moderator?'))return;try{await request('staff',{action:'revoke',id:m.id});await refresh();}catch(e){say(e.message);}}));list.append(row);}}
 }catch(e){say(e.message);}
}
$('signIn').onsubmit=e=>{e.preventDefault();key=$('key').value.trim();$('key').value='';refresh();};
$('refresh').onclick=refresh;
$('lock').onclick=()=>{key='';$('staffKey').value='';$('newKey').hidden=true;$('reports').replaceChildren();$('staffList').replaceChildren();$('queue').hidden=true;$('staff').hidden=true;$('signIn').hidden=false;say('Locked.');};
$('newStaff').onsubmit=async e=>{e.preventDefault();try{const a=await request('staff',{action:'create',name:$('staffName').value.trim()});$('staffName').value='';$('staffKey').value=a.key;$('newKey').hidden=false;await refresh();}catch(e){say(e.message);}};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('staffKey').value);say('Moderator key copied.');}catch{$('staffKey').select();}};
$('hideKey').onclick=()=>{$('staffKey').value='';$('newKey').hidden=true;};
