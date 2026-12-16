/**
 * Roadside plants, rocks, and ground clutter for renderer3d.js.
 * Each plant is modeled once at unit size, then stamped into the course with its own size and heading.
 */

// Added to a vertex's gloss to tell the object shader which surface grain to draw
const GRAIN_STONE = 2;
const GRAIN_LEAF = 4;

const scenicShapes = new Map();

/** Build a shape the first time it is needed; build(mesh) fills a MeshBuilder at unit size. */
function scenicShape(key, build) {
  if (!scenicShapes.has(key)) {
    const mesh = new MeshBuilder();
    build(mesh);
    scenicShapes.set(key, Float32Array.from(mesh.data));
  }
  return scenicShapes.get(key);
}

/** Copy a shape into a mesh: scaled, turned about the vertical axis, and moved into place. */
function stampShape(mesh, shape, [x, y, z], [sx, sy, sz], turn) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const out = mesh.data;
  for (let i = 0; i < shape.length; i += 11) {
    const px = shape[i] * sx;
    const pz = shape[i + 2] * sz;
    let nx = shape[i + 3] / sx;
    let ny = shape[i + 4] / sy;
    let nz = shape[i + 5] / sz;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    out.push(
      px * c + pz * s + x, shape[i + 1] * sy + y, pz * c - px * s + z,
      nx * c + nz * s, ny, nz * c - nx * s,
      shape[i + 6], shape[i + 7], shape[i + 8], shape[i + 9], shape[i + 10]
    );
  }
}

/** Triangle with its own color and normal at every corner. */
function shadedTri(mesh, points, normals, colors, gloss) {
  for (let i = 0; i < 3; i++) mesh.vertex(points[i], normals[i], colors[i], gloss, 0);
}

/**
 * Round stem along a path in the XY plane, optionally ribbed like a cactus.
 */
function addStem(mesh, path, radii, sides, ribs, colorAt, gloss) {
  const last = path.length - 1;
  const rings = path.map((p, i) => {
    const along = V3.norm(V3.sub(path[Math.min(last, i + 1)], path[Math.max(0, i - 1)]));
    const u = V3.norm(V3.cross(along, [0, 0, 1]));
    return Array.from({ length: sides + 1 }, (_, j) => {
      const a = (j / sides) * Math.PI * 2;
      const wave = ribs ? Math.cos(a * ribs) : 0;
      const tilt = ribs ? Math.sin(a * ribs) * 0.75 : 0;
      const ray = (b) => V3.add(V3.scale(u, Math.cos(b)), [0, 0, Math.sin(b)]);
      return { p: V3.add(p, V3.scale(ray(a), radii[i] * (1 + wave * 0.11))), n: ray(a + tilt), c: colorAt(i / last, wave) };
    });
  });
  for (let i = 0; i < last; i++) {
    for (let j = 0; j < sides; j++) {
      const [a, b, c, d] = [rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]];
      for (const t of [[a, b, c], [a, c, d]]) shadedTri(mesh, t.map((v) => v.p), t.map((v) => v.n), t.map((v) => v.c), gloss);
    }
  }
}

/** Saguaro, about one unit tall. */
function buildCactusShape(mesh, seed, far) {
  const base = linearColor(hash01(seed) > 0.5 ? "#5f7a4a" : "#6d8250");
  const colorAt = (t, wave) => V3.scale(V3.mix(base, linearColor("#8a8158"), Math.max(0, 0.45 - t * 1.6)), 0.72 + wave * 0.34);
  const trunk = [-0.06, 0.08, 0.3, 0.55, 0.78, 0.9, 0.96, 0.99, 1].map((y) => [Math.sin(y * 3 + seed) * 0.008, y, 0]);
  addStem(mesh, trunk, [0.068, 0.072, 0.08, 0.082, 0.075, 0.062, 0.042, 0.02, 0.002], far ? 10 : 30, far ? 0 : 10, colorAt, GRAIN_LEAF + 0.1);
  for (const side of [-1, 1]) {
    if (hash01(seed + side * 3) < 0.2) continue;
    const at = 0.3 + hash01(seed + side * 5) * 0.2;
    const top = at + 0.24 + hash01(seed + side) * 0.2;
    const arm = [[0.04, at], [0.12, at + 0.005], [0.18, at + 0.03], [0.21, at + 0.09], [0.215, at + 0.17], [0.212, top - 0.05], [0.21, top - 0.015], [0.21, top]];
    addStem(mesh, arm.map(([x, y]) => [side * x, y, 0]), [0.045, 0.048, 0.05, 0.05, 0.05, 0.043, 0.026, 0.002], far ? 7 : 24, far ? 0 : 8, colorAt, GRAIN_LEAF + 0.1);
  }
}

