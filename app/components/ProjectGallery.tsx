"use client";

import { useId, useState, type CSSProperties } from "react";
import "./project-gallery.css";

const projects = [
  { x: 20, y: 19, path: "M500 325 L405 325 Q385 325 371 307 L240 151 Q226 134 200 124" },
  { x: 80, y: 26, path: "M500 325 L578 325 Q598 325 613 310 L742 190 Q757 175 800 169" },
  { x: 29, y: 67, path: "M500 325 L425 325 Q408 325 394 339 L330 411 Q315 429 290 436" },
  { x: 76, y: 82, path: "M500 325 L553 325 Q575 325 587 343 L709 509 Q724 529 760 533" },
];

export function ProjectGallery({ active }: { active: boolean }) {
  const id = useId().replace(/:/g, "");
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <section className={`project-gallery ${active ? "is-active" : ""}`} aria-label="Project gallery" aria-hidden={!active} inert={!active}>
      <div className="project-gallery-atmosphere" aria-hidden="true" />
      <div className="project-network" data-engaged={hovered !== null}>
        <svg className="project-network-circuits" viewBox="0 0 1000 650" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-circuit`} x1="0" y1="1" x2="1" y2="0">
              <stop stopColor="#4083b5" stopOpacity="0.15" />
              <stop offset="0.5" stopColor="#84e8f4" stopOpacity="0.7" />
              <stop offset="1" stopColor="#4083b5" stopOpacity="0.25" />
            </linearGradient>
            <radialGradient id={`${id}-packet`}>
              <stop stopColor="#ddfcff" />
              <stop offset="0.3" stopColor="#7ce8f4" stopOpacity="0.8" />
              <stop offset="1" stopColor="#55c8ee" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g className="project-network-orbits">
            <ellipse cx="500" cy="325" rx="315" ry="220" />
            <ellipse cx="500" cy="325" rx="335" ry="235" strokeDasharray="2 18" />
            <path d="M500 35V65 M500 585V615 M80 325H115 M885 325H920" />
          </g>
          {projects.map((project, index) => (
            <g key={index} className={`project-circuit ${hovered === index ? "is-highlighted" : ""}`}>
              <path className="project-circuit-shadow" d={project.path} />
              <path className="project-circuit-track" d={project.path} stroke={`url(#${id}-circuit)`} />
              <path className="project-circuit-signal" d={project.path} pathLength="100" />
              <circle className="project-signal-packet" r="9" fill={`url(#${id}-packet)`}>
                <animateMotion dur={`${4 + index * 0.65}s`} begin={`${index * -1.2}s`} repeatCount="indefinite" path={project.path} />
              </circle>
              <circle cx={project.x * 10} cy={project.y * 6.5} r="3" className="project-circuit-terminal" />
            </g>
          ))}
        </svg>

        <div className="project-network-hub" aria-hidden="true">
          <span className="project-hub-orbit" />
          <span className="project-hub-segments" />
          <span className="project-hub-core" />
          <span className="project-hub-reticle" />
        </div>

        {projects.map((project, index) => (
          <button
            className={`project-bubble project-bubble-${index + 1}`}
            key={index}
            type="button"
            aria-label={`Project ${index + 1} preview`}
            style={{ "--node-x": `${project.x}%`, "--node-y": `${project.y}%`, "--node-delay": `${index * 0.12}s` } as CSSProperties}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(index)}
            onBlur={() => setHovered(null)}
          >
            <span className="project-bubble-halo" aria-hidden="true" />
            <span className="project-bubble-surface" aria-hidden="true" />
            <svg className="project-bubble-rings" viewBox="0 0 260 180" aria-hidden="true">
              <ellipse className="project-ring-outer" cx="130" cy="90" rx="125" ry="85" />
              <ellipse className="project-ring-ticks" cx="130" cy="90" rx="120" ry="80" pathLength="120" />
              <ellipse className="project-ring-inner" cx="130" cy="90" rx="112" ry="72" />
              <ellipse className="project-ring-accent" cx="130" cy="90" rx="125" ry="85" pathLength="100" />
              <path className="project-ring-brackets" d="M7 75V64L17 51 M243 129L253 116V105 M110 5H126 M134 175H150" />
            </svg>
            <span className="project-bubble-glint" aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  );
}
