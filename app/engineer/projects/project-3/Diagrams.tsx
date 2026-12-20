"use client";

import { useEffect, useRef } from "react";

export function Diagrams() {
  return <>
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
   Slide 6: an illustrative, looping auto-tuning sequence. Each calibration run
   probes the system with a test step, updates the PI gains, then shows the
   tuned response settling inside a ±10 ppm band. Gains and curves are made up
   to read well; they are not lab data.
--------------------------------------------------------------------------- */

const RUNS = [
  { target: 100, kp: 0.84, ki: 0.12 },
  { target: 200, kp: 0.62, ki: 0.18 },
  { target: 400, kp: 0.41, ki: 0.27 },
  { target: 300, kp: 0.53, ki: 0.22 },
];
const START_GAINS = { kp: 1.0, ki: 0.05 };

// Timeline of one run, in seconds.
const T_INTRO = 0.4, T_PROBE = 1.2, T_TUNE = 0.8, T_SETTLE = 1.5, T_HOLD = 1.1;
const RUN_LENGTH = T_INTRO + T_PROBE + T_TUNE + T_SETTLE + T_HOLD;

// Plot geometry in the 800 × 450 viewBox.
const X0 = 64, X1 = 756, Y_TOP = 124, Y_BOTTOM = 352, PPM_MAX = 500;
const STEP_AT = 0.1, DELAY = 0.09, SAMPLES = 140;
const yOf = (ppm: number) => Y_BOTTOM - (ppm / PPM_MAX) * (Y_BOTTOM - Y_TOP);
const xOf = (u: number) => X0 + u * (X1 - X0);

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };

function response(from: number, to: number, u: number, tuned: boolean) {
  const t = u - STEP_AT - DELAY;
  if (t <= 0) return from;
  if (tuned) {
    const tau = 0.055; // critically damped, settles well inside the window
    return from + (to - from) * (1 - (1 + t / tau) * Math.exp(-t / tau));
  }
  const zeta = 0.3, wn = 26; // untuned: overshoot and ringing
  const wd = wn * Math.sqrt(1 - zeta * zeta);
  const decay = Math.exp(-zeta * wn * t);
  return from + (to - from) * (1 - decay * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t)));
}

function curve(from: number, to: number, tuned: boolean, upTo: number) {
  const n = Math.max(1, Math.round(SAMPLES * clamp01(upTo)));
  let d = "";
  for (let i = 0; i <= n; i++) {
    const u = (i / SAMPLES);
    const ppm = Math.max(0, Math.min(PPM_MAX, response(from, to, u, tuned)));
    d += `${i ? "L" : "M"}${xOf(u).toFixed(1)} ${yOf(ppm).toFixed(1)}`;
  }
  return d;
}

