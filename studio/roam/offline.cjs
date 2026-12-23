// Build a single HTML file including the models, scripts, icons and Three.js licence.
const {readFileSync,writeFileSync,mkdirSync}=require('node:fs');
const {resolve}=require('node:path');
const root=resolve(__dirname,'../..');
const file=name=>readFileSync(resolve(root,'docs',name));
let page=file('index.html').toString();
const scripts=['miniatures.js','lightmaps.js','green.js'].map(name=>'<script>'+file(name).toString().replace(/<\/script/gi,'<\\/script')+'</script>');
page=page.replace(/<script defer[^\n]+\n/g,'');
page=page.replace(/<link rel="stylesheet" href="field\.css(?:\?[^"]*)?">/,()=>'<style>'+file('field.css')+'</style>');
page=page.replace(/(src|href)="(art\/[\w-]+\.webp|mark\.svg)"/g,(_,attr,name)=>
  attr+'="data:image/'+(name.endsWith('svg')?'svg+xml':'webp')+';base64,'+file(name).toString('base64')+'"');
page=page.replace('<link rel="preload" href="valley.jpg" as="image">','');
page=page.replace('src="valley.jpg"', 'src="data:image/jpeg;base64,'+file('valley.jpg').toString('base64')+'"');
page=page.replace('</body>',()=>scripts.join('\n')+'\n<!-- '+readFileSync(resolve(root,'LICENSE'),'utf8')+'\nThree.js\n'+file('three.LICENSE.txt')+' -->\n</body>');
mkdirSync(resolve(root,'tmp/roam'),{recursive:true});
writeFileSync(resolve(root,'tmp/roam/Living-Valley.html'),page);
