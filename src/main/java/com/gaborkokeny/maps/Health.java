package com.gaborkokeny.maps;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public final class Health {
    @GetMapping(value = "/healthz", produces = "text/plain")
    public String health() {
        return "leaflet4vaadin-ok";
    }
}
