"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    mountOperaStage?: (root: HTMLElement) => () => void;
  }
}

export function OperaViewer() {
  const stage = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!ready || !stage.current || !window.mountOperaStage) return;
    try { return window.mountOperaStage(stage.current); }
    catch { setFailed(true); }
  }, [ready]);

  return (
    <div ref={stage} className="opera-viewer" aria-label="Interactive model of the OPERA hand">
      <Script id="opera-viewer-runtime" src="/engineer/projects/project-2/viewer-runtime?v=polish" strategy="afterInteractive" onReady={() => setReady(true)} onError={() => setFailed(true)} />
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
