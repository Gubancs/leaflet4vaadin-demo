# Leaflet4Vaadin Playground

Explore Budapest with [Leaflet4Vaadin](https://github.com/Gubancs/leaflet4vaadin). Every example runs against the same Flow component. Open **View Java code** to copy a short example, then try it in your own view.

[Vaadin Directory](https://vaadin.com/directory/component/leaflet4vaadin) · [Java view](src/main/java/com/gaborkokeny/maps/Playground.java) · [Report a demo issue](https://github.com/Gubancs/leaflet4vaadin-demo/issues)

**1.0.0 candidate** · Deployment target [leaflet4vaadin.gaborkokeny.com](https://leaflet4vaadin.gaborkokeny.com/). The target is pending public verification.

| Example | Try this |
| --- | --- |
| Walking route | Open the five numbered stops along an illustrative route by the Danube. |
| Markers | Drag a pin or tap the map to add one. Reset restores the landmarks. |
| GeoJSON | Compare a sample Castle Hill polygon with three 220 m circles. |
| Clustering | Zoom in on a cluster to reveal its individual markers. |
| Heatmap | Switch to night mode and inspect the same 300 simulated observations. |

The default basemap is a local [illustration](src/main/resources/META-INF/resources/maps/budapest.svg). Export the current illustrated map as a PNG. Switching to OpenStreetMap requests external tiles and disables export. The sample walk and boundaries are illustrative and unsuitable for navigation.

## Run locally

The default build targets Java 21, Maven 3.9+, Node.js 26, Vaadin 25.4.0, Spring Boot 4.2.1 and Leaflet4Vaadin 1.0.0. Until the new add-on is available from the Directory repository, place the matching add-on checkout beside this repository and install it locally.

```sh
mvn -B -ntp -f ../leaflet4vaadin/pom.xml clean install -Pdirectory
mvn -B -ntp clean verify -Pproduction
bash deploy/nas.sh --check-jar
java -jar target/leaflet4vaadin-demo.jar
```

Open [localhost on port 8080](http://127.0.0.1:8080/). Use `PORT` to choose another port. The health endpoint at `/healthz` returns `leaflet4vaadin-ok`. To develop with frontend hot reload, use `mvn spring-boot:run` without the production profile.

## Test and capture screenshots

The Maven tests serialize real Flow component properties for the five scenes. The local fixture runs the add-on module against those properties with a simulated server. It is useful for checking Leaflet behavior independently of a running backend.

```sh
npm install --prefix e2e
e2e/node_modules/.bin/playwright install chromium webkit
FIXTURE_ONLY=1 node e2e/fixture.cjs
node e2e/dom.cjs
node e2e/fixture.cjs
bash e2e/check.sh
```

- `target/fixture.html` is a self-contained client preview. Its server commands are simulated. The OpenStreetMap switch requires a connection.
- `target/gallery` contains fixture captures. `EXPORT_GALLERY=1 node e2e/dom.cjs` also produces map-only exports in `target/exports` with `rsvg-convert` installed.
- `e2e/check.sh` verifies the production JAR, starts the server, waits for health, runs Chromium and mobile WebKit, then stops the process. The suite checks server round trips, taps, marker changes, zoom, layers and dialog stacking.
- `target/screenshots` contains full UI captures from the live server. To test an existing deployment, set `DEMO_URL` and run `node e2e/live.cjs`.
- The [workflow](.github/workflows/verify.yml) publishes test output and the verified production artifact. The add-on checkout is pinned to commit `b6cdc96`. Publish that commit first and update the pin when testing another build.

## NAS deployment

The [Compose service](deploy/compose.yaml) runs as a non-root user with a read-only filesystem. It exposes the application only on the host's `127.0.0.1:8917`. Use a host reverse proxy or a tunnel with access to host loopback. A proxy in a separate container has its own loopback address.

1. Reserve `leaflet4vaadin.gaborkokeny.com` in the site's DNS and HTTPS routing. For a host Caddy process, adapt the [Caddy site block](deploy/Caddyfile.example). For a host tunnel, send only this hostname to `http://127.0.0.1:8917`. Preserve the standard forwarding headers and WebSocket upgrades.
2. Build the production artifact and run the live tests. The SSH alias defaults to `nas` and can be overridden with `NAS_SSH`. The target needs Docker Compose v2 with `--wait`, `curl`, `sha256sum` and write access to `/volume2/docker/leaflet4vaadin`.
3. Run `bash deploy/nas.sh`. It checks the frontend bundle and add-on, uploads the JAR and Compose file into a fresh release directory, verifies the checksum and starts the service. It restores the previous release on an origin health failure. It refuses to overwrite an unmanaged Compose project.
4. Use `bash deploy/nas.sh --check-public` to verify HTTPS and the health and root responses independently. A public routing failure leaves the healthy origin in place. The script does not change DNS, firewall or proxy settings.

The deploy script retains earlier release directories. To roll back manually, run `docker compose -p leaflet4vaadin -f releases/RELEASE/compose.yaml up -d --wait` from the NAS project directory, confirm origin health and repoint `current` to the matching relative `releases/RELEASE` path. Always verify public health afterwards.
