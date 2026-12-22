// Loose pearls. A few dozen soft, heavy circles that pile up at the bottom of a part of the page, lean on
// whatever stands there, and get out of the way of a hand. Written for this site; no library.
//
// The rules it keeps:
//  - The canvas never takes a tap, a scroll or a selection (pointer-events: none), and words are walls:
//    every element marked data-solid is solid, so a pearl can lie on a button but never over its label.
//  - It only works while something moves. When everything lies still the loop stops; it also stops when the
//    canvas is off the screen or the tab is hidden.
//  - With reduced motion the pile is worked out once, before it is drawn, and then nothing moves.
//
// How it moves: small time steps in which each pearl falls, is pushed out of whatever it touches, and takes
// its new speed from where it ended up (position-based dynamics). That is what makes them land without a
// bounce, like something boiled, and lie still in a heap.

const STEPS = 5;
const H = 1 / 60 / STEPS;
const GRAVITY = 2600;      // px/s²: heavy for their size
const GRIP = 0.26;         // friction between pearls: enough for a heap, not enough for a wall
const TOP_SPEED = 2100;
const CELLS = 6;           // pictures in the strip
const DRAWN = 2.18;        // a picture's width for a radius of 1: its pearl fills a little less than its cell

type Pearl = {
  x: number; y: number; px: number; py: number; vx: number; vy: number; r: number; pic: number;
  /** squash along (nx, ny), and its speed: a hit starts it, a spring ends it */
  sq: number; sv: number; nx: number; ny: number;
  /** pushed this step: how much weight it carries */
  load: number;
  /** where it was when it was last asked whether it still moves */
  wasX: number; wasY: number; wasSq: number;
  /** the bowl it lives in, if the stage has bowls */
  bowl: number;
  /** on its way into a cup: no collisions, from here to there */
  fly: { t: number; time: number; x0: number; y0: number; x1: number; y1: number; top: number; sink: number } | null;
};
type Solid = { x: number; y: number; w: number; h: number; r: number; vy: number; roof: boolean };
/** A touch in this step: between two pearls, or a pearl and a wall that moves at `wall`. */
type Contact = { a: Pearl; b: Pearl | null; nx: number; ny: number; wall: number };
export type PearlOptions = {
  /** Where the pearls live: the canvas fills it. */
  stage: HTMLElement; canvas: HTMLCanvasElement; strip: HTMLImageElement;
  /** Diameter in px, and how many. Asked again when the stage changes size. */
  measure(width: number, height: number): { size: number; count: number };
  still: boolean;
};

