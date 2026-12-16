/**
 * Body control: lean left or right to steer. The pedals stay on the up and down keys.
 * Follows the player's head by matching a small picture of it, taken while calibrating.
 * Every frame stays in this page's memory. Loaded before script.js.
 */
const bodyTracker = {
  sum: null, frames: 0, template: null,
  x: 0, y: 0, score: 0, lostSec: 0, lastVideoTime: -1,
};

function resetBodyTracker() {
  Object.assign(bodyTracker, { sum: null, frames: 0, template: null, x: 0, y: 0, score: 0, lostSec: 0 });
  Object.assign(state.body, { steer: 0, seen: false });
}

/** Grayscale webcam frame, mirrored so that leaning left moves left. */
function readBodyFrame() {
  const { video, trackCtx } = state.gaze;
  const w = CONFIG.EYE_TRACK_WIDTH;
  const h = CONFIG.EYE_TRACK_HEIGHT;
  trackCtx.drawImage(video, 0, 0, w, h);
  const rgba = trackCtx.getImageData(0, 0, w, h).data;
  const gray = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + (w - 1 - x)) * 4;
      gray[y * w + x] = rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114;
    }
  }
  return gray;
}

/** Every second pixel of the head box, shifted by dx, dy, with its mean removed. */
function sampleHead(gray, dx, dy) {
  const { BOX } = CONFIG.BODY;
  const w = CONFIG.EYE_TRACK_WIDTH;
  const out = new Float32Array((BOX.w / 2) * (BOX.h / 2));
  let n = 0;
  let sum = 0;
  for (let y = 0; y < BOX.h; y += 2) {
    for (let x = 0; x < BOX.w; x += 2) {
      const v = gray[(BOX.y + dy + y) * w + BOX.x + dx + x];
      out[n++] = v;
      sum += v;
    }
  }
  const mean = sum / n;
  let energy = 0;
  for (let i = 0; i < n; i++) {
    out[i] -= mean;
    energy += out[i] * out[i];
  }
  return { values: out, length: Math.sqrt(energy) };
}

/** Best match of the calibrated head picture: offset from neutral and 0-1 similarity. */
function findHead(gray) {
  const { BOX } = CONFIG.BODY;
  const maxX = Math.min(BOX.x, CONFIG.EYE_TRACK_WIDTH - BOX.x - BOX.w);
  const maxDown = CONFIG.EYE_TRACK_HEIGHT - BOX.y - BOX.h;
  const { values, length } = bodyTracker.template;
  let best = { x: 0, y: 0, score: -1 };
  for (let dy = -BOX.y; dy <= maxDown; dy++) {
    for (let dx = -maxX; dx <= maxX; dx++) {
      const patch = sampleHead(gray, dx, dy);
      let dot = 0;
      for (let i = 0; i < values.length; i++) dot += values[i] * patch.values[i];
      const score = dot / (length * patch.length + 1e-3);
      if (score > best.score) best = { x: dx, y: dy, score };
    }
  }
  return best;
}

/**
 * Read one webcam frame, then turn the head's sideways offset into steering.
 */
function updateBodyTracking(dt) {
  const { video, trackCtx } = state.gaze;
  const B = CONFIG.BODY;
  const t = bodyTracker;
  if (!video || !trackCtx || video.readyState < 2) return;
  if (video.currentTime !== t.lastVideoTime) {
    t.lastVideoTime = video.currentTime;
    const gray = readBodyFrame();
    if (!state.gaze.calibrated) {
      calibrateBody(gray);
    } else {
      const head = findHead(gray);
      t.score = head.score;
      if (head.score >= B.MIN_SCORE) {
        t.x = head.x / CONFIG.EYE_TRACK_WIDTH;
        t.y = head.y / CONFIG.EYE_TRACK_HEIGHT;
      }
    }
    drawBodyPreview();
  }
  if (!state.gaze.calibrated) {
    state.gaze.calTime += dt;
    return;
  }

  t.lostSec = t.score >= B.MIN_SCORE ? 0 : t.lostSec + dt;
  state.body.seen = t.lostSec < B.LOST_SEC;
  if (!state.body.seen) {
    // Coast straight rather than keep following an old pose
    state.body.steer = 0;
    return;
  }
  const lean = t.x / B.FULL_LEAN;
  const past = Math.max(0, Math.abs(lean) - B.DEADZONE) / (1 - B.DEADZONE);
  const target = Math.sign(lean) * Math.min(1, past);
  state.body.steer += (target - state.body.steer) * smoothingFor(B.SMOOTHING, dt);
}

/** Average the head box over the calibration time while the player sits still. */
function calibrateBody(gray) {
  const t = bodyTracker;
  if (!t.sum) t.sum = new Float32Array(gray.length);
  gray.forEach((v, i) => (t.sum[i] += v));
  t.frames++;
  if (state.gaze.calTime < CONFIG.EYE_CALIBRATION_SEC) return;
  const template = sampleHead(t.sum.map((v) => v / t.frames), 0, 0);
  if (template.length < CONFIG.BODY.MIN_CONTRAST * Math.sqrt(template.values.length)) {
    // Too dark or a covered lens: keep trying
    beginCalibration();
    return;
  }
  t.template = template;
  state.gaze.calibrated = true;
  updateEyeLookStatus();
}

/** Small mirrored preview showing the neutral box and where the head is now. */
function drawBodyPreview() {
  const c = dom.bodyPreview.getContext("2d");
  const { width: w, height: h } = dom.bodyPreview;
  const { BOX } = CONFIG.BODY;
  const sx = w / CONFIG.EYE_TRACK_WIDTH;
  const sy = h / CONFIG.EYE_TRACK_HEIGHT;
  c.save();
  c.translate(w, 0);
  c.scale(-1, 1);
  c.drawImage(state.gaze.video, 0, 0, w, h);
  c.restore();
  const box = (dx, dy, color) => {
    c.strokeStyle = color;
    c.strokeRect((BOX.x + dx) * sx, (BOX.y + dy) * sy, BOX.w * sx, BOX.h * sy);
  };
  c.lineWidth = 2;
  box(0, 0, "rgba(255, 255, 255, 0.6)");
  if (state.gaze.calibrated) {
    box(bodyTracker.x * CONFIG.EYE_TRACK_WIDTH, bodyTracker.y * CONFIG.EYE_TRACK_HEIGHT, state.body.seen ? "#4ade80" : "#f87171");
  }
  const { steer } = state.body;
  const action = steer < -0.1 ? "◀ Steering left" : steer > 0.1 ? "Steering right ▶" : "Straight ahead";
  setText(dom.bodyStatus, !state.gaze.calibrated ? "Sit still, head in the box" : state.body.seen ? action : "Can't see you");
}
