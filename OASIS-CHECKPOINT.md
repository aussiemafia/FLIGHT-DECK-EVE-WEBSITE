# Oasis development checkpoint

Theatre seating, stage steps and walking heights now share the same geometry. The auditorium has an enclosed acoustic ceiling, a supported screen and compact film controls. The upper observation walk meets the lift platforms and has framed glass rails. The panorama texture has matching edge pixels, and the sky and water shaders handle the longitude wrap.

Verified in Chromium with SwiftShader at 800 × 480. Inspected the theatre entrance and side aisle, confirmed all 30 seat bases meet their tiers, checked the maximum step height of 16 scene units, observed the bundled film advancing and rode the observation lift to elevation 430. The clean run stayed in WebGL and displayed 2 FPS. A separate 12-frame sample averaged 253.5 ms per frame. An earlier run reported shader validation errors and fell back to the compatibility renderer.

Baseline commit b85c993. Development checkpoint 7f2a3f3. Deployment is pending. The next check is a hardware-accelerated comparison of the same theatre and upper-walk views against the baseline, followed by a panorama sweep from the terrace. External media playback and the full upper-deck expansion remain unverified.
