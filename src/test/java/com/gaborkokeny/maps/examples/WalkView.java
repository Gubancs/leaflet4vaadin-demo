package com.gaborkokeny.maps.examples;

import com.vaadin.addon.leaflet4vaadin.LeafletMap;
import com.vaadin.addon.leaflet4vaadin.layer.raster.TileLayer;
import com.vaadin.addon.leaflet4vaadin.layer.vectors.Polyline;
import com.vaadin.addon.leaflet4vaadin.types.LatLng;
import com.vaadin.flow.component.html.Div;
import com.vaadin.flow.router.Route;

@Route("route")
public class WalkView extends Div {
    public WalkView() {
        var map = new LeafletMap();
        map.setHeight("65vh");
        map.setBaseUrl(TileLayer.OPEN_STREET_MAP);
        map.setView(new LatLng(47.501, 19.041), 15);

        // Example
        var walk = new Polyline(
            new LatLng(47.5072, 19.0457),
            new LatLng(47.5041, 19.0448),
            new LatLng(47.4986, 19.0467),
            new LatLng(47.4961, 19.0396),
            new LatLng(47.5021, 19.0348)
        );
        walk.setColor("#e94335");
        walk.setWeight(5);
        walk.bindPopup("Danube walk");
        map.addLayer(walk);
        map.fitBounds(walk.getBounds(), 44);
        add(map);
    }
}
