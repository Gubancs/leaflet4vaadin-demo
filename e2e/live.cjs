const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium, webkit } = require('playwright');

const url = process.env.DEMO_URL || 'http://127.0.0.1:8080';
const output = 'target/screenshots';
fs.mkdirSync(output, {recursive:true});

async function smoke(engine, mobile) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: mobile ? {width:390,height:844} : {width:1440,height:900},
      deviceScaleFactor: mobile ? 2 : 1, hasTouch: mobile, isMobile: mobile, reducedMotion:'reduce'
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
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
    await button('Heatmap').click();
    await page.locator('#demo-map canvas').waitFor();
    await page.getByRole('link',{name:'Open playground'}).click();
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
    await button('Zoom in').click();
    await page.getByText('Z 16',{exact:true}).waitFor();
    await button('Zoom out').click();
    await page.getByText('Z 15',{exact:true}).waitFor();
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}

(async () => {
  await smoke(chromium, false);
  await smoke(webkit, true);
})().catch(error => { console.error(error); process.exitCode = 1; });
