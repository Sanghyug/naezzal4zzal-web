# 4/play app icon

Approved by the owner on 2026-11-29: concept A, a bold white numeral 4 with a
right-facing play aperture on hot pink. The existing illustrated homepage logo
and wordmark are separate artwork.

`4-play-master.png` is the generated full-bleed master, losslessly stored as an
indexed 1024px PNG after resizing and palette optimization. Keep it as the source
for the browser favicon, Apple touch icon and installed web app icons.

Regenerate with Node.js and ImageMagick 7:

```sh
node scripts/generate-app-icons.mjs
```

- 16/32/48px: browser tabs and multi-size favicon.ico.
- 192/512px: ordinary PWA icons with transparent rounded outer corners.
- 192/512px maskable: opaque square with extra padding for platform masks.
- 180px Apple touch: opaque square; iOS supplies its own corner mask.
- Versioned URLs in the HTML and manifest allow clients to discover the update.
- The manifest's id, scope, start URL and app name remain stable.

This update targets the web app on 4zzal.com; native store binaries are not built
or published by this icon update. Existing installed shortcuts may keep an older
cached icon until the platform refreshes it or the shortcut is added again.

## Artwork prompt

Prepared with built-in image generation, using the approved concept A board as
the reference: extract the large central icon only; preserve its thick rounded
white numeral 4, diagonal stroke, rounded vertical leg and crossbar, and rounded
right-facing pink play aperture. Fill a square canvas edge to edge with saturated
hot pink, place the mark centrally with about 12–13% padding, and omit the board,
labels, thumbnails, gradients, shadows, texture and other decoration.
