"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { MoldingDiagram } from "./MoldingDiagram";
import { ProjectMediaGallery } from "./ProjectMediaGallery";
import { clamp01, drawSoftRobot, ease, windingState } from "./soft-robot-model";

const chapters = [
  { label: "THE STRUCTURE", title: "Fiber-Reinforced Soft Robotics", text: "Embedded fiber patterns transform air pressure into controlled motion.", note: "", visual: "A sealed silicone chamber", detail: "A short highlight band travels up and down the circular wraps and vertical backbone together." },
  { label: "The pressure", title: "Add air.\nCreate an imbalance.", text: "Air pushes against the chamber walls and sealed ends. The reinforced side resists lengthening, while the opposite side extends more. That difference turns expansion into bending.", note: "One chamber / Unequal extension", visual: "Pressure becomes directional motion", detail: "Air enters through the small inlet at the base as the actuator bends toward its constrained side." },
  { label: "The possibilities", title: "One body.\nThree motions.", text: "Changing the fiber pattern changes how the soft actuator responds to air. The same idea can produce bending, twisting, or extension.", note: "Bend / Twist / Extend", visual: "Three ways to turn air into motion", detail: "Three actuators sit side by side to show bending, twisting, and extension. Bright cyan arrows show the bending direction, rotation, and upward extension." },
  { label: "The assembly", title: "Three modules.\nOne moving system.", text: "Bring the actuators together side by side. Interlocking hexagonal connections at both ends hold them as one assembly, combining bending, twisting, and extension in a single motion.", note: "Honeycomb connections / Combined motion", visual: "Bend, twist, and extend together", detail: "The three actuators gather into a triangular honeycomb bundle. Hexagonal connectors join their tops and bases. The connected assembly bends, twists, and lengthens together." },
  { label: "The winding", title: "Place the fibers.\nGuide the motion.", text: "A supporting rod holds the silicone tube while a moving guide lays the string along its surface. Follow the winding head as the fiber path lights up from one end to the other.", note: "Supporting rod / Traveling fiber guide", visual: "Laying the fiber pattern", detail: "The front Twist module separates from the bundle while the other modules fade. That same tube moves to the center and turns horizontal. Its mount and air pipe disappear. Once the tube has settled, the supporting rod appears together with the winding head. A mechanical fiber guide travels above the tube as its string is highlighted from left to right. The guide and string fade out at the right end, then the guide fades in again on the left." },
  { label: "The molding", title: "Two pours.\nOne embedded pattern.", text: "The first casting builds the fiber path into the silicone itself. String is placed into those grooves, then a second molding step encloses it in a fresh silicone layer.", note: "Mold the pattern → place the string → mold again", visual: "Two-stage molding", detail: "From left to right, two nested mold shells leave a gap for the first pour, string is seated in the cast grooves, and the wrapped tube sits inside a larger mold for the second pour." },
];
// The gallery follows the illustrated chapters and has its own scroll snap.
const finalChapter = chapters.length;

