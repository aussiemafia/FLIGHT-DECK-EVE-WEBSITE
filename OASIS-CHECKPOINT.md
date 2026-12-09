# Oasis development checkpoint

## Current walkable station

Walk forward from the plaza, through the open pavilion and directly into the 98-seat auditorium. The dome, corridor and auditorium share geometry, camera and walking state. The door reader accepts 1, 1, 3, Enter. The host selects media on the projection screen. Its Copy link control creates a private invitation token. Visitors without the invitation can use My subject to play personal media on their own screen. The public crew service supplies synchronized room state and serves a pinned public repository revision at /aboard/. The host and invited visitor were exercised in separate live tabs. Academy, flight deck and concourse still use page transitions. The latest software-renderer walkthrough reached the screen without reloading, but did not establish 20–30 FPS.

The Academy uses one depth buffer for the floor, walls and chairs. Five teaching rooms support clickable wall displays, exercises, science labs and personal subject links. Maintain the reference footage’s recessed hardware, curved wall returns, strong sightlines and clear approaches to every door. Regional movement and seated contact heights use real floor and cushion heights.

## Previous development notes

## Walkable plaza and theatre

Build 04d541d is deployed to the development preview. On open plaza paving, face the signed passage and walk forward to the theatre. Walk back through the same door to return. Both crossings were verified in the hosted browser using movement keys. Eight plaza benches support sitting and standing. Three physical lesson screens expose 17 lessons. Station music is a quiet 80-second stereo score.

## Interior direction for future builds

Use the spaceship footage as the reference for depth at human eye level. Model thick, rounded doorway reveals, inset lights, functional wall recesses and side vents. Frame a clear view through the doorway into a wider communal space. Use the dome photograph for high curved glazing, strong directional daylight and gardens that leave paths and stair landings clear. Use the auditorium photograph for tiered upholstered seating, continuous aisles and the wide screen. Use the observation lounge photograph for low seating grouped beside tall curved glass with space visible beyond it.

## Performance

On the same 800 × 480 Chromium software renderer, turning in the plaza increased from 2.88 to 5.67 FPS. The browser model fell from 645,596 to 306,501 triangles. The editable Blender source retains the detailed mesh. A hardware-accelerated walking benchmark remains outstanding against the development target of 20–30 FPS and the longer-term goal of 60 FPS.

## Earlier theatre checkpoint

Theatre seating, stage steps and walking heights now share the same geometry. The auditorium has an enclosed acoustic ceiling, a supported screen and compact film controls. The upper observation walk meets the lift platforms and has framed glass rails. The panorama texture has matching edge pixels, and the sky and water shaders handle the longitude wrap.

Verified in Chromium with SwiftShader at 800 × 480. Inspected the theatre entrance and side aisle, confirmed all 30 seat bases meet their tiers, checked the maximum step height of 16 scene units, observed the bundled film advancing and rode the observation lift to elevation 430. The clean run stayed in WebGL and displayed 2 FPS. A separate 12-frame sample averaged 253.5 ms per frame. An earlier run reported shader validation errors and fell back to the compatibility renderer.
