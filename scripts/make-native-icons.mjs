import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const full = new URL('../public/icon-full.svg', import.meta.url);
const foreground = new URL('../public/icon-foreground.svg', import.meta.url);

async function png(source, size, destination, opaque = false) {
  await fs.mkdir(path.dirname(destination), { recursive: true });
  const image = sharp(await fs.readFile(source)).resize(size, size);
  if (opaque) image.flatten({ background: '#19242b' });
  await image.png().toFile(destination);
}

if (process.argv[2] === 'ios') {
  const catalog = 'ios/App/App/Assets.xcassets/AppIcon.appiconset';
  await png(full, 1024, path.join(catalog, 'Anatavio-1024.png'), true);
  await fs.writeFile(path.join(catalog, 'Contents.json'), JSON.stringify({
    images: [{ filename: 'Anatavio-1024.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }],
    info: { author: 'xcode', version: 1 },
  }, null, 2));
} else if (process.argv[2] === 'android') {
  const resources = 'android/app/src/main/res';
  const densities = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  for (const [density, size] of Object.entries(densities)) {
    const dir = path.join(resources, 'mipmap-' + density);
    await png(full, size, path.join(dir, 'ic_launcher.png'), true);
    await png(full, size, path.join(dir, 'ic_launcher_round.png'), true);
  }
  await png(foreground, 432, path.join(resources, 'drawable-nodpi/anatavio_foreground.png'));
  const adaptive = path.join(resources, 'mipmap-anydpi-v26');
  await fs.mkdir(adaptive, { recursive: true });
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/anatavio_icon_background"/>
    <foreground android:drawable="@drawable/anatavio_foreground"/>
</adaptive-icon>
`;
  for (const name of ['ic_launcher', 'ic_launcher_round']) {
    await fs.writeFile(path.join(adaptive, name + '.xml'), xml);
  }
  await fs.mkdir(path.join(resources, 'values'), { recursive: true });
  await fs.writeFile(path.join(resources, 'values/anatavio_icon.xml'),
    '<resources><color name="anatavio_icon_background">#19242b</color></resources>\n');
} else {
  throw new Error('Specify ios or android');
}