/** Conifer, one unit tall: drooping boughs edged with needle sprays. */
function buildPineShape(mesh, seed, snowy, far) {
  const bark = linearColor("#4b3a2c");
  mesh.tube([0, -0.06, 0], [0, 0.55, 0], 0.021, 0.012, bark, { sides: 7, cap: false, gloss: GRAIN_STONE + 0.05 });
  mesh.tube([0, 0.55, 0], [0, 0.99, 0], 0.012, 0.001, bark, { sides: 5, cap: false, gloss: GRAIN_STONE + 0.05 });
  const dark = linearColor("#15261c");
  const light = linearColor(hash01(seed) > 0.5 ? "#4c6b45" : "#42634a");
  const white = linearColor("#e9f1f7");
  const levels = far ? 9 : 17;
  const stations = far ? 3 : 8;
  for (let level = 0; level < levels; level++) {
    const t = level / (levels - 1);
    const y = 0.13 + t * 0.84;
    const boughs = Math.round((far ? 6 : 8) - t * 3);
    for (let b = 0; b < boughs; b++) {
      const r = seed + level * 17.3 + b * 5.1;
      const a = ((b + hash01(r) * 0.7 + level * 0.38) / boughs) * Math.PI * 2;
      const reach = (0.235 * (1 - t) ** 0.85 + 0.018) * (0.78 + hash01(r + 1) * 0.4);
      const out = [Math.cos(a), 0, Math.sin(a)];
      const side = [-out[2], 0, out[0]];
      const droop = 0.3 + (1 - t) * 0.25;
      const spine = (s) => [out[0] * reach * s, y + (hash01(r + 2) - 0.5) * 0.02 + reach * (0.16 * s - droop * s * s), out[2] * reach * s];
      const coverage = snowy ? hash01(r + 3) ** 0.8 * 0.85 : 0; // snow settles on some boughs more than others
      for (let i = 0; i < stations; i++) {
        const s0 = i / stations;
        const s1 = Math.min(1, s0 + 1.25 / stations);
        const spread = reach * (0.4 - s0 * 0.26) * (0.8 + hash01(r + i) * 0.4);
        const inner = V3.mix(V3.mix(dark, light, s0 * 0.6), white, coverage * (0.35 + s0 * 0.65));
        const mid = V3.mix(V3.mix(dark, light, s1 * 0.75), white, coverage * 0.95);
        for (const flip of [-1, 1]) {
          const sprig = V3.add(spine(Math.min(1.08, s0 + 0.42)), V3.add(V3.scale(side, spread * flip), [0, -spread * 0.35, 0]));
          const n = V3.norm(V3.add(V3.add(V3.scale(out, 0.55), V3.scale(side, flip * 0.35)), [0, 0.75, 0]));
          const tip = V3.mix(V3.scale(light, 0.85 + hash01(r + i * 3 + flip) * 0.5), white, coverage * 0.45 * hash01(r + i * 7 + flip));
          shadedTri(mesh, [spine(s0), spine(s1), sprig], [n, n, n], [inner, mid, tip], GRAIN_LEAF + 0.08);
        }
      }
    }
  }
}

