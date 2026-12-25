"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { startBoard } from "./board-engine";
import { MovieTicketFlip } from "./MovieTicketFlip";
import { PLACES } from "./places";
import "./about-board.css";

const PARTS = ["tail", "ff", "fh", "torso", "nh", "nf"] as const;

function DogPose({ name }: { name: "calm" | "shock" }) {
  return (
    <span className="board-pose" data-board={`pose-${name}`}>
      {PARTS.map((part) => (
        // The walking rig needs six exact, already optimised layers.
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
    </span>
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
    <svg className="board-butterfly" data-board="butterfly" viewBox="-44 -40 88 76" aria-hidden="true">
      <g data-wing>{wing}</g>
      <g data-wing>{wing}</g>
      <path className="butterfly-body" d="M0-9v26M0-9c-2-7-6-11-10-13M0-9c2-7 6-11 10-13" />
    </svg>
  );
}

export function AboutBoard() {
  const stageRef = useRef<HTMLElement>(null);
  const [wineOpen, setWineOpen] = useState(false);

  useEffect(() => (stageRef.current ? startBoard(stageRef.current) : undefined), []);

  return (
    <section ref={stageRef} id="about-board" className="board" aria-label="A few of my favorite things">
      <div className="board-globe" data-board="globe" role="img" aria-label="A globe marking the places where Adam regularly spends time">
        <canvas data-board="canvas" aria-hidden="true" />
        {PLACES.map(({ name, side }) => (
          <span key={name} className="board-place" data-place data-side={side} aria-hidden="true">
            <span>{name}</span>
          </span>
        ))}
      </div>
      <ul className="sr-only">
        {PLACES.map(({ name }) => <li key={name}>{name}</li>)}
      </ul>

      <svg className="board-arc" viewBox="-500 -500 1000 1000" role="img" aria-label="I’m usually somewhere here">
        <path id="board-arc-path" d="M-500 0A500 500 0 0 1 500 0" fill="none" />
        {/* The halo is its own layer, so it never covers a neighbouring letter. */}
        {["board-arc-halo", "board-arc-text"].map((layer) => (
          <text key={layer} className={layer}>
            <textPath href="#board-arc-path" startOffset="50%" textAnchor="middle">
              I’m usually somewhere here
            </textPath>
          </text>
        ))}
      </svg>

      <div className="board-orbit" data-board="orbit">
        <button type="button" className="board-dog" data-board="dog" aria-label="Surprise the dachshund">
          <span className="board-dog-body" data-board="dog-body">
            <DogPose name="calm" />
            <DogPose name="shock" />
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="board-baguette" data-board="baguette" src="/images/about-walk/baguette.webp" alt="" width={264} height={128} />
        </button>
      </div>

      <div className="board-item board-portrait" data-depth="14">
        <div className="board-enter">
          <div className="board-print">
            <Image
              src="/images/yihung-chen-portrait.jpg"
              sizes="(max-width: 760px) 38vw, 20vw"
              alt="Yihung Chen speaking on stage, holding a microphone"
              width={2287}
              height={4360}
            />
            <span className="board-perch" data-perch />
          </div>
        </div>
      </div>

      <div className="board-item board-ticket" data-depth="22">
        <div className="board-enter">
          <div className="board-tilt">
            <MovieTicketFlip />
            <span className="board-perch" data-perch />
          </div>
        </div>
      </div>

      <div className={`board-item board-wine${wineOpen ? " is-open" : ""}`} data-depth="30">
        <div className="board-enter">
          <button
            type="button"
            className="board-glass"
            aria-expanded={wineOpen}
            aria-controls="ice-wine-note"
            aria-label="Ice wine, my favorite drink"
            onClick={() => setWineOpen((open) => !open)}
          >
            <Image src="/images/ice-wine-minimal.png" sizes="(max-width: 760px) 32vw, 16vw" alt="" width={1042} height={1509} />
            <span className="board-perch" data-perch />
          </button>
          <div id="ice-wine-note" className="board-note" aria-hidden={!wineOpen}>
            <strong>Ice wine, my favorite drink</strong>
            <p>
              Canadian winter-frozen grapes pressed into liquid gold, naturally sweet and warm. I
              absolutely LOVE it.
            </p>
          </div>
        </div>
      </div>

      <Butterfly />
    </section>
  );
}
