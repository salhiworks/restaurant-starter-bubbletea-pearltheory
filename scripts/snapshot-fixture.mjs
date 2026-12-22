#!/usr/bin/env node
// Builds Pearl Theory's demo fixture from REAL engine output (contract C-16).
//
// It creates a throwaway database on the engine's LOCAL stack (Postgres
// template + PostgREST + Supabase Auth, all on this computer), configures the
// fictional restaurant through the engine's own owner API — exactly what an
// owner would do in the dashboard — and snapshots what the database returns:
// the admin menu, settings and configuration. It also records real quotes for
// varied carts (src/demo/parity.json) so the demo engine can be checked
// against the database (tests/demo-parity.test.mjs).
//
// Needs the engine's private workspace (the sibling restaurant-engine repo,
// with `npm run db:start` running):
//   RTE_WORKSPACE=../../../restaurant-engine npm run snapshot-fixture
// Local only; it never contacts a hosted service. Fictional business,
// reserved example domains, 555-01xx phone numbers.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const workspace = path.resolve(process.env.RTE_WORKSPACE || path.join(site, '..', '..', '..', 'restaurant-engine'));
if (!fs.existsSync(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'))) {
  console.error(`The engine workspace was not found at ${workspace}. Set RTE_WORKSPACE.`);
  process.exit(1);
}
// An isolated database, state file and ports: never the engine's own preview.
const DB = 'rte_pearl_fixture';
process.env.RTE_HARNESS_DB = DB;
process.env.RTE_HARNESS_STATE = path.join(os.tmpdir(), 'rte-pearl-fixture.json');
process.env.RTE_HARNESS_GATEWAY_PORT = '55101';
process.env.RTE_HARNESS_POSTGREST_PORT = '55102';
process.env.RTE_HARNESS_AUTH_PORT = '55103';
const { prepareDatabase, startStack } = await import(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'));
const H = await import(path.join(workspace, 'apps', 'admin-harness', 'scripts', 'harness.mjs'));

const OWNER = { email: 'owner@pearl-theory.example', password: 'pearl-owner-local-only' };
const PHOTOS = JSON.parse(fs.readFileSync(path.join(site, 'src', 'demo', 'photos.json'), 'utf8'));

await prepareDatabase(DB, { fresh: true, auth: true });
const stack = await startStack({ database: DB, auth: true, siteUrl: 'http://127.0.0.1:5840', gatewayPort: 55101, postgrestPort: 55102, authPort: 55103 });
try {
  const service = H.serviceClient();
  const created = await service.auth.admin.createUser({ email: OWNER.email, password: OWNER.password, email_confirm: true });
  if (created.error) throw new Error(created.error.message);
  await H.superuser((db) => db.query("select restaurant.grant_role($1, 'owner')", [OWNER.email]));
  const owner = await H.signedIn(OWNER);
  const call = (fn, args) => H.call(owner, fn, args);

  // ---- The business -------------------------------------------------------
  await call('restaurant_admin_update_settings', {
    p_patch: {
      businessName: 'Pearl Theory', phone: '+19495550142', email: 'hello@pearl-theory.example',
      addressLine1: '1180 Tessera Walk', addressLine2: 'Suite 4', locality: 'Irvine', region: 'CA', postcode: '92618', countryCode: 'US',
      currency: 'USD', locale: 'en-US', timeZone: 'America/Los_Angeles',
      pickupEnabled: true, pickupPrepMinutes: 10, deliveryEnabled: true, deliveryPrepMinutes: 35,
      acceptanceMode: 'manual', acceptanceExpiryMinutes: 10, laterTodayEnabled: true, scheduledDaysAhead: 5, slotMinutes: 15,
      // An example rate, added at checkout: the owner sets the real one.
      taxMode: 'exclusive', taxRatePpm: 77500, taxLabel: 'Sales tax', taxDeliveryFee: false,
    },
  });
  const P = (weekday, opens, closes) => ({ weekday, opens, closes });
  // Late on Friday and Saturday.
  await call('restaurant_admin_save_hours', {
    p_kind: 'opening',
    p_hours: [...[1, 2, 3, 4].map((d) => P(d, '11:00', '22:00')), P(5, '11:00', '00:00'), P(6, '10:00', '00:00'), P(7, '10:00', '22:00')],
  });
  // Online ordering around the clock, so the DEMO takes orders whenever someone
  // tries it (a demo convenience: a real shop sets its own ordering hours).
  await call('restaurant_admin_save_hours', { p_kind: 'ordering', p_hours: [1, 2, 3, 4, 5, 6, 7].map((d) => P(d, '00:00', '00:00')) });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Great Park & Portola Springs', fee: 299, minimum: 1500, freeOver: 4000, active: true } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Woodbridge', fee: 399, minimum: 1800, active: true, postcodes: [{ postcode: '92604' }, { postcode: '92614' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'University Park & Turtle Rock', fee: 599, minimum: 2500, active: true, postcodes: [{ postcode: '92612' }, { postcode: '92603' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Tustin', fee: 799, minimum: 4000, active: false, postcodes: [{ postcode: '92780' }] } });
  await call('restaurant_admin_save_payment_methods', { p_methods: [{ code: 'cash', enabled: true, pickup: true, delivery: true }, { code: 'card_in_person', enabled: true, pickup: true, delivery: true }] });

  // ---- Option groups --------------------------------------------------------
  // The website draws a required single choice whose name matches content/site.ts (slider) as a
  // slider with stops, in the order given here: keep them from least to most.
  // What an option brings into the cup. The engine keeps allergens on the item, not on its options, so an
  // item states here everything its choices can add ("may contain"), on top of how it is made.
  const BRINGS = {
    'Whole milk': ['milk'],
    'Evaporated milk': ['milk'],
    'Oat milk (may contain wheat)': ['gluten'],
    'Soy milk (contains soy)': ['soybeans'],
    'Almond milk (contains tree nuts)': ['nuts'],
    'Egg pudding (contains milk and eggs)': ['milk', 'eggs'],
    'Cheese foam (contains milk)': ['milk'],
    'Condensed milk (contains milk)': ['milk'],
    'Vanilla soft serve (contains milk)': ['milk'],
    'Garlic mayonnaise (contains eggs)': ['eggs'],
  };
  const broughtBy = new Map();
  const group = async (g) => {
    const { id } = await call('restaurant_admin_save_modifier_group', { p_group: g });
    broughtBy.set(id, g.options.flatMap((x) => BRINGS[x.name] ?? []));
    return id;
  };
  const withOptions = (i) => {
    if (!i.allergens) return i;
    const stated = new Set(i.allergens.map((x) => x.code));
    const added = [...new Set((i.groupIds ?? []).flatMap((id) => broughtBy.get(id) ?? []))].filter((code) => !stated.has(code));
    // Nothing is called gluten-free or dairy-free when one of its own options is not.
    const off = [added.includes('gluten') && 'gluten_free', added.includes('milk') && 'dairy_free'];
    return {
      ...i,
      allergens: [...i.allergens, ...added.map((code) => ({ code, level: 'may_contain' }))],
      ...(i.dietaryTags ? { dietaryTags: i.dietaryTags.filter((tag) => !off.includes(tag)) } : {}),
    };
  };
  const o = (name, priceDelta = 0, isDefault = false) => ({ name, priceDelta, isDefault });
  const sweetness = await group({ name: 'Sweetness', description: '100% is the recipe. Fruit and milk keep a little of their own at 0%.', min: 1, max: 1, options: [o('0%'), o('25%'), o('50%'), o('75%', 0, true), o('100%')] });
  const syrup = await group({ name: 'Brown sugar', description: 'How much syrup goes down the wall of the cup.', min: 1, max: 1, options: [o('Lightest'), o('Light'), o('Regular', 0, true), o('Heavy'), o('Heaviest')] });
  const ice = await group({ name: 'Ice', description: 'Less ice means more drink, for the same price.', min: 1, max: 1, options: [o('None'), o('A little'), o('Half'), o('Regular', 0, true), o('Extra')] });
  const OTHER = [o('Oat milk (may contain wheat)', 75), o('Soy milk (contains soy)', 50), o('Almond milk (contains tree nuts)', 75)];
  const MILK_NOTE = 'Each one names what it brings.';
  const milk = await group({ name: 'Milk', description: MILK_NOTE, min: 1, max: 1, options: [o('Whole milk', 0, true), ...OTHER] });
  const thaiMilk = await group({ name: 'Milk', description: MILK_NOTE, min: 1, max: 1, options: [o('Evaporated milk', 0, true), ...OTHER] });
  const LAYERS = [o('Crystal boba', 75), o('Grass jelly', 75), o('Lychee jelly', 75), o('Egg pudding (contains milk and eggs)', 100), o('Sweet red beans', 75)];
  const FOAM = o('Cheese foam (contains milk)', 125);
  const toppings = await group({ name: 'Toppings', description: 'They go in first, from the bottom up.', min: 0, max: 3, options: [o('Tapioca pearls', 75), ...LAYERS, FOAM] });
  const onPearls = await group({ name: 'Toppings', description: 'Tapioca pearls are already in. These go on top of them.', min: 0, max: 3, options: [o('More tapioca pearls', 75), ...LAYERS, FOAM] });
  const underFoam = await group({ name: 'Toppings', description: 'They go in first, from the bottom up.', min: 0, max: 3, options: [o('Tapioca pearls', 75), ...LAYERS] });
  const heat = await group({ name: 'Heat', description: 'White pepper and chili, shaken on at the end.', min: 1, max: 1, options: [o('None'), o('A little', 0, true), o('Medium'), o('Hot')] });
  const waffle = await group({ name: 'With it', min: 0, max: 2, options: [o('Brown sugar syrup', 75), o('Condensed milk (contains milk)', 75), o('Vanilla soft serve (contains milk)', 225)] });
  const dip = await group({ name: 'Dip', min: 0, max: 1, options: [o('Plum ketchup', 50), o('Garlic mayonnaise (contains eggs)', 75)] });

  // ---- Menu -------------------------------------------------------------------
  // Caffeine is stated as a plain fact, per category or drink; nothing here is a health claim.
  const cat = async (c) => (await call('restaurant_admin_save_category', { p_category: c })).id;
  const brown = await cat({ name: 'Brown sugar', description: 'Warm pearls straight from the syrup, then ice-cold milk. The stripes last about five minutes.' });
  const milkTea = await cat({ name: 'Milk tea', description: 'Tea brewed strong every hour, so the milk has something to push against. All of these have caffeine.' });
  const fruit = await cat({ name: 'Fruit tea', description: 'Cold tea, real fruit, no milk.' });
  const matcha = await cat({ name: 'Matcha & taro', description: 'Whisked to order, mashed by hand.' });
  const cheese = await cat({ name: 'Cheese foam', description: 'Cream cheese, cream and salt, whipped until it sits. Drink through it, not with a straw.' });
  const slush = await cat({ name: 'Slush', description: 'Whole fruit and ice. No tea, no caffeine.' });
  const snacks = await cat({ name: 'Snacks', description: 'Something to chew between chews.' });

  const A = (codes, may = []) => ({ allergenInfo: 'provided', allergens: [...codes.map((code) => ({ code, level: 'contains' })), ...may.map((code) => ({ code, level: 'may_contain' }))] });
  const v = (name, price) => ({ name, price });
  const ids = {};
  const item = async (i) => { ids[i.name] = (await call('restaurant_admin_save_item', { p_item: { allowInstructions: true, maxQuantity: 24, ...withOptions(i) } })).id; return ids[i.name]; };
  const MAY = ['soybeans', 'nuts'];
  const drink = (categoryId, name, price, description, groupIds, extra = {}) => item({ categoryId, name, description, variants: [v('Regular', price), v('Large', price + 100)], groupIds, ...A(['milk'], MAY), dietaryTags: ['vegetarian'], ...extra });
  const NO_MILK = { ...A([], ['milk', ...MAY]), dietaryTags: ['vegan'] };

  await drink(brown, 'Brown sugar', 625, 'Cold milk, dark syrup, warm pearls. No tea in this one, and no caffeine.', [syrup, ice, milk, onPearls]);
  await drink(brown, 'Brown sugar oolong', 650, 'Roasted oolong poured on last, so it sinks through the milk. Has caffeine.', [syrup, ice, milk, onPearls]);
  await drink(brown, 'Brown sugar cocoa', 675, 'Dark cocoa milk under the same stripes. A little caffeine, from the cocoa.', [syrup, ice, milk, onPearls]);

  await drink(milkTea, 'Pearl milk tea', 575, 'Black tea, milk, pearls. The one everything else is measured against.', [sweetness, ice, milk, onPearls]);
  await drink(milkTea, 'Jasmine milk tea', 575, 'Green tea scented with jasmine. Light, floral, clean at the end.', [sweetness, ice, milk, toppings]);
  await drink(milkTea, 'Roasted oolong', 595, 'Toasty and almost bitter, like the crust of good bread.', [sweetness, ice, milk, toppings]);
  await drink(milkTea, 'Thai tea', 595, 'Orange, sweet and spiced, with evaporated milk poured over the top.', [sweetness, ice, thaiMilk, toppings]);

  await drink(fruit, 'Passion fruit', 625, 'Green tea with a whole passion fruit, seeds and all. Has caffeine.', [sweetness, ice, toppings], NO_MILK);
  await drink(fruit, 'Peach oolong', 625, 'Golden oolong and slices of ripe peach. Has caffeine.', [sweetness, ice, toppings], NO_MILK);
  await drink(fruit, 'Pink grapefruit', 625, 'Green tea and ruby grapefruit, pith off, pulp in. Has caffeine.', [sweetness, ice, toppings], NO_MILK);
  await drink(fruit, 'Winter melon', 575, 'Winter melon cooked down until it tastes like caramel, with lemon. No tea, no caffeine.', [sweetness, ice, toppings], NO_MILK);

  await drink(matcha, 'Berry matcha', 725, 'Crushed strawberry, cold milk, matcha poured last. Has caffeine.', [sweetness, ice, milk, toppings]);
  await drink(matcha, 'Matcha milk', 675, 'Two spoons of matcha whisked with water, then milk. Nothing else. Has caffeine.', [sweetness, ice, milk, toppings]);
  await drink(matcha, 'Taro milk', 650, 'Steamed taro, mashed and smeared up the wall of the cup. No tea, no caffeine.', [sweetness, ice, milk, toppings]);

  await drink(cheese, 'Cheese foam black', 650, 'Black tea, very cold, under salted foam and cocoa. Has caffeine.', [sweetness, ice, underFoam]);
  await drink(cheese, 'Cheese foam jasmine', 650, 'Jasmine green tea under salted foam and matcha. Has caffeine.', [sweetness, ice, underFoam]);
  await drink(cheese, 'Cheese foam strawberry', 725, 'Blended strawberry under salted foam. No tea, no caffeine.', [sweetness, underFoam]);

  await drink(slush, 'Mango slush', 675, 'Two mangoes to a cup, and more cut into the bottom.', [sweetness, toppings], NO_MILK);
  await drink(slush, 'Watermelon slush', 650, 'Watermelon, ice and a pinch of salt.', [sweetness, toppings], NO_MILK);
  await drink(slush, 'Kumquat lime slush', 650, 'Whole kumquats and lime, sharp enough to wake you up.', [sweetness, toppings], NO_MILK);

  await item({ categoryId: snacks, name: 'Popcorn chicken', description: 'Thigh meat in sweet potato starch, fried twice, with basil that shatters.', variants: [v('For one', 850), v('To share', 1450)], groupIds: [heat], ...A(['gluten', 'soybeans'], ['eggs', 'milk']) });
  await item({ categoryId: snacks, name: 'Egg waffle', description: 'Crisp between the bubbles, soft inside them. Made when you order.', price: 795, groupIds: [waffle], ...A(['gluten', 'eggs', 'milk']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: snacks, name: 'Mochi trio', description: 'Black sesame, peanut and taro. One of each.', price: 675, ...A(['sesame', 'peanuts'], ['gluten', 'milk', 'nuts']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: snacks, name: 'Sweet potato fries', description: 'Dusted with sour plum powder while they are hot.', price: 625, groupIds: [dip], ...A([], ['gluten', 'soybeans']), dietaryTags: ['vegan'] });

  // Today the winter melon and the large kumquat lime are gone (the engine marks them; the site only shows it).
  const adminMenu = await call('restaurant_admin_get_menu');
  const all = () => adminMenu.categories.flatMap((c) => c.items);
  const largeLime = all().find((i) => i.id === ids['Kumquat lime slush']).variants.find((x) => x.name === 'Large');
  // Sold out "until I turn it back on", so the demo's examples never expire (a dated "available again"
  // time would quietly end them). Real restaurants choose their own; production behaviour is unchanged.
  await call('restaurant_admin_set_sold_out', { p_kind: 'variant', p_id: largeLime.id, p_until: 'indefinitely' });
  await call('restaurant_admin_set_sold_out', { p_kind: 'item', p_id: ids['Winter melon'], p_until: 'indefinitely' });
  // The engine opens online ordering only after one test order went through the kitchen.
  const first = all().find((i) => i.id === ids['Sweet potato fries']);
  const tcart = { fulfillment: { method: 'pickup' }, lines: [{ itemId: first.id, quantity: 1 }] };
  const tq = await call('restaurant_admin_quote_test_order', { p_cart: tcart });
  const tr = await call('restaurant_admin_place_test_order', {
    p_request: { idempotencyKey: crypto.randomBytes(32).toString('base64url'), cart: tcart, quoteFingerprint: tq.fingerprint, customer: { name: 'Test order', phone: '+19495550100', email: OWNER.email }, paymentMethod: 'cash' },
  });
  const tid = await H.idOf(owner, tr.code);
  for (const to of ['accepted', 'preparing', 'ready', 'completed']) await H.transition(owner, tid, to);
  await call('restaurant_admin_open_ordering');

  // ---- Snapshot -------------------------------------------------------------
  const menu = await call('restaurant_admin_get_menu');
  const settings = await call('restaurant_admin_get_settings');
  const configuration = await call('restaurant_admin_get_configuration');
  // Photos are the starter's own files (public/photos), listed by item name in src/demo/photos.json.
  const missingPhotos = [];
  for (const c of menu.categories) for (const i of c.items) {
    const file = PHOTOS.items[i.name];
    if (file) {
      if (!fs.existsSync(path.join(site, 'public', file))) missingPhotos.push(file);
      i.image = file;
    }
  }
  const pick = (x, keys) => Object.fromEntries(keys.map((k) => [k, x[k]]));
  const fixture = {
    format: 'restaurant-engine-demo-fixture@1',
    source: 'Snapshot of restaurant_admin_get_menu / _get_settings / _get_configuration from a local engine database configured by scripts/snapshot-fixture.mjs (fictional data).',
    menu: { ...menu, revision: 1 },
    settings: pick(settings, ['businessName', 'phone', 'email', 'addressLine1', 'addressLine2', 'locality', 'region', 'postcode', 'countryCode',
      'currency', 'locale', 'timeZone', 'taxMode', 'taxRatePpm', 'taxLabel', 'taxDeliveryFee', 'acceptanceMode', 'acceptanceExpiryMinutes',
      'emailRequired', 'pickupEnabled', 'pickupPrepMinutes', 'pickupMinimum', 'deliveryEnabled', 'deliveryPrepMinutes', 'laterTodayEnabled',
      'scheduledDaysAhead', 'slotMinutes', 'slotCapacity', 'maxLines', 'maxQuantityPerLine', 'maxItemsPerOrder', 'maxOpenOrdersPerPhone',
      'ordersPerHourCap', 'retentionDays', 'trackingAccessDays']),
    configuration: { hours: configuration.hours, closures: [], deliveryZones: configuration.deliveryZones, paymentMethods: configuration.paymentMethods },
  };

  // ---- Parity evidence: the public menu and real quotes for varied carts ----
  const visitor = H.client();
  const publicMenu = await H.call(visitor, 'restaurant_get_menu');
  const status = await H.call(visitor, 'restaurant_get_ordering_status');
  const orderable = publicMenu.categories.flatMap((c) => c.items).filter((i) => i.available && (i.variants.length ? i.variants.some((x) => x.available) : i.price !== null));
  let seed = 57;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const choice = (a) => a[Math.floor(rand() * a.length)];
  const zones = status.methods.delivery.zones ?? [];
  const carts = [];
  for (let n = 0; n < 60; n++) {
    const lines = [];
    for (let k = 0, count = 1 + Math.floor(rand() * 4); k < count; k++) {
      const it = choice(orderable);
      const line = { itemId: it.id, quantity: 1 + Math.floor(rand() * 3) };
      if (it.variants.length) line.variantId = choice(it.variants.filter((x) => x.available)).id;
      const options = [];
      for (const g of it.modifierGroups) {
        const avail = g.options.filter((x) => x.available);
        const want = Math.max(g.min, Math.floor(rand() * 3));
        for (const op of avail.slice(0, Math.min(want, g.max ?? want, avail.length))) options.push(op.id);
      }
      if (options.length) line.options = options;
      lines.push(line);
    }
    const zone = choice(zones);
    carts.push({ fulfillment: n % 3 === 0 && zone ? { method: 'delivery', zoneId: zone.id, ...(zone.postcodeRequired ? { postcode: zone.name === 'Woodbridge' ? '92604' : '92612' } : {}) } : { method: 'pickup' }, lines });
  }
  const sized = orderable.find((i) => i.variants.length);
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: sized.id, quantity: 1 }] }); // a missing size: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: ids['Winter melon'], quantity: 1 }] }); // sold out: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [] });
  const quotes = [];
  for (const cart of carts) {
    const { data } = await visitor.rpc('restaurant_quote', { p_cart: cart });
    quotes.push({ cart, answer: data });
  }

  fs.writeFileSync(path.join(site, 'src', 'demo', 'fixture.json'), `${JSON.stringify(fixture, null, 2)}\n`);
  fs.writeFileSync(path.join(site, 'src', 'demo', 'parity.json'), `${JSON.stringify({ publicMenu, quotes }, null, 2)}\n`);
  const items = menu.categories.reduce((n, c) => n + c.items.length, 0);
  console.log(`Wrote src/demo/fixture.json: ${menu.categories.length} categories, ${items} items, ${menu.modifierGroups.length} option groups, ${configuration.deliveryZones.length} delivery areas.`);
  console.log(`Wrote src/demo/parity.json: ${quotes.length} real quotes (${quotes.filter((q) => q.answer.ok).length} priced, ${quotes.filter((q) => !q.answer.ok).length} refused).`);
  if (missingPhotos.length) console.log(`Photos listed but not in public/: ${missingPhotos.join(', ')}`);
} finally {
  await stack.stop();
  await H.superuser(async () => {}).catch(() => {});
}
process.exit(0);
