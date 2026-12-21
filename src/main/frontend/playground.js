import { exportMap } from './export-map.js';
import './playground.css';

const icons = {
  save: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  route: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M9 6h7a3 3 0 0 1 0 6H8a3 3 0 1 0 0 6h7"/>',
  markers: '<path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.8"/>',
  geojson: '<path d="m3 7 11-4 7 10-9 8-8-4Z"/><circle cx="3" cy="7" r="1"/><circle cx="21" cy="13" r="1"/><circle cx="12" cy="21" r="1"/>',
  clusters: '<circle cx="7" cy="8" r="4"/><circle cx="17" cy="6" r="2"/><circle cx="16" cy="16" r="5"/><circle cx="6" cy="18" r="2"/>',
  tools: '<path d="M3 19 6 13 17 2 22 7 11 18 3 21Z M14 5l5 5"/>',
  heat: '<path d="M4 13c0-5 5-5 5-10 5 1 7 6 6 9 2-1 3-3 3-5 6 10-1 15-6 15a8 8 0 0 1-8-9z"/><path d="M9 20q-1-3 3-6 4 4 3 6"/>',
  code: '<path d="m7 6-6 6 6 6M17 6l6 6-6 6m-3-15-4 18"/>',
  moon: '<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  home: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
  layers: '<path d="m2 8 10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  out: '<path d="M5 12h14"/>', in: '<path d="M5 12h14M12 5v14"/>',
  external: '<path d="M6 18 18 6M7 6h11v11"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const examples = {
  route: ['Walking route', 'Danube walk', 'Follow five stops on both banks of the Danube. Select a numbered pin to see the landmark.',
    `var walk = new Polyline(
    new LatLng(47.5072, 19.0457),
    new LatLng(47.5041, 19.0448),
    new LatLng(47.4986, 19.0467)
);
walk.setColor("#e94335");
walk.setWeight(5);
map.addLayer(walk);
map.fitBounds(walk.getBounds());`],
  markers: ['Markers', 'Drop a pin', 'Tap the map to add a marker or drag a pin to a new position. Reset to restore the five landmarks.',
    `map.onClick(event -> {
    if (event.getLayer().isEmpty()) {
        var pin = new Marker(event.getLatLng());
        pin.setDraggable(true);
        pin.bindPopup("New location");
        map.addLayer(pin);
    }
});`],
  geojson: ['GeoJSON', 'Castle Hill', 'Select a polygon or a 220 m circle. The boundaries are illustrations for this example.',
    `var zone = new GeoJSON(geoJsonString);
zone.setColor("#7850df");
zone.setFillOpacity(0.35);
var radius = new Circle(
    new LatLng(47.5072, 19.0457), 220
);
map.addLayers(zone, radius);`],
  clusters: ['Clustering', 'Explore clusters', 'Select a cluster to zoom in and reveal individual markers. The map contains 300 sample locations.',
    `Marker[] markers = points.stream()
    .map(Marker::new)
    .toArray(Marker[]::new);
var group = new MarkerClusterGroup(markers);
group.setClusterIcon("#006d5b", 42);
group.setClusterRadius(68);
map.addLayer(group);`],
  heat: ['Heatmap', 'Activity hotspots', 'Explore the density of 300 simulated observations. Zoom in to separate nearby groups.',
    `var heat = new HeatLayer(points, 29);
map.addLayer(heat);`],
  tools: ['Tools', 'Measure a path', 'Search for Castle or right-click to center. Choose Line or Polygon, place points, finish and drag a handle.',
    `map.setMarkerSearch(true);
map.addContextAction("Center here", e -> map.panTo(e.getLatLng()));
map.setDrawingEnabled(true);
map.onDrawing(e -> {
    var geometry = e.getDrawing().toGeoJson();
    double metres = e.getDrawing().length();
});`]
};

const project = 'https://github.com/Gubancs/leaflet4vaadin';
const control = (key, title) => `<button data-action="${key}" aria-label="${title}" title="${title}">${icon(key)}</button>`;

class MapPlayground extends HTMLElement {
  #example = 'route';
  #streets = false;
  #rendered = false;
  #map;

