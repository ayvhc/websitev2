"use client";

import { useEffect, useRef } from "react";
import { ProjectBackLink } from "../../../components/ProjectBackLink";
import "../project-1/project-detail.css";
import "./preview.css";

const unit = (value: number) => Math.max(0, Math.min(1, value));

function seek(video: HTMLVideoElement, fraction: number) {
  // All four silent encodes have 73 frames at 24 fps.
  const time = Math.round(72 * unit(fraction)) / 24;
  if (video.readyState && !video.seeking && Math.abs(video.currentTime - time) > 0.001)
    video.currentTime = time;
}

export default function ProjectThreePage() {
  const stage = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = stage.current!;
    const driver = root.querySelector<HTMLElement>(".scroll-driver")!;
    const videos = Array.from(root.querySelectorAll("video"));
    const [exterior, mixer, sensor, cycle, nozzle, wide] = videos;
    let arrived = false;
    let nozzleStarted = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;
    let progress = 0;
    let target = 0;

    // Start each later clip one stop ahead. Keep the current image on
    // screen if the next clip has not decoded its first frame yet.
    const upcoming = [nozzle, mixer, cycle, sensor, wide];
    function prepare(index: number) {
      const video = upcoming[index];
      if (video && !video.hasAttribute("src")) {
        video.src = video.dataset.src!;
        video.load();
      }
    }

    function move(direction: number) {
      // Reverse from the current span, discarding any queued forward travel.
      const reversing = (target - progress) * direction < 0;
      const start = reversing
        ? (direction > 0 ? Math.floor(progress) : Math.ceil(progress))
        : target;
      target = Math.max(0, Math.min(5, start + direction));
      for (let i = 0; i <= target; i++) prepare(i);
      if (target !== 1) {
        nozzle.pause();
        nozzleStarted = false;
      }
      if (target !== 3) {
        cycle.pause();
        arrived = false;
      }
      driver.setAttribute("aria-label", "AMS slide " + (target + 1) + " of 6");
      schedule();
    }

    // Wheel events have no portable gesture ID. Keep the burst latched
    // through its decay, allowing a fresh impulse or a strong reversal.
    let last = -Infinity;
    let magnitude = 0;
    let direction = 0;
    let distance = 0;
    let latched = false;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const delta = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? driver.clientHeight : 1);
      const gap = event.timeStamp - last;
      const sign = Math.sign(event.deltaY);
      last = event.timeStamp;
      const renewed = gap > 65 && delta >= 24 && delta > magnitude * 2.5;
      if (gap > 180 || renewed || (sign !== direction && delta >= 12)) {
        latched = false;
        direction = sign;
        distance = 0;
      }
      magnitude = delta;
      if (latched || sign !== direction) return;
      distance += delta;
      if (distance >= 12) {
        latched = true;
        move(sign);
      }
    }

    let start: Touch | null = null;
    function touchStart(event: TouchEvent) {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }
    function touchEnd(event: TouchEvent) {
      const end = event.changedTouches[0];
      if (!start || !end) return;
      const dy = start.clientY - end.clientY;
      const dx = start.clientX - end.clientX;
      start = null;
      if (Math.abs(dy) >= 32 && Math.abs(dy) > Math.abs(dx)) move(Math.sign(dy));
    }
    function key(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const steps: Record<string, number> = {
        ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, " ": event.shiftKey ? -1 : 1,
      };
      if (!Object.hasOwn(steps, event.key)) return;
      event.preventDefault();
      if (!event.repeat) move(steps[event.key]);
    }

    function draw(now: number) {
      frame = 0;
      const pending = upcoming[Math.floor(progress)];
      if (target > progress && pending && pending.readyState < 2 && !pending.error) {
        previous = now;
        return;
      }
      const step = Math.min(50, now - previous) / 1200;
      previous = now;
      const next = target > progress ? Math.floor(progress) + 1 : Math.ceil(progress) - 1;
      progress = reduced.matches || progress === target ? target
        : target > progress ? Math.min(next, progress + step) : Math.max(next, progress - step);

      // Hold the bridge at its nozzle end while blending an interrupted
      // nozzle shot out, or the replay's opening frame back in on return.
      const blend = unit(1 - Math.abs(progress - 1) / 0.1);
      seek(exterior, progress / 0.9);
      mixer.style.opacity = progress > 1 ? "1" : "0";
      seek(mixer, (progress - 1.1) / 0.9);
      nozzle.style.opacity = String(blend);
      if (reduced.matches) {
        nozzle.pause();
        nozzleStarted = false;
        if (progress === 1 && nozzle.readyState && !nozzle.seeking && nozzle.currentTime < nozzle.duration - 0.02)
          nozzle.currentTime = nozzle.duration - 0.01;
      } else if (progress === 1 && target === 1 && !nozzleStarted) {
        nozzleStarted = true;
        nozzle.currentTime = 0;
        void nozzle.play().catch(() => { /* Paused on departure or blocked by browser. */ });
      } else if (blend === 0 && nozzle.currentTime > 0) {
        nozzle.currentTime = 0;
      }


      // The two silent shots share one timeline. Freeze it during departure,
      // then reset behind the adjacent shot so a reversal cannot flash frame 0.
      sensor.style.opacity = progress >= 3 ? "1" : "0";
      seek(sensor, (progress - 3.12) / 0.88);
      // Match the sensor framing before pulling back to the final still.
      wide.style.opacity = String(unit((progress - 4) / 0.06));
      seek(wide, (progress - 4.06) / 0.94);
      const opacity = Math.min(unit(progress - 2), unit((3.12 - progress) / 0.12));
      cycle.style.opacity = String(opacity);
      if (reduced.matches) {
        cycle.pause();
        arrived = false;
        if (cycle.readyState && !cycle.seeking && progress === 3 && cycle.currentTime < cycle.duration - 0.02)
          cycle.currentTime = cycle.duration - 0.01;
      } else if (progress === 3 && target === 3 && !arrived) {
        arrived = true;
        cycle.currentTime = 0;
        // Native non-looping playback retains the last frame on ended.
        void cycle.play().catch(() => {
          // Navigation can abort play(), or the browser may block autoplay.
          // Leave the paused frame visible and navigation available.
        });
      } else if (opacity === 0 && cycle.currentTime > 0) {
        cycle.currentTime = 0;
      }
      if (!reduced.matches && target !== progress) schedule();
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
    videos.forEach(video => {
      video.addEventListener("loadeddata", schedule, { signal });
      video.addEventListener("error", schedule, { signal });
      video.addEventListener("loadedmetadata", schedule);
      video.addEventListener("seeked", schedule);
    });
    schedule();
    return () => {
      cycle.pause();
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

  return (
    <main ref={stage} className="ams-preview">
      <ProjectBackLink />
      <div className="ams-frames" role="img" aria-label="Printhead, nozzle, mixer and optical sensor">
        <video muted playsInline preload="auto" src="/ams03/1.mp4" poster="/ams03/poster.jpg" />
        {["4", "3", "cycle", "nozzle", "5"].map(name => (
          <video key={name} muted playsInline preload="auto" data-src={`/ams03/${name}.mp4`} />
        ))}
      </div>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Native keyboard scrolling */}
      <div className="scroll-driver" role="region" aria-label="AMS slide 1 of 6" tabIndex={0} />
    </main>
  );
}
