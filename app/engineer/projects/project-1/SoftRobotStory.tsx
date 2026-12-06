"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { clamp01, drawSoftRobot, ease } from "./soft-robot-model";

const chapters = [
  { label: "The body", title: "Soft body.\nEngineered motion.", text: "A silicone cylinder. A sealed chamber. A carefully placed set of threads. Together, they turn air pressure into a controlled, curling motion.", note: "Soft robotics / Fiber-reinforced pneumatic actuator", visual: "A sealed silicone chamber", detail: "The two ends are sealed. An inlet lets air enter the chamber." },
  { label: "The wrapping", title: "Two threads.\nOpposite directions.", text: "Two threads wrap around the cylinder in opposing, shallow helices. Embedded in the silicone, their pattern guides how the soft wall can deform as pressure rises.", note: "2 continuous threads / Counter-wound", visual: "The wrap guides deformation", detail: "Follow the two highlighted threads as they wind around the cylinder." },
  { label: "The backbone", title: "One side\nholds back.", text: "Three more threads run lengthwise along one side. This backbone limits extension on that side of the actuator. It is a flexible constraint, rather than a rigid spine.", note: "3 longitudinal threads / Extension-limiting backbone", visual: "Three strands. One constrained side.", detail: "The copper-colored strands stay on the inside of the developing curve." },
  { label: "The pressure", title: "Add air.\nCreate an imbalance.", text: "Air pushes against the chamber walls and sealed ends. The reinforced side resists lengthening, while the opposite side extends more. That difference turns expansion into bending.", note: "One chamber / Unequal extension", visual: "Pressure becomes directional motion", detail: "The outer arc grows longer. The backbone keeps the inner arc shorter." },
  { label: "The motion", title: "A deliberate\nkind of curl.", text: "The actuator curls toward its backbone, like a worm drawing into a curve. The motion comes from the relationship between the soft body, the thread pattern, and the air inside.", note: "Material + Pattern + Pressure", visual: "A soft structure with programmed motion", detail: "Scroll back to release the illustrated pressure and straighten the actuator." },
];

