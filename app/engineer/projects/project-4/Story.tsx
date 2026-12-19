"use client";
import { useEffect, useRef } from "react";

const chapters = [
  [
    "AMS · Schematic",
    "Beyond Conventional Printing",
    "In this illustration, the ink cures as it’s deposited, so the bend doesn’t need a support scaffold.",
  ],
  [
    "Free-space DIW",
    "Printing in Free Space",
    "As the nozzle rises, a curing front turns fresh ink into a self-supporting strand.",
  ],
  [
    "Printhead",
    "Active-Reactive Mixing",
    "Two feeds meet at the rotating mixer, just above the sensing window.",
  ],
  [
    "Optical sensing",
    "Watching the Flow",
    "Light passes through the cuvette so the sensor can monitor the mixture as it flows.",
  ],
  [
    "Extrusion",
    "Forming the Strand",
    "The mixture leaves the nozzle as a continuous strand.",
  ],
  [
    "Feedback control",
    "Closing the Loop",
    "The controller uses the optical measurement to adjust the two syringe feeds.",
  ],
];

const clamp = (value: number) => Math.max(0, Math.min(1, value));

function FeedbackOverlay() {
  return (
    <svg viewBox="0 0 688 384" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M 48 270 H 238 L 298 330 H 333" />
        <path d="M 643 130 H 470 L 425 175 H 330 V 199 M 374 175 V 199" />
      </g>
      <g fill="currentColor" stroke="#eee" strokeWidth="1">
        <circle cx="333" cy="330" r="4" />
        <circle cx="330" cy="199" r="4" />
        <circle cx="374" cy="199" r="4" />
      </g>
      <g fill="currentColor" fontSize="21" fontWeight="600">
        <text x="48" y="258">
          01 / MEASURE
        </text>
        <text x="643" y="118" textAnchor="end">
          02 / ADJUST
        </text>
      </g>
    </svg>
  );
}

export default function Story() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = root.current!;
    const video = host.querySelector("video")!;
    // Only a mounted AMS page should start media loading. Let the browser
    // fetch the opening frame and request further ranges as we scrub.
    video.src = "/ams-cure.mp4?v=2";
    const layers = Array.from(host.querySelectorAll<HTMLElement>(".ams-still"));
    const images = layers.map(() => new Image());
    const sections = Array.from(host.querySelectorAll("section"));
    let stops: number[] = [];
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    function seek() {
      frame = 0;
      const y = host.scrollTop;
      let slide = 0;
      for (let i = 1; i < stops.length; i++) {
        slide += clamp(
          (y - stops[i - 1]) / Math.max(1, stops[i] - stops[i - 1]),
        );
      }
      if (motion.matches) slide = Math.round(slide);

      // Keep the preceding layer opaque while the next still fades in.
      // Fetch at most one stop ahead and never show labels before the image.
      layers.forEach((layer, i) => {
        const start = i + 2;
        const image = images[i];
        if (slide >= start - 0.25 && !image.src) {
          image.onload = () => {
            layer.style.backgroundImage = 'url("' + image.src + '")';
            schedule();
          };
          image.src = "/ams-" + layer.dataset.still + ".webp";
        }
        const opacity = layer.style.backgroundImage
          ? clamp((slide - start - 0.28) / 0.44)
          : 0;
        if (layer.style.opacity !== String(opacity))
          layer.style.opacity = String(opacity);
      });

      if (video.readyState < 1 || video.seeking) return;
      // The original two segments share frame 120. Keep the video parked
      // on its mixer frame behind the image for the reverse handoff.
      const target = Math.round(120 * clamp(slide) + 72 * clamp(slide - 1));
      if (Math.floor(video.currentTime * 24) !== target)
        video.currentTime = (target + 0.5) / 24;
    }

    // A short wheel gesture can fall below the native halfway threshold.
    // Keep one destination through trackpad inertia. Never cancel input.
    let lastWheel = -Infinity;
    let distance = 0;
    let destination: number | undefined;
    let settle = 0;
    function onWheel(event: WheelEvent) {
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY))
        return;
      const delta =
        event.deltaY *
        (event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? host.clientHeight
            : 1);
      const now = performance.now();
      if (now - lastWheel > 160 || distance * delta < 0) {
        distance = 0;
        const y = host.scrollTop;
        const start = stops.reduce(
          (best, pos, i) =>
            Math.abs(pos - y) < Math.abs(stops[best] - y) ? i : best,
          0,
        );
        const next = stops[start + Math.sign(delta)];
        // Native snapping already handles long strokes and oversized text.
        destination =
          next !== undefined &&
          Math.abs(delta) < Math.abs(next - stops[start]) / 2 &&
          sections[start].offsetHeight <= host.clientHeight + 1
            ? next
            : undefined;
      }
      lastWheel = now;
      distance += delta;
      cancelAnimationFrame(settle);
      if (destination !== undefined && Math.abs(distance) >= 65) {
        settle = requestAnimationFrame(() =>
          host.scrollTo({
            top: destination,
            behavior: motion.matches ? "instant" : "smooth",
          }),
        );
      }
    }

    function measure() {
      stops = sections.map((el) => el.offsetTop - sections[0].offsetTop);
      schedule();
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(seek);
    }

    const resize = new ResizeObserver(measure);
    sections.forEach((el) => resize.observe(el));
    measure();
    resize.observe(host);
    resize.observe(host.firstElementChild!);
    host.addEventListener("wheel", onWheel, { passive: true });
    host.addEventListener("scroll", schedule, { passive: true });
    video.addEventListener("loadedmetadata", schedule);
    video.addEventListener("seeked", schedule);
    motion.addEventListener("change", schedule);
    schedule();
    return () => {
      images.forEach((image) => {
        image.onload = null;
      });
      video.removeAttribute("src");
      video.load();
      resize.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(settle);
      host.removeEventListener("wheel", onWheel);
      host.removeEventListener("scroll", schedule);
      video.removeEventListener("loadedmetadata", schedule);
      video.removeEventListener("seeked", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, []);
  return (
    <div
      className="project-detail-scroll ams"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- This scroll region needs keyboard focus in Safari.
      tabIndex={0}
      role="region"
      aria-label="AMS research slides"
      ref={root}
    >
      <div className="soft-robot-story">
        <div className="robot-story-text">
          {chapters.map(([label, title, body], i) => (
            <section className="robot-chapter" key={title}>
              <p className="robot-chapter-index">
                <span>0{i + 1}</span> / {label.toUpperCase()}
              </p>
              {i ? <h2>{title}</h2> : <h1>{title}</h1>}
              <p className="robot-chapter-body">{body}</p>
              {!i && <p className="robot-scroll-cue">↓ Scroll to explore</p>}
            </section>
          ))}
        </div>
        <div className="robot-visual-stage">
          <div className="robot-stage-grid" />
          <div className="ams-cure">
            <video
              width={832}
              height={464}
              preload="metadata"
              muted
              playsInline
              aria-label="Printhead depositing a curved blue strand with an orange curing front, then a cutaway of its mixing chamber"
            />
            <div
              className="ams-still"
              data-still="sensor"
              role="img"
              aria-label="Light shining through the cuvette"
            />
            <div
              className="ams-still"
              data-still="strand"
              role="img"
              aria-label="Blue strand leaving the nozzle tip"
            />
            <div
              className="ams-still"
              data-still="feedback"
              role="img"
              aria-label="Measure at the black optical sensor and adjust the yellow and blue syringe feeds"
            >
              <FeedbackOverlay />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
