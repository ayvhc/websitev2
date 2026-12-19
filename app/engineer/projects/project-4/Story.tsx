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
    <svg
      viewBox="0 0 1906 1076"
      preserveAspectRatio="none"
      aria-hidden="true"
      color="#49494b"
    >
      <g fill="none" stroke="currentColor" strokeWidth="2.6">
        <path d="M907 499H1230V557H1028 M1230 528H1373" />
        <path d="M1045 929H1374" />
      </g>
      <g fill="currentColor">
        <circle cx="907" cy="499" r="6.5" />
        <circle cx="1028" cy="557" r="6.5" />
        <circle cx="1045" cy="929" r="6.5" />
      </g>
      <g fill="currentColor" fontSize="26" fontWeight="400" letterSpacing="3.6">
        <text x="1388" y="532" textLength="182" lengthAdjust="spacing">
          02 / ADJUST
        </text>
        <text x="1388" y="926" textLength="202" lengthAdjust="spacing">
          01 / MEASURE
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

    // Resolve a wheel burst once. Let the browser animate to the anchor
    // without also applying the inertial tail as additional scroll input.
    let lastWheel = -Infinity;
    let distance = 0;
    let committed = false;
    function onWheel(event: WheelEvent) {
      if (
        !event.cancelable ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
      )
        return;
      const delta =
        event.deltaY *
        (event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? host.clientHeight
            : 1);
      const now = performance.now();
      const y = host.scrollTop;
      const index = stops.reduce(
        (best, pos, i) =>
          Math.abs(pos - y) < Math.abs(stops[best] - y) ? i : best,
        0,
      );
      // Keep oversized chapters scrollable with large fonts or short screens.
      if (sections[index].offsetHeight > host.clientHeight + 1) return;
      if (now - lastWheel > 160 || distance * delta < 0) {
        distance = 0;
        committed = false;
      }
      lastWheel = now;
      const target = stops[index + Math.sign(delta)];
      if (!committed && target === undefined) return;
      event.preventDefault();
      if (committed) return;
      distance += delta;
      if (Math.abs(distance) < 40) return;
      committed = true;
      host.scrollTo({
        top: target,
        behavior: motion.matches ? "instant" : "smooth",
      });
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
    host.addEventListener("wheel", onWheel, { passive: false });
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
