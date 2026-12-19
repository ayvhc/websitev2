import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const steel = 0x99a5af,
  light = 0xd3dae0,
  dark = 0x26313b,
  brass = 0xd8a14d,
  amber = 0xffa315,
  cobalt = 0x246aff,
  mixed = 0x38697a;
type Point = [number, number, number];
const ease = (x: number) => {
  const t = T.MathUtils.clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

// Target x, height, field width, azimuth and elevation in radians.
const views = [
  [-3.6, 2.42, 14.4, 0.18, 0.17],
  [0, -0.7, 4.6, -0.32, 0.07],
  [0, 3.8, 6.85, 0.21, 0.085],
  [0, 1.55, 4.9, -0.15, 0.07],
  [1.35, -0.4, 5, 0.16, -0.07],
  [1.5, 3.1, 10, 0.12, 0.08],
  [0, 1.8, 14.6, 0.63, 0.28],
];

export function mount(host: HTMLDivElement) {
  const video = host.querySelector("video")!;
  const canvas = host.querySelector("canvas")!;
  const overlays = host.querySelectorAll<SVGGElement>("svg>g");
  const chapters = Array.from(host.querySelectorAll<HTMLElement>("section"));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const room = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.035);
  room.dispose();
  pmrem.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.62;
  scene.add(new T.HemisphereLight(0xf3f8ff, 0x8395ba, 0.58));
  for (const [x, y, z, power] of [
    [5, 9, 6, 2],
    [-5, 2, -4, 2],
    [-6, 2, 1, 1.5],
  ]) {
    const sun = new T.DirectionalLight(0xffffff, power);
    sun.position.set(x, y, z);
    scene.add(sun);
  }
  function group(parent: T.Object3D = scene) {
    const g = new T.Group();
    parent.add(g);
    return g;
  }
  const head = group(),
    cover = group(head),
    optics = group(head),
    conventional = group(),
    rotor = group(head);
  function part(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z = 0,
  ) {
    const ink = [amber, cobalt, mixed, 0xff7541, 0xbaffff].includes(color);
    const mat = new T.MeshStandardMaterial({
      color,
      roughness:
        ink || color === 0x96bcd8 ? 0.64 : color === dark ? 0.52 : 0.395,
      metalness: ink || color === 0x96bcd8 ? 0.05 : color === dark ? 0.38 : 0.7,
      emissive: ink ? color : 0,
      emissiveIntensity: 0.24,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function box(
    g: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    return part(
      g,
      new RoundedBoxGeometry(w, h, d, 2, Math.min(0.085, h * 0.2)),
      c,
      x,
      y,
      z,
    );
  }
  function cylinder(
    g: T.Object3D,
    c: number,
    x: number,
    y: number,
    r: number,
    h: number,
    z = 0,
    n = 32,
    bottom = r,
  ) {
    return part(g, new T.CylinderGeometry(r, bottom, h, n), c, x, y, z);
  }
  const markers: { curve: T.CatmullRomCurve3; mesh: T.Mesh; phase: number }[] =
    [];
  function track(curve: T.CatmullRomCurve3, count: number) {
    for (let i = 0; i < count; i++) {
      const mesh = part(
        head,
        new T.ConeGeometry(0.076, 0.16, 12),
        0xffffff,
        0,
        0,
      );
      markers.push({ curve, mesh, phase: i / count });
    }
  }
  function run(g: T.Object3D, c: number, r: number, points: Point[]) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
      false,
      "catmullrom",
      0.16,
    );
    if (c === amber || c === cobalt) {
      track(curve, 4);
      // Compress both layers against the machined face at z = .098.
      // A narrow dark rim exposes the channel walls around the ink.
      const section = (width: number, color: number, z: number) => {
        const strip = part(
          g,
          new T.TubeGeometry(curve, 64, width, 16, false),
          color,
          0,
          0,
          z,
        );
        strip.scale.z = 0.115;
        return strip;
      };
      section(0.147, dark, 0.079);
      return section(r, c, 0.096);
    }
    return part(g, new T.TubeGeometry(curve, 64, r, 12, false), c, 0, 0);
  }
  function screw(g: T.Group, x: number, y: number, z: number, r: number) {
    for (const [color, ratio, offset, n] of [
      [dark, 1.24, 0, 24],
      [light, 0.96, 0.012, 24],
      [0x10171e, 0.53, 0.024, 6],
    ]) {
      cylinder(g, color, x, y, r * ratio, 0.032, z + offset, n).rotation.x =
        Math.PI / 2;
    }
  }
  for (const y of [5.02, 5.19, 6.42, 6.64])
    cylinder(head, steel, 0, y, 0.603, 0.085);
  for (const y of [4.415, 2.445, 2.215])
    box(cover, 0x18222d, 0, y, 0.65, y > 3 ? 4.12 : 3.6, 0.064, 0.49);
  // Outer carriage, mounting rods and split manifold.
  box(head, steel, 0, 6.85, 0, 4.6, 0.29, 2.2);
  box(head, dark, 0, 7.27, 0, 1.36, 0.56, 1.42);
  cylinder(head, dark, 0, 5.85, 0.57, 1.7);
  cylinder(head, steel, 0, 4.9, 0.36, 0.35);
  cylinder(head, light, 0, 4.06, 0.092, 1.52);
  for (const side of [-1, 1]) {
    const x = side * 1.42,
      c = side < 0 ? amber : cobalt;
    cylinder(head, steel, side * 1.98, 5.5, 0.112, 2.9, -0.61);
    cylinder(head, dark, side * 1.98, 7.07, 0.18, 0.16, -0.61, 6);
    cylinder(head, c, x, 5.55, 0.112, 2.4);
    cylinder(head, steel, x, 4.87, 0.29, 0.43, 0, 6);
    cylinder(head, light, x, 5.13, 0.19, 0.12);
    box(head, steel, side * 1.91, 3.78, 0, 0.46, 1.92, 1.84);
    // Short capped side hardware, separate from the vertical feed couplings.
    cylinder(head, dark, side * 2.235, 3.02, 0.25, 0.2, 0, 6).rotation.z =
      Math.PI / 2;
    cylinder(head, steel, side * 2.36, 3.02, 0.175, 0.06).rotation.z =
      Math.PI / 2;
    for (const y of [4.17, 3.16, 2.63])
      screw(cover, side * 1.47, y, 0.956, y < 3 ? 0.083 : 0.128);
    for (const y of [4.77, 6.62])
      cylinder(head, light, side * 1.98, y, 0.19, 0.17, -0.61, 6);
    run(head, c, 0.103, [
      [x, 5.1, 0.16],
      [x, 3.89, 0.16],
      [side * 0.97, 3.43, 0.16],
      [side * 0.48, 3.77, 0.16],
      [0, 3.38, 0.16],
    ]);
    box(head, dark, x, 4.31, 0.104, 0.39, 0.77, 0.03);
    box(head, c, x, 4.31, 0.122, 0.305, 0.77, 0.025);
    box(head, dark, side * 0.96, 1.25, -0.02, 0.44, 0.99, 0.86);
    box(head, 0x41505e, side * 0.79, 1.25, 0, 0.22, 0.46, 0.52);
    cylinder(
      head,
      side < 0 ? 0xbaffff : steel,
      side * 0.659,
      1.25,
      0.145,
      0.09,
    ).rotation.z = Math.PI / 2;
  }
  for (const [y, h, w, c] of [
    [4.56, 0.26, 4.28, light],
    [3.67, 1.48, 4.23, steel],
    [2.86, 0.12, 4.22, dark],
    [2.63, 0.32, 4.28, light],
    [2.31, 0.18, 3.74, steel],
    [2.07, 0.28, 2.72, light],
  ]) {
    box(head, c, 0, y, -0.4, w, h, 0.996);
    box(cover, c, 0, y, 0.67, w, h, 0.55);
  }
  cylinder(head, mixed, 0, 2.62, 0.145, 1.45, 0.153);
  for (let i = 0; i < 6; i++) {
    box(rotor, light, 0, 3.32 - i * 0.143, 0.0, 0.41, 0.053, 0.4).rotation.y =
      i * 0.68;
  }
  rotor.position.z = 0.16;
  box(head, dark, 0, 1.25, -0.44, 2.3, 1.32, 0.42);
  for (const side of [-1, 1]) {
    box(optics, dark, side * 0.571, 1.25, 0.595, 1.116, 1.3, 0.42);
    for (const y of [0.82, 1.68]) screw(optics, side * 0.91, y, 0.81, 0.071);
    for (const y of [0.885, 1.615])
      box(head, 0x3b4b5a, side * 0.87, y, 0.16, 0.58, 0.13, 0.58);
    box(head, 0xb9e3f6, side * 0.209, 1.25, 0.224, 0.027, 1.32, 0.036);
  }
  const glass = box(head, 0x88ceff, 0, 1.25, 0.08, 0.47, 1.38, 0.45);
  Object.assign(glass.material, {
    metalness: 0.08,
    transparent: true,
    opacity: 0.37,
    depthWrite: false,
  });
  cylinder(head, mixed, 0, 1.25, 0.119, 1.39, 0.135);
  const beam = cylinder(head, 0xbaffff, 0, 1.25, 0.026, 1.35, 0.36);
  beam.material.emissiveIntensity = 1.2;
  track(
    new T.CatmullRomCurve3([
      new T.Vector3(0, 2.37, 0.31),
      new T.Vector3(0, 0.77, 0.31),
    ]),
    3,
  );
  track(
    new T.CatmullRomCurve3([
      new T.Vector3(0, -0.06, 0.117),
      new T.Vector3(0, -0.46, 0.117),
    ]),
    1,
  );
  beam.rotation.z = Math.PI / 2;
  cylinder(head, dark, 0, 0.61, 0.47, 0.23);
  cylinder(head, brass, 0, 0.425, 0.32, 0.24, 0, 6);
  cylinder(head, brass, 0, 0.16, 0.258, 0.32, 0, 32, 0.126);
  for (const y of [0.24, 0.285, 0.555])
    cylinder(head, brass, 0, y, y > 0.5 ? 0.348 : 0.25, 0.026);
  cylinder(head, dark, 0, 0.344, 0.297, 0.036);
  // The lower end of the deposited rod remains fixed in world space.
  cylinder(head, mixed, 0, -0.26, 0.116, 0.52);
  const front = cylinder(head, 0xff7541, 0, -0.55, 0.13, 0.099);
  const rod = cylinder(scene, 0x96bcd8, 0, 0, 0.115, 1);
  // Both methods trace the same offset strand. Only the left bed has scaffold.
  for (const bed of [scene, conventional]) {
    box(bed, steel, -0.82, -4.26, 0, 4.45, 0.22, 2.6);
    run(bed, 0x96bcd8, 0.115, [
      [-1.86, -4.15, 0],
      [-1.86, -2.38, 0],
      [-1.64, -2.16, 0],
      [-0.22, -2.16, 0],
      [0, -1.94, 0],
      [0, -1.84, 0],
    ]);
  }
  for (let i = 0; i < 6; i++)
    box(conventional, brass, -1.54 + i * 0.304, -3.21, 0, 0.055, 1.88, 0.38);
  cylinder(conventional, 0x96bcd8, 0, -1.44, 0.115, 0.815);
  box(conventional, steel, 0, 0.49, 0, 1.67, 1.68, 1.52);
  for (let i = 0; i < 5; i++)
    box(conventional, dark, 0, 0.13 + i * 0.169, 0.764, 1.24, 0.07, 0.04);
  cylinder(conventional, brass, 0, -0.673, 0.37, 0.643, 0, 6, 0.11);
  const up = new T.Vector3(0, 1, 0);
  let timer = 0;
  let frame = 0,
    size = 0;
  function paint() {
    frame = 0;
    clearTimeout(timer);
    const width = canvas.clientWidth;
    if (width !== size) {
      size = width;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(width, width, false);
    }
    const offsets = chapters.map((el) => el.offsetTop - chapters[0].offsetTop);
    const scroll = host.scrollTop;
    // Keep the last frame through chapter two, then reveal the existing model.
    const end = Math.max(1, offsets[1]);
    const fade = ease((scroll - end) / (end * 0.25));
    const visible = video.readyState >= 2 && !video.error ? 1 - fade : 0;
    video.style.opacity = String(visible);
    canvas.parentElement!.style.opacity = String(1 - visible);

    // The clip has 121 frames at 24 fps. Seek inside the requested frame.
    // While decoding, leave the newest scroll position for the seeked event.
    if (visible && !video.seeking) {
      const progress = motion.matches ? 0 : T.MathUtils.clamp(scroll / end, 0, 1);
      const target = Math.round(progress * 120);
      if (Math.floor(video.currentTime * 24) !== target)
        video.currentTime = (target + 0.5) / 24;
    }
    if (visible === 1) return;

    let stage = 0;
    for (let i = 1; i < offsets.length; i++)
      stage += ease(
        (scroll - offsets[i - 1]) / Math.max(1, offsets[i] - offsets[i - 1]),
      );
    if (motion.matches) stage = Math.round(stage);
    const index = Math.floor(stage),
      f = stage - index;
    const [x, y, span, yaw, pitch] = views[index].map((v, i) =>
      T.MathUtils.lerp(v, views[Math.min(index + 1, 6)][i], f),
    );
    conventional.position.x = -5.65 - 10 * ease(stage);
    const lift = 1.08 * (1 - ease((stage - 0.28) / 0.72));
    head.position.y = -lift;
    rod.scale.y = 1.26 - lift;
    rod.position.y = -1.845 + rod.scale.y / 2;
    camera.zoom = 2 / span;
    camera.updateProjectionMatrix();
    camera.position
      .setFromSphericalCoords(30, Math.PI / 2 - pitch, yaw)
      .add(new T.Vector3(x, y - lift, 0));
    camera.lookAt(x, y - lift, 0);
    const time = motion.matches ? 0 : performance.now() / 1000;
    const opening =
      ease((stage - 1.28) / 0.62) * (1 - ease((stage - 3.02) / 0.65));
    const jacket = Math.max(
      0,
      1 - Math.abs(stage - 3),
      1 - Math.abs(stage - 5),
    );
    function reveal(panel: T.Group, t: number) {
      panel.position.z = t * 0.68;
      panel.position.x = -t * t * 1.7;
      panel.visible = t < 0.998;
      panel.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.material.transparent = t > 0;
          obj.material.opacity = 1 - ease(t);
          obj.material.depthWrite = t === 0;
        }
      });
    }
    reveal(cover, opening);
    reveal(optics, ease(jacket / 0.8));
    rotor.rotation.y = stage * 12 + time * 2;
    front.material.emissiveIntensity = 0.45 + 0.4 * Math.sin(time * 4);
    front.scale.y = 1 + 0.25 * Math.sin(time * 4);
    for (const { mesh, curve, phase } of markers) {
      const u = (time * 0.52 + phase + 0.35) % 1;
      mesh.position.copy(curve.getPointAt(u));
      mesh.position.z += mesh.position.y > 3.35 ? 0.015 : 0.107;
      mesh.quaternion.setFromUnitVectors(up, curve.getTangentAt(u));
      mesh.visible = stage > 0.55 && stage < 5.5;
    }
    if (!motion.matches && stage > 0.55 && stage < 5.5)
      timer = window.setTimeout(schedule, 36);
    overlays.forEach(
      (el, i) => (el.style.opacity = String(ease(1 - Math.abs(stage - i) * 2))),
    );
    host.parentElement!.style.setProperty(
      "--robot-background-y",
      -0.5 * host.clientHeight * (Math.min(1, stage) + Math.max(0, stage - 5)) +
        "px",
    );
    renderer.render(scene, camera);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  const events = ["loadeddata", "seeked", "error"];
  events.forEach((event) => video.addEventListener(event, schedule));
  const resize = new ResizeObserver(schedule);
  resize.observe(canvas);
  chapters.forEach((el) => resize.observe(el));
  host.addEventListener("scroll", schedule, { passive: true });
  motion.addEventListener("change", schedule);
  paint();
  return () => {
    events.forEach((event) => video.removeEventListener(event, schedule));
    resize.disconnect();
    cancelAnimationFrame(frame);
    host.removeEventListener("scroll", schedule);
    motion.removeEventListener("change", schedule);
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
    env.dispose();
    renderer.dispose();
  };
}
