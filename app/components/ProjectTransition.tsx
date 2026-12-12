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
const projectFolderSelector = (path: string) => {
  const id = path.match(/^\/engineer\/projects\/project-([12])$/)?.[1];
  return id ? `.blueprint-folder-${id}` : null;
};
const duration = 1600;
const easing = "cubic-bezier(0.38, 0, 0.22, 1)";

function stageFolder(bounds: FolderBounds, folder: Element) {
  const drawing = folder.querySelector<SVGElement>("svg");
  if (!drawing) return;

  const svgTemplate = drawing;
  function layer(name: string) {
    const element = document.createElement("div");
    element.className = `project-flight-frame is-active ${name}`;
    element.setAttribute("aria-hidden", "true");
    Object.assign(element.style, {
      left: `${bounds.left}px`, top: `${bounds.top}px`,
      width: `${bounds.width}px`, height: `${bounds.height}px`,
    });
    const svg = svgTemplate.cloneNode(true) as SVGElement;
    element.append(svg);
    document.body.append(element);
    return { element, svg };
  }

  const back = layer("project-flight-back");
  back.svg.querySelectorAll(".blueprint-folder-face, .blueprint-folder-title-rule, .blueprint-folder-panel-highlight").forEach(node => node.remove());
  const front = layer("project-flight-front");
  front.svg.querySelectorAll(".blueprint-folder-panel-back").forEach(node => node.remove());
  const title = folder.querySelector(".blueprint-folder-title");
  if (title) front.element.append(title.cloneNode(true));
  const cover = layer("project-flight-cover");
  cover.svg.remove();
  const preview = folder.querySelector<HTMLCanvasElement>("canvas");
  const previewImage = folder.querySelector<HTMLImageElement>(".blueprint-folder-preview:is(img)");
  if (preview) {
    const copy = preview.cloneNode() as HTMLCanvasElement;
    copy.getContext("2d")?.drawImage(preview, 0, 0);
    cover.element.append(copy);
  } else if (previewImage?.complete) {
    const copy = document.createElement("canvas");
    copy.width = previewImage.naturalWidth;
    copy.height = previewImage.naturalHeight;
    if (copy.width && copy.height) {
      copy.getContext("2d")?.drawImage(previewImage, 0, 0);
      cover.element.append(copy);
    }
  }
  folder.classList.add("project-flight-source");
  return () => {
    folder.classList.remove("project-flight-source");
    back.element.remove();
    front.element.remove();
    cover.element.remove();
  };
}

