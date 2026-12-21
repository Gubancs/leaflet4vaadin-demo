package com.gaborkokeny.maps;

import com.vaadin.addon.leaflet4vaadin.LeafletMap;
import com.vaadin.addon.leaflet4vaadin.layer.Layer;
import com.vaadin.addon.leaflet4vaadin.layer.groups.GeoJSON;
import com.vaadin.addon.leaflet4vaadin.layer.map.options.DefaultMapOptions;
import com.vaadin.addon.leaflet4vaadin.layer.raster.ImageOverlay;
import com.vaadin.addon.leaflet4vaadin.layer.raster.TileLayer;
import com.vaadin.addon.leaflet4vaadin.layer.ui.marker.Marker;
import com.vaadin.addon.leaflet4vaadin.layer.vectors.Circle;
import com.vaadin.addon.leaflet4vaadin.layer.vectors.Polyline;
import com.vaadin.addon.leaflet4vaadin.plugins.heatmap.HeatLayer;
import com.vaadin.addon.leaflet4vaadin.plugins.markercluster.MarkerClusterGroup;
import com.vaadin.addon.leaflet4vaadin.types.LatLng;
import com.vaadin.addon.leaflet4vaadin.types.LatLngBounds;
import com.vaadin.flow.component.ClientCallable;
import com.vaadin.flow.component.Component;
import com.vaadin.flow.component.Tag;
import com.vaadin.flow.component.dependency.JsModule;
import com.vaadin.flow.router.PageTitle;
import com.vaadin.flow.router.Route;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

@Route("playground")
@PageTitle("Leaflet4Vaadin · Map playground")
@Tag("map-playground")
@JsModule("./playground.js")
public final class Playground extends Component {
    static final List<String> EXAMPLES = List.of("route", "markers", "geojson", "clusters", "heat", "tools");
    static final LatLng CENTER = new LatLng(47.501, 19.041);
    private static final LatLngBounds EXTENT = new LatLngBounds(new LatLng(47.423, 18.921), new LatLng(47.579, 19.161));
    private static final String ACCENT = "#e94335";
    private static final List<Stop> STOPS = List.of(
            new Stop("Parliament", new LatLng(47.5072, 19.0457)),
            new Stop("Shoes on the Danube", new LatLng(47.5041, 19.0448)),
            new Stop("Chain Bridge", new LatLng(47.4986, 19.0467)),
            new Stop("Buda Castle", new LatLng(47.4961, 19.0396)),
            new Stop("Fisherman’s Bastion", new LatLng(47.5021, 19.0348)));

    private record Stop(String name, LatLng point) {}

    private final LeafletMap map;
    private String example = "route";
    private boolean streetMap;
    private int added;
    private com.vaadin.flow.shared.Registration centerAction;

    public Playground() {
        var options = new DefaultMapOptions();
        options.setCenter(CENTER);
        options.setZoom(15);
        options.setMinZoom(14);
        options.setMaxZoom(18);
        options.setMaxBounds(EXTENT);
        options.setZoomControl(false);
        map = new LeafletMap(options);
        map.setSizeFull();
        getElement().appendChild(map.getElement());
        map.onClick(event -> {
            if ("markers".equals(example) && event.getLayer().isEmpty()
                    && EXTENT.contains(event.getLatLng()) && added < 40) {
                map.addLayer(pin(new Stop("Custom pin " + (++added), event.getLatLng()), "+", true));
            }
        });
        selectExample(example, false);
    }

