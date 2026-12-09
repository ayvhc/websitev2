// A geometric teaching model, not a material or pressure simulation.
// The inner arc remains approximately fixed while the outer arc lengthens.
type Point = { x: number; y: number; z: number };
type ArrowPoint = { x: number; y: number };
type Primitive = { points: Point[]; color: string; width?: number; depth: number; opacity?: number; overlay?: boolean; blueprint?: boolean };
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const ease = (n: number) => { const t = clamp01(n); return t * t * (3 - 2 * t); };

export function introScanState(seconds: number) {
  const elapsed = Math.max(0, seconds);
  return { position: (1 - Math.cos(elapsed * Math.PI * 2 / 8)) / 2, opacity: 1 };
}

type MotionKind = "left" | "extend" | "cw";
type FiberSegment = { from: ArrowPoint; to: ArrowPoint; t: number };
type FiberSampler = (t: number, angle: number) => { point: ArrowPoint; visible: boolean };
type Airflow = { elapsed: number; opacity: number };
type FlowRenderer = (ctx: CanvasRenderingContext2D, flow: Airflow) => void;
type CachedPose = { image: HTMLCanvasElement; baseOffset: number; arrow: ArrowPoint[]; axis: ArrowPoint[]; fibers: FiberSegment[]; sampleFiber: FiberSampler; drawFlow: FlowRenderer };
type Pose = { kind: MotionKind; activation: number; x: number; y: number; scale: number; opacity: number; opening: number; inlet: boolean; mount?: boolean; departure?: number; blueprint?: boolean; previewTint?: number; assembly?: { join: number; motion: number; slot: number } };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
// Once inflated, these shapes only change position, size and opacity. Reuse
// rasterized poses instead of rebuilding and sorting thousands of faces per frame.
const poseCaches = new WeakMap<CanvasRenderingContext2D, { width: number; height: number; ratio: number; images: Map<string, CachedPose>; blend?: HTMLCanvasElement }>();
function drawCachedPose(ctx: CanvasRenderingContext2D, width: number, height: number, pose: Pose, alignment = 1, options: { rotation?: number; arrows?: number; rod?: number; winding?: number; windingOpacity?: number; demolding?: { distortion: number; bodyOpacity: number; backboneOpacity: number }; rodOnly?: boolean; airflow?: Airflow; frost?: number } = {}) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  let cache = poseCaches.get(ctx);
  if (!cache || cache.width !== width || cache.height !== height || cache.ratio !== ratio) {
    cache = { width, height, ratio, images: new Map() };
    poseCaches.set(ctx, cache);
  }
  const poseCache = cache;
  function getPose(frosted: boolean) {
    const key = `${pose.kind}-${pose.mount !== false}-${frosted}`;
    let cached = poseCache.images.get(key);
    if (!cached) {
      const image = document.createElement("canvas");
      image.width = Math.ceil(width * ratio); image.height = Math.ceil(height * 1.4 * ratio);
      const layer = image.getContext("2d")!;
      layer.scale(ratio, ratio); layer.translate(0, height * 0.2);
      const geometry = drawActuator(layer, width, height, 0, { ...pose, activation: 1, opening: 0, scale: 1, x: 0.5, y: 0.48, opacity: 1 }, undefined, undefined, 0, 1, frosted ? 1 : 0);
      cached = { image, baseOffset: geometry.baseY - height * 0.48, arrow: geometry.arrow, axis: geometry.axis, fibers: geometry.fibers, sampleFiber: geometry.sampleFiber, drawFlow: geometry.drawFlow };
      poseCache.images.set(key, cached);
    }
    return cached;
  }
  const frost = options.frost ?? 0;
  const cached = getPose(frost > 0);
  ctx.save(); ctx.globalAlpha = pose.opacity;
  const alignedY = height * 0.68 - cached.baseOffset * pose.scale;
  const centerX = width * pose.x, centerY = mix(height * pose.y, alignedY, alignment);
  const rotation = options.rotation ?? 0;
  ctx.translate(centerX, centerY); ctx.rotate(rotation); ctx.scale(pose.scale, pose.scale);
  const local = (p: ArrowPoint) => ({ x: p.x - width * 0.5, y: p.y - height * 0.48 });
  const axis = cached.axis.map(local);
  if (options.rod) {
    drawSupportRod(ctx, axis, Math.min(width / 445, height / 405) * 6, pose.opacity * options.rod);
  }
  let image = cached.image;
  if (frost > 0 && frost < 1) {
    // Blend premultiplied pixels so fibers and fittings keep their brightness.
    const blend = poseCache.blend ??= document.createElement("canvas");
    if (blend.width !== image.width || blend.height !== image.height) {
      blend.width = image.width;
      blend.height = image.height;
    }
    const layer = blend.getContext("2d")!;
    layer.clearRect(0, 0, blend.width, blend.height);
    layer.globalCompositeOperation = "source-over";
    layer.globalAlpha = frost;
    layer.drawImage(image, 0, 0);
    layer.globalCompositeOperation = "lighter";
    layer.globalAlpha = 1 - frost;
    layer.drawImage(getPose(false).image, 0, 0);
    image = blend;
  }
  if (!options.rodOnly) {
    ctx.save();
    ctx.globalAlpha *= options.demolding?.bodyOpacity ?? 1;
    ctx.drawImage(image, -width * 0.5, -height * 0.68, image.width / ratio, image.height / ratio);
    ctx.restore();
  }
  if (options.demolding) {
    const { distortion, backboneOpacity } = options.demolding;
    function traceFiber(samples: number, angleAt: (t: number) => number, axialSlip: boolean) {
      ctx.beginPath();
      let connected = false;
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const envelope = Math.sin(t * Math.PI);
        const localSlip = Math.exp(-(((t - 0.63) / 0.11) ** 2));
        const slip = envelope * (
          0.027 * Math.sin(t * 19) + 0.011 * Math.sin(t * 64) +
          0.012 * localSlip * Math.sin(t * 112)
        );
        const waviness = envelope * (0.065 * Math.sin(t * 47) + 0.13 * localSlip * Math.sin(t * 72));
        const sample = cached!.sampleFiber(
          axialSlip ? clamp01(t + distortion * slip) : t,
          angleAt(t) + distortion * waviness,
        );
        if (sample.visible) {
          const point = local(sample.point);
          if (connected) ctx.lineTo(point.x, point.y);
          else ctx.moveTo(point.x, point.y);
        }
        connected = sample.visible;
      }
      ctx.stroke();
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#a6f3ff';
    ctx.lineWidth = 2 / pose.scale;
    traceFiber(600, t => t * Math.PI * 10 + 0.3, true);
    ctx.globalAlpha *= backboneOpacity;
    ctx.strokeStyle = '#f6b884';
    ctx.lineWidth = 1.15 / pose.scale;
    for (const angle of [1.8, 1.97, 2.14]) {
      traceFiber(100, t => angle - 2.1 * t + distortion * 0.06 * Math.sin(t * 21 + angle * 8), false);
    }
    ctx.restore();
  }
  if (options.winding !== undefined) {
    ctx.save(); ctx.globalAlpha = options.windingOpacity ?? 1;
    ctx.strokeStyle = '#a6f3ff'; ctx.lineWidth = 2 / pose.scale; ctx.lineCap = 'round';
    ctx.beginPath();
    for (const fiber of cached.fibers) if (fiber.t <= options.winding) {
      const a = local(fiber.from), b = local(fiber.to);
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    }
    ctx.stroke(); ctx.restore();
  }
  if (options.airflow) {
    ctx.save();
    ctx.translate(-width * 0.5, -height * 0.48);
    cached.drawFlow(ctx, options.airflow);
    ctx.restore();
  }
  // Draw annotations separately so their stroke and arrowheads stay legible
  // even when the cached model shrinks into the three-specimen display.
  ctx.globalAlpha *= (pose.kind === "left" ? alignment : 1) * (options.arrows ?? 1);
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
  ctx.strokeStyle = "#a6f3ff"; ctx.lineWidth = 2.6 / pose.scale; ctx.stroke();
  ctx.restore();
  return axis.map(p => ({
    x: centerX + (p.x * Math.cos(rotation) - p.y * Math.sin(rotation)) * pose.scale,
    y: centerY + (p.x * Math.sin(rotation) + p.y * Math.cos(rotation)) * pose.scale,
  }));
}

