# Leaflet4Vaadin Playground

Explore Budapest with [Leaflet4Vaadin](https://github.com/Gubancs/leaflet4vaadin). Every example runs against the same Flow component. Open **View Java code** to copy a short example, then try it in your own view.

[Sponsor](https://leaflet4vaadin.gaborkokeny.com/#sponsor) · [Release notes](https://leaflet4vaadin.gaborkokeny.com/#release-notes) · [Vaadin Directory](https://vaadin.com/directory/component/leaflet4vaadin) · [Java view](src/main/java/com/gaborkokeny/maps/Playground.java) · [Report a demo issue](https://github.com/Gubancs/leaflet4vaadin-demo/issues)

[**Open the live Vaadin demo**](https://leaflet4vaadin.gaborkokeny.com/playground) · [**Drawing editor**](https://leaflet4vaadin.gaborkokeny.com/editor) · [Download the Java 21 app and gallery](https://github.com/Gubancs/leaflet4vaadin-demo/releases/latest) · [Interactive examples](https://leaflet4vaadin.gaborkokeny.com/#examples) · [Quickstart](https://leaflet4vaadin.gaborkokeny.com/#install)

The [website](site/index.html) and six copyable views use the same add-on component and Java scene data as the playground. The static NAS page runs the examples entirely in the browser. The production JAR serves the homepage at `/` and the server-backed Flow playground at `/playground`.

| Example | Try this |
| --- | --- |
| Walking route | Open the five numbered stops along an illustrative route by the Danube. |
| Markers | Drag a pin or tap the map to add one. Reset restores the landmarks. |
| GeoJSON | Compare a sample Castle Hill polygon with three 220 m circles. |
| Clustering | Zoom in on a cluster to reveal its individual markers. |
| Map tools | Search for a landmark, center with a right-click, or draw and edit a measured line or polygon. |
| Heatmap | Switch to night mode and inspect the same 300 simulated observations. |

The default basemap is a local [illustration](src/main/resources/META-INF/resources/maps/budapest.svg). Export the current illustrated map as a PNG. Switching to OpenStreetMap requests external tiles and disables export. The sample walk and boundaries are illustrative and unsuitable for navigation.

## Run locally

The default build targets Java 21, Maven 3.9+, Node.js 26, Vaadin 25.4.0, Spring Boot 4.2.1 and Leaflet4Vaadin 1.0.0. The repository is configured in the POM. Both the website and the playground load the component from the same dependency. If the mirror is unavailable, install the [v1.0.0 sources](https://github.com/Gubancs/leaflet4vaadin/tree/v1.0.0) with `mvn clean install` in the add-on checkout.

```sh
bash deploy/build.sh
bash deploy/nas.sh --check-jar
java -jar target/leaflet4vaadin-demo.jar
```

Open [localhost on port 8080](http://127.0.0.1:8080/). Use `PORT` to choose another port. The health endpoint at `/healthz` returns `leaflet4vaadin-ok`. To develop with frontend hot reload, use `mvn spring-boot:run` without the production profile.

## Test and capture screenshots

The Maven tests serialize real Flow component properties for the six scenes. The local fixture runs the add-on module against those properties with a simulated server. It is useful for checking Leaflet behavior independently of a running backend.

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
- The [workflow](.github/workflows/verify.yml) publishes test output and the verified production artifact. The run summary identifies the source of the component. A manual run on master also publishes the version in the demo POM, with checksums, screenshots and a matching Container Manager configuration.

### Check a deployment from outside the home network

Run [Check public playground](https://github.com/Gubancs/leaflet4vaadin-demo/actions/workflows/public.yml) on master after deployment. A GitHub-hosted runner checks HTTPS and opens the public homepage, playground and editor with Chromium and mobile WebKit. It only changes its own demo sessions. The workflow retains screenshots for seven days and has no deployment permissions.

## Static NAS site

Run `mvn test`, `npm install --prefix e2e`, `node e2e/build-site.cjs` and `node e2e/site-test.cjs`. Publish only `target/site/index.html` to the dedicated Web Station document root `web/leaflet4vaadin`. It contains the illustration, scripts, styles, Java source downloads and third-party notices. The build also writes `target/classes/marketing/index.html` for inclusion in the production JAR.

## Synology Container Manager

The public site and the Java views run in one container on the NAS. For a release, download its versioned JAR, `docker-compose.yml` and `SHA256SUMS` from the [same release](https://github.com/Gubancs/leaflet4vaadin-demo/releases/latest). Verify the files and place the JAR beside the project YAML. Keep the prior JAR for rollback. Apply the release YAML in Container Manager. The container checks the JAR digest before starting Java.

Some Synology kernels ignore the optional Compose PID limit. Check the build log to see which limits the host enforces. Wait for the healthy state, then check [health](https://leaflet4vaadin.gaborkokeny.com/healthz), the [homepage](https://leaflet4vaadin.gaborkokeny.com/) and both Java views. Reapply the prior release YAML to roll back. The [original Compose file](deploy/synology/compose.yaml) matches the unversioned JAR in the 1.0.0 release. Use the generated file for subsequent releases.

## Alternative deployment over SSH

Use this method for a separate, script-managed installation. Keep one deployment owner per project and port.

The [Compose service](deploy/compose.yaml) runs as a non-root user with a read-only filesystem. It exposes the application only on the host's `127.0.0.1:8917`. Use a host reverse proxy or a tunnel with access to host loopback. A proxy in a separate container has its own loopback address.

1. Reserve `leaflet4vaadin.gaborkokeny.com` in the site's DNS and HTTPS routing. For a host Caddy process, adapt the [Caddy site block](deploy/Caddyfile.example). For a host tunnel, send only this hostname to `http://127.0.0.1:8917`. Preserve the standard forwarding headers and WebSocket upgrades.
2. Build the production artifact and run the live tests. The SSH alias defaults to `nas` and can be overridden with `NAS_SSH`. The target needs Docker Compose v2 with `--wait`, `curl`, `sha256sum` and write access to `/volume2/docker/leaflet4vaadin`.
3. Run `bash deploy/nas.sh`. It checks the frontend bundle and add-on, uploads the JAR and Compose file into a fresh release directory, verifies the checksum and starts the service. It restores the previous release on an origin health failure. It refuses to overwrite an unmanaged Compose project.
4. Use `bash deploy/nas.sh --check-public` to verify HTTPS and the health and root responses independently. A public routing failure leaves the healthy origin in place. The script does not change DNS, firewall or proxy settings.

The deploy script retains earlier release directories. To roll back manually, run `docker compose -p leaflet4vaadin -f releases/RELEASE/compose.yaml up -d --wait` from the NAS project directory, confirm origin health and repoint `current` to the matching relative `releases/RELEASE` path. Always verify public health afterwards.