export function SoftRobotStory({ backLink }: { backLink: ReactNode }) {
  const scroll = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pressureFill = useRef<HTMLSpanElement>(null);
  const progressFill = useRef<HTMLSpanElement>(null);
  const [chapter, setChapter] = useState(0);
  const currentChapter = useRef(0);
  const activeChapter = chapters[chapter];

  useLayoutEffect(() => {
    const container = scroll.current;
    const drawing = canvas.current;
    const context = drawing?.getContext("2d");
    if (!container || !drawing || !context) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0; let height = 0; let frame = 0;
    let displayed = 0; let target = 0;
    let windingStarted: number | null = null;
    let assemblyElapsed = 0;
    let lastAssemblyFrame: number | null = null;
    let introStarted: number | null = document.documentElement.classList.contains("project-folder-transition") ? null : performance.now();
    function render() {
      frame = 0;
      const followingTwist = displayed * finalChapter > 3 || target * finalChapter > 3;
      displayed = reduceMotion.matches ? target : displayed + (target - displayed) * (followingTwist ? 0.08 : 0.14);
      if (Math.abs(target - displayed) < 0.0001) displayed = target;
      const p = reduceMotion.matches ? Math.round(displayed * finalChapter) / finalChapter : displayed;
      if (introStarted === null && !document.documentElement.classList.contains("project-folder-transition")) introStarted = performance.now();
      const elapsed = introStarted === null ? 0 : (performance.now() - introStarted) / 1000;
      const introTime = reduceMotion.matches ? 4.5 : elapsed;
      const stage = p * finalChapter;
      const atAssembly = stage > 2.995 && stage < 3.005;
      const now = performance.now();
      if (atAssembly) {
        if (lastAssemblyFrame !== null) assemblyElapsed += (now - lastAssemblyFrame) / 1000;
        lastAssemblyFrame = now;
      } else lastAssemblyFrame = null;
      if (stage < 2.9) assemblyElapsed = 0;
      const assemblyTime = reduceMotion.matches ? 3.75 : assemblyElapsed;
      const atWinding = stage >= 4 && stage < 4.005;
      if (atWinding && windingStarted === null) windingStarted = performance.now();
      if (stage < 3.9) windingStarted = null;
      const windingTime = reduceMotion.matches && atWinding ? 4 : windingStarted === null ? 0 : (performance.now() - windingStarted) / 1000;
      if (stage < 5) drawSoftRobot(context!, width, height, Math.min(stage, 4) / 4, introTime, windingTime, assemblyTime);
      else context!.clearRect(0, 0, width, height);
      container!.parentElement?.style.setProperty("--molding-progress", String(ease((stage - 4.4) / 0.6) * (1 - ease(stage - 5))));
      container!.parentElement?.style.setProperty("--molding-canvas-opacity", String(1 - ease((stage - 4) / 0.4)));
      // Three views of the shared two-screen Engineer gradient:
      // Hold the middle view until the scroll into the final section.
      const backgroundView = 0.5 * ease(stage) + 0.5 * ease(stage - (finalChapter - 1));
      container!.parentElement?.style.setProperty("--robot-background-y", `${-backgroundView * container!.clientHeight}px`);
      if (pressureFill.current) pressureFill.current.style.transform = `scaleX(${atWinding ? windingState(windingTime).wound : stage > 3 ? 1 - ease(stage - 3) : ease(stage)})`;
      if (progressFill.current) progressFill.current.style.transform = `scaleY(${displayed})`;
      const next = Math.min(finalChapter, Math.round(displayed * finalChapter));
      if (currentChapter.current !== next) { currentChapter.current = next; setChapter(next); }
      if (displayed !== target || ((stage < 0.24 || atAssembly || atWinding) && !reduceMotion.matches && !document.hidden)) frame = requestAnimationFrame(render);
    }
    function requestRender() { if (!frame) frame = requestAnimationFrame(render); }
    function onScroll() {
      const host = container!;
      const maxScroll = Math.max(1, host.scrollHeight - host.clientHeight);
      const mobile = host.clientWidth <= 760;
      const stageHeight = host.querySelector<HTMLElement>(".robot-visual-stage")?.clientHeight ?? 0;
      const readingLine = mobile ? (stageHeight + host.clientHeight) / 2 : host.clientHeight / 2;
      const anchors = Array.from(host.querySelectorAll<HTMLElement>(".robot-chapter"), (item, index) => {
        if (index === finalChapter) return item.offsetTop;
        return mobile ? item.offsetTop - stageHeight : item.offsetTop + item.offsetHeight / 2 - readingLine;
      });
      anchors[0] = 0;
      anchors[anchors.length - 1] = Math.min(maxScroll, anchors[anchors.length - 1]);
      const position = host.scrollTop;
      // Native snap positions can differ from integer layout offsets by a fraction
      // of a pixel. Treat a settled snap as the exact chapter pose.
      const snapped = anchors.findIndex(anchor => Math.abs(position - anchor) < 1);
      if (snapped >= 0) { target = snapped / finalChapter; requestRender(); return; }
      const index = anchors.findIndex((anchor, i) => i > 0 && anchor >= position);
      target = index < 0 ? 1 : clamp01((index - 1 + clamp01((position - anchors[index - 1]) / Math.max(1, anchors[index] - anchors[index - 1]))) / finalChapter);
      requestRender();
    }
    const resizeDrawing = () => {
      const box = drawing.getBoundingClientRect();
      width = box.width; height = box.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      drawing.width = Math.round(width * ratio); drawing.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      // Paint synchronously so the folder transition captures the model too.
      drawSoftRobot(context!, width, height, Math.min(displayed * finalChapter, 4) / 4, introStarted === null ? 0 : (performance.now() - introStarted) / 1000);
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
              {item.note && <p className="robot-chapter-note">{item.note}</p>}
              {index === 0 && <p className="robot-scroll-cue"><span aria-hidden="true">↓</span> Scroll to explore</p>}
              {index === 4 && <p className="robot-model-note">Illustrative motion. Thread spacing and deformation are simplified to explain the mechanism.</p>}
            </section>
          ))}
        </div>
        <aside className="robot-visual-stage" data-intro={chapter === 0} data-gallery={!activeChapter} aria-hidden={!activeChapter} aria-label="Scroll-driven actuator illustration">
          <div className="robot-stage-top">{chapter !== 0 && <span>PROJECT 01</span>}<span>{chapter === 0 ? "GAZZOLA LAB · UIUC" : "SOFT ROBOTICS"}</span></div>
          <div className="robot-stage-grid" aria-hidden="true" />
          <MoldingDiagram active={chapter === 5} />
          <canvas ref={canvas} aria-hidden={chapter >= 5} className="robot-canvas" role="img" aria-label={activeChapter && `Three-dimensional actuator illustration: ${activeChapter.visual}. ${activeChapter.detail}`} />
          <div className="robot-stage-caption" aria-hidden={chapter >= 5}>
            {chapter !== 0 && <p className="robot-visual-caption">{activeChapter?.visual}</p>}
            <div className="robot-legend" aria-label="Model colors"><span className="robot-key-body">Silicone</span><span className={`robot-key-wrap ${chapter === 1 ? "is-emphasized" : ""}`}>{chapter === 0 ? "Fibers" : chapter >= 2 ? "Fiber pattern" : "Opposing wraps"}</span>{chapter !== 0 && <span className={`${chapter >= 3 ? "robot-key-rod" : "robot-key-backbone"} ${chapter === 1 ? "is-emphasized" : ""}`}>{chapter === 4 ? "Supporting rod" : chapter === 3 ? "End plates" : "Backbone"}</span>}</div>
            {chapter !== 0 && <div className="robot-pressure"><span>{chapter === 4 ? "Fabrication" : "Air pressure"}</span><div className="robot-pressure-track"><span ref={pressureFill} /></div><span>{chapter === 4 ? "WINDING" : chapter === 3 ? "COMBINED MOTION" : chapter === 2 ? "MOTION STUDY" : "PRESSURIZED"}</span></div>}
          </div>
          <div className="robot-story-progress" aria-hidden="true"><span ref={progressFill} /></div>
          <span className="robot-stage-count" aria-hidden="true">0{chapter + 1} / 0{finalChapter + 1}</span>
        </aside>
      </div>
      <ProjectMediaGallery active={chapter === finalChapter} />
    </div>
  );
}
