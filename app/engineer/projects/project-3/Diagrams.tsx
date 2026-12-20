"use client";

import { useEffect, useRef } from "react";

export function Diagrams() {
  return <>
    <span className="ams-wipe-edge" aria-hidden="true" />
    <svg className="ams-notes" viewBox="0 0 800 450" aria-hidden="true">
      {/* Hairline leaders drawn from each label toward the part they name.
          Labels share one left edge and sit centred on their line. Only the
          upper ADJUST arm lands on a part (the yellow syringe); the other
          dots stop just clear of what they point at. */}
      <path pathLength="1" d="M588 384H447" className="ams-sense" />
      <circle cx="447" cy="384" r="3" className="ams-measured" />
      <text x="600" y="384" className="ams-mark"><tspan className="ams-step">01 /</tspan> MEASURE</text>
      <path pathLength="1" d="M588 224H520" className="ams-trunk" />
      <g className="ams-branches">
        <path pathLength="1" d="M520 224V216H386" />
        <path pathLength="1" d="M520 224V232H461" />
      </g>
      <g className="ams-tips">
        <circle cx="386" cy="216" r="3" />
        <circle cx="461" cy="232" r="3" />
      </g>
      <text x="600" y="224" className="ams-adjust"><tspan className="ams-step">02 /</tspan> ADJUST</text>
    </svg>
    <AutoTuneChart />
  </>;
}


/* ---------------------------------------------------------------------------
   Slide 6: an illustrative, looping auto-tuning sequence. For each target the
   response draws in as an overshooting, untuned curve; as Kp and Ki count to
   their new values it damps into the tuned response and settles inside a
   ±10 ppm band. Gains and curves are made up to read well.
--------------------------------------------------------------------------- */

const RUNS = [
  { target: 100, kp: 0.84, ki: 0.12 },
  { target: 200, kp: 0.62, ki: 0.18 },
  { target: 400, kp: 0.41, ki: 0.27 },
  { target: 300, kp: 0.53, ki: 0.22 },
];

// One run, in seconds: the target rolls, the untuned (overshooting) response
// draws in, the gains tune and the line damps into the tuned response, then
// the settled state holds.
const T_INTRO = 0.5, T_DRAW = 1.4, T_TUNE = 1.4, T_HOLD = 1.3;
const RUN_LENGTH = T_INTRO + T_DRAW + T_TUNE + T_HOLD;

// Layout in the 800 × 450 viewBox: one 56-unit margin on every side.
const LEFT = 56, RIGHT = 744;
const X0 = 96, X1 = RIGHT, Y_TOP = 168, Y_BOTTOM = 394, PPM_MAX = 500;
const STEP_AT = 0.06, DELAY = 0.08, SAMPLES = 160;
const yOf = (ppm: number) => Y_BOTTOM - (ppm / PPM_MAX) * (Y_BOTTOM - Y_TOP);
const xOf = (u: number) => X0 + u * (X1 - X0);

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };

// tuned = 0 is the untuned, ringing response; tuned = 1 is critically damped.
function response(from: number, to: number, u: number, tuned: number) {
  const t = u - STEP_AT - DELAY;
  if (t <= 0) return from;
  const tau = 0.07;
  const settled = 1 - (1 + t / tau) * Math.exp(-t / tau);
  const zeta = 0.3, wn = 26, wd = wn * Math.sqrt(1 - zeta * zeta);
  const ringing = 1 - Math.exp(-zeta * wn * t) * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t));
  return from + (to - from) * (ringing + (settled - ringing) * tuned);
}

function curve(from: number, to: number, upTo: number, tuned: number) {
  const n = Math.max(1, Math.round(SAMPLES * clamp01(upTo)));
  let d = "";
  for (let i = 0; i <= n; i++) {
    const u = i / SAMPLES;
    d += `${i ? "L" : "M"}${xOf(u).toFixed(1)} ${yOf(response(from, to, u, tuned)).toFixed(1)}`;
  }
  return d;
}

// Grey dashed while untuned, solid teal once tuned.
const UNTUNED = [154, 166, 177], TUNED = [11, 127, 143];
const mix = (k: number) => `rgb(${UNTUNED.map((c, i) => Math.round(c + (TUNED[i] - c) * k)).join(",")})`;

