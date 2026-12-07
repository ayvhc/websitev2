"use client";

import { useLayoutEffect, useRef } from "react";
import { drawSoftRobot } from "../engineer/projects/project-1/soft-robot-model";

export function ProjectFolderPreview({ playing }: { playing: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motionSeconds = useRef(3);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const model = document.createElement("canvas");
    model.width = 480;
    model.height = 480;
    const modelContext = model.getContext("2d");
    if (!modelContext) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 300 * ratio;
    canvas.height = 154 * ratio;
    const start = performance.now();
    const startingSeconds = motionSeconds.current;
    function draw() {
      if (!modelContext || !context || document.hidden) return;
      if (playing) motionSeconds.current = startingSeconds + (performance.now() - start) / 1000;
      drawSoftRobot(modelContext, 480, 480, 0.75, 0, 0, motionSeconds.current, {
        showCaption: false, showInlet: false, blueprint: true,
      });
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, 300, 154);
      context.translate(150, 77);
      context.rotate(Math.PI / 2);
      context.scale(0.4, 0.4);
      context.drawImage(model, 78, 63, 324, 390, -162, -195, 324, 390);
    }
    draw();
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(draw, 50);
    return () => window.clearInterval(timer);
  }, [playing]);

  return <canvas ref={canvasRef} className="blueprint-folder-preview" aria-hidden="true" />;
}
