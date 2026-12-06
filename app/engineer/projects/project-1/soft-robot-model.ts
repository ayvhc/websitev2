// A geometric teaching model, not a material or pressure simulation.
// The inner arc remains approximately fixed while the outer arc lengthens.
type Point = { x: number; y: number; z: number };
type ArrowPoint = { x: number; y: number };
type Primitive = { points: Point[]; color: string; width?: number; depth: number };
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const ease = (n: number) => { const t = clamp01(n); return t * t * (3 - 2 * t); };

export function introHighlightAt(seconds: number): "none" | "wraps" | "backbone" {
  if (seconds < 1) return "none";
  return Math.floor((seconds - 1) / 2) % 2 === 0 ? "wraps" : "backbone";
}

export function introHighlightWeights(seconds: number) {
  const focus = introHighlightAt(seconds);
  if (focus === "none") return { wraps: 0, backbone: 0 };
  const local = (seconds - 1) % 2;
  const strength = ease(local / 0.35) * ease((2 - local) / 0.35);
  return { wraps: focus === "wraps" ? strength : 0, backbone: focus === "backbone" ? strength : 0 };
}

type MotionKind = "left" | "extend" | "cw";
type Pose = { kind: MotionKind; activation: number; x: number; y: number; scale: number; opacity: number; opening: number; inlet: boolean };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
// Once inflated, these shapes only change position, size and opacity. Reuse
// rasterized poses instead of rebuilding and sorting thousands of faces per frame.
const poseCaches = new WeakMap<CanvasRenderingContext2D, { width: number; height: number; ratio: number; images: Map<MotionKind, { image: HTMLCanvasElement; baseOffset: number; arrow: ArrowPoint[] }> }>();
function drawCachedPose(ctx: CanvasRenderingContext2D, width: number, height: number, pose: Pose, alignment = 1) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  let cache = poseCaches.get(ctx);
  if (!cache || cache.width !== width || cache.height !== height || cache.ratio !== ratio) {
    cache = { width, height, ratio, images: new Map() };
    poseCaches.set(ctx, cache);
  }
  let cached = cache.images.get(pose.kind);
  if (!cached) {
    const image = document.createElement("canvas");
    image.width = Math.ceil(width * ratio); image.height = Math.ceil(height * 1.4 * ratio);
    const layer = image.getContext("2d")!;
    layer.scale(ratio, ratio); layer.translate(0, height * 0.2);
    const geometry = drawActuator(layer, width, height, 0, { ...pose, activation: 1, opening: 0, scale: 1, x: 0.5, y: 0.48, opacity: 1 });
    cached = { image, baseOffset: geometry.baseY - height * 0.48, arrow: geometry.arrow };
    cache.images.set(pose.kind, cached);
  }
  ctx.save(); ctx.globalAlpha = pose.opacity;
  const alignedY = height * 0.68 - cached.baseOffset * pose.scale;
  ctx.translate(width * pose.x, mix(height * pose.y, alignedY, alignment)); ctx.scale(pose.scale, pose.scale);
  const image = cached.image;
  ctx.drawImage(image, -width * 0.5, -height * 0.68, image.width / ratio, image.height / ratio);
  // Draw annotations separately so their stroke and arrowheads stay legible
  // even when the cached model shrinks into the three-specimen display.
  ctx.globalAlpha *= pose.kind === "left" ? alignment : 1;
  const arrow = cached.arrow.map(p => ({ x: p.x - width * 0.5, y: p.y - height * 0.48 }));
  const tip = arrow[arrow.length - 1], previous = arrow[arrow.length - 2];
  const angle = Math.atan2(tip.y - previous.y, tip.x - previous.x);
  const head = 8 / pose.scale;
  ctx.beginPath();
  arrow.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.moveTo(tip.x - head * Math.cos(angle - 0.5), tip.y - head * Math.sin(angle - 0.5));
  ctx.lineTo(tip.x, tip.y);
  ctx.lineTo(tip.x - head * Math.cos(angle + 0.5), tip.y - head * Math.sin(angle + 0.5));
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(12,46,64,0.55)"; ctx.lineWidth = 5 / pose.scale; ctx.stroke();
  ctx.strokeStyle = "#a6f3ff"; ctx.lineWidth = 2.6 / pose.scale; ctx.stroke();
  ctx.restore();
}

