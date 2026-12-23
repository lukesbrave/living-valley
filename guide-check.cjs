// Exercise the public controls with actual touch events and WebGL.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { mkdirSync } = require('node:fs');

const url = process.env.FOLD_URL || pathToFileURL(__dirname + '/docs/index.html').href;
mkdirSync('tmp/roam', { recursive: true });

async function check(mobile) {
  const engine = mobile ? webkit : chromium;
  const browser = await engine.launch({
    executablePath: process.env[mobile ? 'WEBKIT_PATH' : 'CHROME_PATH'],
    args: !mobile && process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : []
  });
  const failures = [];
  try {
    const page = await browser.newPage({
      viewport: mobile ? {width:390,height:844} : {width:1280,height:800},
      hasTouch: mobile,
      reducedMotion: 'reduce'
    });
    page.setDefaultTimeout(45000);
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => { if (response.status() >= 400) failures.push(response.url()); });
    const click = selector => mobile ? page.tap(selector) : page.click(selector);
    const ready = () => page.waitForSelector('main:not([inert])[data-view]');
    const capture = label => page.screenshot({path:'tmp/roam/'+engine.name()+'-'+label+'.jpg',quality:89});
    async function use(action, state) {
      await click('#guide-open');
      await page.waitForSelector('#guide[open]');
      await click('#guide [value="'+action+'"]');
      await page.waitForSelector('main'+state);
      assert.equal(await page.locator('#guide[open]').count(), 0);
    }
    await page.goto(url);
    await ready();
    await click('#guide-open');
    await capture('guide');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#guide', {state:'hidden'});
    await use('map','[data-area="county"]');
    await capture('overview');
    await use('market','[data-spot="market"]');
    await use('walk','[data-camera="street"]');
    await use('walk','[data-camera="air"]');
    await use('bread','[data-delivery^="Bread"]');
    await use('river','[data-spot="river"]:not([data-delivery])');
    await use('replay','[data-home="-1"][data-area="hills"][data-view="settled"]:not([data-spot]):not([data-village="Lane"])');
    await use('map','[data-area="county"]');
    await use('replay','[data-home="0"]');
    for (const [query,selector] of [
      ['?walk=bellwick','[data-camera="street"][data-village="Bellwick"]'],
      ['?spot=river','[data-spot="river"]'],
      ['?walk=dock','[data-camera="street"]']
    ]) {
      await page.goto(new URL(query,url).href);
      await ready();
      await page.waitForSelector('main'+selector);
      assert.equal(await page.locator('#arrival').count(),0);
    }
    await capture('dock');
    assert.deepEqual(failures, []);
    console.log(engine.name(), 'passed guide, map, market, street, bread round, river, replay and shared URLs');
  } finally {
    await browser.close();
  }
}
check(false).then(()=>check(true)).catch(error=>{console.error(error);process.exitCode=1});
