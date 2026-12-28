import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const { version } = JSON.parse(read('package.json'));
assert.match(version, /^\d+\.\d{1,2}\.\d{1,2}$/);
const [major, minor, patch] = version.split('.').map(Number);
const build = String(major * 10000 + minor * 100 + patch);
if (process.argv[2]) assert.equal(process.argv[2], 'v' + version);
const lock = JSON.parse(read('package-lock.json'));
assert.equal(lock.version, version);
assert.equal(lock.packages[''].version, version);
function check(file, regex, expected) {
  const matches = [...read(file).matchAll(regex)];
  assert.ok(matches.length, file);
  for (const match of matches) assert.equal(match[1], expected, file);
}
check('src-tauri/Cargo.toml', /^version = "([^"]+)"/gm, version);
check('src-tauri/Cargo.lock', /name = "smallokr"\s+version = "([^"]+)"/g, version);
check('android/app/build.gradle', /versionName "([^"]+)"/g, version);
check('android/app/build.gradle', /versionCode (\d+)/g, build);
const ios = 'ios/SmallOKR.xcodeproj/project.pbxproj';
check(ios, /MARKETING_VERSION = ([^;]+)/g, version);
check(ios, /CURRENT_PROJECT_VERSION = ([^;]+)/g, build);
console.log('SmallOKR', version, 'build', build);
