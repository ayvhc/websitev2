"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BlurIn } from "./BlurIn";
import { DockNav } from "./DockNav";
import { InvestorViz } from "./investor-viz/InvestorViz";
import { ProjectGallery } from "./ProjectGallery";

type Scene = {
  title?: string;
  body?: string | string[];
  intro?: string[];
  gallery?: boolean;
};

const investorScenes: Scene[] = [
  {
    intro: [
      "Hi, I'm Yihung Chen.",
      "I'm an Engineer, Early-stage Investor, and Entrepreneur.",
      "Creative robotics. Less friction. More possibilities.",
    ],
  },
  { title: "How I invest:" },
  {
    title: "Without Being Asked",
    body: "What do you choose to build when nobody is pushing you—and how far will you take it?",
  },
  {
    title: "The Founder",
    body: [
      "Can you sell fast, win customers, pivot quickly, thrive under pressure, lead a team, engineer creatively, and manage capital?",
      "Or at least attract the people who can?",
    ],
  },
  {
    title: "The Team",
    body: "Great teams are built through complementary strengths, not duplicated talent.",
  },
  {
    title: "Pain Intensity",
    body: "The best solutions are pulled by pain, not pushed by novelty.",
  },
  {
    title: "The Rest of the Puzzle",
    body: "Traction, market, timing, and business model still matter. But I begin with people, because great companies start with great founders solving meaningful problems.",
  },
  {
    title: "Let’s Talk",
    body: [
      "Building something ambitious or unconventional?",
      "I’d love to hear about it.",
      "Reach out to exchange ideas, collaborate, challenge my thinking, or suggest what I should explore next.",
    ],
  },
];

const engineerScenes: Scene[] = [
  investorScenes[0],
  { gallery: true },
];

// Homepage sections 2-6 ("Without Being Asked" ... "The Rest of the Puzzle") drive animation scenes 0-4.
// Before and after them the animation fades out, holding its nearest scene.
const VIZ_FIRST_SECTION = 2;
const VIZ_SCENES = 5;

function FounderVisual({ activeScene }: { activeScene: number }) {
  const vizScene = Math.min(Math.max(activeScene - VIZ_FIRST_SECTION, 0), VIZ_SCENES - 1);
  const phase =
    activeScene < VIZ_FIRST_SECTION
      ? "quiet"
      : activeScene >= VIZ_FIRST_SECTION + VIZ_SCENES
        ? "empty"
        : ["individual", "founder", "team", "pain", "puzzle"][vizScene];

  return (
    <aside className={`visual-stage visual-${phase}`} aria-hidden="true">
      <InvestorViz scene={vizScene} active={phase !== "quiet" && phase !== "empty"} />
    </aside>
  );
}

export function LandingPage({ engineering = false }: { engineering?: boolean }) {
  const scenes = engineering ? engineerScenes : investorScenes;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeScene, setActiveScene] = useState(0);
  const [mapLocked, setMapLocked] = useState(false);
  const mapLockRef = useRef(false);
  const returningToHero = useRef(false);

  useLayoutEffect(() => {
    const root = scrollRef.current;
    if (!engineering || !root) return;
    function handleScroll() {
      if (!root) return;
      if (returningToHero.current) {
        if (root.scrollTop <= 2) returningToHero.current = false;
        return;
      }
      if (mapLockRef.current) {
        if (Math.abs(root.scrollTop - root.clientHeight) > 1) root.scrollTop = root.clientHeight;
      } else if (root.scrollTop >= root.clientHeight - 2) {
        mapLockRef.current = true;
        setMapLocked(true);
        setActiveScene(1);
      }
    }
    function guardWheel(event: WheelEvent) {
      if (!event.ctrlKey && (mapLockRef.current || returningToHero.current)) event.preventDefault();
    }
    const resize = new ResizeObserver(() => {
      if (mapLockRef.current) root.scrollTop = root.clientHeight;
    });
    resize.observe(root);
    root.addEventListener("scroll", handleScroll, { passive: true });
    root.addEventListener("wheel", guardWheel, { capture: true, passive: false });
    if (window.location.hash === "#projects") {
      root.scrollTo({ top: root.clientHeight, behavior: "instant" });
    }
    handleScroll();
    return () => {
      resize.disconnect();
      root.removeEventListener("scroll", handleScroll);
      root.removeEventListener("wheel", guardWheel, true);
    };
  }, [engineering]);

  function returnToHero() {
    const root = scrollRef.current;
    if (!root) return;
    mapLockRef.current = false;
    returningToHero.current = root.scrollTop > 2;
    setMapLocked(false);
    if (window.location.hash === "#projects") window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    root.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const sentinels = Array.from(root.querySelectorAll<HTMLElement>("[data-scene]"));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveScene(Number((visible.target as HTMLElement).dataset.scene));
      },
      { root, threshold: [0.45, 0.6, 0.75] },
    );
    sentinels.forEach((sentinel) => observer.observe(sentinel));
    return () => observer.disconnect();
  }, [scenes]);

  return (
    <main className={`portfolio-shell ${engineering ? "engineering-home" : ""}`}>
      {!engineering && <div className="scene-stage" aria-live="polite">
        {scenes.map((scene, index) => {
          if (scene.gallery) return null;
          const state =
            index === activeScene ? "active" : index < activeScene ? "past" : "future";
          return (
            <section
              className={`scene scene-${state}`}
              key={scene.title ?? "introduction"}
              aria-hidden={index !== activeScene}
            >
              {scene.intro ? (
                <BlurIn className="intro-copy">
                  {scene.intro.map((line, lineIndex) => (
                    <p className={lineIndex === 0 ? "intro-name" : "intro-line"} key={line}>
                      {line}
                    </p>
                  ))}
                </BlurIn>
              ) : (
                <div className="principle-copy">
                  <h1>{scene.title}</h1>
                  {Array.isArray(scene.body) ? (
                    scene.body.map((paragraph) => (
                      <p className="scene-body" key={paragraph}>{paragraph}</p>
                    ))
                  ) : scene.body ? (
                    <p className="scene-body">{scene.body}</p>
                  ) : null}
                </div>
              )}
            </section>
          );
        })}
      </div>}

      {!engineering && <FounderVisual activeScene={activeScene} />}

      <div className="scroll-driver" ref={scrollRef} aria-label="Home" data-map-locked={mapLocked}>
        <div className={engineering ? "engineering-world" : undefined}>
        {scenes.map((scene, index) => (
          <div className="scroll-sentinel" id={scene.gallery ? "projects" : undefined} data-scene={index} key={scene.gallery ? "project-gallery" : scene.title ?? "introduction"}>
            {engineering && scene.intro && (
              <section className="engineering-intro" aria-label="Introduction">
                <BlurIn className="intro-copy">
                  {scene.intro.map((line, lineIndex) => (
                    <p className={lineIndex === 0 ? "intro-name" : "intro-line"} key={line}>{line}</p>
                  ))}
                </BlurIn>
              </section>
            )}
            {scene.gallery && <ProjectGallery active={activeScene === index} enabled={mapLocked} />}
          </div>
        ))}
        </div>
      </div>

      <DockNav current="Home" onHomeClick={engineering ? returnToHero : undefined} />
    </main>
  );
}
