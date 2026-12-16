/**
 * Terrain problems, jeep damage, difficulty levels, and the endless course.
 * Loaded before script.js; uses its CONFIG, state, and terrain functions at run time.
 *
 * Sand: crosswinds and soft sand. Snow: ice. Mud: bogs and logs. Rock: boulders, some rolling.
 */

const HAZARD_KINDS = {
  soft: { solid: false, halfW: 2.1, halfL: 4.5, drag: 1.5, steer: 0.55, traction: 0.75, name: "SOFT SAND" },
  ice: { solid: false, halfW: 2.7, halfL: 7.5, drag: 0, steer: 0.14, traction: 0.6, name: "ICE" },
  bog: { solid: false, halfW: 1.9, halfL: 3.8, drag: 2.3, steer: 0.5, traction: 0.35, name: "BOG" },
  rock: { solid: true, halfW: 0.75, halfL: 0.75, damage: 24, name: "ROCK" },
  log: { solid: true, halfW: 1.6, halfL: 0.3, damage: 16, name: "LOG" },
  roller: { solid: true, halfW: 0.85, halfL: 0.85, damage: 30, name: "ROLLING BOULDER" },
};

const BIOME_HAZARDS = {
  sand: [["soft", 0.65], ["rock", 1]],
  snow: [["ice", 0.72], ["rock", 1]],
  mud: [["bog", 0.65], ["log", 1]],
  rock: [["rock", 0.5], ["roller", 1]],
};

/**
 * Place hazards between z0 and z1, keeping clear of jumps, bridges, and pickups.
 * Each has a tier: it only appears once the run has reached that difficulty level.
 */
function makeHazards(source, z0, z1, seed) {
  const list = [];
  const H = CONFIG.HAZARDS;
  for (let z = Math.max(z0, H.FIRST_M); z < z1; z += H.MIN_SPACING_M + hash01(z + seed) * H.EXTRA_SPACING_M) {
    const nearHole = source.holes.some((h) => z > h.startM - (h.isBridge ? 14 : 36) && z < h.endM + (h.isBridge ? 10 : 16));
    const nearPickup = source.pickups.some((p) => Math.abs(p.z - z) < 6);
    if (nearHole || nearPickup || z > source.lengthM - 25) continue;
    const roll = hash01(z * 1.7 + seed);
    const kind = BIOME_HAZARDS[getBiomeAt(z).id].find(([, limit]) => roll <= limit)[0];
    const lane = Math.floor(hash01(z * 2.3 + seed) * 3) - 1;
    const { halfW, halfL } = HAZARD_KINDS[kind];
    list.push({
      id: `h${z.toFixed(2)}`, kind, z, halfW, halfL,
      x: kind === "roller" ? (lane < 0 ? -1 : 1) * H.ROLLER_START_X : lane * 2.6 + (hash01(z * 3.1 + seed) - 0.5) * 0.8,
      tier: 1 + Math.floor(hash01(z * 5.9 + seed) ** 1.6 * H.TIERS),
    });
  }
  return list;
}

/** Fresh per-run copy of a hazard definition. shown: null until it is decided by level. */
function createHazard(def) {
  return { ...def, shown: def.always ? true : null, hit: false, escaped: false, rolling: 0 };
}

/* ------------------------------------------------------------ difficulty */

/**
 * Difficulty rises with time on the course: more hazards, stronger wind, thirstier engine.
 */
function updateLevel(dt) {
  state.runTime += dt;
  const level = 1 + Math.floor(state.runTime / CONFIG.LEVELS.SECONDS_PER_LEVEL);
  if (level > state.level) {
    state.level = level;
    state.floatingText = { text: `LEVEL ${level}: IT GETS HARDER`, timer: 1.8, color: "#fbbf24" };
  }
}

function getFuelLevelMultiplier() {
  return Math.min(CONFIG.LEVELS.MAX_FUEL_MULT, 1 + (state.level - 1) * CONFIG.LEVELS.FUEL_PER_LEVEL);
}

/**
 * Sideways wind speed (m/s) in the open sand, blowing in gusts that grow with the level.
 */
