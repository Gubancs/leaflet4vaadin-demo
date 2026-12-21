const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium, webkit } = require('playwright');

const url = process.env.DEMO_URL || 'http://127.0.0.1:8080';
const output = 'target/screenshots';
fs.mkdirSync(output, {recursive:true});

// The zoom label changes before the server receives the resulting map events.
// A previous load's networkidle state cannot tell us when these calls have completed.
async function zoomAndWait(page, action, level) {
  const reported = page.waitForEvent('requestfinished', request =>
    new URL(request.url()).searchParams.get('v-r') === 'uidl'
    && request.postData()?.includes('MOVE_END'));
  await Promise.all([
    reported,
    action.click(),
    page.getByText('Z ' + level, {exact:true}).waitFor()
  ]);
}

async function smoke(engine, mobile) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: mobile ? {width:390,height:844} : {width:1440,height:900},
      deviceScaleFactor: mobile ? 2 : 1, hasTouch: mobile, isMobile: mobile, reducedMotion:'reduce'
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(new URL(page.url()).pathname + ' ' + (error.stack || error.message)));
    page.on('console', msg => { if (msg.type()==='error') console.error(msg.text().slice(0,240)); });
    page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
    const button = name => page.getByRole('button',{name,exact:true});
    const pins = page.locator('.l4v-pin');
    const capture = async name => {
      await page.locator('.leaflet-image-layer').evaluate(img => img.decode());
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({path:output + '/' + name + '.png',animations:'disabled'});
    };
    await page.goto(url);
    await page.locator('#demo-map .l4v-pin').nth(4).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({path:output + (mobile ? '/landing-mobile.png' : '/landing.png'),animations:'disabled'});
    await button('Markers').click();
    await button('Full view').click();
    assert.match(await page.locator('#sample').innerText(),/class PinsView/);
    await button('Tools').click();
    await page.getByRole('searchbox').fill('castle');
    await page.locator('.l4v-results').getByRole('button',{name:'Buda Castle'}).click();
    await page.locator('.leaflet-popup-content').filter({hasText:'Buda Castle'}).waitFor();
    await button('Heatmap').click();
    await page.locator('#demo-map canvas').waitFor();
    await page.getByRole('link',{name:'Open Vaadin demo',exact:true}).first().click();
    await page.waitForURL('**/playground');
    try {
      await pins.nth(4).waitFor();
    } catch (error) {
      console.error(page.url(), errors, (await page.locator('body').innerText()).slice(0,800));
      await page.screenshot({path:output + '/playground-failure.png'});
      throw error;
    }
    assert.equal(await pins.count(),5);
    assert.equal(await page.locator('leaflet-map').count(),1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await page.locator('.runtime').textContent(), 'Leaflet 1.9.4 · Vaadin Flow');
    await capture(mobile ? 'mobile' : 'route');
    if (!mobile) {
      const download = page.waitForEvent('download');
      await button('Export illustrated map as PNG').click();
      const png = await download;
      assert.equal(png.suggestedFilename(), 'budapest-route.png');
      const path = output + '/' + png.suggestedFilename();
      await png.saveAs(path);
      assert.equal(fs.readFileSync(path).subarray(1,4).toString('ascii'), 'PNG');
    }
    if (mobile) await pins.first().tap();
    else await pins.first().click();
    await page.locator('.leaflet-popup-content').filter({hasText:'Parliament'}).waitFor();
    await button('View Java code').click();
    await page.getByRole('dialog').waitFor();
    assert.ok(await page.getByRole('dialog').evaluate(el => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }));
    if (!mobile) await capture('java');
    await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
    await button('Markers').click();
    await page.getByText('Drop a pin',{exact:true}).waitFor();
    await pins.nth(4).waitFor();
    const surface = page.locator('.l4v-surface');
    const box = await surface.boundingBox();
    const position = {x:Math.floor(box.width * .42),y:Math.floor(box.height * .44)};
    if (mobile) await surface.tap({position});
    else await surface.click({position});
    await pins.nth(5).waitFor();
    assert.equal(await pins.count(),6);
    await button('Reset map').click();
    await pins.nth(5).waitFor({state:'detached'});
    await button('GeoJSON').click();
    await page.locator('.leaflet-overlay-pane path').nth(3).waitFor();
    if (!mobile) await capture('geojson');
    await button('Clustering').click();
    await page.locator('.marker-cluster').first().waitFor();
    if (!mobile) await capture('clusters');
    await button('Heatmap').click();
    await page.locator('canvas.leaflet-heatmap-layer').waitFor();
    await button('Toggle dark mode').click();
    await capture(mobile ? 'mobile-night' : 'heat');
    await zoomAndWait(page, button('Zoom in'), 16);
    await zoomAndWait(page, button('Zoom out'), 15);
    assert.deepEqual(errors, [], 'Playground errors before navigating to the editor');
    await page.goto(url + '/editor');
    const toolbar = page.locator('.leaflet-draw-toolbar').first();
    await toolbar.waitFor({timeout:15000});
    const toggle = page.locator('vaadin-drawer-toggle');
    await toggle.click();
    const back = page.getByRole('link',{name:'Back to examples'});
    await back.waitFor();
    await back.click({trial:true, timeout:5000});
    if (mobile) await page.keyboard.press('Escape');
    if (await page.locator('vaadin-app-layout[drawer-opened]').count()) await toggle.click();
    await button('View GeoJSON').click();
    await page.getByText('Draw a line, polygon or rectangle on the map.').waitFor();
    await button('Close details').click({timeout:5000});
    await page.locator('.l4v-pin').click({timeout:5000});
    await button('Show coordinates').click();
    await page.getByText('Buda Castle · 47.4961, 19.0396').waitFor();
    await button('Close details').click();
    if (!mobile) {
      await page.locator('.leaflet-draw-draw-rectangle').click();
      const bounds = await page.locator('.l4v-surface').boundingBox();
      await page.mouse.move(bounds.x + 260, bounds.y + 250);
      await page.mouse.down();
      await page.mouse.move(bounds.x + 510, bounds.y + 470, {steps:18});
      await page.mouse.up();
      await page.locator('.leaflet-overlay-pane path').first().waitFor();
      await capture('editor');
      await button('View GeoJSON').click();
      await page.locator('pre').filter({hasText:'Polygon'}).waitFor({timeout:5000});
      await button('Close details').click();
    }
    assert.deepEqual(errors,[]);

  } finally { await browser.close(); }
}

(async () => {
  await smoke(chromium, false);
  await smoke(webkit, true);
})().catch(error => { console.error(error); process.exitCode = 1; });