    @ClientCallable
    public void selectExample(String name, boolean streets) {
        if (name == null || !EXAMPLES.contains(name)) return;
        example = name;
        streetMap = streets;
        added = 0;
        var scene = new ArrayList<Layer>();
        if (streetMap) {
            map.setBaseUrl(TileLayer.OPEN_STREET_MAP);
        } else {
            map.clearBaseLayer();
            scene.add(new ImageOverlay("./maps/budapest.svg", EXTENT));
        }
        map.setMarkerSearch("tools".equals(example));
        map.setDrawingEnabled("tools".equals(example));
        if (centerAction != null) {
            centerAction.remove();
            centerAction = null;
        }
        switch (example) {
            case "tools" -> {
                addStops(scene, true);
                centerAction = map.addContextAction("Center here", e -> map.panTo(e.getLatLng()));
            }
            case "route" -> route(scene);
            case "markers" -> addStops(scene, true);
            case "geojson" -> districts(scene);
            case "clusters" -> {
                var group = new MarkerClusterGroup(samples().stream()
                    .map(p -> pin(new Stop("Sample location", p), "", false)).toArray(Marker[]::new));
                group.setClusterIcon("#006d5b", 42);
                group.setClusterRadius(68);
                scene.add(group);
            }
            case "heat" -> scene.add(new HeatLayer(samples(), 29));
            default -> throw new IllegalStateException(example);
        }
        map.clearLayers();
        map.addLayers(scene.toArray(Layer[]::new));
        map.setView(CENTER, 15);
        getElement().setProperty("activeExample", name);
        getElement().setProperty("streetMap", streetMap);
    }

    @ClientCallable
    public void navigate(String action) {
        if (action == null) return;
        switch (action) {
            case "home" -> map.setView(CENTER, 15);
            case "in" -> map.setZoom(Math.min(18, map.getZoom() + 1));
            case "out" -> map.setZoom(Math.max(14, map.getZoom() - 1));
            default -> { }
        }
    }

    private static Marker pin(Stop stop, String label, boolean draggable) {
        var marker = new Marker(stop.point());
        marker.setTitle(stop.name());
        marker.setLabel(label);
        marker.setColor(draggable ? "#166e68" : ACCENT);
        marker.setDraggable(draggable);
        marker.bindTooltip(stop.name(), !draggable && !label.isEmpty(), "landmark");
        marker.bindPopup(stop.name() + "\nBudapest, Hungary");
        return marker;
    }

    private static void addStops(List<Layer> scene, boolean draggable) {
        for (int i = 0; i < STOPS.size(); i++) scene.add(pin(STOPS.get(i), String.valueOf(i + 1), draggable));
    }

    private static void route(List<Layer> scene) {
        var line = List.of(
                STOPS.get(0).point(), new LatLng(47.5066, 19.0443), STOPS.get(1).point(),
                new LatLng(47.5007, 19.0463), STOPS.get(2).point(), new LatLng(47.498, 19.0406),
                new LatLng(47.4974, 19.0397), STOPS.get(3).point(), new LatLng(47.4958, 19.0382),
                new LatLng(47.4977, 19.0364), new LatLng(47.499, 19.0360),
                new LatLng(47.5006, 19.0342), STOPS.get(4).point());
        var casing = new Polyline(line);
        casing.setWeight(10);
        casing.setColor("white");
        casing.setInteractive(false);
        var walk = new Polyline(line);
        walk.setWeight(5);
        walk.setColor(ACCENT);
        walk.bindPopup("Danube walk · Illustrative route");
        scene.add(casing);
        scene.add(walk);
        addStops(scene, false);
    }

    private static void districts(List<Layer> scene) {
        var zone = new GeoJSON("""
                {"type":"Feature","properties":{"name":"Castle Hill"},"geometry":{"type":"Polygon",
                 "coordinates":[[[19.029,47.505],[19.034,47.504],[19.041,47.496],[19.040,47.494],
                 [19.035,47.495],[19.031,47.499],[19.028,47.503],[19.029,47.505]]]}}
                """);
        zone.setColor("#7850df");
        zone.setFillOpacity(.35);
        zone.bindPopup("Castle Hill · Sample polygon");
        scene.add(zone);
        for (int i = 0; i < 3; i++) {
            var stop = STOPS.get(i);
            var radius = new Circle(stop.point(), 220);
            radius.setColor(i == 1 ? "#be6900" : "#008974");
            radius.setFillOpacity(.32);
            radius.bindPopup(stop.name() + " · 220 m");
            scene.add(radius);
        }
    }

    private static List<LatLng> samples() {
        var random = new Random(1988);
        var points = new ArrayList<LatLng>();
        for (var stop : STOPS) {
            for (int i = 0; i < 60; i++) points.add(new LatLng(
                    stop.point().lat() + random.nextGaussian() * .0014,
                    stop.point().lng() + random.nextGaussian() * .002));
        }
        return points;
    }
}
