"use client";

import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import "./project-transition.css";

type FolderBounds = { left: number; top: number; width: number; height: number };
const ProjectNavigation = createContext<((href: string, bounds: FolderBounds) => void) | null>(null);

export function ProjectTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const busy = useRef(false);
  const pending = useRef<{ href: string; complete: () => void } | null>(null);

  useLayoutEffect(() => {
    if (pending.current?.href === pathname) {
      pending.current.complete();
      pending.current = null;
    }
  }, [pathname]);

  async function openProject(href: string, bounds: FolderBounds) {
    if (busy.current) return;
    if (reducedMotion || typeof document.startViewTransition !== "function") {
      router.push(href);
      return;
    }
    busy.current = true;
    const root = document.documentElement;
    const cx = bounds.left + bounds.width / 2;
    const cy = bounds.top + bounds.height / 2;
    const zoom = Math.min(9, Math.max(innerWidth / bounds.width, innerHeight / bounds.height));
    const clip = `inset(${bounds.top}px ${Math.max(0, innerWidth - bounds.left - bounds.width)}px ${Math.max(0, innerHeight - bounds.top - bounds.height)}px ${bounds.left}px)`;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    root.classList.add("project-folder-transition");
    try {
      const transition = document.startViewTransition(() => new Promise<void>((resolve) => {
        pending.current = { href, complete: resolve };
        timeout = setTimeout(resolve, 4000);
        router.push(href);
      }));
      await transition.ready;
      root.animate(
        {
          transform: ["translate(0px, 0px) scale(1)", `translate(${innerWidth / 2 - cx}px, ${innerHeight / 2 - cy}px) scale(${zoom})`],
          transformOrigin: [`${cx}px ${cy}px`, `${cx}px ${cy}px`],
          opacity: [1, 0],
          filter: ["blur(0px)", "blur(5px)"],
        },
        { duration: 850, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards", pseudoElement: "::view-transition-old(root)" },
      );
      root.animate(
        { clipPath: [clip, "inset(0px 0px 0px 0px)"], opacity: [0, 1] },
        { duration: 950, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards", pseudoElement: "::view-transition-new(root)" },
      );
      await transition.finished;
    } catch {
      router.push(href);
    } finally {
      clearTimeout(timeout);
      pending.current = null;
      busy.current = false;
      root.classList.remove("project-folder-transition");
    }
  }

  return <ProjectNavigation.Provider value={openProject}>{children}</ProjectNavigation.Provider>;
}

export function useProjectNavigation() {
  const openProject = useContext(ProjectNavigation);
  if (!openProject) throw new Error("Project navigation requires ProjectTransition");
  return openProject;
}
