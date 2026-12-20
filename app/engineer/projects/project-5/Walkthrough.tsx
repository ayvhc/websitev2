"use client";

import { useEffect, useRef, useState } from "react";
import { MOTION } from "./motion";

/* ------------------------------------------------------------------
   Scroll controls. Everything about pacing lives here.
   - SCROLL_SPEED: global multiplier. 1 = default, 2 = twice as fast
     (half the scrolling per slide), 0.5 = twice as slow.
   - SMOOTHING: how quickly the frame catches up with the scrollbar,
     per 60 Hz frame (0.05 = heavy glide, 1 = locked to the wheel).
   - Each segment's `len` is its scroll distance in viewport heights.
   - `ease: "even"` maps scroll through the measured motion curve in
     motion.ts so camera moves run at a steady speed; "linear" maps
     scroll straight to frames; "hold" freezes on `at` (0 or 1).
   ------------------------------------------------------------------ */
export const SCROLL_SPEED = 1;
export const SMOOTHING = 0.14;

type Clip = "approach" | "cure" | "section" | "mixer-off" | "mixer-on" | "sensor" | "pullback";
type Segment = {
  clip: Clip;
  len: number;
  ease: "even" | "linear" | "hold";
  at?: 0 | 1;
  slide?: number; // text panel to show; transitions omit it and hand over at the midpoint
  mixer?: "off" | "on";
};

const CLIPS: Clip[] = ["approach", "cure", "section", "mixer-off", "mixer-on", "sensor", "pullback"];

const TIMELINE: Segment[] = [
  { clip: "approach", ease: "hold", at: 0, len: 0.8, slide: 0 },
  { clip: "approach", ease: "even", len: 1.6 },
  { clip: "cure", ease: "linear", len: 1.2, slide: 1 },
  { clip: "cure", ease: "hold", at: 1, len: 0.5, slide: 1 },
  { clip: "section", ease: "even", len: 1.6 },
  { clip: "mixer-off", ease: "hold", at: 0, len: 0.6, slide: 2 },
  { clip: "mixer-off", ease: "linear", len: 1.2, slide: 2, mixer: "off" },
  { clip: "mixer-off", ease: "hold", at: 1, len: 0.4, slide: 2, mixer: "off" },
  { clip: "mixer-on", ease: "linear", len: 1.2, slide: 2, mixer: "on" },
  { clip: "mixer-on", ease: "hold", at: 1, len: 0.4, slide: 2, mixer: "on" },
  { clip: "sensor", ease: "even", len: 1.5 },
  { clip: "sensor", ease: "hold", at: 1, len: 0.8, slide: 3 },
  { clip: "pullback", ease: "even", len: 1.6 },
  { clip: "pullback", ease: "hold", at: 1, len: 1.0, slide: 4 },
  { clip: "pullback", ease: "hold", at: 1, len: 1.3, slide: 5 },
];

const FRAMES = 72; // every clip is 73 frames at 24 fps

const SLIDES = [
  {
    title: "Printing in mid\u2011air",
    body: "This printhead mixes two inks and cures them as they leave the nozzle, so it can draw a strand through open space with nothing underneath to hold it up.",
  },
  {
    title: "Curing at the tip",
    body: "The mixed ink starts to polymerize as soon as it is extruded. A curing front follows the nozzle, so each new length of strand can carry its own weight.",
  },
  {
    title: "Two inks, 10,000× apart",
    body: "One ink is a clear gel. The other carries a dyed catalyst, and the two differ in viscosity by up to 10,000×. A rotating screw in the manifold has to blend them before they reach the nozzle.",
  },
  {
    title: "Reading the mix with light",
    body: "Just above the nozzle the mixture runs through a clear cuvette. An LED shines across it and a light sensor measures how much gets through, which gives the catalyst concentration while printing.",
  },
  {
    title: "Closing the loop",
    body: "A PI controller compares the sensor reading with the target concentration and adjusts the two syringe pumps. Ink takes about 10 seconds to travel from the pumps to the sensor, so the controller has to account for that delay.",
  },
  {
    title: "Tuning itself",
    body: "Before printing, the system runs a step test from 100 to 200 to 400 ppm, holding each target for 100 seconds, and chooses its controller gains from how the mixture responds.",
  },
];

const MIXER_NOTE = {
  off: "Mixer off: the inks slide past each other in separate streaks.",
  on: "Mixer on: the screw folds the streams into one even color.",
};

const unit = (v: number) => Math.max(0, Math.min(1, v));

// Inverse of a monotonic 0..1 curve sampled per frame: scroll fraction -> frame.
function evenFrame(curve: number[], u: number) {
  let lo = 0;
  let hi = curve.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (curve[mid] <= u) lo = mid; else hi = mid;
  }
  const span = curve[hi] - curve[lo] || 1;
  return lo + (u - curve[lo]) / span;
}

