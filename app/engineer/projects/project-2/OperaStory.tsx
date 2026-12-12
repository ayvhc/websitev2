"use client";

import { useEffect, useRef, type ReactNode } from "react";

const ease = (position: number) => {
  const t = Math.max(0, Math.min(1, position));
  return t * t * (3 - 2 * t);
};

export function OperaStory({ children }: { children: ReactNode }) {
  const scroll = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = scroll.current;
    const shell = host?.parentElement;
    if (!host || !shell) return;
    const chapters = Array.from(host.querySelectorAll<HTMLElement>(".opera-chapter"));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let wheelTimer = 0;
    let wheelDelta = 0;
    let wheelLocked = false;

    function onWheel(event: WheelEvent) {
      if (!host || event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
      event.preventDefault();
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        wheelLocked = false;
        wheelDelta = 0;
      }, 160);
      if (wheelLocked) return;
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? host.clientHeight : 1;
      wheelDelta += event.deltaY * units;
      if (Math.abs(wheelDelta) < 24) return;
      const anchors = chapters.map((chapter) => chapter.offsetTop);
      const current = anchors.reduce((nearest, anchor, index) =>
        Math.abs(anchor - host.scrollTop) < Math.abs(anchors[nearest] - host.scrollTop) ? index : nearest, 0);
      const next = Math.max(0, Math.min(anchors.length - 1, current + Math.sign(wheelDelta)));
      wheelLocked = true;
      host.scrollTo({ top: anchors[next], behavior: reduceMotion.matches ? "instant" : "smooth" });
    }

    function paint() {
      frame = 0;
      if (!host || !shell || chapters.length !== 3) return;
      const [first, middle, last] = chapters.map((chapter) => chapter.offsetTop);
      const position = host.scrollTop;
      const stage = position < middle
        ? (position - first) / Math.max(1, middle - first)
        : 1 + (position - middle) / Math.max(1, last - middle);
      // The same three stops and easing used by Soft Robotics.
      const view = reduceMotion.matches
        ? Math.round(stage) / 2
        : .5 * ease(stage) + .5 * ease(stage - 1);
      shell.style.setProperty("--robot-background-y", `${-view * host.clientHeight}px`);
    }

    function requestPaint() {
      if (!frame) frame = requestAnimationFrame(paint);
    }

    paint();
    const resize = new ResizeObserver(requestPaint);
    resize.observe(host);
    for (const chapter of chapters) resize.observe(chapter);
    reduceMotion.addEventListener("change", requestPaint);
    host.addEventListener("scroll", requestPaint, { passive: true });
    host.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(wheelTimer);
      reduceMotion.removeEventListener("change", requestPaint);
      host.removeEventListener("scroll", requestPaint);
      host.removeEventListener("wheel", onWheel);
    };
  }, []);

  return (
    <div ref={scroll} className="project-detail-scroll opera-scroll" tabIndex={0} role="region" aria-label="OPERA project story">
      {children}
    </div>
  );
}
