/**
 * Terrain Run — First-Person Physics Driving & Webcam Eye-Look
 * All tuning values live in CONFIG per AGENTS.md.
 */
const CONFIG = {
  COURSE_LENGTH_M: 1000,
  INITIAL_FUEL_PERCENT: 100,
  LOW_FUEL_THRESHOLD: 25,
  FUEL_CANISTER_RESTORE: 30,
  FUEL_DRAIN_BASE: 2.4,
  FUEL_DRAIN_THROTTLE: 4.4,

  GRAVITY: 24,
  WHEELBASE_M: 3.1,
  MAX_FORWARD_SPEED: 34,
  MAX_REVERSE_SPEED: 11,
  ENGINE_ACCEL: 22,
  BRAKE_DECEL: 30,
  REVERSE_ACCEL: 13,
  SLOPE_GRAVITY_FACTOR: 0.62,
  AIR_PITCH_FORWARD: 2.35,        // brake in the air: nose down
  AIR_PITCH_BACK: 2.6,            // throttle in the air: nose up, and over if held too long
  GROUND_PITCH_SPRING: 14,
  GROUND_PITCH_DAMPING: 7.5,
  FLIP_ANGLE_DEG: 150,
  PIT_KILL_DEPTH: 10,
  PIT_NOSE_DIVE_ACCEL: 2.6,       // nose-down pull once the jeep is below a pit lip
  CLIFF_STEP_M: 0.9,              // hitting a far lip deeper than this is a crash, not a landing
  LAUNCH_MIN_SPEED: 10,           // slower than this the wheels always follow the ground
  LAUNCH_GRAVITY_MARGIN: 1.25,    // ground must fall away this much faster than free-fall
  MAX_LAUNCH_VY: 9,
  TIP_OVER_ANGLE_DEG: 80,         // landing further from the slope than this topples the jeep
  TIP_OVER_ACCEL: 16,
  MIN_Z: -6,

  // Terrain is shaped into a take-off ramp and a lower landing around every gap
  GAP_RAMP: {
    APPROACH_M: 30,
    STRAIGHT_M: 7,
    SLOPE: 0.2,
    LIP_RAISE_M: 0.6,
    LANDING_DROP_M: 0.9,
    LANDING_M: 26,
    WARN_DISTANCE_M: 75,
    SAFE_SPEED: 22,
  },

  BRIDGE: {
    LOOSE_DRAG: 0.95,
    TRACTION_MULT: 0.68,
    MAX_SAG_M: 1.05,
    SWAY_FREQ: 6.0,
    SWAY_AMP_RAD: 0.065,
    MIN_SAFE_SPEED: 4.2,
    STALL_GRACE_SEC: 0.85,
    COLLAPSE_DROP_VY: -14,
  },

  CANISTER_PICKUP_RADIUS_M: 3.0,
  SCORE_PER_METER: 1,
  SCORE_PER_CANISTER: 50,
  SCORE_GOAL_BONUS: 500,
  SCORE_FUEL_BONUS_MULT: 10,

  EYE_LOOK_MAX_YAW_DEG: 45,
  EYE_LOOK_MAX_PITCH_DEG: 25,
  EYE_LOOK_SMOOTHING: 0.16,
  EYE_LOOK_DEADZONE: 0.06,
  EYE_TRACK_WIDTH: 64,
  EYE_TRACK_HEIGHT: 48,
  EYE_GAIN_X: 3.2,
  EYE_GAIN_Y: 2.6,
  EYE_CALIBRATION_SEC: 1.5,
  EYE_CALIBRATION_TIMEOUT_SEC: 5,
  MOUSE_LOOK_FRACTION: 0.45,
  MOUSE_LOOK_SMOOTHING: 0.12,

  BIOMES: {
    sand: {
      id: "sand",
      name: "Sand",
      startM: 0,
      endM: 250,
      surface: "#E2B86B",
      subsurface: "#C49345",
      stripe: "#D1A253",
      skyTop: "#142642",
      skyHorizon: "#eab173",
      particle: "rgba(235, 200, 130, 0.85)",
      grip: 0.88,
      drag: 0.24,
      fuelMult: 1.0,
    },
    snow: {
      id: "snow",
      name: "Snow",
      startM: 250,
      endM: 500,
      surface: "#F0F8FF",
      subsurface: "#B8D8EE",
      stripe: "#D9ECFA",
      skyTop: "#1b3358",
      skyHorizon: "#c6dff2",
      particle: "rgba(245, 250, 255, 0.9)",
      grip: 0.58,
      drag: 0.12,
      fuelMult: 1.05,
    },
    mud: {
      id: "mud",
      name: "Mud",
      startM: 500,
      endM: 750,
      surface: "#6B4423",
      subsurface: "#4A2E16",
      stripe: "#573519",
      skyTop: "#1c2430",
      skyHorizon: "#8f8572",
      particle: "rgba(92, 58, 28, 0.9)",
      grip: 0.72,
      drag: 0.58,
      fuelMult: 1.35,
    },
    rock: {
      id: "rock",
      name: "Rock",
      startM: 750,
      endM: 1100,
      surface: "#7A8288",
      subsurface: "#4F555A",
      stripe: "#636A70",
      skyTop: "#121a2a",
      skyHorizon: "#9da8b8",
      particle: "rgba(165, 172, 180, 0.85)",
      grip: 1.0,
      drag: 0.18,
      fuelMult: 1.12,
    },
  },

  GAPS: [
    { startM: 325, endM: 336 },
    { startM: 645, endM: 657 },
    { startM: 888, endM: 900 },
  ],

  LOOSE_BRIDGES: [
    { id: "b1", startM: 175, endM: 201 },
    { id: "b2", startM: 482, endM: 512 },
    { id: "b3", startM: 785, endM: 816 },
  ],

  CANISTER_POSITIONS_M: [80, 155, 240, 310, 395, 465, 555, 625, 715, 770, 860, 940],

  RENDER: {
    ROAD_HALF_WIDTH_M: 4.8,
    VIEW_DISTANCE_M: 170,
    NEAR_PLANE_M: 0.35,
    HORIZON_FRACTION: 0.52,
    SHOULDER_HALF_WIDTH_M: 70,
    CLIFF_DEPTH_M: 45,
    GOAL_ARCH_HEIGHT_M: 10,       // tall enough to show over the last rock ridges
    FOG_MAX: 0.82,
    FOG_DENSITY: 1.5,
    SKY_BLEND_M: 24,
    SURFACE_DETAIL_M: 46,
    SPRAY_AHEAD_M: 4.4,
    STEP_M: 2.0,
    FOV_SCALE: 0.98,
    CAMERA_HEIGHT_M: 1.5,
    WIND_STREAK_COUNT: 34,
    EDGE_FOCUS_MAX_ALPHA: 0.58,
    MAX_DPR: 2,
    SLOW_FRAME_SEC: 1 / 38,       // sustained frames slower than this lower the resolution
    SLOW_FRAME_HOLD_SEC: 1.5,
    MIN_RENDER_SCALE: 0.6,
    MAX_DT: 0.05,
    PHYSICS_STEP: 1 / 120,
  },

  STEERING: {
    INPUT_RATE: 5,                // how fast the wheel follows the keys
    MAX_YAW_SLOW: 0.5,            // heading at full lock, crawling
    MAX_YAW_FAST: 0.22,           // heading at full lock, top speed
    YAW_RESPONSE: 5,
    TIRE_GRIP: 13,
    ICE_GRIP: 0.9,
    ROAD_EDGE_M: 4.6,
    OFFROAD_DRAG: 0.8,
    BANK_X: 6.4,                  // the roadside bank stops the jeep here
    RAIL_X: 3.9,                  // bridge ropes and gap posts
    FUNNEL_M: 16,
    CORNER_ROLL: 0.085,
  },

  HEALTH: {
    MAX: 100,
    HARD_LANDING_VY: 11,          // softer landings do no damage
    LANDING_DAMAGE: 1.7,
    MAX_LANDING_DAMAGE: 24,
    BANK_DAMAGE: 1.5,
    BANK_COOLDOWN_SEC: 0.7,
    CLIFF_DAMAGE: 35,
    REPAIR: 30,
    LIMP_BELOW: 35,
    LIMP_SPEED: 0.72,
    SMOKE_BELOW: 40,
  },

  STUCK: {
    SPEED: 3.2,
    PER_ROCK: 0.22,
    DECAY: 0.1,
    LOW_GEAR_BONUS: 1.5,
    EXIT_SPEED: 8,
  },

  HAZARDS: {
    FIRST_M: 45,
    MIN_SPACING_M: 9,
    EXTRA_SPACING_M: 10,
    TIERS: 4,
    REVEAL_M: 230,
    ROLLER_START_X: 8.5,
    ROLLER_TRIGGER_M: 62,
    ROLLER_SPEED: 2.8,
    ROLLER_SPEED_PER_LEVEL: 0.3,
    JEEP_HALF_WIDTH: 0.85,
    JEEP_HALF_LENGTH: 1.6,
    CLEAR_HEIGHT_M: 1.1,
    WARN_M: 60,
  },

  LEVELS: { SECONDS_PER_LEVEL: 12, FUEL_PER_LEVEL: 0.06, MAX_FUEL_MULT: 1.6 },

  WIND: { PERIOD_SEC: 5.5, GUST_SEC: 2.2, SPEED: 1.8, SPEED_PER_LEVEL: 0.45, MAX_SPEED: 4 },

  GEARS: {
    TOP: [9, 15, 22, 29, 34],     // top speed of each gear, m/s
    LUG_BELOW: 0.35,              // too high a gear: the engine struggles
    LUG_PULL: 0.2,
    POWER_FROM: 0.6,              // well-timed manual shifts beat the automatic
    POWER_PULL: 1.15,
    OVERREV_DECEL: 9,
  },

  // Throwing the jeep too far back tips it over
  BACKFLIP: {
    LEAN_DEG: 52,                 // landing or climbing with the nose this far above the slope
    REVERSE_SPEED: 9,             // hitting drive while rolling back this fast
    WARN_SPEED: 6.5,
    COAST_DECEL: 9,
    CRASH_SEC: 1.2,
    CRASH_SPIN: 4.2,
  },

  BODY: {
    BOX: { x: 20, y: 8, w: 24, h: 26 }, // head position in the tracking frame
    FULL_LEAN: 0.2,               // fraction of the picture for full steering
    DEADZONE: 0.16,
    SMOOTHING: 0.3,
    MIN_SCORE: 0.62,
    MIN_CONTRAST: 8,
    LOST_SEC: 0.4,
    VIEW_TURN: 0.2,
  },

  // Background music (music.js). Notes are MIDI numbers, null is a rest, 16 steps to a bar.
  MUSIC: {
    BPM: 104,
    MASTER_GAIN: 2.2,
    DEFAULT_VOLUME: 60,
    PAUSED_LEVEL: 0.35,
    FADE_SEC: 0.35,
    ECHO_FEEDBACK: 0.38,
    LOOKAHEAD_SEC: 0.35,
    TICK_MS: 60,
    CHORDS: [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 69]],
    ARP: [0, null, 2, null, 4, null, 3, 1, null, 2, null, 5, 4, null, 3, null],
    BASS: [0, null, 0, 0, null, 0, 12, null, 0, null, 0, 0, null, 7, 12, null],
    LEAD: [
      76, null, null, null, null, null, 74, null, 72, null, null, null, 69, null, null, null,
      72, null, null, null, null, null, 69, null, 67, null, null, null, null, null, null, null,
      67, null, null, null, 71, null, null, null, 76, null, null, null, 74, null, 71, null,
      74, null, null, null, null, null, null, null, 71, null, null, null, 67, null, null, null,
    ],
  },

  REPAIR_POSITIONS_M: [275, 530, 740, 925],
  SETTINGS_KEY: "terrainRun.settings",
  BEST_KEY: "terrainRun.bestEndlessM",

  // WebGL2 renderer (renderer3d.js)
  RENDER3D: {
    VIEW_DISTANCE_M: 420,
    VIEW_BEHIND_M: 70,
    CHUNK_M: 40,
    ROW_STEP_M: 2,
    FOV_Y_DEG: 62,
    MAX_HORIZONTAL_SCALE: 1.5,    // keeps narrow windows from zooming in
    HORIZON_SHIFT: 0.16,          // lifts the horizon to make room for the dashboard
    CAMERA_HEIGHT_M: 1.75,
    DRIVER_OFFSET_M: 0.34,        // driver sits left of the jeep's center line
    SHADOW_SIZE: 2048,
    SHADOW_RADIUS_M: 48,
    MSAA: 4,
    MIN_RENDER_SCALE: 0.45,
    RAIN_DROPS: 3200,
    SNOW_FLAKES: 2400,
    WIND_MOTES: 160,
    FOG_WISPS: 34,
    CLEAR_FOG_DENSITY: 0.0046,
    MIST_DENSITY: 0.036,
    HEADLIGHT_POWER: 7.5,
    WIPER_RATE: 4.6,
    DASH_REDRAW_FRAMES: 2,
    MIRROR_VIEW_M: 170,
    CHUNKS_PER_FRAME: 1,
    EXPOSURE: 0.74,
    FILM_GRAIN: 0.014,
    SUN_SHAFTS: 0.5,
    ANISOTROPY: 4,                // keeps the ground sharp at a glancing angle
    CLUTTER_STEP_M: 0.45,         // spacing of pebbles and grass along the road edge
    CLUTTER_VIEW_M: 60,
    DETAIL_VIEW_M: 85,            // farther than this, plants and rocks use simpler models
  },

  // Time of day and weather, blended between these course positions
  ENVIRONMENT: [
    { z: 0, label: "Clear day", top: "#1f62b4", horizon: "#c3cdd2", light: "#fff0dc", power: 1.45, ambient: 0.55, elev: 0.75, azim: 0.55, night: 0, mist: 0, rain: 0, snow: 0, cloud: 0.35 },
    { z: 230, label: "Clear day", top: "#2a68b0", horizon: "#c6ced6", light: "#ffeccb", power: 1.4, ambient: 0.55, elev: 0.6, azim: 0.5, night: 0, mist: 0, rain: 0, snow: 0, cloud: 0.45 },
    { z: 320, label: "Light snow", top: "#42719f", horizon: "#bccbdb", light: "#ffe6c4", power: 1.15, ambient: 0.55, elev: 0.38, azim: 0.4, night: 0.05, mist: 0.1, rain: 0, snow: 0.8, cloud: 0.6 },
    { z: 430, label: "Sunset snow", top: "#31497c", horizon: "#e39a68", light: "#ff9c55", power: 1.9, ambient: 0.6, elev: 0.16, azim: 0.32, night: 0.2, mist: 0.08, rain: 0, snow: 0.5, cloud: 0.55 },
    { z: 520, label: "Rainstorm", top: "#39434f", horizon: "#7f8a92", light: "#c4ccd4", power: 0.7, ambient: 0.75, elev: 0.5, azim: 0.4, night: 0.4, mist: 0.16, rain: 0.9, snow: 0, cloud: 1 },
    { z: 660, label: "Rainstorm", top: "#222a35", horizon: "#525d68", light: "#a9b5c4", power: 0.45, ambient: 0.55, elev: 0.6, azim: 0.1, night: 0.7, mist: 0.28, rain: 1, snow: 0, cloud: 1 },
    { z: 760, label: "Rainy night", top: "#0a1222", horizon: "#2c384c", light: "#9db8e6", power: 0.42, ambient: 0.3, elev: 0.5, azim: -0.3, night: 1, mist: 0.6, rain: 0.45, snow: 0, cloud: 0.7 },
    { z: 830, label: "Foggy night", top: "#070d1c", horizon: "#43506a", light: "#a9c2f0", power: 0.5, ambient: 0.28, elev: 0.42, azim: -0.35, night: 1, mist: 1, rain: 0, snow: 0, cloud: 0.4 },
    { z: 1000, label: "Foggy night", top: "#081024", horizon: "#465470", light: "#b4caf4", power: 0.55, ambient: 0.3, elev: 0.36, azim: -0.3, night: 1, mist: 0.85, rain: 0, snow: 0, cloud: 0.35 },
  ],

  // Driving test: every lesson is demonstrated, then must be passed by the player
  TRAINING: {
    LENGTH_M: 610,
    GAPS: [
      { startM: 320, endM: 329 },
      { startM: 415, endM: 425 },
    ],
    BRIDGES: [{ id: "t1", startM: 495, endM: 521 }],
    CANISTERS_M: [250],
    STOP_ZONE: { startM: 110, endM: 130 },
    GATES: [{ z: 170, x: -2.2 }, { z: 215, x: 2.2 }],
    GATE_HALF_WIDTH: 1.9,
    BOG_Z: 566,
    TARGET_SPEED: 22.3,
    STOPPED_SPEED: 0.6,
    REVERSE_DISTANCE_M: 6,
    MIN_AIR_TILT_SEC: 0.12,
    LOW_FUEL_START: 22,
    DEMO_LEAD_SEC: 1.8,
    RESULT_SEC: 1.2,
    FAIL_SEC: 2.2,
    AUTOPILOT_BRAKE: 25,
    STORAGE_KEY: "terrainRun.trainingPassed.v2",
  },
};

