# Generated foil balloon images

The user changed direction from interactive 3D to generated image cutouts. The booking CTA and every existing faux-3D number now use a matching family of generated champagne-gold foil images. No booking logic, copy, other section designs or real equipment/guest photos were changed.

## Assets

`public/media/balloons/360-gold-{800,1600}.webp` is a generated 360° balloon group with a raised degree symbol. The smaller variant is selected below 900px; the larger is used on desktop. Both have genuine alpha, including the holes, and no strings. The generated group sits behind the existing booking writing with the same responsive composition and text veil.

`public/media/balloons/digit-{0..7}.webp` are individually generated matching cutouts at 320px high. These replace both the section labels 01–07 and the three step numbers. `Balloon` composes digit images with a shared accessible label. Images have explicit dimensions, native lazy loading and asynchronous decoding. The combined eight digits are about 214 KiB; the CTA image is about 123 KiB for phones and 390 KiB for desktop.

The images are decorative AI-generated artwork, not photographs of a client's actual balloons or events. They were created with the built-in image generator, using the new 360° artwork as the material reference for the digits. Generation prompts are in `balloon-image-prompts.json`. Original PNGs were generated in the task workspace and retained by the image service; the production WebPs are tracked here. The first number 1 was followed by a background-extraction edit before use. Alpha and final browser rendering were checked.

The obsolete SVG balloon geometry/filter, WebGL scene, GLB, still-render fallback, modelling scripts, Three.js/R3F runtime dependencies and mesh build dependencies have been removed. Artwork renders in server HTML and works without JavaScript or WebGL. Reduced motion requires no special graphics path because these images are static.

## Asset processing

`node scripts/balloons/prepare-images.mjs /path/to/manifest.json` uses Sharp (installed with Next.js) to trim transparent padding, resize and encode generated PNGs, preserving alpha. A manifest is an array of `{ "name": "360" | "0" ... "7", "path": "/absolute/source.png" }`. It creates the production assets and their dimension metadata. This is image encoding only; artwork and background extraction are performed by the image generator.

## Verification

```sh
npm run typecheck
npm run build
node tests/e2e/closing-balloon.mjs
```

The browser script uses Playwright Chromium. It supports `CHROMIUM` for an installed binary and `CHROMIUM_ARGS` for a JSON array of optional launch arguments. Screenshots go to `/tmp/360-balloon-images-qa` (`BALLOON_SHOTS` overrides this).

Checks cover all seven section labels and all three step images, complete image loading, no residual SVG filters or WebGL setup, responsive source selection and no overflow at 375/390/768/1440, the email link, booking dialog, touch access and JavaScript-disabled rendering. Screenshots of the step section and closing CTA were inspected. Tests run against a production build in headless Chromium; mobile checks are emulation, not physical phone testing. No enquiry is submitted and the database/CRM is outside this change.
