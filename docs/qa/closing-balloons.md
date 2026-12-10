# Interactive foil balloons — booking CTA

Scope: `ClosingBalloon`, its lazy scene, the existing closing-section CSS, original meshes and their build/QA tools. Booking logic and all other sections are unchanged.

## Research and choice

- [Birthday Balloons numbers by imaginibus](https://sketchfab.com/3d-models/birthday-balloons-numbers-16632cdfe1054f1bb2b4b9124417f093): downloadable CC Attribution set, listed at 577,300 triangles. Considered, not downloaded or used. A matching degree and more control over web geometry were needed.
- [Blender cloth pressure](https://docs.blender.org/manual/en/latest/physics/cloth/settings/physical_properties.html) and [pinning](https://docs.blender.org/manual/en/latest/physics/cloth/settings/shape.html): researched inflation against fixed seams. A deterministic implicit pressure envelope is easier to regenerate and optimise for this small fixed character set than shipping a cloth solver.
- [Three.js MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html): metallic PBR with an environment map, modest clearcoat and ACES tone mapping. Reflections come from a real PMREM-filtered studio scene with bright softboxes and dark reflection cards. No runtime HDR downloads.
- [R3F performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance): demand rendering, bounded pixel ratio, geometry/material reuse and visibility-based scheduling.

No third-party models, fonts, SVGs or generated illustrations are used in the new artwork. The meshes and procedural modelling scripts are original. Three.js, R3F, glTF Transform and Meshoptimizer use MIT licences; Blender is an offline modelling/export tool, not a runtime dependency.

## Geometry and rendering

Each character is a closed 3D inflated envelope built around original curves. The 6 is one continuous joined envelope. Fine displaced puckers taper into taut faces; raised welded edges are actual geometry. Blender smooths/decimates and exports four independent meshes. Meshoptimizer quantizes/compresses the GLB. Approximately 172,500 triangles total, four draw calls per scene frame, 684 KiB for the model. The degree has its own size, transform, hit target and spring.

Quantization's per-node matrices are baked into **float** positions after loading. Applying these matrices directly to normalized Int16 attributes corrupts the geometry. This was caught and fixed during screenshot QA.

Spring physics uses small bounded integration steps. Mouse movement pulls the hit character; click/touch gives that character a buoyant impulse. Touch uses `pan-y`, preserving normal page scrolling. Copy stays above the art, and booking links retain pointer access. Desktop places the sculpture behind the copy with a full-height soft veil. Phones/tablets use a lower artboard to preserve reading and button access.

The scene module/GLB load only as the section approaches. Pixel ratio is capped at 1.5. The scene requests at most 30 frames/s while visible; no continuous rendering offscreen, in a hidden tab or with reduced motion. Reduced motion renders the real geometry once without floating or responses to pointer input.

The transparent WebP is a still capture of the **same actual WebGL scene**. It is used during loading, without JavaScript/WebGL, after context loss, or after a scene/model failure. It does not replace the interactive scene on supported browsers. Error boundaries contain graphics failures within the decoration.

## Regenerate assets

From the repository root, with Blender 4.3+ and a Python environment containing numpy, scipy, scikit-image and Pillow:

```sh
python scripts/balloons/generate.py
blender -b -t 2 -P scripts/balloons/export.py
node scripts/balloons/pack.mjs
npm run build
node scripts/balloons/render-fallback.mjs
python - <<'PY'
from PIL import Image
Image.open('/tmp/360-foil-fallback.png').save('public/media/balloons/360-foil-fallback.webp', quality=90, method=6)
PY
```

The renderer requires Playwright Chromium (`npx playwright install chromium`), or `CHROMIUM` pointing to an installed binary. `CHROMIUM_ARGS` optionally accepts a JSON array of launch arguments. Model sources, seams, lighting and materials are all included in this repository.

## Verification

```sh
npm run typecheck
npm run build
node tests/e2e/closing-balloon.mjs
```

Browser QA runs against a production Next server without a database or enquiry submission. Screenshots go to `/tmp/360-balloon-qa` by default (`BALLOON_SHOTS` overrides this). It checks:

- Deferred canvas creation and actual WebGL rendering.
- Reduced-motion stillness by counting real GPU draws.
- Independent raycasts and spring impulses for 3, 6, 0 and degree, observing real GPU model matrices.
- Offscreen and hidden-tab suspension (one already queued frame may finish).
- Desktop at 1440, phones at 375/390 and tablet at 768; no horizontal overflow.
- Touch input and access to the existing booking dialog.
- WebGL-unavailable, context-loss, failed-model and JavaScript-disabled fallback paths.
- No unexpected page exceptions.

Executed in headless Chromium with software WebGL (SwiftShader). Screenshots were inspected and the mask, mesh transforms, reflection finish and crease density refined. Real phone hardware and other browser engines have not been tested. Database/CRM tests are outside this isolated visual change.
