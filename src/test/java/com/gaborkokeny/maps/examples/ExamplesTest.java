package com.gaborkokeny.maps.examples;

import static org.junit.jupiter.api.Assertions.*;

import com.google.gson.Gson;
import com.vaadin.addon.leaflet4vaadin.LeafletMap;
import com.vaadin.flow.component.html.Div;
import com.vaadin.flow.router.Route;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** Render and export the same source files developers can copy from the site. */
class ExamplesTest {
    @Test void allSixExampleViewsCompileAndRender() throws IOException {
        var samples = new LinkedHashMap<String, Map<String, String>>();
        for (Div view : List.of(new WalkView(), new PinsView(), new ZoneView(), new ClustersView(), new HeatView(), new ToolsView())) {
            var type = view.getClass();
            var name = type.getAnnotation(Route.class).value();
            var map = assertInstanceOf(LeafletMap.class, view.getChildren().findFirst().orElseThrow());
            if (name.equals("markers")) {
                map.report("CLICK", "", 47.501, 19.041, 15, 2);
            }
            assertFalse(map.getLayers().isEmpty(), name);
            assertTrue(map.getElement().getProperty("baseTiles").contains("openstreetmap.org"));
            String file = type.getSimpleName() + ".java";
            String full = Files.readString(Path.of("src/test/java/com/gaborkokeny/maps/examples", file));
            String body = full.substring(full.indexOf("// Example") + "// Example".length(), full.indexOf("        add(map);"));
            assertFalse(body.isBlank());
            samples.put(name, Map.of("name", file, "source", full, "snippet", body.stripTrailing().stripIndent().strip()));
        }
        assertEquals(6, samples.size());
        Files.createDirectories(Path.of("target"));
        Files.writeString(Path.of("target/samples.json"), new Gson().toJson(samples));
    }
}
