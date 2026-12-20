"use client";

import Script from "next/script";
import { HandGrab, Layers3, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { BufferGeometry } from "three";

type ThreeModule = typeof import("three");

declare global {
  interface Window {
    mountOperaStage?: (root: HTMLElement, three: ThreeModule, geometries: Record<string, BufferGeometry>) => () => void;
  }
}

const MODEL_URL = "/projects/opera/opera-hand.glb";
const RUNTIME_URL = "/engineer/projects/project-2/viewer-runtime?v=glb2";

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
  const [shown, setShown] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = Boolean(model && runtimeReady);

  // Start loading once the page has settled, or as soon as the viewer is about
  // a screen away, whichever comes first. The model is then decoded, mounted
  // and drawn off screen, so arriving at the section never waits on it.
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    let idle = 0;
    const start = () => setNear(true);
    const timer = setTimeout(() => {
      idle = "requestIdleCallback" in window ? window.requestIdleCallback(start, { timeout: 2000 }) : 0;
      if (!idle) start();
    }, 1200);
    if (typeof IntersectionObserver === "undefined") return () => clearTimeout(timer);
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { start(); observer.disconnect(); }
    }, { rootMargin: "100% 0px" });
    observer.observe(element);
    return () => {
      clearTimeout(timer);
      if (idle) window.cancelIdleCallback(idle);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    loadModel().then((loaded) => { if (!cancelled) setModel(loaded); }, () => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [near]);

  useEffect(() => {
    if (!ready || !model || !stage.current || !window.mountOperaStage) return;
    let unmount: (() => void) | undefined;
    let frame = 0;
    try { unmount = window.mountOperaStage(stage.current, model.three, model.geometries); }
    catch { queueMicrotask(() => setFailed(true)); return; }
    // Reveal the canvas only after the renderer has drawn a full frame.
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => setShown(true)); });
    return () => { cancelAnimationFrame(frame); unmount?.(); };
  }, [ready, model]);

  const state = failed ? "failed" : shown ? "ready" : "loading";
  const controlsDisabled = !ready || failed;

  return (
    <div ref={stage} className="opera-viewer" data-state={state} aria-label="Interactive model of the OPERA hand" aria-busy={state === "loading"}>
      {near && <Script id="opera-viewer-runtime" src={RUNTIME_URL} strategy="afterInteractive" onReady={() => setRuntimeReady(true)} onError={() => setFailed(true)} />}
      <canvas aria-label="OPERA 3D assembly" data-opera="canvas" />
      <div className="opera-viewer-hud" aria-live="polite">
        {state === "ready" ? null : (
          <p className="opera-viewer-status">{failed ? "The 3D viewer couldn’t start. Check that hardware acceleration is enabled." : "Loading the 3D model"}</p>
        )}
        <p className="opera-viewer-message" data-opera="info" />
      </div>
      <span className="sr-only" data-opera="mode" aria-live="polite">Assembled cutaway</span>
      <div className="opera-glass-tray" aria-label="Assembly viewer controls" role="group">
        <div className="opera-tray-group">
          <button type="button" className="opera-action" data-opera="grip" disabled={controlsDisabled}>
            <HandGrab aria-hidden="true" strokeWidth={1.6} />
            <span>Grip</span>
          </button>
          <button type="button" className="opera-action opera-explode" data-opera="play" aria-pressed="false" disabled={controlsDisabled}>
            <Layers3 aria-hidden="true" strokeWidth={1.6} />
            <span data-opera="playLabel">Explode</span>
          </button>
        </div>
        <label className="opera-separation">
          <span className="opera-separation-label">Separation</span>
          <span className="opera-separation-track">
            <input data-opera="amount" type="range" min="0" max="100" step="0.1" defaultValue="0" disabled={controlsDisabled} />
          </span>
          <output data-opera="output">0%</output>
        </label>
        <div className="opera-tray-group opera-camera-buttons">
          <button type="button" className="opera-icon" data-opera="zoomOut" aria-label="Zoom out" title="Zoom out" disabled={controlsDisabled}>
            <ZoomOut aria-hidden="true" strokeWidth={1.6} />
          </button>
          <button type="button" className="opera-icon" data-opera="zoomIn" aria-label="Zoom in" title="Zoom in" disabled={controlsDisabled}>
            <ZoomIn aria-hidden="true" strokeWidth={1.6} />
          </button>
          <button type="button" className="opera-icon" data-opera="reset" aria-label="Reset view" title="Reset view" disabled={controlsDisabled}>
            <RotateCcw aria-hidden="true" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </div>
  );
}
