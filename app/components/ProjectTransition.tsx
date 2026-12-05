"use client";

import { createContext, useContext, useLayoutEffect, useRef, type ReactNode, type MutableRefObject } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import "./project-transition.css";

type FolderBounds = { left: number; top: number; width: number; height: number };
type Navigation = {
  openProject: (href: string, bounds: FolderBounds) => void;
  closeProject: () => void;
  mapPosition: MutableRefObject<{ x: number; y: number } | null>;
};
const ProjectNavigation = createContext<Navigation | null>(null);
const duration = 1350;
const easing = "cubic-bezier(0.4, 0, 0.16, 1)";

export function ProjectTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const busy = useRef(false);
  const mapPosition = useRef<{ x: number; y: number } | null>(null);
  const pending = useRef<{ href: string; complete: () => void } | null>(null);

  useLayoutEffect(() => {
    if (pending.current?.href === pathname) {
      pending.current.complete();
      pending.current = null;
    }
  }, [pathname]);

  async function navigate(href: string, reverse: boolean, sourceBounds?: FolderBounds) {
    if (busy.current) return;
    if (reducedMotion || typeof document.startViewTransition !== "function") {
      router.push(href, { scroll: false });
      return;
    }
    busy.current = true;
    const root = document.documentElement;
    const sourceDrawing = document.querySelector(".blueprint-folder-1 svg")?.cloneNode(true);
    let bounds = sourceBounds;
    let frame: HTMLDivElement | undefined;
    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    root.classList.add("project-folder-transition");
    try {
      const transition = document.startViewTransition(async () => {
        await new Promise<void>((resolve) => {
          pending.current = { href: href.split("#")[0], complete: resolve };
          timeout = setTimeout(resolve, 4000);
          router.push(href, { scroll: false });
        });
        // Let the returned map restore its scroll position and camera before measuring.
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        if (cancelled) return;
        const folder = document.querySelector(".blueprint-folder-1");
        if (reverse) bounds = folder?.getBoundingClientRect();
        const drawing = reverse ? folder?.querySelector("svg")?.cloneNode(true) : sourceDrawing;
        if (!bounds || !drawing) return;
        frame = document.createElement("div");
        frame.className = "project-flight-frame is-active";
        frame.setAttribute("aria-hidden", "true");
        Object.assign(frame.style, { left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px`, height: `${bounds.height}px` });
        frame.append(drawing);
        document.body.append(frame);
      });
      await transition.ready;
      const rect = bounds;
      if (!rect || !frame) {
        transition.skipTransition();
        await transition.finished;
        return;
      }
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      // Carry the folder's inner frame beyond every edge, as if passing through it.
      const zoom = Math.max(innerWidth / (rect.width * 0.78), innerHeight / (rect.height * 0.65)) * 1.18;
      const mapFar = `translate(${innerWidth / 2 - cx}px, ${innerHeight / 2 - cy}px) scale(${zoom})`;
      const frameNear = `translate(${rect.left}px, ${rect.top}px) scale(1)`;
      const frameFar = `translate(${innerWidth / 2 - rect.width * zoom / 2}px, ${innerHeight / 2 - rect.height * zoom / 2}px) scale(${zoom})`;
      const animate = (pseudoElement: string, keyframes: Keyframe[]) => root.animate(keyframes, {
        duration, easing, fill: "forwards", pseudoElement,
      });
      animate("::view-transition-group(project-frame)", reverse ? [
        { transform: frameFar, opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, offset: 0.9 },
        { transform: frameNear, opacity: 0, offset: 1 },
      ] : [
        { transform: frameNear, opacity: 1, offset: 0 },
        { opacity: 1, offset: 0.85 },
        { transform: frameFar, opacity: 0, offset: 1 },
      ]);
      const mapFrames: Keyframe[] = [
        { transform: "translate(0px, 0px) scale(1)", transformOrigin: `${cx}px ${cy}px`, opacity: 1, offset: 0 },
        { opacity: 1, offset: 0.52 },
        { transform: mapFar, transformOrigin: `${cx}px ${cy}px`, opacity: 0, offset: 1 },
      ];
      const pageFrames: Keyframe[] = [
        { opacity: 0, transform: "scale(1.04)", offset: 0 },
        { opacity: 0, offset: 0.42 },
        { opacity: 1, transform: "scale(1)", offset: 1 },
      ];
      const reversed = (frames: Keyframe[]) => frames.map((key) => ({ ...key, offset: 1 - (key.offset ?? 0) })).reverse();
      animate(`::view-transition-${reverse ? "new" : "old"}(root)`, reverse ? reversed(mapFrames) : mapFrames);
      animate(`::view-transition-${reverse ? "old" : "new"}(root)`, reverse ? reversed(pageFrames) : pageFrames);
      await transition.finished;
    } catch (error) {
      console.warn("Project transition could not finish", error);
      router.push(href, { scroll: false });
    } finally {
      cancelled = true;
      clearTimeout(timeout);
      frame?.remove();
      pending.current = null;
      busy.current = false;
      root.classList.remove("project-folder-transition");
    }
  }

  return <ProjectNavigation.Provider value={{ openProject: (href, bounds) => void navigate(href, false, bounds), closeProject: () => void navigate("/engineer#projects", true), mapPosition }}>{children}</ProjectNavigation.Provider>;
}

export function useProjectNavigation() {
  const navigation = useContext(ProjectNavigation);
  if (!navigation) throw new Error("Project navigation requires ProjectTransition");
  return navigation;
}
