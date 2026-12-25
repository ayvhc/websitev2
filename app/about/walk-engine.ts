import { STOPS, clamp, lerp, readTimeline, restingPoint, smooth, span } from "./walk-timeline";

type Point = { x: number; y: number };

const ROBOT = 3;
const FILM = 4;
const GLOBE = 5;
const WINE = 6;
const FINALE = 7;
// Height of the shoulder joint above the ground at full size, in pixels.
const SHOULDER = 97;

// Where the dog stands at each stop, as a share of the screen width.
const DOG_WIDE = [0.44, 0.44, 0.38, 0.47, 0.25, 0.7, 0.36, 0.36];
const DOG_NARROW = [0.26, 0.5, 0.34, 0.56, 0.32, 0.5, 0.33, 0.36];

export function startWalk(shell: HTMLElement, stage: HTMLElement) {
  const get = <T extends HTMLElement = HTMLElement>(name: string) =>
    stage.querySelector<T>(`[data-walk="${name}"]`)!;
  const world = get("world");
  const scenes = STOPS.map(({ id }) => get(`scene-${id}`));
  const copies = scenes.map((scene) => scene.querySelector<HTMLElement>(".walk-copy")!);
  const flood = get("flood");
  const dog = get("dog");
  const dogBody = get("dog-body");
  const dogShadow = get("dog-shadow");
  const poses = [get("pose-calm"), get("pose-shock")];
  const limbs = poses.map((pose) =>
    ["nf", "ff", "nh", "fh", "tail"].map((part) => pose.querySelector<HTMLElement>(`[data-part="${part}"]`)!),
  );
  const baguette = get("baguette");
  const cucumber = get("cucumber");
  const cucumberShadow = get("cucumber-shadow");
  const rover = get("rover");
  const wheels = Array.from(rover.querySelectorAll<SVGGElement>("[data-wheel]"));
  const upperArm = get("arm-upper");
  const foreArm = get("arm-fore");
  const hand = get("hand");
  const butterfly = get("butterfly");
  const wings = Array.from(butterfly.querySelectorAll<SVGGElement>("[data-wing]"));
  const ticket = get("ticket");
  const portrait = get("portrait");
  const glass = get("glass");
  const gold = get("gold");
  const globe = get("globe");
  const hint = get("hint");
  const prints = Array.from(stage.querySelectorAll<HTMLElement>(".walk-print"));

  let W = 1;
  let H = 1;
  let ground = 1;
  let dogWidth = 1;
  let globeSize = 1;
  let arm = 1;
  let build = 1;
  let shoulderHeight = SHOULDER;
  let narrow = false;
  let stops = DOG_WIDE;
  let perch: Point = { x: 0, y: 0 };
  let rim: Point = { x: 0, y: 0 };
  let globeX = 0;

  const centreIn = (element: HTMLElement, scene: HTMLElement) => {
    let x = element.offsetWidth / 2;
    let y = 0;
    let node: HTMLElement | null = element;
    while (node && node !== scene) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    return { x, y };
  };

  const measure = () => {
    W = stage.clientWidth;
    H = stage.clientHeight;
    narrow = W < 760;
    stops = narrow ? DOG_NARROW : DOG_WIDE;
    build = narrow ? 0.62 : 1;
    shoulderHeight = SHOULDER * build;
    ground = H * 0.755;
    dogWidth = Math.min(clamp(W * 0.262, 172, 420), H * 0.46);
    globeSize = Math.min(H * 0.44, W * 0.62);
    stage.style.setProperty("--ground", `${ground}px`);
    stage.style.setProperty("--dog", `${dogWidth}px`);
    stage.style.setProperty("--globe", `${globeSize}px`);
    const reach = Math.hypot(W * stops[ROBOT] + dogWidth * 0.33 - W * roverStop() + dogWidth * 0.1, dogWidth * 0.2);
    arm = reach * 0.6;
    stage.style.setProperty("--arm", `${arm / build}px`);
    const frame = centreIn(portrait, scenes[0]);
    perch = { x: frame.x + portrait.offsetWidth * 0.36, y: frame.y - 13 };
    const stem = centreIn(glass, scenes[WINE]);
    rim = { x: stem.x - glass.offsetWidth * 0.2, y: stem.y - 10 };
    globeX = centreIn(globe, scenes[GLOBE]).x;
  };
  const roverStop = () => (narrow ? 0.17 : 0.17);

  const place = (element: HTMLElement, x: number, y: number, rest = "") => {
    element.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) ${rest}`;
  };
  const show = (element: HTMLElement, visible: boolean) => {
    const value = visible ? "visible" : "hidden";
    if (element.style.visibility !== value) element.style.visibility = value;
  };

  let screens = shell.scrollTop / Math.max(1, stage.clientHeight);
  let lastWorldX = Number.NaN;
  let lastCamera = Number.NaN;
  let effort = 0;
  let facing = 1;
  let phase = 0;
  let swing = 0;
  let swingSpeed = 0;
  let flutter = 0;
  let lastTime = 0;
  let frame = 0;

  const placeRover = (x: number, wrist: Point, handTurn: number) => {
    const shoulder = { x, y: ground - shoulderHeight };
    const dx = wrist.x - shoulder.x;
    const dy = wrist.y - shoulder.y;
    const distance = clamp(Math.hypot(dx, dy), 12, arm * 1.98);
    const aim = Math.atan2(dy, dx);
    const bend = Math.acos(clamp(distance / (2 * arm), -1, 1));
    // The elbow always folds upwards, whichever way the arm reaches.
    const upper = aim + (dx >= 0 ? -bend : bend);
    const elbow = { x: shoulder.x + Math.cos(upper) * arm, y: shoulder.y + Math.sin(upper) * arm };
    const end = { x: shoulder.x + Math.cos(aim) * distance, y: shoulder.y + Math.sin(aim) * distance };
    const fore = Math.atan2(end.y - elbow.y, end.x - elbow.x);
    place(rover, x, ground, `scale(${build})`);
    place(upperArm, shoulder.x, shoulder.y, `rotate(${upper}rad) scale(${build})`);
    place(foreArm, elbow.x, elbow.y, `rotate(${fore}rad) scale(${build})`);
    place(hand, end.x, end.y, `rotate(${handTurn}deg) scale(${build})`);
    wheels.forEach((wheel) => wheel.setAttribute("transform", `rotate(${((x / (26 * build)) * 180) / Math.PI})`));
    return end;
  };

  const draw = (time: number) => {
    frame = requestAnimationFrame(draw);
    const seconds = time / 1000;
    const delta = clamp(lastTime ? seconds - lastTime : 0.016, 0.001, 0.05);
    lastTime = seconds;

    const target = shell.scrollTop / H;
    screens += (target - screens) * (1 - Math.exp(-delta * 9));
    if (Math.abs(target - screens) < 0.00005) screens = target;

    const now = readTimeline(screens);
    const { camera, stop, eased } = now;
    const next = Math.min(stop + 1, STOPS.length - 1);
    const shift = Number.isNaN(lastCamera) ? 0 : (camera - lastCamera) / delta;
    lastCamera = camera;

    place(world, -camera * W, 0);
    scenes.forEach((scene, index) => {
      const away = index - camera;
      const visible = Math.abs(away) < 1.02;
      show(scene, visible);
      if (!visible) return;
      // Words travel a little faster than the objects, so they clear the way.
      copies[index].style.transform = `translate3d(${(away * W * 0.16).toFixed(1)}px,0,0)`;
      let opacity = 1 - span(Math.abs(away), 0.12, 0.62);
      if (index === 1) opacity *= span(now.held(1), 0.02, 0.3);
      copies[index].style.opacity = opacity.toFixed(3);
    });
    hint.style.opacity = (1 - clamp(screens * 5)).toFixed(3);

    // Dog
    const onGlobe = span(now.arriving(GLOBE), 0.6, 0.9) * (1 - span(now.leaving(GLOBE), 0.12, 0.6));
    const startle = now.held(2);
    const fright = now.held(FINALE);
    const jump = Math.sin(clamp((startle - 0.27) / 0.16) * Math.PI);
    let dogX = lerp(stops[stop], stops[next], eased) * W;
    if (stop === GLOBE) dogX = lerp(globeX, stops[next] * W, eased);
    if (next === GLOBE && stop < GLOBE) dogX = lerp(stops[stop] * W, globeX, eased);
    dogX -= span(startle, 0.27, 0.43) * dogWidth * 0.16 * (stop === 2 ? 1 - eased : 1) * (stop > 2 ? 0 : 1);
    dogX -= span(fright, 0.12, 0.42) * W * (narrow ? 0.04 : 0.1);
    const dogScale = lerp(1, 0.6, onGlobe);
    const settled = onGlobe * globeSize;
    const hop = Math.sin(clamp(onGlobe) * Math.PI) * H * 0.05;
    const dogY = ground + 3 - settled - hop - Math.max(0, jump) * dogWidth * 0.17;

    const worldX = camera * W + dogX;
    const step = Number.isNaN(lastWorldX) ? 0 : worldX - lastWorldX;
    lastWorldX = worldX;
    const pace = clamp(Math.abs(step) / delta / (dogWidth * 0.9));
    effort += (Math.max(pace, onGlobe * 0.62) - effort) * (1 - Math.exp(-delta * 10));
    phase += (step / dogWidth) * 8.5 + onGlobe * delta * 6.5;
    // He turns round when you scroll back, except mid-scene.
    const wanted = step < -0.6 && eased > 0.02 && eased < 0.98 ? -1 : step > 0.2 || eased <= 0.02 ? 1 : facing > 0 ? 1 : -1;
    facing += (wanted - facing) * (1 - Math.exp(-delta * 12));

    const handover = now.held(ROBOT);
    const dropped = startle > 0.27 && !(stop > ROBOT || (stop === ROBOT && handover > 0.6));
    const afraid = stop === FINALE && fright > 0.12 && fright < 0.7;
    const shocked = dropped || afraid;
    show(poses[0], !shocked);
    show(poses[1], shocked);

    const tremble = afraid ? Math.sin(seconds * 46) * 1.1 : 0;
    const bob = Math.abs(Math.sin(phase)) * -dogWidth * 0.014 * effort;
    place(dog, dogX + tremble, dogY + bob, `scale(${dogScale.toFixed(4)})`);
    dogBody.style.transform = `scaleX(${(-facing).toFixed(3)}) rotate(${(Math.sin(phase * 2) * effort * 0.7).toFixed(2)}deg)`;
    dogShadow.style.transform = `translate3d(${dogX.toFixed(1)}px,${(ground + 2).toFixed(1)}px,0) scale(${(1 - Math.max(0, jump) * 0.25).toFixed(3)})`;
    dogShadow.style.opacity = (1 - clamp(onGlobe * 2)).toFixed(3);
    const legs = limbs[shocked ? 1 : 0];
    const reach = 17 * effort;
    legs[0].style.transform = `rotate(${(Math.sin(phase) * reach).toFixed(2)}deg)`;
    legs[1].style.transform = `rotate(${(-Math.sin(phase) * reach).toFixed(2)}deg)`;
    legs[2].style.transform = `rotate(${(-Math.sin(phase + 0.5) * reach).toFixed(2)}deg)`;
    legs[3].style.transform = `rotate(${(Math.sin(phase + 0.5) * reach).toFixed(2)}deg)`;
    const joy = stop === ROBOT && handover > 0.6 ? 2.2 : 1;
    legs[4].style.transform = `rotate(${(shocked ? 7 : Math.sin(seconds * 6.5 * joy) * 6).toFixed(2)}deg)`;

    const mouth: Point = { x: dogX + dogWidth * 0.33, y: ground - dogWidth * 0.3 };

    // Blue: a dot on the line that he walks into, and that is left behind
    const bloom = lerp(span(now.arriving(1), 0.72, 1) * 0.12, 1, span(now.held(1), 0, 0.42));
    const drain = 1 - span(now.leaving(1), 0, 0.62);
    const spread = smooth(clamp(bloom * drain));
    const floodVisible = camera > 0.2 && camera < 2.2;
    show(flood, floodVisible);
    if (floodVisible) {
      const dotX = (1 - camera) * W + W * (narrow ? 0.86 : 0.62);
      const radius = 8 + spread * Math.hypot(Math.max(dotX, W - dotX), ground) * 1.02;
      flood.style.clipPath = `circle(${radius.toFixed(1)}px at ${dotX.toFixed(1)}px ${ground.toFixed(1)}px)`;
    }
    const reachedX = worldX - dogWidth * 0.3;
    prints.forEach((print, index) => {
      const at = W * (narrow ? 1.86 : 1.62) + (index + 0.5) * ((W * 0.72) / prints.length);
      print.style.left = `${at}px`;
      print.classList.toggle("is-pressed", reachedX > at);
    });

    // Cucumber
    const fall = clamp((startle - 0.04) / 0.24);
    const bounce = Math.abs(Math.sin(clamp((startle - 0.28) / 0.2) * Math.PI)) * 0.05;
    const drop = (1 - fall * fall) * 1.3 + bounce;
    cucumber.style.transform = `translate3d(0,${(-drop * ground).toFixed(1)}px,0) rotate(${((1 - fall) * -70 + Math.sin(clamp((startle - 0.28) / 0.3) * Math.PI * 3) * (1 - clamp((startle - 0.28) / 0.3)) * 7).toFixed(2)}deg)`;
    cucumberShadow.style.opacity = (fall * fall * (1 - bounce * 8)).toFixed(3);

    // Robot: brings the baguette back, then catches the butterfly
    const helping = camera > 2.6 && camera < 4;
    const catching = camera > 6.4;
    [rover, upperArm, foreArm, hand].forEach((part) => show(part, helping || catching));
    const grasp = dogWidth * 0.1;
    let grip: Point | null = null;
    let landing: Point | null = null;
    if (helping) {
      const enter = lerp(span(now.arriving(ROBOT), 0.72, 1) * 0.55, 1, span(handover, 0, 0.2));
      const x = lerp(narrow ? -1 : -0.62, roverStop(), enter) * W - (camera > ROBOT ? camera - ROBOT : 0) * W;
      const carry = { x: x + arm * 1.62, y: ground - shoulderHeight - arm * 0.56 };
      const give = { x: mouth.x + grasp, y: mouth.y - 38 * build };
      const amount = span(handover, 0.2, 0.56) * (1 - span(handover, 0.66, 0.96));
      const wrist = {
        x: lerp(carry.x, give.x, amount),
        y: lerp(carry.y, give.y, amount) - Math.sin(amount * Math.PI) * arm * 0.12,
      };
      grip = placeRover(x, wrist, 0);
      hand.classList.toggle("is-open", handover > 0.6);
    } else if (catching) {
      const enter = span(lerp(now.arriving(FINALE) * 0.25, 1, fright), 0.12, 0.5);
      const x = lerp(1.35, narrow ? 0.86 : 0.83, enter) * W;
      const offer = { x: W * (narrow ? 0.64 : 0.6), y: ground - H * (narrow ? 0.2 : 0.22) };
      const fold = { x: x - arm * 0.6, y: ground - shoulderHeight - arm * 0.6 };
      const amount = span(fright, 0.34, 0.58);
      const end = placeRover(
        x,
        { x: lerp(fold.x, offer.x, amount) , y: lerp(fold.y, offer.y, amount) + Math.sin(seconds * 1.4) * 1.5 },
        90,
      );
      hand.classList.remove("is-open");
      landing = { x: end.x - 34 * build, y: end.y - 24 * build - 6 };
    }

    // Baguette, whenever it is not simply in his mouth
    const falling = clamp((startle - 0.27) / 0.17);
    if (afraid) {
      show(baguette, true);
      place(baguette, mouth.x + tremble, mouth.y, "rotate(6deg)");
    } else if (dropped && camera < 2.75) {
      const from = { x: stops[2] * W + dogWidth * 0.33, y: ground - dogWidth * 0.3 };
      const to = { x: stops[2] * W + dogWidth * 0.52, y: ground - dogWidth * 0.045 };
      show(baguette, true);
      place(
        baguette,
        lerp(from.x, to.x, falling) - (camera - 2) * W,
        lerp(from.y, to.y, falling * falling) - Math.sin(falling * Math.PI) * dogWidth * 0.12,
        `rotate(${(6 + falling * 369).toFixed(1)}deg)`,
      );
    } else if (dropped && grip) {
      show(baguette, true);
      place(baguette, grip.x - grasp, grip.y + 38 * build, `rotate(${(6 + shift * 4).toFixed(1)}deg)`);
    } else {
      show(baguette, false);
    }

    // Ticket hangs on a thread and swings with your scrolling
    swingSpeed += (-swing * 34 - swingSpeed * 3.2 + shift * 46) * delta;
    swing = clamp(swing + swingSpeed * delta, -14, 14);
    if (Math.abs(camera - FILM) < 1.02) {
      ticket.style.transform = `rotate(${(swing + Math.sin(seconds * 1.1) * 0.7).toFixed(3)}deg)`;
    }

    // Ice wine turns from frozen to gold
    const melt = span(now.held(WINE), 0.08, 0.72);
    gold.style.clipPath = `inset(${((1 - melt) * 100).toFixed(1)}% 0 0 0)`;

    // Butterfly: there from the start, always just ahead of him
    const spots: Point[] = [
      perch,
      { x: W * 0.84, y: H * 0.3 },
      { x: W * 0.86, y: H * 0.36 },
      { x: W * 0.87, y: H * (narrow ? 0.42 : 0.3) },
      { x: W * 0.93, y: H * 0.24 },
      { x: W * (narrow ? 0.88 : 0.9), y: H * (narrow ? 0.4 : 0.26) },
      rim,
      { x: W * 0.76, y: H * 0.52 },
    ];
    const still = [1, 0, 0, 0, 0, 0, 1, 0];
    const travel = smooth(clamp(eased * 1.15 - 0.05));
    let restful = lerp(still[stop], still[next], travel);
    restful = stop !== next && still[stop] !== still[next] ? Math.pow(restful, 3) : restful;
    const fly: Point = {
      x: lerp(spots[stop].x, spots[next].x, travel),
      y: lerp(spots[stop].y, spots[next].y, travel) - Math.sin(travel * Math.PI) * H * 0.07,
    };
    if (landing) {
      const settle = span(fright, 0.46, 0.7);
      const circle = span(fright, 0, 0.2) * (1 - settle);
      const angle = fright * 15;
      fly.x = lerp(fly.x + Math.cos(angle) * W * 0.08 * circle - circle * W * 0.07, landing.x, settle);
      fly.y = lerp(fly.y + Math.sin(angle * 1.3) * H * 0.05 * circle, landing.y, settle);
      restful = Math.pow(settle, 4);
    }
    const drift = 1 - restful;
    fly.x += (Math.sin(seconds * 1.7) * 15 + Math.sin(seconds * 3.1) * 6) * drift;
    fly.y += (Math.cos(seconds * 2.3) * 13 + Math.sin(seconds * 4.7) * 4) * drift;
    flutter += delta * lerp(2.1, 21, drift);
    const open = restful > 0.9 ? 0.55 + Math.sin(flutter) * 0.42 : 0.6 + Math.sin(flutter) * 0.4;
    place(butterfly, fly.x, fly.y, `rotate(${(Math.sin(seconds * 1.7) * 9 * drift + 12).toFixed(2)}deg)`);
    wings[0].setAttribute("transform", `scale(${open.toFixed(3)} 1)`);
    wings[1].setAttribute("transform", `scale(${(-open).toFixed(3)} 1)`);
    butterfly.classList.toggle("on-blue", spread > 0.55);
  };

  const resize = new ResizeObserver(measure);
  resize.observe(stage);
  measure();
  frame = requestAnimationFrame(draw);

  const goTo = (index: number) => {
    shell.scrollTo({ top: restingPoint(clamp(index, 0, STOPS.length - 1)) * H, behavior: "smooth" });
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const here = readTimeline(shell.scrollTop / H);
    const current = Math.round(here.camera);
    goTo(current + (event.key === "ArrowRight" ? 1 : -1));
  };
  // Tabbing to something further along the walk takes you there.
  const onFocus = (event: FocusEvent) => {
    const element = event.target as HTMLElement;
    if (!element.matches(":focus-visible")) return;
    const index = scenes.findIndex((scene) => scene.contains(element));
    if (index >= 0 && Math.abs(readTimeline(shell.scrollTop / H).camera - index) > 0.05) goTo(index);
  };
  window.addEventListener("keydown", onKey);
  stage.addEventListener("focusin", onFocus);

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    window.removeEventListener("keydown", onKey);
    stage.removeEventListener("focusin", onFocus);
  };
}
