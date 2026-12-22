// The owner-editable content (engine contract C-8 to C-11): the schema loads, names this
// starter, stays owner-shaped, keeps its field ids, and every field is shown on the site.
//   npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Importing runs defineSiteContent, which throws when a default is invalid.
const { PEARL_CONTENT: schema } = await import('../src/content/schema.ts');
const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'restaurant-engine.lock.json'), 'utf8'));
const fields = schema.sections.flatMap((s) => s.fields);
const ids = fields.map((f) => f.id);

// Field ids are a contract with the values a restaurant has already published (C-10).
// Add a new field: add its id here and bump `version` in the schema.
// Remove a field: move its id to RETIRED, so it is never used again for something else.
const PUBLISHED = {
  version: 1,
  ids: [
    'brand.name:text', 'brand.place:text', 'brand.accent:color',
    'hero.list:list',
    'notice.show:toggle', 'notice.text:text',
    'shelves.list:list', 'shelves.syrup:image',
    'theory.title:text', 'theory.intro:longText', 'theory.word:text', 'theory.wordMeaning:text', 'theory.roll:longText', 'theory.rollImage:image', 'theory.cook:longText', 'theory.cookImage:image', 'theory.time:longText',
    'visit.title:text', 'visit.body:longText', 'visit.parking:text', 'visit.image:image',
    'footer.links:list', 'footer.note:text',
  ],
};
const RETIRED = [];

function sourceFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...sourceFiles(full));
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(full);
  }
  return out;
}

test('the schema loads and names this starter (C-8)', () => {
  assert.equal(schema.starterId, lock.starterId, 'the schema and restaurant-engine.lock.json name the same starter');
  assert.ok(Number.isInteger(schema.version) && schema.version >= 1, 'the schema has a version');
  assert.ok(fields.length > 0, 'something is editable');
});

test('field ids are permanent; a change of fields bumps the version (C-10)', () => {
  assert.equal(new Set(ids).size, ids.length, 'no field id is used twice');
  const now = fields.map((f) => `${f.id}:${f.kind}`);
  for (const entry of PUBLISHED.ids) {
    const id = entry.split(':')[0];
    assert.ok(now.includes(entry) || !ids.includes(id), `"${id}" changed kind: give the new field a new id instead`);
    assert.ok(ids.includes(id), `"${id}" is gone: if that is deliberate, move it to RETIRED (its id may never be used again)`);
  }
  for (const id of RETIRED) assert.ok(!ids.includes(id), `"${id}" was retired and may not be used again`);
  const added = now.filter((e) => !PUBLISHED.ids.includes(e));
  assert.deepEqual(added, [], 'new fields: add them to PUBLISHED.ids and bump the schema version');
  assert.equal(schema.version, PUBLISHED.version, 'the schema version and the published list agree');
});

test('the schema stays small and owner-shaped (C-11)', () => {
  for (const s of schema.sections) {
    assert.ok(s.label && s.label.length <= 40, `section ${s.id} has a short label`);
    for (const f of s.fields) {
      assert.ok(f.label, `${f.id} has a label`);
      if (f.kind === 'text' || f.kind === 'longText') assert.ok(f.maxLength, `${f.id} has a maximum length`);
      if (f.kind === 'image') {
        assert.ok(f.minWidth >= 900, `${f.id} asks for a picture wide enough for the design`);
        assert.ok(f.altRequired, `${f.id} requires a description for people who cannot see it`);
        assert.ok(f.aspectRatio, `${f.id} keeps the design's shape`);
      }
      if (f.kind === 'color') assert.ok(f.contrastWith, `${f.id} is checked against the text it carries`);
      if (f.kind === 'list') assert.ok(f.max && f.max <= 50, `${f.id} is bounded`);
    }
  }
});