/** Bare tree, one unit tall, whose branches fork three times. */
function buildDeadTreeShape(mesh, seed) {
  const bark = linearColor("#5a4a3c");
  let r = seed;
  const grow = (from, dir, length, radius, depth) => {
    const bend = V3.norm(V3.add(dir, [(hash01(++r) - 0.5) * 0.45, 0.06, (hash01(++r) - 0.5) * 0.45]));
    const mid = V3.add(from, V3.scale(dir, length * 0.5));
    const end = V3.add(mid, V3.scale(bend, length * 0.5));
    const opts = { sides: 8 - depth * 2 + (depth === 3 ? 1 : 0), cap: false, gloss: GRAIN_STONE + 0.05 };
    mesh.tube(from, mid, radius, radius * 0.8, bark, opts);
    mesh.tube(mid, end, radius * 0.8, depth === 3 ? 0.001 : radius * 0.58, bark, opts);
    if (depth === 3) return;
    const forks = depth === 0 ? 4 : 3;
    for (let i = 0; i < forks; i++) {
      const a = ((i + hash01(++r)) / forks) * Math.PI * 2;
      const open = 0.55 + hash01(++r) * 0.5;
      const next = V3.norm(V3.add(bend, [Math.cos(a) * open, 0.1, Math.sin(a) * open]));
      const start = V3.mix(mid, end, i === 0 ? 1 : 0.35 + hash01(++r) * 0.65);
      grow(start, next, length * (0.5 + hash01(++r) * 0.22), radius * 0.5, depth + 1);
    }
  };
  grow([0, -0.06, 0], V3.norm([(hash01(seed) - 0.5) * 0.25, 1, (hash01(seed + 1) - 0.5) * 0.25]), 0.5, 0.034, 0);
}

/** Clump of bent grass blades, dark at the root and pale at the tip. */
function buildGrassShape(mesh, seed, root, tip, blades) {
  const low = linearColor(root);
  const high = linearColor(tip);
  for (let i = 0; i < blades; i++) {
    const a = hash01(seed + i * 1.7) * Math.PI * 2;
    const out = [Math.cos(a), 0, Math.sin(a)];
    const side = [-out[2], 0, out[0]];
    const h = 0.45 + hash01(seed + i * 2.3) * 0.55;
    const lean = 0.12 + hash01(seed + i * 3.1) * 0.5;
    const foot = V3.scale(out, hash01(seed + i * 4.7) * 0.16);
    const at = (t) => V3.add(foot, V3.add(V3.scale(out, lean * t * t), [0, h * (t - 0.22 * t * t * lean) - 0.04, 0]));
    const n = V3.norm(V3.add([0, 1, 0], V3.scale(out, 0.35)));
    const shade = 0.75 + hash01(seed + i * 5.9) * 0.5;
    const color = (t) => V3.scale(V3.mix(low, high, t), shade);
    const w = [0.02, 0.017, 0];
    const pair = (t, k) => [V3.add(at(t), V3.scale(side, w[k])), V3.sub(at(t), V3.scale(side, w[k]))];
    const [a0, a1] = pair(0, 0);
    const [b0, b1] = pair(0.55, 1);
    const ns = [n, n, n];
    shadedTri(mesh, [a0, a1, b1], ns, [color(0), color(0), color(0.55)], GRAIN_LEAF + 0.1);
    shadedTri(mesh, [a0, b1, b0], ns, [color(0), color(0.55), color(0.55)], GRAIN_LEAF + 0.1);
    shadedTri(mesh, [b0, b1, at(1)], ns, [color(0.55), color(0.55), color(1)], GRAIN_LEAF + 0.1);
  }
}

