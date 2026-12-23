// Frame-accurate export of the live WebGL canvas without the icon row.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const meadows=process.argv.includes('--meadows');
const coast=process.argv.includes('--coast');
const fps=meadows||coast?24:30;
const trade=process.argv.includes('--trade');
const hike=process.argv.includes('--lanes');
const valley=process.argv.includes('--map');
const street=valley||process.argv.includes('--walk');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:[]});
 const dir=resolve(__dirname,'../../tmp/roam');
 fs.mkdirSync(dir,{recursive:true});
 const video=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate',String(fps),'-f','image2pipe','-vcodec','mjpeg','-i','-','-an','-vf','scale=1920:1080:out_color_matrix=bt709:flags=lanczos,setsar=1,format=yuv420p','-threads','4','-c:v','libx264','-preset','fast','-crf',trade||meadows||coast?'19':'16','-movflags','+faststart','-colorspace','bt709',dir+(coast?'/coast.mp4':meadows?'/meadows.mp4':trade?'/bread.mp4':hike?'/lanes.mp4':valley?'/valley.mp4':street?'/walk.mp4':'/open.mp4')],{stdio:['pipe','ignore','inherit']});
 const errors=[];
 try{
    const page=await b.newPage({viewport:{width:1920,height:1080}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.addInitScript(()=>{
       const callbacks=[];
       window.requestAnimationFrame=fn=>callbacks.push(fn);
       window.nextFrame=t=>{
          const canvas=document.querySelector('canvas');
          if(!callbacks.length)return null;
          callbacks.splice(0).forEach(fn=>fn(t));
          return [canvas.toDataURL('image/jpeg',.967).split(',')[1],document.querySelector('main').dataset.view];
       };
    });
    if(!meadows&&!coast)await page.goto(pathToFileURL(resolve(__dirname,'../../docs/index.html')).href+(trade?'?trade=alderford':hike?'?walk=alderford':''));
    let n=0;
    async function frame(){
       let result=null;
       for(let i=0;i<300&&!result;i++){
          result=await page.evaluate(t=>window.nextFrame(t),1000*n/fps);
          if(!result)await new Promise(r=>setTimeout(r,20));
       }
       if(!result||errors.length)throw Error('Recording failed '+JSON.stringify(errors));
       const [encoded,phase]=result;
       const jpeg=Buffer.from(encoded,'base64');
       if(n%24===0)fs.writeFileSync(dir+(coast?'/sea':meadows?'/m':trade?'/r':hike?'/l':valley?'/v':street?'/w':'/f')+String(n).padStart(4,'0')+'.jpg',jpeg);
       if(!video.stdin.write(jpeg))await once(video.stdin,'drain');
       if(n%90===0)console.log(n,phase,new Date().toISOString());
       n++;
       return phase;
    }
    if(coast){
       const url=pathToFileURL(resolve(__dirname,'../../docs/index.html')).href;
       await page.goto(url+'?spot=river&weather=sun');
       for(let j=0;j<62*fps;j++)await frame();
    }else if(meadows){
       const url=pathToFileURL(resolve(__dirname,'../../docs/index.html')).href;
       // A silent reel of the real scene. Each shot gets the same
       // fixed-step treatment as the house assembly film.
       for(const [view,seconds,action] of [
          ['spot=tractor',4.5],['spot=wheat&time=morning',2.5],['spot=bees',3.5],
          ['spot=orchard',4.5],['spot=creek&weather=rain',3.5],
          ['spot=pond&time=sunset',5,'l'],['walk=bellwick&time=night',5.5]
       ]){
          await page.goto(url+'?'+view);
          for(let i=0;i<seconds*fps;i++){
             if(i===2*fps&&action)await page.keyboard.press(action);
             await frame();
          }
       }
    }else if(trade){
       const names=['Wheat from Alderford to Stanton','Flour from Stanton to The Green',
          'Bread from The Green to Bellwick','Produce from Bellwick to Highcombe'];
       for(let j=0;j<90*fps;j++){
          await frame();
          if(j%(29*fps)===2){
             const expected=names[Math.floor(j/(29*fps))];
             const actual=await page.locator('main').getAttribute('data-delivery');
             if(actual!==expected)throw Error(actual+' instead of '+expected);
          }
       }
    }else if(hike){
       const play=async count=>{for(let i=0;i<count;i++)await frame();};
       const main=page.locator('main');
       await play(69);
       await page.keyboard.down('Shift');
       await page.keyboard.press('n');
       await play(15);
       if(await main.getAttribute('data-walking-to')!=='Stanton')throw Error('Missed the lane from Alderford');
       while(await main.getAttribute('data-walking-to')){
          await play(15);
          if(n>1590)throw Error('The walker did not reach Stanton');
       }
       await page.keyboard.up('Shift');
       if(await main.getAttribute('data-village')!=='Stanton')throw Error('Walk interrupted');
       await play(50);
    }else if(street){
       // Start the demonstration with all four cottages already assembled.
       await page.emulateMedia({reducedMotion:'reduce'});
       for(const key of ['1','2','3','4','Escape']){
          await page.keyboard.press(key);
          for(let j=0;j<300;j++){
             if(await page.evaluate(()=>window.nextFrame(0)?.[1]==='settled'))break;
             await new Promise(r=>setTimeout(r,20));
          }
       }
       if(valley){await page.keyboard.press('f');await page.evaluate(()=>window.nextFrame(0));}
       await page.emulateMedia({reducedMotion:'no-preference'});
       const play=async count=>{for(let i=0;i<count;i++)await frame();};
       const key=async (name,count)=>{
          await page.keyboard.down(name);await play(count);await page.keyboard.up(name);
       };
       await page.mouse.move(960,540);
       if(valley){
          await play(15);await key('w',54);await play(17);
          await page.keyboard.press('m');await play(175);
          await page.mouse.click(628,455);await play(108);
          if(await page.locator('main').getAttribute('data-area')!=='hills')throw Error('Missed Bellwick');
          await page.keyboard.press('m');await play(133);
          if(await page.locator('main').getAttribute('data-area')!=='county')throw Error('Missed valley');
       }else{
          await play(25);
          await page.keyboard.press('f');await play(59);
          await key('w',49);await play(9);
          // Look left across the garden, then turn back towards the lane.
          await key('q',17);await play(29);
          await key('e',25);await play(10);
          await key('w',49);await play(14);
          await key('q',8);await play(8);
          await key('-',55);await play(55);
          if(await page.locator('main').getAttribute('data-camera')!=='air')throw Error('Camera did not return to the air');
       }
    }else for(let i=0;i<5;i++){
       if(i)await page.keyboard.press('ArrowDown');
       let frames=0;
       while(await frame()!=='settled')if(++frames>360)throw Error('Tour did not settle');
       for(let j=0;j<(i===4?101:43);j++)await frame();
    }
    console.log('Complete',n,errors);
 }finally{
    const done=once(video,'close');video.stdin.end();await b.close();
    const [code]=await done;if(code)throw Error('ffmpeg '+code);
 }
})();