export function drawSoftRobot(ctx: CanvasRenderingContext2D, width: number, height: number, progress: number, introSeconds = 0) {
  ctx.clearRect(0, 0, width, height);
  const activation = ease(progress * 2);
  const gallery = ease((progress - 0.5) * 2);
  const size = width < 420 ? 0.36 : 0.43;
  const original: Pose = {
    kind: "left", activation,
    x: mix(0.5, 0.17, gallery), y: 0.48,
    scale: mix(1, size, gallery), opacity: 1,
    opening: 1 - activation, inlet: true,
  };
  if (progress >= 0.5) drawCachedPose(ctx, width, height, original, gallery);
  else drawActuator(ctx, width, height, introSeconds, original);
  const appear = ease((gallery - 0.12) / 0.75);
  if (appear > 0) {
    const specimens: { kind: MotionKind; x: number; label: string }[] = [
      { kind: "cw", x: 0.50, label: "Twist" },
      { kind: "extend", x: 0.83, label: "Extend" },
    ];
    for (const specimen of specimens) drawCachedPose(ctx, width, height, {
      ...specimen, y: 0.48, activation: 1, scale: size * mix(0.9, 1, appear), opacity: appear,
      opening: 0, inlet: true,
    });
    ctx.save(); ctx.globalAlpha = appear;
    ctx.font = `${width < 420 ? 9 : 11}px monospace`; ctx.fillStyle = "#c7d8e5"; ctx.textAlign = "center";
    ctx.fillText("Bend", width * 0.17, height * 0.78);
    for (const specimen of specimens) ctx.fillText(specimen.label, width * specimen.x, height * 0.78);
    ctx.restore();
  }
}