CONFIG.ENDLESS = {
  MAX_GAP_M: 12,
  FUEL_SPACING_M: 72,
  MAX_FUEL_SPACING_M: 92,
  BUILD_AHEAD_M: 800,
  KEEP_BEHIND_M: 240,
  // The same day as the real run, then dawn, then around again
  ENVIRONMENT: [
    ...CONFIG.ENVIRONMENT.slice(0, -1),
    { ...CONFIG.ENVIRONMENT[CONFIG.ENVIRONMENT.length - 1], z: 925 },
    { ...CONFIG.ENVIRONMENT[0], z: 1000 },
  ],
};

const FORWARD_KEYS = ["ArrowUp", "KeyW"];
const BACKWARD_KEYS = ["ArrowDown", "KeyS"];
const LEFT_KEYS = ["ArrowLeft", "KeyA"];
const RIGHT_KEYS = ["ArrowRight", "KeyD"];
const DRIVE_KEYS = [...FORWARD_KEYS, ...BACKWARD_KEYS, ...LEFT_KEYS, ...RIGHT_KEYS];
const heldKeys = new Set();

const BIOME_LIST = [
  CONFIG.BIOMES.sand,
  CONFIG.BIOMES.snow,
  CONFIG.BIOMES.mud,
  CONFIG.BIOMES.rock,
];

const state = {
  mode: "start", // "start" | "playing" | "paused" | "gameover" | "victory" | "testpassed"
  training: null, // driving-test progress, or null during a real run
  endReason: "",
  fuel: CONFIG.INITIAL_FUEL_PERCENT,
  score: 0,
  canistersCollected: 0,
  elapsedTime: 0,
  settings: { game: "run", control: "keys", gears: "auto", music: "on", volume: CONFIG.MUSIC.DEFAULT_VOLUME },
  health: CONFIG.HEALTH.MAX,
  hitFlash: 0,
  level: 1,
  runTime: 0,
  crash: null, // rollover animation shown before the end screen
  body: { steer: 0, seen: false },
  steerInput: 0,
  jeep: { x: 0, z: 0, y: 0, speed: 0, pitch: 0, roll: 0, yaw: 0, steer: 0, suspensionOffset: 0, gear: 1 },
  hazards: [],
  bridges: [],
  canisters: [],
  particles: [],
  windStreaks: [],
  floatingText: null,
  gaze: {
    enabled: false,
    purpose: "look", // "look": the view follows the eyes, "body": leaning drives the jeep
    stream: null,
    video: null,
    trackCanvas: null,
    trackCtx: null,
    calibrated: false,
    calTime: 0,
    calSumX: 0,
    calSumY: 0,
    calSamples: 0,
    calX: 0.5,
    calY: 0.45,
    rawX: 0.5,
    rawY: 0.45,
    yawDeg: 0,
    pitchDeg: 0,
    mouseYawNorm: 0,
    mousePitchNorm: 0,
  },
  keys: {
    forward: false,
    backward: false,
  },
};

const dom = {
  canvas: document.getElementById("gameCanvas"),
  hud: document.getElementById("hud"),
  fuelValue: document.getElementById("fuelValue"),
  fuelBarFill: document.getElementById("fuelBarFill"),
  fuelBarTrack: document.getElementById("fuelBarTrack"),
  distanceValue: document.getElementById("distanceValue"),
  scoreValue: document.getElementById("scoreValue"),
  eyeLookStatus: document.getElementById("eyeLookStatus"),
  recalibrateBtn: document.getElementById("recalibrateBtn"),
  controlsHint: document.getElementById("controlsHint"),
  startScreen: document.getElementById("startScreen"),
  endScreen: document.getElementById("endScreen"),
  endReason: document.getElementById("endReason"),
  endTitle: document.getElementById("endTitle"),
  scoreBreakdown: document.getElementById("scoreBreakdown"),
  enableCameraBtn: document.getElementById("enableCameraBtn"),
  playNoCameraBtn: document.getElementById("playNoCameraBtn"),
  cameraFeedback: document.getElementById("cameraFeedback"),
  pauseBtn: document.getElementById("pauseBtn"),
  pauseScreen: document.getElementById("pauseScreen"),
  resumeBtn: document.getElementById("resumeBtn"),
  pauseRestartBtn: document.getElementById("pauseRestartBtn"),
  exitBtn: document.getElementById("exitBtn"),
  hudRestartBtn: document.getElementById("hudRestartBtn"),
  restartBtn: document.getElementById("restartBtn"),
  glCanvas: document.getElementById("glCanvas"),
  speedValue: document.getElementById("speedValue"),
  weatherValue: document.getElementById("weatherValue"),
  routeFill: document.getElementById("routeFill"),
  routeMarks: document.getElementById("routeMarks"),
  startTestNote: document.getElementById("startTestNote"),
  retakeTestBtn: document.getElementById("retakeTestBtn"),
  endTestBtn: document.getElementById("endTestBtn"),
  lessonCard: document.getElementById("lessonCard"),
  lessonStep: document.getElementById("lessonStep"),
  lessonPhase: document.getElementById("lessonPhase"),
  lessonTitle: document.getElementById("lessonTitle"),
  lessonText: document.getElementById("lessonText"),
  lessonProgress: document.getElementById("lessonProgress"),
  lessonPips: document.getElementById("lessonPips"),
  lessonFoot: document.getElementById("lessonFoot"),
  keyForward: document.getElementById("keyForward"),
  keyBackward: document.getElementById("keyBackward"),
  lessonBanner: document.getElementById("lessonBanner"),
  keyLeft: document.getElementById("keyLeft"),
  keyRight: document.getElementById("keyRight"),
  healthValue: document.getElementById("healthValue"),
  healthFill: document.getElementById("healthFill"),
  levelValue: document.getElementById("levelValue"),
  gearValue: document.getElementById("gearValue"),
  bodyPanel: document.getElementById("bodyPanel"),
  bodyPreview: document.getElementById("bodyPreview"),
  bodyStatus: document.getElementById("bodyStatus"),
  options: document.getElementById("options"),
  optionNote: document.getElementById("optionNote"),
  eyeLookNote: document.getElementById("eyeLookNote"),
  menuBtn: document.getElementById("menuBtn"),
  musicBtn: document.getElementById("musicBtn"),
  volumeSlider: document.getElementById("volumeSlider"),
  skipLessonBtn: document.getElementById("skipLessonBtn"),
  skipTestBtn: document.getElementById("skipTestBtn"),
  startSkipTestBtn: document.getElementById("startSkipTestBtn"),
};

const ctx = dom.canvas.getContext("2d");
let lastTimestamp = 0;
let hudBottomPx = 89;
let renderScale = 1;
let avgFrameSec = 1 / 60;
let slowSec = 0;
let renderer3d = null; // null falls back to the Canvas 2D renderer

/**
 * Return the biome descriptor for a longitudinal course distance z (meters).
 */
function getBiomeAt(z) {
  if (track.biome) {
    return track.biome;
  }
  if (track.endless) {
    return BIOME_LIST[endlessBiomeIndex(z)];
  }
  for (const biome of BIOME_LIST) {
    if (z < biome.endM) {
      return biome;
    }
  }
  return CONFIG.BIOMES.rock;
}

/**
 * Deterministic continuous terrain height function y(z) in meters.
 * Flat near 0m start and goal, with distinct biome elevation character.
 */
function getNaturalTerrainY(z) {
  if (z <= 12) {
    return 0;
  }
  const introBlend = Math.min(1, (z - 12) / 25);
  const sandWave = Math.sin(z * 0.045) * 2.1 + Math.sin(z * 0.11) * 0.8;
  const snowWave = Math.sin(z * 0.055 + 0.8) * 3.0 + Math.cos(z * 0.13) * 1.1;
  const mudWave = Math.sin(z * 0.075) * 1.8 + Math.sin(z * 0.21) * 0.95;
  const rockWave = Math.sin(z * 0.065) * 4.2 + Math.sin(z * 0.18) * 1.85 + Math.cos(z * 0.31) * 0.6;

  let rawY = 0;
  if (z < 250) {
    rawY = sandWave;
  } else if (z < 500) {
    const t = Math.min(1, (z - 250) / 30);
    rawY = sandWave * (1 - t) + (snowWave + 2.5) * t;
  } else if (z < 750) {
    const t = Math.min(1, (z - 500) / 30);
    rawY = (snowWave + 2.5) * (1 - t) + (mudWave + 1.0) * t;
  } else {
    const t = Math.min(1, (z - 750) / 30);
    rawY = (mudWave + 1.0) * (1 - t) + (rockWave + 4.0) * t;
  }

  // Gently level out right at the goal arch
  if (z > CONFIG.COURSE_LENGTH_M - 15) {
    const goalBlend = Math.max(0, Math.min(1, (CONFIG.COURSE_LENGTH_M - z) / 15));
    rawY = rawY * goalBlend + 3.5 * (1 - goalBlend);
  }
  return rawY * introBlend;
}

function smoothstep01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Training ground: flat for the braking lessons, then gently rolling.
 */
function getTrainingTerrainY(z) {
  return Math.sin((z - 140) * 0.06) * 0.7 * smoothstep01((z - 140) / 30);
}

/**
 * Bundle everything that differs between the real course and the driving-test course.
 */
function createGapProfile(gap, naturalY) {
  const lipY = (naturalY(gap.startM) + naturalY(gap.endM)) * 0.5 + CONFIG.GAP_RAMP.LIP_RAISE_M;
  return { ...gap, lipY, landY: lipY - CONFIG.GAP_RAMP.LANDING_DROP_M };
}

function createTrack({ id, lengthM, gaps, bridges, pickups, hazards, naturalY, biome, environment }) {
  const holes = [
    ...gaps.map((g) => ({ startM: g.startM, endM: g.endM, isBridge: false })),
    ...bridges.map((b) => ({ startM: b.startM, endM: b.endM, isBridge: true })),
  ].sort((a, b) => a.startM - b.startM);
  // Terrain strips are cut on a regular grid plus the exact edges of every hole
  const cuts = new Set(holes.flatMap((hole) => [hole.startM, hole.endM]));
  for (let z = -12; z <= lengthM + CONFIG.RENDER.VIEW_DISTANCE_M + 10; z += CONFIG.RENDER.STEP_M) {
    cuts.add(z);
  }
  return {
    id, lengthM, gaps, bridges, hazards, naturalY, biome, environment, holes,
    cuts: [...cuts].sort((a, b) => a - b),
    pickups: pickups.map((p) => ({ x: pickupLane(p.z, holes), ...p })),
    gapProfiles: gaps.map((gap) => createGapProfile(gap, naturalY)),
  };
}

const TRACKS = {
  main: createTrack({
    id: "main",
    lengthM: CONFIG.COURSE_LENGTH_M,
    gaps: CONFIG.GAPS,
    bridges: CONFIG.LOOSE_BRIDGES,
    pickups: [
      ...CONFIG.CANISTER_POSITIONS_M.map((z) => ({ z, kind: "fuel" })),
      ...CONFIG.REPAIR_POSITIONS_M.map((z) => ({ z, kind: "repair" })),
    ],
    hazards: null, // placed the first time the course is used
    naturalY: getNaturalTerrainY,
    biome: null,
    environment: CONFIG.ENVIRONMENT,
  }),
  training: createTrack({
    id: "training",
    lengthM: CONFIG.TRAINING.LENGTH_M,
    gaps: CONFIG.TRAINING.GAPS,
    bridges: CONFIG.TRAINING.BRIDGES,
    pickups: CONFIG.TRAINING.CANISTERS_M.map((z) => ({ z, x: 0, kind: "fuel" })),
    hazards: [{ id: "bog", kind: "bog", x: 0, z: CONFIG.TRAINING.BOG_Z, halfW: 4.7, halfL: 4.5, tier: 1, always: true, sticky: true }],
    naturalY: getTrainingTerrainY,
    biome: CONFIG.BIOMES.sand,
    environment: [CONFIG.ENVIRONMENT[0]],
  }),
};
let track = TRACKS.main;

/**
 * Time-of-day and weather at z, blended between the track's environment keyframes.
 */
function getEnvironmentAt(z) {
  const keys = track.environment;
  if (track.endless) z = ((z % 1000) + 1000) % 1000;
  let i = 0;
  while (i < keys.length - 2 && z > keys[i + 1].z) i++;
  const a = keys[i];
  const b = keys[Math.min(i + 1, keys.length - 1)];
  const t = b === a ? 0 : smoothstep01((z - a.z) / (b.z - a.z));
  const env = { label: t < 0.5 ? a.label : b.label };
  for (const key of ["power", "ambient", "elev", "azim", "night", "mist", "rain", "snow", "cloud"]) {
    env[key] = a[key] + (b[key] - a[key]) * t;
  }
  for (const key of ["top", "horizon", "light"]) {
    env[key] = mixRgb(hexToRgb(a[key]), hexToRgb(b[key]), t);
  }
  return env;
}

/**
 * Natural terrain plus a take-off ramp before, and a landing area after, each gap.
 */
function getBaseTerrainY(z) {
  const natural = track.naturalY(z);
  const ramp = CONFIG.GAP_RAMP;
  for (const gap of track.gapProfiles) {
    if (z <= gap.startM - ramp.APPROACH_M || z >= gap.endM + ramp.LANDING_M) {
      continue;
    }
    if (z <= gap.startM) {
      const w = smoothstep01((z - gap.startM + ramp.APPROACH_M) / (ramp.APPROACH_M - ramp.STRAIGHT_M));
      return natural * (1 - w) + (gap.lipY - (gap.startM - z) * ramp.SLOPE) * w;
    }
    if (z < gap.endM) {
      const t = (z - gap.startM) / (gap.endM - gap.startM);
      return gap.lipY * (1 - t) + gap.landY * t;
    }
    const w = 1 - smoothstep01((z - gap.endM) / ramp.LANDING_M);
    return natural * (1 - w) + gap.landY * w;
  }
  return natural;
}

/**
 * Find an open gap or loose bridge containing position z.
 */
function getGapAt(z) {
  for (const gap of track.gaps) {
    if (z > gap.startM && z < gap.endM) {
      return gap;
    }
  }
  return null;
}

function getBridgeAt(z) {
  for (const bridge of state.bridges) {
    if (z >= bridge.startM && z <= bridge.endM) {
      return bridge;
    }
  }
  return null;
}

/**
 * Height of a bridge's straight anchor line, and of its sagging deck, at z.
 */
function getBridgeLineY(bridge, z) {
  const t = (z - bridge.startM) / (bridge.endM - bridge.startM);
  return bridge.yStart * (1 - t) + bridge.yEnd * t;
}

