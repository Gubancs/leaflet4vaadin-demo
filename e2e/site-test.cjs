const {w,one,many,next,errors,assert} = require('./dom-environment.cjs')('target/site/index.html');
(async()=>{
  await next();
  assert.ok(many('.live-demo').length >= 2);
  for (const link of many('.live-demo')) {
    assert.equal(link.href,'https://leaflet4vaadin.gaborkokeny.com/playground');
  }
  assert.equal(one('#editor-link').href,'https://leaflet4vaadin.gaborkokeny.com/editor');
  assert.doesNotMatch(w.document.body.textContent,/1\.0 preview|Install the preview/i);
  const pom = new w.DOMParser().parseFromString('<project>'+one('#maven').textContent+'</project>', 'application/xml');
  assert.equal(pom.querySelector('repository url').textContent,'https://maven.vaadin.com/vaadin-addons');
  assert.equal(pom.querySelector('dependency version').textContent,'1.0.0');
  assert.equal(many('#cover-map .l4v-pin').length,5);
  assert.equal(many('#demo-map .l4v-pin').length,5);
  one('#next-place').click();
  assert.equal(one('#landmark').textContent,'Shoes on the Danube');
  one('#cover-map .l4v-pin').click();
  assert.equal(one('#landmark').textContent,'Parliament');
  for(const [name,selector] of Object.entries({route:'.l4v-pin',markers:'.l4v-pin',geojson:'path',clusters:'.marker-cluster.l4v-cluster span',tools:'.l4v-tools input',heat:'canvas'})){
    one('[data-demo="'+name+'"]').click();
    await next();
    assert.ok(one('#demo-map '+selector),name);
    assert.ok(one('#sample').textContent.length > 10);
    one('[data-mode=source]').click();
    assert.ok(one('#sample').textContent.includes('@Route("'+name+'")'));
    assert.equal(decodeURIComponent(one('#download').href.split(',').slice(1).join(',')),one('#sample').textContent);
    one('[data-mode=snippet]').click();
    if (name==='markers') {
      one('#demo-map').dispatchEvent(new w.CustomEvent('leaflet-event',{detail:{type:'CLICK',lat:47.502,lng:19.041,id:null}}));
      await next();
      assert.equal(many('#demo-map .l4v-pin').length,6);
      one('#reset').click();
      await next();
      assert.equal(many('#demo-map .l4v-pin').length,5);
    }
  }
  w.scrollTo = () => {};
  w.location.hash='release-notes';
  await next();
  assert.ok(w.document.body.classList.contains('show-notes'));
  assert.equal(one('#navlinks [aria-current]').textContent,'Release notes');
  assert.match(one('.support .primary').href,/^mailto:.*subject=Leaflet4Vaadin/);
  assert.equal(one('.fund').hash,'#sponsor');
  assert.doesNotMatch(w.document.body.innerHTML,/paypal\.com/i);
  w.location.hash='tools';
  await next();
  await next();
  assert.ok(!w.document.body.classList.contains('show-notes'));
  const root=one('#demo-map'), input=one('.l4v-tools input');
  assert.equal(one('#filename').textContent,'ToolsView.java');
  input.value='cástle';
  input.dispatchEvent(new w.Event('input'));
  assert.equal(one('.l4v-results button').textContent,'Buda Castle');
  one('.l4v-results button').click();
  await next();
  assert.match(one('.leaflet-popup-content').textContent,/Buda Castle/);
  root.hidePopup();
  root.dispatchEvent(new w.CustomEvent('leaflet-event',{detail:{type:'CONTEXT_MENU',lat:47.501,lng:19.041,id:null}}));
  assert.equal(one('.l4v-actions button').textContent,'Center here');
  one('.l4v-actions button').click();
  assert.match(one('#status').textContent,/Centered/);
  const draw = label => Array.from(many('.l4v-draw button')).find(node => node.textContent === label);
  const edits=[];
  root.addEventListener('leaflet-drawing',e=>edits.push(e.detail));
  const place=(x,y)=>one('#demo-map .l4v-surface').dispatchEvent(new w.MouseEvent('click',{clientX:x,clientY:y,bubbles:true}));
  for (const [label,total] of [['Line',2],['Polygon',3]]) {
    draw(label).click();
    assert.ok(draw('Finish').disabled);
    place(310,320);
    draw('Undo').click();
    assert.equal(many('.l4v-vertex').length,0);
    place(310,320);
    place(390,350);
    if (total===3) place(350,410);
    assert.ok(!draw('Finish').disabled);
    assert.equal(many('.l4v-vertex').length,total);
    draw('Finish').click();
    assert.equal(edits.at(-1).kind,label.toUpperCase());
    assert.equal(edits.at(-1).coordinates.length,total);
    assert.match(one('.l4v-tools output').textContent,/points · [1-9]/);
    draw('Clear').click();
    assert.equal(edits.at(-1).kind,'CLEAR');
  }
  one('[data-demo=route]').click();
  await next();
  assert.equal(many('.l4v-tools').length,0);
  one('#playground').click();
  assert.ok(w.document.body.classList.contains('expanded'));
  w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));
  assert.ok(!w.document.body.classList.contains('expanded'));
  one('.navtoggle').click();
  assert.equal(one('.navtoggle').getAttribute('aria-expanded'),'true');
  one('a[href="#migration"]').click();
  assert.equal(one('#migration').open,true);
  let clip;
  w.navigator.clipboard={writeText:async text=>{clip=text;}};
  for (const id of ['sample','maven']) {
    one('[data-copy="'+id+'"]').click();
    await next();
    assert.equal(clip,one('#'+id).textContent);
  }
  assert.deepEqual(errors,[]);
  console.log('Site passed: 6 demos, search, actions, drawings, sponsor and release notes, both maps, code, downloads, marker input, reset, navigation and clipboard');
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>w.close());
