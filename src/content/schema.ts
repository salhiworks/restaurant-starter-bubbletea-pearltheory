// What the shop's owner may change on this website from the dashboard
// (Website page). The starter owns the design; the engine owns the menu,
// prices, hours, delivery areas and ordering. Fictional business, en-US.
//
// Field ids are a contract with stored values: add new ids, never reuse or
// rename one (a removed id's value is simply ignored). Bump `version` when
// the schema changes.
import { defineSiteContent } from '@profitstudio/restaurant-engine';
import { GLOW_NAMES } from '../lib/glow.ts';
import { LOOKS } from '../lib/looks.ts';

const photo = (path: string, alt: string, w: number, h: number) => ({ $t: 'image' as const, path, alt, w, h });
const GLOW = GLOW_NAMES.map((value) => ({ value, label: value[0]!.toUpperCase() + value.slice(1) }));

export const PEARL_CONTENT = defineSiteContent({
  starterId: 'bubbletea-pearltheory',
  version: 1,
  sections: [
    {
      id: 'brand',
      label: 'Name and colour',
      description: 'How the shop appears on every page and in the browser tab.',
      fields: [
        { id: 'brand.name', kind: 'text', label: 'Shop name', help: 'Printed on the cup, in the bar at the bottom and in the browser tab.', default: 'Pearl Theory', maxLength: 28, required: true },
        { id: 'brand.place', kind: 'text', label: 'What and where', help: 'A few words that go with the name.', default: 'Bubble tea in Irvine', maxLength: 40 },
        {
          id: 'brand.accent', kind: 'color', label: 'Button colour', help: 'The order buttons and the bar. They are pearls, so all the choices are dark.',
          default: '#24100a', contrastWith: '#ffffff', minContrast: 9,
          options: ['#24100a', '#1f1433', '#0f2a1c', '#111111'],
        },
      ],
    },
    {
      id: 'hero',
      label: 'The big cup',
      description: 'The first screen. Each line fills the cup with one drink from your menu, with its price, its picture and its Add button.',
      fields: [
        {
          id: 'hero.list', kind: 'list', label: 'Drinks in the cup', help: 'Write each one exactly as it is named on your menu, in the order people meet them. Two or three short words look best. One that is not on the menu is left out; if none is, the cup shows the first drinks with a picture.', itemLabel: 'Drink', max: 9,
          fields: [
            { id: 'name', kind: 'text', label: 'Menu item', default: '', maxLength: 80, required: true },
            { id: 'glow', kind: 'choice', label: 'Light it throws', default: 'amber', options: GLOW },
          ],
          default: [
            { name: 'Brown sugar', glow: 'amber' },
            { name: 'Berry matcha', glow: 'green' },
            { name: 'Mango slush', glow: 'yellow' },
            { name: 'Taro milk', glow: 'violet' },
            { name: 'Peach oolong', glow: 'orange' },
            { name: 'Pearl milk tea', glow: 'amber' },
            { name: 'Watermelon slush', glow: 'pink' },
          ],
        },
      ],
    },
    {
      id: 'notice',
      label: 'Note over the menu',
      description: 'One line for a special, a holiday or news. Switch it off when there is nothing to say.',
      visibility: 'notice.show',
      fields: [
        { id: 'notice.show', kind: 'toggle', label: 'Show the note', help: 'Turn off to hide the note without losing its words.', default: true },
        { id: 'notice.text', kind: 'text', label: 'Message', help: 'One sentence: what is new and when.', default: 'Pearls come out of the syrup every two hours. Order ahead and we time yours to the pot.', maxLength: 110, required: true },
      ],
    },
    {
      id: 'shelves',
      label: 'How the menu stands',
      description: 'The menu itself is edited on the Menu page. Here you only choose how each category is shown.',
      advanced: true,
      fields: [
        {
          id: 'shelves.list', kind: 'list', label: 'Categories', help: 'Write each one exactly as it is named on your menu. A category that is not listed stands on a plain shelf.', itemLabel: 'Category', max: 16,
          fields: [
            { id: 'category', kind: 'text', label: 'Category', default: '', maxLength: 80, required: true },
            { id: 'look', kind: 'choice', label: 'Shown as', default: 'shelf', options: LOOKS.map((l) => ({ ...l })) },
          ],
          default: [
            { category: 'Brown sugar', look: 'syrup' },
            { category: 'Milk tea', look: 'shelf' },
            { category: 'Fruit tea', look: 'light' },
            { category: 'Matcha & taro', look: 'close' },
            { category: 'Cheese foam', look: 'tops' },
            { category: 'Slush', look: 'lean' },
            { category: 'Snacks', look: 'plates' },
          ],
        },
        { id: 'shelves.syrup', kind: 'image', label: 'Picture behind the syrup shelf', help: 'Wide (16:9) and dark, with a calm upper third: the category’s name stands on it.', minWidth: 1600, aspectRatio: 16 / 9, altRequired: true, default: photo('photos/syrup.jpg', 'Black tapioca pearls simmering in glossy brown sugar syrup', 1920, 1080) },
      ],
    },
    {
      id: 'theory',
      label: 'The theory page',
      description: 'What makes a good pearl.',
      fields: [
        { id: 'theory.title', kind: 'text', label: 'Heading', default: 'It has to be Q', maxLength: 32, required: true },
        { id: 'theory.intro', kind: 'longText', label: 'Introduction', help: 'One or two sentences under the heading.', maxLength: 280, default: 'In Taiwan, food that pushes back when you bite it is called Q. If it pushes back twice, it is QQ. A pearl that is not at least Q does not go in the cup.' },
        { id: 'theory.word', kind: 'text', label: 'Word in Chinese', help: 'Two characters at most. Leave empty to hide it.', default: '珍珠', maxLength: 4 },
        { id: 'theory.wordMeaning', kind: 'text', label: 'What the word means', default: 'zhēnzhū: pearls. It is what everyone calls them.', maxLength: 90 },
        { id: 'theory.roll', kind: 'longText', label: 'First: rolled', help: 'Two or three sentences.', maxLength: 260, default: 'Tapioca starch and brown sugar, kneaded while it is still too hot to be comfortable, then cut and rolled until every piece is round enough to run away.' },
        { id: 'theory.rollImage', kind: 'image', label: 'First: picture', help: 'Upright (4:5).', minWidth: 900, aspectRatio: 4 / 5, altRequired: true, default: photo('photos/rolling.jpg', 'Freshly rolled brown sugar tapioca balls dusted with starch, with the dough log behind them', 1440, 1800) },
        { id: 'theory.cook', kind: 'longText', label: 'Second: simmered', help: 'Two or three sentences.', maxLength: 260, default: 'Boiled, rested with the lid on, then left in dark syrup until the middle is no longer white. Skip the rest and you get a soft outside and a chalky heart.' },
        { id: 'theory.cookImage', kind: 'image', label: 'Second: picture', help: 'Wide (16:9).', minWidth: 1600, aspectRatio: 16 / 9, altRequired: true, default: photo('photos/syrup.jpg', 'Black tapioca pearls simmering in glossy brown sugar syrup', 1920, 1080) },
        { id: 'theory.time', kind: 'longText', label: 'Third: thrown away', help: 'Two or three sentences.', maxLength: 260, default: 'A cooked pearl is Q for about four hours. After that it stiffens and no syrup brings it back. So the pots are small, there is always one on, and the old ones go in the bin.' },
      ],
    },
    {
      id: 'visit',
      label: 'The visit page',
      description: 'Hours, the address and delivery areas come from your restaurant settings. These are the words and the picture around them.',
      fields: [
        { id: 'visit.title', kind: 'text', label: 'Heading', default: 'Follow the purple light', maxLength: 44, required: true, help: 'Something people can look for from the street.' },
        { id: 'visit.body', kind: 'longText', label: 'Text', help: 'A few sentences about the shop and pickup. Leave an empty line between paragraphs.', maxLength: 500, default: 'One counter, one bench and a wall that glows. You can see every drink on the shelf before you choose.\n\nPickup orders stand at the left end of the counter with your name on the lid. Shake it before you open it. Or don’t, and watch.' },
        { id: 'visit.parking', kind: 'text', label: 'Getting here', help: 'Parking, transit or the nearest landmark.', default: 'Free parking behind the building. Bikes lock up by the tree.', maxLength: 120 },
        { id: 'visit.image', kind: 'image', label: 'The shop', help: 'Wide (3:2): the front, the room or the counter.', minWidth: 1200, aspectRatio: 3 / 2, altRequired: true, default: photo('photos/shop.jpg', 'The shop at dusk: a glass front, a dark counter and a glowing lavender wall with a row of drinks on a shelf', 1920, 1280) },
      ],
    },
    {
      id: 'footer',
      label: 'Footer',
      advanced: true,
      fields: [
        {
          id: 'footer.links', kind: 'list', label: 'Links', help: 'Up to five: email, phone, social pages. Each needs the words people see.', itemLabel: 'Link', max: 5,
          fields: [{ id: 'link', kind: 'link', label: 'Link', default: null, allow: ['https', 'mailto', 'tel'], required: true }],
          default: [{ link: { $t: 'link', href: 'mailto:hello@pearl-theory.example', label: 'Email us' } }],
        },
        { id: 'footer.note', kind: 'text', label: 'Small print', help: 'A short line at the bottom of every page, like an allergy note.', default: 'Milk, soy, tree nuts, peanuts, sesame, eggs and wheat are all used at one counter. Tell us about allergies before you order.', maxLength: 150 },
      ],
    },
  ],
});