function getBridgeDeckY(bridge, z) {
  const t = Math.max(0, Math.min(1, (z - bridge.startM) / (bridge.endM - bridge.startM)));
  return getBridgeLineY(bridge, z) - Math.sin(Math.PI * t) * (0.35 + bridge.sag);
}

/**
 * Sample drivable ground surface height, bridge reference, and local chasm reference at z.
 * Returns { solid: boolean, y: number, bridge: object|null, chasmBaseY: number }.
 */
function sampleSurface(z, x = state.jeep.x) {
  const bridge = getBridgeAt(z);
  if (bridge) {
    const baseLineY = getBridgeLineY(bridge, z);
    if (bridge.collapsed) {
      return { solid: false, y: baseLineY - 20, bridge, chasmBaseY: baseLineY };
    }
    const deckY = getBridgeDeckY(bridge, z);
    return { solid: true, y: deckY, bridge, chasmBaseY: baseLineY };
  }

  const gap = getGapAt(z);
  if (gap) {
    const lipY = getBaseTerrainY(gap.startM);
    return { solid: false, y: lipY - 25, bridge: null, chasmBaseY: lipY };
  }

  const y = terrainHeight(x, z);
  return { solid: true, y, bridge: null, chasmBaseY: y };
}

/**
 * Longitudinal surface slope (dy/dz) at z, one-sided next to a hole.
 */
function getSurfaceSlope(z) {
  const e = 0.2;
  const ahead = sampleSurface(z + e);
  const behind = sampleSurface(z - e);
  const here = sampleSurface(z);
  if (ahead.solid && behind.solid) return (ahead.y - behind.y) / (2 * e);
  if (behind.solid && here.solid) return (here.y - behind.y) / e;
  if (ahead.solid && here.solid) return (ahead.y - here.y) / e;
  return 0;
}

/**
 * Resize the canvas cleanly with capped devicePixelRatio.
 */
function resizeCanvas() {
  const baseDpr = Math.min(window.devicePixelRatio || 1, CONFIG.RENDER.MAX_DPR);
  const dpr = renderer3d ? baseDpr : baseDpr * renderScale; // with WebGL this canvas only holds labels
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  if (renderer3d) {
    renderer3d.resize(Math.floor(width * baseDpr * renderScale), Math.floor(height * baseDpr * renderScale));
  }
  dom.canvas.width = Math.floor(width * dpr);
  dom.canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  measureHud();
}

/**
 * Remember where the HUD ends so canvas labels sit below it, even when it wraps.
 */
function measureHud() {
  const bottom = dom.hud.getBoundingClientRect().bottom;
  if (bottom > 0) {
    hudBottomPx = bottom;
    dom.lessonCard.style.top = `${bottom + 10}px`;
  }
}

/**
 * Build fresh bridges, pickups, and hazards for a new run.
 */
function resetWorldObjects() {
  state.bridges = [];
  state.canisters = [];
  state.hazards = [];
  addWorldObjects(track);
}

function addWorldObjects({ bridges, pickups, hazards }) {
  for (const def of bridges) {
    state.bridges.push({
      id: def.id,
      startM: def.startM,
      endM: def.endM,
      yStart: getBaseTerrainY(def.startM),
      yEnd: getBaseTerrainY(def.endM),
      sag: 0,
      swayPhase: 0,
      lowSpeedTime: 0,
      collapsed: false,
      collapseAnim: 0,
    });
  }
  for (const def of pickups) {
    state.canisters.push({ id: Math.round(def.z), z: def.z, x: def.x, kind: def.kind, y: getBaseTerrainY(def.z) + 0.9, collected: false });
  }
  for (const def of hazards) {
    state.hazards.push(createHazard(def));
  }
}

/**
 * Sync HUD values with current simulation state.
 */
function updateHud() {
  // Never show 0% while the jeep is still alive
  const roundedFuel = Math.max(state.fuel > 0 ? 1 : 0, Math.min(100, Math.round(state.fuel)));
  setText(dom.fuelValue, `${roundedFuel}%`);
  dom.fuelBarFill.style.width = `${roundedFuel}%`;
  dom.fuelBarTrack.setAttribute("aria-valuenow", String(roundedFuel));
  dom.fuelBarFill.classList.toggle("low-fuel", roundedFuel < CONFIG.LOW_FUEL_THRESHOLD);

  const meters = Math.max(0, Math.min(track.lengthM, Math.floor(state.jeep.z)));
  setText(dom.distanceValue, track.endless ? `${meters} m` : `${meters} m / ${track.lengthM} m`);
  // Endless has no finish, so the bar shows progress through the current terrain
  const progress = track.endless ? (meters % BLOCK_M) / BLOCK_M : meters / track.lengthM;
  dom.routeFill.style.width = `${progress * 100}%`;
  const health = Math.ceil(state.health);
  setText(dom.healthValue, `${health}%`);
  dom.healthFill.style.width = `${health}%`;
  dom.healthFill.parentElement.setAttribute("aria-valuenow", String(health));
  dom.healthFill.classList.toggle("low-fuel", health < CONFIG.HEALTH.LIMP_BELOW);
  setText(dom.levelValue, state.training ? "Test" : String(state.level));
  setText(dom.gearValue, getGearLabel());
  setText(dom.speedValue, `${Math.round(Math.abs(state.jeep.speed) * 3.6)} km/h`);
  setText(dom.weatherValue, getEnvironmentAt(state.jeep.z).label);
  setText(dom.scoreValue, String(Math.floor(state.score)));
  updateEyeLookStatus();
}

/**
 * Write text only when it changed, avoiding needless DOM work every frame.
 */
function setText(el, text) {
  if (el.textContent !== text) {
    el.textContent = text;
  }
}

function updateEyeLookStatus() {
  const { enabled, calibrated, stream } = state.gaze;
  const label = !enabled ? "Off" : calibrated ? "Active" : "Calibrating…";
  setText(dom.eyeLookStatus, `${state.gaze.purpose === "body" ? "Body" : "Eye Look"}: ${label}`);
  dom.bodyPanel.classList.toggle("hidden", !(enabled && state.gaze.purpose === "body"));
  dom.eyeLookStatus.classList.toggle("status-active", enabled);
  dom.eyeLookStatus.classList.toggle("status-off", !enabled);
  dom.eyeLookStatus.disabled = !stream;
  dom.eyeLookStatus.setAttribute("aria-pressed", String(enabled));
  if (dom.recalibrateBtn.classList.contains("hidden") === enabled) {
    dom.recalibrateBtn.classList.toggle("hidden", !enabled);
    measureHud(); // the extra button can wrap the HUD onto another row
  }
}

/**
 * Switch course: swap terrain data, the 3D world, and the route markers on the HUD.
 */
function setTrack(nextTrack) {
  track = nextTrack;
  if (!track.hazards) {
    track.hazards = makeHazards(track, 0, track.lengthM, CONFIG.HAZARDS.FIRST_M);
  }
  if (renderer3d) {
    renderer3d.setTrack(track);
  }
  dom.routeMarks.textContent = "";
  for (const hole of track.endless ? [] : track.holes) {
    const mark = document.createElement("span");
    mark.className = hole.isBridge ? "route-mark route-mark-bridge" : "route-mark";
    mark.style.left = `${(hole.startM / track.lengthM) * 100}%`;
    mark.title = hole.isBridge ? "Loose bridge" : "Gap";
    dom.routeMarks.appendChild(mark);
  }
}

function createJeep(z) {
  return {
    x: 0,
    vx: 0,
    yaw: 0,
    steer: 0,
    gear: 1,
    bankCooldown: 0,
    stuck: null,
    tippingBack: false,
    z,
    prevZ: z,
    y: getBaseTerrainY(z),
    speed: 0,
    vy: 0,
    pitch: 0,
    pitchVel: 0,
    roll: 0,
    grounded: true,
    suspensionOffset: 0,
    suspensionVel: 0,
    maxZ: Math.max(0, z),
    onBridgeId: null,
  };
}

/**
 * Put the jeep at startZ with fresh fuel, score, pickups, and bridges.
 */
function resetDrive(startZ, fuel) {
  state.mode = "playing";
  state.endReason = "";
  state.fuel = fuel;
  state.score = 0;
  state.canistersCollected = 0;
  state.particles = [];
  state.windStreaks = [];
  state.floatingText = null;
  state.health = CONFIG.HEALTH.MAX;
  state.hitFlash = 0;
  state.level = 1;
  state.runTime = 0;
  state.crash = null;
  syncDriveKeys();
  resetWorldObjects();
  state.jeep = createJeep(startZ);
}

/**
 * Hide the menus and show the driving HUD.
 */
function showDrivingUi() {
  dom.startScreen.classList.add("hidden");
  dom.endScreen.classList.add("hidden");
  dom.hud.classList.remove("hidden");
  dom.controlsHint.classList.toggle("hidden", !!state.training);
  dom.lessonCard.classList.toggle("hidden", !state.training);
  dom.lessonBanner.classList.add("hidden");
  measureHud();
  if (document.activeElement && document.activeElement.blur) {
    document.activeElement.blur(); // keep Space from re-triggering a clicked button
  }
  updateHud();
}

/**
 * Reset run state and begin driving immediately.
 */
function startRun() {
  state.training = null;
  if (state.settings.game === "endless") {
    track = createEndlessTrack(Math.floor(Math.random() * 1000));
    extendEndless(CONFIG.ENDLESS.BUILD_AHEAD_M);
    setTrack(track);
  } else {
    setTrack(TRACKS.main);
  }
  resetDrive(0, CONFIG.INITIAL_FUEL_PERCENT);
  showDrivingUi();
}

/**
 * First-time drivers take the driving test before the real run, unless they skip it.
 */
function startGame() {
  if (isTestSettled()) {
    startRun();
  } else {
    startTest();
  }
}

/**
 * Freeze the run or the driving test and show the pause menu.
 */
function pauseGame() {
  if (state.mode !== "playing") return;
  state.mode = "paused";
  dom.hud.inert = true; // keep keyboard focus inside the menu
  setText(dom.pauseRestartBtn, state.training ? "Restart Lesson" : "Restart Run");
  dom.pauseScreen.classList.remove("hidden");
  dom.resumeBtn.focus();
}

function closePauseMenu() {
  dom.hud.inert = false;
  dom.pauseScreen.classList.add("hidden");
  if (document.activeElement) document.activeElement.blur();
}

function resumeGame() {
  if (state.mode !== "paused") return;
  closePauseMenu();
  state.mode = "playing";
}

/**
 * Space / Restart: repeat the current lesson during the test, otherwise start a fresh run.
 */
function restartCurrent() {
  if (state.training && state.mode === "playing") {
    skipDemoOrRetryLesson();
  } else {
    startGame();
  }
}

/**
 * End the current run immediately (no lives) and show Victory or GAME OVER overlay.
 */
function finishRun(won, reason) {
  if (state.mode !== "playing") {
    return;
  }
  if (state.training) {
    if (!won) failLesson(reason); // a passed lesson is detected by stepTraining
    return;
  }
  state.mode = won ? "victory" : "gameover";
  state.endReason = reason;

  const distancePoints = Math.floor(state.jeep.maxZ) * CONFIG.SCORE_PER_METER;
  const canisterPoints = state.canistersCollected * CONFIG.SCORE_PER_CANISTER;
  const goalBonus = won ? CONFIG.SCORE_GOAL_BONUS : 0;
  const fuelBonus = won ? Math.round(Math.max(0, state.fuel)) * CONFIG.SCORE_FUEL_BONUS_MULT : 0;
  state.score = distancePoints + canisterPoints + goalBonus + fuelBonus;

  dom.endReason.textContent = reason;
  dom.endTitle.textContent = won ? "COURSE COMPLETE!" : "GAME OVER";

  const rows = [
    ["Distance Traveled", `${Math.floor(state.jeep.maxZ)} m (+${distancePoints})`],
    ["Fuel Canisters", `${state.canistersCollected} (+${canisterPoints})`],
  ];
  if (won) {
    rows.push(["Goal Flag Bonus", `+${goalBonus}`]);
    rows.push(["Remaining Fuel Bonus", `${Math.round(state.fuel)}% × ${CONFIG.SCORE_FUEL_BONUS_MULT} (+${fuelBonus})`]);
  }
  rows.push(["Time", `${state.runTime.toFixed(1)} s (level ${state.level})`]);
  rows.push(["Final Score", `${state.score}`]);
  if (track.endless) {
    const best = saveBestDistance(Math.floor(state.jeep.maxZ));
    rows.push(["Best Endless Distance", `${best} m`]);
  }
  if (reason === "Jeep Flipped") {
    state.crash = { timer: CONFIG.BACKFLIP.CRASH_SEC, rows }; // let the rollover play out first
  } else {
    showEndScreen(rows, "Restart (Space)");
  }
}

/**
 * Fill and open the shared end overlay (victory, game over, or test passed).
 */
function showEndScreen(rows, buttonText) {
  dom.scoreBreakdown.textContent = "";
  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.className = "score-row";
    const spanL = document.createElement("span");
    spanL.textContent = label;
    const spanR = document.createElement("strong");
    spanR.textContent = value;
    row.append(spanL, spanR);
    dom.scoreBreakdown.appendChild(row);
  }
  dom.restartBtn.textContent = buttonText;
  dom.endScreen.classList.remove("hidden");
  dom.restartBtn.focus();
  updateHud();
}

/**
 * Roll the jeep onto its roof and let it slide to a halt, then show the end screen.
 */
function updateCrash(dt) {
  const crash = state.crash;
  if (!crash) return;
  const jeep = state.jeep;
  const way = Math.sign(jeep.pitch) || 1;
  if (Math.abs(jeep.roll) < 2) {
    jeep.pitch = way * Math.min(Math.PI, Math.abs(jeep.pitch) + CONFIG.BACKFLIP.CRASH_SPIN * dt);
  }
  jeep.speed *= Math.max(0, 1 - 2.2 * dt);
  jeep.z += jeep.speed * dt;
  const ground = sampleSurface(jeep.z);
  if (ground.solid) jeep.y += (ground.y - 0.5 - jeep.y) * Math.min(1, dt * 6);
  crash.timer -= dt;
  if (crash.timer <= 0) {
    state.crash = null;
    showEndScreen(crash.rows, "Restart (Space)");
  }
}

function saveBestDistance(meters) {
  let best = meters;
  try {
    best = Math.max(meters, Number(localStorage.getItem(CONFIG.BEST_KEY)) || 0);
    localStorage.setItem(CONFIG.BEST_KEY, String(best));
  } catch (err) {
    // storage blocked: only this run's distance is known
  }
  return best;
}

/**
 * Initialize plain-JS local webcam tracking buffer after permission is granted.
 */
function setupEyeTrackingStream(stream) {
  state.gaze.stream = stream;
  state.gaze.enabled = true;
  state.gaze.purpose = state.settings.control === "body" ? "body" : "look";
  beginCalibration();
  updateEyeLookStatus(); // shows the body preview while calibrating
  for (const track of stream.getVideoTracks()) {
    // Camera unplugged or permission revoked mid-run: fall back to mouse look
    track.addEventListener("ended", () => {
      if (state.gaze.stream === stream) {
        stopEyeTracking();
      }
    });
  }

  if (typeof document.createElement === "function") {
    const video = document.createElement("video");
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    if (typeof video.play === "function") {
      video.play().catch(() => {});
    }
    const trackCanvas = document.createElement("canvas");
    trackCanvas.width = CONFIG.EYE_TRACK_WIDTH;
    trackCanvas.height = CONFIG.EYE_TRACK_HEIGHT;
    state.gaze.video = video;
    state.gaze.trackCanvas = trackCanvas;
    state.gaze.trackCtx = trackCanvas.getContext ? trackCanvas.getContext("2d", { willReadFrequently: true }) : null;
  }
}

/**
 * Release the webcam completely and return to mouse look.
 */