function getWind() {
  if (state.training || state.mode !== "playing" || getBiomeAt(state.jeep.z).id !== "sand") return 0;
  const { PERIOD_SEC, GUST_SEC, SPEED, SPEED_PER_LEVEL, MAX_SPEED } = CONFIG.WIND;
  const cycle = Math.floor(state.runTime / PERIOD_SEC);
  const t = state.runTime - cycle * PERIOD_SEC - (PERIOD_SEC - GUST_SEC);
  if (t < 0) return 0;
  const side = hash01(cycle * 7.7 + 2) < 0.5 ? -1 : 1;
  const strength = Math.min(MAX_SPEED, SPEED + (state.level - 1) * SPEED_PER_LEVEL);
  return side * strength * Math.sin((Math.PI * t) / GUST_SEC);
}

/* ---------------------------------------------------------------- damage */

/**
 * Hurt the jeep's body. At zero health the run ends.
 */
function damageJeep(amount, label) {
  if (amount <= 0 || state.mode !== "playing") return;
  state.health = Math.max(0, state.health - amount);
  state.hitFlash = Math.min(1, 0.35 + amount / 30);
  if (label) {
    state.floatingText = { text: `${label}  −${Math.max(1, Math.round(amount))} BODY`, timer: 1.2, color: "#fca5a5" };
  }
  if (state.health <= 0) finishRun(false, "Jeep Wrecked");
}

/** A damaged engine loses top speed once health is low. */
function getDamageSpeedFactor() {
  const { LIMP_BELOW, LIMP_SPEED } = CONFIG.HEALTH;
  return state.health >= LIMP_BELOW ? 1 : LIMP_SPEED + (1 - LIMP_SPEED) * (state.health / LIMP_BELOW);
}

/** Smoke from the hood of a badly damaged jeep. */
function spawnSmoke(dt) {
  const jeep = state.jeep;
  if (state.health >= CONFIG.HEALTH.SMOKE_BELOW || state.particles.length > 85 || Math.random() > dt * 14) return;
  state.particles.push({
    x: jeep.x + 0.3 + (Math.random() - 0.5) * 0.6, y: jeep.y + 1.35, z: jeep.z + 2.6,
    vx: (Math.random() - 0.5) * 0.6, vy: 3.4, vz: jeep.speed * 0.93,
    life: 0.9, maxLife: 0.9, size: 5 + Math.random() * 4, color: "rgba(105, 105, 112, 0.7)",
  });
}

/* --------------------------------------------------------------- hazards */

/** The soft sand, ice, or bog under the jeep, or null. */
function getPatchUnder(jeep) {
  if (!jeep.grounded) return null;
  return state.hazards.find((h) => h.shown && !HAZARD_KINDS[h.kind].solid
    && Math.abs(jeep.x - h.x) < h.halfW + 0.35 && Math.abs(jeep.z - h.z) < h.halfL + 0.6) || null;
}

/**
 * Reveal hazards for the current level, move rolling boulders, and resolve crashes.
 */
function updateHazards(dt) {
  const jeep = state.jeep;
  const H = CONFIG.HAZARDS;
  for (const h of state.hazards) {
    const ahead = h.z - jeep.z;
    if (h.shown === null && ahead < H.REVEAL_M) h.shown = h.tier <= state.level;
    if (!h.shown || h.hit || ahead > H.REVEAL_M || ahead < -20) continue;
    if (h.kind === "roller" && ahead < H.ROLLER_TRIGGER_M) {
      const way = h.rolling || -Math.sign(h.x);
      h.rolling = way;
      h.x += way * (H.ROLLER_SPEED + state.level * H.ROLLER_SPEED_PER_LEVEL) * dt;
      if (Math.abs(h.x) > H.ROLLER_START_X + 0.5) h.shown = false; // rolled off the far side
    }
    const kind = HAZARD_KINDS[h.kind];
    if (!kind.solid || Math.abs(ahead) > h.halfL + H.JEEP_HALF_LENGTH || Math.abs(h.x - jeep.x) > h.halfW + H.JEEP_HALF_WIDTH) continue;
    if (jeep.y > getBaseTerrainY(h.z) + H.CLEAR_HEIGHT_M) continue;

    h.hit = true;
    const force = Math.min(1, Math.abs(jeep.speed) / 26);
    jeep.suspensionVel += 5 * force;
    jeep.vx += Math.sign(jeep.x - h.x || 1) * 3 * force;
    jeep.speed *= 0.45;
    spawnDebris(h);
    damageJeep(kind.damage * (0.25 + 0.75 * force), kind.name);
    if (state.mode !== "playing") return;
  }
}