function locate(position: number) {
  let start = 0;
  for (let i = 0; i < TIMELINE.length; i++) {
    const len = TIMELINE[i].len / SCROLL_SPEED;
    if (position < start + len || i === TIMELINE.length - 1)
      return { index: i, local: unit((position - start) / len) };
    start += len;
  }
  return { index: 0, local: 0 };
}

function frameFor(segment: Segment, local: number) {
  if (segment.ease === "hold") return (segment.at ?? 0) * FRAMES;
  if (segment.ease === "even" && MOTION[segment.clip]) return evenFrame(MOTION[segment.clip], local);
  return local * FRAMES;
}

function slideFor(index: number, local: number) {
  const own = TIMELINE[index].slide;
  if (own !== undefined) return own;
  const search = local < 0.5 ? -1 : 1;
  for (let i = index + search; i >= 0 && i < TIMELINE.length; i += search) {
    const s = TIMELINE[i].slide;
    if (s !== undefined) return s;
  }
  return 0;
}

// Where each slide's text first becomes fully settled (start of its first segment).
function slideStarts() {
  const starts: number[] = [];
  let position = 0;
  TIMELINE.forEach((segment) => {
    if (segment.slide !== undefined && starts[segment.slide] === undefined) starts[segment.slide] = position;
    position += segment.len / SCROLL_SPEED;
  });
  return starts;
}

const TOTAL = TIMELINE.reduce((sum, s) => sum + s.len / SCROLL_SPEED, 0);

