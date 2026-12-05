"use client";

import { useState, type CSSProperties } from "react";
import "./project-gallery.css";

const projects = [
  { x: 18, y: 17, path: "M410 310V110H180" },
  { x: 80, y: 32, path: "M410 310H580V208H800" },
  { x: 20, y: 79, path: "M410 310V514H200" },
  { x: 75, y: 71, path: "M410 310H590V462H750" },
];

export function ProjectGallery({ active }: { active: boolean }) {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <section
      className={`blueprint-gallery ${active ? "is-active" : ""}`}
      aria-label="Project blueprint map"
      aria-hidden={!active}
      inert={!active}
    >
      <div className="blueprint-grid" aria-hidden="true" />
      <div className="blueprint-map">
        <svg className="blueprint-guides" viewBox="0 0 1000 650" preserveAspectRatio="none" aria-hidden="true">
          <g className="blueprint-registration">
            <path d="M0 20H20V0 M980 0V20H1000 M0 630H20V650 M980 650V630H1000" />
            <path d="M0 325H14 M986 325H1000 M500 0V14 M500 636V650" />
          </g>
          {projects.map((project, index) => (
            <path key={index} d={project.path} className={`blueprint-link ${hovered === index ? "is-highlighted" : ""}`} />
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

        {projects.map((project, index) => (
          <button
            className={`blueprint-folder blueprint-folder-${index + 1}`}
            key={index}
            type="button"
            aria-label={`Project ${index + 1} folder`}
            style={{ "--folder-x": `${project.x}%`, "--folder-y": `${project.y}%`, "--folder-delay": `${index * 90}ms` } as CSSProperties}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(index)}
            onBlur={() => setHovered(null)}
          >
            <svg className="blueprint-folder-drawing" viewBox="0 0 260 180" aria-hidden="true">
              <path className="blueprint-folder-construction" d="M5 33H255 M18 0V180 M242 0V180 M0 164H260" />
              <path className="blueprint-folder-back" d="M18 154V16H89L105 30H242V154Z" />
              <path className="blueprint-folder-face" d="M18 42H92L105 31H242V164H18Z" pathLength="100" />
              <path className="blueprint-folder-inset" d="M26 54V156H234V43H114" />
              <path className="blueprint-folder-fold" d="M18 42H92L105 31H242" />
              <path className="blueprint-folder-detail" d="M34 25H70 M34 29H53 M213 149H226 M226 137V149" />
              <path className="blueprint-folder-corners" d="M8 56V32H32 M228 174H252V150" />
            </svg>
          </button>
        ))}
      </div>
    </section>
  );
}
