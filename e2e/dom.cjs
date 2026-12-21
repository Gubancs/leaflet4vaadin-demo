// Exercise the real Leaflet client without a browser process or network.
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');
const { createCanvas, loadImage, Path2D } = require('@napi-rs/canvas');
const assert = require('node:assert/strict');
const errors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', error => {
  if (error.type !== 'css-parsing') {
    console.error(error.message, error.cause?.stack);
    errors.push(error.message);
  }
});
const {execFileSync} = require('node:child_process');
const gallery = process.env.EXPORT_GALLERY;
const canvases = new WeakMap();
let background;
const dom = new JSDOM(fs.readFileSync('target/fixture.html','utf8'), {
  runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole, url: 'https://localhost/',
  beforeParse(w) {
    w.ResizeObserver = class { observe(){} disconnect(){} };
    w.SVGSVGElement.prototype.createSVGRect = () => ({});
    for (const [field, size] of [['clientWidth',1106], ['clientHeight',826]]) {
      Object.defineProperty(w.HTMLElement.prototype, field, {get: () => size});
    }
    w.Path2D = Path2D;
    // jsdom has no layout or image decoder. Rasterize the exact SVG viewport with librsvg.
    w.HTMLImageElement.prototype.decode = async function() {
      if (!background) {
        const original = fs.readFileSync('src/main/resources/META-INF/resources/maps/budapest.svg', 'utf8');
        const svg = original.replace('width="5592" height="5382" viewBox="-2796 -2691 5592 5382"',
             'width="2212" height="1652" viewBox="-553 -413 1106 826"');
        const png = execFileSync('rsvg-convert',[], {input:svg,maxBuffer:16000000});
        background = await loadImage(png);
      }
    };
    for (const key of ['width','height']) {
      const proto = w.HTMLCanvasElement.prototype;
      const descriptor = Object.getOwnPropertyDescriptor(proto,key);
      Object.defineProperty(proto,key,{...descriptor,set(value) {
        descriptor.set.call(this,value);
        const bitmap = canvases.get(this);
        if (bitmap) bitmap[key] = value;
      }});
    }
    w.HTMLCanvasElement.prototype.getContext = function() {
      if (!canvases.has(this)) {
        const canvas = createCanvas(this.width, this.height);
        canvases.set(this,canvas);
        const context = canvas.getContext('2d');
        // Browser Canvas coerces string stop positions to numbers. Native Canvas needs explicit conversion.
        const linear = context.createLinearGradient.bind(context);
        context.createLinearGradient = (...args) => {
          const gradient = linear(...args);
          const add = gradient.addColorStop.bind(gradient);
          gradient.addColorStop = (offset, color) => add(Number(offset),color);
          return gradient;
        };
        const draw = context.drawImage.bind(context);
        context.drawImage = (source,...args) => source instanceof w.HTMLImageElement
          ? draw(background,0,0,1106,826) : draw(canvases.get(source) ?? source,...args);
      }
      return canvases.get(this).getContext('2d');
    };
  }
});
const w = dom.window;
const one = selector => w.document.querySelector(selector);
const many = selector => w.document.querySelectorAll(selector);
const next = () => new Promise(resolve => w.requestAnimationFrame(() => w.requestAnimationFrame(() => resolve())));
(async () => {
  const element = one('leaflet-map');
  const app = one('map-playground');
  const log = [];
  element.addEventListener('leaflet-event', e => log.push(e.detail));
  await next();
  assert.equal(many('.l4v-pin').length,5);
  assert.equal(many('.landmark').length,5);
  assert.equal(w.instance.getZoom(),15);
  assert.equal(log[0].type,'READY');
  const pin = one('.l4v-pin');
  pin.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  assert.match(one('.leaflet-popup-content').textContent,/Parliament/);
  element.mapLabels = JSON.stringify({...JSON.parse(w.scenes.route.mapLabels), close:'Bezárás'});
  assert.equal(one('.leaflet-popup-close-button').getAttribute('aria-label'),'Bezárás');
  element.hidePopup();
  assert.equal(many('.leaflet-popup-content').length,0);
  element.showPopup(JSON.parse(w.scenes.route.mapLayers)[4].id);
  await next();
  assert.match(one('.leaflet-popup-content').textContent,/Shoes on the Danube/);
  element.hidePopup();
  element.mapLayers = w.scenes.route.mapLayers;
  await next();
  assert.equal(one('.l4v-pin'),pin);
  for (const [example,selector] of Object.entries({route: '.l4v-pin', geojson:'.leaflet-overlay-pane path',
      markers:'.l4v-pin', clusters:'.marker-cluster', heat:'canvas'})) {
    one('[data-example="'+example+'"]').click();
    await next();
    assert.ok(one(selector), example);
    assert.equal(one('[data-example="'+example+'"]').getAttribute('aria-pressed'),'true');
    console.log(example, many(selector).length);
    if (gallery) {
      const canvas = await w.exportMap(w.instance,one('.info h2').textContent,example === 'heat');
      fs.mkdirSync('target/exports',{recursive:true});
      fs.writeFileSync('target/exports/' + example + '.png', canvases.get(canvas).toBuffer('image/png'));
    }
  }
  let unloaded = 0;
  w.instance.once('unload', () => unloaded++);
  w.instance.setView([47.502,19.042],16,{animate:false});
  element.remove();
  assert.equal(unloaded,1);
  app.appendChild(element);
  await next();
  assert.equal(many('.l4v-surface').length,1);
  assert.equal(w.instance.getZoom(),16);
  assert.ok(w.instance.getCenter().distanceTo([47.502,19.042]) < 5);
  assert.equal(many('canvas').length,1);
  one('[data-example="markers"]').click();
  await next();
  assert.equal(many('canvas').length,0);
  assert.equal(many('.l4v-pin').length,5);
  w.instance.fire('click',{latlng:w.L.latLng(47.506,19.045)});
  await next();
  assert.equal(many('.l4v-pin').length,6);
  one('[data-action="in"]').click();
  await next();
  assert.equal(w.instance.getZoom(),16);
  one('[data-action="home"]').click();
  await next();
  assert.equal(w.instance.getZoom(),15);
  element.mapLayers = JSON.stringify([{type:'marker',id:'pin',point:[47.501,19.041],title:'A',label:'<b>',
    opacity:1,visible:true,tooltip:'<script>',popup:'<script>bad()</script>',color:'red'}]);
  element.showPopup('pin');
  await next();
  assert.equal(one('.leaflet-popup-content').textContent,'<script>bad()</script>');
  assert.equal(one('.leaflet-popup-content script'), null);
  assert.equal(one('.l4v-pin b'), null);
  const card = w.document.createElement('div');
  card.setAttribute('data-popup-for','pin');
  element.appendChild(card);
  element.showPopup('pin');
  await next();
  assert.ok(card.hasAttribute('data-open'));
  element.dispatchEvent(new w.KeyboardEvent('keydown', {key:'Escape'}));
  assert.equal(card.hasAttribute('data-open'),false);
  card.remove();
  element.mapView = JSON.stringify({bounds:[[47.49,19.04],[47.51,19.05]],padding:24,revision:10});
  await next();
  assert.ok(w.instance.getBounds().contains([47.49,19.04]));
  element.mapLayers = JSON.stringify([{type:'wms',url:'https://example.org/wms',id:'wms',visible:true,
    version:'1.3.0',format:'image/png',attribution:'Provider',opacity:1,transparent:true,layers:'AA:AAB',styles:''}]);
  await next();
  const tile = new URL(one('.leaflet-tile').src);
  assert.equal(tile.searchParams.get('layers'),'AA:AAB');
  assert.equal(tile.searchParams.get('crs'),'EPSG:3857');
  assert.equal(tile.searchParams.get('version'),'1.3.0');
  assert.deepEqual(errors,[]);
  console.log('DOM tests passed, Leaflet', w.L.version);
})().catch(err => { console.error(err); process.exitCode = 1; }).finally(()=>w.close());
