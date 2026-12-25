"use client";

import Image from "next/image";
import { type CSSProperties, useEffect, useRef } from "react";
import { MovieTicketFlip } from "./MovieTicketFlip";
import { PlacesGlobe } from "./PlacesGlobe";
import { startWalk } from "./walk-engine";
import { WALK_LENGTH } from "./walk-timeline";
import "./about-walk.css";

const PARTS = ["tail", "ff", "fh", "torso", "nh", "nf"] as const;
const SNOW = Array.from({ length: 22 }, (_, index) => ({
  left: `${(index * 37 + 9) % 100}%`,
  size: `${4 + ((index * 5) % 4)}px`,
  duration: `${7 + ((index * 3) % 6)}s`,
  delay: `${-((index * 1.7) % 11)}s`,
}));

function DogPose({ name }: { name: "calm" | "shock" }) {
  return (
    <div className="walk-pose" data-walk={`pose-${name}`}>
      {PARTS.map((part) => (
        // The rig needs six exact, already optimised layers.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={part}
          data-part={part}
          src={`/images/about-walk/${name}-${part}.webp`}
          alt=""
          width={880}
          height={523}
          draggable={false}
        />
      ))}
    </div>
  );
}

function Cucumber() {
  return (
    <svg className="walk-cucumber" data-walk="cucumber" viewBox="0 0 260 84" role="img" aria-label="A cucumber">
      <defs>
        <linearGradient id="cucumber-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fa653" />
          <stop offset="0.38" stopColor="#4c7f3a" />
          <stop offset="1" stopColor="#24502a" />
        </linearGradient>
      </defs>
      <path d="M18 52C10 32 28 17 58 15c50-4 104-5 148 2 27 4 41 17 37 34-4 18-24 26-52 27-46 3-96 4-134-1-22-3-34-11-39-25Z" fill="url(#cucumber-skin)" stroke="#1b3a20" strokeWidth="2.5" />
      <path d="M36 35c44-9 128-11 190-2M27 48c58-7 150-8 212-1M36 62c50 5 130 6 186 0" fill="none" stroke="#b3cf83" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="26 9 44 7 12 11" opacity="0.6" />
      <g fill="#1b3a20" opacity="0.65">
        {[[62, 27], [92, 42], [121, 24], [148, 55], [176, 31], [204, 45], [78, 60], [116, 68], [190, 66], [48, 44]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="2.1" />
        ))}
      </g>
      <path d="M17 45c-7-1-11-5-14-10" fill="none" stroke="#3d6630" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

function Robot() {
  return (
    <div aria-hidden="true">
      <div className="walk-arm walk-arm-upper" data-walk="arm-upper" />
      <svg className="walk-rover" data-walk="rover" viewBox="-80 -100 160 100">
        <path className="rover-shell" d="M-58-52h116a10 10 0 0 1 10 10v14a10 10 0 0 1-10 10H-58a10 10 0 0 1-10-10v-14a10 10 0 0 1 10-10Z" />
        <path className="rover-shell" d="M-22-52l8-28h28l8 28Z" />
        <path className="rover-line" d="M-50-35h34M28-35h22" />
        {[-42, 42].map((x) => (
          <g key={x} transform={`translate(${x} -21)`}>
            <g data-wheel>
              <circle className="rover-wheel" r="20" />
              <circle className="rover-hub" r="7" />
              <path className="rover-line" d="M0-17v7M0 10v7M-17 0h7M10 0h7" />
            </g>
          </g>
        ))}
      </svg>
      <div className="walk-arm walk-arm-fore" data-walk="arm-fore" />
    </div>
  );
}

function Hand() {
  return (
    <svg className="walk-hand" data-walk="hand" viewBox="-40 -12 80 72">
      <path className="rover-shell" d="M-20 8h40v12h-40Z" />
      <path className="hand-finger hand-finger-left" d="M-17 20c-8 9-9 20-2 31" />
      <path className="hand-finger hand-finger-right" d="M17 20c8 9 9 20 2 31" />
      <circle className="rover-joint" r="10" />
    </svg>
  );
}

function Butterfly() {
  const wing = (
    <>
      <path className="butterfly-wing" d="M2 0C6-22 24-34 38-28c10 5 6 22-6 29C22 6 9 6 2 3Z" />
      <path className="butterfly-wing" d="M2 3c12 0 25 4 26 14 1 9-9 13-16 8C6 21 3 12 2 3Z" />
      <path className="butterfly-vein" d="M5-3C12-15 22-23 33-24M6 0C16-6 26-9 34-10M5 6c7 3 13 8 17 14" />
    </>
  );
  return (
    <svg className="walk-butterfly" data-walk="butterfly" viewBox="-44 -40 88 76" aria-hidden="true">
      <g data-wing>{wing}</g>
      <g data-wing>{wing}</g>
      <path className="butterfly-body" d="M0-9v26M0-9c-2-7-6-11-10-13M0-9c2-7 6-11 10-13" />
    </svg>
  );
}

export function AboutWalk() {
  const shellRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    const apply = () => {
      stop?.();
      stop = undefined;
      if (!still.matches && shellRef.current && stageRef.current) {
        stop = startWalk(shellRef.current, stageRef.current);
      }
    };
    apply();
    still.addEventListener("change", apply);
    return () => {
      still.removeEventListener("change", apply);
      stop?.();
    };
  }, []);

  return (
    <main ref={shellRef} className="about-shell walk-shell">
      <div className="walk-track" style={{ "--walk-length": WALK_LENGTH } as CSSProperties}>
        <div ref={stageRef} className="walk-stage">
          <div className="walk-ground" aria-hidden="true" />

          <div className="walk-flood" data-walk="flood" aria-hidden="true">
            <div className="walk-flood-line" />
          </div>

          <div className="walk-world" data-walk="world">
            <div className="walk-prints" aria-hidden="true">
              {Array.from({ length: 14 }, (_, index) => (
                <svg key={index} className="walk-print" viewBox="0 0 30 16">
                  <ellipse cx="11" cy="8" rx="6.5" ry="4.6" />
                  <circle cx="21" cy="3.4" r="2.1" />
                  <circle cx="24" cy="8" r="2.2" />
                  <circle cx="21" cy="12.6" r="2.1" />
                </svg>
              ))}
            </div>

            <section className="walk-scene" data-walk="scene-adam">
              <div className="walk-copy">
                <h1>Everyone calls me Adam.</h1>
                <p className="walk-hint" data-walk="hint">Scroll to walk the dog</p>
              </div>
              <div className="walk-portrait" data-walk="portrait">
                <Image
                  src="/images/yihung-chen-portrait.jpg"
                  sizes="(max-width: 760px) 44vw, 24vw"
                  alt="Adam Chen speaking on stage, holding a microphone"
                  width={2287}
                  height={4360}
                  priority
                />
              </div>
              <Image
                className="walk-still-dog"
                src="/images/dachshund-baguette.png"
                sizes="280px"
                alt="A dachshund in a beret holding a baguette"
                width={1536}
                height={1024}
              />
            </section>

            <section className="walk-scene walk-scene-blue" data-walk="scene-blue">
              <div className="walk-copy">
                <h2>My favorite color is blue.</h2>
              </div>
            </section>

            <section className="walk-scene" data-walk="scene-cucumber">
              <div className="walk-copy">
                <h2>I’m not fond of cucumbers.</h2>
              </div>
              <div className="walk-cucumber-spot">
                <div className="walk-cucumber-shadow" data-walk="cucumber-shadow" />
                <Cucumber />
              </div>
            </section>

            <section className="walk-scene" data-walk="scene-robot">
              <div className="walk-copy">
                <h2>
                  I like robotics. <br />
                  I like helping people.
                </h2>
              </div>
            </section>

            <section className="walk-scene" data-walk="scene-film">
              <div className="walk-copy">
                <h2>My favorite film.</h2>
                <p>Turn the ticket over for Uncle Ben.</p>
              </div>
              <div className="walk-ticket" data-walk="ticket">
                <MovieTicketFlip />
              </div>
            </section>

            <section className="walk-scene" data-walk="scene-globe">
              <PlacesGlobe />
            </section>

            <section className="walk-scene" data-walk="scene-wine">
              <div className="walk-copy">
                <h2>My favorite drink is ice wine.</h2>
                <p>
                  Canadian winter-frozen grapes pressed into liquid gold, naturally sweet and warm.
                  I absolutely LOVE it.
                </p>
              </div>
              <div className="walk-snow" aria-hidden="true">
                {SNOW.map(({ left, size, duration, delay }, index) => (
                  <span
                    key={index}
                    style={{ left, width: size, height: size, animationDuration: duration, animationDelay: delay }}
                  />
                ))}
              </div>
              <div className="walk-glass" data-walk="glass">
                <Image
                  className="walk-glass-frozen"
                  src="/images/ice-wine-minimal.png"
                  sizes="(max-width: 760px) 50vw, 30vw"
                  alt="A glass of golden ice wine beside a bunch of grapes"
                  width={1042}
                  height={1509}
                />
                <Image
                  className="walk-glass-gold"
                  data-walk="gold"
                  src="/images/ice-wine-minimal.png"
                  sizes="(max-width: 760px) 50vw, 30vw"
                  alt=""
                  width={1042}
                  height={1509}
                />
              </div>
            </section>

            <section className="walk-scene" data-walk="scene-butterfly">
              <div className="walk-copy walk-copy-long">
                <h2>
                  I’m scared of butterflies, but that won’t stop me from someday building robots that
                  help people do things they never thought possible.
                </h2>
              </div>
            </section>
          </div>

          <div className="walk-cast" aria-hidden="true">
            <Robot />
            <div className="walk-dog-shadow" data-walk="dog-shadow" />
            <div className="walk-dog" data-walk="dog">
              <div className="walk-dog-body" data-walk="dog-body">
                <DogPose name="calm" />
                <DogPose name="shock" />
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="walk-baguette" data-walk="baguette" src="/images/about-walk/baguette.webp" alt="" width={264} height={128} />
            <Hand />
            <Butterfly />
          </div>
        </div>
      </div>
    </main>
  );
}
