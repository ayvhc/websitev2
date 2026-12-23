"use client";

import { useEffect, useRef } from "react";

// A path-traced film of the hand. Scrolling is the playhead: the section is
// several screens tall and its stage stays pinned. The film has 132 frames
// and comes to rest on the last.
const FRAMES = 132;
const rendered = (index: number) => index >= 0 && index < FRAMES;
const WIDTH = 1600;
const HEIGHT = 900;
const frameUrl = (index: number) => `/projects/opera/film/${String(index).padStart(3, "0")}.webp`;

// Frames each caption is on screen for: fade in, hold, fade out.
const beats = [
  { from: 9, in: 16, out: 21, to: 25, rest: 20, title: "The Next Version", body: "The hand, redesigned around eight servos and a wrist that moves. Every image here is rendered from the CAD." },
  { from: 26, in: 32, out: 42, to: 47, rest: 42, title: "One Line per Finger", body: "Each finger servo winds in a line to curl one finger. Rubber bands along the back pull it straight again." },
  { from: 50, in: 56, out: 66, to: 71, rest: 64, title: "I Love You", body: "Thumb, index and little finger up, two fingers down. Separate servos let the hand hold signs like this one in ASL." },
  { from: 73, in: 79, out: 92, to: 97, rest: 84, title: "A Three-Axis Wrist", body: "Three stacked rings steer the hand through curved links. Turned together they roll it, and turned against each other they tilt it." },
  { from: 99, in: 105, out: 111, to: 115, rest: 110, title: "Eight Servos Inside", body: "Five wind the finger lines and three turn the wrist. The forearm cover is held on by magnets.", side: "top" },
  { from: 121, in: 127, out: 132, to: 133, rest: 131, title: "Down to the Magnets", body: "All 97 pieces of the assembly, from the fingertips to the base.", side: "end" },
];

// The film ends just before the section does, so the last frame can rest.
const PLAY = 0.95;
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };

