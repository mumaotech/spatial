# Mumao Spatial

An independently buildable geometry module for off-axis projection across a folded
display and for stereoscopic rendering. Example scenes are wireframe geometry
generated in code.

- **Swift** `SpatialCore` supplies fold geometry, projection, stereo ordering and
  RGB channel selection. `SpatialHingeReader` is available on iOS 27.1 or later.
  It supplies a live angle when available and a normalized horizontal division
  only for a supported partially open layout.
- **Web** `web/spatial.mjs` is a dependency-free ES module with the same geometry
  and stereo conventions. Run `node --test web/spatial.test.mjs` from the root.
- **Example** Serve the repository with a local static server and open
  `examples/index.html`. The folded display uses one eye and two off-axis
  frusta. Stereo uses two eyes. The colour modes require corresponding glasses.
  A stereoscopic display and physical sensor operation require separate validation.

A fold angle is in degrees, with 180 representing an unfolded display. The seam
is measured from the viewport top, using a fraction in the open interval (0, 1).
Both panels share one world coordinate system. A camera returns normalized X and Y
and positive view depth. Stereo eyes converge at Z = 0. The colour filters route
RGB channels from distinct eyes and do not model physical filter crosstalk.

Run native math tests with `swift test`. The manually dispatched CI uses standard
runners on the canonical public repository. It builds an unsigned iOS Simulator
static library with Xcode 27.1 and runs the Web tests on Linux.

Android and HarmonyOS adapters can reuse the geometry contract once their fold
geometry and tooling are verified. A first Android build can use the Gradle
wrapper on standard Linux. A first HarmonyOS build can use the official DevEco
CLI on Linux after checking SDK availability and runner storage.

See [COPYRIGHT.md](COPYRIGHT.md) for the rights statement.