/** Low shrub: small leaves filling a dome over a few twigs. */
function buildShrubShape(mesh, seed, inside, outside, far) {
  const low = linearColor(inside);
  const high = linearColor(outside);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + hash01(seed + i);
    mesh.tube([0, -0.05, 0], [Math.cos(a) * 0.34, 0.4 + hash01(seed + i * 3) * 0.25, Math.sin(a) * 0.34], 0.018, 0.004, "#5c4a38", { sides: 4, cap: false, gloss: GRAIN_STONE + 0.05 });
  }
  const size = far ? 1.9 : 1; // fewer, larger leaves in the distance
  for (let i = 0; i < (far ? 60 : 230); i++) {
    const a = hash01(seed + i * 1.31) * Math.PI * 2;
    const up = hash01(seed + i * 2.17);
    const r = 0.35 + 0.65 * Math.sqrt(hash01(seed + i * 3.73));
    const ring = Math.sqrt(1 - up * up * 0.9) * 0.52;
    const out = V3.norm([Math.cos(a) * ring, up * 0.6 + 0.08, Math.sin(a) * ring]);
    const p = [Math.cos(a) * ring * r, 0.04 + up * 0.66 * r, Math.sin(a) * ring * r];
    const twist = [hash01(seed + i * 5.3) - 0.5, hash01(seed + i * 6.1) - 0.5, hash01(seed + i * 7.9) - 0.5];
    const u = V3.scale(V3.norm(V3.cross(out, V3.add(twist, [0.01, 0, 0]))), 0.045 * size);
    const tip = V3.add(p, V3.scale(V3.norm(V3.add(out, twist)), 0.12 * size));
    const c = V3.scale(V3.mix(low, high, r * (0.4 + up * 0.6)), 0.75 + hash01(seed + i * 9.1) * 0.5);
    shadedTri(mesh, [V3.add(p, u), V3.sub(p, u), tip], [out, out, out], [V3.scale(c, 0.7), V3.scale(c, 0.7), c], GRAIN_LEAF + 0.1);
  }
}

const ROCK_LOOKS = {
  sand: { body: "#a07a52", top: "#b89468" },
  snow: { body: "#6d7780", top: "#eaf1f7" },
  mud: { body: "#5f5649", top: "#66663f" },
  rock: { body: "#676d70", top: "#7f8584" },
};

function rockShape(biomeId, variant, detail) {
  return scenicShape(`rock-${biomeId}-${variant}-${detail}`, (mesh) => {
    const body = linearColor(ROCK_LOOKS[biomeId].body);
    const top = linearColor(ROCK_LOOKS[biomeId].top);
    mesh.boulder([0, 0, 0], [1, 1, 1], 11 + variant * 23.7, (n) => V3.mix(body, top, smoothstep01((n[1] - 0.25) / 0.35)), 0.08, detail);
  });
}

const PLANTS = {
  cactus: (v, far) => scenicShape(`cactus-${v}-${far}`, (m) => buildCactusShape(m, v * 37 + 3, far)),
  pine: (v, snowy, far) => scenicShape(`pine-${v}-${snowy}-${far}`, (m) => buildPineShape(m, v * 53 + 7, snowy, far)),
  deadTree: (v) => scenicShape(`dead-${v}`, (m) => buildDeadTreeShape(m, v * 41 + 5)),
  dryGrass: (v) => scenicShape(`dry-${v}`, (m) => buildGrassShape(m, v * 19 + 2, "#6e5a35", "#c9b27c", 26)),
  wetGrass: (v) => scenicShape(`wet-${v}`, (m) => buildGrassShape(m, v * 29 + 4, "#2f3a1c", "#808a4d", 30)),
  sage: (v, far) => scenicShape(`sage-${v}-${far}`, (m) => buildShrubShape(m, v * 31 + 6, "#4d4a34", "#94977a", far)),
  bush: (v, far) => scenicShape(`bush-${v}-${far}`, (m) => buildShrubShape(m, v * 43 + 8, "#1f2b16", "#5b6c38", far)),
};

/** Nothing grows inside a gap or on its lip. */
function nearHole(holes, z, margin) {
  return holes.some((h) => z > h.startM - margin && z < h.endM + margin);
}

/**
 * Roadside scenery for one chunk, seeded by position so it never changes between runs.
 * far builds the same plants and rocks from simpler models.
 */
