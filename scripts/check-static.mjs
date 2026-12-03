import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const files=fs.readdirSync('dist').filter(n=>/\.(mjs|js)$/.test(n));
for(const f of files){
 const p=path.join('dist',f);execFileSync(process.execPath,['--check',p]);
 for(const m of fs.readFileSync(p,'utf8').matchAll(/(?:from\s*|import\s*)['"](\.\.?\/[^'"?#]+)['"]/g)){
  if(!fs.existsSync(path.resolve('dist',m[1])))throw Error(`${f}: missing ${m[1]}`);
 }
}
for(const ref of fs.readFileSync('dist/index.html','utf8').matchAll(/(?:src|href)="([^"#?]+)"/g)){
 if(/^(https?:|data:|#)/.test(ref[1]))continue;
 if(!fs.existsSync(path.join('dist',ref[1])))throw Error('Missing HTML asset '+ref[1]);
}
if(!fs.existsSync('dist/assets/showroom-mclaren.webp'))throw Error('Missing fallback render');
console.log(`Static package verified: ${files.length} JavaScript modules, local imports and HTML assets.`);
