"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import type { BufferGeometry } from "three";

type ThreeModule = typeof import("three");

declare global {
  interface Window {
    mountOperaStage?: (root: HTMLElement, three: ThreeModule, geometries: Record<string, BufferGeometry>) => () => void;
  }
}

const MODEL_URL = "/projects/opera/opera-hand.glb";
const RUNTIME_URL = "/engineer/projects/project-2/viewer-runtime?v=glb1";

type Loaded = { three: ThreeModule; geometries: Record<string, BufferGeometry> };
let modelPromise: Promise<Loaded> | null = null;

// Loads the site's own three.js and the compressed hand model once per visit.
// Each part arrives quantized with its dequantization on the node, so it is
// baked into plain float geometry here; part placement stays with the viewer.
function loadModel(): Promise<Loaded> {
  modelPromise ??= (async () => {
    const [three, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import("three"),
      import("three/addons/loaders/GLTFLoader.js"),
      import("three/addons/libs/meshopt_decoder.module.js"),
    ]);
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL_URL);
    gltf.scene.updateMatrixWorld(true);
    const geometries: Record<string, BufferGeometry> = {};
    gltf.scene.traverse((object) => {
      const mesh = object as import("three").Mesh;
      if (!mesh.isMesh) return;
      const geometry = mesh.geometry as BufferGeometry;
      for (const name of ["position", "normal"] as const) {
        const source = geometry.getAttribute(name);
        const values = new Float32Array(source.count * 3);
        for (let i = 0; i < source.count; i++) {
          values[i * 3] = source.getX(i);
          values[i * 3 + 1] = source.getY(i);
          values[i * 3 + 2] = source.getZ(i);
        }
        geometry.setAttribute(name, new three.BufferAttribute(values, 3));
      }
      geometry.applyMatrix4(mesh.matrixWorld);
      geometries[mesh.name] = geometry;
    });
    return { three, geometries };
  })();
  modelPromise.catch(() => { modelPromise = null; });
  return modelPromise;
}

export function OperaViewer() {
  const stage = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [model, setModel] = useState<Loaded | null>(null);
  const [runtimeReady, setRuntimeReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = Boolean(model && runtimeReady);

  // Nothing heavy downloads until the viewer is about a screen away.
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") { const timer = setTimeout(() => setNear(true)); return () => clearTimeout(timer); }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setNear(true); observer.disconnect(); }
    }, { rootMargin: "100% 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    loadModel().then((loaded) => { if (!cancelled) setModel(loaded); }, () => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [near]);

  useEffect(() => {
    if (!ready || !model || !stage.current || !window.mountOperaStage) return;
    try { return window.mountOperaStage(stage.current, model.three, model.geometries); }
    catch { setFailed(true); }
  }, [ready, model]);

  return (
    <div ref={stage} className="opera-viewer" aria-label="Interactive model of the OPERA hand">
      {near && <Script id="opera-viewer-runtime" src={RUNTIME_URL} strategy="afterInteractive" onReady={() => setRuntimeReady(true)} onError={() => setFailed(true)} />}
      <canvas aria-label="OPERA 3D assembly" data-opera="canvas" />
      <p className="opera-viewer-message" data-opera="info" aria-live="polite">{failed ? "The 3D viewer couldn’t start. Check that hardware acceleration is enabled." : ""}</p>
      <span className="sr-only" data-opera="mode" aria-live="polite">Assembled cutaway</span>
      <div className="opera-glass-tray" aria-label="Assembly viewer controls" role="group">
        <button type="button" data-opera="grip" disabled={!ready || failed}>Grip demo</button>
        <button type="button" className="opera-explode" data-opera="play" disabled={!ready || failed}>Explode</button>
        <label className="opera-separation">
          <span className="sr-only">Assembly separation</span>
          <input data-opera="amount" type="range" min="0" max="100" step="0.1" defaultValue="0" disabled={!ready || failed} />
          <output data-opera="output">0%</output>
        </label>
        <div className="opera-camera-buttons">
          <button type="button" data-opera="zoomOut" aria-label="Zoom out" disabled={!ready || failed}>−</button>
          <button type="button" data-opera="zoomIn" aria-label="Zoom in" disabled={!ready || failed}>+</button>
          <button type="button" data-opera="reset" aria-label="Reset view" disabled={!ready || failed}>Reset</button>
        </div>
      </div>
    </div>
  );
}
