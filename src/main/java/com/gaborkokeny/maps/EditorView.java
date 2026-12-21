package com.gaborkokeny.maps;

import com.vaadin.addon.leaflet4vaadin.LeafletMap;
import com.vaadin.addon.leaflet4vaadin.layer.raster.ImageOverlay;
import com.vaadin.addon.leaflet4vaadin.layer.ui.marker.Marker;
import com.vaadin.addon.leaflet4vaadin.types.LatLng;
import com.vaadin.addon.leaflet4vaadin.types.LatLngBounds;
import com.vaadin.flow.component.applayout.AppLayout;
import com.vaadin.flow.component.applayout.DrawerToggle;
import com.vaadin.flow.component.button.Button;
import com.vaadin.flow.component.dialog.Dialog;
import com.vaadin.flow.component.html.Anchor;
import com.vaadin.flow.component.html.Pre;
import com.vaadin.flow.component.html.Span;
import com.vaadin.flow.router.PageTitle;
import com.vaadin.flow.router.Route;

/** Exercise the drawing plugin, real Flow popups, a responsive drawer and a modal dialog together. */
@Route("editor")
@PageTitle("Leaflet.draw · Leaflet4Vaadin")
public final class EditorView extends AppLayout {
    public EditorView() {
        var map = new LeafletMap();
        map.setHeight("calc(100dvh - 72px)");
        map.setView(Playground.CENTER, 15);
        map.addLayer(new ImageOverlay("./maps/budapest.svg",
                new LatLngBounds(new LatLng(47.423, 18.921), new LatLng(47.579, 19.161))));
        var output = new Pre("Draw a line, polygon or rectangle on the map.");
        output.getStyle().set("white-space", "pre-wrap").set("overflow-wrap", "anywhere");
        var dialog = new Dialog();
        dialog.setHeaderTitle("Drawing details");
        dialog.add(output);
        dialog.getFooter().add(new Button("Close details", e -> dialog.close()));
        var details = new Button("View GeoJSON", e -> dialog.open());
        details.getStyle().set("margin-left", "auto").set("margin-right", "1rem");
        addToNavbar(new DrawerToggle(), new Span("Leaflet.draw"), details);
        var back = new Anchor("./playground", "Back to examples");
        back.getStyle().set("display", "block").set("padding", "1rem");
        addToDrawer(back);
        setDrawerOpened(false);
        var castle = new Marker(new LatLng(47.4961, 19.0396));
        castle.setTitle("Buda Castle");
        map.addLayer(castle);
        map.bindPopup(castle, new Button("Show coordinates", e -> {
            output.setText("Buda Castle · 47.4961, 19.0396");
            dialog.open();
        }));
        map.setLeafletDrawEnabled(true);
        map.onDrawing(event -> {
            var drawing = event.getDrawing();
            output.setText(Math.round(drawing.length()) + " m\n" + drawing.toGeoJson());
        });
        setContent(map);
    }
}