function spawnDebris(h) {
  const color = h.kind === "log" ? "rgba(110, 74, 42, 1)" : "rgba(130, 130, 132, 1)";
  for (let i = 0; i < 16; i++) {
    state.particles.push({
      x: h.x + (Math.random() - 0.5) * 1.6, y: getBaseTerrainY(h.z) + 0.5, z: h.z + 1.5 + Math.random(),
      vx: (Math.random() - 0.5) * 9, vy: 3 + Math.random() * 5, vz: state.jeep.speed * 1.3 + Math.random() * 5,
      life: 0.6 + Math.random() * 0.3, maxLife: 0.9, size: 3 + Math.random() * 4, color,
    });
  }
}

/* ------------------------------------------------------------ mud: stuck */

/**
 * Bogs trap a slow jeep. Rocking between drive and reverse works it loose.
 */
function updateStuck(patch, dt) {
  const jeep = state.jeep;
  const M = CONFIG.STUCK;
  if (!jeep.stuck) {
    if (patch && patch.kind === "bog" && !patch.escaped && Math.abs(jeep.speed) < M.SPEED) {
      jeep.stuck = { hazard: patch, progress: 0, lastWay: 0 };
    }
    return;
  }
  const stuck = jeep.stuck;
  const way = state.keys.forward ? 1 : state.keys.backward ? -1 : 0;
  if (way && way !== stuck.lastWay) {
    // The first push only starts the rocking motion
    if (stuck.lastWay) stuck.progress += M.PER_ROCK * (state.settings.gears === "manual" && jeep.gear === 1 ? M.LOW_GEAR_BONUS : 1);
    stuck.lastWay = way;
    jeep.suspensionVel += 1.4;
    jeep.pitchVel += way * 0.5;
  }
  stuck.progress = Math.max(0, stuck.progress - M.DECAY * dt);
  jeep.speed = 0;
  jeep.vx = 0;
  if (way) spawnTireParticles(getBiomeAt(jeep.z), 0.35, CONFIG.BIOMES.mud.particle);
  if (stuck.progress >= 1) {
    stuck.hazard.escaped = true;
    jeep.stuck = null;
    jeep.speed = M.EXIT_SPEED;
    state.floatingText = { text: "FREE!", timer: 1.2, color: "#4ade80" };
  }
}

/* --------------------------------------------------------------- endless */

const BLOCK_M = 250; // every biome is this long, on both courses

function endlessBiomeIndex(z) {
  return z < 0 ? 0 : Math.floor(z / BLOCK_M) % BIOME_LIST.length;
}

/** Course position where the biome containing z ends. */
function getBiomeEnd(z) {
  return track.endless ? (Math.max(0, Math.floor(z / BLOCK_M)) + 1) * BLOCK_M : getBiomeAt(z).endM;
}

/** Rolling ground for the endless course: the same four characters as the real run, repeating. */
function getEndlessTerrainY(z) {
  if (z <= 12) return 0;
  const waves = [
    () => Math.sin(z * 0.045) * 2.1 + Math.sin(z * 0.11) * 0.8,
    () => Math.sin(z * 0.055 + 0.8) * 3.0 + Math.cos(z * 0.13) * 1.1 + 2.5,
    () => Math.sin(z * 0.075) * 1.8 + Math.sin(z * 0.21) * 0.95 + 1.0,
    () => Math.sin(z * 0.065) * 4.2 + Math.sin(z * 0.18) * 1.85 + Math.cos(z * 0.31) * 0.6 + 4.0,
  ];
  const index = endlessBiomeIndex(z);
  const into = (z % BLOCK_M) / 30;
  let y = waves[index]();
  if (into < 1 && z > BLOCK_M) y = waves[(index + 3) % 4]() * (1 - into) + y * into;
  return y * Math.min(1, (z - 12) / 25);
}

function createEndlessTrack(seed) {
  return {
    id: "endless", endless: true, lengthM: Infinity, seed, builtTo: 0, biome: null,
    naturalY: getEndlessTerrainY, environment: CONFIG.ENDLESS.ENVIRONMENT,
    gaps: [], bridges: [], holes: [], pickups: [], hazards: [], gapProfiles: [],
    cuts: Array.from({ length: 6 }, (_, i) => -12 + i * 2),
  };
}

