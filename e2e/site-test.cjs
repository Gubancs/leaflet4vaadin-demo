const {w,one,many,next,errors,assert} = require('./dom-environment.cjs')('target/site/index.html');
(async()=>{
  await next();
  assert.equal(many('#cover-map .l4v-pin').length,5);
  assert.equal(many('#demo-map .l4v-pin').length,5);
  one('#next-place').click();
  assert.equal(one('#landmark').textContent,'Shoes on the Danube');
  one('#cover-map .l4v-pin').click();
  assert.equal(one('#landmark').textContent,'Parliament');
  for(const [name,selector] of Object.entries({route:'.l4v-pin',markers:'.l4v-pin',geojson:'path',clusters:'.marker-cluster',heat:'canvas'})){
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
  console.log('Site passed: 5 demos, both maps, code, downloads, marker input, reset, navigation and clipboard');
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>w.close());
