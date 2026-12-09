import fs from 'node:fs';
const data=['app.html','app.js'].map(x=>JSON.stringify(fs.readFileSync(x,'utf8')));
const out=fs.readFileSync('handler.mjs','utf8')+'\nexport default createHandler('+data.join(',')+');\n';
fs.mkdirSync('dist/server',{recursive:true});
fs.writeFileSync('dist/server/index.js',out);
fs.mkdirSync('dist/drizzle',{recursive:true});
for(const [i,stmt] of fs.readFileSync('schema.sql','utf8').split(';').filter(x=>x.trim()).entries())fs.writeFileSync('dist/drizzle/'+String(i).padStart(4,'0')+'.sql',stmt.trim()+';\n');
