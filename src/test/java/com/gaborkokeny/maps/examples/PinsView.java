package com.gaborkokeny.maps.examples;

import com.vaadin.addon.leaflet4vaadin.LeafletMap;
import com.vaadin.addon.leaflet4vaadin.layer.raster.TileLayer;
import com.vaadin.addon.leaflet4vaadin.layer.ui.marker.Marker;
import com.vaadin.addon.leaflet4vaadin.types.LatLng;
import com.vaadin.flow.component.html.Div;
import com.vaadin.flow.router.Route;

@Route("markers")
public class PinsView extends Div {
    public PinsView() {
        var map = new LeafletMap();
        map.setHeight("65vh");
        map.setBaseUrl(TileLayer.OPEN_STREET_MAP);
        map.setView(new LatLng(47.501, 19.041), 15);

        // Example
        map.onClick(event -> {
            if (event.getLayer().isPresent()) return;
            if (map.getLayers().size() >= 40) return;

            var pin = new Marker(event.getLatLng());
            pin.setDraggable(true);
            pin.setLabel("+");
            pin.setColor("#166e68");
            pin.bindPopup("New location");
            map.addLayer(pin);
        });
        add(map);
    }
}
