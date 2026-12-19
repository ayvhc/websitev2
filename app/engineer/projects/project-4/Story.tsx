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
];

// [crop width, top] in the 3800 × 3600 image, centered horizontally.
const crops = [
  [3354, 82],
  [3792, 1137],
  [800, 3030],
];
const clamp = (n: number) => Math.max(0, Math.min(1, n));
function smooth(n: number) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}

export default function Story() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = root.current!;
    const video = host.querySelector("video")!;
    // Only a mounted AMS page should start media loading. Let the browser
    // fetch the opening frame and request further ranges as we scrub.
    video.src = "/ams-cure.mp4?v=2";
    const pan = host.querySelector<HTMLDivElement>(".ams-pan")!;
    const image = new Image();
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

      // Blend the matched mixer views before starting the vertical move.
      const opacity = smooth((slide - 1.96) / 0.04);
      pan.style.opacity = String(opacity);
      if (opacity > 0) {
        const index = slide < 3 ? 0 : 1;
        const t = smooth((slide - 2 - index - 0.05) / 0.9);
        const [width, top] = crops[index].map(
          (v, i) => v + (crops[index + 1][i] - v) * t,
        );
        const scale = 3800 / width;
        pan.style.transform =
          "scale(" + scale + ") translateY(" + (-100 * top) / 3600 + "%)";
      }

      if (video.readyState < 1 || video.seeking) return;
      // The original two segments share frame 120. Keep the video parked
      // on its mixer frame behind the image for the reverse handoff.
      const target = Math.round(120 * clamp(slide) + 72 * clamp(slide - 1));
      if (Math.floor(video.currentTime * 24) !== target)
        video.currentTime = (target + 0.5) / 24;
    }

    function measure() {
      stops = sections.map((el) => el.offsetTop - sections[0].offsetTop);
      schedule();
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(seek);
    }

    image.onload = () => {
      pan.style.backgroundImage = 'url("/ams-pan.webp")';
      schedule();
    };
    image.src = "/ams-pan.webp";
    const resize = new ResizeObserver(measure);
    sections.forEach((el) => resize.observe(el));
    measure();
    resize.observe(host);
    resize.observe(host.firstElementChild!);
    host.addEventListener("scroll", schedule, { passive: true });
    video.addEventListener("loadedmetadata", schedule);
    video.addEventListener("seeked", schedule);
    motion.addEventListener("change", schedule);
    schedule();
    return () => {
      image.onload = null;
      video.removeAttribute("src");
      video.load();
      resize.disconnect();
      cancelAnimationFrame(frame);
      host.removeEventListener("scroll", schedule);
      video.removeEventListener("loadedmetadata", schedule);
      video.removeEventListener("seeked", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, []);
  return (
    <div className="project-detail-scroll ams" ref={root}>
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
            <div className="ams-pan" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}
