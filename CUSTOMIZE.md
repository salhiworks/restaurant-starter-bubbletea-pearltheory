# Making Pearl Theory yours

Most of the site is changed in the restaurant's dashboard, without touching
code. A few things are set once in the files, before the first deploy.

## In the dashboard (no code)

- **Menu, prices, sizes and choices, what is sold out, opening and ordering
  hours, closures, delivery areas, payment methods, tax, pausing orders.** The
  website shows them as the dashboard sets them.
- **Sweetness, ice and heat:** an option group with one of those words in its
  name ("choose 1", three to seven options) becomes a slider. The options are
  its stops, in the order you give them.
- **Toppings:** a group called *Toppings* is drawn in the cup. Each option
  finds its layer by a word in its name: tapioca or pearls, crystal, grass,
  lychee or jelly, pudding, bean, foam. Anything else is drawn as crystal boba.
- **Allergens:** give each drink what its options can bring as well, as "may
  contain" (soy from soy milk, nuts from almond milk, eggs from pudding), and
  say it in the option's name.
- **Menu pictures:** add a photograph of your own to each item in the Menu
  section. The starter's drinks share one cup, one camera and one light, cut
  out with the plastic left see-through; `PHOTOS.md` says how to make yours
  match. An ordinary photo works too: it is shown whole, with round corners,
  and gets no layers. An item without a picture is an empty cup.
- **The Website page** (fields declared in `src/content/schema.ts`):
  - *Name and colour:* the shop's name, what and where, and the colour of the
    order buttons and the bar (four choices, all dark: they are pearls).
  - *The big cup:* the drinks on the first screen, in order, and the light each
    one throws on the counter. Write each exactly as on your menu: its price,
    picture, words and "sold out" then follow the menu by themselves. Up to
    nine; two or three short words look best.
  - *Note over the menu:* one line for news; switch it off when there is
    nothing to say.
  - *How the menu stands:* how each category is shown (on syrup, on a shelf,
    before the lit wall, very close, only the tops, leaning, food), and the
    picture behind the syrup shelf. A new category stands on a plain shelf.
  - *The theory page:* heading, introduction, the word in Chinese and what it
    means (leave the word empty to hide it), and a text for each of the three
    parts with two pictures.
  - *The visit page:* heading, text, getting here, and the picture of the shop.
  - *Footer:* links (email, social) and the small print (allergens).

  Save a draft, look at it in the preview beside the fields, then publish.
  Earlier versions stay in History.

## In the files, once, before the first deploy

- **`index.html`:** the title, the description, the link-preview (Open Graph)
  tags and the `Restaurant` structured data. Search engines and link previews
  read this file as it is, before any published words arrive, so write your
  own name, street, city, phone and email here (the words should match what
  you publish on the Website page).
- **The link preview:** `public/photos/share.jpg` (1200 × 630) is a file,
  not a field.
- **The AI illustrations:** every food and room picture in this starter is an
  AI illustration made for the demo. Replace them with photographs of your own
  food and room before you open (`PHOTOS.md` lists each one, where it appears
  and its terms). Until the last one is replaced, the footer of your live site
  carries one small line saying the food pictures were made with AI.
- **The favicon:** `public/favicon.svg` is one pearl on lilac.
- **The words that make a slider or a layer:** `slider` and `layers` in
  `src/content/site.ts`. Change them if your groups are called something else.

## The look

- **Colours and type** are CSS variables at the top of `src/styles.css`. The
  button colour comes from the dashboard; the rest is set there. Everything is
  set in one family, M PLUS Rounded 1c (500, 800, 900), self-hosted from
  `@fontsource`. The big names are sized from the font's own letter widths
  (`src/lib/lettering.ts`): another display face needs its widths there.
- **The feel of the pearls** is a few numbers at the top of
  `src/lib/pearls.ts`: gravity, grip, top speed. How many there are and how
  large is a `Measure` beside each place that uses them (`heap` in
  `src/site/Hero.tsx`, `few` in `ItemSheet.tsx`, `crumbs` in `Layout.tsx`).
  Their picture is `public/photos/pearl-strip.png`, six pearls in a row.
- **The size of the big cup** is `--cup-w` in `src/styles.css` and `CUP_SIZES` in
  `src/site/Hero.tsx`, and the same `sizes` again in the preload in
  `index.html`; keep them the same.
- **Keep it usable:** text contrast of at least 4.5:1, touch targets of at
  least 44 × 44 px, a visible focus ring, no sideways scrolling from 320 px
  up, and no motion when the visitor asks for reduced motion.
- **The dashboard's colour** is the `accent` and `accentText` props in
  `src/site/Admin.tsx`. The dashboard itself stays as the engine makes it.

## The demo restaurant

`src/demo/fixture.json` is the demo's menu, settings, hours and delivery
areas: a snapshot of what the engine returns, made by
`npm run snapshot-fixture` from a local engine database. Keep it fictional:
no real people, phone numbers or addresses (555-0100 to 555-0199 numbers and
`.example` domains are reserved for fiction; `npm test` checks this).

## Do not change

- The demo and preview notices in the footer and above "Place order", the
  "Demo order" labels and the "Demo dashboard" line (translate them if you
  need to; do not remove them).
- The mode logic in `src/lib/engine.ts`.
- The hidden spam-trap field in checkout.
- The tracking link format (`/track#t=…`).
- A field id in `src/content/schema.ts` that has been published: add new
  fields instead (and raise the schema's `version`).
