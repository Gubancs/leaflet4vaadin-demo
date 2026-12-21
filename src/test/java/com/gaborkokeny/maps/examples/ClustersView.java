package com.gaborkokeny.maps.examples;

import com.vaadin.addon.leaflet4vaadin.LeafletMap;
import com.vaadin.addon.leaflet4vaadin.layer.raster.TileLayer;
import com.vaadin.addon.leaflet4vaadin.layer.ui.marker.Marker;
import com.vaadin.addon.leaflet4vaadin.plugins.markercluster.MarkerClusterGroup;
import com.vaadin.addon.leaflet4vaadin.types.LatLng;
import com.vaadin.flow.component.html.Div;
import com.vaadin.flow.router.Route;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

@Route("clusters")
public class ClustersView extends Div {
    public ClustersView() {
        var map = new LeafletMap();
        map.setHeight("65vh");
        map.setBaseUrl(TileLayer.OPEN_STREET_MAP);
        map.setView(new LatLng(47.501, 19.041), 15);

        var random = new Random(1988);
        var points = new ArrayList<LatLng>();
        for (var place : List.of(
                new LatLng(47.5072, 19.0457),
                new LatLng(47.5041, 19.0448),
                new LatLng(47.4986, 19.0467),
                new LatLng(47.4961, 19.0396),
                new LatLng(47.5021, 19.0348))) {
            for (int i = 0; i < 60; i++) {
                points.add(new LatLng(
                        place.lat() + random.nextGaussian() * 0.0014,
                        place.lng() + random.nextGaussian() * 0.002));
            }
        }
        // Example
        Marker[] pins = points.stream()
                .map(Marker::new)
                .toArray(Marker[]::new);

        var group = new MarkerClusterGroup(pins);
        group.setClusterIcon("#006d5b", 42);
        group.setClusterRadius(68);
        map.addLayer(group);
        add(map);
    }
}
