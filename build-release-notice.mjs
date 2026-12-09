import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const notes=JSON.parse(fs.readFileSync('release-notes.json','utf8'));
const git=(...args)=>{try{return execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{return '';}};
const current=process.env.GITHUB_SHA||git('rev-parse','HEAD')||'local-preview';
const editedAt=git('log','-1','--format=%H','--','release-notes.json');
const describesThisBuild=!editedAt||current===editedAt;
const release={id:current.slice(0,16),title:notes.title,items:describesThisBuild?notes.items:['Threadloom has been updated.']};
fs.mkdirSync('_site',{recursive:true});
fs.writeFileSync('_site/site-update.js','window.THREADLOOM_RELEASE = '+JSON.stringify(release)+';\n');

const html='_site/index.html';
if(fs.existsSync(html))fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace(/site-update\.js\?v=[^"]+/, 'site-update.js?v='+encodeURIComponent(release.id)));