  #onReady = event => {
    this.#map = event.detail.map;
    this.querySelector('footer .runtime').textContent = 'Leaflet ' + event.detail.leaflet.version + ' · Vaadin Flow';
  };

  disconnectedCallback() {
    this.removeEventListener('leaflet-ready', this.#onReady, true);
    this.#map = undefined;
  }

  set activeExample(value) { this.#example = value; this.#update(); }
  set streetMap(value) { this.#streets = value; this.#update(); }

  connectedCallback() {
    this.addEventListener('leaflet-ready', this.#onReady, true);
    if (this.#rendered) return;
    this.#rendered = true;
    const shell = document.createElement('section');
    shell.className = 'playground-ui';
    shell.innerHTML = `
      <header>
        <a class="brand" href="./" router-ignore><svg viewBox="0 0 40 40" aria-hidden="true">
          <path fill="#09524b" d="M1 27 20 17l19 10-19 10Z"/>
          <path fill="#1c9485" stroke="white" stroke-width="1.5" d="M1 21 20 11l19 10-19 10Z"/>
          <path fill="#63d2b0" stroke="white" stroke-width="1.5" d="M1 14 20 4l19 10-19 10Z"/>
          <path d="M12 16q9-2 15-6-4 7-15 6" fill="#075d50"/></svg>Leaflet<b>4</b>Vaadin</a>
        <div class="version">Add-on 1.0.0</div>
        <nav><a href="./editor" class="open-editor" router-ignore>${icon('tools')} Draw &amp; edit</a>
          <a class="directory" href="https://vaadin.com/directory/component/leaflet4vaadin" target="_blank" rel="noopener">Vaadin Directory ${icon('external')}</a>
          <a href="${project}" target="_blank" rel="noopener">GitHub ${icon('external')}</a>
          ${control('moon','Toggle dark mode')}</nav>
      </header>
      <aside>
        <div class="kicker">Vaadin playground</div>
        <h1>Budapest</h1>
        <div class="country">${icon('markers')} Hungary <span>·</span> 47.501° N &nbsp;19.041° E</div>
        <div class="examples" role="group" aria-label="Map examples">
          ${Object.entries(examples).map(([id,[label]]) => `<button data-example="${id}">${icon(id)}<span>${label}</span></button>`).join('')}
        </div>
        <div class="info"><small class="step"></small><h2></h2><p></p><button class="source" data-action="code">${icon('code')} View Java code</button></div>
        <a class="tools-editor" href="./editor" router-ignore>Open Leaflet.draw editor ${icon('external')}</a>
        <footer><span></span><small class="runtime">Leaflet · Vaadin Flow</small></footer>
      </aside>
      <div class="basemap" role="group" aria-label="Basemap">
        <button data-source="atlas">${icon('layers')} Illustrated</button><button data-source="streets">OpenStreetMap</button>
      </div>
      <div class="tools">${control('in','Zoom in')}${control('out','Zoom out')}${control('home','Reset map')}${control('save','Export illustrated map as PNG')}</div>
      <div class="reading"><strong></strong><span></span></div>
      <dialog aria-label="Java example">
        <div class="dialog-head"><b>Java example</b>${control('close','Close')}</div>
        <pre><code></code></pre>
        <div class="dialog-foot"><a href="${project}-demo/blob/master/src/main/java/com/gaborkokeny/maps/Playground.java" target="_blank" rel="noopener">Full example ${icon('external')}</a><button data-action="copy">Copy code</button></div>
      </dialog>`;
    this.appendChild(shell);
    shell.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const {example, action, source} = button.dataset;
      if (example || source) {
        this.$server.selectExample(example ?? this.#example, source ? source === 'streets' : this.#streets);
      } else if (action === 'save') {
        this.#save();
      } else if (action === 'moon') {
        const dark = this.toggleAttribute('night');
        button.innerHTML = icon(dark ? 'sun' : 'moon');
        button.setAttribute('aria-pressed', String(dark));
      } else if (action === 'code') {
        shell.querySelector('dialog').showModal();
      } else if (action === 'close') {
        shell.querySelector('dialog').close();
      } else if (action === 'copy') {
        this.#copy(button);
      } else if (action === 'home') {
        this.$server.selectExample(this.#example, this.#streets);
      } else {
        this.$server.navigate(action);
      }
    });
    this.addEventListener('leaflet-event', ({detail: {type, lat, lng, zoom}}) => {
      if (type === 'TILE_ERROR') {
        shell.querySelector('.reading span').textContent = 'Tiles unavailable · try Illustrated';
        return;
      }
      shell.querySelector('.reading strong').textContent = 'Z ' + zoom;
      shell.querySelector('.reading span').textContent = Math.abs(lat).toFixed(5) + (lat < 0 ? '° S   ' : '° N   ')
          + Math.abs(lng).toFixed(5) + (lng < 0 ? '° W' : '° E');
    });
    for (const key of ['activeExample','streetMap']) {
      if (Object.hasOwn(this,key)) {
        const value = this[key];
        delete this[key];
        this[key] = value;
      }
    }
    this.#update();
  }

  async #save() {
    if (!this.#map || this.#streets) return;
    try {
      const canvas = await exportMap(this.#map, examples[this.#example][1], this.hasAttribute('night'));
      const link = document.createElement('a');
      link.download = 'budapest-' + this.#example + '.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      this.querySelector('.reading span').textContent = 'Map export unavailable';
    }
  }

  async #copy(button) {
    try {
      await navigator.clipboard.writeText(examples[this.#example][3]);
      button.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(this.querySelector('code'));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      button.textContent = 'Selected';
    }
    setTimeout(() => {button.textContent = 'Copy code';}, 1600);
  }

  #update() {
    if (!this.#rendered) return;
    this.querySelector('[data-action="save"]').hidden = this.#streets;
    const [, title, description, code] = examples[this.#example];
    const step = Object.keys(examples).indexOf(this.#example) + 1;
    this.querySelector('.step').textContent = 'EXAMPLE 0' + step + ' / 0' + Object.keys(examples).length;
    this.querySelector('.info h2').textContent = title;
    this.querySelector('.info p').textContent = description;
    this.querySelector('code').textContent = code;
    for (const button of this.querySelectorAll('[data-example]')) {
      button.setAttribute('aria-pressed', String(button.dataset.example === this.#example));
    }
    for (const button of this.querySelectorAll('[data-source]')) {
      button.setAttribute('aria-pressed', String((button.dataset.source === 'streets') === this.#streets));
    }
  }
}

if (!customElements.get('map-playground')) customElements.define('map-playground', MapPlayground);
