const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {mkdirSync}=require('node:fs');
const url=process.env.FOLD_URL||pathToFileURL(__dirname+'/docs/index.html').href;
mkdirSync('tmp/roam',{recursive:true});
async function run(mobile){
 const engine=mobile?webkit:chromium;
 const b=await engine.launch({executablePath:process.env[mobile?'WEBKIT_PATH':'CHROME_PATH'],
   args:!mobile&&process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:[]});
 const errors=[];
 try{
  const width=mobile?390:1440,height=mobile?844:900;
  const p=await b.newPage({viewport:{width,height},hasTouch:mobile});
  p.setDefaultTimeout(Number(process.env.FOLD_QA_TIMEOUT??28000));
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push(r.url()));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  p.on('request',r=>{if(/art\/(views|reveal|build|interior|market|parcel|letter)/.test(r.url()))errors.push(r.url());});
  const state=async(i,view='settled')=>p.waitForSelector('main[data-home="'+i+'"][data-view="'+view+'"]');
  const shot=async label=>p.screenshot({path:'tmp/roam/qa-'+width+'-'+label+'.jpg',quality:90});
  const pointer=async(name,id,x,y)=>p.dispatchEvent('canvas',name,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true});
  async function step(d){
    await p.keyboard.press(d===1?'ArrowRight':'ArrowLeft');
  }
  await p.goto(url);
  assert.equal(await p.locator('nav button').count(),4);
  assert.equal(await p.locator('canvas').count(),1);
  assert.equal(await p.locator('h1,header,footer,canvas+nav span').count(),0);
  await state(0,'building');await p.waitForTimeout(3380);await shot('rooms');
  await state(0);await shot('home');
  const canvas=await p.locator('canvas').elementHandle();
  if(mobile){
     await pointer('pointerdown',21,180,390);
     await pointer('pointermove',21,180,335);
     await state(0,'exploring');
     await pointer('pointerup',21,180,335);
  }else{
     await p.mouse.move(width/2,height/2);
     await p.mouse.wheel(0,129);await state(0,'exploring');
  }
  await p.waitForTimeout(390);await shot('first-gesture');
  await step(1);await state(1,'travelling');await state(1,'building');await state(1);
  await step(-1);await state(0,'travelling');await state(0);
  assert.equal(await canvas.evaluate(c=>document.querySelector('canvas')===c),true);
  if(mobile){
     await pointer('pointerdown',14,111,300);await pointer('pointerdown',15,219,300);
     await pointer('pointermove',15,282,320);await pointer('pointerup',15,282,320);await pointer('pointerup',14,111,300);
  }else{
     await p.mouse.move(800,350);await p.mouse.down();await p.mouse.move(510,494,{steps:12});await p.mouse.up();
     await p.mouse.wheel(0,130);
     await p.keyboard.down('Shift');await p.mouse.down();await p.mouse.move(595,434,{steps:8});await p.mouse.up();await p.keyboard.up('Shift');
  }
  await state(0,'exploring');await p.waitForTimeout(480);await shot('free');
  await p.keyboard.down('e');await p.waitForTimeout(430);await p.keyboard.up('e');
  await p.keyboard.down('w');await p.waitForTimeout(185);await p.keyboard.up('w');
  await shot('roam');
  await p.keyboard.press('Escape');await state(-1);await shot('wide');
  await p.locator('nav button').nth(3).click();await state(3,'travelling');
  await p.locator('nav button').nth(2).click();await state(2,'travelling');
  await p.emulateMedia({reducedMotion:'reduce'});await state(2);
  await p.locator('nav button').nth(3).click();await state(3);await shot('last');
  await p.locator('nav button').nth(3).click();await state(-1);await shot('all');
  const altitude=mode=>p.waitForSelector('main[data-camera="'+mode+'"]');
  async function pinch(start,end){
     const x=width*.5,y=height*.5;
     await pointer('pointerdown',31,x-start,y);await pointer('pointerdown',32,x+start,y);
     for(let j=1;j<=5;j++){
        const t=start+(end-start)*j/5;
        await pointer('pointermove',31,x-t,y);await pointer('pointermove',32,x+t,y);
     }
     await pointer('pointerup',31,x-end,y);await pointer('pointerup',32,x+end,y);
  }
  if(mobile)await pinch(15,175);
  else {await p.mouse.move(width/2,height/2);await p.mouse.wheel(0,-1500);}
  await altitude('street');await shot('eye');
  if(mobile){
     await pointer('pointerdown',33,193,549);await p.waitForTimeout(720);
     await pointer('pointermove',33,216,540);await pointer('pointerup',33,216,540);
  }else{
     await p.keyboard.down('w');await p.waitForTimeout(670);await p.keyboard.up('w');
     // Turn away from the loading bay so the next tap lands on the lane.
     await p.keyboard.down('ArrowRight');await p.waitForTimeout(245);await p.keyboard.up('ArrowRight');
  }
  await altitude('street');await shot('walking');
  await p.mouse.click(width*.84,height*.82);await p.waitForTimeout(390);await shot('destination');
  assert.ok(await p.locator('main[data-camera="street"]:not([data-delivery])').count(),'A ground tap started a delivery');
  if(mobile){await pinch(176,12);}
  else await p.mouse.wheel(0,1530);
  await altitude('air');await shot('map');
  await p.keyboard.press('f');await altitude('street');
  await p.keyboard.press('f');await state(-1);await altitude('air');
  await p.keyboard.press('r');await state(0);
  if(!mobile){
     // Reach the neighbouring plot by dragging alone. Its build should run
     // without a flight, even directly after a replay.
     await p.mouse.move(1340,560);await p.mouse.down();
     await p.mouse.move(128,286,{steps:17});await p.mouse.up();
     await state(1,'exploring');await shot('discovery');
     await p.mouse.move(710,400);await p.mouse.down({button:'right'});
     await p.mouse.move(505,452,{steps:10});await p.mouse.up({button:'right'});
     await state(1,'exploring');await shot('orbit');
     await p.keyboard.press('r');await state(0);
  }
  const walk=new URL(url);walk.searchParams.set('walk','');
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.goto(walk.href);await altitude('street');await p.waitForTimeout(630);await shot('lane');
  await p.keyboard.press('f');await state(-1);await altitude('air');
  await p.keyboard.press('r');await state(0,'travelling');
  const map=new URL(url);map.searchParams.set('map','');
  await p.goto(map.href);
  const area=name=>p.waitForSelector('main[data-area="'+name+'"]');
  await area('county');await state(-1);await shot('county');
  const same=await p.locator('canvas').elementHandle();
  const x=width*(mobile?.248:.338),y=height*(mobile?.429:.384);
  if(mobile)await p.touchscreen.tap(x,y);
  else await p.mouse.click(x,y);
  await area('hills');await state(-1,'exploring');await shot('church');
  if(mobile)await p.touchscreen.tap(width*.5,height*.5);
  else await p.keyboard.press('f');
  await altitude('street');await p.waitForSelector('main[data-village="Bellwick"]');await shot('bellwick');
  await p.keyboard.press('n');
  await p.waitForSelector('main[data-walking-to="Highcombe"]');
  await p.keyboard.down('w');await p.waitForSelector('main[data-walking-to=""]');await p.keyboard.up('w');
  await p.keyboard.press('m');await area('county');await state(-1);
  await p.keyboard.press('f');await altitude('street');await shot('return-lane');
  if(mobile){await pinch(174,12);await pinch(173,12);}
  else {
     await p.mouse.move(width*.5,height*.5);
     await p.mouse.wheel(0,1500);await altitude('air');
     await p.mouse.wheel(0,1300);
  }
  await area('county');
  assert.ok(await same.evaluate(c=>document.querySelector('canvas')===c));
  await p.keyboard.press('Escape');await state(-1);await area('green');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.goto(map.href);await area('county');
  const markers=p.locator('#atlas button:visible');
  await p.waitForSelector('#atlas button');
  assert.equal(await markers.count(),6);
  const wheat=markers.filter({hasText:'Alderford'});
  if(mobile)await wheat.tap();else await wheat.click();
  await p.waitForSelector('main[data-delivery="Wheat from Alderford to Stanton"]');
  await shot('harvest');
  await p.locator('#manifest').click();await p.waitForSelector('main:not([data-delivery])');
  const trade=new URL(url);trade.searchParams.set('trade','bellwick');
  await p.goto(trade.href);await p.waitForSelector('main[data-delivery="Produce from Bellwick to Highcombe"]');
  await shot('trade');await p.keyboard.press('t');await p.waitForSelector('main:not([data-delivery])');
  await p.keyboard.press('m');await area('county');
  assert.equal(await p.locator('#tools button').count(),3);
  async function use(id){const control=p.locator('#'+id);if(mobile)await control.tap();else await control.click();}
  for(const name of ['tractor','pond','orchard','creek','wheat','bees','market','door','mill','eastmere','source','falls','estuary','harbour','ducks','whales','river']){
     await use('discover');await p.waitForSelector('main[data-spot="'+name+'"][data-view="settled"]');
     await shot(name);
  }
  await p.keyboard.press('g');await p.waitForSelector('main[data-spot="tractor"]');
  for(const name of ['sunset','night','morning','noon','auto']){
     if(mobile)await use('daylight');else await p.keyboard.press('l');
     await p.waitForSelector('main[data-time="'+name+'"]');
  }
  await use('discover');await p.waitForSelector('main[data-spot="pond"]');
  for(const name of ['rain','mist','sun','auto']){
     if(mobile)await use('weather');else await p.keyboard.press('v');
     await p.waitForSelector('main[data-weather="'+name+'"]');
     await shot(name);
  }
  await p.keyboard.press('f');await altitude('street');await p.waitForSelector('main:not([data-spot])');
  await p.keyboard.press('m');await area('county');
  assert.equal(await p.locator('output').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log(engine.name(),width,'passed: four icons, build, direct wheel/swipe, street level, walking, ascent, reverse, pan, orbit, keyboard movement, interruption, reduced motion, replay, county panorama, village landing, guided walking, trade markers, following a van, manual takeover, seventeen discoveries, clock and weather');
 }finally{await b.close();}
}
run(false).then(()=>run(true)).catch(e=>{console.error(e);process.exitCode=1;});
