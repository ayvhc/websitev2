"use client";

import { useEffect, useRef } from "react";
import { createInvestorViz } from "./engine";

type Viz = ReturnType<typeof createInvestorViz>;

// matches the CSS fade-out, so the animation stops only once it can no longer be seen
const HIDE_DELAY_MS = 400;

/**
 * Mounts the dot animation once and asks it for a scene (0-4) whenever `scene` changes.
 * The engine plays every intermediate transition in order, so fast scrolling never skips one.
 * While `active` is false the visual is faded out by CSS and the engine is held: no frames run,
 * and scene changes jump straight to the target so it fades back in on the right scene.
 */
export function InvestorViz({ scene, active }: { scene: number; active: boolean }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const vizRef = useRef<Viz | null>(null);
  const initial = useRef({ scene, active });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const viz = createInvestorViz(svg, {});
    // a page opened mid-way starts on its scene instead of replaying every transition
    if (initial.current.scene > 0) viz.jump(initial.current.scene);
    if (!initial.current.active) viz.hold();
    vizRef.current = viz;
    return () => {
      viz.destroy();
      vizRef.current = null;
    };
  }, []);

  useEffect(() => {
    const viz = vizRef.current;
    if (!viz) return;
    if (active) {
      viz.release();
      return;
    }
    const timer = window.setTimeout(() => viz.hold(), HIDE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [active]);

  useEffect(() => {
    vizRef.current?.goTo(scene);
  }, [scene]);

  return (
    <svg
      ref={svgRef}
      className="investor-viz"
      viewBox="0 0 1000 1000"
      preserveAspectRatio="xMidYMid meet"
      focusable="false"
    />
  );
}
