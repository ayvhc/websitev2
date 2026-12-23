// Pulls the page to the next section whenever someone scrolls toward it. Wheel,
// trackpad, keys and swipes are driven from here. Native scroll snapping uses the
// same stops for whatever is left.

const STOPS = ".opera-chapter:not(.opera-film), .opera-film-stop";
// How hard the magnet pulls, per second. Arrival takes a little over a second.
const PULL = 4.6;
const KEYS: Record<string, number> = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };

export function attachSections(host: HTMLElement) {
  const stops = Array.from(host.querySelectorAll<HTMLElement>(STOPS));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let target: HTMLElement | null = null;
  let position = 0;
  let velocity = 0;
  let before = 0;
  let raf = 0;
  // Where the page last came to rest, so resizing can keep it there.
  let parked: HTMLElement | null = null;

  const topOf = (stop: HTMLElement) => {
    const top = stop.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop;
    return Math.min(Math.max(0, top), host.scrollHeight - host.clientHeight);
  };

  function rest() {
    cancelAnimationFrame(raf);
    raf = 0;
    target = null;
    velocity = 0;
    // Hand back to native snapping, which is already sitting on the stop.
    host.style.scrollSnapType = "";
    host.style.scrollBehavior = "";
  }
  function tick(now: number) {
    if (!target) return;
    const seconds = Math.min((now - before) / 1000, 0.05);
    before = now;
    const goal = topOf(target);
    // Critically damped spring, solved exactly so any frame rate feels the same.
    const offset = position - goal;
    const carry = velocity + PULL * offset;
    const decay = Math.exp(-PULL * seconds);
    position = goal + (offset + carry * seconds) * decay;
    velocity = (velocity - PULL * carry * seconds) * decay;
    if (Math.abs(position - goal) < 0.5 && Math.abs(velocity) < 10) {
      host.scrollTop = goal;
      parked = target;
      rest();
      return;
    }
    host.scrollTop = position;
    raf = requestAnimationFrame(tick);
  }
  function go(stop: HTMLElement, speed = 0) {
    parked = null;
    host.style.scrollSnapType = "none";
    host.style.scrollBehavior = "auto";
    if (reduced.matches) {
      host.scrollTop = topOf(stop);
      rest();
      parked = stop;
      return;
    }
    if (!target) {
      position = host.scrollTop;
      velocity = speed;
      before = performance.now();
      raf = requestAnimationFrame(tick);
    }
    target = stop;
  }
  // The stop one step from where the page is, or from where it is heading.
  function neighbour(direction: number, from = target ? topOf(target) : host.scrollTop) {
    return direction > 0
      ? stops.find((stop) => topOf(stop) > from + 2)
      : stops.findLast((stop) => topOf(stop) < from - 2);
  }
  // A section taller than the screen scrolls normally until its edge.
  function hasMore(direction: number) {
    if (target) return false;
    const screen = host.clientHeight;
    return stops.some((stop) => {
      const top = topOf(stop);
      const end = top + stop.offsetHeight - screen;
      if (end <= top + 2) return false;
      return direction > 0 ? host.scrollTop >= top - 2 && host.scrollTop < end - 2 : host.scrollTop > top + 2 && host.scrollTop <= end + 2;
    });
  }

  // One flick or one roll of the wheel moves one section, however long its
  // momentum runs on.
  let last = 0;
  let heading = 0;
  let pushed = 0;
  let spent = false;
  let sizes: number[] = [];
  const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);

  function wheel(event: WheelEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const size = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? host.clientHeight : 1);
    const direction = Math.sign(event.deltaY);
    const now = performance.now();
    if (now - last > 180 || direction !== heading) {
      spent = false;
      pushed = 0;
      sizes = [];
    }
    last = now;
    heading = direction;
    sizes = [...sizes.slice(-19), size];

    if (hasMore(direction)) {
      spent = true;
      parked = null;
      return;
    }
    event.preventDefault();
    if (spent) {
      // Momentum fades. A push that holds steady or grows after arrival is
      // someone still scrolling.
      const arrived = !target || Math.abs(topOf(target) - position) < host.clientHeight * 0.03;
      if (!arrived || sizes.length < 8 || size < 12 || average(sizes.slice(-5)) < average(sizes.slice(0, -5))) return;
      sizes = [];
      pushed = 0;
    }
    pushed += size;
    if (pushed < 12) return;
    spent = true;
    const stop = neighbour(direction);
    if (stop) go(stop);
  }

  function key(event: KeyboardEvent) {
    const from = event.target as HTMLElement;
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (from !== document.body && from !== host && !(host.contains(from) && from.closest("a"))) return;
    let stop: HTMLElement | undefined;
    if (event.key === "Home") stop = stops[0];
    else if (event.key === "End") stop = stops[stops.length - 1];
    else {
      const direction = event.key === " " && !from.closest("a") ? (event.shiftKey ? -1 : 1) : KEYS[event.key];
      if (!direction || hasMore(direction)) return;
      // Holding a key walks through the sections instead of racing to the end.
      if (!(event.repeat && target)) stop = neighbour(direction);
    }
    event.preventDefault();
    if (stop) go(stop);
  }

  function click(event: MouseEvent) {
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    const stop = link && stops.find((item) => `#${item.id}` === link.getAttribute("href"));
    if (!stop || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    go(stop);
  }

  // The page follows the finger, then carries on to the next section on release.
  let swipe: { x: number; y: number; from: number; start: number; moved: boolean; trail: [number, number][] } | null = null;

  let pointer = 0;
  const pointerDown = (event: PointerEvent) => { pointer = event.pointerId; };

  function touchStart(event: TouchEvent) {
    const from = target ? topOf(target) : host.scrollTop;
    if (event.touches.length !== 1 || (event.target as HTMLElement).closest("input")) {
      if (target) rest();
      parked = null;
      swipe = null;
      return;
    }
    const { clientX: x, clientY: y } = event.touches[0];
    swipe = { x, y, from, start: host.scrollTop, moved: false, trail: [] };
  }
  function touchMove(event: TouchEvent) {
    if (!swipe) return;
    const { clientX, clientY } = event.touches[0];
    const travel = swipe.y - clientY;
    if (!swipe.moved) {
      const direction = Math.sign(travel);
      if (!direction) return;
      if (event.touches.length !== 1 || !event.cancelable || Math.abs(clientX - swipe.x) > Math.abs(travel) || hasMore(direction) || !neighbour(direction, swipe.from)) {
        parked = null;
        swipe = null;
        return;
      }
      if (target) rest();
      parked = null;
      // The 3D viewer rotates with sideways drags. This one is turning the page.
      event.target?.dispatchEvent(new PointerEvent("pointercancel", { pointerId: pointer, pointerType: "touch", bubbles: true }));
      swipe.moved = true;
      swipe.start = host.scrollTop;
      host.style.scrollSnapType = "none";
      host.style.scrollBehavior = "auto";
    }
    event.preventDefault();
    host.scrollTop = swipe.start + travel;
    swipe.trail = [...swipe.trail.slice(-4), [performance.now(), clientY]];
  }
  function touchEnd() {
    if (!swipe) return;
    const { moved, from, start, trail } = swipe;
    swipe = null;
    if (!moved) return;
    const [first, latest] = [trail[0], trail[trail.length - 1]];
    const held = performance.now() - latest[0] > 90;
    const speed = held || latest[0] === first[0] ? 0 : (first[1] - latest[1]) / (latest[0] - first[0]) * 1000;
    const travel = host.scrollTop - start;
    // A quick flick decides by its direction, a slow drag by how far it went.
    const direction = Math.abs(speed) > 250 ? Math.sign(speed) : Math.abs(travel) > 45 ? Math.sign(travel) : 0;
    const back = stops.reduce((best, stop) => (Math.abs(topOf(stop) - from) < Math.abs(topOf(best) - from) ? stop : best));
    go((direction && direction === Math.sign(travel) && neighbour(direction, from)) || back, Math.max(-3000, Math.min(3000, speed)));
  }
  function resize() {
    if (!target && !swipe && parked) host.scrollTo({ top: topOf(parked), behavior: "instant" });
  }

  host.addEventListener("wheel", wheel, { passive: false });
  host.addEventListener("click", click);
  host.addEventListener("pointerdown", pointerDown, { capture: true });
  host.addEventListener("touchstart", touchStart, { passive: true });
  host.addEventListener("touchmove", touchMove, { passive: false });
  host.addEventListener("touchend", touchEnd);
  host.addEventListener("touchcancel", touchEnd);
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", key);
  return () => {
    rest();
    host.removeEventListener("wheel", wheel);
    host.removeEventListener("click", click);
    host.removeEventListener("pointerdown", pointerDown, { capture: true });
    host.removeEventListener("touchstart", touchStart);
    host.removeEventListener("touchmove", touchMove);
    host.removeEventListener("touchend", touchEnd);
    host.removeEventListener("touchcancel", touchEnd);
    window.removeEventListener("resize", resize);
    window.removeEventListener("keydown", key);
  };
}