function drawActuator(ctx: CanvasRenderingContext2D, width: number, height: number, introSeconds: number, pose: Pose) {
  ctx.save(); ctx.globalAlpha = pose.opacity;
  const pressure = pose.activation;
  const bend = (pose.kind === "left" ? 1 : 0) * pressure * 1.95;
  const twistDirection = pose.kind === "cw" ? 1 : 0;
  const twist = twistDirection * pressure * 2.1;
  const radius = (36 + pressure * 3) * (pose.kind === "extend" ? 0.86 : 1);
  const length = pose.kind === "extend" ? 300 * (1 + pressure * 0.3) : 300 + radius * Math.abs(bend) * 0.88;
  const weights = introHighlightWeights(introSeconds);
  const wrapsVisible = mix(1, ease((introSeconds - 1) / 0.35), pose.opening);
  const spineVisible = mix(1, ease((introSeconds - 3) / 0.35), pose.opening);
  const wrapHighlight = mix(0.25, weights.wraps, pose.opening);
  const spineHighlight = mix(0.9, weights.backbone, pose.opening);
  const opening = pose.opening;
  const pitch = 0.29;
  const yaw = mix(0.41, 0.25, pose.opening);

  function center(t: number): Point {
    if (Math.abs(bend) < 0.001) return { x: 0, y: length * t, z: 0 };
    const r = length / bend;
    return { x: -r * (1 - Math.cos(bend * t)), y: r * Math.sin(bend * t), z: 0 };
  }
  function surface(t: number, phi: number, extra = 0): Point {
    const c = center(t);
    phi += twist * t;
    // A small rounded shoulder softens the meeting between the side and each cap.
    const edgeDistance = Math.min(t, 1 - t) * length;
    const bevel = 3.5;
    const rounding = edgeDistance < bevel ? bevel - Math.sqrt(bevel * bevel - (bevel - edgeDistance) ** 2) : 0;
    const localRadius = radius - rounding + extra;
    const radial = localRadius * Math.cos(phi);
    return { x: c.x + radial * Math.cos(bend * t), y: c.y + radial * Math.sin(bend * t), z: localRadius * Math.sin(phi) };
  }
  function project(p: Point): Point {
    const x = p.x * Math.cos(yaw) + p.z * Math.sin(yaw);
    const z = -p.x * Math.sin(yaw) + p.z * Math.cos(yaw);
    return { x, y: -p.y * Math.cos(pitch) + z * Math.sin(pitch), z: p.y * Math.sin(pitch) + z * Math.cos(pitch) };
  }

  const extent: Point[] = [];
  for (let i = 0; i <= 32; i++) for (let j = 0; j < 24; j++) extent.push(project(surface(i / 32, j * Math.PI / 12)));
  const minX = Math.min(...extent.map(p => p.x));
  const maxX = Math.max(...extent.map(p => p.x));
  const minY = Math.min(...extent.map(p => p.y));
  const maxY = Math.max(...extent.map(p => p.y));
  const scale = Math.min(width / 445, height / 405) * pose.scale;
  const shiftX = width * pose.x - (minX + maxX) / 2 * scale;
  const shiftY = height * pose.y - (minY + maxY) / 2 * scale;
  const screen = (p: Point) => ({ x: shiftX + p.x * scale, y: shiftY + p.y * scale });

  const primitives: Primitive[] = [];
  function add(points: Point[], color: string, lineWidth?: number, foreground = false) {
    const projected = points.map(project);
    primitives.push({ points: projected, color, width: lineWidth, depth: projected.reduce((sum, p) => sum + p.z, 0) / projected.length + (foreground ? 1000 : 0) });
  }
  function facesCamera(t: number, phi: number) {
    phi += twist * t;
    const normal = { x: Math.cos(phi) * Math.cos(bend * t), y: Math.cos(phi) * Math.sin(bend * t), z: Math.sin(phi) };
    return project(normal).z > 0.02;
  }
  const sides = 64;
  const rings = [0, 0.002, 0.005, 0.009, 0.014,
    ...Array.from({ length: 29 }, (_, i) => 0.02 + 0.96 * i / (28)),
    0.986, 0.991, 0.995, 0.998, 1];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const a = j / sides * Math.PI * 2;
      const b = (j + 1) / sides * Math.PI * 2;
      const phi = (a + b) / 2 + twist * (rings[i] + rings[i + 1]) / 2;
      const shoulder = Math.min(rings[i], 1 - rings[i + 1]) * length < 3.5 ? 3 : 0;
      const light = 54 + 26 * Math.max(0, Math.cos(phi - 0.95)) + 5 * Math.exp(-(((phi - 0.72) / 0.34) ** 2)) + shoulder - wrapHighlight * 5;
      add([surface(rings[i], a), surface(rings[i + 1], a), surface(rings[i + 1], b), surface(rings[i], b)], `hsl(207 22% ${light}%)`);
    }
  }
  const bottomCap = Array.from({ length: sides }, (_, j) => surface(0, j / sides * Math.PI * 2));
  add(bottomCap, '#587188');
  // A flat, solid elliptical end matches the original cylinder design.
  // One filled face keeps the top even, without a dome or inset rim.
  add(Array.from({ length: sides }, (_, j) => surface(1, j / sides * Math.PI * 2)), '#c3d5de');
  // Two individual counter-wound threads. Shallow pitch resembles the prototype.
  const windings = pose.kind === "cw" ? [1] : [-1, 1];
  const turns = twistDirection ? 5 : 15;
  if (wrapsVisible > 0) for (const direction of windings) {
    const samples = 600;
    const color = direction === 1
      ? `rgba(133,232,246,${wrapsVisible * (mix(0.28, 0.1, opening) + wrapHighlight * 0.72)})`
      : `rgba(226,246,248,${wrapsVisible * (mix(0.3, 0.1, opening) + wrapHighlight * 0.65)})`;
    for (let i = 0; i < samples; i++) {
      const a = i / samples; const b = (i + 1) / samples;
      const middlePhi = direction * (a + b) / 2 * Math.PI * 2 * turns + 0.3;
      if (a >= 0.015 && b <= 0.985 && facesCamera((a + b) / 2, middlePhi)) add([surface(a, direction * a * Math.PI * 2 * turns + 0.3, 0.7), surface(b, direction * b * Math.PI * 2 * turns + 0.3, 0.7)], color, 0.8 + wrapHighlight * 0.85, true);
    }
  }
  // Three parallel strands on the same, shorter side: this is not a central rod.
  if (spineVisible > 0 && pose.kind === "left") for (const phi of [2.38, 2.54, 2.7]) {
    for (let i = 0; i < 110; i++) {
      if (i / 110 >= 0.015 && (i + 1) / 110 <= 0.985 && facesCamera((i + 0.5) / 110, phi)) add([surface(i / 110, phi, 1.4), surface((i + 1) / 110, phi, 1.4)], `rgba(246,184,132,${spineVisible * (mix(0.35, 0.1, opening) + spineHighlight * 0.65)})`, 1.05 + spineHighlight * 0.65, true);
    }
  }
  // A short, wider, beveled mounting collar replaces the loose air hose.
  const collar = [{ y: -23, r: 42 }, { y: -20, r: 46 }, { y: -3, r: 46 }, { y: 0, r: 42 }];
  for (let i = 0; i < collar.length - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const a = j / sides * Math.PI * 2, b = (j + 1) / sides * Math.PI * 2;
      const point = (ring: { y: number; r: number }, phi: number): Point => ({ x: ring.r * Math.cos(phi), y: ring.y, z: ring.r * Math.sin(phi) });
      const light = 29 + 22 * Math.max(0, Math.cos((a + b) / 2 - 0.9)) + (i === 2 ? 9 : 0);
      add([point(collar[i], a), point(collar[i + 1], a), point(collar[i + 1], b), point(collar[i], b)], `hsl(208 19% ${light}%)`);
    }
  }
  for (const end of [collar[0], collar[collar.length - 1]]) {
    const cap = Array.from({ length: sides }, (_, j) => ({ x: end.r * Math.cos(j / sides * Math.PI * 2), y: end.y, z: end.r * Math.sin(j / sides * Math.PI * 2) }));
    add(cap, end.y === 0 ? '#7793a7' : '#30475a');
  }
  // A fine seam makes the collar read as a separate connected component.
  for (let j = 0; j < sides; j++) {
    const a = j / sides * Math.PI * 2, b = (j + 1) / sides * Math.PI * 2;
    add([{ x: 46.1 * Math.cos(a), y: -7, z: 46.1 * Math.sin(a) }, { x: 46.1 * Math.cos(b), y: -7, z: 46.1 * Math.sin(b) }], 'rgba(179,211,231,0.28)', 0.65);
  }
  // Opposed extruded eyelets follow the user's top-view sketch. Each is an
  // annular oval, so the opening is genuinely empty rather than painted on.
  for (const sign of [-1, 1]) {
    const point = (phi: number, inner: boolean, y: number): Point => ({ x: sign * 55 + (inner ? 14 : 23) * Math.cos(phi), y, z: (inner ? 10 : 19) * Math.sin(phi) });
    for (let j = 0; j < 72; j++) {
      const a = j / 72 * Math.PI * 2, b = (j + 1) / 72 * Math.PI * 2;
      add([point(a, false, -3), point(b, false, -3), point(b, true, -3), point(a, true, -3)], '#7793a7');
      add([point(a, false, -21), point(a, false, -3), point(b, false, -3), point(b, false, -21)], `hsl(208 19% ${32 + 17 * Math.max(0, Math.cos((a + b) / 2 - 0.9))}%)`);
      add([point(a, true, -21), point(b, true, -21), point(b, true, -3), point(a, true, -3)], '#2d4659');
      add([point(a, false, -21), point(a, true, -21), point(b, true, -21), point(b, false, -21)], '#30475a');
    }
  }
  if (pose.inlet) {
    // A compact front-facing barb and short hose, rather than a long dangling tube.
    for (let j = 0; j < 32; j++) {
      const a = j / 32 * Math.PI * 2, b = (j + 1) / 32 * Math.PI * 2;
      const port = (phi: number, z: number): Point => ({ x: 5 * Math.cos(phi), y: -12 + 5 * Math.sin(phi), z });
      add([port(a, 43), port(a, 62), port(b, 62), port(b, 43)], '#8caabb');
    }
    add(Array.from({ length: 32 }, (_, j) => ({ x: 4 * Math.cos(j / 32 * Math.PI * 2), y: -12 + 4 * Math.sin(j / 32 * Math.PI * 2), z: 62.1 })), '#183b50');
  }
  primitives.sort((a, b) => a.depth - b.depth);
  for (const primitive of primitives) {
    ctx.beginPath();
    primitive.points.forEach((p, i) => { const q = screen(p); if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
    if (primitive.width) {
      ctx.strokeStyle = primitive.color; ctx.lineWidth = primitive.width * Math.min(scale, 1.35); ctx.lineCap = 'round'; ctx.stroke();
    } else {
      ctx.closePath(); ctx.fillStyle = primitive.color; ctx.fill();
      // Overlap face edges slightly to avoid antialiasing seams in the silicone skin.
      ctx.strokeStyle = primitive.color; ctx.lineWidth = 0.65; ctx.stroke();
    }
  }
  if (pose.inlet) {
    const port = screen(project({ x: 0, y: -12, z: 63 }));
    ctx.save();
    ctx.beginPath(); ctx.moveTo(port.x, port.y);
    ctx.bezierCurveTo(port.x + 7 * scale, port.y + 6 * scale, port.x + 21 * scale, port.y + 12 * scale, port.x + 23 * scale, port.y + 29 * scale);
    ctx.strokeStyle = '#41657c'; ctx.lineWidth = 5 * scale; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = '#a9d9e7'; ctx.lineWidth = 2 * scale; ctx.stroke(); ctx.restore();
  }
  ctx.restore();
  const arrow = Array.from({ length: 49 }, (_, i) => {
    const t = i / 48;
    const point = pose.kind === "left"
      ? surface(mix(0.32, 0.94, t), 0, 28)
      : pose.kind === "extend"
        ? { x: radius + 31, y: length * mix(0.25, 0.94, t), z: radius * 0.3 }
        : surface(0.62, mix(2.65, 0.2, t), 17);
    return screen(project(point));
  });
  return { baseY: screen(project({ x: 0, y: -23, z: 0 })).y, arrow };
}