function drawSupportRod(ctx: CanvasRenderingContext2D, axis: ArrowPoint[], radius: number, opacity: number) {
  const [base, tip] = axis;
  const dx = tip.x - base.x, dy = tip.y - base.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) return;
  const nx = -dy / length * radius, ny = dx / length * radius;
  const metal = ctx.createLinearGradient(base.x - nx, base.y - ny, base.x + nx, base.y + ny);
  metal.addColorStop(0, '#465e73');
  metal.addColorStop(0.35, '#c4d5df');
  metal.addColorStop(1, '#668498');
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.beginPath();
  ctx.moveTo(base.x - dx * 0.22, base.y - dy * 0.22);
  ctx.lineTo(tip.x + dx * 0.22, tip.y + dy * 0.22);
  ctx.strokeStyle = metal;
  ctx.lineWidth = radius * 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

export function drawSoftRobot(ctx: CanvasRenderingContext2D, width: number, height: number, progress: number, introSeconds = 0, windingSeconds = 0, assemblySeconds = 0, assemblyOptions: { showCaption?: boolean; showInlet?: boolean; blueprint?: boolean } = {}, airflow?: Airflow) {
  ctx.clearRect(0, 0, width, height);
  const stage = progress * 4;
  const activation = ease(stage);
  const gallery = ease(stage - 1);
  const workshop = ease(stage - 3);

  const size = width < 420 ? 0.36 : 0.43;
  const original: Pose = {
    kind: "left", activation,
    x: mix(0.5, 0.17, gallery), y: 0.48,
    scale: mix(1, size, gallery), opacity: 1 - ease(workshop / 0.55),
    opening: 1 - activation, inlet: true,
  };
  if (stage <= 2 && original.opacity > 0) {
    if (stage > 1) drawCachedPose(ctx, width, height, original, gallery, { airflow, frost: 1 - ease((stage - 1.36) / 0.5) });
    else if (stage === 1 && airflow) drawSettledAirflow(ctx, width, height, original, airflow);
    else {
      const { drawFlow } = drawActuator(
        ctx, width, height, introSeconds, original, undefined, undefined, stage, 1 - (airflow?.opacity ?? 0),
      );
      if (airflow) drawFlow(ctx, airflow);
    }
  }
  const appear = ease((gallery - 0.12) / 0.75);
  if (stage > 2 && workshop < 1) {
    const axis = drawAssembly(ctx, width, height, ease(stage - 2), assemblySeconds, workshop, assemblyOptions);
    const machineEntrance = ease((workshop - 0.78) / 0.22);
    if (axis && machineEntrance > 0) {
      drawWindingMachine(ctx, width, height, axis, {
        head: 0, wound: 0, opacity: machineEntrance, supportOpacity: machineEntrance,
      }, 0);
    }
  }
  if (stage <= 2 && appear > 0) {
    for (const specimen of [{ kind: "cw" as const, x: 0.5 }, { kind: "extend" as const, x: 0.83 }]) drawCachedPose(ctx, width, height, {
      ...specimen, y: 0.48, activation: 1, scale: size * mix(0.9, 1, appear),
      opacity: appear, opening: 0, inlet: true,
    });
    ctx.save(); ctx.globalAlpha = appear;
    ctx.font = `${width < 420 ? 9 : 11}px monospace`; ctx.fillStyle = "#c7d8e5"; ctx.textAlign = "center";
    ctx.fillText("Bend", width * 0.17, height * 0.78);
    ctx.fillText("Twist", width * 0.50, height * 0.78);
    ctx.fillText("Extend", width * 0.83, height * 0.78);
    ctx.restore();
  }
  if (stage >= 4) {
    const cycle = Math.min(windingSeconds, manufacturingEndTime);
    if (cycle >= windingFinish) {
      drawDemolding(ctx, width, height, cycle - windingFinish);
      return;
    }
    const machine = windingState(cycle);
    const axis = drawCachedPose(ctx, width, height, {
      kind: "cw", x: 0.5, y: windingBodyY(width, height), activation: 1, scale: 1.1, opacity: 0.8,
      opening: 0, inlet: false, mount: false,
    }, 0, { rotation: Math.PI / 2, arrows: 0, rod: 1,
      winding: cycle > 0 ? machine.wound : undefined, windingOpacity: cycle >= windingHold ? 1 : machine.opacity });
    const machineFade = 1 - ease((cycle - windingHold) / (windingFinish - windingHold));
    drawWindingMachine(ctx, width, height, axis, {
      ...machine, opacity: machineFade, supportOpacity: machineFade,
    }, cycle);
  }
}

// All three tubes share one deforming frame, so both honeycomb end plates
// remain connected as the bundle bends, lengthens and rotates together.
const combinedMotion = { bend: 1.05, extension: 0.32, twist: 1.05 };
export function assemblyState(seconds: number) {
  const motion = (1 - Math.cos(Math.max(0, seconds) * Math.PI * 2 / 7.5)) / 2;
  return { motion, bend: combinedMotion.bend * motion, extension: combinedMotion.extension * motion, twist: combinedMotion.twist * motion };
}

