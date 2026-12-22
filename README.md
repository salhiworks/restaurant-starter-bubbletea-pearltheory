# Pearl Theory — Loose pearls

**Live demo:** https://restaurant-demo-bubbletea-pearltheory.vercel.app (simulated orders; the dashboard is included, and changes stay in your browser).

An ordering website for a bubble tea shop, built on the Profit Studio
Restaurant & Ordering Engine. The first screen is one enormous see-through cup
with the light behind it, and a heap of tapioca pearls lying loose at the
bottom of the window: soft, heavy, glossy. Push them with the pointer or a
thumb, scroll and they tumble, add the drink and a handful drops through the
mouth of the cup. Choose another drink and it is poured into the same cup.
Sweetness and ice are sliders, toppings lie in the cup as layers, and the price
follows. Menu, pickup and delivery, scheduled orders, checkout, live order
tracking and the shop's dashboard are included.

Pearl Theory is a fictional business; its pictures are AI illustrations
(`PHOTOS.md`).

```sh
npm install
npm run dev            # preview on http://127.0.0.1:5840 (simulated orders, no dashboard)
npm run build:demo     # the public demo in dist/ (demo dashboard, simulated orders)
npm run serve:demo     # serve that build locally
npm run build          # production (needs the restaurant's two public Supabase values)
npm test               # content, business data, fictional data and the three builds
```

Read `AGENTS.md` before changing anything, `CUSTOMIZE.md` for what to change
and where, `DESIGN.md` for why it looks as it does, and `RESTAURANT_ENGINE.md`
for how the three modes work.

Code: MIT. Pictures: their own terms, in `PHOTOS.md`.
