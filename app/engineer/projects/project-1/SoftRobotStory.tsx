"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { MoldingDiagram } from "./MoldingDiagram";
import { ProjectMediaGallery } from "./ProjectMediaGallery";
import { clamp01, drawSoftRobot, ease, manufacturingEndTime } from "./soft-robot-model";

const chapters = [
  { label: "THE STRUCTURE", title: "Fiber-Reinforced\nSoft Robotics", text: "A hollow silicone cylinder reinforced with carefully arranged fibers. Unlike conventional rigid robots, this structure moves by deforming its own body when pressurized with air.", visual: "A sealed silicone chamber", detail: "A short highlight band travels up and down the circular wraps and vertical backbone together." },
  { label: "THE MECHANISM", title: "Turning Air Pressure into Motion", text: "As air enters the silicone chamber, the body naturally expands. Embedded fibers restrict expansion in specific directions, forcing the structure to bend in a controlled manner.", visual: "Pressure becomes directional motion", detail: "Air enters through the small inlet at the base as the actuator bends toward its constrained side." },
  { label: "MOTION DESIGN", title: "Controlled Motion\nThrough Fiber Design", text: "By varying the orientation and arrangement of reinforcing fibers, soft robotic structures can achieve a wide range of controlled movements, including bending, twisting, and extension.", visual: "Three ways to turn air into motion", detail: "Three actuators sit side by side to show bending, twisting, and extension. Bright cyan arrows show the bending direction, rotation, and upward extension." },
  { label: "MODULAR SYSTEMS", title: "Combining Modules\nfor Complex Dexterity", text: "Individual soft robotic modules can be connected, combining different types of motion to create flexible, multifunctional robotic systems.", visual: "Bend, twist, and extend together", detail: "The three actuators gather into a triangular honeycomb bundle. Hexagonal connectors join their tops and bases. The connected assembly bends, twists, and lengthens together." },
  { label: "THE MANUFACTURING CHALLENGE", title: "Limitations of Fiber Winding", text: "Conventional fiber winding requires multiple adhesive layers and days of fabrication. Removing the structure from its metal support rod often distorts the fiber patterns, reducing precision and repeatability.", visual: "Laying the fiber pattern", detail: "The front Twist module separates from the bundle while the other modules fade. That same tube moves to the center and turns horizontal. Its mount and air pipe disappear. Once the tube has settled, the supporting rod appears together with the winding head. A mechanical fiber guide travels above the tube as its string is highlighted from left to right. The guide and string fade out at the right end, then the guide fades in again on the left." },
  { label: "MY CONTRIBUTION", title: "A New Approach to Soft Robot Manufacturing", text: "I developed a two-stage molding process using Ecoflex 00-50 and resin-printed molds with recessed grooves to precisely embed fiber patterns into silicone.", visual: "Two-stage molding", detail: "From left to right, two nested mold shells leave a gap for the first pour, string is seated in the cast grooves, and the wrapped tube sits inside a larger mold for the second pour." },
];
// The gallery follows the illustrated chapters and has its own scroll snap.
const finalChapter = chapters.length;

