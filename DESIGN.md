# Pearl Theory — "Loose pearls"

Design plan for the starter (Batch 02, row 10). The plan was made before the
build; the review rounds at the end say what changed and why.

## Subject, audience, the page's one job

Pearl Theory is a fictional bubble tea shop in Irvine, California: one counter,
one bench and a wall that glows lilac, with every drink on a shelf in front of
it. People come after class, after dinner, in twos and fours, and each one
wants it their own way. The page's one job: make them thirsty at once, then let
them make the drink theirs without reading a form.

The theory is one word, **Q**: food that pushes back when you bite it.
Everything on the page that can be pressed should do the same.

## Signature: loose pearls

A heap of tapioca lies at the bottom of the window. It is not decoration that
was drawn there: every pearl falls, squashes a little when it lands, leans on
its neighbours and on the buttons, and lies still. Push it with the pointer or
a thumb. Scroll, and the heap lags behind the page the way it would in a tray.
Press Add, and a dozen of them jump through the mouth of the cup while new ones
roll in from the sides.

Boiled starch does not bounce, so neither do they. That single rule, no speed
from being pushed apart, is most of what makes them feel like tapioca and not
like rubber balls. Each is one of six photographed pearls: nearly black, amber
where the light comes through the rim.

They never lie on words, never take a press, sleep when nothing moves and stop
when they cannot be seen. With reduced motion there is a composed heap that
stays where it is. The code is 400 lines written for this site.

They come back where they mean something: they fall into the cup when you choose
a topping, two rings of them on the theory page are Q and QQ, the wrong address
has one giant pearl that rolled away, and the last few lie at the foot of the
page.

## The cup

One cup, as tall as the window allows, lit from behind. All twenty drinks were
photographed in that same cup from the same place, so choosing another one does
not swap a picture: the drink rises inside the glass behind a wavy edge and the
light on the counter changes colour with it.

The name stands on both sides of the cup, half and half, as large as it fits.
On a phone it stands over the cup.

The same cup does the rest of the work. In the item window toppings lie in it
as layers and a large is larger. The order is a tray of the cups you made.
Tracking is the cup empty, and every step the shop takes pours a little more.

## Palette

| Name | Value | Where |
|---|---|---|
| Lilac light | `#C2A8F7`, lit `#E9DCFF` | The wall behind the cup, the item window, tracking |
| Milk | `#FFFAF3` | The counter, the pages one reads |
| Brown sugar | `#2A0F07` | The syrup shelf, the footer |
| Tapioca ink | `#24100A` | All text, every button |

The buttons are pearls pulled long: dark, with one soft highlight. The colours
of the drinks are the only other colours, and they come from the photographs.

## Type

One family, **M PLUS Rounded 1c**, at three weights: a Japanese face with round
ends that stays plain and grown-up at any size. Names are set at 900 as large
as the window allows; everything read is 500 or 800. The two Chinese characters
on the theory page are from the same family.

## Layout

```
wide                                     upright
        ( lilac light )                      Brown
 Brown      ______      sugar                sugar
           |      |                         ______
  words    |      |     Make it            |      |
           | cup  |     yours              |      |
           |______|     (o)(o)(o)          | cup  |
 o  o o  ( Add  6.25 )  o oo o             |______|
oo oooo ( home Menu Visit Order ) oo      (<)( Add )(>)
                                         o ( bar )  o
```

There is no header. One bar floats at the bottom, where a thumb is and where
the pearls lie on it. In the menu its middle says which shelf is in view and
opens the others.

**The menu is a shelf, not a grid.** Each category stands in its own way: three
brown sugar drinks very large on simmering syrup, milk teas side by side, fruit
teas before the lit wall, one matcha too close to see whole, cheese foam as
only the tops over a counter, slushes leaning, snacks wide. The owner picks
which. Every drink has one pearl beside it that orders it the way the kitchen
makes it.

## What was avoided

- Mascots, faces, pastel blobs, stickers, bubbles as a pattern, rounded cards.
- Full-height columns of drink, a wheel, curved names, round buttons in the
  corners, one flat colour per item: other sites in this collection have those.
- Asking for the phone's motion sensor. It needs a permission, and scrolling
  tilts the heap well enough.
- Anything that holds the page. Up and down always scrolls.

## Motion

Transforms and opacity, and one canvas for the pearls. The pour is two pictures
moving against each other. Buttons press flat and spring back. With reduced
motion the next drink is simply there and nothing falls.

## Review rounds

### Round 1 (every page at 1440, 820 and 390, the item window, order, checkout and tracking)

The three weakest things:

1. **Toppings did not lie in the cup.** The layers were stretched and brought a
   second lid with them. Each layer is now the same cup seen between two
   heights, wavy on top, so it fits any drink.
2. **The order window was half empty on wide screens.** One row of small cups
   floated over nothing. The cups you made now stand on shelves as large as
   they fit.
3. **The heap hid the cup on tablets**, and shelves of three or four drinks left
   one alone on the last line. Tablets have fewer pearls and even shelves.

Also fixed: the visit page's heading lay under the bar; the shade over the
syrup was so dark that the syrup was gone; "Regular" could mean size, sweetness
or ice, and now says which; the theory page could only be reached from the
footer.

### Round 2 (all pages again; 1024, closed and paused shop, one-cup order, delivery checkout)

The three weakest things:

1. **The visit page's heading could not be read.** It stood half on the
   photograph, dark letters on a dark counter. It stands on the counter's milk
   white now, right under the picture, and all of it is above the bar.
2. **The first part of the theory page had fallen apart on wide screens.** Half
   the window was empty and "Rolled" began under the picture it belongs to.
   The picture is on the left now and the words are beside it.
3. **A closed or paused shop wrote over the name of the drink on phones.** The
   line needs two rows then, so the name moves down and gets a little smaller.

Also changed: a single drink in the order was small in a large empty window and
is as big as it should be; Day and Time stuck to the button above them; the
line over the demo dashboard had no shape; one pearl rolling very slowly off
another kept the whole heap awake.

### What the last look and the browser suite found

- **Pearls hung in the air over the footer's text on phones.** The heap was laid
  on the floating bar, which can be halfway up the footer when it first comes
  into view, and pearls then jammed between the words and the edge of the
  screen. The bar carries pearls only when no words are beside or under it, and
  a pearl drops past words that leave it no room. The suite now stops at six
  places in the footer and looks for pearls on the letters.
- The footer link "Visit" was 41 px wide; every link there is at least 44 px.
- **The heap did not always go to sleep.** A pearl pressed flat at the bottom of
  the pile lay perfectly still and was taken for a moving one, so the drawing
  ran on for as long as the page was open. What counts now is whether anything
  changes, and ten seconds after the last touch it stops in any case.
