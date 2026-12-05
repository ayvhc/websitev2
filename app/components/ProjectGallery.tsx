"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, type MotionStyle } from "motion/react";
import "./project-gallery.css";

const WORLD = { width: 2600, height: 2100 };
const MAX_PAN_SPEED = 450;
const projects = [
  { x: 1045, y: 930 }, { x: 1555, y: 937.5 },
  { x: 1060, y: 1162.5 }, { x: 1540, y: 1170 },
  { x: 670, y: 1050 }, { x: 1930, y: 1050 },
  { x: 1300, y: 652.5 }, { x: 1300, y: 1447.5 },
  { x: 662.5, y: 637.5 }, { x: 1937.5, y: 660 },
  { x: 325, y: 1012.5 }, { x: 2275, y: 1065 },
  { x: 775, y: 1500 }, { x: 1825, y: 1515 },
  { x: 587.5, y: 1837.5 }, { x: 1150, y: 1837.5 },
  { x: 1675, y: 1815 }, { x: 2237.5, y: 1770 },
  { x: 325, y: 412.5 }, { x: 2215, y: 390 },
];
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

// The central third is still; speed gently ramps up toward each edge.
function edgeSpeed(position: number) {
  const distance = position * 2 - 1;
  const strength = Math.max(0, (Math.abs(distance) - 0.35) / 0.65);
  return Math.sign(distance) * Math.min(1, strength) ** 1.7 * MAX_PAN_SPEED;
}

