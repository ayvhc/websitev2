"use client";

import { useLayoutEffect, useRef } from "react";
import { assemblyState, drawFolderActuator, ease } from "../engineer/projects/project-1/soft-robot-model";

export function ProjectFolderPreview({ playing }: { playing: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motion = useRef({ strength: 0, seconds: 0.65 });

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(300 * ratio);
    const height = Math.round(154 * ratio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const state = motion.current;
    let frame = 0;
    let lastTime = performance.now();

    function draw(now: number) {
      if (!context) return;
      const elapsed = Math.min(50, now - lastTime) / 1000;
      lastTime = now;
      const moving = !reduceMotion.matches;
      const target = playing ? 1 : 0;
      const delta = elapsed / (playing ? 0.36 : 0.48);
      state.strength = moving
        ? playing ? Math.min(1, state.strength + delta) : Math.max(0, state.strength - delta)
        : target;
      if (moving && (playing || state.strength > 0)) state.seconds += elapsed;
      if (!playing && state.strength === 0) state.seconds = 0.65;

      const tint = ease(state.strength);
      const bend = moving ? assemblyState(state.seconds).motion * tint : 0;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, 300, 154);
      drawFolderActuator(context, bend, tint);
      if (moving && (playing || state.strength > 0)) frame = requestAnimationFrame(draw);
    }

    draw(lastTime);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  return <canvas ref={canvasRef} className="blueprint-folder-preview" aria-hidden="true" />;
}