export function SoftRobotStory({ backLink }: { backLink: ReactNode }) {
  const scroll = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pressureFill = useRef<HTMLSpanElement>(null);
  const progressFill = useRef<HTMLSpanElement>(null);
  const [chapter, setChapter] = useState(0);
  const currentChapter = useRef(0);

  useLayoutEffect(() => {
    const container = scroll.current;
    const drawing = canvas.current;
    const context = drawing?.getContext("2d");
    if (!container || !drawing || !context) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0; let height = 0; let frame = 0;
    let displayed = 0; let target = 0;
    let introStarted: number | null = document.documentElement.classList.contains("project-folder-transition") ? null : performance.now();
    function render() {
      frame = 0;
      displayed = reduceMotion.matches ? target : displayed + (target - displayed) * 0.14;
      if (Math.abs(target - displayed) < 0.0001) displayed = target;
      const p = reduceMotion.matches ? Math.round(displayed * 4) / 4 : displayed;
      if (introStarted === null && !document.documentElement.classList.contains("project-folder-transition")) introStarted = performance.now();
      const elapsed = introStarted === null ? 0 : (performance.now() - introStarted) / 1000;
      const introTime = reduceMotion.matches ? 4.5 : elapsed;
      drawSoftRobot(context!, width, height, p, introTime);
      // Three views of the shared two-screen Engineer gradient:
      // opening = hero, chapters 2–4 = middle, final chapter = lower view.
      const backgroundView = 0.5 * ease(p * 4) + 0.5 * ease((p - 0.75) * 4);
      container!.parentElement?.style.setProperty("--robot-background-y", `${-backgroundView * container!.clientHeight}px`);
      if (pressureFill.current) pressureFill.current.style.transform = `scaleX(${ease((p - 0.57) / 0.4)})`;
      if (progressFill.current) progressFill.current.style.transform = `scaleY(${displayed})`;
      const next = Math.min(4, Math.round(displayed * 4));
      if (currentChapter.current !== next) { currentChapter.current = next; setChapter(next); }
      if (displayed !== target || (p < 0.12 && !reduceMotion.matches && !document.hidden)) frame = requestAnimationFrame(render);
    }
    function requestRender() { if (!frame) frame = requestAnimationFrame(render); }
    function onScroll() {
      const host = container!;
      const maxScroll = Math.max(1, host.scrollHeight - host.clientHeight);
      const mobile = host.clientWidth <= 760;
      const stageHeight = host.querySelector<HTMLElement>(".robot-visual-stage")?.clientHeight ?? 0;
      const readingLine = mobile ? (stageHeight + host.clientHeight) / 2 : host.clientHeight / 2;
      const anchors = Array.from(host.querySelectorAll<HTMLElement>(".robot-chapter"), item => item.offsetTop + item.offsetHeight / 2 - readingLine);
      anchors[0] = 0;
      anchors[anchors.length - 1] = maxScroll;
      const position = host.scrollTop;
      const index = anchors.findIndex((anchor, i) => i > 0 && anchor >= position);
      target = index < 0 ? 1 : clamp01((index - 1 + clamp01((position - anchors[index - 1]) / Math.max(1, anchors[index] - anchors[index - 1]))) / 4);
      requestRender();
    }
    const resizeDrawing = () => {
      const box = drawing.getBoundingClientRect();
      width = box.width; height = box.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      drawing.width = Math.round(width * ratio); drawing.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      // Paint synchronously so the folder transition captures the model too.
      drawSoftRobot(context!, width, height, displayed, introStarted === null ? 0 : (performance.now() - introStarted) / 1000);
      onScroll();
    };
    const resize = new ResizeObserver(resizeDrawing);
    resizeDrawing();
    resize.observe(drawing);
    container.addEventListener("scroll", onScroll, { passive: true });
    reduceMotion.addEventListener("change", requestRender);
    document.addEventListener("visibilitychange", requestRender);
    return () => { resize.disconnect(); container.removeEventListener("scroll", onScroll); reduceMotion.removeEventListener("change", requestRender); document.removeEventListener("visibilitychange", requestRender); cancelAnimationFrame(frame); };
  }, []);

  return (
    <div className="project-detail-scroll" ref={scroll}>
      {backLink}
      <div className="soft-robot-story">
        <div className="robot-story-text">
          {chapters.map((item, index) => (
            <section className="robot-chapter" key={item.label} aria-labelledby={`robot-chapter-${index}`}>
              <p className="robot-chapter-index"><span>0{index + 1}</span> / {item.label}</p>
              {index === 0 ? <h1 id={`robot-chapter-${index}`}>{item.title}</h1> : <h2 id={`robot-chapter-${index}`}>{item.title}</h2>}
              <p className="robot-chapter-body">{item.text}</p>
              <p className="robot-chapter-note">{item.note}</p>
              {index === 0 && <p className="robot-scroll-cue"><span aria-hidden="true">↓</span> Scroll to see how it works</p>}
              {index === 4 && <p className="robot-model-note">Illustrative motion. Thread spacing and deformation are simplified to explain the mechanism.</p>}
            </section>
          ))}
        </div>
        <aside className="robot-visual-stage" aria-label="Scroll-driven actuator illustration">
          <div className="robot-stage-top"><span>PROJECT 01</span><span>SOFT ROBOTICS</span></div>
          <div className="robot-stage-grid" aria-hidden="true" />
          <canvas ref={canvas} className="robot-canvas" role="img" aria-label={`Three-dimensional actuator illustration: ${chapters[chapter].visual}. ${chapters[chapter].detail}`} />
          <div className="robot-stage-caption">
            <p className="robot-visual-caption">{chapters[chapter].visual}</p>
            <div className="robot-legend" aria-label="Model colors"><span className="robot-key-body">Silicone</span><span className={`robot-key-wrap ${chapter === 1 ? "is-emphasized" : ""}`}>Opposing wraps</span><span className={`robot-key-backbone ${chapter >= 2 ? "is-emphasized" : ""}`}>Backbone × 3</span></div>
            <div className="robot-pressure"><span>Air pressure</span><div className="robot-pressure-track"><span ref={pressureFill} /></div><span>{chapter === 4 ? "PRESSURIZED" : chapter === 3 ? "INFLATING" : "AT REST"}</span></div>
          </div>
          <div className="robot-story-progress" aria-hidden="true"><span ref={progressFill} /></div>
          <span className="robot-stage-count" aria-hidden="true">0{chapter + 1} / 05</span>
        </aside>
      </div>
    </div>
  );
}
