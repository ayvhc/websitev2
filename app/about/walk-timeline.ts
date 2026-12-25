// The walk is a list of stops. Each stop holds still for `hold` screens of
// scrolling (its own scene plays out), then the world moves on to the next.
export const STOPS = [
  { id: "adam", hold: 0.35 },
  { id: "blue", hold: 0.8 },
  { id: "cucumber", hold: 1.0 },
  { id: "robot", hold: 1.3 },
  { id: "film", hold: 0.65 },
  { id: "globe", hold: 0.95 },
  { id: "wine", hold: 0.9 },
  { id: "butterfly", hold: 1.6 },
] as const;

export const STRIDE = 1.05;

const starts: number[] = [];
let total = 0;
STOPS.forEach((stop, index) => {
  starts.push(total);
  total += stop.hold + (index < STOPS.length - 1 ? STRIDE : 0);
});

/** Scroll length of the whole walk, in screens. */
export const WALK_LENGTH = total;

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;
export const smooth = (amount: number) => amount * amount * (3 - 2 * amount);
/** Eased progress of `value` between `from` and `to`. */
export const span = (value: number, from: number, to: number) => smooth(clamp((value - from) / (to - from)));

export function readTimeline(screens: number) {
  const position = clamp(screens, 0, WALK_LENGTH);
  let stop = 0;
  while (stop < STOPS.length - 1 && position >= starts[stop + 1]) stop += 1;
  const walk = clamp((position - starts[stop] - STOPS[stop].hold) / STRIDE);
  // Part linear, part eased: he settles at each stop without stalling mid-walk.
  const eased = lerp(walk, smooth(walk), 0.75);
  return {
    stop,
    eased,
    camera: stop + eased,
    /** 0 to 1 through the scene at a stop. */
    held: (index: number) => clamp((position - starts[index]) / STOPS[index].hold),
    /** 0 to 1 through the walk that arrives at a stop. */
    arriving: (index: number) => (index === 0 ? 1 : clamp((position - starts[index] + STRIDE) / STRIDE)),
    /** 0 to 1 through the walk that leaves a stop. */
    leaving: (index: number) => clamp((position - starts[index] - STOPS[index].hold) / STRIDE),
  };
}

/** Where to scroll so a stop shows its finished scene. */
export const restingPoint = (index: number) => starts[index] + STOPS[index].hold * (index === 0 ? 0 : 0.86);