/**
 * Generate the endless course up to toZ, one biome block at a time. Returns the new pieces.
 */
function extendEndless(toZ) {
  const added = { bridges: [], pickups: [], hazards: [] };
  const E = CONFIG.ENDLESS;
  while (track.builtTo < toZ) {
    const z0 = track.builtTo;
    const block = z0 / BLOCK_M;
    const rnd = (n) => hash01(track.seed + block * 17.3 + n * 5.1);
    const holes = [];
    // Two slots per block, far enough apart for ramps and landings
    [62, 152].forEach((slot, i) => {
      if (block === 0 && i === 0) return; // a calm start
      const startM = Math.round(z0 + slot + rnd(i) * 12);
      const pick = rnd(i + 10);
      if (pick < 0.42) {
        holes.push({ startM, endM: startM + Math.round(Math.min(E.MAX_GAP_M, 9 + block * 0.35 + rnd(i + 20) * 2)), isBridge: false });
      } else if (pick < 0.78) {
        holes.push({ startM, endM: startM + Math.round(20 + rnd(i + 30) * 10), isBridge: true, id: `e${startM}` });
      }
    });
    for (const hole of holes) {
      track.holes.push(hole);
      if (hole.isBridge) {
        track.bridges.push(hole);
        added.bridges.push(hole);
      } else {
        track.gaps.push(hole);
        track.gapProfiles.push(createGapProfile(hole, track.naturalY));
      }
    }
    const spacing = Math.min(E.MAX_FUEL_SPACING_M, E.FUEL_SPACING_M + block * 1.5);
    for (let z = z0 + spacing * 0.6, i = 0; z < z0 + BLOCK_M - 4; z += spacing, i++) {
      if (holes.some((h) => z > h.startM - 4 && z < h.endM + 6)) z = holes.find((h) => z < h.endM + 6).endM + 8;
      added.pickups.push({ z, x: pickupLane(z, track.holes), kind: "fuel" });
    }
    const kitZ = z0 + 225;
    added.pickups.push({ z: kitZ, x: pickupLane(kitZ + 1, track.holes), kind: "repair" });
    track.pickups.push(...added.pickups.filter((p) => p.z >= z0));
    const hazards = makeHazards(track, z0, z0 + BLOCK_M, track.seed);
    track.hazards.push(...hazards);
    added.hazards.push(...hazards);

    const cuts = new Set(holes.flatMap((h) => [h.startM, h.endM]));
    for (let z = z0; z < z0 + BLOCK_M; z += CONFIG.RENDER.STEP_M) cuts.add(z);
    track.cuts.push(...[...cuts].sort((a, b) => a - b));
    track.builtTo += BLOCK_M;
  }
  return added;
}

/**
 * Keep the endless course generated ahead of the jeep and forget what is far behind.
 */
function streamEndless() {
  if (!track.endless || track.builtTo > state.jeep.z + CONFIG.ENDLESS.BUILD_AHEAD_M) return;
  addWorldObjects(extendEndless(state.jeep.z + CONFIG.ENDLESS.BUILD_AHEAD_M));
  const keepFrom = state.jeep.z - CONFIG.ENDLESS.KEEP_BEHIND_M;
  for (const key of ["gaps", "bridges", "holes", "gapProfiles"]) track[key] = track[key].filter((o) => o.endM > keepFrom);
  for (const key of ["pickups", "hazards"]) track[key] = track[key].filter((o) => o.z > keepFrom);
  track.cuts = track.cuts.filter((z) => z > keepFrom);
  state.bridges = state.bridges.filter((o) => o.endM > keepFrom);
  state.canisters = state.canisters.filter((o) => o.z > keepFrom);
  state.hazards = state.hazards.filter((o) => o.z > keepFrom);
}

/** Pickups sit in one of three lanes, but stay central near a jump or bridge. */
function pickupLane(z, holes) {
  if (holes.some((h) => z > h.startM - 45 && z < h.endM + 12)) return 0;
  return (Math.floor(hash01(z * 0.77 + 3) * 3) - 1) * 2.5;
}
