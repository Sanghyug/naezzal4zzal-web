// Run with Node.js and ImageMagick 7 installed: node scripts/generate-app-icons.mjs
// Resize the approved generated artwork; do not redraw or regenerate its mark.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = 'assets/branding/4-play-master.png';
const prefix = 'public/icons/4-play-v1';
const magick = (...args) => execFileSync('magick', args, { cwd: root });
mkdirSync(`${root}public/icons`, { recursive: true });

// Sample the full-bleed pink background so padded maskable icons have no seam.
const pink = magick(source, '-format', '%[pixel:p{0,0}]', 'info:').toString();
for (const size of [16, 32, 48, 192, 512]) {
  const radius = size * 0.23;
  magick(source, '-resize', `${size}x${size}`, '-alpha', 'on',
    '(', '-size', `${size}x${size}`, 'xc:none', '-fill', 'white',
    '-draw', `roundrectangle 0,0 ${size - 1},${size - 1} ${radius},${radius}`, ')',
    '-compose', 'CopyOpacity', '-composite', '-strip', `${prefix}-${size}.png`);
}

// Maskable artwork has extra breathing room inside the central safe circle.
// Its background remains opaque and extends to every edge.
for (const size of [192, 512]) {
  const insetSize = Math.round(size * 0.88);
  magick(source, '-resize', `${insetSize}x${insetSize}`, '-background', pink,
    '-gravity', 'center', '-extent', `${size}x${size}`, '-alpha', 'off', '-strip',
    `${prefix}-maskable-${size}.png`);
}

// Apple supplies its own rounded mask, so this version is square and opaque.
magick(source, '-resize', '180x180', '-alpha', 'off', '-strip', `${prefix}-apple-180.png`);
magick(`${prefix}-16.png`, `${prefix}-32.png`, `${prefix}-48.png`, 'public/favicon.ico');

// Keep older bookmark and manifest URLs useful while clients refresh their cache.
for (const size of [192, 512]) {
  copyFileSync(`${root}${prefix}-${size}.png`, `${root}public/favicon-${size}.png`);
}
copyFileSync(`${root}${prefix}-512.png`, `${root}public/favicon.png`);
console.log('Generated browser, Apple touch, and PWA icons from the approved 4/play master.');
