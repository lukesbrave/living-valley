const {buildSync}=require('esbuild');
const path=require('node:path');
const fs=require('node:fs');
const target=path.resolve(__dirname,'../../docs');
const notices=['../LICENSE','three.LICENSE.txt'];
fs.copyFileSync(path.resolve(require.resolve('three'),'../../LICENSE'),path.join(target,'three.LICENSE.txt'));
const banner={js:notices.map(file=>'/*!\n'+fs.readFileSync(path.join(target,file),'utf8').trim()+'\n*/').join('\n')};
buildSync({banner,entryPoints:[path.join(__dirname,'main.js')],bundle:true,minify:true,supported:{'template-literal':false},format:'iife',target:'es2021',outfile:path.join(target,'green.js')});
