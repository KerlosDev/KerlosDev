import { readFile, readdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { DOMParser } from '@xmldom/xmldom';

const dir = new URL('cards/', import.meta.url);
const files = (await readdir(dir)).filter(name => name.endsWith('.svg'));
const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
const images = [...readme.matchAll(/<picture>.*?srcset="profile\/cards\/([\w-]+)-dark.svg"><img src="profile\/cards\/\1-light.svg" width="(\d+)%" alt="[^"]+"><\/picture>/g)];
assert.equal(images.length, 16, 'Expected 16 accessible picture pairs');
assert.equal(readme.match(/<a href="[^"]+"><picture>/g)?.length, 8, 'Expected eight linked cards');
for (const [picture, id, percent] of images) {
  for (const mode of ['dark','light']) {
    const file = `${id}-${mode}.svg`;
    assert(picture.includes(`${file}#still`), `${file} needs reduced-motion fallback`);
    assert(files.includes(file), `${file} missing`);
    const raw = await readFile(new URL(file, dir), 'utf8');
    const parser = new DOMParser({ onError: (severity, message) => assert.fail(`${file} ${severity}: ${message}`) });
    const root = parser.parseFromString(raw, 'image/svg+xml').documentElement;
    assert.equal(root.namespaceURI, 'http://www.w3.org/2000/svg', file);
    assert.equal(root.localName, 'svg', file);
    assert.equal(root.getAttribute('id'), 'still', file);
    assert.equal(root.getAttribute('width'), {100:'1280',49:'630',23:'300'}[percent], file);
    assert.match(raw, /data:font\/woff2;base64,d09GMg/, file);
    assert.match(raw, /@media \(prefers-reduced-motion:no-preference\)/, file);
    assert.doesNotMatch(raw, /<(?:script|image|foreignObject|a)\b|:hover|@import|url\((?!data:)/i, file);
  }
}
assert.equal(files.length, images.length*2, 'Unreferenced SVG in profile/cards');
console.log(`Validated ${files.length} SVGs and ${images.length} README picture pairs.`);
