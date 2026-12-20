"use client";

import { useEffect, useRef } from "react";
import { createInvestorViz } from "./engine";

type Viz = ReturnType<typeof createInvestorViz>;

/**
 * Mounts the dot animation once and asks it for a scene (0-4) whenever `scene` changes.
 * The engine plays every intermediate transition in order, so fast scrolling never skips one.
 */
export function InvestorViz({ scene }: { scene: number }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const vizRef = useRef<Viz | null>(null);
  const firstScene = useRef(scene);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const viz = createInvestorViz(svg, {});
    // a page opened mid-way starts on its scene instead of replaying every transition
    if (firstScene.current > 0) viz.jump(firstScene.current);
    vizRef.current = viz;
    return () => {
      viz.destroy();
      vizRef.current = null;
    };
  }, []);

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
