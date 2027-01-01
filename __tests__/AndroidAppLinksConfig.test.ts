/**
 * Reads the Android sources that Jest cannot run. It checks what they declare,
 * not how a device behaves.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const main = join(__dirname, '../android/app/src/main');
const read = (path: string) => readFileSync(join(main, path), 'utf8');

const flags = (folder: string) =>
  Object.fromEntries(
    [
      ...read(`res/${folder}/app_links.xml`).matchAll(
        /<bool name="(\w+)">(true|false)<\/bool>/g,
      ),
    ].map(([, name, value]) => [name, value === 'true']),
  );

const manifest = read('AndroidManifest.xml').replace(/<!--[\s\S]*?-->/g, '');

const alias = (name: string) =>
  manifest
    .split('<activity-alias')
    .slice(1)
    .map(part => part.split('</activity-alias>')[0])
    .find(part => part.includes(`android:name=".${name}"`)) ?? '';

const values = (xml: string, attribute: string) =>
  [...xml.matchAll(new RegExp(`android:${attribute}="([^"]*)"`, 'g'))].map(
    match => match[1],
  );

it('uses the any-path filter on Android 11 and older', () => {
  expect(flags('values')).toEqual({
    site_links_single_segment: false,
    site_links_any_path: true,
  });
});

it('uses the one-segment filter from Android 12 (API 31)', () => {
  expect(flags('values-v31')).toEqual({
    site_links_single_segment: true,
    site_links_any_path: false,
  });
});

it.each([
  [
    'SiteLinkAlias',
    '@bool/site_links_single_segment',
    'pathAdvancedPattern',
    ['/[^/.]+', '/[^/.]+/'],
  ],
  ['SiteLinkLegacyAlias', '@bool/site_links_any_path', 'pathPattern', ['/..*']],
])('declares %s as a verified link filter', (name, enabled, key, paths) => {
  const xml = alias(name);
  expect(values(xml, 'enabled')).toEqual([enabled]);
  expect(values(xml, 'targetActivity')).toEqual(['.MainActivity']);
  expect(values(xml, 'exported')).toEqual(['true']);
  expect(values(xml, 'autoVerify')).toEqual(['true']);
  expect(values(xml, 'name')).toEqual(
    expect.arrayContaining([
      'android.intent.action.VIEW',
      'android.intent.category.DEFAULT',
      'android.intent.category.BROWSABLE',
    ]),
  );
  expect(new Set(values(xml, 'scheme'))).toEqual(new Set(['https']));
  expect(new Set(values(xml, 'host'))).toEqual(new Set(['madheshi.com']));
  expect(values(xml, key)).toEqual(paths);
});

it('keeps the new intent of a running activity', () => {
  expect(read('java/com/madheshi/MainActivity.kt')).toMatch(
    /override fun onNewIntent\(intent: Intent\) \{\s*setIntent\(intent\)\s*super\.onNewIntent\(intent\)\s*\}/,
  );
});