export function SoftRobotStory({ backLink }: { backLink: ReactNode }) {
  const scroll = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const goTo = useRef<(index: number) => void>(() => {});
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
    let windingTime = 0;
    let lastWindingFrame: number | null = null;
    let assemblyElapsed = 0;
    let airflowElapsed = 0;
    let lastAirflowFrame: number | null = null;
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
      const inAirflowRange = stage > 0 && stage < 1.36;
      const hasAirflow = inAirflowRange && !reduceMotion.matches && !document.hidden;
      if (hasAirflow) {
        if (lastAirflowFrame !== null) airflowElapsed += Math.min(now - lastAirflowFrame, 50) / 1000;
        lastAirflowFrame = now;
      } else {
        lastAirflowFrame = null;
        if (!inAirflowRange) airflowElapsed = 0;
      }
      const airflow = inAirflowRange ? {
        elapsed: airflowElapsed,
        opacity: ease(stage / 0.12) * (1 - ease((stage - 1) / 0.36)),
      } : undefined;
      if (atAssembly) {
        if (lastAssemblyFrame !== null) assemblyElapsed += (now - lastAssemblyFrame) / 1000;
        lastAssemblyFrame = now;
      } else lastAssemblyFrame = null;
      if (stage < 2.9) assemblyElapsed = 0;
      const assemblyTime = reduceMotion.matches ? 3.75 : assemblyElapsed;
      const atWinding = stage >= 4 && stage < 4.5;
      // Clear the completed run only after returning well into section 04.
      if (stage <= 3.25 && target * finalChapter <= 3.25) windingTime = 0;
      const playingWinding = atWinding && !reduceMotion.matches && !document.hidden && windingTime < manufacturingEndTime;
      if (playingWinding && lastWindingFrame !== null) {
        windingTime = Math.min(manufacturingEndTime, windingTime + (now - lastWindingFrame) / 1000);
      }
      lastWindingFrame = playingWinding ? now : null;
      const windingFrame = reduceMotion.matches && atWinding ? manufacturingEndTime : windingTime;
      if (stage < 5) drawSoftRobot(context!, width, height, Math.min(stage, 4) / 4, introTime, windingFrame, assemblyTime, { showCaption: false }, airflow);
      else context!.clearRect(0, 0, width, height);
      container!.parentElement?.style.setProperty("--molding-progress", String(ease((stage - 4.4) / 0.6) * (1 - ease(stage - 5))));
      container!.parentElement?.style.setProperty("--molding-canvas-opacity", String(1 - ease((stage - 4) / 0.4)));
      // Three views of the shared two-screen Engineer gradient:
      // Hold the middle view until the scroll into the final section.
      const backgroundView = 0.5 * ease(stage) + 0.5 * ease(stage - (finalChapter - 1));
      container!.parentElement?.style.setProperty("--robot-background-y", `${-backgroundView * container!.clientHeight}px`);
      const next = Math.min(finalChapter, Math.round(displayed * finalChapter));
      if (currentChapter.current !== next) { currentChapter.current = next; setChapter(next); }
      if (displayed !== target || ((stage < 0.24 || hasAirflow || atAssembly || (playingWinding && windingTime < manufacturingEndTime)) && !reduceMotion.matches && !document.hidden)) frame = requestAnimationFrame(render);
    }
    function requestRender() { if (!frame) frame = requestAnimationFrame(render); }
    function anchorsFor(host: HTMLDivElement) {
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
      return anchors;
    }
    // A tick scrolls to its section's snap point; the scroll drives the rest.
    goTo.current = (index: number) => {
      const top = anchorsFor(container)[index];
      if (top !== undefined) container.scrollTo({ top, behavior: reduceMotion.matches ? "auto" : "smooth" });
    };
    function onScroll() {
      const host = container!;
      const anchors = anchorsFor(host);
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
      drawSoftRobot(context!, width, height, Math.min(displayed * finalChapter, 4) / 4, introStarted === null ? 0 : (performance.now() - introStarted) / 1000, windingTime, 0, { showCaption: false });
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

  const hideLegend = chapter >= 4;

  return (
    <div className="project-detail-scroll" ref={scroll}>
      {backLink}
      <div className="robot-legend-overlay" data-hidden={hideLegend} aria-hidden={hideLegend}>
        <div className="robot-legend" role="group" aria-label="Model colors">
          <span className="robot-key-body">Silicone Body</span>
          <span className="robot-key-wrap">Reinforcing Fibers</span>
          <span className="robot-key-backbone">Backbone Fibers</span>
        </div>
      </div>
      <span className="robot-stage-top">GAZZOLA LAB · UIUC</span>
      <span className="robot-stage-count" aria-hidden="true">0{chapter + 1} / 0{finalChapter + 1}</span>
      <div className="soft-robot-story">
        <div className="robot-story-text">
          {chapters.map((item, index) => (
            <section className="robot-chapter" key={item.label} aria-labelledby={`robot-chapter-${index}`}>
              <p className="robot-chapter-index"><span>0{index + 1}</span> / {item.label}</p>
              {index === 0 ? <h1 id={`robot-chapter-${index}`}>{item.title}</h1> : <h2 id={`robot-chapter-${index}`}>{item.title}</h2>}
              <p className="robot-chapter-body">{item.text}</p>
              {index === 0 && <p className="robot-scroll-cue"><span aria-hidden="true">↓</span> Scroll to explore</p>}
              {index === 5 && (
                <dl className="robot-contribution-highlights">
                  <div><dt>Faster</dt><dd>Reduced fabrication time</dd></div>
                  <div><dt>More Precise</dt><dd>CAD-defined fiber placement</dd></div>
                  <div><dt>More Flexible</dt><dd>Custom reinforcement geometries</dd></div>
                </dl>
              )}
            </section>
          ))}
        </div>
        <aside className="robot-visual-stage" data-gallery={!activeChapter} aria-hidden={!activeChapter} aria-label="Scroll-driven actuator illustration">
          <div className="robot-stage-grid" aria-hidden="true" />
          <MoldingDiagram active={chapter === 5} />
          <canvas ref={canvas} aria-hidden={chapter >= 5} className="robot-canvas" role="img" aria-label={activeChapter && `Three-dimensional actuator illustration: ${activeChapter.visual}. ${activeChapter.detail}`} />
        </aside>
      </div>
      <nav className="story-steps robot-steps" aria-label="Sections">
        {[...chapters.map(item => item.label), "PROTOTYPING"].map((label, index) => (
          <button key={label} type="button" className="story-step" aria-current={index === chapter ? "step" : undefined}
            aria-label={`Section ${index + 1}: ${label.toLowerCase()}`} onClick={() => goTo.current(index)}>
            <span className="story-step-mark" aria-hidden="true" />
          </button>
        ))}
      </nav>
      <ProjectMediaGallery active={chapter === finalChapter} />
    </div>
  );
}