function stopEyeTracking() {
  const { stream, video } = state.gaze;
  state.gaze.stream = null;
  state.gaze.enabled = false;
  state.gaze.calibrated = false;
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
  }
  if (video) {
    video.srcObject = null;
  }
  state.gaze.video = null;
  resetBodyTracker();
  updateEyeLookStatus();
}

function beginCalibration() {
  state.gaze.calibrated = false;
  state.gaze.calTime = 0;
  state.gaze.calSumX = 0;
  state.gaze.calSumY = 0;
  state.gaze.calSamples = 0;
  resetBodyTracker();
}

/**
 * Average the neutral gaze point over EYE_CALIBRATION_SEC while the player looks straight ahead.
 */
function accumulateCalibration(cx, cy, dt) {
  const gaze = state.gaze;
  gaze.calTime += dt;
  gaze.calSumX += cx;
  gaze.calSumY += cy;
  gaze.calSamples += 1;
  if (gaze.calTime >= CONFIG.EYE_CALIBRATION_SEC) {
    gaze.calX = gaze.calSumX / gaze.calSamples;
    gaze.calY = gaze.calSumY / gaze.calSamples;
    gaze.calibrated = true;
    updateEyeLookStatus();
  }
}

/**
 * Convert a per-60Hz-frame smoothing factor to one that is correct for any dt.
 */
function smoothingFor(factor, dt) {
  return 1 - Math.pow(1 - factor, dt * 60);
}

/**
 * Ease the driver's view toward a normalized look target (+x right, +y down the screen).
 */
function easeGaze(lookX, lookY, smoothing, dt) {
  const k = smoothingFor(smoothing, dt);
  // Positive camera pitch looks up, so looking down the screen is negative pitch
  state.gaze.yawDeg += (lookX * CONFIG.EYE_LOOK_MAX_YAW_DEG - state.gaze.yawDeg) * k;
  state.gaze.pitchDeg += (-lookY * CONFIG.EYE_LOOK_MAX_PITCH_DEG - state.gaze.pitchDeg) * k;
}

/**
 * Remove the center deadzone without a jump at its edge, then clamp to [-1, 1].
 */
function applyDeadzone(v) {
  const past = Math.max(0, Math.abs(v) - CONFIG.EYE_LOOK_DEADZONE);
  return Math.sign(v) * Math.min(1, past / (1 - CONFIG.EYE_LOOK_DEADZONE));
}

/**
 * Sample dark-pupil / eye-region centroid in local webcam frame without external libraries.
 */
function updateEyeTracking(dt) {
  if (!state.gaze.enabled) {
    easeGaze(
      state.gaze.mouseYawNorm * CONFIG.MOUSE_LOOK_FRACTION,
      state.gaze.mousePitchNorm * CONFIG.MOUSE_LOOK_FRACTION,
      CONFIG.MOUSE_LOOK_SMOOTHING,
      dt
    );
    return;
  }
  if (state.gaze.purpose === "body") {
    updateBodyTracking(dt);
    easeGaze(state.body.steer * CONFIG.BODY.VIEW_TURN, 0, CONFIG.EYE_LOOK_SMOOTHING, dt);
    return;
  }

  const { video, trackCtx } = state.gaze;
  if (!video || !trackCtx || video.readyState < 2) {
    return;
  }

  const w = CONFIG.EYE_TRACK_WIDTH;
  const h = CONFIG.EYE_TRACK_HEIGHT;
  trackCtx.drawImage(video, 0, 0, w, h);
  const frame = trackCtx.getImageData(0, 0, w, h).data;

  // Analyze upper-center region where face/eyes naturally sit
  const x0 = Math.floor(w * 0.2);
  const x1 = Math.floor(w * 0.8);
  const y0 = Math.floor(h * 0.15);
  const y1 = Math.floor(h * 0.65);

  let weightSum = 0;
  let sumX = 0;
  let sumY = 0;

  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const idx = (y * w + x) * 4;
      const lum = frame[idx] * 0.299 + frame[idx + 1] * 0.587 + frame[idx + 2] * 0.114;
      // Weight darker pixels (eyes/pupils/brows) more heavily
      const weight = Math.max(0, 145 - lum);
      if (weight > 15) {
        const sq = weight * weight;
        weightSum += sq;
        sumX += (1 - x / w) * sq; // Mirror horizontally like a selfie preview
        sumY += (y / h) * sq;
      }
    }
  }

  if (weightSum <= 0) {
    return;
  }

  const cx = sumX / weightSum;
  const cy = sumY / weightSum;
  state.gaze.rawX = cx;
  state.gaze.rawY = cy;

  if (!state.gaze.calibrated) {
    accumulateCalibration(cx, cy, dt);
    easeGaze(0, 0, CONFIG.EYE_LOOK_SMOOTHING, dt);
    return;
  }

  easeGaze(
    applyDeadzone((cx - state.gaze.calX) * CONFIG.EYE_GAIN_X),
    applyDeadzone((cy - state.gaze.calY) * CONFIG.EYE_GAIN_Y),
    CONFIG.EYE_LOOK_SMOOTHING,
    dt
  );
}

function recalibrateEyeLook() {
  if (!state.gaze.enabled) {
    return;
  }
  beginCalibration();
  updateEyeLookStatus();
  state.floatingText = { text: state.gaze.purpose === "body" ? "Sit still…" : "Look straight ahead…", timer: CONFIG.EYE_CALIBRATION_SEC, color: "#6ee7b7" };
}

/**
 * Turn eye look on/off without releasing an already granted camera.
 */
function toggleEyeLook() {
  if (!state.gaze.stream) {
    return;
  }
  state.gaze.enabled = !state.gaze.enabled;
  if (state.gaze.enabled) {
    recalibrateEyeLook();
  } else {
    resetBodyTracker();
  }
  updateEyeLookStatus();
}

/**
 * Privacy modes (e.g. Firefox resistFingerprinting) scramble canvas reads, which would turn
 * gaze tracking into noise. Draw a known color and check it reads back.
 */
function canReadCanvasPixels() {
  const probe = document.createElement("canvas");
  probe.width = 8;
  probe.height = 8;
  const probeCtx = probe.getContext("2d", { willReadFrequently: true });
  probeCtx.fillStyle = "rgb(40, 120, 200)";
  probeCtx.fillRect(0, 0, 8, 8);
  const data = probeCtx.getImageData(0, 0, 8, 8).data;
  const expected = [40, 120, 200, 255];
  return data.every((value, i) => Math.abs(value - expected[i % 4]) <= 4);
}

function showCameraFeedback(text) {
  dom.cameraFeedback.textContent = text;
  dom.cameraFeedback.classList.remove("hidden");
}

/**
 * Request local webcam permission safely for eye-look setup.
 */
async function handleEnableCamera() {
  dom.cameraFeedback.classList.add("hidden");

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    state.gaze.enabled = false;
    showCameraFeedback("Camera needs https:// or localhost, or is not supported here. Choose Controls and play without the camera.");
    return;
  }

  if (!canReadCanvasPixels()) {
    showCameraFeedback("This browser's anti-fingerprinting protection hides camera pixels, so camera features cannot work. Allow canvas access for this page (icon in the address bar) and try again, or play without the camera.");
    return;
  }

  stopEyeTracking();
  dom.enableCameraBtn.disabled = true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
    if (state.mode !== "start") {
      // Player chose to drive without the camera while the permission prompt was open
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    setupEyeTrackingStream(stream);
    showCameraFeedback(state.gaze.purpose === "body"
      ? "Sit up straight with your head in the white box and hold still…"
      : "Calibrating: look straight at the center of the screen…");
    await waitForCalibration();
    if (state.mode === "start") {
      startGame();
    }
  } catch (err) {
    stopEyeTracking();
    showCameraFeedback("Camera permission denied or unavailable. Choose Controls to play without it.");
  } finally {
    dom.enableCameraBtn.disabled = false;
  }
}

/**
 * Resolve once calibrated, or after a timeout (e.g. dark room) so the game always starts.
 */
function waitForCalibration() {
  const startedAt = performance.now();
  return new Promise((resolve) => {
    const check = () => {
      const timedOut = performance.now() - startedAt > CONFIG.EYE_CALIBRATION_TIMEOUT_SEC * 1000;
      if (state.gaze.calibrated || timedOut || state.mode !== "start") {
        resolve();
      } else {
        setTimeout(check, 50);
      }
    };
    check();
  });
}

function playWithoutCamera() {
  stopEyeTracking();
  startGame();
}

/**
 * Normalize angle in radians to [-PI, PI].
 */
