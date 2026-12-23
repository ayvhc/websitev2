"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { attachSections } from "./sections";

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
    function paint() {
      frame = 0;
      if (!host || !shell || chapters.length !== 4) return;
      const [, film, middle, last] = chapters.map((chapter) => chapter.offsetTop);
      // The film paints its own backdrop, so the gradient waits for its last screen.
      const first = Math.max(film, middle - host.clientHeight);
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
    const detachSections = attachSections(host);
    return () => {
      detachSections();
      resize.disconnect();
      cancelAnimationFrame(frame);
      reduceMotion.removeEventListener("change", requestPaint);
      host.removeEventListener("scroll", requestPaint);
    };
  }, []);

  return (
    <div ref={scroll} className="project-detail-scroll opera-scroll" tabIndex={0} role="region" aria-label="OPERA project story">
      {children}
    </div>
  );
}