function AutoTuneChart() {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const root = svg.current;
    const frame = root?.closest<HTMLElement>(".ams-frames");
    if (!root || !frame) return;
    const $ = <T extends Element>(name: string) => root.querySelector<T>(`[data-el="${name}"]`)!;
    const el = {
      target: $<SVGTSpanElement>("target"),
      kp: $<SVGTextElement>("kp"), ki: $<SVGTextElement>("ki"),
      targetLine: $<SVGPathElement>("targetLine"), band: $<SVGRectElement>("band"),
      tuned: $<SVGPathElement>("tuned"), dot: $<SVGCircleElement>("dot"),
      settled: $<SVGTextElement>("settled"),
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    function render(time: number) {
      const index = Math.floor(time / RUN_LENGTH) % RUNS.length;
      const run = RUNS[index];
      const prev = RUNS[(index + RUNS.length - 1) % RUNS.length];
      let t = time % RUN_LENGTH;
      const intro = smooth(t / T_INTRO); t -= T_INTRO;
      const draw = clamp01(t / T_DRAW); t -= T_DRAW;
      const tune = smooth(t / T_TUNE); t -= T_TUNE;
      const hold = smooth(t / 0.5);

      el.target.textContent = String(Math.round(prev.target + (run.target - prev.target) * intro));
      el.kp.textContent = (prev.kp + (run.kp - prev.kp) * tune).toFixed(2);
      el.ki.textContent = (prev.ki + (run.ki - prev.ki) * tune).toFixed(2);

      el.targetLine.setAttribute("d", `M${X0} ${yOf(run.target).toFixed(1)}H${X1}`);
      el.targetLine.style.opacity = String(intro);
      el.band.setAttribute("y", String(yOf(run.target + 10)));
      el.band.setAttribute("height", String(yOf(run.target - 10) - yOf(run.target + 10)));
      el.band.style.opacity = String(hold);

      const colour = mix(tune);
      el.tuned.setAttribute("d", curve(prev.target, run.target, draw, tune));
      el.tuned.style.opacity = String(draw > 0 ? 1 : 0);
      el.tuned.style.stroke = colour;
      el.tuned.style.strokeWidth = String(1.4 + 0.8 * tune);
      el.tuned.style.strokeDasharray = `4 ${(4 * (1 - tune)).toFixed(2)}`;
      el.dot.setAttribute("cx", xOf(draw).toFixed(1));
      el.dot.setAttribute("cy", yOf(response(prev.target, run.target, draw, tune)).toFixed(1));
      el.dot.style.opacity = String(draw > 0 ? 1 : 0);
      el.dot.style.fill = colour;
      el.settled.setAttribute("y", String(yOf(run.target) + (run.target > prev.target ? -16 : 26)));
      el.settled.style.opacity = String(hold);
    }

    // Run 01 opens already on its own target; later runs roll to theirs.
    const opening = (index: number) => index * RUN_LENGTH + T_INTRO;
    const still = RUN_LENGTH * 2 - 0.01;
    let raf = 0, last = 0, clock = opening(0);
    const tick = (now: number) => {
      if (last) clock += Math.min(0.1, (now - last) / 1000);
      last = now;
      render(clock);
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      const playing = frame.dataset.diagram === "chart" && !frame.hasAttribute("data-moving") && !reduced.matches;
      if (playing && !raf) { last = 0; raf = requestAnimationFrame(tick); }
      if (!playing && raf) { cancelAnimationFrame(raf); raf = 0; }
      // Off the slide, rewind so the visitor always starts with the first target.
      if (!playing && frame.dataset.diagram !== "chart") { clock = opening(0); render(reduced.matches ? still : clock); }
    };
    render(reduced.matches ? still : clock);
    const observer = new MutationObserver(sync);
    observer.observe(frame, { attributes: true, attributeFilter: ["data-diagram", "data-moving"] });
    reduced.addEventListener("change", sync);
    sync();
    return () => { cancelAnimationFrame(raf); observer.disconnect(); reduced.removeEventListener("change", sync); };
  }, []);

  const grid = [100, 200, 300, 400];
  return (
    <svg ref={svg} className="ams-chart" viewBox="0 0 800 450" aria-hidden="true">
      <text x={LEFT} y="64" className="ams-chart-eyebrow">TARGET</text>
      <text x={LEFT} y="108" className="ams-chart-figure"><tspan data-el="target">100</tspan><tspan className="ams-chart-unit"> ppm</tspan></text>
      <text x={RIGHT - 110} y="64" className="ams-chart-eyebrow" textAnchor="end">K<tspan dy="3" fontSize="10">P</tspan></text>
      <text x={RIGHT - 110} y="108" className="ams-chart-figure" textAnchor="end" data-el="kp">0.53</text>
      <text x={RIGHT} y="64" className="ams-chart-eyebrow" textAnchor="end">K<tspan dy="3" fontSize="10">I</tspan></text>
      <text x={RIGHT} y="108" className="ams-chart-figure" textAnchor="end" data-el="ki">0.22</text>

      <g className="ams-chart-grid">
        {grid.map((v) => <path key={v} d={`M${X0} ${yOf(v)}H${X1}`} />)}
      </g>
      <g className="ams-chart-ticks">
        {grid.map((v) => <text key={v} x={LEFT} y={yOf(v)}>{v}</text>)}
      </g>
      <path className="ams-chart-axis" d={`M${X0} ${Y_BOTTOM}H${X1}`} />

      <rect data-el="band" className="ams-chart-band" x={X0} width={X1 - X0} y="0" height="0" />
      <path data-el="targetLine" className="ams-chart-target-line" />
      <path data-el="tuned" className="ams-chart-tuned" />
      <circle data-el="dot" className="ams-chart-dot" r="3.5" />
      <text data-el="settled" x={X1} className="ams-chart-settled" textAnchor="end">Settled within ±10 ppm</text>
    </svg>
  );
}
