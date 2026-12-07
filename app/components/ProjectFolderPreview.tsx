"use client";

import { useLayoutEffect, useRef } from "react";
import { drawSoftRobot } from "../engineer/projects/project-1/soft-robot-model";

export function ProjectFolderPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const model = document.createElement("canvas");
    model.width = 800;
    model.height = 800;
    const modelContext = model.getContext("2d");
    if (!modelContext) return;
    drawSoftRobot(modelContext, model.width, model.height, 0.75, 0, 0, 3.75, { showCaption: false, showInlet: false });

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 300 * ratio;
    canvas.height = 154 * ratio;
    context.scale(ratio, ratio);
    context.translate(150, 77);
    context.rotate(Math.PI / 2);
    context.scale(0.35, 0.35);
    context.drawImage(model, 130, 105, 540, 650, -270, -325, 540, 650);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = "source-atop";
    context.fillStyle = "rgba(96, 185, 222, 0.32)";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  return <canvas ref={canvasRef} className="blueprint-folder-preview" aria-hidden="true" />;
}
