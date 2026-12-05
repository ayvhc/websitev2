"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import "./perspective-switch.css";

const options = [
  { label: "Investor", href: "/" },
  { label: "Engineer", href: "/engineer" },
];
const dockSpring = { type: "spring" as const, mass: 0.1, stiffness: 150, damping: 12 };

// Keep the control mounted while the landing pages change beneath it.
export function PerspectiveSwitch({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const switching = useRef(false);
  const navigation = useRef<{ href: string; complete: () => void } | null>(null);
  const perspective = pending ?? (pathname === "/engineer" ? "Engineer" : "Investor");
  const visible = pathname === "/" || pathname === "/engineer";

  useEffect(() => {
    options.forEach(({ href }) => router.prefetch(href));
  }, [router]);

  useLayoutEffect(() => {
    const saved = window.localStorage.getItem("yihung-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = pathname === "/engineer" || pathname.startsWith("/engineer/")
      ? "light"
      : pathname === "/" || pathname.startsWith("/journey")
        ? "light"
        : saved === "dark" || (!saved && prefersDark) ? "dark" : "light";
    // Apply before the new route's snapshot so the circle reveals the whole theme.
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.perspective = pathname === "/engineer" || pathname.startsWith("/engineer/") ? "engineer" : "investor";
    document.documentElement.style.colorScheme = theme;
    if (navigation.current?.href === pathname) {
      navigation.current.complete();
      navigation.current = null;
    }
  }, [pathname]);

  async function navigate(label: string, href: string, button: HTMLButtonElement) {
    if (switching.current || pathname === href) return;
    const bounds = button.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    if (reduceMotion || typeof document.startViewTransition !== "function") {
      router.push(href);
      setPending(null);
      return;
    }

    switching.current = true;
    const root = document.documentElement;
    root.classList.add("perspective-transition");
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const transition = document.startViewTransition(() => new Promise<void>((resolve) => {
        setPending(label);
        navigation.current = { href, complete: resolve };
        // Release the snapshot if navigation is interrupted or fails.
        timeout = setTimeout(resolve, 4000);
        router.push(href);
      }));
      await transition.ready;
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 1000, easing: "cubic-bezier(0.22, 0.75, 0.2, 1)", fill: "forwards", pseudoElement: "::view-transition-new(root)" },
      );
      await transition.finished;
    } catch {
      router.push(href);
    } finally {
      clearTimeout(timeout);
      navigation.current = null;
      root.classList.remove("perspective-transition");
      switching.current = false;
      setPending(null);
    }
  }

  return (
    <>
      {children}
      {visible && <motion.div
      className="perspective-switch"
      role="group"
      aria-label="Portfolio perspective"
      data-perspective={perspective.toLowerCase()}
      onMouseLeave={() => setHovered(null)}
      animate={{ scale: !reduceMotion && hovered ? 1.06 : 1 }}
      transition={dockSpring}
    >
      <span className="perspective-switch-highlight" aria-hidden="true" />
      {options.map(({ label, href }) => (
        <motion.button
          key={label}
          type="button"
          className="perspective-switch-option"
          aria-pressed={perspective === label}
          onMouseEnter={() => setHovered(label)}
          onFocus={() => setHovered(label)}
          onBlur={() => setHovered(null)}
          animate={{ scale: !reduceMotion && hovered === label ? 1.12 : 1 }}
          transition={dockSpring}
          onClick={(event) => void navigate(label, href, event.currentTarget)}
        >
          {label}
        </motion.button>
      ))}
    </motion.div>}
    </>
  );
}
