import createGlobe from "cobe";
import { PLACES } from "./places";

type Point = { x: number; y: number };

// Tipped towards the north, so every city sits on the part of the globe in view.
const THETA = -0.34;
const SCALE = 0.98;
const CRUISE = 0.075;
const PERCH_TIME = 5.5;
const FLIGHT_TIME = 3;

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (amount: number) => amount * amount * (3 - 2 * amount);
const settle = (delta: number, rate: number) => 1 - Math.exp(-delta * rate);

// Light theme: dark land on white, multiplied onto the pale disc in the CSS.
// Dark theme: white land on black, screened over the deep one.
const look = () => {
  const dark = document.documentElement.dataset.theme === "dark";
  return {
    dark: dark ? 1 : 0,
    diffuse: dark ? 1.2 : 0.4,
    mapBrightness: dark ? 5 : 9,
    mapBaseBrightness: 0,
    baseColor: [1, 1, 1] as [number, number, number],
    markerColor: [1, 1, 1] as [number, number, number],
    glowColor: (dark ? [0.1, 0.14, 0.22] : [1, 1, 1]) as [number, number, number],
  };
};

/** He ambles past the cities and trots across the oceans. */
const paceAt = (phi: number) => {
  const centre = (((1.5 - phi / Math.PI) * 180 + 180) % 360 + 360) % 360 - 180;
  const near = Math.max(
    1 - Math.abs(centre - 112) / 42,
    1 - Math.abs(centre + 82) / 34,
  );
  return CRUISE * (0.45 + 3.6 * (1 - smooth(clamp(near * 1.8))));
};

const VECTORS = PLACES.map(({ location: [lat, lng] }) => {
  const latitude = (lat * Math.PI) / 180;
  const longitude = (lng * Math.PI) / 180 - Math.PI;
  return {
    x: -Math.cos(latitude) * Math.cos(longitude),
    y: Math.sin(latitude),
    z: Math.cos(latitude) * Math.sin(longitude),
  };
});