function addScenery(mesh, holes, z0, z1, far) {
  for (let z = z0; z < z1; z += 1.6) {
    for (const side of [-1, 1]) {
      const seed = z * 3.7 + side * 91;
      const pz = z + hash01(seed) * 1.6;
      if (nearHole(holes, pz, 4)) continue;
      const spread = hash01(seed + 1);
      const x = side * (8 + spread * spread * 55);
      const at = [x, terrainHeight(x, pz), pz];
      const pick = hash01(seed + 2);
      const size = 0.35 + hash01(seed + 3) ** 2 * 1.7;
      const turn = hash01(seed + 4) * Math.PI * 2;
      const variant = Math.floor(hash01(seed + 6) * 3);
      const biome = getBiomeAt(pz).id;
      const even = (k) => [k, k, k];
      const pine = (snowy) => {
        const h = 4.5 + hash01(seed) * 6;
        stampShape(mesh, PLANTS.pine(variant, snowy, far || Math.abs(x) > 32), at, [h * 1.05, h, h * 1.05], turn);
      };
      const rock = (tall) => stampShape(mesh, rockShape(biome, variant, far ? 1 : size > 0.8 ? 3 : 2), [x, at[1] - size * 0.15, pz], [size * 1.25, size * tall, size], turn);
      if (biome === "sand") {
        if (pick < 0.17) stampShape(mesh, PLANTS.cactus(variant, far), at, even(2.6 + hash01(seed) * 2.6), turn);
        else if (pick < 0.42) rock(0.75);
        else if (pick < 0.66) stampShape(mesh, PLANTS.sage(variant, far), at, even(0.8 + size * 0.5), turn);
        else if (pick < 0.88) stampShape(mesh, PLANTS.dryGrass(variant), at, even(0.6 + size * 0.3), turn);
      } else if (biome === "snow") {
        if (pick < 0.55) pine(true);
        else if (pick < 0.68) rock(0.75);
        else if (pick < 0.78) stampShape(mesh, PLANTS.dryGrass(variant), at, even(0.7), turn);
      } else if (biome === "mud") {
        if (pick < 0.16) stampShape(mesh, PLANTS.deadTree(variant), at, even(4.5 + hash01(seed) * 4), turn);
        else if (pick < 0.36) pine(false);
        else if (pick < 0.6) stampShape(mesh, PLANTS.bush(variant, far), at, even(0.9 + size * 0.7), turn);
        else if (pick < 0.68) rock(0.7);
        else if (pick < 0.95) stampShape(mesh, PLANTS.wetGrass(variant), at, even(0.7 + size * 0.35), turn);
      } else if (pick < 0.6) {
        rock(hash01(seed + 5) > 0.8 ? 2.6 : 0.95);
      } else if (pick < 0.74) {
        pine(false);
      } else if (pick < 0.85) {
        stampShape(mesh, PLANTS.bush(variant, far), at, even(0.8), turn);
      }
    }
  }
  // Reflector posts mark the road edge, most useful at night
  for (let z = Math.ceil(z0 / 20) * 20; z < z1; z += 20) {
    if (nearHole(holes, z, 2)) continue;
    for (const side of [-1, 1]) {
      const x = side * 7.4; // just outside the bank that stops the jeep
      const y = terrainHeight(x, z);
      mesh.box([x, y + 0.45, z], [0.12, 1, 0.07], "#e8edf2");
      mesh.box([x, y + 0.78, z - 0.04], [0.09, 0.16, 0.03], side < 0 ? "#ff7a1a" : "#ffd9a0", { glow: 1.1 });
    }
  }
}

/** Stones and grass along the road edge, only drawn close to the jeep. */
function addClutter(mesh, holes, z0, z1) {
  const step = CONFIG.RENDER3D.CLUTTER_STEP_M;
  for (let z = z0; z < z1; z += step) {
    for (const side of [-1, 1]) {
      const seed = z * 7.9 + side * 37;
      const pz = z + hash01(seed) * step;
      if (nearHole(holes, pz, 3)) continue;
      const x = side * (5.3 + hash01(seed + 1) ** 1.6 * 15);
      const y = terrainHeight(x, pz);
      const biome = getBiomeAt(pz).id;
      const turn = hash01(seed + 2) * Math.PI * 2;
      const variant = Math.floor(hash01(seed + 3) * 3);
      const grassy = { sand: 0.3, snow: 0.12, mud: 0.8, rock: 0.22 }[biome];
      if (hash01(seed + 4) < grassy) {
        const k = 0.32 + hash01(seed + 5) * 0.4;
        stampShape(mesh, (biome === "mud" ? PLANTS.wetGrass : PLANTS.dryGrass)(variant), [x, y, pz], [k, k, k], turn);
      } else {
        const k = 0.05 + hash01(seed + 5) ** 3 * 0.24;
        stampShape(mesh, rockShape(biome, variant, 1), [x, y, pz], [k * 1.3, k * 0.8, k], turn);
      }
    }
  }
}
