"use client";
import { useEffect, useRef } from "react";
import { mount } from "./scene";

const chapters = [
  [
    "AMS · Schematic",
    "Beyond Conventional Printing",
    "In this illustration, the ink cures as it’s deposited, so the bend doesn’t need a support scaffold.",
  ],
  [
    "Free-space DIW",
    "Printing in Free Space",
    "As the nozzle rises, a curing front turns fresh ink into a self-supporting strand.",
  ],
  [
    "Printhead",
    "Active-Reactive Mixing",
    "Separate feeds carry monomer gel and catalyst solution to a central rotating mixer.",
  ],
  [
    "Optical sensing",
    "In-Situ Monitoring",
    "A sensor measures how much LED light passes through the mixed ink just above the nozzle.",
  ],
  [
    "Flow physics",
    "The Mixing Challenge",
    "Preferential flow can leave uneven pockets of catalyst and shift the outlet average away from its target.",
  ],
  [
    "My contribution",
    "Closed-Loop Concentration Control",
    "I built a feedback controller that adjusts the feed ratio using the optical concentration reading.",
  ],
  [
    "Future work",
    "Toward Autonomous Control",
    "Next, I plan to identify how the system responds to feed changes and use that model to tune the controller.",
  ],
];

const gold = "#ffbc49",
  blue = "#78adff";
function Diagrams() {
  return (
    <svg
      viewBox="0 0 600 600"
      role="img"
      aria-label="Schematic of a two-feed printhead with optical feedback"
    >
      <defs>
        <marker
          id="ams-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path d="M0 0L10 5L0 10Z" fill="#92fff3" />
        </marker>
      </defs>
      <g>
        <text x="176" y="563">
          With supports
        </text>
        <text x="412" y="563">
          Free-space DIW
        </text>
      </g>
      <g>
        {["Fresh ink", "Curing front", "Cured strand"].map((s, i) => (
          <g key={s}>
            <path d={`M320 ${240 + i * 39} L390 ${215 + i * 82}h28`} />
            <text x="487" y={221 + i * 82}>
              {s}
            </text>
          </g>
        ))}
      </g>
      <g>
        <text x="84" y="97" fill={gold}>
          Monomer gel
        </text>
        <text x="519" y="97" fill={blue}>
          Catalyst
        </text>
        <path d="M85 114v36l73 36 M515 114v36l-73 36 M313 390l75 72h40" />
        <text x="477" y="469">
          Mixer
        </text>
      </g>
      <g>
        <path d="M196 342L94 393v19 M412 342L506 393v19 M335 300l54-35h44" />
        <text x="94" y="439">
          LED
        </text>
        <text x="506" y="439">
          Sensor
        </text>
        <text x="499" y="270">
          Cuvette
        </text>
        <path className="signal" d="M219 340H386" />
      </g>
      <g>
        <path d="M155 284L300 145 M155 360L300 435" />
        {[145, 435].map((y, j) => (
          <g key={y} transform={`translate(400 ${y})`}>
            <circle r="100" fill="#172538" stroke="#d2e8fb" />
            {j === 0
              ? Array.from({ length: 7 }, (_, i) => (
                  <path
                    key={i}
                    style={{ stroke: i < 4 ? blue : gold, strokeWidth: 6 }}
                    d={`M${-48 + i * 16} -74 Q${-94 + i * 25} 0 ${-48 + i * 16} 74`}
                  />
                ))
              : Array.from({ length: 121 }, (_, i) => {
                  const x = (i % 11) * 15 - 75,
                    y = Math.floor(i / 11) * 15 - 75;
                  return Math.hypot(x, y) < 88 ? (
                    <circle
                      key={i}
                      cx={x}
                      cy={y}
                      r="5"
                      fill={x + Math.sin(i * 13) * 32 > 10 ? gold : blue}
                    />
                  ) : null;
                })}
            <text y="128">{j ? "Local variation" : "Preferential paths"}</text>
          </g>
        ))}
        <text x="400" y="305">
          Illustration
        </text>
        <rect
          x="24"
          y="413"
          width="232"
          height="118"
          rx="13"
          fill="#162537"
          stroke="#89a9bf"
        />
        <path d="M140 368L92 426V462 M47 472H234" />
        <path style={{ stroke: "#ffbc49", strokeWidth: 4 }} d="M184 458V486" />
        <circle cx="92" cy="472" r="7" fill="#92fff3" />
        <text x="202" y="449" fill="#ffbc49">
          Target
        </text>
        <text x="100" y="512">
          Outlet mean
        </text>
      </g>
      <g>
        <path className="signal" d="M260 411H477V326" />
        <path className="signal" d="M477 240V128H124V183" />
        <path className="signal" d="M295 128V183" />
        <path className="signal" d="M552 215H569V280H542" />
        <rect
          x="408"
          y="240"
          width="134"
          height="86"
          rx="14"
          fill="#12354a"
          stroke="#92fff3"
        />
        <text x="475" y="290">
          Controller
        </text>
        <text x="517" y="220">
          Target
        </text>

        <text x="391" y="442">
          Measured mean
        </text>
        <text x="425" y="104">
          Feed ratio
        </text>
      </g>
      <g>
        <text x="300" y="560">
          Identify response → Tune controller
        </text>
      </g>
    </svg>
  );
}
export default function Story() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => mount(root.current!), []);
  return (
    <div className="project-detail-scroll ams" ref={root}>
      <div className="soft-robot-story">
        <div className="robot-story-text">
          {chapters.map(([label, title, body], i) => (
            <section className="robot-chapter" key={title}>
              <p className="robot-chapter-index">
                <span>0{i + 1}</span> / {label.toUpperCase()}
              </p>
              {i ? <h2>{title}</h2> : <h1>{title}</h1>}
              <p className="robot-chapter-body">{body}</p>
              {!i && <p className="robot-scroll-cue">↓ Scroll to explore</p>}
            </section>
          ))}
        </div>
        <div className="robot-visual-stage">
          <div className="robot-stage-grid" />
          <video
            className="ams-cure"
            src="/ams-cure.mp4"
            preload="auto"
            muted
            playsInline
            aria-label="Printhead depositing a curved blue strand with an orange curing front"
          />
          <div className="ams-view">
            <canvas />
            <Diagrams />
          </div>
        </div>
      </div>
    </div>
  );
}
