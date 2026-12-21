// Isolated DOM integration test with real Java-generated Flow properties and npm distributions.
// Production CI exercises the same controls against the live Boot server.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const read = file => fs.readFileSync(file, 'utf8');
const asset = 'src/main/resources/META-INF/resources/';
const addon = '../leaflet4vaadin/' + asset + 'frontend/leaflet4vaadin/';
const dist = item => read(require.resolve(item));
const code = file => read(file).replace(/^import .*$/gm, '');
const scenes = JSON.parse(read('target/scenes.json'));
const css = [dist('leaflet/dist/leaflet.css'), dist('leaflet.markercluster/dist/MarkerCluster.css'),
  dist('leaflet.markercluster/dist/MarkerCluster.Default.css'), read(addon + 'leaflet-map.css')];
const scripts = ['leaflet','leaflet.markercluster','leaflet.heat'].map(dist);
const svg = asset + 'maps/budapest.svg';
if (fs.existsSync(svg)) {
  const uri = 'data:image/svg+xml;base64,' + fs.readFileSync(svg).toString('base64');
  for (const scene of Object.values(scenes)) scene.mapLayers = scene.mapLayers.replace('./maps/budapest.svg', uri);
}
css.push(read('src/main/frontend/playground.css'));
scripts.push('(() => {' + code(addon + 'map-tools.js').replace('export function','function') + '\n' + code(addon + 'leaflet-map.js') + '})();');
scripts.push(code('src/main/frontend/export-map.js').replace('export async', 'async'));
scripts.push('(() => {' + code('src/main/frontend/playground.js') + '})();');
const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Leaflet4Vaadin · Local client preview</title>
<style>body {margin:0}leaflet-map{display:block;width:100%;height:100%}${css.join('\n')}</style>
<map-playground><leaflet-map></leaflet-map></map-playground>
${scripts.map(js => '<script>' + js + '\n</script>').join('\n')}
<script>
const app = document.querySelector('map-playground');
const element = document.querySelector('leaflet-map');
const examples = window.scenes = ${JSON.stringify(scenes)};
let serial = 0;
let current, layers, count;
const tileSource = {url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png', opacity:1,
  attribution:'© OpenStreetMap contributors'};
element.addEventListener('leaflet-ready', e => window.instance = e.detail.map);
element.addEventListener('leaflet-event', ({detail: {type,id,lat,lng}}) => {
  if (current !== 'markers') return;
  if (type === 'DRAG_END') {
    const pin = layers.find(layer => layer.id === id);
    if (pin) pin.point = {lat,lng};
  }
  if (type !== 'CLICK' || id || count >= 40) return;
  const title = 'Custom pin ' + (++count);
  layers.push({...layers.find(layer => layer.type === 'marker'), id:'demo-' + count, label:'+',
      title, tooltip:title, popup:title, point:{lat,lng}});
  element.mapLayers = JSON.stringify(layers);
});
app.$server = {
  selectExample(name, streets = false) {
    current = name;
    count = 0;
    const scene = examples[name];
    layers = JSON.parse(scene.mapLayers).filter(layer => !streets || layer.type !== 'image');
    Object.assign(element, scene, {baseTiles:JSON.stringify(streets ? tileSource : null),
      mapLayers:JSON.stringify(layers), mapView:JSON.stringify({...JSON.parse(scene.mapView),revision:++serial})});
    app.activeExample = name;
    app.streetMap = streets;
  },
  navigate(action) {
    const view = JSON.parse(examples.route.mapView);
    if (action !== 'home') {
      view.center = instance.getCenter();
      view.zoom = Math.max(14,Math.min(18,instance.getZoom() + (action === 'in' ? 1 : -1)));
    }
    view.revision = ++serial;
    element.mapView = JSON.stringify(view);
  }
};
app.$server.selectExample('route');
</script>`;
fs.writeFileSync('target/fixture.html', fixture);
if (!process.env.FIXTURE_ONLY) (async () => {
  fs.mkdirSync('target/gallery',{recursive:true});
  const browser = await (process.env.BROWSER === 'webkit' ? webkit : chromium).launch();
  try {
    const errors = [];
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, hasTouch:true, reducedMotion:'reduce'});
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    page.setDefaultTimeout(5000);
    await page.goto(require('node:url').pathToFileURL(path.resolve('target/fixture.html')).href);
    await page.waitForSelector('.l4v-pin');
    assert.equal(await page.locator('.l4v-pin').count(), 5);
    await page.locator('.l4v-pin').first().tap();
    await page.waitForSelector('.leaflet-popup-content');
    assert.match(await page.locator('.leaflet-popup-content').innerText(),/Parliament/);
    await page.evaluate(() => element.hidePopup());
    await page.evaluate(() => element.showPopup(JSON.parse(examples.route.mapLayers)[4].id));
    await page.locator('.leaflet-popup-content').filter({hasText:'Shoes on the Danube'}).waitFor();
    await page.evaluate(() => element.hidePopup());
    for (const [name, selector] of Object.entries({route: '.l4v-pin', geojson:'.leaflet-overlay-pane path', markers:'.l4v-pin', clusters:'.marker-cluster', heat:'canvas'})) {
      await page.evaluate(key => app.$server.selectExample(key), name);
      await page.waitForSelector(selector);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(()=>resolve()))));
      await page.screenshot({path: 'target/gallery/' + name + '.png'});
    }
    await page.evaluate(() => {element.remove(); app.appendChild(element);});
    await page.waitForSelector('canvas');
    assert.equal(await page.locator('.l4v-surface').count(),1);
    assert.deepEqual(errors,[]);
    console.log('Leaflet DOM fixture passed', await page.evaluate(() => L.version));
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode = 1;});
