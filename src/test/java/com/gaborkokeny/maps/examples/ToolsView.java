package com.gaborkokeny.maps.examples;

import com.vaadin.addon.leaflet4vaadin.LeafletMap;
import com.vaadin.addon.leaflet4vaadin.layer.raster.TileLayer;
import com.vaadin.addon.leaflet4vaadin.layer.ui.marker.Marker;
import com.vaadin.addon.leaflet4vaadin.types.LatLng;
import com.vaadin.flow.component.html.Div;
import com.vaadin.flow.component.html.Pre;
import com.vaadin.flow.router.Route;

@Route("tools")
public class ToolsView extends Div {
    public ToolsView() {
        var map = new LeafletMap();
        map.setHeight("65vh");
        map.setBaseUrl(TileLayer.OPEN_STREET_MAP);
        map.setView(new LatLng(47.501, 19.041), 15);
        var pin = new Marker(new LatLng(47.4961, 19.0396));
        pin.setTitle("Buda Castle");
        pin.bindPopup("Buda Castle");
        map.addLayer(pin);
        var result = new Pre();

        // Example
        map.setMarkerSearch(true);
        map.addContextAction("Center here", event ->
                map.panTo(event.getLatLng()));
        map.setDrawingEnabled(true);
        map.onDrawing(event -> {
            var drawing = event.getDrawing();
            result.setText(Math.round(drawing.length())
                    + " m · " + drawing.toGeoJson());
        });
        add(map);
        add(result);
    }
}
