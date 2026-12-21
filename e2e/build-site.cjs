// Produce the same standalone document for NAS Web Station and the packaged Flow application.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
process.chdir(path.join(__dirname, '..'));
const read = file => fs.readFileSync(file, 'utf8');
const readDist = name => read(require.resolve(name));
const data = (mime, file) => 'data:' + mime + ';base64,' + fs.readFileSync(file).toString('base64');
const addon = '../leaflet4vaadin/src/main/resources/META-INF/resources/frontend/leaflet4vaadin/';
const scenes = JSON.parse(read('target/scenes.json'));
const samples = JSON.parse(read('target/samples.json'));
assert.deepEqual(Object.keys(scenes), Object.keys(samples));
const atlas = data('image/svg+xml','src/main/resources/META-INF/resources/maps/budapest.svg');
for (const scene of Object.values(scenes)) {
  const layers = JSON.parse(scene.mapLayers);
  assert.equal(layers[0].url,'./maps/budapest.svg');
  layers[0].url = atlas;
  scene.mapLayers = JSON.stringify(layers);
}
const paths = {
  heart:'M12 21 3 12C-2 5 6-1 12 6c6-7 14-1 9 6Z',
  pen:'M3 19 6 13 17 2 22 7 11 18 3 21Z M14 5l5 5',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  arrow:'M4 12h16m-7-7 7 7-7 7', out:'M5 19 19 5M6 5h13v13',
  menu:'M3 6h18M3 12h18M3 18h18', pin:'M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  area:'M3 7l11-4 7 10-9 8-8-4Z M8 12l5-3 3 4-5 3Z',
  code:'M7 6l-6 6 6 6m10-12 6 6-6 6M14 4l-4 16',
  license:'M12 2c-2 2-6 3-9 3v7c0 5 5 8 9 10 4-2 9-5 9-10V5q-5 0-9-3M8 12l3 3 5-6',
  heat:'M4 13c0-5 5-5 5-10 5 1 7 6 6 9 2-1 3-3 3-5 6 10-1 15-6 15a8 8 0 0 1-8-9zM9 20q-1-3 3-6 4 4 3 6',
  route:'M9 6h7a3 3 0 0 1 0 6H8a3 3 0 1 0 0 6h7M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  points:'M11 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M20 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0M7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7', expand:'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5',
  download:'M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5', copy:'M9 8h11v13H9zM5 16H3V3h12v2',
  hand:'M9 12V4a2 2 0 0 1 4 0v7-3a2 2 0 0 1 4 0v3a2 2 0 0 1 4 0v5a6 6 0 0 1-6 6h-3c-3 0-5-3-9-9-1-2 1-4 3-2l3 3Z',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5',
  github:'M9 21v-3c-4 1-4-2-6-2m12 5v-4c0-1-.3-1.6-1-2 4-.5 7-2 7-6 0-1.6-.6-2.8-1.5-3.6.1-.9.3-2-.4-3.4-1.2 0-2.4.5-3.5 1.4a15 15 0 0 0-7.2 0C7.2 2.5 6 2 5 2c-.8 1.4-.7 2.5-.5 3.4C3.6 6.2 3 7.4 3 9c0 4 3 5.5 7 6-.6.4-1 1-1 2v1'
};
const logo = '<svg class="logo" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path fill="#09524b" d="M1 27 20 17l19 10-19 10Z"/><path fill="#1c9485" stroke="white" stroke-width="1.5" d="M1 21 20 11l19 10-19 10Z"/><path fill="#63d2b0" stroke="white" stroke-width="1.5" d="M1 14 20 4l19 10-19 10Z"/><path d="M12 16q9-2 15-6-4 7-15 6" fill="#075d50"/></svg>';
const css = [
  readDist('leaflet/dist/leaflet.css').replace(/url\((["']?)images\/([-\w.]+)\1\)/g, (_, q, image) =>
    'url(' + data('image/png',require.resolve('leaflet/dist/images/'+image)) + ')'),
  readDist('leaflet.markercluster/dist/MarkerCluster.css'),readDist('leaflet.markercluster/dist/MarkerCluster.Default.css'),
  read(addon+'leaflet-map.css'),read('site/site.css')
].join('\n');
const libs = ['leaflet','leaflet.markercluster','leaflet.heat'];
const licenses = libs.map(name => readDist(name+'/'+(name==='leaflet.markercluster'?'MIT-LICENCE.txt':'LICENSE')));
const scripts = [
  readDist('leaflet/dist/leaflet.js'), readDist('leaflet.markercluster/dist/leaflet.markercluster.js'),
  readDist('leaflet.heat/dist/leaflet-heat.js'),
  '(() => {\n'+read(addon+'map-tools.js').replace('export function','function')+'\n'+read(addon+'leaflet-map.js').replace(/^import .*$/gm,'')+'\n})();',read('site/site.js')
].map(js=>'<script>\n'+js.replace(/^\/\/# sourceMappingURL=.*/gm,'').replace(/<\/script/gi,'<\\/script')+'\n</script>').join('\n');
const template = read('site/index.html').replaceAll('@@LOGO@@',logo)
  .replace('@@FAVICON@@','data:image/svg+xml;base64,'+Buffer.from(logo).toString('base64'))
  .replace(/@@icon:(\w+)@@/g, (_,name)=>{
    assert.ok(paths[name],name);
    return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
  })
  .replace('@@STYLES@@',()=>css)
  .replace('@@SCRIPTS@@',()=>scripts);
for (const [dir,standalone] of [['target/site',true],['target/classes/marketing',false]]) {
  const html = template.replace('@@DATA@@',()=>JSON.stringify({scenes,samples,standalone}).replace(/</g,'\\u003c'))
    +'\n<!-- Third-party notices\n'+licenses.join('\n')+'\n-->\n';
  assert.doesNotMatch(html,/@@[a-zA-Z:]+@@/);
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(dir+'/index.html',html);
  console.log(dir+'/index.html',Buffer.byteLength(html),'bytes');
}