function AutoTuneChart() {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const root = svg.current;
    const frame = root?.closest<HTMLElement>(".ams-frames");
    if (!root || !frame) return;
    const $ = <T extends Element>(name: string) => root.querySelector<T>(`[data-el="${name}"]`)!;
    const el = {
      run: $<SVGTSpanElement>("run"), target: $<SVGTSpanElement>("target"),
      kp: $<SVGTextElement>("kp"), ki: $<SVGTextElement>("ki"),
      targetLine: $<SVGPathElement>("targetLine"), band: $<SVGRectElement>("band"),
      probe: $<SVGPathElement>("probe"), tuned: $<SVGPathElement>("tuned"),
      settled: $<SVGTextElement>("settled"), dot: $<SVGCircleElement>("dot"),
      steps: [0, 1, 2].map((i) => $<SVGGElement>(`step${i}`)),
      bars: [0, 1, 2].map((i) => $<SVGLineElement>(`bar${i}`)),
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    function render(time: number) {
      const index = Math.floor(time / RUN_LENGTH) % RUNS.length;
      const run = RUNS[index];
      const prev = RUNS[(index + RUNS.length - 1) % RUNS.length];
      const before = index === 0 && time < RUN_LENGTH ? START_GAINS : prev;
      let t = time % RUN_LENGTH;

      const intro = smooth(t / T_INTRO); t -= T_INTRO;
      const probe = clamp01(t / T_PROBE); t -= T_PROBE;
      const tune = smooth(t / T_TUNE); t -= T_TUNE;
      const settle = clamp01(t / T_SETTLE); t -= T_SETTLE;
      const hold = clamp01(t / 0.35);

      el.run.textContent = `0${index + 1}`;
      el.target.textContent = String(Math.round(prev.target + (run.target - prev.target) * intro));
      el.kp.textContent = (before.kp + (run.kp - before.kp) * tune).toFixed(2);
      el.ki.textContent = (before.ki + (run.ki - before.ki) * tune).toFixed(2);

      const ty = yOf(run.target).toFixed(1);
      el.targetLine.setAttribute("d", `M${xOf(STEP_AT).toFixed(1)} ${ty}H${X1}`);
      el.targetLine.style.opacity = String(intro);
      el.band.setAttribute("y", String(yOf(run.target + 10)));
      el.band.setAttribute("height", String(yOf(run.target - 10) - yOf(run.target + 10)));
      el.band.style.opacity = String(hold);

      el.probe.setAttribute("d", curve(prev.target, run.target, false, probe));
      el.probe.style.opacity = String(probe > 0 ? 1 - 0.7 * tune : 0);
      el.tuned.setAttribute("d", curve(prev.target, run.target, true, settle));
      el.tuned.style.opacity = String(settle > 0 ? 1 : 0);

      const endU = clamp01(settle);
      el.dot.setAttribute("cx", xOf(endU).toFixed(1));
      el.dot.setAttribute("cy", yOf(response(prev.target, run.target, endU, true)).toFixed(1));
      el.dot.style.opacity = String(settle > 0 ? 1 : 0);
      el.settled.setAttribute("y", String(yOf(run.target) - (run.target > prev.target ? 16 : -24)));
      el.settled.style.opacity = String(hold);

      const phases = [probe, tune, settle];
      const current = settle > 0 ? 2 : tune > 0 ? 1 : 0;
      phases.forEach((value, i) => {
        el.bars[i].setAttribute("x2", String(Number(el.bars[i].getAttribute("x1")) + 150 * value));
        el.steps[i].classList.toggle("is-active", i === current && hold < 1);
      });
    }

    // Run 01 opens already on its own target; later runs roll to theirs.
    let raf = 0, last = 0, clock = T_INTRO;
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
      // Off the slide, rewind so the visitor always starts at run 01.
      if (!playing && frame.dataset.diagram !== "chart") { clock = T_INTRO; render(reduced.matches ? RUN_LENGTH * 2 - 0.01 : T_INTRO); }
    };
    render(reduced.matches ? RUN_LENGTH * 2 - 0.01 : T_INTRO);
    const observer = new MutationObserver(sync);
    observer.observe(frame, { attributes: true, attributeFilter: ["data-diagram", "data-moving"] });
    reduced.addEventListener("change", sync);
    sync();
    return () => { cancelAnimationFrame(raf); observer.disconnect(); reduced.removeEventListener("change", sync); };
  }, []);

  const grid = [100, 200, 300, 400];
  return (
    <svg ref={svg} className="ams-chart" viewBox="0 0 800 450" aria-hidden="true">
      <text x={X0} y="46" className="ams-chart-eyebrow">CALIBRATION RUN <tspan data-el="run">01</tspan> / 04</text>
      <text x={X0} y="86" className="ams-chart-target">
        <tspan className="ams-chart-muted">Target </tspan><tspan data-el="target">100</tspan><tspan className="ams-chart-unit"> ppm</tspan>
      </text>
      <text x="606" y="46" className="ams-chart-eyebrow">K<tspan dy="3" fontSize="10">P</tspan></text>
      <text x="606" y="86" className="ams-chart-gain" data-el="kp">1.00</text>
      <text x="694" y="46" className="ams-chart-eyebrow">K<tspan dy="3" fontSize="10">I</tspan></text>
      <text x="694" y="86" className="ams-chart-gain" data-el="ki">0.05</text>

      <g className="ams-chart-grid">
        {grid.map((v) => <path key={v} d={`M${X0} ${yOf(v)}H${X1}`} />)}
      </g>
      <g className="ams-chart-ticks">
        {grid.map((v) => <text key={v} x={X0 - 10} y={yOf(v)}>{v}</text>)}
      </g>
      <path className="ams-chart-axis" d={`M${X0} ${Y_BOTTOM}H${X1}`} />
      <path className="ams-chart-step" d={`M${xOf(STEP_AT)} ${Y_TOP - 6}V${Y_BOTTOM}`} />
      <text x={xOf(STEP_AT) + 6} y={Y_TOP - 2} className="ams-chart-note">Test step</text>
      <text x={X1} y={Y_BOTTOM + 22} className="ams-chart-note" textAnchor="end">Time, accelerated</text>

      <rect data-el="band" className="ams-chart-band" x={xOf(STEP_AT)} width={X1 - xOf(STEP_AT)} y="0" height="0" />
      <path data-el="targetLine" className="ams-chart-target-line" />
      <path data-el="probe" className="ams-chart-probe" />
      <path data-el="tuned" className="ams-chart-tuned" />
      <circle data-el="dot" className="ams-chart-dot" r="3.5" />
      <text data-el="settled" x={X1} className="ams-chart-settled" textAnchor="end">Settled within ±10 ppm</text>

      {["PROBE", "TUNE GAINS", "SETTLE"].map((label, i) => (
        <g key={label} data-el={`step${i}`} className="ams-chart-phase">
          <text x={X0 + i * 190} y="402"><tspan className="ams-chart-muted">0{i + 1} / </tspan>{label}</text>
          <line className="ams-chart-phase-track" x1={X0 + i * 190} x2={X0 + i * 190 + 150} y1="416" y2="416" />
          <line data-el={`bar${i}`} className="ams-chart-phase-bar" x1={X0 + i * 190} x2={X0 + i * 190} y1="416" y2="416" />
        </g>
      ))}
      <text x={X1} y="402" className="ams-chart-note" textAnchor="end">Illustrative, not lab data</text>
    </svg>
  );
}
