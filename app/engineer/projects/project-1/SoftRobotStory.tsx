"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { clamp01, drawSoftRobot, ease } from "./soft-robot-model";

const chapters = [
  { label: "Meet the actuator", title: "Soft robotics.\nBuilt from within.", text: "At UIUC’s Gazzola Lab, I developed a new way to manufacture soft robotic actuators with fibers embedded in silicone.", note: "A soft body. An air chamber. A deliberately placed fiber pattern.", visual: "One finished silicone actuator", detail: "The finished finger is still, with its embedded wrapping and lengthwise backbone visible." },
  { label: "How it moves", title: "Air supplies the force.\nFibers guide the motion.", text: "Pressure makes the hollow silicone chamber expand. Embedded fibers limit that stretch in selected directions. When one side stays shorter than the other, the finger bends toward it.", note: "Watch the wall fade to reveal the chamber and fibers. The highlighted side remains shorter as the finger straightens and bends again.", visual: "Inside the moving actuator", detail: "The silicone fades away after bending, exposing a hollow chamber and the fibers that constrain one side." },
  { label: "One module, five motions", title: "Change the pattern.\nChange the motion.", text: "A different fiber arrangement changes how the same kind of soft chamber responds to air. These five specimens illustrate extension, bending in either direction, and twisting in either direction.", note: "Follow the colored tip stripes to see clockwise and counterclockwise rotation.", visual: "Five motion families, side by side", detail: "Five labeled specimens start straight, then extend, bend left, bend right, twist clockwise, and twist counterclockwise together." },
  { label: "Connect the modules", title: "A module becomes\npart of a robot.", text: "Connections let individual motions work together. Follow the bending and twisting modules out of the lineup: first they join end to end, then they move into a side-by-side arrangement.", note: "Illustrated connector arrangements: a bending section carries a twisting tip, then the modules sit on a shared connector.", visual: "The same modules, connected", detail: "The bending and clockwise-twisting specimens slide out of the lineup, join at a connector, move together, and rearrange side by side." },
  { label: "The manufacturing problem", title: "How do you keep\nthe pattern in place?", text: "The previous process built the actuator around a tight rod: a rubber tube, adhesive, guided winding, sealing coats, and time to cure. Pulling the finished tube off the rod could shift the fibers after days of work.", note: "The challenge was not just placing the string. It was preserving the pattern through removal.", visual: "The previous winding process", detail: "A guide winds string over an adhesive-coated tube on a rod. Sealing coats and curing follow, then tight rod removal shows the risk of fiber movement." },
  { label: "My two-stage process", title: "Mold the guide.\nThen lock it in.", text: "The first Ecoflex casting contains a groove that guides the string. I place the fiber into that groove by hand, then transfer the wrapped casting into a second mold. A second pour surrounds the fibers and bonds to the inner casting.", note: "Stage 1: a molded path for placement. Stage 2: an outer casting that holds the fibers in place. Stay here to watch both stages, or replay the scene.", visual: "A groove first. Encapsulation second.", detail: "The first mold opens to expose an empty groove. A hand places string in it. The second mold closes around the inner casting, and a cutaway reveals fresh silicone encapsulating the fibers." },
  { label: "The finished part", title: "A more consistent\npath to motion.", text: "The molded groove guided the string during assembly, and the second pour held it in place. After removal, the fibers followed the intended pattern more consistently.", note: "From the manufacturing process back to the finished, moving finger.", visual: "The finished fiber-reinforced actuator", detail: "The mold opens, the finished casting is released by hand, the fiber path is inspected up close, and the view returns to the opening finger as it bends." },
];
const finalChapter = chapters.length - 1;
const reducedMotionTimes = [0, 6, 4, 9, 9.5, 10.8, 7];

