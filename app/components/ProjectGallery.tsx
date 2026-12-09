"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, type MotionStyle } from "motion/react";
import "./project-gallery.css";
import { useRouter } from "next/navigation";
import { useProjectNavigation } from "./ProjectTransition";
import { ProjectFolderPreview } from "./ProjectFolderPreview";

const WORLD = { width: 1800, height: 1500 };
const projects = [
  { id: 1, x: 660, y: 610, title: "Soft Robotics" },
  { id: 2, x: 1140, y: 620, title: "Project 02" },
  { id: 3, x: 670, y: 890, title: "Coming soon..." },
  { id: 4, x: 1130, y: 900, title: "Project 04" },
  { id: 5, x: 280, y: 760, title: "Coming soon..." },
  { id: 7, x: 900, y: 300, title: "Coming soon..." },
  { id: 8, x: 900, y: 1210, title: "Coming soon..." },
  { id: 10, x: 1490, y: 1200, title: "Coming soon..." },
];
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

export function ProjectGallery({ active, enabled }: { active: boolean; enabled: boolean }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const router = useRouter();
  const { openProject, mapPosition } = useProjectNavigation();

  useEffect(() => {
    router.prefetch("/engineer/projects/project-1");
  }, [router]);
  const viewport = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1280, height: 552 });
  const reducedMotion = useReducedMotion();
  const x = useMotionValue(mapPosition.current?.x ?? 0);
  const y = useMotionValue(mapPosition.current?.y ?? 0);
  const smoothX = useSpring(x, { stiffness: 500, damping: 45, mass: 0.35 });
  const smoothY = useSpring(y, { stiffness: 500, damping: 45, mass: 0.35 });
  const drag = useRef<{ id: number; startX: number; startY: number; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const scale = size.width < 760 ? 0.52 : Math.min(1, size.width / 1280);
  const worldWidth = WORLD.width * scale;
  const worldHeight = WORLD.height * scale;
  const placedProjects = projects.map((project) => size.width < 760 && project.id <= 4
    ? { ...project, x: WORLD.width / 2 + (project.x - WORLD.width / 2) * 0.6 }
    : project);
  const limitX = Math.max(0, (worldWidth - size.width) / 2);
  const limitY = Math.max(0, (worldHeight - size.height) / 2);

  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    setSize({ width: element.clientWidth, height: element.clientHeight });
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!active && window.location.hash !== "#projects") {
      x.set(0);
      y.set(0);
      drag.current = null;
    } else {
      x.set(clamp(x.get(), limitX));
      y.set(clamp(y.get(), limitY));
    }
  }, [active, limitX, limitY, x, y]);

  useEffect(() => {
    const element = viewport.current;
    if (!element || !enabled) return;
    function handleWheel(event: WheelEvent) {
      if (event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? size.height : 1;
      const dx = event.shiftKey && event.deltaX === 0 ? event.deltaY : event.deltaX;
      const dy = event.shiftKey && event.deltaX === 0 ? 0 : event.deltaY;
      x.set(clamp(x.get() - dx * unit, limitX));
      y.set(clamp(y.get() - dy * unit, limitY));
    }
    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, [enabled, limitX, limitY, size.height, x, y]);

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    if (event.buttons === 0) { endDrag(event); return; }
    if (!gesture.moved) {
      if (Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) < 6) return;
      gesture.moved = true;
      suppressClick.current = true;
      setIsDragging(true);
      setHovered(null);
      // Capture only once a drag is intentional so ordinary folder clicks still work.
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    x.set(clamp(x.get() + event.clientX - gesture.x, limitX));
    y.set(clamp(y.get() + event.clientY - gesture.y, limitY));
    gesture.x = event.clientX;
    gesture.y = event.clientY;
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return (
    <section
      className={`blueprint-gallery ${active ? "is-active" : ""}`}
      aria-label="Project blueprint map"
      aria-hidden={!active}
      inert={!active}
      data-map-locked={enabled}
      data-dragging={isDragging}
    >
      <div
        className="blueprint-pan-viewport"
        ref={viewport}
        tabIndex={0}
        role="region"
        aria-label="Explore projects with two-finger scrolling, click-and-drag, touch dragging, or arrow keys. Use the dock Home button to return to the introduction."
        onPointerMove={movePointer}
        onPointerDown={(event) => {
          if (!enabled || !event.isPrimary || event.button !== 0) return;
          suppressClick.current = false;
          drag.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, moved: false };
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (suppressClick.current && event.detail > 0) {
            event.preventDefault();
            event.stopPropagation();
            suppressClick.current = false;
          }
        }}
        onKeyDown={(event) => {
          const steps: Record<string, [number, number]> = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] };
          if (event.key !== "Home" && !steps[event.key]) return;
          if (event.key === "Home") { event.preventDefault(); x.set(0); y.set(0); }
          else if (steps[event.key]) {
            event.preventDefault();
            const [dx, dy] = steps[event.key];
            x.set(clamp(x.get() + dx, limitX));
            y.set(clamp(y.get() + dy, limitY));
          }
        }}
      >
      <motion.div className="blueprint-map" style={{ x: reducedMotion ? x : smoothX, y: reducedMotion ? y : smoothY, width: worldWidth, height: worldHeight, marginLeft: -worldWidth / 2, marginTop: -worldHeight / 2, "--folder-width": `${Math.max(130, 210 * scale)}px`, "--hub-width": `${Math.max(44, 72 * scale)}px` } as MotionStyle}>
        <div className="blueprint-grid" aria-hidden="true" />
        <svg className="blueprint-guides" viewBox={`0 0 ${WORLD.width} ${WORLD.height}`} preserveAspectRatio="none" aria-hidden="true">
          <g className="blueprint-registration">
            <path d={`M0 20H20V0 M${WORLD.width - 20} 0V20H${WORLD.width} M0 ${WORLD.height - 20}H20V${WORLD.height} M${WORLD.width - 20} ${WORLD.height}V${WORLD.height - 20}H${WORLD.width}`} />
            <path d={`M0 ${WORLD.height / 2}H14 M${WORLD.width - 14} ${WORLD.height / 2}H${WORLD.width} M${WORLD.width / 2} 0V14 M${WORLD.width / 2} ${WORLD.height - 14}V${WORLD.height}`} />
          </g>
          {placedProjects.map((project, index) => (
            <path key={project.id} d={`M${WORLD.width / 2} ${WORLD.height / 2}H${project.x}V${project.y}`} className={`blueprint-link ${hovered === index ? "is-highlighted" : ""}`} />
          ))}
        </svg>

        <div className={`blueprint-origin ${hovered !== null ? "is-engaged" : ""}`} aria-hidden="true">
          <svg viewBox="0 0 80 80">
            <circle className="blueprint-origin-outline" cx="40" cy="40" r="27" />
            <circle className="blueprint-origin-guide" cx="40" cy="40" r="32" />
            <path d="M0 40H17 M63 40H80 M40 0V17 M40 63V80" />
            <circle className="blueprint-origin-dot" cx="40" cy="40" r="1.5" />
          </svg>
        </div>

        {placedProjects.map((project, index) => (
          <button
            className={`blueprint-folder blueprint-folder-${project.id}`}
            key={project.id}
            type="button"
            aria-label={`${project.title} folder`}
            onClick={project.id === 1 ? (event) => {
              mapPosition.current = { x: smoothX.get(), y: smoothY.get() };
              openProject("/engineer/projects/project-1", event.currentTarget.getBoundingClientRect());
            } : undefined}
            style={{ "--folder-x": `${project.x * scale}px`, "--folder-y": `${project.y * scale}px`, "--folder-delay": `${Math.min(index, 3) * 90}ms` } as CSSProperties}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
            onFocus={(event) => {
              setHovered(index);
              if (event.currentTarget.matches(":focus-visible")) {
                x.set(clamp((WORLD.width / 2 - project.x) * scale, limitX));
                y.set(clamp((WORLD.height / 2 - project.y) * scale, limitY));
              }
            }}
            onBlur={() => setHovered(null)}
          >
            <svg className="blueprint-folder-drawing" viewBox="0 0 300 240" aria-hidden="true">
              {project.id === 2 ? (
                <>
                  <path className="blueprint-folder-panel-back" d="M14 215V22Q14 15 21 15H94C105 15 109 21 115 27S124 33 133 33H279Q286 33 286 40V215Q286 222 279 222H21Q14 222 14 215Z" />
                  <path className="blueprint-folder-face" d="M14 53Q14 46 21 46H279Q286 46 286 53V215Q286 222 279 222H21Q14 222 14 215Z" pathLength="100" />
                  <path className="blueprint-folder-panel-highlight" d="M21 49H279Q283 49 283 53" />
                  <path className="blueprint-folder-title-rule" d="M14 181H286" />
                </>
              ) : (
                <>
                  <path className="blueprint-folder-back" d="M14 46V15H100L119 33" />
                  <path className="blueprint-folder-face" d="M14 46H105L119 33H286V222H14Z" pathLength="100" />
                  <path className="blueprint-folder-title-rule" d="M14 181H286" />
                  <path className="blueprint-folder-detail" d="M31 26H65" />
                </>
              )}
            </svg>
            {project.id === 1 && <ProjectFolderPreview playing={active && hovered === index} />}
            <span className={`blueprint-folder-title ${project.title === "Coming soon..." ? "blueprint-folder-title--soon" : ""}`}>{project.title}</span>
          </button>
        ))}
      </motion.div>
      </div>
    </section>
  );
}
