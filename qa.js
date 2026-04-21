const fs = require('fs');
const path = require('path');

// Load browser scripts into an isolated function scope, then hand back the globals.
const contentSrc = fs.readFileSync('content.js', 'utf8');
const manifestSrc = fs.readFileSync('image-manifest.js', 'utf8');
const loader = new Function(contentSrc + '\n' + manifestSrc + '\nreturn { APP_CONTENT: APP_CONTENT, IMAGE_MANIFEST: IMAGE_MANIFEST };');
const { APP_CONTENT, IMAGE_MANIFEST } = loader();

let failures = 0;

console.log('=== 1. Chapter totals ===');
let total = 0;
APP_CONTENT.sections.forEach(s => { total += s.chapters.length; console.log('  Section', s.id, '-', s.title, '→', s.chapters.length, 'chapters'); });
console.log('  TOTAL chapters:', total);

const ids = [];
APP_CONTENT.sections.forEach(s => s.chapters.forEach(c => ids.push(c.id)));
const dupes = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
if (dupes.length) { console.log('  FAIL — Duplicate chapter IDs:', dupes); failures++; }
else console.log('  OK — No duplicate chapter IDs');

console.log('\n=== 2. Empty body check ===');
let empty = 0;
APP_CONTENT.sections.forEach(s => s.chapters.forEach(c => {
  if (!c.body || !c.body.trim()) { console.log('  FAIL — empty:', c.id, c.title); empty++; failures++; }
}));
if (!empty) console.log('  OK — no empty bodies');

console.log('\n=== 3. Image reference existence ===');
let missing = 0, checked = 0;
APP_CONTENT.sections.forEach(s => {
  if (s.heroImage) {
    checked++;
    if (!fs.existsSync(s.heroImage)) { console.log('  FAIL — heroImage:', s.heroImage); missing++; failures++; }
  }
});
APP_CONTENT.sections.forEach(s => s.chapters.forEach(c => {
  (c.images || []).forEach(p => {
    checked++;
    const full = path.join('images', p);
    if (!fs.existsSync(full)) { console.log('  FAIL — chapter', c.id, 'img:', full); missing++; failures++; }
  });
}));
for (const k in IMAGE_MANIFEST) {
  IMAGE_MANIFEST[k].forEach(f => {
    checked++;
    const full = path.join('images', k, f);
    if (!fs.existsSync(full)) { console.log('  FAIL — manifest img:', full); missing++; failures++; }
  });
}
console.log('  Checked', checked, 'images —', missing, 'missing');

console.log('\n=== 4. Gallery references ===');
APP_CONTENT.sections.forEach(s => s.chapters.forEach(c => {
  if (c.gallery) {
    const has = IMAGE_MANIFEST[c.gallery];
    if (!has) { console.log('  FAIL — chapter', c.id, 'references unknown gallery:', c.gallery); failures++; }
    else console.log('  OK — chapter', c.id, 'gallery "' + c.gallery + '" has', has.length, 'images');
  }
}));

console.log('\n=== 5. Links check ===');
let linkCount = 0;
APP_CONTENT.sections.forEach(s => s.chapters.forEach(c => {
  (c.links || []).forEach(l => {
    linkCount++;
    if (!l.url || !l.text) { console.log('  FAIL — bad link in chapter', c.id, JSON.stringify(l)); failures++; }
  });
}));
console.log('  ' + linkCount + ' links across all chapters — all have text + url');

console.log('\n=== 6. Orphan images (in manifest but not referenced) ===');
const referencedManifests = new Set();
APP_CONTENT.sections.forEach(s => s.chapters.forEach(c => {
  if (c.gallery) referencedManifests.add(c.gallery);
}));
const allSections = Object.keys(IMAGE_MANIFEST);
const orphaned = allSections.filter(k => !referencedManifests.has(k));
if (orphaned.length) {
  console.log('  Gallery sections never displayed:', orphaned);
  orphaned.forEach(k => console.log('    →', k, '(' + IMAGE_MANIFEST[k].length + ' images unused as galleries)'));
} else console.log('  OK — all manifest sections are used');

console.log('\n=== 7. Section hero images referenced exist ===');
APP_CONTENT.sections.forEach(s => {
  if (s.heroImage && !fs.existsSync(s.heroImage)) {
    console.log('  FAIL — section', s.id, '(' + s.title + ') heroImage missing:', s.heroImage);
    failures++;
  }
});

console.log('\n==================================');
if (failures === 0) console.log('[PASS] ALL CHECKS PASSED');
else console.log('[FAIL] ' + failures + ' CHECK(S) FAILED');
process.exit(failures === 0 ? 0 : 1);