export default function Walkthrough() {
  const scroller = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);
  const [mixer, setMixer] = useState<"off" | "on" | null>(null);

  useEffect(() => {
    const host = scroller.current!;
    const videos = new Map<Clip, HTMLVideoElement>();
    stage.current!.querySelectorAll<HTMLVideoElement>("video").forEach((v) => videos.set(v.dataset.clip as Clip, v));
    // Only the clip on screen and the one after it buffer in full; the rest
    // load their metadata and fill in as the visitor scrolls toward them.
    const warmed = new Set<Clip>();
    const warm = (clip: Clip) => {
      const next = CLIPS[CLIPS.indexOf(clip) + 1];
      for (const c of next ? [clip, next] : [clip]) {
        if (warmed.has(c)) continue;
        warmed.add(c);
        const v = videos.get(c);
        if (v) v.preload = "auto";
      }
    };
    warm("approach");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    let shown: HTMLVideoElement = videos.get("approach")!;
    let incoming = shown;
    let requestedTime = 0;
    function reveal(video: HTMLVideoElement) {
      if (video !== incoming || video === shown || video.readyState < 2 ||
          video.seeking || Math.abs(video.currentTime - requestedTime) > 0.01) return;
      video.classList.add("is-shown");
      shown.classList.remove("is-shown");
      shown = video;
    }
    let position = 0; // smoothed, in viewport heights
    let frame = 0;
    let lastTime = performance.now();
    let lastSlide = -1;
    let lastMixer: string | null = "";

    function target() {
      return host.scrollTop / Math.max(1, host.clientHeight);
    }

    function tick(now: number) {
      frame = 0;
      const goal = target();
      const dt = Math.min(64, now - lastTime) / (1000 / 60);
      lastTime = now;
      const k = reduced.matches ? 1 : 1 - Math.pow(1 - SMOOTHING, dt);
      position += (goal - position) * k;
      if (Math.abs(goal - position) < 0.0005) position = goal;

      const current = locate(position);
      const s = slideFor(current.index, current.local);
      // Reduced motion shows a single representative frame for each panel.
      const index = reduced.matches ? [0, 3, 9, 11, 13, 14][s] : current.index;
      const local = current.local;
      const segment = TIMELINE[index];
      const video = videos.get(segment.clip)!;
      warm(segment.clip);
      const f = Math.round(Math.max(0, Math.min(FRAMES, frameFor(segment, local))));
      const time = (f + 0.5) / 24;

      incoming = video;
      if (!video.seeking) {
        requestedTime = time;
        if (video.readyState >= 1 && Math.abs(video.currentTime - time) > 0.01)
          video.currentTime = time;
        reveal(video);
      }

      if (s !== lastSlide) { lastSlide = s; setSlide(s); }
      const m = reduced.matches ? null : segment.mixer ?? null;
      if (m !== lastMixer) { lastMixer = m; setMixer(m); }
      host.style.setProperty("--progress", String(position / TOTAL));

      if (position !== goal) schedule();
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(tick);
    }

    const abort = new AbortController();
    reduced.addEventListener("change", schedule, { signal: abort.signal });
    host.addEventListener("scroll", schedule, { passive: true, signal: abort.signal });
    window.addEventListener("resize", schedule, { signal: abort.signal });
    videos.forEach((v) => {
      v.addEventListener("loadeddata", schedule, { signal: abort.signal });
      // Reveal the decoded frame before continuous scroll requests the next one.
      v.addEventListener("seeked", () => {
        reveal(v);
        schedule();
      }, { signal: abort.signal });
    });
    host.focus({ preventScroll: true });
    schedule();
    return () => {
      abort.abort();
      cancelAnimationFrame(frame);
    };
  }, []);

  function goTo(index: number) {
    const host = scroller.current!;
    host.scrollTo({ top: slideStarts()[index] * host.clientHeight + 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- keyboard scrolling of the walkthrough
    <div className="amsw-scroller" ref={scroller} tabIndex={0} aria-label="AMS printhead walkthrough">
      <div className="amsw-track" style={{ height: `calc(${(TOTAL * 100).toFixed(2)}svh + 100svh)` }}>
        <div className="amsw-sticky">
          <section className="amsw-text" aria-live="polite">
            {SLIDES.map((s, i) => (
              <article key={s.title} className={`amsw-slide ${i === slide ? "is-active" : ""}`} aria-hidden={i !== slide}>
                <p className="amsw-count">{i + 1} of {SLIDES.length}</p>
                {i === 0 ? <h1>{s.title}</h1> : <h2>{s.title}</h2>}
                <p className="amsw-body">{s.body}</p>
                {i === 2 && (
                  <p className={`amsw-mixer ${mixer ? "is-visible" : ""}`} data-state={mixer ?? "none"}>
                    <span className="amsw-mixer-dot" aria-hidden="true" />
                    {mixer ? MIXER_NOTE[mixer] : MIXER_NOTE.off}
                  </p>
                )}
                {i === 4 && <LoopDiagram />}
                {i === 5 && <StepChart />}
                {i === 0 && <p className="amsw-cue">Scroll to follow the ink through the printhead</p>}
              </article>
            ))}
          </section>

          <div className="amsw-stage" ref={stage}>
            {CLIPS.map((clip) => (
              <video
                key={clip}
                data-clip={clip}
                className={clip === "approach" ? "is-shown" : undefined}
                src={`/ams05/${clip}.mp4`}
                poster={clip === "approach" ? "/ams05/poster.jpg" : undefined}
                muted
                playsInline
                preload={clip === "approach" ? "auto" : "metadata"}
                aria-hidden="true"
              />
            ))}
          </div>

          <nav className="amsw-rail" aria-label="Walkthrough steps">
            <span className="amsw-rail-fill" aria-hidden="true" />
            {SLIDES.map((s, i) => (
              <button key={s.title} type="button" className={i === slide ? "is-active" : undefined} onClick={() => goTo(i)} aria-label={`Go to ${s.title}`} aria-current={i === slide ? "step" : undefined}>
                <span>{s.title}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}

function LoopDiagram() {
  const steps = ["Target ppm", "PI controller", "Syringe pumps", "Mixer", "Optical sensor"];
  return (
    <figure className="amsw-figure">
      <ol className="amsw-loop">
        {steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <figcaption>The sensor reading feeds back to the controller about 10 s after the pumps change.</figcaption>
    </figure>
  );
}

// Illustrative only: setpoint steps with a delayed first-order response.
function StepChart() {
  const W = 320, H = 160, P = { l: 34, r: 8, t: 10, b: 24 };
  const tMax = 300, yMax = 450;
  const x = (t: number) => P.l + (t / tMax) * (W - P.l - P.r);
  const y = (v: number) => H - P.b - (v / yMax) * (H - P.t - P.b);
  const setpoint = (t: number) => (t < 100 ? 100 : t < 200 ? 200 : 400);
  const delay = 10, tau = 14;
  let value = 100;
  const pts: string[] = [];
  for (let t = 0; t <= tMax; t += 1) {
    value += (setpoint(Math.max(0, t - delay)) - value) * (1 - Math.exp(-1 / tau));
    pts.push(`${x(t).toFixed(1)},${y(value).toFixed(1)}`);
  }
  const sp = `M${x(0)},${y(100)}H${x(100)}V${y(200)}H${x(200)}V${y(400)}H${x(300)}`;
  return (
    <figure className="amsw-figure">
      <svg className="amsw-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Illustrative step test: target steps from 100 to 200 to 400 ppm every 100 seconds; the simulated concentration follows each step after a short delay.">
        {[100, 200, 400].map((v) => (
          <g key={v}>
            <line className="amsw-grid" x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} />
            <text className="amsw-tick" x={P.l - 6} y={y(v) + 3} textAnchor="end">{v}</text>
          </g>
        ))}
        {[0, 100, 200, 300].map((t) => (
          <text key={t} className="amsw-tick" x={x(t)} y={H - 6} textAnchor="middle">{t}{t === 300 ? " s" : ""}</text>
        ))}
        <path className="amsw-setpoint" d={sp} />
        <polyline className="amsw-response" points={pts.join(" ")} />
      </svg>
      <figcaption>
        <span className="amsw-key amsw-key-target" aria-hidden="true" /> Target
        <span className="amsw-key amsw-key-measured" aria-hidden="true" /> Simulated (ppm)
        <br />Illustrative curve based on simulated data.
      </figcaption>
    </figure>
  );
}
