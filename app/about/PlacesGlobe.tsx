"use client";

import createGlobe, { type Marker } from "cobe";
import { type PointerEvent, useEffect, useRef, useState } from "react";

type Place = { name: string; location: [number, number] };

const PLACES: Place[] = [
  { name: "Taiwan", location: [23.7, 121] },
  { name: "Shanghai", location: [31.23, 121.47] },
  { name: "Shenzhen", location: [22.54, 114.06] },
  { name: "Beijing", location: [39.9, 116.4] },
  { name: "Hong Kong", location: [22.32, 114.17] },
  { name: "Ho Chi Minh City", location: [10.82, 106.63] },
  { name: "Singapore", location: [1.35, 103.82] },
  { name: "Jakarta", location: [-6.2, 106.82] },
  { name: "Champaign", location: [40.12, -88.24] },
  { name: "New York", location: [40.71, -74.01] },
];

const MARKERS: Marker[] = PLACES.map(({ location }) => ({ location, size: 0.045 }));
const THETA = 0.19;
const SCALE = 0.94;
const TURN = Math.PI * 2;

const look = (dark: boolean) => ({
  dark: dark ? 1 : 0,
  diffuse: dark ? 1.35 : 1.8,
  mapBrightness: dark ? 3.4 : 4.8,
  mapBaseBrightness: dark ? 0.05 : 0.018,
  baseColor: (dark ? [0.6, 0.7, 0.84] : [1, 1, 1]) as [number, number, number],
  markerColor: (dark ? [0.62, 0.8, 1] : [0.05, 0.3, 0.79]) as [number, number, number],
  glowColor: (dark ? [0.1, 0.15, 0.22] : [0.94, 0.96, 1]) as [number, number, number],
});

const facing = ([, longitude]: Place["location"]) => Math.PI * 1.5 - (longitude * Math.PI) / 180;

// Where a place sits on the drawn sphere, from -1 to 1, and how far forward.
function project([lat, lng]: Place["location"], phi: number) {
  const latitude = (lat * Math.PI) / 180;
  const longitude = (lng * Math.PI) / 180 - Math.PI;
  const x = -Math.cos(latitude) * Math.cos(longitude);
  const y = Math.sin(latitude);
  const z = Math.cos(latitude) * Math.sin(longitude);
  const inward = Math.cos(phi) * z - Math.sin(phi) * x;
  return {
    x: Math.cos(phi) * x + Math.sin(phi) * z,
    y: Math.cos(THETA) * y - Math.sin(THETA) * inward,
    depth: Math.sin(THETA) * y + Math.cos(THETA) * inward,
  };
}

export function PlacesGlobe() {
  const holderRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const chosenRef = useRef(false);
  const dragRef = useRef<{ x: number; phi: number } | null>(null);
  const phiRef = useRef(facing(PLACES[0].location));

  const choose = (index: number) => {
    chosenRef.current = true;
    activeRef.current = index;
    dragRef.current = null;
    setActive(index);
  };

  useEffect(() => {
    const holder = holderRef.current;
    const canvas = canvasRef.current;
    if (!holder || !canvas) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = Math.max(1, canvas.offsetWidth);
    let frame = 0;
    let last = 0;
    let nextTour = 0;
    let free = false;

    const globe = createGlobe(canvas, {
      devicePixelRatio: Math.min(2, window.devicePixelRatio || 1),
      width,
      height: width,
      phi: phiRef.current,
      theta: THETA,
      mapSamples: 16000,
      markerElevation: 0.02,
      scale: SCALE,
      markers: MARKERS,
      ...look(document.documentElement.dataset.theme === "dark"),
    });

    const render = (time: number) => {
      frame = requestAnimationFrame(render);
      const delta = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
      last = time;

      if (!chosenRef.current && !still.matches && time > nextTour) {
        if (nextTour) {
          activeRef.current = (activeRef.current + 1) % PLACES.length;
          setActive(activeRef.current);
        }
        nextTour = time + 2600;
      }
      if (dragRef.current) free = true;
      else if (!free) {
        const goal = facing(PLACES[activeRef.current].location);
        const gap = ((((goal - phiRef.current) % TURN) + TURN * 1.5) % TURN) - Math.PI;
        phiRef.current += gap * (still.matches ? 1 : 1 - Math.exp(-delta * 4.2));
      }

      globe.update({
        width,
        height: width,
        phi: phiRef.current,
        ...look(document.documentElement.dataset.theme === "dark"),
      });

      const label = labelRef.current;
      if (label) {
        const point = project(PLACES[activeRef.current].location, phiRef.current);
        const radius = (width / 2) * 0.82 * SCALE;
        label.style.transform = `translate3d(${(point.x * radius).toFixed(1)}px,${(-point.y * radius).toFixed(1)}px,0) translate(-50%,-165%)`;
        label.style.opacity = Math.max(0, Math.min(1, (point.depth - 0.2) / 0.25)).toFixed(2);
      }
    };

    // Only spend GPU time while the globe is on screen.
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      nextTour = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(render);
    });
    visible.observe(holder);
    const resize = new ResizeObserver(() => {
      width = Math.max(1, canvas.offsetWidth);
    });
    resize.observe(canvas);
    const release = () => {
      free = false;
    };
    holder.addEventListener("walk:choose", release);

    return () => {
      cancelAnimationFrame(frame);
      visible.disconnect();
      resize.disconnect();
      holder.removeEventListener("walk:choose", release);
      globe.destroy();
    };
  }, []);

  const pick = (index: number) => {
    choose(index);
    holderRef.current?.dispatchEvent(new Event("walk:choose"));
  };
  const endDrag = (event: PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <>
      <div className="walk-copy">
        <h2>I’m usually somewhere here.</h2>
        <ul className="walk-places">
          {PLACES.map(({ name }, index) => (
            <li key={name}>
              <button
                type="button"
                aria-pressed={active === index}
                onClick={() => pick(index)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") pick(index);
                }}
                onFocus={() => pick(index)}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div ref={holderRef} className="walk-globe" data-walk="globe">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          onPointerDown={(event) => {
            chosenRef.current = true;
            dragRef.current = { x: event.clientX, phi: phiRef.current };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!dragRef.current) return;
            phiRef.current = dragRef.current.phi + (event.clientX - dragRef.current.x) / 180;
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        <span ref={labelRef} className="walk-globe-label" aria-hidden="true">
          {PLACES[active].name}
        </span>
      </div>
    </>
  );
}