function normalizeAngleRad(angle) {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Spawn biome-colored tire particles while driving on solid terrain.
 */
function spawnTireParticles(biome, intensity, color = biome.particle) {
  if (state.particles.length > 90 || Math.random() > intensity) {
    return;
  }
  const side = Math.random() < 0.5 ? -1 : 1;
  const z = state.jeep.z + CONFIG.RENDER.SPRAY_AHEAD_M;
  const ground = sampleSurface(z);
  if (!ground.solid) {
    return;
  }
  state.particles.push({
    x: state.jeep.x + side * (1.5 + Math.random() * 0.6),
    z,
    y: ground.y + 0.1,
    vx: side * (0.6 + Math.random() * 2.4),
    vy: 2 + Math.random() * 3.2,
    vz: state.jeep.speed * (0.82 + Math.random() * 0.14), // carried along, then falls behind
    life: 0.45 + Math.random() * 0.35,
    maxLife: 0.8,
    size: 3 + Math.random() * 5,
    color,
  });
}

/**
 * Engine pull for the current gear. The automatic always gives steady power.
 */
function getEnginePull(jeep) {
  const G = CONFIG.GEARS;
  if (state.settings.gears === "auto" || jeep.speed < 0) return 1;
  const revs = jeep.speed / G.TOP[jeep.gear - 1];
  if (revs >= 1) return 0;
  if (jeep.gear > 1 && revs < G.LUG_BELOW) return G.LUG_PULL + (1 - G.LUG_PULL) * (revs / G.LUG_BELOW) * 0.8;
  return revs > G.POWER_FROM ? G.POWER_PULL : 1;
}

function updateAutoGear(jeep) {
  if (state.settings.gears === "manual") return;
  const { TOP } = CONFIG.GEARS;
  const index = TOP.findIndex((top) => jeep.speed < top * 0.92);
  jeep.gear = index < 0 ? TOP.length : index + 1;
}

function shiftGear(step) {
  if (state.mode !== "playing" || state.settings.gears !== "manual") return;
  state.jeep.gear = Math.max(1, Math.min(CONFIG.GEARS.TOP.length, state.jeep.gear + step));
}

function getGearLabel() {
  const jeep = state.jeep;
  const letter = state.settings.gears === "manual" ? "M" : "D";
  return jeep.speed < -0.3 ? "R" : `${letter}${jeep.gear}`;
}

/**
 * Steer: the heading follows the wheel, and sideways speed follows the heading as far as grip allows.
 */
function updateSteering(biome, patch, dt) {
  const jeep = state.jeep;
  const S = CONFIG.STEERING;
  const change = state.steerInput - jeep.steer;
  jeep.steer += Math.sign(change) * Math.min(Math.abs(change), S.INPUT_RATE * dt);
  if (jeep.grounded) {
    const speed = Math.abs(jeep.speed);
    const grip = (patch ? HAZARD_KINDS[patch.kind].steer : 1) * (0.6 + 0.4 * biome.grip);
    const maxYaw = S.MAX_YAW_SLOW + (S.MAX_YAW_FAST - S.MAX_YAW_SLOW) * Math.min(1, speed / CONFIG.MAX_FORWARD_SPEED);
    jeep.yaw += (jeep.steer * maxYaw - jeep.yaw) * Math.min(1, S.YAW_RESPONSE * grip * Math.min(1, speed / 4) * dt);
    const tires = patch && patch.kind === "ice" ? S.ICE_GRIP : S.TIRE_GRIP * grip;
    jeep.vx += (jeep.speed * Math.sin(jeep.yaw) - jeep.vx) * Math.min(1, tires * dt);
  }
  if (!jeep.stuck) {
    jeep.x += (jeep.vx + getWind()) * dt;
  }

  // Roadside bank, narrowing to the posts and ropes at gaps and bridges
  let limit = S.BANK_X;
  for (const hole of track.holes) {
    const away = Math.max(hole.startM - jeep.z, jeep.z - hole.endM, 0);
    limit = Math.min(limit, S.RAIL_X + (S.BANK_X - S.RAIL_X) * Math.min(1, away / S.FUNNEL_M));
  }
  jeep.bankCooldown = Math.max(0, jeep.bankCooldown - dt);
  if (Math.abs(jeep.x) > limit) {
    const side = Math.sign(jeep.x);
    const push = Math.max(0, jeep.vx * side);
    jeep.x = side * limit;
    jeep.vx = -side * push * 0.3;
    if (push > 1.5 && jeep.bankCooldown === 0) {
      jeep.bankCooldown = CONFIG.HEALTH.BANK_COOLDOWN_SEC;
      jeep.speed *= 0.86;
      damageJeep(push * CONFIG.HEALTH.BANK_DAMAGE, "SCRAPE");
    }
  }
}

/**
 * Advance jeep physics, loose-bridge tension/collapse, pickups, fuel, and win/loss checks.
 */
function updateSimulation(dt) {
  if (state.mode !== "playing") {
    return;
  }

  const jeep = state.jeep;
  const biome = getBiomeAt(jeep.z);
  if (!state.training) {
    updateLevel(dt);
  }
  streamEndless();
  updateHazards(dt);
  const patch = getPatchUnder(jeep);
  updateStuck(patch, dt);
  updateSteering(biome, patch, dt);
  if (state.mode !== "playing") {
    return; // a crash ended the run
  }
  updateAutoGear(jeep);
  state.hitFlash = Math.max(0, state.hitFlash - dt * 1.8);
  spawnSmoke(dt);
  const halfWheelbase = CONFIG.WHEELBASE_M * 0.5;
  const frontSample = sampleSurface(jeep.z + halfWheelbase);
  const rearSample = sampleSurface(jeep.z - halfWheelbase);
  const centerSample = sampleSurface(jeep.z);

  // Update loose bridge sag/sway & collapse checks
  const prevBridgeId = jeep.onBridgeId;
  const activeBridge = centerSample.bridge || (jeep.z >= (frontSample.bridge ? frontSample.bridge.startM : Infinity) ? frontSample.bridge : null);
  jeep.onBridgeId = activeBridge && !activeBridge.collapsed ? activeBridge.id : null;

  for (const bridge of state.bridges) {
    if (bridge.collapsed) {
      bridge.collapseAnim = Math.min(1, bridge.collapseAnim + dt * 2.4);
      continue;
    }
    const onThisBridge = activeBridge && activeBridge.id === bridge.id && jeep.grounded;
    if (onThisBridge) {
      if (prevBridgeId !== bridge.id) {
        bridge.lowSpeedTime = 0;
      }
      bridge.sag += (CONFIG.BRIDGE.MAX_SAG_M - bridge.sag) * Math.min(1, dt * 3.8);
      bridge.swayPhase += dt * CONFIG.BRIDGE.SWAY_FREQ;

      // Loose tension check: stalling or braking below safe speed collapses the bridge
      if (jeep.speed < CONFIG.BRIDGE.MIN_SAFE_SPEED) {
        bridge.lowSpeedTime += dt;
        if (bridge.lowSpeedTime >= CONFIG.BRIDGE.STALL_GRACE_SEC) {
          bridge.collapsed = true;
          jeep.grounded = false;
          jeep.vy = Math.min(jeep.vy, CONFIG.BRIDGE.COLLAPSE_DROP_VY);
          state.floatingText = { text: "BRIDGE COLLAPSED!", timer: 1.5, color: "#f87171" };
        }
      } else {
        bridge.lowSpeedTime = Math.max(0, bridge.lowSpeedTime - dt * 0.8);
      }
    } else {
      bridge.sag += (0 - bridge.sag) * Math.min(1, dt * 3.0);
      bridge.lowSpeedTime = Math.max(0, bridge.lowSpeedTime - dt);
    }
  }

  const hasSupport = centerSample.solid || (frontSample.solid && rearSample.solid);
  const supportY = centerSample.solid
    ? centerSample.y
    : (frontSample.solid && rearSample.solid ? (frontSample.y + rearSample.y) * 0.5 : centerSample.y);

  // Ground contact: wheels stay down until the ground drops away faster than free-fall,
  // and an airborne jeep lands unless it meets a far cliff wall below the lip.
  const onIntactBridge = !!(activeBridge && !activeBridge.collapsed);
  const surfaceVy = getSurfaceSlope(jeep.z) * jeep.speed;
  if (jeep.grounded) {
    const groundFallsAway = !onIntactBridge
      && jeep.speed > CONFIG.LAUNCH_MIN_SPEED
      && surfaceVy < jeep.vy - CONFIG.GRAVITY * CONFIG.LAUNCH_GRAVITY_MARGIN * dt;
    if (!hasSupport || groundFallsAway) {
      jeep.grounded = false;
      jeep.vy = Math.min(jeep.vy, CONFIG.MAX_LAUNCH_VY);
    }
  } else if (hasSupport && jeep.y <= supportY + (onIntactBridge && jeep.vy <= 0 ? 0.3 : 0)) {
    const hitCliff = supportY - jeep.y > CONFIG.CLIFF_STEP_M && !sampleSurface(jeep.prevZ).solid;
    if (hitCliff) {
      jeep.z = jeep.prevZ;
      if (jeep.speed > 4) damageJeep(CONFIG.HEALTH.CLIFF_DAMAGE, "CLIFF");
      if (state.mode !== "playing") return;
      jeep.speed = 0;
      jeep.suspensionVel -= 3;
    } else {
      const impactVy = jeep.vy - surfaceVy;
      jeep.grounded = true;
      if (impactVy < -5) {
        jeep.suspensionVel += impactVy * 0.35;
      }
      if (impactVy < -CONFIG.HEALTH.HARD_LANDING_VY) {
        damageJeep(Math.min(CONFIG.HEALTH.MAX_LANDING_DAMAGE, (-impactVy - CONFIG.HEALTH.HARD_LANDING_VY) * CONFIG.HEALTH.LANDING_DAMAGE), "HARD LANDING");
        if (state.mode !== "playing") return;
      }
    }
  }
  if (jeep.grounded) {
    jeep.y = supportY;
    jeep.vy = surfaceVy;
  }

  // Throttle, braking, biome drag, and loose-bridge speed penalty
  const onLooseBridge = !!(activeBridge && !activeBridge.collapsed && jeep.grounded);
  const patchTraction = patch && !patch.escaped ? HAZARD_KINDS[patch.kind].traction : 1;
  const traction = biome.grip * patchTraction * (onLooseBridge ? CONFIG.BRIDGE.TRACTION_MULT : 1.0);
  const patchDrag = patch && !patch.escaped ? HAZARD_KINDS[patch.kind].drag * (patch.sticky ? 3 : 1) : 0;
  const offroadDrag = !onLooseBridge && Math.abs(jeep.x) > CONFIG.STEERING.ROAD_EDGE_M ? CONFIG.STEERING.OFFROAD_DRAG : 0;
  const extraDrag = biome.drag + (onLooseBridge ? CONFIG.BRIDGE.LOOSE_DRAG : 0) + patchDrag + offroadDrag;

  if (jeep.grounded) {
    const frontY = frontSample.solid ? frontSample.y : supportY;
    const rearY = rearSample.solid ? rearSample.y : supportY;
    const groundSlope = Math.atan2(frontY - rearY, CONFIG.WHEELBASE_M);

    if (state.keys.forward) {
      if (jeep.speed < -CONFIG.BACKFLIP.REVERSE_SPEED) {
        jeep.tippingBack = true; // drive slammed on while rolling back fast
      }
      jeep.speed += CONFIG.ENGINE_ACCEL * traction * getEnginePull(jeep) * dt;
    } else if (state.keys.backward) {
      if (jeep.speed > 0.4) {
        jeep.speed -= CONFIG.BRAKE_DECEL * traction * dt;
      } else {
        jeep.speed -= CONFIG.REVERSE_ACCEL * traction * dt;
      }
    } else if (jeep.speed < 0) {
      jeep.speed = Math.min(0, jeep.speed + CONFIG.BACKFLIP.COAST_DECEL * dt);
    }
    const gearTop = CONFIG.GEARS.TOP[jeep.gear - 1];
    if (state.settings.gears === "manual" && jeep.speed > gearTop) {
      jeep.speed = Math.max(gearTop, jeep.speed - CONFIG.GEARS.OVERREV_DECEL * dt); // engine braking
    }

    // Slope gravity & rolling drag
    jeep.speed -= Math.sin(groundSlope) * CONFIG.GRAVITY * CONFIG.SLOPE_GRAVITY_FACTOR * dt;
    jeep.speed -= jeep.speed * extraDrag * dt;
    jeep.speed = Math.max(-CONFIG.MAX_REVERSE_SPEED, Math.min(CONFIG.MAX_FORWARD_SPEED * getDamageSpeedFactor(), jeep.speed));
    if (jeep.stuck) {
      jeep.speed = 0;
    }

    // Align chassis pitch to slope via spring-damper
    const pitchError = normalizeAngleRad(groundSlope - jeep.pitch);
    const leanBack = (-pitchError * 180) / Math.PI;
    if (leanBack > CONFIG.BACKFLIP.LEAN_DEG) {
      jeep.tippingBack = true;
    }
    const tipping = jeep.tippingBack || Math.abs(pitchError) > (CONFIG.TIP_OVER_ANGLE_DEG * Math.PI) / 180;
    const pitchAccel = jeep.tippingBack
      ? CONFIG.TIP_OVER_ACCEL
      : tipping
      ? -Math.sign(pitchError) * CONFIG.TIP_OVER_ACCEL
      : pitchError * CONFIG.GROUND_PITCH_SPRING - jeep.pitchVel * CONFIG.GROUND_PITCH_DAMPING;
    jeep.pitchVel += pitchAccel * dt;
    jeep.pitch = normalizeAngleRad(jeep.pitch + jeep.pitchVel * dt);

    // Roll: bridge sway, or cornering lean plus the sideways slope of the ground
    const sideSlope = onLooseBridge || Math.abs(jeep.x) < 4 ? 0
      : Math.atan2(terrainHeight(jeep.x + 0.9, jeep.z) - terrainHeight(jeep.x - 0.9, jeep.z), 1.8);
    const cornering = -jeep.steer * CONFIG.STEERING.CORNER_ROLL * Math.min(1, Math.abs(jeep.speed) / 20);
    const targetRoll = onLooseBridge
      ? Math.sin(activeBridge.swayPhase) * CONFIG.BRIDGE.SWAY_AMP_RAD
      : cornering - sideSlope;
    jeep.roll += (targetRoll - jeep.roll) * Math.min(1, dt * 8);

    if (Math.abs(jeep.speed) > 4) {
      spawnTireParticles(biome, Math.min(0.85, Math.abs(jeep.speed) / 28));
    }
  } else {
    // Airborne physics & air pitch controls (Left/A tilts forward/nose down)
    jeep.vy -= CONFIG.GRAVITY * dt;
    if (state.keys.backward) {
      jeep.pitchVel -= CONFIG.AIR_PITCH_FORWARD * dt;
    }
    if (state.keys.forward) {
      jeep.pitchVel += CONFIG.AIR_PITCH_BACK * dt;
    }
    if (!centerSample.solid && jeep.y < centerSample.chasmBaseY - CONFIG.CLIFF_STEP_M) {
      jeep.pitchVel -= CONFIG.PIT_NOSE_DIVE_ACCEL * dt;
    }
    jeep.pitchVel *= Math.max(0, 1 - 1.2 * dt);
    jeep.pitch = normalizeAngleRad(jeep.pitch + jeep.pitchVel * dt);
    jeep.roll *= Math.max(0, 1 - 3 * dt);
  }

  // Integrate position
  jeep.prevZ = jeep.z;
  jeep.z += jeep.speed * Math.cos(jeep.yaw) * dt;
  if (jeep.z < CONFIG.MIN_Z) {
    jeep.z = CONFIG.MIN_Z;
    jeep.speed = 0;
  }
  if (!jeep.grounded) {
    jeep.y += jeep.vy * dt;
  }

  // Suspension bounce spring
  jeep.suspensionVel += (-jeep.suspensionOffset * 42 - jeep.suspensionVel * 9) * dt;
  jeep.suspensionOffset += jeep.suspensionVel * dt;

  // Fuel consumption
  const activeThrottle = state.keys.forward || state.keys.backward ? 1 : 0;
  const speedRatio = Math.min(1, Math.abs(jeep.speed) / 15);
  const drainRate = (CONFIG.FUEL_DRAIN_BASE * speedRatio + CONFIG.FUEL_DRAIN_THROTTLE * activeThrottle) * biome.fuelMult * getFuelLevelMultiplier();
  state.fuel = Math.max(0, state.fuel - drainRate * dt);

  // Max forward distance & pickups
  if (jeep.z > jeep.maxZ) {
    jeep.maxZ = Math.min(track.lengthM, jeep.z);
  }

  for (const canister of state.canisters) {
    if (!canister.collected && Math.abs(jeep.z - canister.z) < CONFIG.CANISTER_PICKUP_RADIUS_M && Math.abs(jeep.x - canister.x) < 2 && Math.abs(jeep.y - canister.y) < 3.4) {
      canister.collected = true;
      if (canister.kind === "repair") {
        state.health = Math.min(CONFIG.HEALTH.MAX, state.health + CONFIG.HEALTH.REPAIR);
        state.floatingText = { text: "+BODY REPAIR", timer: 1.3, color: "#7dd3fc" };
        continue;
      }
      state.canistersCollected += 1;
      state.fuel = Math.min(100, state.fuel + CONFIG.FUEL_CANISTER_RESTORE);
      state.floatingText = { text: "+50  +FUEL!", timer: 1.3, color: "#4ade80" };
    }
  }

  state.score = Math.floor(jeep.maxZ) * CONFIG.SCORE_PER_METER + state.canistersCollected * CONFIG.SCORE_PER_CANISTER;

  // Update particles, wind streaks & floating feedback
  const absSpeed = Math.abs(jeep.speed);
  if (absSpeed > 5 && state.windStreaks.length < CONFIG.RENDER.WIND_STREAK_COUNT) {
    const spawnChance = Math.min(0.95, absSpeed / 22);
    if (Math.random() < spawnChance) {
      const angle = Math.random() * Math.PI * 2;
      state.windStreaks.push({
        angle,
        dist: 0.14 + Math.random() * 0.18,
        speed: 0.75 + (absSpeed / CONFIG.MAX_FORWARD_SPEED) * 1.65,
        len: 0.04 + Math.random() * 0.09,
        alpha: 0.14 + Math.random() * 0.28,
      });
    }
  }
  for (let i = state.windStreaks.length - 1; i >= 0; i--) {
    const ws = state.windStreaks[i];
    ws.dist += ws.speed * dt * (0.6 + absSpeed / 20);
    if (ws.dist > 1.25) {
      state.windStreaks.splice(i, 1);
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.vy -= 9 * dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
    }
  }
  if (state.floatingText) {
    state.floatingText.timer -= dt;
    if (state.floatingText.timer <= 0) {
      state.floatingText = null;
    }
  }

  // Immediate Win / Loss checks (single continuous attempt, no lives)
  const tiltDeg = (Math.max(Math.abs(jeep.pitch), Math.abs(jeep.roll)) * 180) / Math.PI;
  if (tiltDeg >= CONFIG.FLIP_ANGLE_DEG) {
    finishRun(false, "Jeep Flipped");
    return;
  }
  if (state.fuel <= 0) {
    finishRun(false, "Out of Fuel");
    return;
  }
  if (jeep.y < centerSample.chasmBaseY - CONFIG.PIT_KILL_DEPTH) {
    const collapsedHere = centerSample.bridge && centerSample.bridge.collapsed;
    finishRun(false, collapsedHere ? "Bridge Collapsed" : "Fell Into a Gap");
    return;
  }
  if (jeep.z >= track.lengthM) {
    finishRun(true, "Goal Flag Reached!");
  }
}

/**
 * Transform a world point into camera space (x right, y up, z forward).
 */
function toCameraSpace(wx, wy, wz, cam) {
  const dy = wy - cam.y;
  const dz = wz - cam.z;
  const cosYaw = Math.cos(cam.yaw);
  const sinYaw = Math.sin(cam.yaw);
  const cosP = Math.cos(cam.pitch);
  const sinP = Math.sin(cam.pitch);
  const dx = wx - cam.x;
  const forward = dx * sinYaw + dz * cosYaw;
  return {
    x: dx * cosYaw - dz * sinYaw,
    y: dy * cosP - forward * sinP,
    z: dy * sinP + forward * cosP,
  };
}

function getFocalLength(w, h) {
  return Math.min(w, h) * CONFIG.RENDER.FOV_SCALE;
}

function cameraToScreen(c, w, h) {
  const scale = getFocalLength(w, h) / c.z;
  return {
    x: w * 0.5 + c.x * scale,
    y: h * CONFIG.RENDER.HORIZON_FRACTION - c.y * scale,
    depth: c.z,
    scale,
  };
}

/**
 * Project a 3D world point into 2D screen coords, or null when behind the near plane.
 */
function projectPoint(wx, wy, wz, cam, w, h) {
  const c = toCameraSpace(wx, wy, wz, cam);
  return c.z <= CONFIG.RENDER.NEAR_PLANE_M ? null : cameraToScreen(c, w, h);
}

/**
 * Fill a world-space polygon (array of [x, y, z]), clipped against the near plane.
 */
function fillWorldPoly(points, color, cam, w, h) {
  const near = CONFIG.RENDER.NEAR_PLANE_M;
  const verts = points.map((p) => toCameraSpace(p[0], p[1], p[2], cam));
  const clipped = [];
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    if (a.z >= near) {
      clipped.push(a);
    }
    if (a.z >= near !== b.z >= near) {
      const t = (near - a.z) / (b.z - a.z);
      clipped.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: near });
    }
  }
  if (clipped.length < 3) {
    return;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  clipped.forEach((c, i) => {
    const s = cameraToScreen(c, w, h);
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  });
  ctx.closePath();
  ctx.fill();
}

/**
 * Fill a ground-aligned strip between two x positions and two z positions.
 */
function fillStrip(x0, x1, zNear, yNear, zFar, yFar, color, cam, w, h) {
  fillWorldPoly([[x0, yNear, zNear], [x1, yNear, zNear], [x1, yFar, zFar], [x0, yFar, zFar]], color, cam, w, h);
}

const rgbCache = new Map();

function hexToRgb(hex) {
  let rgb = rgbCache.get(hex);
  if (!rgb) {
    rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    rgbCache.set(hex, rgb);
  }
  return rgb;
}

function mixRgb(a, b, t) {
  return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
}

function shadeRgb(a, k) {
  return a.map((v) => Math.max(0, Math.min(255, v * k)));
}

function toCss(rgb, alpha = 1) {
  return `rgba(${rgb.map(Math.round).join(", ")}, ${alpha})`;
}

/**
 * Sky colors at z, cross-faded around biome boundaries.
 */
function getSkyColors(z) {
  const biome = getBiomeAt(z);
  const next = track.biome ? null : BIOME_LIST[(BIOME_LIST.indexOf(biome) + 1) % (track.endless ? BIOME_LIST.length : 99)];
  const t = next ? smoothstep01((z - getBiomeEnd(z)) / CONFIG.RENDER.SKY_BLEND_M + 1) : 0;
  const blend = (key) => (t > 0 ? mixRgb(hexToRgb(biome[key]), hexToRgb(next[key]), t) : hexToRgb(biome[key]));
  return { top: blend("skyTop"), horizon: blend("skyHorizon") };
}

