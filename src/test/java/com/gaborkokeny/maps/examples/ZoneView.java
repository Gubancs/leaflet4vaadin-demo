package com.gaborkokeny.maps.examples;

import com.vaadin.addon.leaflet4vaadin.LeafletMap;
import com.vaadin.addon.leaflet4vaadin.layer.groups.GeoJSON;
import com.vaadin.addon.leaflet4vaadin.layer.raster.TileLayer;
import com.vaadin.addon.leaflet4vaadin.types.LatLng;
import com.vaadin.flow.component.html.Div;
import com.vaadin.flow.router.Route;

@Route("geojson")
public class ZoneView extends Div {
    public ZoneView() {
        var map = new LeafletMap();
        map.setHeight("65vh");
        map.setBaseUrl(TileLayer.OPEN_STREET_MAP);
        map.setView(new LatLng(47.501, 19.041), 15);

        // Example
        var zone = new GeoJSON("""
            {"type":"Polygon","coordinates":[[
                [19.029,47.505], [19.034,47.504],
                [19.041,47.496], [19.040,47.494],
                [19.035,47.495], [19.031,47.499],
                [19.028,47.503], [19.029,47.505]
            ]]}
            """);
        zone.setColor("#7850df");
        zone.setFillOpacity(0.35);
        zone.bindPopup("Castle Hill");
        map.addLayer(zone);
        add(map);
    }
}
