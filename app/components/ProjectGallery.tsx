"use client";

import { useState, type CSSProperties } from "react";
import "./project-gallery.css";

const projects = [
  { x: 19, y: 21, path: "M410 310V136H190" },
  { x: 79, y: 26, path: "M410 310H580V169H790" },
  { x: 21, y: 76, path: "M410 310V494H210" },
  { x: 76, y: 75, path: "M410 310H590V488H760" },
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
      </div>
    </section>
  );
}