export function HandFilm() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = section.current!;
    const view = canvas.current!;
    const stage = view.parentElement!;
    const host = root.closest<HTMLElement>(".opera-scroll")!;
    const context = view.getContext("2d", { alpha: false })!;
    const captions = Array.from(root.querySelectorAll<HTMLElement>(".opera-film-beat"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const files: (Blob | undefined)[] = new Array(FRAMES);
    const bitmaps = new Map<number, ImageBitmap>();
    const decoding = new Set<number>();
    const abort = new AbortController();
    let playhead = -1;
    let painted = -1;
    let raf = 0;
    let before = 0;
    let started = false;

    // Coarse to fine: the whole film is scrubbable early, then fills in.
    const queue: number[] = [];
    for (const step of [16, 8, 4, 2, 1])
      for (let index = 0; index < FRAMES; index += step)
        if (!queue.includes(index)) queue.push(index);
    // The resting frame comes early; the last pass has already queued it.
    queue.splice(queue.indexOf(FRAMES - 1), 1);
    queue.splice(1, 0, FRAMES - 1);

    async function pull() {
      while (queue.length && !abort.signal.aborted) {
        const index = queue.shift()!;
        try {
          const response = await fetch(frameUrl(index), { signal: abort.signal });
          if (!response.ok) continue;
          files[index] = await response.blob();
          wake();
        } catch { /* a missing frame falls back to its nearest neighbour */ }
      }
    }
    function start() {
      if (started) return;
      started = true;
      for (let lane = 0; lane < 6; lane++) void pull();
    }

    function nearest(has: (index: number) => boolean, around: number) {
      for (let reach = 0; reach < FRAMES; reach++) {
        if (has(around - reach)) return around - reach;
        if (has(around + reach)) return around + reach;
      }
      return -1;
    }
    function decode(index: number) {
      const file = files[index];
      if (!file || bitmaps.has(index) || decoding.has(index)) return;
      decoding.add(index);
      createImageBitmap(file).then((bitmap) => {
        decoding.delete(index);
        if (abort.signal.aborted) return bitmap.close();
        bitmaps.set(index, bitmap);
        // Decoded frames are large, so keep only the ones around the playhead.
        if (bitmaps.size > 26) {
          const far = [...bitmaps.keys()].sort((a, b) => Math.abs(b - playhead) - Math.abs(a - playhead))[0];
          bitmaps.get(far)?.close();
          bitmaps.delete(far);
        }
        wake();
      }, () => decoding.delete(index));
    }

    function paint(index: number) {
      const bitmap = bitmaps.get(index);
      if (!bitmap) return;
      // Cover the stage. On narrow screens follow the hand, which sits right of
      // centre, and drift toward the middle as the parts spread out.
      const scale = Math.max(view.width / WIDTH, view.height / HEIGHT) * 1.01;
      const focus = view.width / view.height > 1.2 ? 0.5 : 0.65 - 0.11 * smooth((index - 112) / 19);
      const x = clamp(view.width / 2 - focus * WIDTH * scale, view.width - WIDTH * scale, 0);
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, x, (view.height - HEIGHT * scale) / 2, WIDTH * scale, HEIGHT * scale);
      painted = index;
    }

    function tick(now: number) {
      raf = 0;
      const screen = host.clientHeight;
      const top = host.scrollTop - root.offsetTop;
      const length = Math.max(1, root.offsetHeight - screen);
      // Dissolve into the page's own background on the way in and out.
      const outside = Math.max(-top, top - length, 0) / screen;
      stage.style.opacity = String(1 - smooth(outside / 0.5));
      if (outside >= 1) { before = 0; return; }

      let target = clamp(top / length / PLAY) * (FRAMES - 1);
      if (reduced.matches) target = beats.reduce((best, beat) => (Math.abs(beat.rest - target) < Math.abs(best - target) ? beat.rest : best), beats[0].rest);
      const elapsed = before ? Math.min(now - before, 64) : 16;
      before = now;
      // Glide to the scroll position so a mouse wheel doesn't step.
      playhead = playhead < 0 || reduced.matches ? target : playhead + (target - playhead) * (1 - Math.exp(-elapsed / 85));
      if (Math.abs(target - playhead) < 0.02) playhead = target;

      const wanted = Math.round(playhead);
      const loaded = nearest((index) => Boolean(files[index]), wanted);
      if (loaded >= 0) decode(loaded);
      const ahead = target >= playhead ? 1 : -1;
      for (let step = 1; step <= 14; step++) if (rendered(wanted + step * ahead)) decode(wanted + step * ahead);
      for (let step = 1; step <= 6; step++) if (rendered(wanted - step * ahead)) decode(wanted - step * ahead);
      const shown = nearest((index) => bitmaps.has(index), wanted);
      if (shown >= 0 && shown !== painted) paint(shown);

      captions.forEach((caption, index) => {
        const beat = beats[index];
        const visible = Math.min(smooth((playhead - beat.from) / (beat.in - beat.from)), 1 - smooth((playhead - beat.out) / (beat.to - beat.out)));
        caption.style.opacity = String(visible);
        caption.style.transform = reduced.matches ? "none" : `translate3d(0, ${(playhead < beat.in ? 1 - visible : visible - 1) * 18}px, 0)`;
      });
      if (playhead !== target) wake();
      else before = 0;
    }
    function wake() { if (!raf) raf = requestAnimationFrame(tick); }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(view.clientWidth * ratio);
      const height = Math.round(view.clientHeight * ratio);
      if (width === view.width && height === view.height) return;
      view.width = width;
      view.height = height;
      painted = -1;
      wake();
    }

    // Mandatory snapping pulls small wheel steps back to the last stop, which
    // would hold people out of the film. It takes over again past the end.
    function release() {
      const end = root.offsetTop + root.offsetHeight - host.clientHeight;
      const type = host.scrollTop < end + host.clientHeight * 0.5 ? "none" : "";
      if (host.style.scrollSnapType !== type) host.style.scrollSnapType = type;
    }
    function scrolled() { release(); wake(); }

    const sizes = new ResizeObserver(resize);
    sizes.observe(view);
    sizes.observe(root);
    host.addEventListener("scroll", scrolled, { passive: true });
    reduced.addEventListener("change", wake);
    // Let the opening settle first, or start at once if the film is close.
    const timer = setTimeout(start, 900);
    const near = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) start(); }, { root: host, rootMargin: "25% 0px" });
    near.observe(root);
    resize();
    scrolled();
    return () => {
      abort.abort();
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      near.disconnect();
      sizes.disconnect();
      host.removeEventListener("scroll", scrolled);
      host.style.scrollSnapType = "";
      reduced.removeEventListener("change", wake);
      for (const bitmap of bitmaps.values()) bitmap.close();
      bitmaps.clear();
    };
  }, []);

  return (
    <section ref={section} id="opera-redesign" className="opera-chapter opera-film" aria-labelledby="opera-film-title">
      <div className="opera-film-stage">
        <canvas ref={canvas} role="img" aria-label="Rendered film of the redesigned robotic hand: it curls into a fist, signs I love you, rolls its wrist, opens its forearm and separates into its parts" />
        <p className="robot-chapter-index opera-film-index"><span>02</span> / THE REDESIGN</p>
        {beats.map((beat, index) => (
          <div key={beat.title} className="opera-film-beat" data-side={beat.side}>
            <h2 id={index === 0 ? "opera-film-title" : undefined}>{beat.title}</h2>
            <p className="robot-chapter-body">{beat.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