/** The same heap every time: a composed pile, not a lucky one. */
function dice(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export class PearlBed {
  private o: PearlOptions;
  private g: CanvasRenderingContext2D;
  private all: Pearl[] = [];
  private solids: Solid[] = [];
  private w = 0; private h = 0; private dpr = 1; private size = 50; private count = 0;
  private raf = 0; private last = 0; private quiet = 0;
  /** sixtieths of a second since anything disturbed them: the longer ago, the thicker the syrup they lie in */
  private since = 0;
  private seen = false; private roll = dice(7919);
  private hand = { x: -1e4, y: -1e4, vx: 0, vy: 0, at: 0, r: 0 };
  private scroll = 0; private scrollV = 0; private push = 0;
  private dirty: [number, number, number, number] | null = null;
  private shade: HTMLCanvasElement | null = null;
  private late: { at: number; left: boolean; bowl: number }[] = [];
  private off: (() => void)[] = [];
  private onLand: (() => void) | null = null;

  constructor(o: PearlOptions) {
    this.o = o;
    this.g = o.canvas.getContext('2d')!;
    this.scroll = window.scrollY;
    this.resize();
    if (!o.still) {
      const on = <K extends keyof WindowEventMap>(t: K, f: (e: WindowEventMap[K]) => void) => {
        window.addEventListener(t, f, { passive: true });
        this.off.push(() => window.removeEventListener(t, f));
      };
      on('pointermove', (e) => { if (e.pointerType === 'mouse') this.touch(e.clientX, e.clientY, 34); });
      on('touchmove', (e) => { const t = e.touches[0]; if (t) this.touch(t.clientX, t.clientY, 40); });
      on('touchend', () => { this.hand.x = -1e4; });
      on('scroll', () => this.scrolled());
      const vis = () => this.wake();
      document.addEventListener('visibilitychange', vis);
      this.off.push(() => document.removeEventListener('visibilitychange', vis));
    }
    const io = new IntersectionObserver(([e]) => { this.seen = !!e?.isIntersecting; if (this.seen) this.appear(); });
    io.observe(o.stage);
    const ro = new ResizeObserver(() => {
      if (Math.abs(o.stage.clientWidth - this.w) > 1 || Math.abs(o.stage.clientHeight - this.h) > 1) this.resize(); else { this.readSolids(); this.wake(); }
    });
    ro.observe(o.stage);
    for (const el of this.solidElements()) ro.observe(el);
    this.off.push(() => io.disconnect(), () => ro.disconnect());
  }

  destroy() { cancelAnimationFrame(this.raf); this.raf = 0; for (const f of this.off) f(); }

  /** Something on the page moved or changed size. */
  refresh() { this.readSolids(); this.wake(); }

  /** A short upward knock, strongest near x: the counter was bumped. */
  knock(power = 260) {
    if (this.o.still) return;
    for (const p of this.all) if (!p.fly) { p.vy -= power * (0.5 + this.roll() * 0.7); p.vx += (this.roll() - 0.5) * power * 0.7; }
    this.wake();
  }

  /** Pearls leave the heap and drop through the mouth of a cup. New ones roll in from the sides. */
  pour(to: { x: number; y: number; w: number; sink: number }, n: number, landed: () => void) {
    if (this.o.still || !this.seen || !this.all.length) { landed(); return; }
    this.onLand = landed;
    const picked = this.all.filter((p) => !p.fly).sort((a, b) => a.y + Math.abs(a.x - to.x) * 0.25 - (b.y + Math.abs(b.x - to.x) * 0.25)).slice(0, n);
    picked.forEach((p, i) => {
      p.fly = { t: -i * 0.045, time: 0.62 + this.roll() * 0.14, x0: p.x, y0: p.y, x1: to.x + (this.roll() - 0.5) * to.w, y1: to.y, top: to.y - 60 - this.roll() * 50, sink: to.sink };
      this.late.push({ at: 0.9 + i * 0.09, left: i % 2 === 0, bowl: p.bowl });
    });
    this.wake();
  }

  // ---- The room ---------------------------------------------------------------

  private solidElements() { return [...this.o.stage.querySelectorAll<HTMLElement>('[data-solid]'), ...document.querySelectorAll<HTMLElement>('[data-solid-fixed]')]; }

  private readSolids() {
    const at = this.o.stage.getBoundingClientRect();
    this.bowls = [...this.o.stage.querySelectorAll<HTMLElement>('[data-bowl]')].map((el) => { const b = el.getBoundingClientRect(); return { x: b.left - at.left + b.width / 2, y: b.top - at.top + b.height / 2, r: b.width / 2 }; });
    this.solids = this.solidElements().flatMap((el): Solid[] => {
      const b = el.getBoundingClientRect();
      if (b.width < 4 || b.height < 4) return [];
      const x = b.left - at.left; const y = b.top - at.top;
      const r = Math.min(b.width / 2, b.height / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
      return [{ x, y, w: b.width, h: b.height, r, vy: 0, roof: el.dataset.solid === 'words' }];
    });
    this.fixed = this.solids.length - document.querySelectorAll('[data-solid-fixed]').length;
    this.words = Math.max(0, ...this.solids.filter((s) => s.roof).map((s) => s.y + s.h));
    // A gap under something that is too low for a pearl is closed, so none is ever stuck in it.
    for (const s of this.solids) {
      const foot = s.y + s.h; const under = this.solids.filter((q) => q !== s && !this.idle(q) && q.y > s.y + 4 && q.x < s.x + s.w && q.x + q.w > s.x).map((q) => q.y);
      for (const y of [...under, this.h]) if (y > foot - 2 && y - foot < this.size) s.h = Math.max(s.h, y - s.y + (y === this.h ? this.size : 4));
    }
  }
  private fixed = 0;
  private words = 0;
  /** The bar carries pearls only below the last words: halfway up the page it would hold them over the text. */
  private idle(q: Solid) { return this.solids.indexOf(q) >= this.fixed && q.y - this.size < this.words; }
  private met: Contact[] = [];
  /** round rooms ([data-bowl]): a pearl in one stays in it */
  private bowls: { x: number; y: number; r: number }[] = [];
  private filled = false;

  /** On the screen (again). The heap is laid the first time anybody can see it. */
  private appear() {
    this.scroll = window.scrollY; this.readSolids();
    if (!this.filled) { this.filled = true; this.fill(); this.draw(); }
    this.wake();
  }

  private resize() {
    const { stage, canvas, measure } = this.o;
    const oldW = this.w;
    this.w = stage.clientWidth; this.h = stage.clientHeight;
    if (!this.w || !this.h) return;
    // Sharp enough on a phone, and never more than about four million pixels on a big screen.
    this.dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(4.2e6 / (this.w * this.h)));
    canvas.width = Math.round(this.w * this.dpr); canvas.height = Math.round(this.h * this.dpr);
    const m = measure(this.w, this.h);
    this.size = m.size; this.count = m.count; this.dirty = null;
    this.shade = this.shadow();
    this.readSolids();
    if (!this.filled) return;
    if (Math.abs(oldW - this.w) > 60) this.fill(); else { for (const p of this.all) { p.x = Math.min(p.x, this.w - p.r); p.y = Math.min(p.y, this.h - p.r); } this.settle(60); }
    this.draw();
    this.wake();
  }

  /** The heap, already settled, and a few that are still rolling in when the page appears. */
  private fill() {
    this.roll = dice(7919); this.all = []; this.late = [];
    const arriving = this.o.still ? 0 : Math.round(this.count * 0.28);
    const n = this.count - arriving;
    // Each bowl gets a share that goes with its size.
    const room = this.bowls.reduce((t, b) => t + b.r * b.r, 0); const share = this.bowls.flatMap((b, k) => Array<number>(Math.round((this.count * b.r * b.r) / room)).fill(k));
    if (this.bowls.length) {
      share.forEach((k, i) => {
        const b = this.bowls[k]!;
        if (i % 4 === 3 && !this.o.still) { this.late.push({ at: 0.2 + i * 0.06, left: false, bowl: k }); return; }
        const p = this.pearl(b.x + (this.roll() - 0.5) * b.r, b.y + this.roll() * b.r * 0.8); p.bowl = k; this.all.push(p);
      });
      this.settle(420); return;
    }
    for (let i = 0; i < n; i++) {
      // More of them toward the two sides than in the middle.
      const side = i % 2 ? 1 : -1; const u = Math.pow(this.roll(), 1.25) * 0.5;
      const x = side < 0 ? this.w * u + this.size / 2 : this.w * (1 - u) - this.size / 2;
      // From above whatever stands there, so none begins its life under a button.
      const floor = Math.min(this.h, ...this.solids.filter((s) => !s.roof && !this.idle(s) && s.y > this.h * 0.7 && x > s.x - this.size && x < s.x + s.w + this.size).map((s) => s.y));
      this.all.push(this.pearl(x, floor - this.size * (0.6 + (i / n) * 5)));
    }
    this.settle(420);
    for (let i = 0; i < arriving; i++) this.late.push({ at: 0.15 + i * 0.085, left: i % 2 === 0, bowl: -1 });
  }
  private pearl(x: number, y: number): Pearl {
    const r = (this.size / 2) * (0.86 + this.roll() * 0.26);
    return { x, y, px: x, py: y, vx: 0, vy: 0, r, pic: Math.floor(this.roll() * CELLS), sq: 0, sv: 0, nx: 0, ny: 1, load: 0, wasX: 0, wasY: 0, wasSq: 0, bowl: -1, fly: null };
  }
  private settle(frames: number) {
    for (let i = 0; i < frames; i++) this.frame(0, 0);
    for (const p of this.all) { p.sq = p.sv = p.vx = p.vy = 0; }
  }

  // ---- What moves them ----------------------------------------------------------

  private touch(cx: number, cy: number, r: number) {
    if (!this.seen) return;
    const b = this.o.stage.getBoundingClientRect();
    const x = cx - b.left; const y = cy - b.top; const now = performance.now(); const h = this.hand;
    const dt = Math.max(0.008, (now - h.at) / 1000);
    if (h.x > -9e3 && dt < 0.12) { h.vx = (x - h.x) / dt; h.vy = (y - h.y) / dt; } else { h.vx = 0; h.vy = 0; }
    h.x = x; h.y = y; h.at = now; h.r = r;
    if (y > -80 && y < this.h + 80 && this.all.some((p) => Math.hypot(p.x - x, p.y - y) < p.r + r + 26)) this.wake();
  }
  private scrolled() { if (this.seen) this.wake(); else this.scroll = window.scrollY; }

  private wake() {
    this.quiet = 0; this.since = 0;
    if (this.o.still || this.raf || !this.seen || document.hidden) return;
    this.o.canvas.dataset.awake = '';
    this.last = performance.now(); this.scroll = window.scrollY; this.scrollV = 0;
    this.raf = requestAnimationFrame(this.tick);
  }
  private sleep() { cancelAnimationFrame(this.raf); this.raf = 0; delete this.o.canvas.dataset.awake; }

  private tick = (now: number) => {
    this.raf = 0;
    if (!this.seen || document.hidden) { this.sleep(); return; }
    // A slow frame runs the same sixtieth of a second at most twice: slower, never wilder.
    // Never backwards: a frame can carry a time from before it was asked for.
    const passed = Math.min(0.034, Math.max(0, (now - this.last) / 1000)); this.last = now;
    // The page moves, the pearls want to stay where they were.
    const y = window.scrollY; const moved = y - this.scroll; this.scroll = y;
    const v = moved / Math.max(passed, 0.008); const a = (v - this.scrollV) * 0.5; this.scrollV = v;
    this.push = Math.max(-620, Math.min(620, a));
    const bar = this.solids.slice(this.fixed);
    for (const s of bar) { s.y += moved; s.vy = v; }
    const frames = passed > 0.0245 ? 2 : 1;
    for (let i = 0; i < frames; i++) this.frame(i ? 0 : this.push, passed / frames);
    if (now - this.hand.at > 90) { this.hand.vx *= 0.5; this.hand.vy *= 0.5; }
    this.draw();
    // Asleep once nobody has moved by a pixel in a third of a second. (One that lies pressed flat under
    // the others is still, too: it is the change that counts.)
    if (this.late.length || Math.abs(moved) > 0.5) this.quiet = this.since = 0;
    this.since += passed * 60;
    if (++this.quiet % 20 === 0) {
      let still = true;
      for (const p of this.all) { if (p.fly || Math.abs(p.x - p.wasX) + Math.abs(p.y - p.wasY) > 1 + Math.max(0, this.since - 200) / 50 || Math.abs(p.sq - p.wasSq) > 0.02) still = false; p.wasX = p.x; p.wasY = p.y; p.wasSq = p.sq; }
      // Whatever happens, ten seconds after the last touch it is over: nothing here may keep a phone warm.
      if (this.since > 600 && !this.all.some((p) => p.fly)) still = true;
      if (still && this.quiet >= 40) { for (const p of this.all) { p.vx = p.vy = p.sv = 0; } this.sleep(); return; }
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  private frame(push: number, seconds: number) {
    if (seconds) for (let i = this.late.length - 1; i >= 0; i--) {
      const l = this.late[i]!; l.at -= seconds;
      if (l.at > 0) continue;
      this.late.splice(i, 1);
      const bowl = this.bowls[l.bowl];
      if (bowl) { const q = this.pearl(bowl.x + (this.roll() - 0.5) * bowl.r * 0.5, bowl.y - bowl.r * 0.1); q.bowl = l.bowl; this.all.push(q); continue; }
      const p = this.pearl(l.left ? -this.size : this.w + this.size, this.h - this.size * (3.1 + this.roll() * 1.6));
      p.vx = (l.left ? 1 : -1) * (220 + this.roll() * 420) * Math.min(1.3, Math.max(0.5, this.w / 1200)); p.vy = -60; this.all.push(p);
    }
    if (push) for (const p of this.all) { p.vy += push * (0.7 + this.roll() * 0.5); p.vx += push * (this.roll() - 0.5) * 0.35; }

    const ps = this.all; const cell = this.size * 1.35; const cols = Math.ceil(this.w / cell) + 4;
    const grid = new Map<number, number[]>();
    ps.forEach((p, i) => { if (p.fly) return; const k = (Math.floor(p.x / cell) + 2) + (Math.floor(p.y / cell) + 60) * cols; const c = grid.get(k); if (c) c.push(i); else grid.set(k, [i]); });
    const pairs: [Pearl, Pearl][] = [];
    for (const [k, c] of grid) for (const dk of [0, 1, cols - 1, cols, cols + 1]) {
      const d = dk ? grid.get(k + dk) : c; if (!d) continue;
      for (let i = 0; i < c.length; i++) for (let j = dk ? 0 : i + 1; j < d.length; j++) pairs.push([ps[c[i]!]!, ps[d[j]!]!]);
    }

    const hand = this.hand; const solids = this.solids.filter((q) => !this.idle(q));
    for (let s = 0; s < STEPS; s++) {
      this.met.length = 0;
      for (const p of ps) {
        if (p.fly) continue;
        p.vy += GRAVITY * H;
        const sp = Math.hypot(p.vx, p.vy); if (sp > TOP_SPEED) { p.vx *= TOP_SPEED / sp; p.vy *= TOP_SPEED / sp; }
        p.px = p.x; p.py = p.y; p.x += p.vx * H; p.y += p.vy * H; p.load = 0;
      }
      for (const [a, b] of pairs) {
        const dx = b.x - a.x; const dy = b.y - a.y; const R = a.r + b.r; const d2 = dx * dx + dy * dy;
        if (d2 >= R * R || d2 < 1e-6) continue;
        const d = Math.sqrt(d2); const nx = dx / d; const ny = dy / d; const c = Math.min((R - d) * 0.42, 2); this.met.push({ a, b, nx, ny, wall: 0 });
        a.x -= nx * c; a.y -= ny * c; b.x += nx * c; b.y += ny * c; a.load += c; b.load += c;
        this.hit(a, nx, ny, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny); this.hit(b, nx, ny, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny);
        // Friction: take back part of the slide.
        const tx = -ny; const ty = nx; const slide = ((b.x - b.px) - (a.x - a.px)) * tx + ((b.y - b.py) - (a.y - a.py)) * ty;
        const f = Math.max(-c * GRIP * 2, Math.min(c * GRIP * 2, slide)) * 0.5;
        a.x += tx * f; a.y += ty * f; b.x -= tx * f; b.y -= ty * f;
      }
      for (const p of ps) {
        if (p.fly) continue;
        const room = this.bowls[p.bowl];
        if (room) { const dx = room.x - p.x; const dy = room.y - p.y; const d = Math.hypot(dx, dy); if (d + p.r > room.r && d > 0.01) this.out(p, dx / d, dy / d, d + p.r - room.r, 0, 0.12); }
        if (p.y + p.r > this.h) this.out(p, 0, -1, p.y + p.r - this.h, 0, 0.3);
        if (p.x - p.r < 0 && p.vx <= 0) this.out(p, 1, 0, p.r - p.x, 0, 0.1);
        if (p.x + p.r > this.w && p.vx >= 0) this.out(p, -1, 0, p.x + p.r - this.w, 0, 0.1);
        for (const q of solids) this.against(p, q);
        const hx = p.x - hand.x; const hy = p.y - hand.y; const hd = Math.hypot(hx, hy);
        if (hd < p.r + hand.r && hd > 0.01) {
          // A hand pushes gently: they roll aside and take a little of its speed.
          const deep = p.r + hand.r - hd; const k = Math.min(deep, 5) * 0.55;
          p.x += (hx / hd) * k + hand.vx * H * 0.12; p.y += (hy / hd) * k + hand.vy * H * 0.12;
        }
      }
      for (const p of ps) {
        if (p.fly) continue;
        p.vx = ((p.x - p.px) / H) * 0.9985; p.vy = ((p.y - p.py) / H) * 0.9985;
      }
      // Boiled starch does not bounce: whatever touched may part slowly, never fly off. (Pushing two pearls
      // out of each other must not turn into speed; that is what makes simple piles explode.)
      for (const { a, b, nx, ny, wall } of this.met) {
        if (b) { const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny - 14; if (v > 0) { a.vx += nx * v * 0.5; a.vy += ny * v * 0.5; b.vx -= nx * v * 0.5; b.vy -= ny * v * 0.5; } }
        else { const v = a.vx * nx + a.vy * ny - Math.max(0, wall) - 14; if (v > 0) { a.vx -= nx * v; a.vy -= ny * v; } }
      }
      for (const p of ps) {
        // In a crowd, what is left of a small movement dies out: a heap comes to rest.
        if (p.load > 0 && Math.abs(p.vx) + Math.abs(p.vy) < 60) { const k = this.since > 240 ? 0.4 : this.since > 80 ? 0.8 : 0.93; p.vx *= k; p.vy *= k; }
      }
    }
    for (const p of ps) {
      p.sv += (-p.sq * 420 - p.sv * 17) / 60; p.sq = Math.max(-0.2, Math.min(0.24, p.sq + p.sv / 60));
    }
    this.flights(seconds);
  }

  private hit(p: Pearl, nx: number, ny: number, speed: number) {
    if (speed < 90) return;
    p.nx = nx; p.ny = ny; p.sv = Math.min(5.5, Math.max(p.sv, speed / 210));
  }
  /** Out of a wall by `deep` along (nx, ny); the wall may be moving. */
  private out(p: Pearl, nx: number, ny: number, deep: number, wy: number, grip: number) {
    const c = Math.min(deep, 6); this.met.push({ a: p, b: null, nx, ny, wall: wy * ny }); p.x += nx * c; p.y += ny * c; p.load += c;
    this.hit(p, nx, ny, -p.vx * nx - (p.vy - wy) * ny);
    const tx = -ny; const ty = nx; const slide = (p.x - p.px) * tx + (p.y - p.py - wy * H) * ty;
    const f = Math.max(-c * grip, Math.min(c * grip, slide)); p.x -= tx * f; p.y -= ty * f;
  }
  private against(p: Pearl, q: Solid) {
    if (p.x + p.r < q.x || p.x - p.r > q.x + q.w || p.y + p.r < q.y || p.y - p.r > q.y + q.h) return;
    // Beside words that nearly fill the page there is no room for a pearl: it drops past them instead of jamming.
    if (q.roof && ((q.x < p.r * 2 && p.x < q.x + p.r) || (this.w - q.x - q.w < p.r * 2 && p.x > q.x + q.w - p.r))) return;
    const cx = q.x + q.w / 2; const cy = q.y + q.h / 2; const dx = p.x - cx; const dy = p.y - cy;
    const ex = Math.abs(dx) - (q.w / 2 - q.r); const ey = Math.abs(dy) - (q.h / 2 - q.r);
    let nx: number; let ny: number; let d: number;
    if (ex > 0 && ey > 0) { const l = Math.hypot(ex, ey) || 1; nx = (ex / l) * Math.sign(dx); ny = (ey / l) * Math.sign(dy); d = l - q.r; }
    else if (ex > ey) { nx = Math.sign(dx) || 1; ny = 0; d = ex - q.r; }
    else { nx = 0; ny = Math.sign(dy) || -1; d = ey - q.r; }
    if (d >= p.r) return;
    this.out(p, nx, ny, p.r - d, q.vy, q.roof ? 0 : 0.25);
    // Nothing stays lying on words.
    if (q.roof && ny < -0.5) p.x += (dx < 0 ? -1 : 1) * 0.5;
  }

  private flights(seconds: number) {
    for (let i = this.all.length - 1; i >= 0; i--) {
      const p = this.all[i]!; const f = p.fly; if (!f) continue;
      f.t += seconds; const u = f.t / f.time;
      if (u <= 0) continue;
      if (u < 1) {
        // Up in one curve over the rim, down through the mouth.
        const k = 1 - u; const topY = Math.min(f.top, f.y0) * 2 - (f.y0 + f.y1) / 2;
        const x = k * k * f.x0 + 2 * k * u * (f.x0 * 0.25 + f.x1 * 0.75) + u * u * f.x1; const y = k * k * f.y0 + 2 * k * u * topY + u * u * f.y1;
        p.vx = (x - p.x) * 60; p.vy = (y - p.y) * 60; p.x = x; p.y = y;
        const sp = Math.hypot(p.vx, p.vy) || 1; p.nx = -p.vy / sp; p.ny = p.vx / sp; p.sq = Math.min(0.12, sp / 9000);
        continue;
      }
      if (this.onLand) { this.onLand(); this.onLand = null; }
      // Under the surface it slows down and is lost in the drink.
      p.vy += (150 - p.vy) * 0.2; p.y += p.vy * seconds; p.sq *= 0.8;
      if (p.y > f.y1 + f.sink) this.all.splice(i, 1);
    }
  }

  // ---- The picture ----------------------------------------------------------------

  /** The dark each pearl leaves on whatever is under it. */
  private shadow() {
    const c = document.createElement('canvas'); const s = Math.max(8, Math.round(this.size * this.dpr * 1.5)); c.width = c.height = s;
    const g = c.getContext('2d')!; const f = g.createRadialGradient(s / 2, s / 2, s * 0.22, s / 2, s / 2, s / 2);
    f.addColorStop(0, 'rgba(48, 16, 40, 0.5)'); f.addColorStop(0.55, 'rgba(60, 20, 60, 0.2)'); f.addColorStop(1, 'rgba(60, 20, 60, 0)');
    g.fillStyle = f; g.fillRect(0, 0, s, s); return c;
  }
  private draw() {
    const { g, dpr } = this; const strip = this.o.strip;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.dirty) g.clearRect(...this.dirty); else g.clearRect(0, 0, this.w, this.h);
    let x0 = 1e9; let y0 = 1e9; let x1 = -1e9; let y1 = -1e9; const m = this.size * 0.9;
    for (const p of this.all) { x0 = Math.min(x0, p.x - m); y0 = Math.min(y0, p.y - m); x1 = Math.max(x1, p.x + m); y1 = Math.max(y1, p.y + m); }
    this.dirty = this.all.length ? [Math.floor(x0), Math.floor(y0), Math.ceil(x1 - x0) + 2, Math.ceil(y1 - y0) + 2] : null;
    if (this.shade) for (const p of this.all) { if (p.fly) continue; const s = p.r * 3; g.drawImage(this.shade, p.x - s / 2, p.y - s / 2 + p.r * 0.16, s, s); }
    if (!strip.naturalWidth) return;
    const cw = strip.naturalWidth / CELLS; const ch = strip.naturalHeight;
    for (const p of this.all) {
      const f = p.fly; const under = f && f.t > f.time ? 1 - (p.y - f.y1) / f.sink : 1;
      const sq = p.sq + Math.min(0.045, p.load * 0.03) * (f ? 0 : 1); const s = p.r * DRAWN;
      g.globalAlpha = Math.max(0, Math.min(1, under));
      // Squash along the push without turning the light on it: turn, scale, turn back.
      const a = Math.atan2(p.sq > 0.02 || f ? p.ny : 1, p.sq > 0.02 || f ? p.nx : 0); const cos = Math.cos(a); const sin = Math.sin(a); const k1 = 1 - sq; const k2 = 1 + sq * 0.72;
      const xx = cos * cos * k1 + sin * sin * k2; const xy = cos * sin * (k1 - k2); const yy = sin * sin * k1 + cos * cos * k2;
      g.setTransform(xx * dpr, xy * dpr, xy * dpr, yy * dpr, p.x * dpr, p.y * dpr);
      g.drawImage(strip, p.pic * cw, 0, cw, ch, -s / 2, -s / 2, s, s);
    }
    g.globalAlpha = 1; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
}