function getFogAmount(distance) {
  const d = Math.max(0, distance) / CONFIG.RENDER.VIEW_DISTANCE_M;
  return CONFIG.RENDER.FOG_MAX * (1 - Math.exp(-CONFIG.RENDER.FOG_DENSITY * d * d * 2));
}

/**
 * Deterministic pseudo-random helper in [0, 1) for procedural terrain props/textures.
 */
function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Draw layered sky, drifting clouds, sun rays, and dual parallax mountains.
 */
function renderSkyAndMountains(w, h, horizonY, cam, sky) {
  const skyGrad = ctx.createLinearGradient(0, -h * 0.35, 0, Math.max(120, horizonY));
  skyGrad.addColorStop(0, toCss(sky.top));
  skyGrad.addColorStop(0.58, "#385578");
  skyGrad.addColorStop(1, toCss(sky.horizon));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-w * 0.35, -h * 0.55, w * 1.7, h * 2.1);

  // Sun disc, warm corona, and atmospheric glow
  const sunX = w * 0.72 - Math.sin(cam.yaw) * w * 0.55;
  const sunY = horizonY - h * 0.22;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, h * 0.3);
  sunGlow.addColorStop(0, "rgba(255, 250, 220, 0.98)");
  sunGlow.addColorStop(0.18, "rgba(255, 225, 165, 0.55)");
  sunGlow.addColorStop(0.5, "rgba(255, 195, 125, 0.16)");
  sunGlow.addColorStop(1, "rgba(255, 195, 125, 0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, h * 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Drifting sky clouds
  const cloudShift = -Math.sin(cam.yaw) * w * 0.35 + state.elapsedTime * 6;
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  for (let i = 0; i < 6; i++) {
    const cx = (((i * 290 + cloudShift) % (w * 1.4)) + w * 1.4) % (w * 1.4) - w * 0.2;
    const cy = horizonY - h * (0.18 + (i % 3) * 0.08);
    const cw = 90 + (i % 3) * 45;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, 16 + (i % 2) * 8, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.35, cy - 6, cw * 0.55, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far hazy mountain range
  const parallaxFar = -Math.sin(cam.yaw) * w * 0.25;
  ctx.fillStyle = "rgba(42, 52, 72, 0.55)";
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, horizonY + 8);
  for (let i = -5; i <= 14; i++) {
    const mx = parallaxFar + i * (w * 0.12);
    const mh = 32 + hash01(i + 10) * 62;
    ctx.lineTo(mx, horizonY - mh);
  }
  ctx.lineTo(w * 1.35, horizonY + 8);
  ctx.closePath();
  ctx.fill();

  // Mid mountain ridge
  const parallaxMid = -Math.sin(cam.yaw) * w * 0.42;
  ctx.fillStyle = "rgba(32, 38, 52, 0.72)";
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, horizonY + 10);
  for (let i = -7; i <= 16; i++) {
    const mx = parallaxMid + i * (w * 0.1);
    const mh = 18 + hash01(i + 40) * 38;
    ctx.lineTo(mx, horizonY - mh);
  }
  ctx.lineTo(w * 1.35, horizonY + 10);
  ctx.closePath();
  ctx.fill();

  // Hazy distance below the horizon, with a soft fog bank hugging the mountains
  ctx.fillStyle = toCss(shadeRgb(sky.horizon, 0.82));
  ctx.fillRect(-w * 0.35, horizonY + 6, w * 1.7, h * 2.6);
  const bank = ctx.createLinearGradient(0, horizonY - h * 0.09, 0, horizonY + 8);
  bank.addColorStop(0, toCss(sky.horizon, 0));
  bank.addColorStop(1, toCss(shadeRgb(sky.horizon, 0.9), 0.85));
  ctx.fillStyle = bank;
  ctx.fillRect(-w * 0.35, horizonY - h * 0.09, w * 1.7, h * 0.09 + 8);
}

/**
 * Draw deterministic biome props along left/right road shoulders for depth & speed cues.
 */
