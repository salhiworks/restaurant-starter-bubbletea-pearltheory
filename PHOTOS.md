# Pictures in this starter

Every picture of drinks, food and the shop in this starter is an **AI
illustration**. They were generated for the fictional Pearl Theory on the
Profit Studio owner's Higgsfield account (GPT Image 2.6) in December 2026.
None of them is a photograph of a real shop's food. While the site runs as a
demo or a preview, its footer says so. A live site says so in one quiet footer
line ("Illustrative food pictures made with AI.") for as long as it still
shows one of them; the line goes away by itself once you have replaced them
all.

**Replace them with photographs of your own food and room before you open.**
A menu picture tells a customer what they will get, so it has to be yours.

- **Menu pictures:** add your own to each item in the dashboard's Menu
  section. (In the demo, the menu pictures are files in `public/photos/`,
  attached to the items by `src/demo/photos.json`.)
- **The syrup, the two pictures of the theory page, and the shop:** replace
  them in the dashboard's Website Editor.
- **The link preview:** replace `public/photos/share.jpg`.

| Picture | What it shows | Where it appears |
|---|---|---|
| `brown-sugar-milk`, `brown-sugar-oolong`, `brown-sugar-cocoa` | Brown sugar drinks with tiger stripes | The big cup, the menu, the item window, the order, tracking |
| `pearl-milk-tea`, `jasmine-milk-tea`, `roasted-oolong-milk-tea`, `thai-tea` | Milk teas | The same places |
| `passion-fruit-green`, `peach-oolong`, `grapefruit-green`, `winter-melon-lemon` | Fruit teas | The same places |
| `berry-matcha`, `matcha-milk`, `taro-milk` | Matcha and taro | The same places |
| `cheese-black`, `cheese-jasmine`, `cheese-strawberry` | Teas under cheese foam (`cheese-black` is also the foam layer) | The same places |
| `mango-slush`, `watermelon-slush`, `kumquat-lime-slush` | Slushes | The same places |
| `popcorn-chicken`, `egg-waffle`, `mochi`, `sweet-potato-fries` | Snacks | The menu, the item window, the order |
| `empty` | The empty cup | Tracking, items without a picture |
| `top-pearls`, `top-crystal`, `top-grass`, `top-pudding`, `top-lychee`, `top-redbean` | The same cup filled with one topping | Layers in the item window and the order |
| `pearl-strip` | Six single pearls | The loose pearls, everywhere |
| `syrup.jpg` | Pearls simmering in syrup | The brown sugar shelf and the theory page (Website Editor) |
| `rolling.jpg` | Freshly rolled pearls | The theory page (Website Editor) |
| `shop.jpg` | The shop at dusk with its lilac wall | The visit page (Website Editor: "The shop") |
| `share.jpg` | The first screen of this website, with the pictures above | Link previews (`index.html`) |

The full record for each picture is in `photos.provenance.json`: model,
prompt, job id, date and the original's checksum.

## A new drink in the same cup

All drinks were made from the first one as the reference, so the cup never
moves: the same tall clear cup filled to just under the rim, the camera at the
height of its middle, the light from behind through a plain lilac panel. They
were cut out with one shared matte that leaves the plastic see-through. The
picture is 1121 × 1884, the cup fills it from edge to edge, and
`src/lib/cup.ts` says where the drink's surface and its lowest layer are. Keep
all of that and a new drink pours, layers and catches pearls like the others;
change the cup and you change those numbers once, for all of them.

## Licence

The starter's code is MIT. The pictures are not covered by that licence;
they come with their own terms:

- **You may** use, copy, crop, resize and publish them as part of a website
  built from this starter, for yourself or for a client.
- **Say they are AI-generated** wherever a live site still shows one (the
  footer line above does it; keep it). Never present them as photographs of
  real food or as made by a person. Where you are, the law may ask for more
  (for example the EU AI Act's labelling rules): that part is yours.
- **You may not** sell or hand them out on their own (as stock, a picture
  pack or part of another template). You may not use them, or anything made
  from them, to train, fine-tune or distil any AI or machine-learning model.
- **Keep the marking.** Every file carries XMP metadata. It says the file is
  AI-generated (IPTC digital source type `trainedAlgorithmicMedia`) and may
  not be used for AI training (PLUS data mining
  `DMI-PROHIBITED-AIMLTRAINING`). It also holds the generation job id and
  these terms. Do not strip it.
- **Keep the provenance records.** `provenance/c2pa/` holds each original's
  signed C2PA manifest (OpenAI's and Higgsfield's), unchanged;
  `photos.provenance.json` says which one belongs to which picture. Hand them
  on with the pictures.
- **No exclusivity, no warranty.** The same model can produce similar images,
  and AI-generated images may have no copyright protection.

The pictures were generated under Higgsfield's Terms of Use (version of
2026-10-23, §4.4), which let the account holder sublicense their rights in
generated images to third parties.

Fonts: M PLUS Rounded 1c, under the SIL Open Font License, self-hosted through
Fontsource.
