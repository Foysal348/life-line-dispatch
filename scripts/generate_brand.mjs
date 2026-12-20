import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve('public');
const source = path.join(root, 'brand', 'logo-mark.svg');
const faviconSource = path.join(root, 'brand', 'favicon.svg');
const assets = [
  { input: source, output: 'pwa-192.png', size: 192 },
  { input: source, output: 'pwa-512.png', size: 512 },
  { input: source, output: 'apple-touch-icon.png', size: 180 },
  { input: faviconSource, output: 'favicon-16.png', size: 16 },
  { input: faviconSource, output: 'favicon-32.png', size: 32 },
];
const manifest = {};
for (const asset of assets) {
  const output = path.join(root, asset.output);
  await sharp(asset.input).resize(asset.size, asset.size).png().toFile(output);
  const bytes = await readFile(output);
  manifest[asset.output] = { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
}
const maskable = path.join(root, 'pwa-maskable-512.png');
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#102a43' } })
  .composite([{ input: await sharp(source).resize(420, 420).png().toBuffer(), top: 46, left: 46 }])
  .png().toFile(maskable);
const bytes = await readFile(maskable);
manifest['pwa-maskable-512.png'] = { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
await writeFile(path.join(root, 'brand', 'generated-assets.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'ascii');
console.log('Generated favicon, Apple touch icon, PWA icons, and maskable icon.');