export function twistDepartureState(progress: number) {
  const t = clamp01(progress);
  return { unbundle: ease(t / 0.5), travel: ease(t), rotation: ease((t - 0.2) / 0.7) * Math.PI / 2,
    hardwareFade: ease((t - 0.28) / 0.27), others: 1 - ease(t / 0.4) };
}

function drawAssembly(ctx: CanvasRenderingContext2D, width: number, height: number, join: number, seconds: number, departing: number, options: { showCaption?: boolean; showInlet?: boolean; blueprint?: boolean }) {
  const departure = twistDepartureState(departing);
  const assemblyScale = width < 420 ? 0.56 : 0.62;
  // Once detached, render the same cached silicone body used for winding.
  // Its opacity is applied to the whole surface instead of each mesh face.
  if (!options.blueprint && departing >= 0.55) {
    const scale = mix(assemblyScale, 1.1, departure.travel);
    const projectedHalfLength = 150 * Math.cos(0.29) * Math.min(width / 445, height / 405) * scale;
    const anchorY = 0.72 - projectedHalfLength / height;
    return drawCachedPose(ctx, width, height, {
      kind: "cw", activation: 1, x: mix(0.54, 0.5, departure.travel),
      y: mix(anchorY, windingBodyY(width, height), departure.travel),
      scale,
      opacity: mix(1, 0.8, ease((departing - 0.55) / 0.17)),
      opening: 0, mount: false, inlet: false,
    }, 0, {
      rotation: departure.rotation, arrows: 0,
      rod: ease((departing - 0.72) / 0.28),
    });
  }
  const scene: Primitive[] = [];
  const hoses: (() => void)[] = [];
  const kinds: MotionKind[] = ["left", "cw", "extend"];
  const motion = assemblyState(seconds).motion;
  let windingAxis: ArrowPoint[] | undefined;
  for (let slot = 0; slot < kinds.length; slot++) {
    const opacity = slot === 1 ? 1 : departure.others;
    if (opacity <= 0) continue;
    const geometry = drawActuator(ctx, width, height, 5, {
      kind: kinds[slot], activation: 1, x: [0.17, 0.5, 0.83][slot], y: 0.48,
      scale: width < 420 ? 0.36 : 0.43, opacity, opening: 0, inlet: options.showInlet !== false,
      departure: slot === 1 ? departing : undefined, blueprint: options.blueprint,
      assembly: { join, motion, slot },
    }, scene, hoses);
    if (slot === 1 && departing > 0) windingAxis = geometry.axis;
  }
  scene.sort((a, b) => a.depth - b.depth);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (options.blueprint) {
    for (const primitive of scene) {
      if (!primitive.blueprint || !primitive.width || primitive.overlay || (primitive.opacity ?? 1) === 0) continue;
      ctx.globalAlpha = (primitive.opacity ?? 1) * 0.62;
      ctx.beginPath();
      primitive.points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.strokeStyle = '#e0eff5';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  for (const primitive of scene) {
    if (primitive.overlay) continue;
    ctx.globalAlpha = primitive.opacity ?? 1;
    ctx.beginPath();
    primitive.points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    if (primitive.width) {
      ctx.strokeStyle = primitive.color; ctx.lineWidth = primitive.width; ctx.stroke();
    } else {
      ctx.closePath(); ctx.fillStyle = primitive.color; ctx.fill();
      ctx.strokeStyle = primitive.color; ctx.lineWidth = 0.65; ctx.stroke();
    }
  }
  drawVisibleAssemblyFibers(ctx, scene);
  // The hose plugs into the visible face of the inlet and must be drawn after it.
  for (const drawHose of hoses) drawHose();
  if (options.showCaption !== false) {
    ctx.globalAlpha = join * (departing > 0 ? Math.sin(Math.PI * departing) : 1);
    ctx.font = `${width < 420 ? 8 : 10}px monospace`; ctx.fillStyle = '#c5dce8'; ctx.textAlign = 'center';
    ctx.fillText(departing > 0 ? 'TWIST MODULE' : 'BEND + TWIST + EXTEND', width * 0.5, height * 0.85);
  }
  ctx.restore();
  return windingAxis;
}

// Surface polygons span much more length than each fiber segment. Sorting both
// by their average depth makes a face cover alternating pieces of its own fiber.
// Draw fiber paths after the skin, testing their actual depth against nearby
// surface triangles so front modules still correctly hide the rear fibers.
function drawVisibleAssemblyFibers(ctx: CanvasRenderingContext2D, scene: Primitive[]) {
  const cellSize = 24;
  const grid = new Map<string, Primitive[]>();
  for (const face of scene) {
    if (face.overlay || face.width || (face.opacity ?? 1) < 0.5) continue;
    const xs = face.points.map(p => p.x), ys = face.points.map(p => p.y);
    for (let x = Math.floor(Math.min(...xs) / cellSize); x <= Math.floor(Math.max(...xs) / cellSize); x++) {
      for (let y = Math.floor(Math.min(...ys) / cellSize); y <= Math.floor(Math.max(...ys) / cellSize); y++) {
        const key = `${x},${y}`;
        const bucket = grid.get(key);
        if (bucket) bucket.push(face); else grid.set(key, [face]);
      }
    }
  }
  const groups = new Map<string, { color: string; width: number; opacity: number; paths: Point[][] }>();
  for (const line of scene) {
    if (!line.overlay || !line.width || (line.opacity ?? 1) === 0) continue;
    for (let i = 0; i < line.points.length - 1; i++) {
      const a = line.points[i], b = line.points[i + 1];
      const sample = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
      const nearby = grid.get(`${Math.floor(sample.x / cellSize)},${Math.floor(sample.y / cellSize)}`) ?? [];
      const hidden = nearby.some(face => {
        for (let j = 1; j < face.points.length - 1; j++) {
          const depth = triangleDepth(face.points[0], face.points[j], face.points[j + 1], sample);
          if (depth !== null && depth > sample.z + 0.25) return true;
        }
        return false;
      });
      if (hidden) continue;
      const key = `${line.color}|${line.width}|${line.opacity ?? 1}`;
      let group = groups.get(key);
      if (!group) { group = { color: line.color, width: line.width, opacity: line.opacity ?? 1, paths: [] }; groups.set(key, group); }
      group.paths.push([a, b]);
    }
  }
  for (const group of groups.values()) {
    ctx.globalAlpha = group.opacity; ctx.strokeStyle = group.color; ctx.lineWidth = group.width;
    ctx.beginPath();
    for (const [a, b] of group.paths) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    ctx.stroke();
  }
}

function triangleDepth(a: Point, b: Point, c: Point, sample: Point): number | null {
  const denominator = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
  if (Math.abs(denominator) < 0.000001) return null;
  const u = ((b.y - c.y) * (sample.x - c.x) + (c.x - b.x) * (sample.y - c.y)) / denominator;
  const v = ((c.y - a.y) * (sample.x - c.x) + (a.x - c.x) * (sample.y - c.y)) / denominator;
  const w = 1 - u - v;
  return u >= -0.00001 && v >= -0.00001 && w >= -0.00001 ? u * a.z + v * b.z + w * c.z : null;
}

const windingRailClearance = 0.23;

function windingBodyLift(width: number, height: number) {
  const toolScale = width < 420 ? 0.7 : 1;
  // Shorten the distance between the carriage joint and nozzle by 35%.
  return 0.35 * Math.max(0, height * windingRailClearance - 21 * toolScale);
}

function windingBodyY(width: number, height: number) {
  const sceneLift = Math.min(45, height * 0.1);
  return 0.56 - (windingBodyLift(width, height) + sceneLift) / height;
}

const windingFadeIn = 0.18;
const windingTravel = 6.35 / 1.25;
const windingHold = windingFadeIn + windingTravel + 0.2;
const windingFinish = windingHold + 0.45;
export const manufacturingEndTime = windingFinish + 6.9;

// The wound tube stays anchored while the rod travels along its original axis.
function drawDemolding(ctx: CanvasRenderingContext2D, width: number, height: number, seconds: number) {
  const pullDuration = 2.75;
  const pull = ease(seconds / pullDuration);
  const compare = ease((seconds - pullDuration) / 0.85);
  const pose: Pose = {
    kind: "cw", activation: 1, x: 0.5, y: windingBodyY(width, height), scale: 1.1,
    opacity: 0.8, opening: 0, inlet: false, mount: false,
  };
  const rotation = Math.PI / 2;
  const unit = Math.min(width / 445, height / 405);
  const tubeRadius = 39 * unit * pose.scale;
  const rowSpacing = 2 * tubeRadius + 1.18 * Math.max(10, height * 0.035) + windingBodyLift(width, height);
  if (pull < 1) {
    drawCachedPose(ctx, width, height, { ...pose, x: pose.x + 1.05 * pull }, 0,
      { rotation, arrows: 0, rod: 1, rodOnly: true });
  }
  drawCachedPose(ctx, width, height, pose, 0, {
    rotation, arrows: 0,
    demolding: {
      distortion: pull,
      bodyOpacity: 1 - 0.76 * ease(pull / 0.38) * (1 - compare),
      backboneOpacity: ease(pull / 0.2),
    },
  });
  if (compare === 0) return;
  const intendedY = pose.y + rowSpacing / height;
  drawCachedPose(ctx, width, height, { ...pose, y: intendedY, opacity: pose.opacity * compare }, 0, {
    rotation, arrows: 0, demolding: { distortion: 0, bodyOpacity: 1, backboneOpacity: 1 },
  });
  ctx.save();
  ctx.globalAlpha = compare;
  ctx.fillStyle = '#c5dce8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${width < 420 ? 9 : 11}px monospace`;
  ctx.fillText('After Removal', width * pose.x, height * pose.y - tubeRadius - 12);
  ctx.fillText('Intended Pattern', width * pose.x, height * intendedY + tubeRadius + 12);
  ctx.restore();
}
export function windingState(seconds: number) {
  const elapsed = Math.max(0, seconds);
  const head = ease((elapsed - windingFadeIn) / windingTravel);
  const opacity = ease(elapsed / windingFadeIn) * (1 - ease((elapsed - windingHold) / (windingFinish - windingHold)));
  return { head, wound: head, opacity, supportOpacity: ease(elapsed / windingFadeIn) };
}

function drawWindingMachine(ctx: CanvasRenderingContext2D, width: number, height: number, axis: ArrowPoint[], state: ReturnType<typeof windingState>, seconds: number) {
  const [left, right] = axis;
  const modelScale = Math.min(width / 445, height / 405) * 1.1;
  const tubeRadius = 39 * modelScale;
  const headX = mix(left.x, right.x, mix(0.02, 0.98, state.head));
  const railY = left.y + windingBodyLift(width, height) - tubeRadius - height * windingRailClearance;
  const contactY = left.y - tubeRadius + Math.sin(seconds * 7) * 2;
  const unit = width < 420 ? 0.7 : 1;
  ctx.save(); ctx.globalAlpha = state.supportOpacity;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // A slim linear gantry and sliding carriage make the tool's travel readable.
  ctx.strokeStyle = '#779bb4'; ctx.lineWidth = 7 * unit;
  ctx.beginPath(); ctx.moveTo(left.x - 22 * unit, railY); ctx.lineTo(right.x + 22 * unit, railY); ctx.stroke();
  ctx.strokeStyle = '#c7e2ee'; ctx.lineWidth = 1.3 * unit;
  ctx.beginPath(); ctx.moveTo(left.x - 22 * unit, railY - 2 * unit); ctx.lineTo(right.x + 22 * unit, railY - 2 * unit); ctx.stroke();
  ctx.globalAlpha = state.opacity;
  ctx.fillStyle = '#263f54'; ctx.strokeStyle = '#8baec3'; ctx.lineWidth = 1.2 * unit;
  ctx.beginPath(); ctx.roundRect(headX - 19 * unit, railY - 13 * unit, 38 * unit, 27 * unit, 4 * unit); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#a6f3ff'; ctx.beginPath(); ctx.arc(headX + 10 * unit, railY - 5 * unit, 2 * unit, 0, Math.PI * 2); ctx.fill();
  // Two articulated links lead to a narrow fiber guide above the silicone.
  const elbowX = headX + (10 + 4 * Math.sin(seconds * 2)) * unit;
  const elbowY = mix(railY + 13 * unit, contactY - 8 * unit, 0.5);
  const nozzleY = contactY - 8 * unit;
  ctx.beginPath(); ctx.moveTo(headX, railY + 13 * unit); ctx.lineTo(elbowX, elbowY); ctx.lineTo(headX, nozzleY);
  ctx.strokeStyle = '#35566d'; ctx.lineWidth = 11 * unit; ctx.stroke();
  ctx.strokeStyle = '#a8c3d3'; ctx.lineWidth = 6 * unit; ctx.stroke();
  for (const joint of [{ x: headX, y: railY + 13 * unit }, { x: elbowX, y: elbowY }]) {
    ctx.fillStyle = '#314e65'; ctx.beginPath(); ctx.arc(joint.x, joint.y, 5 * unit, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#abd1e0'; ctx.beginPath(); ctx.arc(joint.x, joint.y, 2 * unit, 0, Math.PI * 2); ctx.fill();
  }
  // A compact split guide seats the fiber at the surface, without an exposed
  // spool or a loose feed wire obscuring the tool's silhouette.
  const guideY = contactY - 21 * unit;
  ctx.fillStyle = '#9fbdce'; ctx.strokeStyle = '#37596f'; ctx.lineWidth = 1.2 * unit;
  ctx.beginPath(); ctx.roundRect(headX - 7 * unit, guideY, 14 * unit, 15 * unit, 3 * unit); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d6e7ef'; ctx.fillRect(headX - 5 * unit, guideY + 3 * unit, 3 * unit, 9 * unit);
  ctx.strokeStyle = '#c8e0ec'; ctx.lineWidth = 2.8 * unit;
  ctx.beginPath();
  ctx.moveTo(headX - 4 * unit, contactY - 6 * unit); ctx.lineTo(headX - 2 * unit, contactY + 2 * unit);
  ctx.moveTo(headX + 4 * unit, contactY - 6 * unit); ctx.lineTo(headX + 2 * unit, contactY + 2 * unit); ctx.stroke();
  ctx.restore();
}

const settledAirflowFrames = new WeakMap<CanvasRenderingContext2D, {
  width: number; height: number; ratio: number; image: HTMLCanvasElement; drawFlow: FlowRenderer;
}>();

function drawSettledAirflow(ctx: CanvasRenderingContext2D, width: number, height: number, pose: Pose, airflow: Airflow) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  let cached = settledAirflowFrames.get(ctx);
  if (!cached || cached.width !== width || cached.height !== height || cached.ratio !== ratio) {
    const image = document.createElement("canvas");
    image.width = Math.ceil(width * ratio);
    image.height = Math.ceil(height * ratio);
    const layer = image.getContext("2d")!;
    layer.scale(ratio, ratio);
    const { drawFlow } = drawActuator(layer, width, height, 0, pose, undefined, undefined, 1, 0);
    cached = { width, height, ratio, image, drawFlow };
    settledAirflowFrames.set(ctx, cached);
  }
  ctx.drawImage(cached.image, 0, 0, cached.image.width / ratio, cached.image.height / ratio);
  cached.drawFlow(ctx, airflow);
}

function drawAirParticle(ctx: CanvasRenderingContext2D, point: ArrowPoint, radius: number, opacity: number) {
  if (opacity <= 0 || radius <= 0) return;
  ctx.fillStyle = `rgba(105,201,255,${opacity * 0.25})`;
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius * 1.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(199,239,255,${opacity * 0.92})`;
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function drawFolderActuator(ctx: CanvasRenderingContext2D, bend: number, tint: number) {
  ctx.save();
  ctx.translate(150, 77);
  ctx.rotate(Math.PI / 2);
  ctx.scale(0.5, 0.5);
  ctx.translate(-222.5, -202.5);
  drawActuator(ctx, 445, 405, 0, {
    kind: "left", activation: bend, x: 0.5, y: 0.5, scale: 1, opacity: 1,
    opening: 0, inlet: false, mount: false, blueprint: true, previewTint: tint,
  });
  ctx.restore();
}

function drawActuator(ctx: CanvasRenderingContext2D, width: number, height: number, introSeconds: number, pose: Pose, scene?: Primitive[], hoses?: (() => void)[], pneumaticProgress = 0, scrollParticleOpacity = 1, frost = ease(pneumaticProgress / 0.12)) {
  ctx.save(); ctx.globalAlpha = pose.opacity;
  const pressure = pose.activation;
  const departure = twistDepartureState(pose.departure ?? 0);
  const join = (pose.assembly?.join ?? 0) * (1 - departure.unbundle);
  const motion = pose.assembly?.motion ?? 0;
  const soloBend = (pose.kind === "left" ? 1 : 0) * pressure * 1.95;
  const bend = mix(soloBend, combinedMotion.bend * motion, join) * (pose.previewTint === undefined ? 1 : 0.82);
  const twistDirection = pose.kind === "cw" ? 1 : 0;
  const twist = mix(twistDirection * pressure * 2.1, combinedMotion.twist * motion, join);
  const radius = (36 + pressure * 3) * (pose.kind === "extend" ? 0.86 : 1);
  const soloLength = pose.kind === "extend" ? 300 * (1 + pressure * 0.3) : 300 + radius * Math.abs(soloBend) * 0.88;
  const length = mix(soloLength, 300 * (1 + combinedMotion.extension * motion), join);
  const slot = pose.assembly?.slot ?? 1;
  const inletOpacity = pose.inlet ? (pose.assembly && slot !== 1 ? 1 - ease(join / 0.6) : 1) * (1 - departure.hardwareFade) : 0;
  const offsetX = [-Math.sqrt(3) * 24, 0, Math.sqrt(3) * 24][slot] * join;
  const offsetZ = [-24, 48, -24][slot] * join;
  const scan = introScanState(introSeconds);
  const opening = pose.opening;
  const wrapHighlight = mix(0.25, 0, opening);
  const highlightAt = (t: number, normal: number) => mix(normal,
    scan.opacity * Math.exp(-(((t - scan.position) / 0.17) ** 2)), opening);
  const pitch = mix(0.29, 0.42, join);
  const yaw = mix(0.41, 0.25, pose.opening);

  function center(t: number): Point {
    if (Math.abs(bend) < 0.001) return { x: 0, y: length * t, z: 0 };
    const r = length / bend;
    return { x: -r * (1 - Math.cos(bend * t)), y: r * Math.sin(bend * t), z: 0 };
  }
  function framePoint(t: number, radialX: number, radialZ: number, along = 0): Point {
    const c = center(t), angle = twist * t;
    const x = (radialX + offsetX) * Math.cos(angle) - (radialZ + offsetZ) * Math.sin(angle);
    const z = (radialX + offsetX) * Math.sin(angle) + (radialZ + offsetZ) * Math.cos(angle);
    return { x: c.x + x * Math.cos(bend * t) - along * Math.sin(bend * t),
      y: c.y + x * Math.sin(bend * t) + along * Math.cos(bend * t), z };
  }
  function surface(t: number, phi: number, extra = 0): Point {
    // Keep the top full-width and square to the sidewall; soften only the base.
    const edgeDistance = t * length;
    const bevel = 3.5;
    const rounding = edgeDistance < bevel ? bevel - Math.sqrt(bevel * bevel - (bevel - edgeDistance) ** 2) : 0;
    const localRadius = radius - rounding + extra;
    return framePoint(t, localRadius * Math.cos(phi), localRadius * Math.sin(phi));
  }
  const turnCenter = pose.blueprint && pose.previewTint === undefined ? center(0.5) : { x: 0, y: 0, z: 0 };
  function project(p: Point): Point {
    const relativeX = p.x - turnCenter.x;
    const relativeY = p.y - turnCenter.y;
    const x = relativeX * Math.cos(yaw) + p.z * Math.sin(yaw);
    const z = -relativeX * Math.sin(yaw) + p.z * Math.cos(yaw);
    return { x, y: -relativeY * Math.cos(pitch) + z * Math.sin(pitch), z: relativeY * Math.sin(pitch) + z * Math.cos(pitch) };
  }

  const extent: Point[] = [];
  const previewTint = pose.previewTint;
  const extentSteps = previewTint === undefined ? 32 : 12;
  const radialSteps = previewTint === undefined ? 24 : 12;
  for (let i = 0; i <= extentSteps; i++) for (let j = 0; j < radialSteps; j++) {
    extent.push(project(surface(i / extentSteps, j * Math.PI * 2 / radialSteps)));
  }
  const minX = Math.min(...extent.map(p => p.x));
  const maxX = Math.max(...extent.map(p => p.x));
  const minY = Math.min(...extent.map(p => p.y));
  const maxY = Math.max(...extent.map(p => p.y));
  const assemblyScale = width < 420 ? 0.56 : 0.62;
  const displayScale = pose.departure === undefined
    ? mix(pose.scale, assemblyScale, join)
    : mix(mix(pose.scale, assemblyScale, pose.assembly?.join ?? 0), 1.1, departure.travel);
  const scale = Math.min(width / 445, height / 405) * displayScale;
  const soloShiftX = width * pose.x - (minX + maxX) / 2 * scale;
  const soloShiftY = pose.assembly
    ? height * 0.68 - project({ x: 0, y: -23, z: 0 }).y * scale
    : height * pose.y - (minY + maxY) / 2 * scale;
  const shiftX = pose.blueprint && previewTint === undefined ? width * 0.5 : mix(mix(soloShiftX, width * 0.54, join), width * 0.5 - (minX + maxX) / 2 * scale, departure.travel);
  const shiftY = pose.blueprint && previewTint === undefined ? height * 0.5 : mix(mix(soloShiftY, height * 0.72, join), height * windingBodyY(width, height) - (minY + maxY) / 2 * scale, departure.travel);
  const pivotX = shiftX + (minX + maxX) / 2 * scale;
  const pivotY = shiftY + (minY + maxY) / 2 * scale;
  const screen = (p: Point) => {
    const x = shiftX + p.x * scale - pivotX, y = shiftY + p.y * scale - pivotY;
    return { x: pivotX + x * Math.cos(departure.rotation) - y * Math.sin(departure.rotation),
      y: pivotY + x * Math.sin(departure.rotation) + y * Math.cos(departure.rotation) };
  };

  const primitives: Primitive[] = [];
  const fibers: FiberSegment[] = [];
  let pieceOpacity = 1;
  function add(points: Point[], color: string, lineWidth?: number, foreground = false, blueprint = true) {
    const projected = points.map(project);
    primitives.push({ points: projected, color, width: lineWidth, depth: projected.reduce((sum, p) => sum + p.z, 0) / projected.length + (foreground && !pose.assembly ? 1000 : 0), opacity: pieceOpacity, overlay: foreground, blueprint });
  }
  function facesCamera(t: number, phi: number, threshold = 0.02) {
    phi += twist * t;
    const normal = { x: Math.cos(phi) * Math.cos(bend * t), y: Math.cos(phi) * Math.sin(bend * t), z: Math.sin(phi) };
    return project(normal).z > threshold;
  }
  const sides = pose.assembly && pose.departure === undefined ? 40 : 64;
  // A circular skin has no visible rotational orientation. Keep its mesh
  // aligned along the tube; only the fiber paths and module offsets twist.
  const skinSurface = (t: number, phi: number) => surface(t, phi - twist * t);
  const rings = [0, 0.002, 0.005, 0.009, 0.014,
    ...Array.from({ length: pose.assembly ? 21 : 29 }, (_, i) => 0.02 + 0.96 * i / (pose.assembly ? 20 : 28)),
    0.986, 0.991, 0.995, 0.998, 1];
  const air = clamp01(pneumaticProgress);
  const intake = ease(air / 0.12);
  const pressureGlow = ease((air - 0.12) / 0.5);
  const shellOpacity = mix(1, 0.68, frost);
  pieceOpacity = shellOpacity;
  for (let i = 0; !pose.blueprint && i < rings.length - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const a = j / sides * Math.PI * 2;
      const b = (j + 1) / sides * Math.PI * 2;
      if (!facesCamera((rings[i] + rings[i + 1]) / 2, (a + b) / 2 - twist * (rings[i] + rings[i + 1]) / 2, -0.02)) continue;
      const phi = (a + b) / 2;
      const light = 54 + 26 * Math.max(0, Math.cos(phi - 0.95)) + 5 * Math.exp(-(((phi - 0.72) / 0.34) ** 2)) - wrapHighlight * 5;
      add([skinSurface(rings[i], a), skinSurface(rings[i + 1], a), skinSurface(rings[i + 1], b), skinSurface(rings[i], b)], `hsl(207 22% ${light}%)`);
    }
  }
  if (pose.blueprint) {
    // The folder icon uses only the tube's two rims and its outside contours.
    for (const t of [0, 1]) add(Array.from({ length: 65 }, (_, j) => skinSurface(t, j / 64 * Math.PI * 2)), '#e0eff5', 2);
    const silhouetteAngle = yaw;
    for (const phi of [silhouetteAngle, silhouetteAngle + Math.PI]) {
      add(Array.from({ length: 49 }, (_, i) => skinSurface(i / 48, phi)), '#e0eff5', 2);
    }
  }
  pieceOpacity = 1;
  const bottomCap = Array.from({ length: sides }, (_, j) => skinSurface(0, j / sides * Math.PI * 2));
  if (!pose.blueprint) add(bottomCap, '#587188');
  // A flat, solid elliptical end matches the original cylinder design.
  // One filled face keeps the top even, without a dome or inset rim.
  if (!pose.blueprint) add(Array.from({ length: sides }, (_, j) => skinSurface(1, j / sides * Math.PI * 2)), '#c3d5de');
  pieceOpacity = 1 - departure.hardwareFade;
  // Seat each fiber into the exact cap/sidewall boundary at both ends.
  const fiberSurface = (t: number, phi: number, lift: number) =>
    surface(t, phi, lift * ease(Math.min(t, 1 - t) / 0.008));
  // Two individual counter-wound threads. Shallow pitch resembles the prototype.
  const windings = pose.kind === "cw" ? [1] : [-1, 1];
  const turns = twistDirection ? mix(pose.mount === false ? 5 : 8, 5, departure.hardwareFade) : 15;
  for (const direction of pose.blueprint ? [] : windings) {
    const samples = pose.assembly ? 420 : 600;
    for (let i = 0; i < samples; i++) {
      const a = i / samples; const b = (i + 1) / samples;
      const middlePhi = direction * (a + b) / 2 * Math.PI * 2 * turns + 0.3;
      if (facesCamera((a + b) / 2, middlePhi)) {
        const from = fiberSurface(a, direction * a * Math.PI * 2 * turns + 0.3, 0.7);
        const to = fiberSurface(b, direction * b * Math.PI * 2 * turns + 0.3, 0.7);
        const highlight = highlightAt((a + b) / 2, 0.25);
        const color = direction === 1
          ? `rgba(133,232,246,${mix(0.28, 0.12, opening) + highlight * 0.72})`
          : `rgba(226,246,248,${mix(0.3, 0.12, opening) + highlight * 0.65})`;
        if (pose.mount !== false) add([from, to], color, 0.8 + highlight * 0.85, true);
        fibers.push({ from: screen(project(from)), to: screen(project(to)), t: b });
      }
    }
  }
  // Three parallel strands on the same, shorter side: this is not a central rod.
  if (!pose.blueprint && pose.kind === "left") for (const phi of [2.38, 2.54, 2.7]) {
    for (let i = 0; i < 110; i++) {
      const highlight = highlightAt((i + 0.5) / 110, 0.9);
      if (facesCamera((i + 0.5) / 110, phi)) add([fiberSurface(i / 110, phi, 1.4), fiberSurface((i + 1) / 110, phi, 1.4)], `rgba(246,184,132,${mix(0.35, 0.12, opening) + highlight * 0.65})`, 1.05 + highlight * 0.65, true);
    }
  }
  if (pose.mount !== false) {
    // A compact, six-sided mount with shallow bevels, sized like the former collar.
    const collar = [{ y: -23, r: 46 }, { y: -20, r: 48 }, { y: -3, r: 48 }, { y: 0, r: 46 }];
    const hexPoint = (ring: { y: number; r: number }, corner: number, top = false): Point => {
      const angle = corner * Math.PI / 3 + Math.PI / 6;
      return framePoint(top ? 1 : 0, ring.r * Math.cos(angle), ring.r * Math.sin(angle), top ? -ring.y : ring.y);
    };
    for (const top of pose.assembly ? [false, true] : [false]) {
      pieceOpacity = (top ? join : 1) * (1 - departure.hardwareFade);
      for (let i = 0; !pose.blueprint && i < collar.length - 1; i++) {
        for (let j = 0; j < 6; j++) {
          const normal = (j + 0.5) * Math.PI / 3 + Math.PI / 6;
          const light = 29 + 22 * Math.max(0, Math.cos(normal - 0.9)) + (i === 2 ? 9 : 0);
          add([hexPoint(collar[i], j, top), hexPoint(collar[i + 1], j, top), hexPoint(collar[i + 1], j + 1, top), hexPoint(collar[i], j + 1, top)], `hsl(208 19% ${light}%)`);
        }
      }
      for (const end of pose.blueprint ? [] : [collar[0], collar[collar.length - 1]]) {
        add(Array.from({ length: 6 }, (_, j) => hexPoint(end, j, top)), (end.y === 0) !== top ? '#7793a7' : '#526e83');
      }
      if (pose.blueprint) {
        for (const end of [collar[0], collar[collar.length - 1]]) {
          add(Array.from({ length: 7 }, (_, j) => hexPoint(end, j, top)), '#e0eff5', 2);
        }
        for (let j = 0; j < 6; j++) add([hexPoint(collar[0], j, top), hexPoint(collar[collar.length - 1], j, top)], '#e0eff5', 2);
      }
      if (top && !pose.blueprint) for (let j = 0; j < 6; j++) {
        add([hexPoint(collar[0], j, top), hexPoint(collar[0], j + 1, top)], 'rgba(167,219,239,0.8)', 1, true);
      }
    }
    pieceOpacity = 1;
  }
  if (inletOpacity > 0) {
    pieceOpacity = inletOpacity;
    // A compact front-facing barb and short hose, rather than a long dangling tube.
    for (let j = 0; j < 32; j++) {
      const a = j / 32 * Math.PI * 2, b = (j + 1) / 32 * Math.PI * 2;
      const port = (phi: number, z: number): Point => framePoint(0, 5 * Math.cos(phi), z, -12 + 5 * Math.sin(phi));
      add([port(a, 43), port(a, 62), port(b, 62), port(b, 43)], '#8caabb');
    }
    add(Array.from({ length: 32 }, (_, j) => framePoint(0, 4 * Math.cos(j / 32 * Math.PI * 2), 62.1, -12 + 4 * Math.sin(j / 32 * Math.PI * 2))), '#183b50');
    pieceOpacity = 1;
  }
  if (scene) scene.push(...primitives.map(primitive => ({ ...primitive,
    points: primitive.points.map(p => ({ ...screen(p), z: p.z })),
    width: primitive.width ? primitive.width * Math.min(scale, 1.35) : undefined,
    opacity: pose.opacity * (primitive.opacity ?? 1),
  })));
  else primitives.sort((a, b) => a.depth - b.depth);
  if (pressureGlow > 0) {
    ctx.save();
    const spread = ease((air - 0.08) / 0.42);
    for (let i = 0; i < 20; i++) {
      const t = (i + 0.8) / 21;
      const glow = screen(project(framePoint(t, 0, 0)));
      const r = Math.min(radius * 0.78, length * Math.min(t, 1 - t) * 0.7) * scale;
      const alpha = pressureGlow * ease((spread - t) / 0.18) * 0.21;
      if (alpha <= 0) continue;
      const light = ctx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, r);
      light.addColorStop(0, `rgba(108,202,255,${alpha})`);
      light.addColorStop(1, 'rgba(108,202,255,0)');
      ctx.fillStyle = light;
      ctx.fillRect(glow.x - r, glow.y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 52; i++) {
      const birth = 0.08 + i * 0.011;
      const reach = ease((air - birth) / (0.17 + (i % 7) * 0.058));
      const t = 0.025 + reach * (0.89 * ((i * 29) % 53) / 53);
      const angle = i * 2.39996 + 0.8 * reach;
      const offset = radius * (0.14 + (i % 9) * 0.059);
      const point = screen(project(framePoint(t, Math.cos(angle) * offset, Math.sin(angle) * offset)));
      const alpha = scrollParticleOpacity * ease((air - birth) / 0.08) * (1 - 0.82 * ease((air - 0.9) / 0.1));
      drawAirParticle(ctx, point, Math.min(1.8, scale * (1.25 + (i % 4) * 0.22)), alpha);
    }
    ctx.restore();
  }
  for (const primitive of scene ? [] : primitives) {
    if (air > 0 || frost > 0) ctx.globalAlpha = pose.opacity * (primitive.opacity ?? 1);
    ctx.beginPath();
    primitive.points.forEach((p, i) => { const q = screen(p); if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
    if (primitive.width) {
      ctx.strokeStyle = primitive.color; ctx.lineWidth = primitive.width * Math.min(scale, 1.35); ctx.lineCap = 'round'; ctx.stroke();
    } else {
      ctx.closePath(); ctx.fillStyle = primitive.color; ctx.fill();
      // Overlap face edges slightly to avoid antialiasing seams in the silicone skin.
      if (frost > 0 && primitive.opacity === shellOpacity) ctx.globalAlpha *= mix(1, 0.22, frost);
      ctx.strokeStyle = primitive.color; ctx.lineWidth = 0.65; ctx.stroke();
    }
  }
  if (previewTint !== undefined) {
    function drawStrands(paths: ((t: number) => number)[], steps: number, color: [number, number, number], width: number) {
      ctx.beginPath();
      for (const path of paths) {
        let connected = false;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const phi = path(t);
          if (!facesCamera(t, phi)) {
            connected = false;
            continue;
          }
          const point = screen(project(fiberSurface(t, phi, 0.7)));
          if (connected) ctx.lineTo(point.x, point.y);
          else ctx.moveTo(point.x, point.y);
          connected = true;
        }
      }
      const tint = previewTint ?? 0;
      const [r, g, b] = color.map((value, i) => mix([219, 235, 246][i], value, tint));
      ctx.lineCap = "round";
      ctx.strokeStyle = `rgba(${r},${g},${b},${0.14 * tint})`;
      ctx.lineWidth = width + 3;
      ctx.stroke();
      ctx.strokeStyle = `rgba(${r},${g},${b},${mix(0.48, 0.93, tint)})`;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    drawStrands([-1, 1].map(direction => t => direction * t * Math.PI * 16 + 0.3), 240, [139, 229, 240], 1.35);
    drawStrands([2.38, 2.54, 2.7].map(phi => () => phi), 40, [246, 184, 132], 1.65);
  }
  const port = screen(project(framePoint(0, 0, 62.1, -12)));
  const hosePoint = (x: number, y: number) => ({
    x: port.x + (x * Math.cos(departure.rotation) - y * Math.sin(departure.rotation)) * scale,
    y: port.y + (x * Math.sin(departure.rotation) + y * Math.cos(departure.rotation)) * scale,
  });
  const control1 = hosePoint(7, 6);
  const control2 = hosePoint(21, 12);
  const tip = hosePoint(23, 29);
  function inletPoint(phase: number) {
    const t = 1 - phase;
    return {
      x: phase ** 3 * port.x + 3 * phase * phase * t * control1.x + 3 * phase * t * t * control2.x + t ** 3 * tip.x,
      y: phase ** 3 * port.y + 3 * phase * phase * t * control1.y + 3 * phase * t * t * control2.y + t ** 3 * tip.y,
    };
  }
  function drawFlow(layer: CanvasRenderingContext2D, { elapsed, opacity }: Airflow) {
    if (opacity <= 0) return;
    layer.save();
    layer.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const phase = (elapsed * (1.55 + i * 0.09) + i / 4) % 1;
      const fade = ease(phase / 0.15) * ease((1 - phase) / 0.15);
      drawAirParticle(layer, inletPoint(phase), scale * 0.75, opacity * fade * 0.72);
    }
    for (let i = 0; i < 19; i++) {
      const phase = (elapsed * (0.56 + (i % 6) * 0.065) + i / 19) % 1;
      const fade = ease(phase / 0.09) * (1 - ease((phase - 0.74) / 0.26));
      const angle = i * 2.39996 + phase * (0.45 + (i % 3) * 0.2);
      const radial = radius * (0.12 + (i % 7) * 0.052) * (1 + 0.28 * ease((phase - 0.6) / 0.4));
      const chamberPoint = (p: number) => screen(project(framePoint(
        0.04 + p * 0.89, Math.cos(angle) * radial, Math.sin(angle) * radial,
      )));
      const point = chamberPoint(phase);
      const tail = chamberPoint(Math.max(0, phase - 0.03));
      const alpha = opacity * fade;
      layer.strokeStyle = `rgba(129,215,255,${alpha * 0.25})`;
      layer.lineWidth = Math.min(1.3, scale * 1.5);
      layer.beginPath();
      layer.moveTo(tail.x, tail.y);
      layer.lineTo(point.x, point.y);
      layer.stroke();
      drawAirParticle(layer, point, Math.min(1.6, scale * (1.2 + (i % 4) * 0.2)), alpha * 0.74);
    }
    layer.restore();
  }
  if (inletOpacity > 0) {
    const drawHose = () => {
      ctx.save();
      ctx.globalAlpha = pose.opacity * inletOpacity;
      ctx.beginPath();
      ctx.moveTo(port.x, port.y);
      ctx.bezierCurveTo(control1.x, control1.y, control2.x, control2.y, tip.x, tip.y);
      ctx.strokeStyle = '#41657c';
      ctx.lineWidth = 5 * scale;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#a9d9e7';
      ctx.lineWidth = 2 * scale;
      ctx.stroke();
      const stream = scrollParticleOpacity * intake * (1 - ease((air - 0.9) / 0.1));
      if (stream > 0) for (let i = 0; i < 6; i++) {
        const phase = (air * 4.6 + i / 6) % 1;
        const point = inletPoint(phase);
        const alpha = stream * ease(phase / 0.15) * ease((1 - phase) / 0.15);
        drawAirParticle(ctx, point, scale * 0.8, alpha);
      }
      ctx.restore();
    };
    if (hoses) hoses.push(drawHose);
    else drawHose();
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
  return { baseY: screen(project({ x: 0, y: -23, z: 0 })).y, arrow, fibers, drawFlow, sampleFiber: (t: number, angle: number) => ({
    point: screen(project(fiberSurface(t, angle, 0.7))),
    visible: facesCamera(t, angle),
  }), axis: [screen(project(framePoint(0, 0, 0))), screen(project(framePoint(1, 0, 0)))] };
}
