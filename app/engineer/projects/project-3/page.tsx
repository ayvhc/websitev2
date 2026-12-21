"use client";

import { useEffect, useRef, useState } from "react";
import { ProjectBackLink } from "../../../components/ProjectBackLink";
import "../project-1/project-detail.css";
import "./preview.css";
import { Diagrams } from "./Diagrams";

const chapters = [
  ["Freeform 3D Printing", "THE TECHNOLOGY", "Direct ink writing with frontal polymerization (FP-DIW) enables the fabrication of complex 3D structures without the need for support material."],
  ["Frontal Polymerization", "THE MECHANISM", "A self-sustaining exothermic reaction solidifies the extruded ink, while the printhead velocity is calibrated to maintain a fixed distance ahead of the polymerization front."],
  ["The Mixing Challenge", "THE CHALLENGE", "However, with a 10,000× difference in viscosity between the two inks, achieving homogeneous mixing remains a significant engineering challenge."],
  ["In-Situ Optical Sensing", "THE FOUNDATION", "An integrated optical sensing system evaluates the intensity and stability of light transmitted through the mixed ink to assess mixing uniformity and estimate material concentration in real time."],
  ["Closed-Loop Concentration Control", "THE SOLUTION", "We developed a closed-loop control system that dynamically adjusts ink feed rates based on real-time optical measurements. However, each material composition requires manual controller tuning."],
  ["Automated Controller Tuning", "ONGOING RESEARCH", "We are developing an automated tuning framework to optimize controller parameters prior to printing, eliminating the need for manual calibration across varying material compositions."],
];

// Final slide: a plate of lab photos with figure captions and no other text.
const photos = [
  { area: "rig", w: 1200, h: 1600, focus: "50% 38%", caption: "The printhead on its gantry, with both feeds plumbed in", short: "Printhead on its gantry" },
  { area: "parts", w: 1200, h: 900, focus: "50% 50%", caption: "The printhead taken apart: mixing body, rotor, seals and nozzle", short: "Printhead, taken apart" },
  { area: "syringes", w: 1200, h: 900, focus: "50% 55%", caption: "The two components, loaded into syringes before a print", short: "The two components" },
  { area: "window", w: 1200, h: 900, focus: "50% 40%", caption: "Mixed resin filling the sensing window above the nozzle", short: "Sensing window" },
  { area: "tubes", w: 900, h: 1200, focus: "45% 62%", caption: "DCPD resin batches prepared at the bench", short: "DCPD resin batches" },
  { area: "nozzle", w: 900, h: 1200, focus: "50% 58%", caption: "A strand leaving the nozzle tip", short: "Strand at the nozzle" },
];
const PLATE = chapters.length;
const SLIDES = chapters.length + 1;

const camera = [0, 1.15, 1.4, 1.4, 1.4, 1.4, 0.7];
const nozzleRate = 1.30;
const arrivalTime = [0, 73 / 24 / nozzleRate, 146 / 24, 0, 0, 0, 0];
const unit = (value: number) => Math.max(0, Math.min(1, value));

function seek(video: HTMLVideoElement, fraction: number) {
  // The camera and nozzle clips have 73 frames at 24 fps.
  const time = Math.round(72 * unit(fraction)) / 24;
  if (video.readyState && !video.seeking && Math.abs(video.currentTime - time) > 0.001)
    video.currentTime = time;
}

