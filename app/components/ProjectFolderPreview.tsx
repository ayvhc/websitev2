"use client";

import { useLayoutEffect, useRef } from "react";
import { drawSoftRobot } from "../engineer/projects/project-1/soft-robot-model";

export function ProjectFolderPreview({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
    function draw() {
      if (!modelContext || !context || document.hidden) return;
      const spin = active ? (performance.now() - start) / 18000 * Math.PI * 2 : 0;
      drawSoftRobot(modelContext, 480, 480, 0.75, 0, 0, 3.75, {
        showCaption: false, showInlet: false, blueprint: true, spin,
      });
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, 300, 154);
      context.translate(150, 77);
      context.rotate(Math.PI / 2);
      context.scale(0.4, 0.4);
      context.drawImage(model, 78, 63, 324, 390, -162, -195, 324, 390);
    }
    draw();
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(draw, 50);
    return () => window.clearInterval(timer);
  }, [active]);

  return <canvas ref={canvasRef} className="blueprint-folder-preview" aria-hidden="true" />;
}
