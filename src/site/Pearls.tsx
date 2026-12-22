// The loose pearls as a part of the page: put it inside a positioned element, last. See src/lib/pearls.ts.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { CUP } from '../lib/cup';
import { imageUrl } from '../lib/images';
import { PearlBed } from '../lib/pearls';
import { calm } from './ui';

export type PearlsHandle = { refresh(): void; knock(power?: number): void; pour(cup: HTMLElement | null, landed: () => void, n?: number): void };
export type Measure = (width: number, height: number) => { size: number; count: number };

export function Pearls({ measure, ref }: { measure: Measure; ref?: Ref<PearlsHandle> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bed = useRef<PearlBed | null>(null);
  useEffect(() => {
    const el = canvas.current; const stage = el?.parentElement;
    if (!el || !stage) return;
    let gone = false;
    const strip = new Image();
    strip.src = imageUrl('photos/pearl-strip.png')!.replace(/\.png$/, `.${window.devicePixelRatio > 1 ? 1152 : 768}w.webp`);
    const start = () => { if (!gone) { bed.current = new PearlBed({ stage, canvas: el, strip, measure, still: calm() }); el.dataset.ready = ''; } };
    strip.decode().then(start, () => { /* no picture, no pearls: the page is whole without them */ });
    return () => { gone = true; bed.current?.destroy(); bed.current = null; delete el.dataset.ready; };
  }, [measure]);
  useImperativeHandle(ref, () => ({
    refresh: () => bed.current?.refresh(),
    knock: (power) => bed.current?.knock(power),
    pour: (cup, landed, n = 12) => {
      const stage = canvas.current?.parentElement;
      if (!bed.current || !cup || !stage) { landed(); return; }
      const a = stage.getBoundingClientRect(); const b = cup.getBoundingClientRect(); const s = CUP.surface;
      bed.current.pour({ x: b.left - a.left + s.cx * b.width, y: b.top - a.top + s.cy * b.height, w: s.rx * b.width * 1.1, sink: b.height * 0.2 }, n, landed);
    },
  }), []);
  return <canvas ref={canvas} className="pearls" aria-hidden="true" />;
}
