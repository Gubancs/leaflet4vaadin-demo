package com.gaborkokeny.maps;

import static org.junit.jupiter.api.Assertions.*;

import com.google.gson.Gson;
import com.google.gson.JsonParser;
import com.vaadin.addon.leaflet4vaadin.LeafletMap;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import org.junit.jupiter.api.Test;

class PlaygroundTest {
    private final Playground view = new Playground();
    private final LeafletMap map = (LeafletMap) view.getElement().getChild(0).getComponent().orElseThrow();

    @Test void websiteUsesAssetsFromTheResolvedAddon() throws IOException {
        var output = Files.createDirectories(Path.of("target", "addon"));
        for (String file : List.of("leaflet-map.css", "leaflet-map.js", "map-tools.js")) {
            String resource = "/META-INF/resources/frontend/leaflet4vaadin/" + file;
            try (var stream = LeafletMap.class.getResourceAsStream(resource)) {
                assertNotNull(stream, resource);
                byte[] content = stream.readAllBytes();
                assertTrue(content.length > 0, resource);
                Files.write(output.resolve(file), content);
            }
        }
    }

    @Test void galleryUsesProductionComponentState() throws IOException {
        var examples = new LinkedHashMap<String, Object>();
        for (String name : Playground.EXAMPLES) {
            view.selectExample(name, false);
            var state = new LinkedHashMap<String, String>();
            for (String property : List.of("mapConfig", "mapLabels", "mapView", "mapLayers", "baseTiles", "mapTools")) {
                state.put(property, map.getElement().getProperty(property));
            }
            var layers = JsonParser.parseString(state.get("mapLayers")).getAsJsonArray();
            assertEquals("image", layers.get(0).getAsJsonObject().get("type").getAsString());
            assertEquals(switch (name) {
                case "route" -> 8;
                case "geojson" -> 5;
                case "markers", "tools" -> 6;
                default -> 2;
            }, layers.size());
            examples.put(name, state);
            view.selectExample(name, true);
            assertTrue(map.getElement().getProperty("baseTiles").contains("openstreetmap.org"));
            assertEquals(layers.size() - 1, map.getLayers().size());
        }
        Files.createDirectories(Path.of("target"));
        Files.writeString(Path.of("target/scenes.json"), new Gson().toJson(examples));
    }

    @Test void acceptsBoundedBackgroundClicksOnlyInMarkersExample() {
        var location = Playground.CENTER;
        view.selectExample("markers", false);
        var revision = JsonParser.parseString(map.getElement().getProperty("mapView"))
                .getAsJsonObject().get("revision").getAsInt();
        var pin = map.getLayers().get(1);
        map.report("CLICK", pin.getUuid(), location.lat(), location.lng(), 15, revision);
        map.report("CLICK", "", 0, 0, 15, revision);
        assertEquals(6, map.getLayers().size());
        for (int i = 0; i < 50; i++) map.report("CLICK", "", location.lat(), location.lng(), 15, revision);
        assertEquals(46, map.getLayers().size());
        view.selectExample("route", false);
        map.report("CLICK", "", location.lat(), location.lng(), 15, revision + 1);
        assertEquals(8, map.getLayers().size());
        view.selectExample("markers", false);
        assertEquals(6, map.getLayers().size());
    }

    @Test void healthProbeUsesStablePlainText() {
        assertEquals("leaflet4vaadin-ok", new Health().health());
    }

    @Test void navigationStaysWithinBoundsAndUnknownCommandsHaveNoEffect() {
        view.selectExample("other", false);
        assertEquals("route", view.getElement().getProperty("activeExample"));
        for (int i = 0; i < 8; i++) view.navigate("in");
        assertEquals(18, map.getZoom());
        for (int i = 0; i < 8; i++) view.navigate("out");
        assertEquals(14, map.getZoom());
        view.navigate("home");
        view.navigate("invalid");
        assertEquals(15, map.getZoom());
        assertEquals(Playground.CENTER, map.getCenter());
    }
}
