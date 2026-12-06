// A geometric teaching model, not a material or pressure simulation.
// The inner arc remains approximately fixed while the outer arc lengthens.
type Point = { x: number; y: number; z: number };
type Primitive = { points: Point[]; color: string; width?: number; depth: number };
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const ease = (n: number) => { const t = clamp01(n); return t * t * (3 - 2 * t); };

export function introHighlightAt(seconds: number): "none" | "wraps" | "backbone" {
  if (seconds < 2) return "none";
  return Math.floor((seconds - 2) / 2) % 2 === 0 ? "wraps" : "backbone";
}

export function drawSoftRobot(ctx: CanvasRenderingContext2D, width: number, height: number, progress: number, introSeconds = 0) {
  ctx.clearRect(0, 0, width, height);
  const pressure = ease((progress - 0.57) / 0.4);
  const bend = pressure * 2.65;
  const radius = 36 + pressure * 3;
  const length = 300 + radius * bend * 0.88;
  const opening = progress < 0.12;
  const focus = introHighlightAt(introSeconds);
  const wrapsVisible = opening ? (introSeconds >= 2 ? 1 : 0) : 1;
  const spineVisible = opening ? (introSeconds >= 4 ? 1 : 0) : 1;
  const wrapHighlight = opening ? (focus === "wraps" ? 1 : 0) : ease((progress - 0.09) / 0.12) * (1 - ease((progress - 0.34) / 0.15));
  const spineHighlight = opening ? (focus === "backbone" ? 1 : 0) : ease((progress - 0.34) / 0.15);
  const pitch = 0.29;
  const yaw = 0.25 + ease(progress / 0.5) * 0.16;

  function center(t: number): Point {
    if (bend < 0.001) return { x: 0, y: length * t, z: 0 };
    const r = length / bend;
    return { x: -r * (1 - Math.cos(bend * t)), y: r * Math.sin(bend * t), z: 0 };
  }
  function surface(t: number, phi: number, extra = 0): Point {
    const c = center(t);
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
  const scale = Math.min(width / 445, height / 405);
  const shiftX = width / 2 - (minX + maxX) / 2 * scale;
  const shiftY = height * 0.48 - (minY + maxY) / 2 * scale;
  const screen = (p: Point) => ({ x: shiftX + p.x * scale, y: shiftY + p.y * scale });

  // A restrained blueprint datum behind the actuator.
  ctx.save();
  ctx.strokeStyle = 'rgba(203,226,246,0.1)'; ctx.lineWidth = 1;
  ctx.setLineDash([2, 6]);
  ctx.beginPath(); ctx.moveTo(width / 2, height * 0.06); ctx.lineTo(width / 2, height * 0.91); ctx.stroke();
  ctx.restore();

  const primitives: Primitive[] = [];
  function add(points: Point[], color: string, lineWidth?: number, foreground = false) {
    const projected = points.map(project);
    primitives.push({ points: projected, color, width: lineWidth, depth: projected.reduce((sum, p) => sum + p.z, 0) / projected.length + (foreground ? 1000 : 0) });
  }
  function facesCamera(t: number, phi: number) {
    const normal = { x: Math.cos(phi) * Math.cos(bend * t), y: Math.cos(phi) * Math.sin(bend * t), z: Math.sin(phi) };
    return project(normal).z > 0.02;
  }
  const sides = 96;
  const rings = [0, 0.002, 0.005, 0.009, 0.014,
    ...Array.from({ length: 43 }, (_, i) => 0.02 + 0.96 * i / 42),
    0.986, 0.991, 0.995, 0.998, 1];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const a = j / sides * Math.PI * 2;
      const b = (j + 1) / sides * Math.PI * 2;
      const phi = (a + b) / 2;
      const shoulder = Math.min(rings[i], 1 - rings[i + 1]) * length < 3.5 ? 3 : 0;
      const light = 54 + 26 * Math.max(0, Math.cos(phi - 0.95)) + 5 * Math.exp(-(((phi - 0.72) / 0.34) ** 2)) + shoulder - wrapHighlight * 5;
      add([surface(rings[i], a), surface(rings[i + 1], a), surface(rings[i + 1], b), surface(rings[i], b)], `hsl(207 22% ${light}%)`);
    }
  }
  const bottomCap = Array.from({ length: sides }, (_, j) => surface(0, j / sides * Math.PI * 2));
  add(bottomCap, '#587188');
  // An opaque, gently convex end closes the tube. No bright inner rim or recess.
  const tip = center(1);
  const capRadius = radius - 3.5;
  const capPoint = (rho: number, phi: number): Point => {
    const radial = capRadius * rho * Math.cos(phi);
    const dome = 4.5 * (1 - rho * rho);
    return { x: tip.x + radial * Math.cos(bend) - dome * Math.sin(bend), y: tip.y + radial * Math.sin(bend) + dome * Math.cos(bend), z: capRadius * rho * Math.sin(phi) };
  };
  for (let i = 0; i < 8; i++) for (let j = 0; j < sides; j++) {
    const a = j / sides * Math.PI * 2, b = (j + 1) / sides * Math.PI * 2;
    const light = 78 + 7 * (1 - (i + 0.5) / 8) + 2 * Math.cos((a + b) / 2 - 0.9);
    add([capPoint(i / 8, a), capPoint((i + 1) / 8, a), capPoint((i + 1) / 8, b), capPoint(i / 8, b)], `hsl(207 24% ${light}%)`);
  }
  // Two individual counter-wound threads. Shallow pitch resembles the prototype.
  if (wrapsVisible > 0) for (const direction of [-1, 1]) {
    const samples = 920;
    const color = direction === 1
      ? `rgba(133,232,246,${wrapsVisible * ((opening ? 0.10 : 0.28) + wrapHighlight * 0.72)})`
      : `rgba(226,246,248,${wrapsVisible * ((opening ? 0.10 : 0.3) + wrapHighlight * 0.65)})`;
    for (let i = 0; i < samples; i++) {
      const a = i / samples; const b = (i + 1) / samples;
      const middlePhi = direction * (a + b) / 2 * Math.PI * 2 * 15 + 0.3;
      if (a >= 0.015 && b <= 0.985 && facesCamera((a + b) / 2, middlePhi)) add([surface(a, direction * a * Math.PI * 2 * 15 + 0.3, 0.7), surface(b, direction * b * Math.PI * 2 * 15 + 0.3, 0.7)], color, 0.8 + wrapHighlight * 0.85, true);
    }
  }
  // Three parallel strands on the same, shorter side: this is not a central rod.
  if (spineVisible > 0) for (const phi of [2.38, 2.54, 2.7]) {
    for (let i = 0; i < 110; i++) {
      if (i / 110 >= 0.015 && (i + 1) / 110 <= 0.985 && facesCamera((i + 0.5) / 110, phi)) add([surface(i / 110, phi, 1.4), surface((i + 1) / 110, phi, 1.4)], `rgba(246,184,132,${spineVisible * ((opening ? 0.10 : 0.35) + spineHighlight * 0.65)})`, 1.05 + spineHighlight * 0.65, true);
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

}