export default function ProjectThreePage() {
  const [chapter, setChapter] = useState(0);
  const goTo = useRef<(index: number) => void>(() => {});
  const stage = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = stage.current!;
    const panel = root.querySelector<HTMLElement>(".ams-frames")!;
    const driver = root.querySelector<HTMLElement>(".scroll-driver")!;
    const videos = Array.from(root.querySelectorAll("video"));
    const [exterior, mixer, sensor, cycle, nozzle, wide] = videos;
    const rail = root.querySelector<HTMLElement>(".robot-story-progress > span")!;
    let from = 0;
    let shown = 0;
    function fill(value: number) {
      const desired = (from + (target - from) * unit(value)) / (SLIDES - 1);
      // Match Soft Robotics' easing on either side of the page midpoint.
      const smoothing = Math.max(desired, shown) > 0.5 ? 0.08 : 0.14;
      // Close the easing gap as the sequence finishes, before input unlocks.
      const finish = unit((value - 0.8) / 0.2);
      const gain = smoothing + (1 - smoothing) * finish * finish;
      shown = reduced.matches ? desired : shown + (desired - shown) * gain;
      if (Math.abs(desired - shown) < 0.0001) shown = desired;
      rail.style.transform = `scaleY(${shown})`;
      if (shown !== desired) schedule();
    }
    let reverseArrival = false;
    let rewindStart: number | null = null;
    let rewindSeconds = 0;
    let cameraSeconds = 0;
    let arrivalSeconds = 0;
    let played = -1;
    let active: HTMLVideoElement | null = null;
    let watchdog = 0;
    const cue = root.querySelector<HTMLElement>(".ams-status")!;
    function status(phase: string) {
      if (root.dataset.phase === phase) return;
      root.dataset.phase = phase;
      cue.textContent = phase;
    }
    const playing = () => !!(active && !active.ended && !active.error && active.readyState >= 3 && !active.paused);
    const locked = () => progress !== target || (active === nozzle && playing());

    function release(video: HTMLVideoElement, interrupted = false) {
      if (active !== video) return;
      clearTimeout(watchdog);
      active = null;
      video.pause();
      if (interrupted) return;
      fill(1);
      status("Ready");
      if (!interrupted) queueMicrotask(advanceQueue);
    }

    function monitor(video: HTMLVideoElement) {
      if (active !== video) return;
      status(playing() ? "Playing" : "Loading");
      clearTimeout(watchdog);
      // A stalled stream must not trap navigation.
      watchdog = window.setTimeout(() => release(video), 3000);
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;
    let progress = 0;
    let displayed = 0;
    let target = 0;

    const stages = [[exterior], [nozzle, mixer], [cycle, sensor], [wide], [], [], []];
    function move(direction: number) {
      if (locked()) return;
      const next = Math.max(0, Math.min(SLIDES - 1, target + direction));
      if (next === target) return;
      // Leave the paused frame visible until arrival() fades it out. Continue
      // from the displayed rail position, even halfway through a mixer shot.
      if (active) release(active, true);
      cameraSeconds = next === 0 ? 0.45 : camera[Math.max(target, next)];
      arrivalSeconds = target === 2 && next === 1 ? 0 : arrivalTime[next];
      rewindSeconds = next === 0 && (nozzle.ended || (reverseArrival && nozzle.currentTime >= 2.99)) && !nozzle.error && !reduced.matches
        ? 0.75 : 0;
      reverseArrival = target === 2 && next === 1;
      rewindStart = rewindSeconds ? performance.now() : null;
      from = shown * (SLIDES - 1);
      target = next;
      played = -1;
      previous = performance.now();
      status(rewindStart !== null ? "Rewinding" : "Moving");
      for (const video of stages[target]) {
        if (!video.hasAttribute("src")) {
          video.src = video.dataset.src!;
          video.load();
        }
      }
      driver.setAttribute("aria-label", "AMS slide " + (target + 1) + " of " + SLIDES);
      schedule();
    }

    // Clicking a slide tick steps through each slide in turn, so every
    // arrival clip still plays; any scroll, swipe or key press cancels it.
    let queued: number | null = null;
    function advanceQueue() {
      if (queued === null) return;
      if (queued === target) { queued = null; return; }
      if (!locked()) move(Math.sign(queued - target));
    }
    function userMove(direction: number) {
      queued = null;
      move(direction);
    }
    goTo.current = (index: number) => {
      queued = index;
      advanceQueue();
      schedule();
    };

    // Trackpads send one stream for fingers and momentum. A reversal,
    // a pause or renewed acceleration after decay can begin a new swipe.
    let last = -Infinity;
    let magnitude = 0;
    let direction = 0;
    let distance = 0;
    let consumed = false;
    let rises = 0;
    let trough = Infinity;
    let decayed = false;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > 2 * Math.abs(event.deltaY)) return;
      event.preventDefault();
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? driver.clientHeight : 1;
      const delta = Math.abs(event.deltaY) * scale;
      const gap = event.timeStamp - last;
      const sign = Math.sign(event.deltaY);
      const fresh = gap >= 125 || sign !== direction;
      const impulse = gap >= 42 && delta >= 4 && delta >= magnitude * 1.6;
      last = event.timeStamp;
      direction = sign;
      if (locked()) {
        // Track the tail but never queue distance during motion.
        consumed = true;
        distance = rises = 0;
        decayed = delta <= magnitude;
        trough = magnitude = delta;
        return;
      }
      if (fresh || impulse) {
        consumed = false;
        distance = 0;
      } else if (consumed) {
        if (delta < magnitude) {
          decayed = true;
          rises = 0;
          trough = delta;
        } else if (decayed && delta > magnitude) {
          rises++;
          if (rises >= 2 && delta >= Math.max(3, trough * 2)) {
            consumed = false;
            distance = 0;
          }
        }
      }
      magnitude = delta;
      if (consumed) return;
      distance += delta;
      if (distance >= 6) {
        consumed = true;
        decayed = false;
        rises = 0;
        userMove(sign);
      }
    }

    let start: Touch | null = null;
    function touchStart(event: TouchEvent) {
      start = !locked() && event.touches.length === 1 ? event.touches[0] : null;
    }
    function touchEnd(event: TouchEvent) {
      const end = event.changedTouches[0];
      if (!start || !end) return;
      const dy = start.clientY - end.clientY;
      const dx = start.clientX - end.clientX;
      start = null;
      if (Math.abs(dy) >= 22 && Math.abs(dy) * 2 > Math.abs(dx)) userMove(Math.sign(dy));
    }
    function key(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const steps: Record<string, number> = {
        ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, " ": event.shiftKey ? -1 : 1,
      };
      if (!Object.hasOwn(steps, event.key)) return;
      event.preventDefault();
      if (!event.repeat) userMove(steps[event.key]);
    }

    function arrival(video: HTMLVideoElement, stop: number, opacity: number) {
      video.style.opacity = String(video.readyState >= 2 || video.seeking ? opacity : 0);
      if (video !== nozzle && opacity === 0 && video.currentTime > 0) video.currentTime = 0;
      if (progress !== stop || target !== stop) return;
      if (reduced.matches) {
        release(video);
        played = stop;
        if (video.readyState && !video.seeking && video.currentTime < video.duration - 0.02)
          video.currentTime = video.duration - 0.01;
      } else if (played !== stop && !video.error) {
        played = stop;
        active = video;
        video.currentTime = 0;
        video.playbackRate = video === nozzle ? nozzleRate : 1;
        monitor(video);
        void video.play().catch(() => release(video));
      }
    }

    function draw(now: number) {
      frame = 0;
      const total = rewindSeconds + cameraSeconds + arrivalSeconds;
      if (rewindStart !== null) {
        const elapsed = (now - rewindStart) / 1000;
        // Keep slide 2 visible and locked until its first frame has decoded.
        // Bound the wait if the browser cannot seek or loses the buffered clip.
        if (!reduced.matches && !nozzle.error && elapsed < rewindSeconds + 0.5) {
          if (!nozzle.seeking) fill(rewindSeconds * unit(1 - nozzle.currentTime / 3) / total);
          seek(nozzle, 1 - elapsed / rewindSeconds);
          if (nozzle.seeking || nozzle.currentTime > 0.001) {
            schedule();
            return;
          }
        }
        rewindStart = null;
        previous = now;
        status("Moving");
      }
      const step = Math.max(0, Math.min(50, now - previous)) / (cameraSeconds * 1000 || 1);
      previous = now;
      progress = reduced.matches ? target : progress + Math.max(-step, Math.min(step, target - progress));

      const index = Math.round(progress);
      if (displayed !== index) {
        displayed = index;
        setChapter(index);
      }
      panel.style.setProperty("--chart-opacity", String(unit(progress - 4)));
      // Slide 6 -> 7: the text and the card step aside for the photo plate.
      root.style.setProperty("--plate", String(unit(progress - 5)));
      // Freeze a partially drawn overlay during the dissolve, then reset it.
      if (progress === 4 && target === 4 && wide.readyState >= 2 && !wide.seeking && wide.currentTime >= 2.99)
        panel.dataset.diagram = "machine";
      else if (progress === 5 && target === 5)
        panel.dataset.diagram = "chart";
      else if (progress < 4)
        delete panel.dataset.diagram;
      panel.toggleAttribute("data-moving", progress !== target);
      const band = (unit(progress) + unit(progress - 4)) / 2;
      root.style.setProperty("--robot-background-y", `${-100 * band}svh`);

      seek(exterior, progress);
      mixer.style.opacity = progress > 1 ? "1" : "0";
      // On the way back, hold clip 6 at the matching mixer view during
      // the dissolve. The forward camera follows its original timeline.
      const leavingMixer = target === 1 && progress > 1;
      const mixerEnd = leavingMixer ? 1.88 : 2;
      seek(mixer, (progress - 1.1) / (mixerEnd - 1.1));
      const nozzleOpacity = Math.min(unit((progress - 0.93) / 0.07), unit((1.1 - progress) / 0.1));
      if (reverseArrival) {
        // Keep the matching nozzle end frame paused throughout the return.
        if (nozzle.currentTime < 2.99) seek(nozzle, 1);
        const cued = nozzle.readyState >= 2 && !nozzle.error && nozzle.currentTime >= 2.99;
        nozzle.style.opacity = String(cued ? nozzleOpacity : 0);
        if (!cued && mixer.readyState >= 2) mixer.style.opacity = "1";
      } else {
        arrival(nozzle, 1, nozzleOpacity);
      }

      sensor.style.opacity = progress > 2 ? "1" : "0";
      seek(sensor, (progress - 2.12) / 0.88);
      const mixerFade = leavingMixer ? 0.12 : 0.06;
      arrival(cycle, 2, Math.min(unit(1 - (2 - progress) / mixerFade), unit((2.12 - progress) / 0.12)));
      wide.style.opacity = String(unit((progress - 3) / 0.06));
      seek(wide, (progress - 3.06) / 0.94);
      if (target !== progress || active) {
        const travel = 1 - Math.abs(target - progress);
        const playback = active && Number.isFinite(active.duration) && active.duration > 0
          ? unit(active.currentTime / active.duration) : 0;
        fill((rewindSeconds + cameraSeconds * travel + arrivalSeconds * playback) / total);
        schedule();
      } else {
        fill(1);
        status("Ready");
        advanceQueue();
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    const abort = new AbortController();
    const { signal } = abort;
    root.addEventListener("wheel", wheel, { passive: false, signal });
    driver.addEventListener("touchstart", touchStart, { passive: true, signal });
    driver.addEventListener("touchend", touchEnd, { passive: true, signal });
    window.addEventListener("keydown", key, { signal });
    reduced.addEventListener("change", schedule, { signal });
    for (const video of [nozzle, cycle]) {
      video.addEventListener("playing", () => monitor(video), { signal });
      video.addEventListener("waiting", () => monitor(video), { signal });
      video.addEventListener("ended", () => release(video), { signal });
      video.addEventListener("error", () => release(video), { signal });
      video.addEventListener("timeupdate", () => monitor(video), { signal });
    }
    videos.forEach(video => {
      video.addEventListener("loadeddata", schedule, { signal });
      video.addEventListener("error", schedule, { signal });
      video.addEventListener("loadedmetadata", schedule);
      video.addEventListener("seeked", schedule);
    });
    schedule();
    return () => {
      if (active) release(active);
      abort.abort();
      nozzle.pause();
      videos.forEach(video => {
        if (video.dataset.src && video.hasAttribute("src")) {
          video.removeAttribute("src");
          video.load();
        }
        video.removeEventListener("loadedmetadata", schedule);
        video.removeEventListener("seeked", schedule);
      });
      cancelAnimationFrame(frame);
    };
  }, []);

  // The photo plate has no text: keep the last chapter on screen while it fades out.
  const text = Math.min(chapter, chapters.length - 1);
  const steps = [...chapters.map(([title]) => title), "Lab photos"];

  return (
    <main ref={stage} className="ams-preview project-detail-shell">
      <ProjectBackLink />
      <div className="soft-robot-story ams-rail" aria-hidden="true">
        <div className="robot-visual-stage">
          <div className="robot-story-progress"><span /></div>
        </div>
      </div>
      <span className="ams-status" role="status">Ready</span>
      <section className="robot-chapter" aria-live="polite" aria-atomic="true" aria-hidden={chapter === PLATE}>
        <p className="robot-chapter-index"><span>0{text + 1}</span> / {chapters[text][1]}</p>
        <h1>{chapters[text][0]}</h1>
        <p className="robot-chapter-body">{chapters[text][2]}</p>
      </section>
      <nav className="story-steps ams-steps" aria-label="Slides">
        {steps.map((title, i) => (
          <button key={title} type="button" className="story-step" aria-current={i === chapter ? "step" : undefined}
            aria-label={`Slide ${i + 1}: ${title}`} onClick={() => goTo.current(i)}>
            <span className="story-step-mark" aria-hidden="true" />
          </button>
        ))}
      </nav>
      <div className="ams-frames" role="img" aria-label={chapter === 5
        ? "Illustrative animation: for each target concentration, the PI gains update and the tuned response settles within ±10 ppm."
        : chapter === 4 ? "01 Measure at the optical sensor. 02 Adjust both syringe feeds." : "Printhead, nozzle, mixer and optical sensor"}>
        <video muted playsInline preload="auto" src="/ams03/7.mp4" poster="/ams03/poster.jpg" />
        {["6", "3", "cycle", "nozzle", "5"].map(name => (
          <video key={name} muted playsInline preload="auto" data-src={`/ams03/${name}.mp4`} />
        ))}
        <Diagrams />
      </div>
      <div className={`ams-plate${chapter === PLATE ? " ams-plate-on" : ""}`} aria-hidden={chapter !== PLATE}>
        {photos.map((photo, i) => (
          <figure className="ams-fig" style={{ gridArea: photo.area, "--i": i } as React.CSSProperties} key={photo.area}>
            <div className="ams-fig-frame">
              {/* Load once slide 6 is reached. */}
              {chapter >= PLATE - 1 && (
                // eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP, no optimizer needed
                <img src={`/ams-lab/${photo.area}.webp`} width={photo.w} height={photo.h} alt={photo.caption}
                  loading="lazy" decoding="async" style={{ objectPosition: photo.focus }} />
              )}
            </div>
            <figcaption>
              <span>Fig. {i + 1}</span>
              <span className="ams-cap-long">{photo.caption}</span>
              <span className="ams-cap-short" aria-hidden="true">{photo.short}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Native keyboard scrolling */}
      <div className="scroll-driver" role="region" aria-label={`AMS slide 1 of ${SLIDES}`} tabIndex={0} />
    </main>
  );
}