export function SoftRobotStory({ backLink }: { backLink: ReactNode }) {
  const scroll = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const progressFill = useRef<HTMLSpanElement>(null);
  const [chapter, setChapter] = useState(0);
  const [paused, setPaused] = useState(false);
  const pauseRef = useRef(false);
  const replay = useRef(0);
  const redraw = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const container = scroll.current;
    const drawing = canvas.current;
    const context = drawing?.getContext("2d");
    if (!container || !drawing || !context) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, displayed = 0, target = 0;
    let activeChapter = -1, elapsed = 0, lastTime = 0, replaySeen = 0;
    function render(now: number) {
      frame = 0;
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.064) : 0;
      lastTime = now;
      displayed = reduceMotion.matches ? target : displayed + (target - displayed) * 0.14;
      if (Math.abs(target - displayed) < 0.0001) displayed = target;
      const next = Math.min(finalChapter, Math.round(displayed * finalChapter));
      if (next !== activeChapter || replaySeen !== replay.current) {
        activeChapter = next; elapsed = 0; replaySeen = replay.current; setChapter(next);
      } else if (!pauseRef.current && !reduceMotion.matches && !document.hidden) elapsed += dt;
      drawSoftRobot(context!, width, height, next, reduceMotion.matches ? reducedMotionTimes[next] : elapsed);
      const backgroundView = 0.5 * ease(displayed * finalChapter) + 0.5 * ease((displayed - (finalChapter - 1) / finalChapter) * finalChapter);
      container!.parentElement?.style.setProperty("--robot-background-y", `${-backgroundView * container!.clientHeight}px`);
      if (progressFill.current) progressFill.current.style.transform = `scaleY(${displayed})`;
      const animateScene = next > 0 && !pauseRef.current && !reduceMotion.matches && !document.hidden;
      if (displayed !== target || animateScene) frame = requestAnimationFrame(render);
    }
    function requestRender() { if (!frame) frame = requestAnimationFrame(render); }
    redraw.current = requestRender;
    function onScroll() {
      const host = container!;
      const maxScroll = Math.max(1, host.scrollHeight - host.clientHeight);
      const mobile = host.clientWidth <= 760;
      const stageHeight = host.querySelector<HTMLElement>(".robot-visual-stage")?.clientHeight ?? 0;
      const readingLine = mobile ? (stageHeight + host.clientHeight) / 2 : host.clientHeight / 2;
      const anchors = Array.from(host.querySelectorAll<HTMLElement>(".robot-chapter"), item => item.offsetTop + item.offsetHeight / 2 - readingLine);
      anchors[0] = 0; anchors[anchors.length - 1] = maxScroll;
      const index = anchors.findIndex((anchor, i) => i > 0 && anchor >= host.scrollTop);
      target = index < 0 ? 1 : clamp01((index - 1 + clamp01((host.scrollTop - anchors[index - 1]) / Math.max(1, anchors[index] - anchors[index - 1]))) / finalChapter);
      requestRender();
    }
    const resizeDrawing = () => {
      const box = drawing.getBoundingClientRect(); width = box.width; height = box.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      drawing.width = Math.round(width * ratio); drawing.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawSoftRobot(context, width, height, Math.max(0, activeChapter), elapsed);
      onScroll();
    };
    const resize = new ResizeObserver(resizeDrawing);
    resizeDrawing(); resize.observe(drawing);
    const story = container.querySelector(".soft-robot-story"); if (story) resize.observe(story);
    const onVisibility = () => { lastTime = 0; requestRender(); };
    container.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    reduceMotion.addEventListener("change", requestRender);
    return () => { resize.disconnect(); container.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", onVisibility); reduceMotion.removeEventListener("change", requestRender); cancelAnimationFrame(frame); redraw.current = () => {}; };
  }, []);

  return (
    <div className="project-detail-scroll" ref={scroll}>
      {backLink}
      <div className="soft-robot-story">
        <div className="robot-story-text">
          {chapters.map((item, index) => (
            <section className={`robot-chapter ${index === 5 ? "robot-chapter--process" : ""}`} key={item.label} aria-labelledby={`robot-chapter-${index}`}>
              <p className="robot-chapter-index"><span>0{index + 1}</span> / {item.label}</p>
              {index === 0 ? <h1 id={`robot-chapter-${index}`}>{item.title}</h1> : <h2 id={`robot-chapter-${index}`}>{item.title}</h2>}
              <p className="robot-chapter-body">{item.text}</p>
              <p className="robot-chapter-note">{item.note}</p>
              {index === 0 && <p className="robot-scroll-cue"><span aria-hidden="true">↓</span> Scroll to see how it works</p>}
              {index === finalChapter && <p className="robot-model-note">Motion, fiber patterns, and assembly arrangements are simplified illustrations of the project concepts.</p>}
            </section>
          ))}
        </div>
        <aside className="robot-visual-stage" aria-label="Animated soft robotics project explanation">
          <div className="robot-stage-top"><span>PROJECT 01</span><span>SOFT ROBOTICS</span></div>
          <div className="robot-stage-grid" aria-hidden="true" />
          <canvas ref={canvas} className="robot-canvas" role="img" aria-label={`Three-dimensional project illustration: ${chapters[chapter].visual}. ${chapters[chapter].detail}`} />
          <div className="robot-stage-caption">
            <p className="robot-visual-caption">{chapters[chapter].visual}</p>
            <div className="robot-legend" aria-label="Model colors"><span className="robot-key-body">Silicone</span><span className="robot-key-wrap">Fiber paths</span><span className="robot-key-backbone">Backbone / placement</span></div>
          </div>
          <div className="robot-scene-controls">
            <button type="button" onPointerDown={(event) => event.preventDefault()} disabled={chapter === 0} aria-pressed={paused} onClick={() => { pauseRef.current = !pauseRef.current; setPaused(pauseRef.current); redraw.current(); }}>{paused ? "Play motion" : "Pause motion"}</button>
            <button type="button" onPointerDown={(event) => event.preventDefault()} disabled={chapter === 0} onClick={() => { replay.current++; redraw.current(); }}>Replay scene <span aria-hidden="true">↺</span></button>
          </div>
          <div className="robot-story-progress" aria-hidden="true"><span ref={progressFill} /></div>
          <span className="robot-stage-count" aria-hidden="true">0{chapter + 1} / 0{chapters.length}</span>
        </aside>
      </div>
    </div>
  );
}
