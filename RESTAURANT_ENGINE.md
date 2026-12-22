# How Pearl Theory uses the Restaurant Engine

| | `npm run dev` | `npm run build:demo` | `npm run build` |
|---|---|---|---|
| Mode | preview | demo | production |
| Orders | simulated in this browser | simulated in this browser | sent to the restaurant |
| Dashboard (`/admin`) | not available (a page says so) | demo dashboard, no sign-in, changes stay in this browser | real sign-in; roles checked by the database |
| Supabase | never contacted | never contacted, even if configured | the restaurant's own project |
| Says what it is | footer notice, "Reset the demo" + above "Place order" | footer notice, "Demo dashboard", "Reset the demo" + above "Place order" | nothing extra |
| Search engines | noindex | noindex | indexable (`/admin` and `/track` disallowed) |
| Needs | nothing | nothing | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |

`npm run dev` serves the preview on http://127.0.0.1:5840; `npm run serve:demo`
serves the demo build from `dist/` on the same port. `npm run build:preview`
builds the preview for hosting a draft site.

The Vite plugin in `vite.config.ts` (`restaurantEngine({ starterId, fixture })`)
picks the mode from the command and gives it to the code through
`virtual:restaurant-engine/runtime` and the constant `__RESTAURANT_MODE__`
(`src/lib/engine.ts`). Code for the demo and the preview is written behind
`__RESTAURANT_MODE__`, so a production build drops it. Each build checks
itself: a demo or preview build contains no Supabase client and no Supabase
values; a production build contains no demo engine and no secret-shaped
string, and refuses to build without its two public values.

## Nothing over the website

No mode puts a banner, bar or toolbar over the site. The demo and the preview
say what they are in the footer (the engine's notice, then the dashboard link,
"Demo dashboard" in the demo, and "Reset the demo"), again directly above
"Place order" at checkout, and on the order pages ("Demo order"). "Reset the
demo" asks first, then puts this browser's demo back to the snapshot: orders,
menu changes and published website edits made here are removed.

## Where things are

- `src/lib/engine.ts`: the only file that touches the runtime.
- `src/lib/store.ts`: one menu controller, one cart and one checkout, from
  `@profitstudio/restaurant-engine/storefront`.
- `src/lib/content.tsx`: the owner's website content (`useSiteContent`), read
  once for the whole site; `src/content/schema.ts` declares the fields and
  their defaults.
- `src/site/`: `Layout` (the bar, the order window, the footer), `Hero` (the
  big cup), `Pearls` (the loose pearls as a part of the page), `Shelves` (the
  menu, each category standing in its own way), `ItemSheet` (an item's window),
  `Stops` (a slider made of radio buttons), `Cup` (a picture, a picture with
  its layers, the poured cup), `Cart` and `Tray` (the ordered cups), `Checkout`,
  `Track` (order placed and tracking: an empty cup that fills), `Theory`,
  `Visit` (with `Hours`, read from the dashboard), `Admin` (the engine's
  dashboard), and the pieces they share (`StatusLine`, `icons`, `ui`).
- `src/lib/pearls.ts`: how the pearls fall, pile up and go to sleep. It knows
  nothing of React.
- `src/lib/cup.ts`: the measurements of the one cup.
- `src/lib/layers.ts`: which picture a topping has, and where it lies.
- `src/lib/drinks.ts`: which drinks go in the big cup, found by name on the
  menu, and what "Add" orders without asking (every group's standard choice).
- `src/lib/chosen.ts`: a line's choices in words ("25% sweetness, no ice").
- `src/lib/looks.ts`, `src/lib/glow.ts`: the ways a category can stand, and the
  light a drink throws.
- `src/lib/lettering.ts`: letter widths, which size the big names.
- `src/lib/images.ts` + `src/photo-widths.json`, `src/photo-avif.json`: which
  sizes of each picture exist, for `srcset`.
- `src/demo/fixture.json`: the demo restaurant (menu, settings, hours,
  delivery areas), a snapshot from a local engine database
  (`npm run snapshot-fixture`). `src/demo/photos.json` gives the demo's menu
  items their pictures.
- `public/photos/`: the pictures (AI illustrations for the demo; see
  `PHOTOS.md`).
- `package.json`: the engine version this starter is pinned to, exactly (`1.0.0-beta.1`, from npm).
- `tests/`: `npm test` (content schema, business data, fictional data, the
  three builds); `scripts/check-secrets.mjs`: `npm run check:secrets`.

## What the engine cannot say about bubble tea

- **Allergens belong to items, not to options.** A drink therefore carries what
  any of its milks and toppings can bring as "may contain", and the option says
  it in its name. The page cannot say "with oat milk this has no milk in it".
- **No quantity per option.** The same option twice in one line is refused
  (`DUPLICATE_OPTION`). Drinks that come with pearls offer "More tapioca
  pearls" as a topping of its own instead of "pearls × 2".
- **An option has no picture and no scale.** Sliders and layers come from the
  names of the group and the option; see "Sliders and layers" in `AGENTS.md`.
- **A topping is written once per group.** If one runs out, mark it unavailable
  in each toppings group it is in.
- **Prices do not depend on size.** Oat milk costs the same in a regular and a
  large.

## Hosting (only with the restaurant's approval)

The build writes `.htaccess` (Apache and LiteSpeed, as on Hostinger) and
`vercel.json` (Vercel) into `dist/`: any path that is not a file serves
`index.html`, so deep links work; a missing file under `assets/` stays a 404;
links send no referrer; the demo and the preview are never indexed. Upload
the whole `dist/` folder: there is no server code. The checks to run on a
host are in the engine's `docs/VITE.md` ("Hosting checks").
