"use client";
import { useEffect, useRef, useState } from "react";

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

// Final slide: a plate of lab photos with figure captions and no other text.
const photos = [
  { area: "rig", w: 1200, h: 1600, focus: "50% 38%", caption: "The printhead on its gantry, with both feeds plumbed in", short: "Printhead on its gantry" },
  { area: "parts", w: 1200, h: 900, focus: "50% 50%", caption: "The printhead taken apart: mixing body, rotor, seals and nozzle", short: "Printhead, taken apart" },
  { area: "syringes", w: 1200, h: 900, focus: "50% 55%", caption: "The two components, loaded into syringes before a print", short: "The two components" },
  { area: "window", w: 1200, h: 900, focus: "50% 40%", caption: "Mixed resin filling the sensing window above the nozzle", short: "Sensing window" },
  { area: "tubes", w: 900, h: 1200, focus: "45% 62%", caption: "DCPD resin batches prepared at the bench", short: "DCPD resin batches" },
  { area: "nozzle", w: 900, h: 1200, focus: "50% 58%", caption: "A strand leaving the nozzle tip", short: "Strand at the nozzle" },
];
const PLATE_SCENE = chapters.length;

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
  const scrollRef = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [activeScene, setActiveScene] = useState(0);

  // Same viewport sentinels, thresholds and scene classes as Investor Home.
  useEffect(() => {
    const root = scrollRef.current!;
    const sentinels = Array.from(
      root.querySelectorAll<HTMLElement>("[data-scene]"),
    );
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible)
          setActiveScene(Number((visible.target as HTMLElement).dataset.scene));
      },
      { root, threshold: [0.45, 0.6, 0.75] },
    );
    sentinels.forEach((sentinel) => observer.observe(sentinel));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const layers = stage.current!.querySelectorAll<HTMLElement>(".ams-still");
    layers.forEach((layer, i) => {
      layer.setAttribute("aria-hidden", String(activeScene !== i + 3));
      // Leave the preceding still behind the outgoing fade.
      layer.classList.toggle("ams-visible", activeScene >= i + 3);
      if (activeScene < i + 2 || layer.style.backgroundImage) return;
      const image = new Image();
      image.onload = () => {
        layer.style.backgroundImage = 'url("' + image.src + '")';
        layer.classList.add("ams-loaded");
      };
      image.src = "/ams-" + layer.dataset.still + ".webp";
    });
  }, [activeScene]);

  useEffect(() => {
    const host = scrollRef.current!;
    const sentinel = host.querySelector<HTMLElement>(".scroll-sentinel")!;
    const video = stage.current!.querySelector("video")!;
    video.src = "/ams-cure.mp4?v=2";
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      videoSlide = 0,
      lastTick = 0;
    // Read native scroll position only. Limit video travel to one span per 750 ms.
    function seek(now: number) {
      frame = 0;
      const slide = Math.max(
        0,
        host.scrollTop / Math.max(1, sentinel.offsetHeight),
      );
      const goal = Math.min(slide, 2);
      const step = Math.min(now - lastTick, 50) / 750;
      lastTick = now;
      if (motion.matches) videoSlide = Math.round(goal);
      else if (slide > 2.01 || Math.abs(goal - videoSlide) <= step)
        videoSlide = goal;
      else {
        videoSlide += Math.sign(goal - videoSlide) * step;
        schedule();
      }
      if (video.readyState < 1 || video.seeking) return;
      const target = Math.round(
        120 * clamp(videoSlide) + 72 * clamp(videoSlide - 1),
      );
      if (
        video.currentTime === 0 ||
        Math.floor(video.currentTime * 24) !== target
      )
        video.currentTime = (target + 0.5) / 24;
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(seek);
    }
    const resize = new ResizeObserver(schedule);
    resize.observe(sentinel);
    host.addEventListener("scroll", schedule, { passive: true });
    video.addEventListener("loadedmetadata", schedule);
    video.addEventListener("seeked", schedule);
    motion.addEventListener("change", schedule);
    schedule();
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      host.removeEventListener("scroll", schedule);
      video.removeEventListener("loadedmetadata", schedule);
      video.removeEventListener("seeked", schedule);
      motion.removeEventListener("change", schedule);
      video.removeAttribute("src");
      video.load();
    };
  }, []);
  return (
    <div
      className={`ams${activeScene === PLATE_SCENE ? " ams-on-plate" : ""}`}
      ref={stage}
    >
      <div className="soft-robot-story">
        <div className="robot-story-text" aria-live="polite">
          {chapters.map(([label, title, body], i) => (
            <section
              className={`robot-chapter scene scene-${i === activeScene ? "active" : i < activeScene ? "past" : "future"}`}
              aria-hidden={i !== activeScene}
              key={title}
            >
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
      <div
        className={`ams-plate${activeScene === PLATE_SCENE ? " ams-plate-on" : ""}`}
        aria-hidden={activeScene !== PLATE_SCENE}
      >
        {photos.map((photo, i) => (
          <figure
            className="ams-fig"
            style={{ gridArea: photo.area, "--i": i } as React.CSSProperties}
            key={photo.area}
          >
            <div className="ams-fig-frame">
              {/* Load once the slide before the plate is reached. */}
              {activeScene >= PLATE_SCENE - 1 && (
                // eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP, no optimizer needed
                <img
                  src={`/ams-lab/${photo.area}.webp`}
                  width={photo.w}
                  height={photo.h}
                  alt={photo.caption}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: photo.focus }}
                />
              )}
            </div>
            <figcaption>
              <span>Fig. {i + 1}</span>
              <span className="ams-cap-long">{photo.caption}</span>
              <span className="ams-cap-short" aria-hidden="true">
                {photo.short}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
      <div
        className="scroll-driver"
        ref={scrollRef}
        role="region"
        aria-label="AMS research slides"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Allow keyboard scrolling in Safari.
        tabIndex={0}
      >
        {chapters.map(([, title], i) => (
          <div className="scroll-sentinel" data-scene={i} key={title} />
        ))}
        <div className="scroll-sentinel" data-scene={PLATE_SCENE} />
      </div>
    </div>
  );
}