function animateFolder(root: HTMLElement, rect: FolderBounds, reverse: boolean) {
  const vw = innerWidth, vh = innerHeight;
  const left = rect.left + rect.width * (14 / 300);
  const right = rect.left + rect.width * (286 / 300);
  const top = rect.top + rect.height * (46 / 256);
  const bottom = rect.top + rect.height * (238 / 256);
  const centerX = (left + right) / 2, centerY = (top + bottom) / 2;
  const scale = Math.min((right - left) / vw, (bottom - top) / vh);
  const radius = rect.width * (7 / 300);
  const clipped = `inset(${top}px ${vw - right}px ${vh - bottom}px ${left}px round ${radius}px)`;
  const full = "inset(0px 0px 0px 0px round 0px)";
  const start = `translate(${centerX - vw / 2}px, ${centerY - vh / 2}px) scale(${scale})`;
  const end = "translate(0px, 0px) scale(1)";
  const origin = `translate(${rect.left}px, ${rect.top}px)`;
  const animate = (pseudoElement: string, keyframes: Keyframe[]) => root.animate(
    keyframes.map(frame => ({ easing, ...frame })),
    { duration, fill: "both", direction: reverse ? "reverse" : "normal", pseudoElement },
  );
  const page = reverse ? "old" : "new";
  const map = reverse ? "new" : "old";

  return [
    animate(`::view-transition-${page}(root)`, [{ opacity: 0 }, { opacity: 0 }]),
    animate(`::view-transition-${map}(root)`, [
      { opacity: 1, offset: 0 },
      { opacity: 0.72, offset: 0.28 },
      { opacity: 0.72, offset: 0.82 },
      { opacity: 0.72, offset: 1 },
    ]),
    animate("::view-transition-group(project-page)", [
      { clipPath: clipped, offset: 0 },
      { clipPath: clipped, offset: 0.37 },
      { clipPath: full, offset: 0.84 },
      { clipPath: full, offset: 1 },
    ]),
    animate(`::view-transition-${page}(project-page)`, [
      { transform: start, opacity: 0, offset: 0 },
      { transform: start, opacity: 0, offset: 0.15 },
      { transform: start, opacity: 1, offset: 0.37 },
      { transform: end, opacity: 1, offset: 0.84 },
      { transform: end, opacity: 1, offset: 1 },
    ]),
    animate("::view-transition-group(project-folder-back)", [
      { transform: origin, opacity: 1, offset: 0 },
      { transform: `${origin} translateY(-3px) scale(1.035)`, opacity: 1, offset: 0.15 },
      { transform: origin, opacity: 0.75, offset: 0.37 },
      { transform: `${origin} scale(1.15)`, opacity: 0, offset: 0.8 },
      { transform: `${origin} scale(1.15)`, opacity: 0, offset: 1 },
    ]),
    animate("::view-transition-group(project-folder-cover)", [
      { transform: origin, opacity: 1, offset: 0 },
      { transform: `${origin} translateY(-3px) scale(1.035)`, opacity: 1, offset: 0.07 },
      { transform: `${origin} translateY(-3px) scale(1.035)`, opacity: 0, offset: 0.15 },
      { opacity: 0, offset: 1 },
    ]),
    animate("::view-transition-group(project-folder-front)", [
      { transform: origin, opacity: 1, offset: 0 },
      { transform: `${origin} translateY(-3px) scale(1.035)`, opacity: 1, offset: 0.15 },
      { transform: `${origin} translateY(8px) perspective(850px) rotateX(-64deg)`, opacity: 0.85, offset: 0.37 },
      { transform: `${origin} translateY(25px) perspective(850px) rotateX(-78deg)`, opacity: 0, offset: 0.83 },
      { opacity: 0, offset: 1 },
    ]),
  ];
}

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
    const folderSelector = projectFolderSelector(reverse ? pathname : href);
    if (reducedMotion || typeof document.startViewTransition !== "function" || !folderSelector) {
      router.push(href, { scroll: false });
      return;
    }
    busy.current = true;
    const root = document.documentElement;
    let bounds = sourceBounds;
    let releaseFolder: (() => void) | undefined;
    let animations: Animation[] = [];
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let navigationStarted = false;
    root.classList.add("project-folder-transition");
    try {
      if (!reverse && bounds) {
        const folder = document.querySelector(folderSelector);
        if (folder) releaseFolder = stageFolder(bounds, folder);
      }

      const transition = document.startViewTransition(async () => {
        await new Promise<void>((resolve) => {
          pending.current = { href: href.split("#")[0], complete: resolve };
          timeout = setTimeout(resolve, 4000);
          router.push(href, { scroll: false });
          navigationStarted = true;
        });
        if (!reverse) return;

        // Capture the map after its scroll lock and saved camera are restored.
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        const folder = document.querySelector(folderSelector);
        if (folder) {
          bounds = folder.getBoundingClientRect();
          releaseFolder = stageFolder(bounds, folder);
        }
      });
      await transition.ready;
      if (bounds && releaseFolder) {
        animations = animateFolder(root, bounds, reverse);
      } else {
        transition.skipTransition();
      }
      await transition.finished;
    } catch (error) {
      console.warn("Project transition could not finish", error);
      if (!navigationStarted) router.push(href, { scroll: false });
    } finally {
      clearTimeout(timeout);
      releaseFolder?.();
      animations.forEach(animation => animation.cancel());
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
