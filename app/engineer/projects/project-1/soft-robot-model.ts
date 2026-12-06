// A geometric teaching model, not a material or pressure simulation.
// The inner arc remains approximately fixed while the outer arc lengthens.
type Point = { x: number; y: number; z: number };
type Primitive = { points: Point[]; color: string; width?: number; depth: number };
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const ease = (n: number) => { const t = clamp01(n); return t * t * (3 - 2 * t); };

export function drawSoftRobot(ctx: CanvasRenderingContext2D, width: number, height: number, progress: number) {
  ctx.clearRect(0, 0, width, height);
  const pressure = ease((progress - 0.57) / 0.4);
  const bend = pressure * 2.65;
  const radius = 36 + pressure * 3;
  const length = 300 + radius * bend * 0.88;
  const wrapHighlight = ease((progress - 0.09) / 0.12) * (1 - ease((progress - 0.34) / 0.15));
  const spineHighlight = ease((progress - 0.34) / 0.15);
  const yaw = 0.25 + ease(progress / 0.5) * 0.16;

  function center(t: number): Point {
    if (bend < 0.001) return { x: 0, y: length * t, z: 0 };
    const r = length / bend;
    return { x: -r * (1 - Math.cos(bend * t)), y: r * Math.sin(bend * t), z: 0 };
  }
  function surface(t: number, phi: number, extra = 0): Point {
    const c = center(t);
    const radial = (radius + extra) * Math.cos(phi);
    return { x: c.x + radial * Math.cos(bend * t), y: c.y + radial * Math.sin(bend * t), z: (radius + extra) * Math.sin(phi) };
  }
  function project(p: Point): Point {
    const x = p.x * Math.cos(yaw) + p.z * Math.sin(yaw);
    const z = -p.x * Math.sin(yaw) + p.z * Math.cos(yaw);
    return { x, y: -p.y * Math.cos(0.21) + z * Math.sin(0.21), z: p.y * Math.sin(0.21) + z * Math.cos(0.21) };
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
  const sides = 48;
  const bands = 42;
  for (let i = 0; i < bands; i++) {
    for (let j = 0; j < sides; j++) {
      const a = j / sides * Math.PI * 2;
      const b = (j + 1) / sides * Math.PI * 2;
      const light = 65 + 15 * Math.cos(a - 0.65) - wrapHighlight * 12;
      add([surface(i / bands, a), surface((i + 1) / bands, a), surface((i + 1) / bands, b), surface(i / bands, b)], `hsl(207 24% ${light}%)`);
    }
  }
  for (const t of [0, 1]) {
    const cap = Array.from({ length: sides }, (_, j) => surface(t, j / sides * Math.PI * 2));
    add(cap, t ? '#c2d2dc' : '#587188');
    for (let j = 0; j < sides; j++) add([cap[j], cap[(j + 1) % sides]], 'rgba(229,245,255,0.45)', 0.8);
  }
  // Two individual counter-wound threads. Shallow pitch resembles the prototype.
  for (const direction of [-1, 1]) {
    const samples = 920;
    const color = direction === 1
      ? `rgba(133,232,246,${0.28 + wrapHighlight * 0.72})`
      : `rgba(226,246,248,${0.3 + wrapHighlight * 0.65})`;
    for (let i = 0; i < samples; i++) {
      const a = i / samples; const b = (i + 1) / samples;
      const middlePhi = direction * (a + b) / 2 * Math.PI * 2 * 15 + 0.3;
      if (facesCamera((a + b) / 2, middlePhi)) add([surface(a, direction * a * Math.PI * 2 * 15 + 0.3, 0.7), surface(b, direction * b * Math.PI * 2 * 15 + 0.3, 0.7)], color, 0.8 + wrapHighlight * 0.85, true);
    }
  }
  // Three parallel strands on the same, shorter side: this is not a central rod.
  for (const phi of [2.38, 2.54, 2.7]) {
    for (let i = 0; i < 110; i++) {
      if (facesCamera((i + 0.5) / 110, phi)) add([surface(i / 110, phi, 1.4), surface((i + 1) / 110, phi, 1.4)], `rgba(246,184,132,${0.35 + spineHighlight * 0.65})`, 1.05 + spineHighlight * 0.65, true);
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

  const inlet = screen(project(center(0)));
  ctx.beginPath(); ctx.moveTo(inlet.x, inlet.y + 3); ctx.bezierCurveTo(inlet.x, inlet.y + 38 * scale, inlet.x + 62 * scale, inlet.y + 24 * scale, inlet.x + 62 * scale, inlet.y + 68 * scale);
  ctx.strokeStyle = 'rgba(187,215,236,0.45)'; ctx.lineWidth = 6 * scale; ctx.stroke();
  ctx.strokeStyle = pressure > 0.01 ? '#a5e9f5' : '#6f91ad'; ctx.lineWidth = 2 * scale; ctx.stroke();
  if (pressure > 0.01) {
    ctx.save(); ctx.strokeStyle = `rgba(161,234,250,${pressure})`; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(inlet.x + 90 * scale, inlet.y + 56 * scale); ctx.lineTo(inlet.x + 90 * scale, inlet.y + 15 * scale);
    ctx.moveTo(inlet.x + 85 * scale, inlet.y + 23 * scale); ctx.lineTo(inlet.x + 90 * scale, inlet.y + 15 * scale); ctx.lineTo(inlet.x + 95 * scale, inlet.y + 23 * scale); ctx.stroke();
    ctx.fillStyle = '#b7eaf2'; ctx.font = `${Math.max(10, 10 * scale)}px monospace`;
    const labelFits = inlet.x + 150 * scale < width - 8;
    ctx.textAlign = labelFits ? 'left' : 'right';
    ctx.fillText('AIR IN', inlet.x + (labelFits ? 105 : 75) * scale, inlet.y + 39 * scale); ctx.restore();
  }
}