export function startBoard(stage: HTMLElement) {
  const get = <T extends HTMLElement = HTMLElement>(name: string) =>
    stage.querySelector<T>(`[data-board="${name}"]`)!;
  const canvas = get<HTMLCanvasElement>("canvas");
  const globeBox = get("globe");
  const orbit = get("orbit");
  const dog = get("dog");
  const dogBody = get("dog-body");
  const baguette = get("baguette");
  const poses = [get("pose-calm"), get("pose-shock")];
  const limbs = poses.map((pose) =>
    ["nf", "ff", "nh", "fh", "tail"].map((part) => pose.querySelector<HTMLElement>(`[data-part="${part}"]`)!),
  );
  const butterfly = get("butterfly");
  const wings = Array.from(butterfly.querySelectorAll<SVGGElement>("[data-wing]"));
  const labels = Array.from(stage.querySelectorAll<HTMLElement>("[data-place]"));
  const perches = Array.from(stage.querySelectorAll<HTMLElement>("[data-perch]"));
  const items = Array.from(stage.querySelectorAll<HTMLElement>("[data-depth]"));
  const depths = items.map((item) => Number(item.dataset.depth));
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");

  let radius = 1;
  let canvasSize = 1;
  let shown = 1;
  let dogWidth = 1;
  // Start just before East Asia comes round to the front.
  let phi = Math.PI * 1.5 - ((still.matches ? 108 : 52) * Math.PI) / 180;
  let spin = still.matches ? 0 : -0.9;
  let drag: { x: number; time: number } | null = null;
  let direction = -1;
  let arrive = still.matches ? 1 : 0;
  let entered = still.matches;
  let phase = 0;
  let effort = 0;
  let facing = 1;
  let lean = 0;
  let scare = 0;
  let flutter = 0;
  let perch = 0;
  let clock = 0;
  let flight = -1;
  let origin: Point = { x: 0, y: 0 };
  let pointer: Point = { x: 0, y: 0 };
  const sway: Point = { x: 0, y: 0 };
  let cursor: Point | null = null;
  let bounds = stage.getBoundingClientRect();
  let frame = 0;
  let last = 0;

  const measure = () => {
    radius = globeBox.offsetWidth / 2;
    canvasSize = Math.max(1, canvas.offsetWidth);
    // Only the part of the sphere above the fold is drawn.
    const top = globeBox.offsetTop + canvas.offsetTop;
    shown = clamp((stage.clientHeight - top) / canvasSize, 0.2, 1);
    canvas.style.height = `${canvasSize * shown}px`;
    canvas.style.clipPath = `circle(${(radius - 0.5).toFixed(1)}px at 50% ${(canvasSize / 2).toFixed(1)}px)`;
    dogWidth = dog.offsetWidth;
  };
  measure();

  // The sphere is large, so its pixel count is capped to keep every frame quick.
  const density = Math.min(2, window.devicePixelRatio || 1, 1700 / canvasSize);
  const framing = () => ({
    width: canvasSize,
    height: canvasSize * shown,
    scale: SCALE / shown,
    offset: [0, canvasSize * (1 - shown) * density * (shown / SCALE)] as [number, number],
  });
  const globe = createGlobe(canvas, {
    devicePixelRatio: density,
    ...framing(),
    phi,
    theta: THETA,
    mapSamples: 26000,
    markerElevation: 0,
    markers: [],
    ...look(),
  });

  const perchPoint = (index: number): Point => {
    const box = perches[index].getBoundingClientRect();
    return { x: box.left - bounds.left, y: box.top - bounds.top };
  };
  const takeOff = () => {
    if (flight >= 0 || still.matches) return;
    origin = perchPoint(perch);
    flight = 0;
    perch = (perch + 1) % perches.length;
  };
  const surprise = () => {
    if (scare <= 0) scare = 1.15;
  };

  const draw = (time: number) => {
    frame = requestAnimationFrame(draw);
    const delta = clamp(last ? (time - last) / 1000 : 0.016, 0.001, 0.05);
    last = time;
    const seconds = time / 1000;
    const calm = still.matches;

    // Read layout first, write after.
    bounds = stage.getBoundingClientRect();
    const dogBox = dogBody.getBoundingClientRect();
    const target = perchPoint(perch);
    const head: Point = {
      x: dogBox.left - bounds.left + dogBox.width * (facing > 0 ? 0.76 : 0.24),
      y: dogBox.top - bounds.top + dogBox.height * 0.2,
    };

    // Globe: cruises on its own, coasts after you let go
    if (entered) arrive += (1 - arrive) * settle(delta, 2.1);
    if (!drag) spin += ((calm ? 0 : paceAt(phi) * direction) - spin) * settle(delta, 1.7);
    phi += spin * delta;
    globe.update({ ...framing(), phi, ...look() });
    const cosine = Math.cos(phi);
    const sine = Math.sin(phi);
    labels.forEach((label, index) => {
      const { x, y, z } = VECTORS[index];
      const inward = cosine * z - sine * x;
      const depth = Math.sin(THETA) * y + Math.cos(THETA) * inward;
      const across = (cosine * x + sine * z) * radius;
      const up = (Math.cos(THETA) * y - Math.sin(THETA) * inward) * radius;
      const opacity = smooth(clamp((depth - 0.22) / 0.26));
      label.style.transform = `translate3d(${across.toFixed(1)}px,${(-up).toFixed(1)}px,0)`;
      label.style.opacity = opacity.toFixed(3);
    });

    // Dog: his legs match the ground moving under him
    const ground = -spin * radius;
    const pace = clamp(Math.abs(ground) / (dogWidth * 0.7));
    phase += ((ground * delta) / dogWidth) * 8.5;
    effort += ((scare > 0 ? 0.15 : Math.min(1, 0.35 + pace) * clamp(Math.abs(ground) / 8)) - effort) * settle(delta, 9);
    const wanted = Math.abs(ground) < 6 ? Math.sign(facing) || 1 : Math.sign(ground);
    facing += (wanted - facing) * settle(delta, 11);
    lean += (clamp(ground / (dogWidth * 7), -1, 1) * -7 - lean) * settle(delta, 3);
    orbit.style.transform = `rotate(${(lean - (1 - arrive) * 62).toFixed(3)}deg)`;

    scare = Math.max(0, scare - delta);
    const shocked = scare > 0;
    const jolt = shocked ? clamp((1.15 - scare) / 0.95) : 0;
    const leap = Math.sin(clamp(jolt / 0.42) * Math.PI) * dogWidth * 0.11;
    const bob = Math.abs(Math.sin(phase)) * dogWidth * 0.014 * effort;
    dogBody.style.transform = `translate3d(0,${(-leap - bob).toFixed(2)}px,0) scaleX(${(-facing).toFixed(3)}) rotate(${(Math.sin(phase * 2) * effort * 0.7).toFixed(2)}deg)`;
    poses[0].style.visibility = shocked ? "hidden" : "visible";
    poses[1].style.visibility = shocked ? "visible" : "hidden";
    baguette.style.visibility = shocked ? "visible" : "hidden";
    if (shocked) {
      const toss = Math.sin(jolt * Math.PI) * dogWidth * 0.36;
      baguette.style.transform = `translate3d(${(dogWidth * 0.33 * facing).toFixed(1)}px,${(-toss - leap * (1 - jolt)).toFixed(1)}px,0) rotate(${(6 + smooth(jolt) * 360 * facing).toFixed(1)}deg)`;
    }
    const legs = limbs[shocked ? 1 : 0];
    const reach = 17 * effort;
    legs[0].style.transform = `rotate(${(Math.sin(phase) * reach).toFixed(2)}deg)`;
    legs[1].style.transform = `rotate(${(-Math.sin(phase) * reach).toFixed(2)}deg)`;
    legs[2].style.transform = `rotate(${(-Math.sin(phase + 0.5) * reach).toFixed(2)}deg)`;
    legs[3].style.transform = `rotate(${(Math.sin(phase + 0.5) * reach).toFixed(2)}deg)`;
    legs[4].style.transform = `rotate(${(shocked || calm ? 5 : Math.sin(seconds * 6.5) * 6).toFixed(2)}deg)`;

    // Objects drift a little against the cursor, nearer ones further
    if (!calm) {
      sway.x += (pointer.x - sway.x) * settle(delta, 4);
      sway.y += (pointer.y - sway.y) * settle(delta, 4);
      items.forEach((item, index) => {
        const float = Math.sin(seconds * 0.8 + index * 2.1) * 4;
        item.style.transform = `translate3d(${(-sway.x * depths[index]).toFixed(2)}px,${(-sway.y * depths[index] * 0.7 + float).toFixed(2)}px,0)`;
      });
    }

    // Butterfly: rests on your things, and crosses right over the dog between them
    let place = target;
    let busy = 0;
    if (flight >= 0) {
      flight += delta / FLIGHT_TIME;
      const along = smooth(clamp(flight));
      const crossing = Math.min(origin.x, target.x) < head.x && Math.max(origin.x, target.x) > head.x;
      const middle: Point = crossing
        ? { x: head.x * 2 - (origin.x + target.x) / 2, y: (head.y - 46) * 2 - (origin.y + target.y) / 2 }
        : { x: (origin.x + target.x) / 2 - 90, y: (origin.y + target.y) / 2 - 60 };
      const back = 1 - along;
      busy = Math.sin(clamp(flight) * Math.PI);
      place = {
        x: back * back * origin.x + 2 * back * along * middle.x + along * along * target.x + Math.sin(seconds * 5) * 9 * busy,
        y: back * back * origin.y + 2 * back * along * middle.y + along * along * target.y + Math.cos(seconds * 7) * 8 * busy,
      };
      if (crossing && Math.hypot(place.x - head.x, place.y - head.y) < dogWidth * 0.42 && flight < 0.75) surprise();
      if (flight >= 1) {
        flight = -1;
        clock = 0;
      }
    } else if (entered) {
      clock += delta;
      if (clock > PERCH_TIME) takeOff();
      if (cursor && clock > 0.6 && Math.hypot(cursor.x - target.x, cursor.y - target.y) < 54) takeOff();
    }
    flutter += delta * (flight >= 0 ? 21 : 2);
    const open = calm ? 0.9 : flight >= 0 ? 0.6 + Math.sin(flutter) * 0.4 : 0.72 + Math.sin(flutter) * 0.24;
    butterfly.style.transform = `translate3d(${place.x.toFixed(1)}px,${(place.y - 14).toFixed(1)}px,0) rotate(${(12 + Math.sin(seconds * 3) * 9 * busy).toFixed(1)}deg)`;
    wings[0].setAttribute("transform", `scale(${open.toFixed(3)} 1)`);
    wings[1].setAttribute("transform", `scale(${(-open).toFixed(3)} 1)`);
  };

  const onDown = (event: PointerEvent) => {
    drag = { x: event.clientX, time: event.timeStamp };
    canvas.setPointerCapture(event.pointerId);
  };
  const onDrag = (event: PointerEvent) => {
    if (!drag) return;
    const elapsed = Math.max(8, event.timeStamp - drag.time) / 1000;
    const turned = (event.clientX - drag.x) / radius;
    spin += (clamp(turned / elapsed, -5, 5) - spin) * 0.55;
    if (Math.abs(turned) > 0.004) direction = Math.sign(turned);
    drag = { x: event.clientX, time: event.timeStamp };
  };
  const onUp = () => {
    drag = null;
  };
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    cursor = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    pointer = { x: (cursor.x / bounds.width) * 2 - 1, y: (cursor.y / bounds.height) * 2 - 1 };
  };
  const onLeave = () => {
    cursor = null;
    pointer = { x: 0, y: 0 };
  };
  const onDogEnter = (event: PointerEvent) => {
    if (event.pointerType === "mouse") surprise();
  };

  const seen = new IntersectionObserver(
    ([entry]) => {
      // Nothing runs while the first section fills the screen.
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(draw);
      if (entry.intersectionRatio > 0.45 && !stage.classList.contains("is-in")) {
        stage.classList.add("is-in");
        entered = true;
      }
    },
    { threshold: [0, 0.5] },
  );
  seen.observe(stage);
  const resize = new ResizeObserver(measure);
  resize.observe(stage);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onDrag);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerleave", onLeave);
  dog.addEventListener("pointerenter", onDogEnter);
  dog.addEventListener("click", surprise);

  return () => {
    cancelAnimationFrame(frame);
    seen.disconnect();
    resize.disconnect();
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onDrag);
    canvas.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("pointercancel", onUp);
    stage.removeEventListener("pointermove", onMove);
    stage.removeEventListener("pointerleave", onLeave);
    dog.removeEventListener("pointerenter", onDogEnter);
    dog.removeEventListener("click", surprise);
    globe.destroy();
  };
}
