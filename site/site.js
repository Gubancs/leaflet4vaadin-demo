(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const all = sel => Array.from(document.querySelectorAll(sel));
  const {scenes, samples, standalone} = JSON.parse($('#data').textContent);
  const cover = $('#cover-map'), demo = $('#demo-map');
  const stops = JSON.parse(scenes.route.mapLayers).filter(item => item.type === 'marker');
  const tips = {
    route: ['Danube walk','Select a pin to reveal a landmark.','Polyline · five stops'],
    markers: ['Drop a pin','Tap the map to add a marker, then drag it.','Map click · draggable markers'],
    geojson: ['Castle Hill','Select the polygon or a circle to inspect it.','Longitude first · GeoJSON'],
    clusters: ['Explore clusters','Select a cluster to reveal its markers.','300 points · generated in Java'],
    tools: ['Draw & measure','Find Castle, right-click to center or draw and drag the vertices.','Local search · GeoJSON output'],
    heat: ['Activity hotspots','Zoom in to separate nearby groups.','300 points · same data as clusters']
  };
  const maps = new Map();
  let active = 'route', mode = 'snippet', layers, selected = 0, count = 0, revision = 0;
  function showLocation(i, pan) {
    selected = i;
    const stop = stops[i];
    $('#landmark').textContent = stop.title;
    $('#coords').textContent = stop.point.lat.toFixed(4) + '° N · ' + stop.point.lng.toFixed(4) + '° E';
    cover.querySelectorAll('.l4v-pin').forEach(pin => pin.classList.toggle('is-chosen',pin.title === stop.title));
    const map = maps.get(cover);
    if (pan && map) map.panInside(stop.point, {paddingTopLeft:[100,75],paddingBottomRight:[105,130],
      animate:!matchMedia('(prefers-reduced-motion: reduce)').matches});
  }
  function load(el, name) {
    const scene = scenes[name], hero = el === cover;
    const config = JSON.parse(scene.mapConfig);
    config.scrollWheelZoom = false;
    config.zoomControl = !hero;
    const view = JSON.parse(scene.mapView);
    view.revision = ++revision;
    const compact = el.clientHeight < 515 || el.clientWidth < 460;
    view.zoom = compact ? 14 : 15;
    view.center = {lat:hero ? 47.5003 : 47.4998, lng:hero && innerWidth > 820 ? 19.037 : 19.041};
    const specs = JSON.parse(scene.mapLayers);
    if (hero) {
      for (const spec of specs) {
        if (spec.type === 'marker') {
          delete spec.popup;
          if (compact && !['1','3','4','5'].includes(spec.label)) spec.permanent = false;
        }
      }
    } else layers = specs;
    Object.assign(el, {mapTools:scene.mapTools,mapConfig:JSON.stringify(config),mapLabels:scene.mapLabels,
      mapView:JSON.stringify(view),mapLayers:JSON.stringify(specs),baseTiles:'null'});
  }
  for (const el of [cover,demo]) {
    el.addEventListener('leaflet-ready', e => {
      maps.set(el,e.detail.map);
      if (el === cover) showLocation(selected,false);
    });
  }
  cover.addEventListener('leaflet-event', e => {
    if (e.detail.type !== 'CLICK') return;
    const i = stops.findIndex(s=>s.id === e.detail.id);
    if (i !== -1) showLocation(i,false);
  });
  $('#next-place').onclick = () => showLocation((selected + 1) % stops.length,true);
  demo.addEventListener('leaflet-event', ({detail: {type,id,lat,lng,zoom}}) => {
    if (type === 'ZOOM_END') $('#status').textContent = tips[active][0] + ' · Zoom ' + zoom;
    if (type !== 'CLICK' && type !== 'DRAG_END') return;
    const target = layers.find(item=>item.id === id);
    if (active === 'markers' && !id && type === 'CLICK' && count < 40) {
      count++;
      const title = 'Custom pin ' + count;
      layers.push({...layers.find(item=>item.type === 'marker'),id:'custom-' + count,title,label:'+',
        point:{lat,lng},tooltip:title,popup:title});
      demo.mapLayers = JSON.stringify(layers);
    }
    if (target && type === 'DRAG_END') target.point = {lat,lng};
    $('#status').textContent = (type === 'DRAG_END' ? 'Pin moved' : (target?.title || tips[active][0])) +
        ' · ' + lat.toFixed(5) + ', ' + lng.toFixed(5) + (count===40 ? ' · Reset to add pins' : '');
  });
  demo.addEventListener('leaflet-action', ({detail:{lat,lng}}) => {
    maps.get(demo).panTo([lat,lng],{animate:false});
    $('#status').textContent = 'Centered · ' + lat.toFixed(5) + ', ' + lng.toFixed(5);
  });
  demo.addEventListener('leaflet-drawing', ({detail:{kind,coordinates}}) => {
    $('#status').textContent = kind === 'CLEAR' ? 'Sketch cleared' :
      (kind === 'LINE' ? 'Line' : 'Polygon') + ' · ' + coordinates.length + ' vertices · Drag a point to edit';
  });
  function colorize(el, raw) {
    const tokens = /("""[\s\S]*?"""|"(?:\\.|[^"\\])*"|\/\/[^\n]*|\b(?:new|var|int|if|for|public|return|class|extends|import|package)\b|@Route|\b[A-Z]\w*\b|\b\d+(?:\.\d+)?\b|<\/?[\w]+>)/g;
    el.replaceChildren();
    raw.split(tokens).forEach((part,i) => {
      if (!(i%2)) {el.append(part);return;}
      const token=document.createElement('span');
      token.textContent=part;
      token.className = /^"/.test(part) ? 'string' : /^\/\//.test(part) ? 'comment' :
        /^\d/.test(part) ? 'value' : /^[A-Z@<]/.test(part) ? 'type' : 'keyword';
      el.appendChild(token);
    });
    el.parentElement.scrollTop = el.parentElement.scrollLeft = 0;
  }
  function fileLink(link, sample) {
    link.download = sample.name;
    link.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(sample.source);
  }
  function code() {
    const sample = samples[active];
    $('#filename').textContent = sample.name;
    colorize($('#sample'), sample[mode]);
    fileLink($('#download'),sample);
    all('[data-mode]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.mode === mode)));
  }
  function choose(name) {
    if (!Object.hasOwn(samples,name)) return;
    active = name;
    count = 0;
    all('[data-demo]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.demo === name)));
    [$('#caption').textContent,$('#hint').textContent,$('#context').textContent] = tips[name];
    $('#status').textContent = tips[name][0] + ' · Budapest';
    demo.hidePopup();
    load(demo,name);
    code();
  }
  all('[data-demo]').forEach(btn => btn.onclick=()=>choose(btn.dataset.demo));
  all('[data-mode]').forEach(btn => btn.onclick=()=>{mode=btn.dataset.mode;code();});
  all('[data-copy]').forEach(button=>{
    const label=button.querySelector('span'), initial=label.textContent;
    let timer;
    button.onclick=async()=>{
      const el=$('#'+button.dataset.copy);
      try {
        await navigator.clipboard.writeText(el.textContent);
        label.textContent='Copied';
      } catch {
        const range=document.createRange();
        range.selectNodeContents(el);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        label.textContent='Selected';
      }
      clearTimeout(timer);
      timer=setTimeout(()=>{label.textContent=initial;},1800);
    };
  });
  const expand = $('#expand');
  function enlarge(enabled) {
    document.body.classList.toggle('expanded', enabled);
    expand.setAttribute('aria-pressed',String(enabled));
    expand.title = enabled ? 'Close large map' : 'Expand map';
    expand.setAttribute('aria-label',expand.title);
    all('.mast,.hero,.highlights,.support,.section-head,.switcher,.workbench .editor,.start,.faq,.footer').forEach(el=>el.inert=enabled);
    demo.resizeMap();
    expand.focus({preventScroll:true});
  }
  expand.onclick=()=>enlarge(!document.body.classList.contains('expanded'));
  $('#reset').onclick=()=>choose(active);
  const menu=$('.navtoggle');
  const toggleMenu=show=>{
    $('#navlinks').classList.toggle('open',show);
    menu.setAttribute('aria-expanded',String(show));
  };
  menu.onclick=()=>toggleMenu(!$('#navlinks').classList.contains('open'));
  $('#navlinks').onclick=()=>toggleMenu(false);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape') {
      toggleMenu(false);
      if(document.body.classList.contains('expanded')) enlarge(false);
    }
  });
  if (!standalone || location.hostname === 'leaflet4vaadin.gaborkokeny.com') {
    all('.live-demo').forEach(a => a.href = './playground');
  }
  if (!standalone && location.protocol !== 'file:') {
    $('#editor-link').href = './editor';
    $('#editor-link').firstChild.textContent = 'Open Leaflet.draw editor ';
  }
  if (standalone || location.protocol === 'file:') {
    $('#playground').href = '#examples';
    $('#playground').firstChild.textContent = 'Open full map ';
    $('#playground').onclick = event => {event.preventDefault();enlarge(true);};
  }
  $('a[href="#migration"]').onclick=()=>$('#migration').open=true;
  function navigate() {
    const key = location.hash.slice(1);
    const notes = key === 'release-notes';
    document.body.classList.toggle('show-notes', notes);
    document.title = notes ? 'Release notes · Leaflet4Vaadin' : 'Leaflet4Vaadin — Interactive maps for Vaadin Flow';
    const link = $('#navlinks a[href="#release-notes"]');
    if (notes) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
    if (key === 'migration' || key === 'popup') $('#'+key).open = true;
    const example = Object.hasOwn(samples,key);
    if (example) choose(key);
    const target = document.getElementById(example ? 'examples' : key);
    if (notes || key === 'top') window.scrollTo?.(0,0);
    else target?.scrollIntoView?.({block:'start'});
    if (!notes) { cover.resizeMap(); demo.resizeMap(); }
  }
  window.addEventListener('hashchange', navigate);
  all('.highlights a, .notes a').forEach(a => a.addEventListener('click', () => {
    if (a.hash && a.hash === location.hash) navigate();
  }));
  fileLink($('#starter-file'),samples.route);
  colorize($('#maven'),$('#maven').textContent);
  load(cover,'route');
  choose('route');
  navigate();
})();
