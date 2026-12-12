import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

let seed = 83;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const range = (a, b) => a + (b - a) * random();
const tau = 2 * Math.PI;
const sphere = new T.SphereGeometry(1, 12, 9);
const grain = new T.SphereGeometry(1, 8, 6);
function mesh(parent, shape, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(shape, material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function group(parent) {
  const g = new T.Group();
  parent.add(g);
  return g;
}
function rice(parent) {
  const body = new RoundedBoxGeometry(3.58, 0.84, 1.44, 6, 0.41);
  mesh(parent, body, new T.MeshStandardMaterial({ color: 0xe0c8b4 }));
  const grains = new T.InstancedMesh(
    grain,
    new T.MeshPhysicalMaterial({ roughness: 0.46, clearcoat: 0.24 }),
    1550,
  );
  parent.add(grains);
  const temp = new T.Object3D();
  const color = new T.Color();
  for (let i = 0; i < grains.count; i++) {
    const a = random() * tau;
    const x = range(-1.84, 1.84);
    const end = Math.sqrt(1 - Math.pow(Math.abs(x) / 1.85, 7));
    const radius =
      (end * range(0.91, 1.02)) /
      Math.pow(Math.cos(a) ** 4 + Math.sin(a) ** 4, 0.25);
    const y = 0.43 * radius * Math.sin(a);
    temp.position.set(x, y, 0.75 * radius * Math.cos(a));
    temp.rotation.set(range(-1, 1), range(-0.72, 0.72), range(-1.5, 1.5));
    temp.scale.set(range(0.112, 0.17), range(0.048, 0.072), range(0.05, 0.075));
    temp.updateMatrix();
    grains.setMatrixAt(i, temp.matrix);
    grains.setColorAt(
      i,
      color.setHSL(
        range(0.07, 0.13),
        range(0.26, 0.52),
        range(0.83, 0.99) - y * 0.146,
      ),
    );
  }
}
function fillet(kind) {
  const egg = kind === 2;
  // Sample the entire surface so the fillet can curve over the rice.
  const half = new T.Vector3(2.35, egg ? 0.34 : 0.27, 0.94);
  const geo = new T.BoxGeometry(
    2 * half.x,
    2 * half.y,
    2 * half.z,
    112,
    22,
    42,
  );
  const round = egg ? 0.105 : 0.18;
  const limit = half.clone().addScalar(-round);
  const low = limit.clone().negate();
  const point = new T.Vector3(),
    nearest = new T.Vector3();
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i);
    nearest.copy(point).clamp(low, limit);
    point.sub(nearest).setLength(round).add(nearest);
    let { x, y, z } = point;
    const edge = Math.abs(x) / half.x;
    uv.setXY(i, (x + 2.5) / 5, (z - y * 1.05 + 1.55) / 3.1);
    y -= (egg ? 0.08 : 0.73) * edge ** 4.5 + (egg ? 0.018 : 0.15) * z * z;
    if (!egg) {
      y += 0.029 * Math.sin(3 * x + z) + 0.006 * Math.cos(16 * x - 3 * z);
      y += y * 0.093 * Math.sin(x * 4 - z * 3);
      z *= 1 - 0.19 * edge ** 3 + 0.042 * Math.sin(x * 3);
      x += 0.19 * z + 0.036 * Math.sin(z * 5) + 0.05 * Math.sin(x * 2 + z);
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const pixels = ctx.createImageData(1024, 512);
  const base = [
    [255, 91, 47],
    [172, 20, 34],
    [248, 165, 19],
  ][kind];
  const fat = [
    [255, 229, 198],
    [242, 89, 91],
    [255, 210, 80],
  ][kind];
  for (let v = 0; v < 512; v++) {
    for (let u = 0; u < 1024; u++) {
      const x = u / 1024,
        z = v / 512;
      const phase =
        x * 8.3 +
        0.48 * Math.sin(x * 5 + 1) +
        2.4 * Math.abs(z - 0.41 + 0.075 * Math.sin(x * 6)) +
        1.12 * z +
        0.061 * Math.sin(x * 32 + z * 13) +
        0.02 * Math.sin(z * 28 + x * 50);
      const dist = Math.abs(phase - Math.round(phase));
      const line = egg
        ? 0.2 * Math.sin(z * 86 + Math.sin(x * 9))
        : Math.max(
            0,
            Math.min(
              1,
              (0.112 + 0.045 * Math.sin(phase * 3.8 + z * 6) - dist) * 19,
            ),
          );
      const fibres =
        Math.sin(phase * 144 + Math.sin(z * 73)) * 3 + Math.cos(phase * 63) * 3;
      const tone =
        range(-8, 8) +
        fibres +
        Math.sin(x * 24 + z * 9) * 5 +
        Math.cos(phase * 6) * 8;
      const k = (v * 1024 + u) * 4;
      for (let c = 0; c < 3; c++)
        pixels.data[k + c] = base[c] + (fat[c] - base[c]) * line + tone;
      pixels.data[k + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.Mesh(
    geo,
    new T.MeshPhysicalMaterial({
      map,
      bumpMap: map,
      bumpScale: 0.018,
      roughness: egg ? 0.54 : 0.37,
      clearcoat: egg ? 0.1 : 0.38,
      clearcoatRoughness: 0.33,
    }),
  );
}
function garnish(parent, kind) {
  const roe = new T.MeshPhysicalMaterial({
    color: 0xf44303,
    roughness: 0.18,
    clearcoat: 1,
  });
  const greens = new T.MeshStandardMaterial({
    color: 0x598128,
    side: T.DoubleSide,
  });
  const sesame = new T.MeshStandardMaterial({ color: 0xffe1a2 });
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 32);
    const x = 0.61 * r * Math.cos(a),
      z = 0.42 * r * Math.sin(a);
    const y = 0.04 + (1 - r) * 0.26;
    if (kind === 0 && i < 16) {
      const bead = mesh(parent, sphere, roe, x, y, z);
      bead.scale.setScalar(0.115);
    } else if (kind === 2) {
      const seed = mesh(parent, grain, sesame, x, y * 0.14, z);
      seed.scale.set(0.068, 0.022, 0.032);
      seed.rotation.y = a;
    } else {
      const ring = mesh(
        parent,
        new T.CylinderGeometry(0.075, 0.08, 0.104, 10, 1, true),
        greens,
        x,
        y,
        z,
      );
      ring.rotation.set(random() * 2, a, random() * 2);
    }
  }
  if (kind === 2) return;
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4;
    const tip = new T.Vector3(
      0.56 * Math.cos(angle),
      range(0.34, 0.65),
      0.39 * Math.sin(angle),
    );
    const stem = new T.QuadraticBezierCurve3(
      new T.Vector3(0, 0.05, 0),
      new T.Vector3(tip.x * 0.32, tip.y * 0.84, tip.z * 0.6),
      tip,
    );
    mesh(parent, new T.TubeGeometry(stem, 8, 0.01, 5), greens);
    const leaf = mesh(
      parent,
      sphere,
      new T.MeshStandardMaterial({ color: i % 2 ? 0x76af25 : 0x396f13 }),
      tip.x,
      tip.y,
      tip.z,
    );
    leaf.scale.set(0.21, 0.02, 0.104);
    leaf.rotation.set(0.3, -angle, 0.36);
  }
}
export function makeDish(kind) {
  const model = new T.Group();
  const base = group(model),
    middle = group(model),
    top = group(model),
    crown = group(model);
  rice(base);
  const paste = new T.MeshStandardMaterial({
    color: 0x93b940,
    roughness: 0.93,
  });
  for (let i = 0; i < 55; i++) {
    const x = range(-1.03, 1.03);
    const dab = mesh(
      middle,
      sphere,
      paste,
      x,
      range(-0.025, 0.025),
      range(-0.26, 0.26),
    );
    dab.scale.set(range(0.15, 0.34), range(0.06, 0.105), range(0.1, 0.24));
  }
  top.add(fillet(kind));
  garnish(crown, kind);
  const heights = [
    -0.4,
    0.08,
    kind === 2 ? 0.45 : 0.37,
    kind === 2 ? 0.79 : 0.643,
  ];
  const layers = [base, middle, top, crown];
  const offsets = [-1.02, -0.51, 0.22, 0.94];
  function separate(t, spacing = 1, arrival = 1) {
    // The rice lands first, then the wasabi, fish and garnish.
    // Keep the landing transforms local so dragging still works on entry.
    layers.forEach((layer, i) => {
      layer.position.y = heights[i] + offsets[i] * t * spacing;
      const p = T.MathUtils.clamp((arrival - i * 0.125) / 0.625, 0, 1);
      const air = (1 - p) ** 3;
      layer.position.y += 6.4 * air - 0.105 * Math.sin(Math.PI * p ** 4);
      layer.rotation.y =
        t * (i % 2 ? 0.1 : -0.09) + air * (i % 2 ? 1.3 : -0.85);
      layer.rotation.z = air * (i % 2 ? 0.45 : -0.25);
    });
  }
  separate(0);
  return { model, separate, layers };
}