function renderRoadsideProp(z, y, biome, cam, w, h, side) {
  const offsetX = side * (CONFIG.RENDER.ROAD_HALF_WIDTH_M * (1.35 + hash01(z + side * 7) * 1.4));
  const base = projectPoint(offsetX, y - 0.2, z, cam, w, h);
  if (!base) {
    return;
  }
  const s = base.scale;
  if (biome.id === "sand") {
    if (hash01(z * 1.3 + side) > 0.48) {
      ctx.fillStyle = "#4d7c43";
      ctx.fillRect(base.x - s * 0.18, base.y - s * 1.6, s * 0.36, s * 1.6);
      ctx.fillRect(base.x - s * 0.52, base.y - s * 1.15, s * 0.36, s * 0.24);
      ctx.fillRect(base.x - s * 0.52, base.y - s * 1.4, s * 0.2, s * 0.4);
    } else {
      ctx.fillStyle = "#9c7440";
      ctx.beginPath();
      ctx.ellipse(base.x, base.y - s * 0.25, s * 0.65, s * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome.id === "snow") {
    ctx.fillStyle = "#3f2e21";
    ctx.fillRect(base.x - s * 0.12, base.y - s * 0.6, s * 0.24, s * 0.6);
    ctx.fillStyle = "#2b4d3e";
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - s * 2.5);
    ctx.lineTo(base.x - s * 0.75, base.y - s * 0.55);
    ctx.lineTo(base.x + s * 0.75, base.y - s * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f0f9ff";
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - s * 2.5);
    ctx.lineTo(base.x - s * 0.38, base.y - s * 1.45);
    ctx.lineTo(base.x + s * 0.38, base.y - s * 1.45);
    ctx.closePath();
    ctx.fill();
  } else if (biome.id === "mud") {
    ctx.fillStyle = "#3d2817";
    ctx.fillRect(base.x - s * 0.2, base.y - s * 1.1, s * 0.4, s * 1.1);
    ctx.fillStyle = "#4d5e34";
    ctx.beginPath();
    ctx.arc(base.x, base.y - s * 0.1, s * 0.45, Math.PI, 0);
    ctx.fill();
  } else {
    ctx.fillStyle = "#5c646b";
    ctx.beginPath();
    ctx.moveTo(base.x - s * 0.6, base.y);
    ctx.lineTo(base.x - s * 0.1, base.y - s * 2.1);
    ctx.lineTo(base.x + s * 0.65, base.y);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * Draw speed-reactive airflow streaks ("gassing of the wind") and peripheral edge-out focusing.
 */
function renderSpeedEffects(w, h) {
  const jeep = state.jeep;
  const speedRatio = state.mode === "playing"
    ? Math.min(1, Math.max(0, Math.abs(jeep.speed) / CONFIG.MAX_FORWARD_SPEED))
    : 0;

  if (speedRatio <= 0.04) {
    return;
  }

  const cx = w * 0.5;
  const cy = h * 0.48;
  const maxR = Math.hypot(w * 0.6, h * 0.6);

  ctx.save();
  for (const ws of state.windStreaks) {
    const r0 = ws.dist * maxR;
    const r1 = (ws.dist + ws.len * (0.5 + speedRatio * 1.4)) * maxR;
    const cosA = Math.cos(ws.angle);
    const sinA = Math.sin(ws.angle);

    ctx.strokeStyle = `rgba(235, 246, 255, ${(ws.alpha * speedRatio).toFixed(3)})`;
    ctx.lineWidth = 1.2 + speedRatio * 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + cosA * r0, cy + sinA * r0);
    ctx.lineTo(cx + cosA * r1, cy + sinA * r1);
    ctx.stroke();
  }

  // Edge-out focusing: peripheral speed vignette & soft outer-edge focus framing
  const edgeAlpha = (0.18 + speedRatio * CONFIG.RENDER.EDGE_FOCUS_MAX_ALPHA).toFixed(3);
  const focusGrad = ctx.createRadialGradient(cx, cy, Math.min(w, h) * (0.34 - speedRatio * 0.08), cx, cy, maxR * 0.95);
  focusGrad.addColorStop(0, "rgba(8, 12, 20, 0)");
  focusGrad.addColorStop(0.62, `rgba(8, 12, 20, ${(Number(edgeAlpha) * 0.35).toFixed(3)})`);
  focusGrad.addColorStop(1, `rgba(6, 10, 18, ${edgeAlpha})`);
  ctx.fillStyle = focusGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Draw terrain, holes, bridges, and objects strictly back-to-front so hills hide what is behind them.
 */
function renderWorld(w, h, cam, sky) {
  const maxZ = cam.z + CONFIG.RENDER.VIEW_DISTANCE_M;
  for (let i = track.cuts.length - 2; i >= 0; i--) {
    const zNear = track.cuts[i];
    const zFar = track.cuts[i + 1];
    if (zNear > maxZ) {
      continue;
    }
    if (zFar < cam.z) {
      break;
    }

    const mid = (zNear + zFar) * 0.5;
    const hole = track.holes.find((item) => mid > item.startM && mid < item.endM);
    const fog = getFogAmount(zNear - cam.z);
    if (!hole) {
      const holeBehind = track.holes.find((item) => item.endM === zNear);
      const holeAhead = track.holes.find((item) => item.startM === zFar);
      renderGroundStrip(zNear, zFar, fog, w, h, cam, sky);
      if (holeBehind) {
        renderCliffWall(zNear, fog, w, h, cam, sky);
      }
      if (holeAhead) {
        renderHazardMarkers(holeAhead, w, h, cam);
      }
    } else if (hole.isBridge) {
      renderBridgeStrip(getBridgeAt(mid), zNear, zFar, w, h, cam);
    }

    for (const hazard of state.hazards) {
      if (hazard.shown && !hazard.hit && hazard.z >= zNear && hazard.z < zFar) {
        renderHazard(hazard, w, h, cam);
      }
    }
    for (const canister of state.canisters) {
      if (!canister.collected && canister.z >= zNear && canister.z < zFar) {
        renderCanister(canister, w, h, cam);
      }
    }
    if (zNear === track.lengthM) {
      renderGoalArch(w, h, cam);
    }
  }
}

/**
 * One strip of road, shoulders, tire ruts, and biome surface detail, lit by slope and faded by fog.
 */
function renderGroundStrip(zNear, zFar, fog, w, h, cam, sky) {
  const halfW = CONFIG.RENDER.ROAD_HALF_WIDTH_M;
  const outer = CONFIG.RENDER.SHOULDER_HALF_WIDTH_M;
  const biome = getBiomeAt(zNear);
  const yNear = getBaseTerrainY(zNear);
  const yFar = getBaseTerrainY(zFar);
  const index = Math.round(zNear / CONFIG.RENDER.STEP_M);

  // The sun is ahead of the jeep: downhill faces catch it, uphill faces fall into shade
  const light = 1 - Math.max(-0.2, Math.min(0.22, ((yFar - yNear) / (zFar - zNear)) * 0.5));
  const tint = (hex, k = 1) => toCss(mixRgb(shadeRgb(hexToRgb(hex), light * k), sky.horizon, fog));
  // Overlap the strip behind, following the slope, to hide anti-aliasing seams
  const zOver = zFar + 0.12;
  const yOver = yFar + ((yFar - yNear) / (zFar - zNear)) * 0.12;

  fillStrip(-outer, outer, zNear, yNear - 0.12, zOver, yOver - 0.12, tint(biome.subsurface, index % 2 ? 1 : 0.97), cam, w, h);
  fillStrip(-halfW, halfW, zNear, yNear, zOver, yOver, tint(index % 2 ? biome.stripe : biome.surface), cam, w, h);
  for (const side of [-1, 1]) {
    const x = side * halfW * 0.42;
    fillStrip(x - 0.28, x + 0.28, zNear, yNear, zOver, yOver, tint(biome.surface, 0.8), cam, w, h);
  }

  if (zNear - cam.z < CONFIG.RENDER.SURFACE_DETAIL_M) {
    renderSurfaceDetail(biome, index, zNear, zFar, yNear, yFar, w, h, cam);
  }

  // Roadside biome props, fading in from the fog
  const slot = ((index % 5) + 5) % 5;
  if (zNear % CONFIG.RENDER.STEP_M === 0 && (slot === 0 || slot === 2)) {
    ctx.globalAlpha = 1 - fog;
    renderRoadsideProp(zNear, yNear, biome, cam, w, h, slot === 0 ? -1 : 1);
    ctx.globalAlpha = 1;
  }
}

/**
 * Nearby surface texture: sand ripples, snow sparkle, wet mud puddles, rock cracks.
 */
function renderSurfaceDetail(biome, index, zNear, zFar, yNear, yFar, w, h, cam) {
  const span = zFar - zNear;
  const alpha = Math.max(0, 1 - (zNear - cam.z) / CONFIG.RENDER.SURFACE_DETAIL_M);
  for (let i = 0; i < 6; i++) {
    const seed = index * 13 + i * 5;
    const x = (hash01(seed) - 0.5) * CONFIG.RENDER.ROAD_HALF_WIDTH_M * 4.5;
    const t = hash01(seed + 2) * 0.7;
    const z = zNear + t * span;
    const y = yNear + (yFar - yNear) * t + 0.01;
    const size = 0.5 + hash01(seed + 3);
    const slope = (yFar - yNear) / span;
    const patch = (halfWidth, length, color) =>
      fillStrip(x - halfWidth, x + halfWidth, z, y, z + length, y + slope * length, color, cam, w, h);

    if (biome.id === "sand") {
      patch(size * 1.3, 0.09, `rgba(120, 80, 30, ${(alpha * 0.3).toFixed(3)})`);
    } else if (biome.id === "snow") {
      const twinkle = 0.5 + 0.5 * Math.sin(state.elapsedTime * 5 + seed);
      patch(0.05, 0.14, `rgba(255, 255, 255, ${(alpha * twinkle).toFixed(3)})`);
    } else if (biome.id === "mud" && i < 3) {
      patch(size * 0.75, 0.5, `rgba(24, 14, 6, ${(alpha * 0.5).toFixed(3)})`);
      patch(size * 0.45, 0.12, `rgba(190, 200, 205, ${(alpha * 0.3).toFixed(3)})`);
    } else if (biome.id === "rock") {
      patch(0.05 + size * 0.1, 0.55, `rgba(25, 30, 36, ${(alpha * 0.35).toFixed(3)})`);
    }
  }
}

/**
 * Far cliff face of a chasm: layered strata darkening into the depths.
 */
function renderCliffWall(z, fog, w, h, cam, sky) {
  const outer = CONFIG.RENDER.SHOULDER_HALF_WIDTH_M;
  const topY = getBaseTerrainY(z);
  const base = hexToRgb(getBiomeAt(z).subsurface);
  const layers = [[0, 0.78], [0.8, 0.6], [2, 0.46], [4, 0.32], [7, 0.2], [12, 0.1], [CONFIG.RENDER.CLIFF_DEPTH_M, 0]];
  for (let i = 0; i < layers.length - 1; i++) {
    const [top, shade] = layers[i];
    const bottom = layers[i + 1][0];
    fillWorldPoly(
      [[-outer, topY - top, z], [outer, topY - top, z], [outer, topY - bottom - 0.05, z], [-outer, topY - bottom - 0.05, z]],
      toCss(mixRgb(shadeRgb(base, shade), sky.horizon, fog * 0.6)),
      cam, w, h
    );
  }
}

/**
 * Striped lip marking and banded warning posts in front of a gap (red) or loose bridge (amber).
 */
function renderHazardMarkers(hole, w, h, cam) {
  const halfW = CONFIG.RENDER.ROAD_HALF_WIDTH_M;
  const z = hole.startM;
  const y = getBaseTerrainY(z);
  const yBack = getBaseTerrainY(z - 0.9);
  const color = hole.isBridge ? "#f59e0b" : "#ef4444";
  const columns = 10;
  const colW = (halfW * 2) / columns;
  for (let i = 0; i < columns; i++) {
    const x = -halfW + i * colW;
    fillStrip(x, x + colW, z - 0.9, yBack + 0.02, z, y + 0.02, i % 2 ? "#f8fafc" : color, cam, w, h);
  }
  const bands = 5;
  const bandH = 2.2 / bands;
  for (const side of [-1, 1]) {
    const x = side * halfW * 1.04;
    for (let i = 0; i < bands; i++) {
      const y0 = y + i * bandH;
      fillWorldPoly(
        [[x - 0.13, y0, z], [x + 0.13, y0, z], [x + 0.13, y0 + bandH, z], [x - 0.13, y0 + bandH, z]],
        i % 2 ? "#f8fafc" : color,
        cam, w, h
      );
    }
  }
}

/**
 * Planks, posts, and slack cables for one strip of a loose bridge (falling away once collapsed).
 */
function renderBridgeStrip(bridge, zNear, zFar, w, h, cam) {
  if (bridge.collapsed && bridge.collapseAnim >= 1) {
    return;
  }
  const halfW = CONFIG.RENDER.ROAD_HALF_WIDTH_M;
  const sway = Math.sin(bridge.swayPhase) * 0.22 * Math.min(1, bridge.sag);
  const drop = bridge.collapseAnim * bridge.collapseAnim * 18;
  const deckY = (z) => getBridgeDeckY(bridge, z) - drop;
  const x0 = -halfW + sway;
  const x1 = halfW + sway;

  for (let z = zFar - 0.5; z > zNear - 0.5; z -= 0.5) {
    const from = Math.max(zNear, z);
    const to = z + 0.42;
    const shade = 0.82 + hash01(Math.round(z * 2)) * 0.3;
    fillStrip(x0, x1, from, deckY(from), to, deckY(to), toCss(shadeRgb(hexToRgb("#8f5e32"), shade)), cam, w, h);
  }

  for (const x of [x0, x1]) {
    const footNear = projectPoint(x, deckY(zNear), zNear, cam, w, h);
    const topNear = projectPoint(x, deckY(zNear) + 1.15, zNear, cam, w, h);
    const topFar = projectPoint(x, deckY(zFar) + 1.15, zFar, cam, w, h);
    if (topNear && topFar) {
      ctx.strokeStyle = "#dfc08d";
      ctx.lineWidth = Math.max(1.5, topNear.scale * 0.055);
      ctx.beginPath();
      ctx.moveTo(topNear.x, topNear.y);
      ctx.lineTo(topFar.x, topFar.y);
      ctx.stroke();
    }
    if (topNear && footNear) {
      ctx.strokeStyle = "#5c391b";
      ctx.lineWidth = Math.max(2, topNear.scale * 0.09);
      ctx.beginPath();
      ctx.moveTo(footNear.x, footNear.y);
      ctx.lineTo(topNear.x, topNear.y);
      ctx.stroke();
    }
  }
}

/**
 * Flat patch or solid block for a terrain hazard.
 */
function renderHazard(hazard, w, h, cam) {
  const { x, z, halfW, halfL, kind } = hazard;
  const colors = { soft: "#f0cf8c", ice: "#a5e3ff", bog: "#1d1108", rock: "#5d6368", roller: "#4c5156", log: "#5b3a1e" };
  if (!HAZARD_KINDS[kind].solid) {
    fillStrip(x - halfW, x + halfW, z - halfL, getBaseTerrainY(z - halfL) + 0.05, z + halfL, getBaseTerrainY(z + halfL) + 0.05, colors[kind], cam, w, h);
    return;
  }
  const y = getBaseTerrainY(z);
  const tall = kind === "log" ? 0.6 : 1.4;
  fillWorldPoly([[x - halfW, y, z], [x + halfW, y, z], [x + halfW * 0.7, y + tall, z], [x - halfW * 0.7, y + tall, z]], colors[kind], cam, w, h);
}

/**
 * Glowing jerrycan (red) or repair kit (blue) with ground shadow.
 */
function renderCanister(canister, w, h, cam) {
  const bobY = Math.sin(state.elapsedTime * 3.5 + canister.id) * 0.22;
  const p = projectPoint(canister.x, canister.y + bobY, canister.z, cam, w, h);
  if (!p) {
    return;
  }
  const shadow = projectPoint(canister.x, canister.y - 0.85, canister.z, cam, w, h);
  const cw = Math.max(5, p.scale * 0.78);
  const ch = cw * 1.28;
  if (shadow) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(shadow.x, shadow.y, cw * 0.65, cw * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const glow = ctx.createRadialGradient(p.x, p.y, cw * 0.3, p.x, p.y, cw * 1.4);
  glow.addColorStop(0, "rgba(255, 90, 70, 0.5)");
  glow.addColorStop(1, "rgba(255, 90, 70, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, cw * 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = canister.kind === "repair" ? "#2563eb" : "#dc2626";
  ctx.fillRect(p.x - cw * 0.5, p.y - ch * 0.5, cw, ch);
  ctx.fillStyle = "#991b1b";
  ctx.fillRect(p.x + cw * 0.18, p.y - ch * 0.5, cw * 0.32, ch);
  ctx.fillStyle = "#f87171";
  ctx.fillRect(p.x - cw * 0.32, p.y - ch * 0.65, cw * 0.48, ch * 0.18);
  ctx.fillStyle = "#fef08a";
  ctx.fillRect(p.x - cw * 0.26, p.y - ch * 0.18, cw * 0.52, ch * 0.26);
}

/**
 * Checkered finish arch at COURSE_LENGTH_M.
 */
function renderGoalArch(w, h, cam) {
  const halfW = CONFIG.RENDER.ROAD_HALF_WIDTH_M;
  const z = track.lengthM;
  const y = getBaseTerrainY(z);
  const top = y + CONFIG.RENDER.GOAL_ARCH_HEIGHT_M;
  const panel = (x0, x1, y0, y1, color) =>
    fillWorldPoly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], color, cam, w, h);

  for (const side of [-1, 1]) {
    panel(side * halfW - 0.15, side * halfW + 0.15, y, top, "#f8fafc");
  }
  const columns = 12;
  const rows = 2;
  const colW = (halfW * 2) / columns;
  const rowH = 1.8 / rows;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const x = -halfW + col * colW;
      panel(x, x + colW, top - (row + 1) * rowH, top - row * rowH, (row + col) % 2 ? "#f59e0b" : "#ffffff");
    }
  }
}

/**
 * Render first-person 3D world (sky, sun, biomes, props, gaps, loose bridges, canisters, goal flag, particles)
 * and inside-the-car cockpit overlay.
 */
function renderScene() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (renderer3d) {
    renderer3d.render(getEnvironmentAt(state.jeep.z));
    ctx.clearRect(0, 0, w, h);
    renderLabels(w, h, getBiomeAt(state.jeep.z));
    return;
  }
  const jeep = state.jeep;
  const currentBiome = getBiomeAt(jeep.z);

  const gazeYawRad = (state.gaze.yawDeg * Math.PI) / 180;
  const gazePitchRad = (state.gaze.pitchDeg * Math.PI) / 180;

  const cam = {
    x: jeep.x,
    z: jeep.z,
    y: jeep.y + CONFIG.RENDER.CAMERA_HEIGHT_M + jeep.suspensionOffset * 0.45,
    yaw: gazeYawRad + jeep.yaw,
    pitch: jeep.pitch + gazePitchRad,
  };

  // Same projection as the terrain, so sky and ground always meet. Past 90 degrees the sky is upside-down.
  const inverted = Math.cos(cam.pitch) < 0;
  const skyPitch = inverted ? Math.PI - cam.pitch : cam.pitch;
  const rawHorizon = h * CONFIG.RENDER.HORIZON_FRACTION + Math.tan(skyPitch) * getFocalLength(w, h);
  const horizonY = Math.max(-h * 0.5, Math.min(h * 1.5, rawHorizon));
  const sky = getSkyColors(jeep.z);

  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.rotate(-jeep.roll);
  ctx.translate(-w * 0.5, -h * 0.5);

  ctx.save();
  if (inverted) {
    ctx.translate(w, h);
    ctx.rotate(Math.PI);
  }
  renderSkyAndMountains(w, h, horizonY, cam, sky);
  ctx.restore();

  renderWorld(w, h, cam, sky);

  // Render Tire Particles
  for (const pt of state.particles) {
    const p = projectPoint(pt.x, pt.y, pt.z, cam, w, h);
    if (!p) continue;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(2, pt.size * p.scale * 0.014), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // Wind rush + edge-out focusing before interior cabin layer
  renderSpeedEffects(w, h);

  // Inside-the-car cockpit FOV
  renderCockpit(w, h, currentBiome);
}

/**
 * Draw a single illuminated dashboard gauge dial.
 */
function drawDashDial(x, y, r, ratio, needleColor, label) {
  ctx.fillStyle = "#090f18";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const angle = Math.PI * 0.75 + Math.max(0, Math.min(1, ratio)) * Math.PI * 1.5;
  ctx.strokeStyle = needleColor;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle) * r * 0.76, y + Math.sin(angle) * r * 0.76);
  ctx.stroke();

  ctx.fillStyle = "#cbd5e1";
  ctx.font = `700 ${Math.max(9, Math.round(r * 0.28))}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + r * 0.56);
}

/**
 * Current bridge or upcoming-gap warning, or null when the road is clear.
 */
function getHazardWarning() {
  const jeep = state.jeep;
  if (jeep.stuck) {
    return { danger: true, text: "STUCK IN MUD: TAP ↑ AND ↓ IN TURN", progress: jeep.stuck.progress };
  }
  if (jeep.speed < -CONFIG.BACKFLIP.WARN_SPEED) {
    return { danger: true, text: "TOO FAST BACKWARD: LET GO, OR YOU WILL FLIP" };
  }
  if (jeep.onBridgeId) {
    const danger = jeep.speed < CONFIG.BRIDGE.MIN_SAFE_SPEED;
    return { danger, text: danger ? "⚠ BRIDGE SLACKENING — ACCELERATE NOW!" : "⚠ LOOSE BRIDGE — KEEP SPEED UP!" };
  }
  const { WARN_DISTANCE_M, SAFE_SPEED } = CONFIG.GAP_RAMP;
  const gap = track.gaps.find((g) => jeep.z <= g.startM && g.startM - jeep.z < WARN_DISTANCE_M);
  if (!gap) {
    return getTerrainWarning();
  }
  return {
    danger: jeep.speed < SAFE_SPEED,
    text: `⚠ GAP IN ${Math.ceil(gap.startM - jeep.z)} m — JUMP AT ${Math.ceil((SAFE_SPEED * 3.6) / 5) * 5}+ km/h`,
  };
}

/**
 * Nearest hazard in the jeep's path with the way around it, or a crosswind notice.
 */
function getTerrainWarning() {
  const jeep = state.jeep;
  const H = CONFIG.HAZARDS;
  let nearest = null;
  for (const h of state.hazards) {
    const ahead = h.z - jeep.z;
    if (!h.shown || h.hit || h.escaped || ahead < 0 || ahead > H.WARN_M || (nearest && nearest.z < h.z)) continue;
    const inPath = h.kind === "roller" || Math.abs(h.x - jeep.x) < h.halfW + H.JEEP_HALF_WIDTH + 0.4;
    if (inPath) nearest = h;
  }
  if (nearest) {
    const { name, solid } = HAZARD_KINDS[nearest.kind];
    if (nearest.kind === "roller") return { danger: true, text: `⚠ ${name}: WATCH ITS PATH` };
    if (nearest.sticky) return { danger: false, text: `⚠ ${name} AHEAD` };
    const left = Math.abs(nearest.x - jeep.x) > 0.3 ? nearest.x > jeep.x : nearest.x > 0;
    return { danger: solid || nearest.kind === "bog", text: `⚠ ${name} AHEAD: STEER ${left ? "◀ LEFT" : "RIGHT ▶"}` };
  }
  const wind = getWind();
  if (Math.abs(wind) > 0.6) {
    return { danger: false, text: wind > 0 ? "CROSSWIND ▶▶ STEER LEFT" : "◀◀ CROSSWIND: STEER RIGHT" };
  }
  return null;
}

/**
 * Draw full inside-the-car cockpit enclosure with gaze/suspension parallax and live gauges.
 */
function renderCockpit(w, h, currentBiome) {
  const jeep = state.jeep;
  const bobY = jeep.suspensionOffset * 20 + Math.sin(state.elapsedTime * 11) * Math.min(2.6, Math.abs(jeep.speed) * 0.12);
  const gazeShiftX = -state.gaze.yawDeg * 3.1;
  const gazeShiftY = state.gaze.pitchDeg * 2.5;

  // Subtle windshield glass reflection sheen
  const glassGrad = ctx.createLinearGradient(0, 0, w, h * 0.8);
  glassGrad.addColorStop(0, "rgba(180, 220, 255, 0.05)");
  glassGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.015)");
  glassGrad.addColorStop(1, "rgba(120, 170, 210, 0.05)");
  ctx.fillStyle = glassGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(gazeShiftX, bobY + gazeShiftY);

  // Sculpted Jeep Hood seen through the lower windshield
  const hoodGrad = ctx.createLinearGradient(0, h * 0.67, 0, h * 0.85);
  hoodGrad.addColorStop(0, "#ea580c");
  hoodGrad.addColorStop(0.55, "#c2410c");
  hoodGrad.addColorStop(1, "#7c2d12");
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.2, h * 0.84);
  ctx.lineTo(w * 0.31, h * 0.68);
  ctx.lineTo(w * 0.69, h * 0.68);
  ctx.lineTo(w * 0.8, h * 0.84);
  ctx.closePath();
  ctx.fill();

  // Hood center power bulge & specular highlight
  ctx.fillStyle = "rgba(255, 235, 200, 0.16)";
  ctx.beginPath();
  ctx.moveTo(w * 0.43, h * 0.81);
  ctx.lineTo(w * 0.46, h * 0.69);
  ctx.lineTo(w * 0.54, h * 0.69);
  ctx.lineTo(w * 0.57, h * 0.81);
  ctx.closePath();
  ctx.fill();

  // Left & Right Door Sills (frames the interior cabin)
  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.moveTo(-160, h * 0.72);
  ctx.lineTo(w * 0.068, h * 0.77);
  ctx.lineTo(w * 0.068, h + 140);
  ctx.lineTo(-160, h + 140);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w + 160, h * 0.72);
  ctx.lineTo(w * 0.932, h * 0.77);
  ctx.lineTo(w * 0.932, h + 140);
  ctx.lineTo(w + 160, h + 140);
  ctx.closePath();
  ctx.fill();

  // Left Side Mirror housing + reflection
  const mirrorX = w * 0.118;
  const mirrorY = h * 0.61;
  ctx.fillStyle = "#0b111c";
  ctx.fillRect(mirrorX - 28, mirrorY - 20, 56, 38);
  ctx.fillStyle = currentBiome.skyHorizon;
  ctx.fillRect(mirrorX - 23, mirrorY - 15, 46, 28);

  // Resting Windshield Wipers
  ctx.strokeStyle = "#090d14";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.25, h * 0.79);
  ctx.lineTo(w * 0.46, h * 0.76);
  ctx.moveTo(w * 0.54, h * 0.79);
  ctx.lineTo(w * 0.74, h * 0.76);
  ctx.stroke();

  // Deep Contoured Interior Dashboard
  const dashGrad = ctx.createLinearGradient(0, h * 0.76, 0, h);
  dashGrad.addColorStop(0, "#1e2736");
  dashGrad.addColorStop(0.35, "#131a24");
  dashGrad.addColorStop(1, "#0a0f17");
  ctx.fillStyle = dashGrad;
  ctx.beginPath();
  ctx.moveTo(-140, h * 0.8);
  ctx.quadraticCurveTo(w * 0.5, h * 0.74, w + 140, h * 0.8);
  ctx.lineTo(w + 140, h + 140);
  ctx.lineTo(-140, h + 140);
  ctx.closePath();
  ctx.fill();

  // Passenger grab handle on right dashboard
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w * 0.69, h * 0.85);
  ctx.lineTo(w * 0.83, h * 0.85);
  ctx.stroke();

  // Instrument cluster behind driver steering wheel (Speed, RPM, Fuel)
  const dialR = Math.min(w, h) * 0.044;
  const speedRatio = Math.min(1, Math.abs(jeep.speed) / CONFIG.MAX_FORWARD_SPEED);
  const rpmRatio = Math.min(1, (state.keys.forward ? 0.45 : 0.12) + speedRatio * 0.55);
  drawDashDial(w * 0.36, h * 0.86, dialR * 1.1, speedRatio, "#f97316", "KM/H");
  drawDashDial(w * 0.46, h * 0.87, dialR * 0.88, rpmRatio, "#38bdf8", "RPM");
  drawDashDial(w * 0.55, h * 0.87, dialR * 0.8, state.fuel / 100, state.fuel <= CONFIG.LOW_FUEL_THRESHOLD ? "#ef4444" : "#34d399", "FUEL");

  // Driver Steering Wheel
  const wheelX = w * 0.35;
  const wheelY = h * 0.93;
  const wheelR = Math.min(w, h) * 0.145;
  const wheelTurn = jeep.steer * 0.9 + jeep.roll * 1.8 + (state.keys.forward ? Math.sin(state.elapsedTime * 15) * 0.025 : 0);
  ctx.save();
  ctx.translate(wheelX, wheelY);
  ctx.rotate(wheelTurn);
  ctx.strokeStyle = "#242e3d";
  ctx.lineWidth = Math.max(12, wheelR * 0.2);
  ctx.beginPath();
  ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#3b4759";
  ctx.lineWidth = Math.max(7, wheelR * 0.11);
  ctx.beginPath();
  ctx.moveTo(-wheelR, 0);
  ctx.lineTo(wheelR, 0);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, wheelR);
  ctx.stroke();
  ctx.fillStyle = "#18202c";
  ctx.beginPath();
  ctx.arc(0, 0, wheelR * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Interior Roof Headliner & Sun Visors
  ctx.fillStyle = "#0e1522";
  ctx.fillRect(-160, -140, w + 320, h * 0.08 + 140);
  ctx.fillStyle = "#1b2434";
  ctx.fillRect(w * 0.14, h * 0.055, w * 0.26, h * 0.038);
  ctx.fillRect(w * 0.6, h * 0.055, w * 0.26, h * 0.038);

  // Center Rearview Mirror
  ctx.fillStyle = "#0b111c";
  ctx.fillRect(w * 0.5 - 48, h * 0.075, 96, 28);
  ctx.fillStyle = currentBiome.skyHorizon;
  ctx.fillRect(w * 0.5 - 43, h * 0.079, 86, 20);

  // Thick Angled Interior A-Pillars
  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.moveTo(-160, 0);
  ctx.lineTo(w * 0.11, 0);
  ctx.lineTo(w * 0.065, h * 0.83);
  ctx.lineTo(-160, h * 0.83);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w + 160, 0);
  ctx.lineTo(w * 0.89, 0);
  ctx.lineTo(w * 0.935, h * 0.83);
  ctx.lineTo(w + 160, h * 0.83);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  renderLabels(w, h, currentBiome);
}

/**
 * HUD labels drawn over either renderer: biome and speed, hazard warnings, pickup feedback.
 */
function renderLabels(w, h, currentBiome) {
  const jeep = state.jeep;
  if (state.mode === "playing") {
    ctx.save();
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    const labelY = hudBottomPx + 10;
    ctx.fillStyle = "rgba(15, 23, 42, 0.74)";
    ctx.fillRect(w * 0.5 - 115, labelY, 230, 26);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(`BIOME: ${currentBiome.name.toUpperCase()}  •  ${Math.round(Math.abs(jeep.speed) * 3.6)} km/h`, w * 0.5, labelY + 17);

    const warning = getHazardWarning();
    if (warning) {
      ctx.fillStyle = warning.danger ? "rgba(220, 38, 38, 0.9)" : "rgba(180, 83, 9, 0.9)";
      const boxW = Math.min(w - 16, ctx.measureText(warning.text).width + 40);
      ctx.fillRect(w * 0.5 - boxW / 2, labelY + 34, boxW, 30);
      if (warning.progress !== undefined) {
        ctx.fillStyle = "#4ade80";
        ctx.fillRect(w * 0.5 - boxW / 2, labelY + 64, boxW * Math.min(1, warning.progress), 8);
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillText(warning.text, w * 0.5, labelY + 54);
    }

    if (state.floatingText) {
      ctx.font = "800 22px system-ui, sans-serif";
      ctx.fillStyle = state.floatingText.color;
      ctx.fillText(state.floatingText.text, w * 0.5, h * 0.34);
    }
    ctx.restore();
  }
}

/**
 * Lower canvas resolution step by step while frames stay slow, so weak GPUs remain playable.
 */
function adaptRenderScale(frameSec) {
  if (frameSec > 0.25) {
    return; // tab was in the background
  }
  avgFrameSec += (frameSec - avgFrameSec) * 0.05;
  slowSec = avgFrameSec > CONFIG.RENDER.SLOW_FRAME_SEC ? slowSec + frameSec : 0;
  if (slowSec <= CONFIG.RENDER.SLOW_FRAME_HOLD_SEC) {
    return;
  }
  const minScale = renderer3d ? CONFIG.RENDER3D.MIN_RENDER_SCALE : CONFIG.RENDER.MIN_RENDER_SCALE;
  if (renderer3d && renderer3d.lowerQuality()) {
    slowSec = 0; // drop shadows and anti-aliasing before resolution
  } else if (renderScale > minScale) {
    renderScale = Math.max(minScale, renderScale * 0.8);
    slowSec = 0;
    resizeCanvas();
  }
}

/**
 * Main animation frame loop.
 */
function frame(timestamp) {
  if (!lastTimestamp) {
    lastTimestamp = timestamp;
  }
  const frameSec = (timestamp - lastTimestamp) / 1000;
  const dt = Math.max(0, Math.min(frameSec, CONFIG.RENDER.MAX_DT));
  adaptRenderScale(frameSec);
  lastTimestamp = timestamp;
  if (state.mode !== "paused") {
    state.elapsedTime += dt; // also freezes rain, wipers, and wheel movement
  }

  updateEyeTracking(dt);
  if (!isDemoDriving()) {
    syncDriveKeys(); // body control changes without key events
  }
  updateCrash(dt);
  followGameMusic();
  // Equal sub-steps keep physics consistent on 30 Hz through 240 Hz displays (none when dt is 0)
  const steps = Math.ceil(dt / CONFIG.RENDER.PHYSICS_STEP - 1e-6);
  for (let i = 0; i < steps && state.mode === "playing"; i++) {
    if (state.training) {
      stepTraining(dt / steps);
    } else {
      updateSimulation(dt / steps);
    }
  }
  if (state.mode === "playing") {
    updateHud();
    if (state.training) updateLessonCard();
  }
  renderScene();
  requestAnimationFrame(frame);
}

/**
 * Derive drive intent from held keys, so releasing one of two held keys keeps driving.
 */
function syncDriveKeys() {
  const held = (codes) => codes.some((code) => heldKeys.has(code));
  state.keys.forward = held(FORWARD_KEYS);
  state.keys.backward = held(BACKWARD_KEYS);
  // Steering keys win over leaning, so a body driver can still take over
  state.steerInput = held(LEFT_KEYS) || held(RIGHT_KEYS) ? Number(held(RIGHT_KEYS)) - Number(held(LEFT_KEYS)) : state.body.steer;
}

/**
 * Bind input, mouse fallback, and UI listeners cleanly.
 */
function bindEvents() {
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("pointerdown", unlockMusic);
  window.addEventListener("keydown", unlockMusic);
  document.addEventListener("visibilitychange", updateMusic);

  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return; // leave browser shortcuts alone
    }
    const isSpace = event.code === "Space";
    const isDriveKey = DRIVE_KEYS.includes(event.code);
    // In the menus Space must still activate the focused button
    const inMenu = state.mode === "start" || state.mode === "paused";
    if (!inMenu && (event.code.startsWith("Arrow") || isSpace)) {
      event.preventDefault();
    }
    if (isDriveKey) {
      heldKeys.add(event.code);
      syncDriveKeys();
    } else if (event.code === "KeyC") {
      recalibrateEyeLook();
    } else if (event.code === "KeyM" && !event.repeat) {
      toggleMusic();
    } else if (event.code === "KeyN" && !event.repeat) {
      skipLesson();
    } else if (event.code === "KeyE") {
      shiftGear(1);
    } else if (event.code === "KeyQ") {
      shiftGear(-1);
    } else if (event.code === "KeyT" && state.mode === "playing" && !event.repeat) {
      changeSetting("gears", state.settings.gears === "auto" ? "manual" : "auto");
    } else if ((event.code === "KeyP" || event.code === "Escape") && !event.repeat) {
      if (state.mode === "paused") resumeGame();
      else pauseGame();
    } else if (isSpace && !event.repeat && !inMenu) {
      restartCurrent();
    }
  });

  window.addEventListener("keyup", (event) => {
    heldKeys.delete(event.code);
    syncDriveKeys();
  });

  // Keyup events are lost while unfocused, so release everything
  window.addEventListener("blur", () => {
    heldKeys.clear();
    syncDriveKeys();
  });

  window.addEventListener("mousemove", (event) => {
    if (!state.gaze.enabled && state.mode === "playing") {
      state.gaze.mouseYawNorm = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      state.gaze.mousePitchNorm = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    }
  });

  dom.enableCameraBtn.addEventListener("click", handleEnableCamera);
  dom.playNoCameraBtn.addEventListener("click", playWithoutCamera);
  dom.eyeLookStatus.addEventListener("click", toggleEyeLook);
  dom.recalibrateBtn.addEventListener("click", recalibrateEyeLook);
  dom.pauseBtn.addEventListener("click", pauseGame);
  dom.resumeBtn.addEventListener("click", resumeGame);
  dom.pauseRestartBtn.addEventListener("click", () => {
    resumeGame();
    restartCurrent();
  });
  dom.exitBtn.addEventListener("click", () => {
    closePauseMenu();
    openMenu();
  });
  dom.hudRestartBtn.addEventListener("click", () => {
    restartCurrent();
    dom.hudRestartBtn.blur();
  });
  dom.restartBtn.addEventListener("click", restartCurrent);
  dom.retakeTestBtn.addEventListener("click", () => {
    stopEyeTracking();
    startTest();
  });
  dom.endTestBtn.addEventListener("click", startTest);
  dom.menuBtn.addEventListener("click", openMenu);
  dom.musicBtn.addEventListener("click", toggleMusic);
  dom.volumeSlider.addEventListener("input", () => changeSetting("volume", Number(dom.volumeSlider.value)));
  dom.skipLessonBtn.addEventListener("click", () => {
    dom.skipLessonBtn.blur();
    skipLesson();
  });
  dom.skipTestBtn.addEventListener("click", skipTest);
  dom.startSkipTestBtn.addEventListener("click", () => {
    rememberTest("skipped");
    updateStartScreen();
  });
  dom.options.addEventListener("change", (event) => changeSetting(event.target.name, event.target.value));
}

/**
 * Apply and remember a menu choice: game mode, control method, gearbox, or music.
 */
function changeSetting(name, value) {
  state.settings[name] = value;
  if (name === "gears") updateAutoGear(state.jeep);
  if (name === "music" || name === "volume") updateMusic();
  try {
    localStorage.setItem(CONFIG.SETTINGS_KEY, JSON.stringify(state.settings));
  } catch (err) {
    // storage blocked: the choice lasts for this visit
  }
  updateOptions();
}

function toggleMusic() {
  changeSetting("music", state.settings.music === "on" ? "off" : "on");
}

function loadSettings() {
  const allowed = { game: ["run", "endless"], control: ["keys", "body"], gears: ["auto", "manual"], music: ["on", "off"] };
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(CONFIG.SETTINGS_KEY)) || {};
  } catch (err) {
    // missing or unreadable: keep the defaults
  }
  for (const name in allowed) {
    if (allowed[name].includes(saved[name])) state.settings[name] = saved[name];
  }
  if (saved.volume >= 0 && saved.volume <= 100) state.settings.volume = Number(saved.volume);
}

/**
 * Show the chosen options, what they mean, and the matching start buttons.
 */
function updateOptions() {
  const { game, control, gears } = state.settings;
  for (const input of dom.options.querySelectorAll("input")) {
    input.checked = state.settings[input.name] === input.value;
  }
  const notes = [
    game === "run" ? "Run: reach the flag at 1000 m. It gets harder the longer you take." : "Endless: no finish line. See how far you get.",
    control === "body"
      ? "Body: lean left or right to steer, with ↑ to drive and ↓ to brake. Uses your camera. Video never leaves this page."
      : "Controls: ↑ drive, ↓ brake and reverse, ← → steer. W A S D works too.",
    gears === "manual" ? "Manual: E shifts up, Q shifts down." : "Auto: the jeep changes gear for you.",
  ];
  dom.optionNote.replaceChildren(...notes.map((text) => {
    const line = document.createElement("li");
    line.textContent = text;
    return line;
  }));
  setText(dom.musicBtn, `Music: ${state.settings.music === "on" ? "On" : "Off"} (M)`);
  dom.volumeSlider.value = state.settings.volume;
  const body = control === "body";
  dom.playNoCameraBtn.classList.toggle("hidden", body);
  dom.eyeLookNote.classList.toggle("hidden", body);
  setText(dom.enableCameraBtn, body ? "Turn On Camera and Start" : "Start With Eye Look");
  dom.enableCameraBtn.className = body ? "btn btn-primary" : "btn btn-secondary";
  setText(dom.controlsHint, `${body ? "Lean: steer • ↑ Drive • ↓ Brake, reverse, nose down" : "↑ Drive • ↓ Brake, reverse, nose down • ← → Steer"} • ${gears === "manual" ? "E / Q: Shift • " : ""}T: Auto or manual • C: Recalibrate • M: Music • P: Pause • Space: Restart`);
}

/**
 * Leave the current run for the start screen, switching the camera off.
 */
function openMenu() {
  stopEyeTracking();
  state.training = null;
  setTrack(TRACKS.main);
  resetDrive(0, CONFIG.INITIAL_FUEL_PERCENT);
  state.mode = "start";
  dom.endScreen.classList.add("hidden");
  dom.hud.classList.add("hidden");
  dom.controlsHint.classList.add("hidden");
  dom.lessonCard.classList.add("hidden");
  dom.lessonBanner.classList.add("hidden");
  dom.cameraFeedback.classList.add("hidden");
  dom.startScreen.classList.remove("hidden");
  updateStartScreen();
}

/**
 * Start the WebGL2 world, or keep the Canvas 2D renderer when it is unavailable.
 */
function initRenderer3D() {
  try {
    renderer3d = createRenderer3D(dom.glCanvas);
  } catch (err) {
    console.warn("3D renderer unavailable, using the 2D fallback:", err);
    renderer3d = null;
  }
  dom.glCanvas.classList.toggle("hidden", !renderer3d);
}

function init() {
  initRenderer3D();
  dom.glCanvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    renderer3d = null;
    dom.glCanvas.classList.add("hidden");
    resizeCanvas();
  });
  dom.glCanvas.addEventListener("webglcontextrestored", () => {
    initRenderer3D();
    if (renderer3d) renderer3d.setTrack(track);
    resizeCanvas();
  });
  loadSettings();
  updateOptions();
  setTrack(TRACKS.main);
  resetWorldObjects();
  resizeCanvas();
  bindEvents();
  updateHud();
  updateStartScreen();
  requestAnimationFrame(frame);
}

init();
