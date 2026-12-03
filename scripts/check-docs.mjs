import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { crc32, inflateSync } from 'node:zlib';

const files = ['README.md', 'docs/DEVPOST.md', 'docs/VERIFICATION.md', 'TRIAGEFLOW_QUESTIONS.md'];
const required = [
  '.env.example',
  '.nvmrc',
  'package.json',
  'package-lock.json',
  'src/App.tsx',
  'src/api.ts',
  'src/styles.css',
  'src/components',
  'shared/schema.ts',
  'shared/profiles.ts',
  'server/agent.ts',
  'server/app.ts',
  'server/store.ts',
  'server/index.ts',
  'tests',
  'e2e',
  '.github/workflows/ci.yml',
  'scripts/check-docs.mjs',
  'e2e/fixtures.ts',
  'playwright.config.ts',
  'vite.config.ts',
  'vitest.config.ts',
  'tsconfig.json',
  'index.html',
];
for (const path of required) statSync(path);
const markdown = new Map(files.map((path) => [resolve(path), readFileSync(path, 'utf8')]));
const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}_\-\s]/gu, '')
    .replace(/\s/g, '-');
let links = 0;
for (const [file, source] of markdown) {
  const content = source.replace(/```[\s\S]*?```/g, '');
  for (const match of content.matchAll(/!?\[[^\]]*\]\(([^\s)]+)\)/g)) {
    const href = match[1];
    if (/^[a-z][a-z\d+.-]*:/i.test(href)) continue;
    const [relative, fragment] = href.split('#');
    const target = relative ? resolve(dirname(file), decodeURIComponent(relative)) : file;
    assert(statSync(target).isFile(), `Missing linked file: ${href} in ${file}`);
    if (fragment) {
      const targetContent = readFileSync(target, 'utf8');
      const headings = [...targetContent.matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) => slug(m[1]));
      assert(
        headings.includes(decodeURIComponent(fragment)),
        `Missing heading: ${href} in ${file}`,
      );
    }
    links++;
  }
}
const readme = markdown.get(resolve('README.md'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
for (const match of readme.matchAll(/npm run ([a-z][a-z\d:-]*)/g)) {
  assert(pkg.scripts[match[1]], `Undocumented npm script: ${match[1]}`);
}
for (const heading of [
  'Inspiration',
  'What it does',
  'How we built it',
  'Challenges we ran into',
  "Accomplishments that we're proud of",
  'What we learned',
  "What's next for TriageFlow",
]) {
  assert(readme.includes(`## ${heading}\n`), `Missing required README heading: ${heading}`);
}
const tags = readme.split('## Technology tags — 25')[1];
assert(tags, 'Missing technology tags section');
assert.equal([...tags.matchAll(/^\d+\. `/gm)].length, 25, 'Expected exactly 25 technology tags');
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
assert(lock.lockfileVersion >= 1, 'Missing usable npm lockfile');
assert(
  readFileSync('.env.example', 'utf8').includes('OPENAI_API_KEY='),
  'Missing provider example configuration',
);

// Validate the screenshot bytes, not just the filename: PNG signature, chunks, CRCs and pixels.
const png = readFileSync('docs/workspace.png');
assert(
  png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'Invalid PNG signature',
);
let position = 8;
let width = 0;
let height = 0;
let channels = 0;
let ended = false;
const imageData = [];
while (position < png.length) {
  const length = png.readUInt32BE(position);
  assert(position + 12 + length <= png.length, 'Truncated PNG chunk');
  const type = png.toString('ascii', position + 4, position + 8);
  const data = png.subarray(position + 8, position + 8 + length);
  assert.equal(
    crc32(png.subarray(position + 4, position + 8 + length)),
    png.readUInt32BE(position + 8 + length),
    `Bad PNG CRC: ${type}`,
  );
  if (type === 'IHDR') {
    width = data.readUInt32BE(0);
    height = data.readUInt32BE(4);
    assert.equal(data[8], 8, 'Expected 8-bit screenshot');
    channels = data[9] === 2 ? 3 : data[9] === 6 ? 4 : 0;
    assert(channels > 0 && width > 0 && height > 0 && data[12] === 0, 'Unsupported PNG format');
  }
  if (type === 'IDAT') imageData.push(data);
  position += 12 + length;
  if (type === 'IEND') {
    ended = true;
    break;
  }
}
assert(ended && position === png.length, 'Missing PNG end or unexpected trailing bytes');
assert.equal(
  inflateSync(Buffer.concat(imageData)).length,
  height * (1 + width * channels),
  'Invalid screenshot pixel payload',
);
console.log(
  `Documentation OK: ${links} local links/anchors, ${required.length} required source/setup paths, all documented npm scripts, seven README headings, 25 tags, and a valid ${width}×${height} PNG.`,
);