test('every field is shown on the site, read through the content hook (C-9)', () => {
  const code = sourceFiles(path.join(ROOT, 'src'))
    .filter((f) => !f.includes(`${path.sep}content${path.sep}schema.ts`) && !f.includes(`${path.sep}demo${path.sep}`))
    .map((f) => fs.readFileSync(f, 'utf8'))
    .join('\n');
  for (const id of ids) {
    const read = new RegExp(`(\\.(text|longText|image|list|on|color|link)\\(|\\[)'${id.replace('.', '\\.')}'`);
    assert.match(code, read, `${id} is declared but never rendered`);
  }
  assert.doesNotMatch(code, /dangerouslySetInnerHTML|\.innerHTML\s*=/, 'content is shown as text, never as HTML');
});

const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'demo', 'fixture.json'), 'utf8'));
const items = fixture.menu.categories.flatMap((c) => c.items);

test('the big cup’s default drinks and every shelf’s category are on the demo menu', () => {
  const names = new Set(items.map((i) => i.name));
  const pours = fields.find((f) => f.id === 'hero.list').default.map((x) => x.name);
  assert.ok(pours.length >= 4 && new Set(pours).size === pours.length);
  assert.deepEqual(pours.filter((n) => !names.has(n)), []);
  const shelves = fields.find((f) => f.id === 'shelves.list').default.map((x) => x.category);
  assert.deepEqual(shelves, fixture.menu.categories.map((c) => c.name));
});

test('sweetness and ice are drawn as sliders: one choice each, five stops, one of them the usual', async () => {
  const { site } = await import('../src/content/site.ts');
  const sliders = fixture.menu.modifierGroups.filter((g) => site.slider.test(g.name));
  assert.ok(sliders.length >= 3, sliders.map((g) => g.name).join(', '));
  for (const g of sliders) {
    assert.deepEqual([g.min, g.max], [1, 1], `${g.name}: exactly one stop`);
    assert.ok(g.options.length >= 3 && g.options.length <= 7, `${g.name}: ${g.options.length} stops`);
  }
  for (const n of ['Sweetness', 'Ice']) assert.equal(sliders.find((g) => g.name === n)?.options.length, 5, n);
});

test('every topping finds its own picture, and layers never overlap or leave the cup', async () => {
  const { site } = await import('../src/content/site.ts');
  const { layerPicture, layersOf } = await import('../src/lib/layers.ts');
  const tops = [...new Set(fixture.menu.modifierGroups.filter((g) => site.layers.test(g.name)).flatMap((g) => g.options.map((o) => o.name)))];
  for (const t of tops) assert.ok(fs.existsSync(path.join(ROOT, 'public', layerPicture(t))), t);
  assert.equal(layerPicture('Egg pudding (contains milk and eggs)'), 'photos/top-pudding.png');
  for (const cup of ['photos/thai-tea.png', 'photos/brown-sugar-milk.png']) {
    const low = layersOf(cup, tops).filter((l) => l.top >= 0);
    for (const [i, l] of low.entries()) assert.ok(l.bottom <= 0.976 && l.top > 0.38 && (!i || Math.abs(l.bottom - low[i - 1].top) < 1e-9), `${cup}: ${l.key}`);
  }
});

test('an item states every allergen its options can bring', () => {
  const BRINGS = { milk: /contains milk|^(whole|evaporated) milk$/i, eggs: /contains (milk and )?eggs/i, gluten: /wheat/i, soybeans: /contains soy/i, nuts: /tree nuts/i };
  const missing = [];
  for (const i of items) for (const g of fixture.menu.modifierGroups.filter((x) => i.groupIds.includes(x.id))) for (const o of g.options) {
    for (const [code, re] of Object.entries(BRINGS)) if (re.test(o.name) && !i.allergens.some((a) => a.code === code)) missing.push(`${i.name}: ${o.name}`);
  }
  assert.deepEqual(missing, []);
  assert.ok(items.some((i) => i.allergens.some((a) => a.level === 'may_contain')));
});