export function ProjectGallery({ active }: { active: boolean }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1280, height: 552 });
  const reducedMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const target = useRef({ x: 0, y: 0 });
  const velocity = useRef({ x: 0, y: 0 });
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const scale = size.width < 760 ? 0.52 : Math.min(1, size.width / 1280);
  const worldWidth = WORLD.width * scale;
  const worldHeight = WORLD.height * scale;
  const placedProjects = projects.map((project, index) => size.width < 760 && index < 4
    ? { ...project, x: WORLD.width / 2 + (project.x - WORLD.width / 2) * 0.6 }
    : project);
  const limitX = Math.max(0, (worldWidth - size.width) / 2);
  const limitY = Math.max(0, (worldHeight - size.height) / 2);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    target.current = { x: 0, y: 0 };
    velocity.current = { x: 0, y: 0 };
    x.set(clamp(x.get(), limitX));
    y.set(clamp(y.get(), limitY));
  }, [active, limitX, limitY, x, y]);

  useAnimationFrame((_, delta) => {
    if (!active || reducedMotion || drag.current || hovered !== null || document.hidden) return;
    const dt = Math.min(delta, 40);
    const blend = 1 - Math.exp(-dt / 180);
    velocity.current.x += (target.current.x - velocity.current.x) * blend;
    velocity.current.y += (target.current.y - velocity.current.y) * blend;
    const speed = Math.hypot(velocity.current.x, velocity.current.y);
    const cap = speed > MAX_PAN_SPEED ? MAX_PAN_SPEED / speed : 1;
    x.set(clamp(x.get() - velocity.current.x * cap * dt / 1000, limitX));
    y.set(clamp(y.get() - velocity.current.y * cap * dt / 1000, limitY));
  });

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === event.pointerId) {
      x.set(clamp(x.get() + event.clientX - drag.current.x, limitX));
      y.set(clamp(y.get() + event.clientY - drag.current.y, limitY));
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      return;
    }
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    target.current = {
      x: edgeSpeed((event.clientX - bounds.left) / bounds.width),
      y: edgeSpeed((event.clientY - bounds.top) / bounds.height),
    };
  }

  function stopPointer() {
    target.current = { x: 0, y: 0 };
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    stopPointer();
  }

  return (
    <section
      className={`blueprint-gallery ${active ? "is-active" : ""}`}
      aria-label="Project blueprint map"
      aria-hidden={!active}
      inert={!active}
    >
      <div
        className="blueprint-pan-viewport"
        ref={viewport}
        tabIndex={0}
        role="region"
        aria-label="Explore projects. Move the mouse toward an edge to pan, drag on touch screens, or use the arrow keys. Home recenters the map."
        onPointerMove={movePointer}
        onPointerLeave={stopPointer}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse") return;
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          velocity.current = { x: 0, y: 0 };
          stopPointer();
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => { drag.current = null; stopPointer(); }}
        onKeyDown={(event) => {
          const steps: Record<string, [number, number]> = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] };
          if (event.key !== "Home" && !steps[event.key]) return;
          velocity.current = { x: 0, y: 0 };
          if (event.key === "Home") { event.preventDefault(); x.set(0); y.set(0); stopPointer(); }
          else if (steps[event.key]) {
            event.preventDefault();
            const [dx, dy] = steps[event.key];
            x.set(clamp(x.get() + dx, limitX));
            y.set(clamp(y.get() + dy, limitY));
            stopPointer();
          }
        }}
      >
      <motion.div className="blueprint-map" style={{ x, y, width: worldWidth, height: worldHeight, marginLeft: -worldWidth / 2, marginTop: -worldHeight / 2, "--folder-width": `${Math.max(130, 210 * scale)}px`, "--hub-width": `${Math.max(44, 72 * scale)}px` } as MotionStyle}>
        <div className="blueprint-grid" aria-hidden="true" />
        <svg className="blueprint-guides" viewBox={`0 0 ${WORLD.width} ${WORLD.height}`} preserveAspectRatio="none" aria-hidden="true">
          <g className="blueprint-registration">
            <path d={`M0 20H20V0 M${WORLD.width - 20} 0V20H${WORLD.width} M0 ${WORLD.height - 20}H20V${WORLD.height} M${WORLD.width - 20} ${WORLD.height}V${WORLD.height - 20}H${WORLD.width}`} />
            <path d={`M0 ${WORLD.height / 2}H14 M${WORLD.width - 14} ${WORLD.height / 2}H${WORLD.width} M${WORLD.width / 2} 0V14 M${WORLD.width / 2} ${WORLD.height - 14}V${WORLD.height}`} />
          </g>
          {placedProjects.map((project, index) => (
            <path key={index} d={`M${WORLD.width / 2} ${WORLD.height / 2}H${project.x}V${project.y}`} className={`blueprint-link ${hovered === index ? "is-highlighted" : ""}`} />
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
            className={`blueprint-folder blueprint-folder-${index + 1}`}
            key={index}
            type="button"
            aria-label={`Project ${index + 1} folder`}
            style={{ "--folder-x": `${project.x * scale}px`, "--folder-y": `${project.y * scale}px`, "--folder-delay": `${Math.min(index, 3) * 90}ms` } as CSSProperties}
            onMouseEnter={() => {
              setHovered(index);
              velocity.current = { x: 0, y: 0 };
              stopPointer();
            }}
            onMouseLeave={() => setHovered(null)}
            onFocus={(event) => {
              setHovered(index);
              if (event.currentTarget.matches(":focus-visible")) {
                x.set(clamp((WORLD.width / 2 - project.x) * scale, limitX));
                y.set(clamp((WORLD.height / 2 - project.y) * scale, limitY));
                stopPointer();
              }
            }}
            onBlur={() => setHovered(null)}
          >
            <svg className="blueprint-folder-drawing" viewBox="0 0 300 240" aria-hidden="true">
              <path className="blueprint-folder-construction" d="M0 36H300 M14 0V240 M286 0V240 M0 222H300" />
              <path className="blueprint-folder-back" d="M14 210V15H100L119 33H286V210Z" />
              <path className="blueprint-folder-face" d="M14 46H105L119 33H286V222H14Z" pathLength="100" />
              <path className="blueprint-folder-inset" d="M23 58V213H277V45H130" />
              <path className="blueprint-folder-fold" d="M14 46H105L119 33H286" />
              <path className="blueprint-folder-preview-guides" d="M34 85V67H52 M248 67H266V85 M34 149V167H52 M248 167H266V149" />
              <path className="blueprint-folder-title-rule" d="M23 181H277" />
              <path className="blueprint-folder-detail" d="M31 25H76 M31 29H52 M251 201H266 M266 191V201" />
              <path className="blueprint-folder-corners" d="M4 60V36H28 M272 232H296V208" />
            </svg>
            <span className="blueprint-folder-title">Project {String(index + 1).padStart(2, "0")}</span>
          </button>
        ))}
      </motion.div>
      </div>
    </section>
  );
}
