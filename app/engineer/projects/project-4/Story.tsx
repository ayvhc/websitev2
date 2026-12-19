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
];

export default function Story() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = root.current!;
    const video = host.querySelector("video")!;
    // Only a mounted AMS page should start media loading. Let the browser
    // fetch the opening frame and request further ranges as we scrub.
    video.src = "/ams-cure.mp4?v=2";
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    function seek() {
      frame = 0;
      if (video.readyState < 1 || video.seeking) return;
      const range = Math.max(1, host.scrollHeight - host.clientHeight);
      const progress = motion.matches
        ? 0
        : Math.max(0, Math.min(1, host.scrollTop / range));
      // Seek inside each frame of the 24 fps clip, including the last one.
      const count = Math.round(video.duration * 24);
      const target = Math.round(progress * (count - 1));
      if (Math.floor(video.currentTime * 24) !== target)
        video.currentTime = (target + 0.5) / 24;
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(seek);
    }

    const resize = new ResizeObserver(schedule);
    resize.observe(host);
    resize.observe(host.firstElementChild!);
    host.addEventListener("scroll", schedule, { passive: true });
    video.addEventListener("loadedmetadata", schedule);
    video.addEventListener("seeked", schedule);
    motion.addEventListener("change", schedule);
    schedule();
    return () => {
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
          <video
            className="ams-cure"
            width={832}
            height={464}
            preload="metadata"
            muted
            playsInline
            aria-label="Printhead depositing a curved blue strand with an orange curing front, then a cutaway of its mixing chamber"
          />
        </div>
      </div>
    </div>
  );
}
