package com.gaborkokeny.maps;

import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

/** Serve the marketing page without allocating a Vaadin session. */
@RestController
public final class Website {
    // Flow bootstraps and synchronizes the UI via requests to the context root with v-r.
    @GetMapping(value = "/", params = "!v-r", produces = "text/html;charset=UTF-8")
    public ResponseEntity<Resource> index() {
        var page = new ClassPathResource("marketing/index.html");
        if (!page.exists()) {
            return ResponseEntity.status(302).location(URI.create("./playground")).build();
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).body(page);
    }
}
