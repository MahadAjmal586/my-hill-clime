/**
 * Driving test: each lesson is demonstrated by an autopilot, then the player must do it.
 * Loaded before script.js; uses its CONFIG, state, dom, and physics at run time.
 */

/**
 * check() returns "pass", a failure message, or null while the lesson is still in progress.
 * autopilot() returns "forward", "backward", or null, and drives the demonstration.
 */
const LESSONS = [
  {
    title: "Accelerate",
    text: "Hold → (or D) to drive. Get up to 80 km/h.",
    keys: ["forward"],
    startZ: 0,
    check: (jeep) => (jeep.speed >= CONFIG.TRAINING.TARGET_SPEED ? "pass" : null),
    progress: (jeep) => jeep.speed / CONFIG.TRAINING.TARGET_SPEED,
    autopilot: () => "forward",
  },
  {
    title: "Brake to a stop",
    text: "Drive to the green box, then hold ← (or A) to brake. Stop inside the box.",
    keys: ["forward", "backward"],
    startZ: 60,
    check: (jeep) => {
      const { STOP_ZONE, STOPPED_SPEED } = CONFIG.TRAINING;
      if (jeep.z > STOP_ZONE.endM) return "You drove past the box. Brake earlier.";
      return jeep.z >= STOP_ZONE.startM && Math.abs(jeep.speed) < STOPPED_SPEED ? "pass" : null;
    },
    progress: (jeep) => (jeep.z - 60) / (CONFIG.TRAINING.STOP_ZONE.startM - 60),
    autopilot: (jeep) => {
      const { STOP_ZONE, AUTOPILOT_BRAKE } = CONFIG.TRAINING;
      const left = (STOP_ZONE.startM + STOP_ZONE.endM) / 2 - jeep.z;
      return (jeep.speed * jeep.speed) / (2 * AUTOPILOT_BRAKE) >= left ? "backward" : "forward";
    },
  },
  {
    title: "Reverse",
    text: "When you are stopped, ← (or A) reverses. Back up 6 metres.",
    keys: ["backward"],
    startZ: 122,
    check: (jeep) => {
      if (jeep.z > 140) return "Wrong way. Hold ← to reverse.";
      return 122 - jeep.z >= CONFIG.TRAINING.REVERSE_DISTANCE_M ? "pass" : null;
    },
    progress: (jeep) => (122 - jeep.z) / CONFIG.TRAINING.REVERSE_DISTANCE_M,
    autopilot: () => "backward",
  },
  {
    title: "Refuel",
    text: "Driving burns fuel, and an empty tank ends the run. Drive through the red can to refill.",
    keys: ["forward"],
    startZ: 118,
    fuel: () => CONFIG.TRAINING.LOW_FUEL_START,
    check: () => (state.canistersCollected > 0 ? "pass" : null),
    progress: (jeep) => (jeep.z - 118) / (CONFIG.TRAINING.CANISTERS_M[0] - 118),
    autopilot: () => "forward",
  },
  {
    title: "Jump a gap",
    text: "Red and white stripes mark a gap. Hold → and hit the ramp at 80 km/h or more.",
    keys: ["forward"],
    startZ: 185,
    check: (jeep) => (jeep.grounded && jeep.z > CONFIG.TRAINING.GAPS[0].endM + 2 ? "pass" : null),
    progress: (jeep) => (jeep.z - 185) / (CONFIG.TRAINING.GAPS[0].endM - 185),
    autopilot: () => "forward",
  },
  {
    title: "Level out in the air",
    text: "Jump again. Once your wheels leave the ground, hold ← (or A) to bring the nose down, then land.",
    keys: ["forward", "backward"],
    startZ: 282,
    check: (jeep) => {
      const gap = CONFIG.TRAINING.GAPS[1];
      if (!jeep.grounded || jeep.z <= gap.endM + 1) return null;
      return state.training.airTilt >= CONFIG.TRAINING.MIN_AIR_TILT_SEC
        ? "pass"
        : "You landed without tilting. Hold ← while in the air.";
    },
    progress: (jeep) => (jeep.z - 282) / (CONFIG.TRAINING.GAPS[1].endM - 282),
    autopilot: (jeep) => (jeep.grounded ? "forward" : "backward"),
  },
  {
    title: "Cross a loose bridge",
    text: "Orange stripes mark a loose bridge. It drags you down and snaps if you crawl. Keep holding → to the finish arch.",
    keys: ["forward"],
    startZ: 385,
    check: (jeep) => (jeep.z >= CONFIG.TRAINING.LENGTH_M - 1 ? "pass" : null),
    progress: (jeep) => (jeep.z - 385) / (CONFIG.TRAINING.LENGTH_M - 385),
    autopilot: () => "forward",
  },
];

const FAIL_HINTS = {
  "Fell Into a Gap": "You fell into the gap. Build more speed before the ramp.",
  "Bridge Collapsed": "The bridge snapped. Don't slow down on it.",
  "Jeep Flipped": "The jeep flipped. Tilt less in the air.",
  "Out of Fuel": "You ran out of fuel. Head straight for the red can.",
};

let passedThisSession = false;

function hasPassedTest() {
  if (passedThisSession) return true;
  try {
    return localStorage.getItem(CONFIG.TRAINING.STORAGE_KEY) === "yes";
  } catch (err) {
    return false; // storage blocked: the pass only lasts for this visit
  }
}

function rememberTestPassed() {
  passedThisSession = true;
  try {
    localStorage.setItem(CONFIG.TRAINING.STORAGE_KEY, "yes");
  } catch (err) {
    // storage blocked: passedThisSession still unlocks the run
  }
}

/**
 * Tell new drivers about the test, and offer a retake to those who passed.
 */
function updateStartScreen() {
  const passed = hasPassedTest();
  dom.startTestNote.textContent = passed
    ? "Driving test passed. You go straight to the real run."
    : `First comes a short driving test: ${LESSONS.length} quick lessons. Pass them all to unlock the run.`;
  dom.retakeTestBtn.classList.toggle("hidden", !passed);
}

function startTest() {
  state.training = { index: 0, phase: "demo", timer: 0, airTilt: 0, fails: 0, message: "" };
  setTrack(TRACKS.training);
  dom.lessonPips.textContent = "";
  for (const lesson of LESSONS) {
    const pip = document.createElement("li");
    pip.title = lesson.title;
    dom.lessonPips.appendChild(pip);
  }
  beginLesson(0, "demo");
  showDrivingUi();
}

/**
 * Place the jeep at a lesson's start line, either for the demo or for the player's try.
 */
function beginLesson(index, phase) {
  const lesson = LESSONS[index];
  Object.assign(state.training, { index, phase, timer: 0, airTilt: 0, message: "" });
  resetDrive(lesson.startZ, lesson.fuel ? lesson.fuel() : CONFIG.INITIAL_FUEL_PERCENT);
  if (phase === "demo") {
    state.keys.forward = false;
    state.keys.backward = false;
  }
}

function failLesson(reason) {
  const training = state.training;
  if (training.phase === "demo") {
    beginLesson(training.index, "try"); // never leave the player stuck behind a failed demo
    return;
  }
  if (training.phase !== "try") return;
  training.phase = "fail";
  training.timer = 0;
  training.fails += 1;
  training.message = FAIL_HINTS[reason] || reason;
}

/**
 * Advance one physics step of the demo or the player's try, then judge it.
 */
function stepTraining(dt) {
  const training = state.training;
  const lesson = LESSONS[training.index];
  const { DEMO_LEAD_SEC, RESULT_SEC, FAIL_SEC } = CONFIG.TRAINING;
  training.timer += dt;

  if (training.phase === "demoDone") {
    if (training.timer > RESULT_SEC) beginLesson(training.index, "try");
    return;
  }
  if (training.phase === "fail") {
    if (training.timer > FAIL_SEC) beginLesson(training.index, "try");
    return;
  }
  if (training.phase === "pass") {
    if (training.timer <= RESULT_SEC) return;
    if (training.index + 1 < LESSONS.length) beginLesson(training.index + 1, "demo");
    else completeTest();
    return;
  }

  if (training.phase === "demo") {
    const action = training.timer < DEMO_LEAD_SEC ? null : lesson.autopilot(state.jeep);
    state.keys.forward = action === "forward";
    state.keys.backward = action === "backward";
  }
  updateSimulation(dt);
  if (training.phase !== "demo" && training.phase !== "try") return; // the step ended the try

  if (!state.jeep.grounded && state.keys.backward) {
    training.airTilt += dt;
  }
  const verdict = lesson.check(state.jeep);
  if (verdict === "pass") {
    training.phase = training.phase === "demo" ? "demoDone" : "pass";
    training.timer = 0;
  } else if (verdict) {
    failLesson(verdict);
  }
}

/**
 * Space or Restart: jump from the demo to the player's turn, or put the jeep back on the start line.
 */
function skipDemoOrRetryLesson() {
  if (state.training.phase !== "pass") {
    beginLesson(state.training.index, "try");
  }
}

function completeTest() {
  const { fails } = state.training;
  rememberTestPassed();
  updateStartScreen();
  state.training = null;
  state.mode = "testpassed";
  dom.lessonCard.classList.add("hidden");
  dom.lessonBanner.classList.add("hidden");
  dom.endReason.textContent = "Driving test";
  dom.endTitle.textContent = "YOU PASSED!";
  showEndScreen(
    [["Lessons passed", `${LESSONS.length} of ${LESSONS.length}`], ["Retries", String(fails)]],
    "Start the real run (Space)"
  );
}

const PHASE_LABELS = { demo: "Watch", demoDone: "Watch", try: "Your turn", pass: "Passed", fail: "Try again" };

/**
 * Sync the lesson card, key caps, progress bar, and center banner with the test state.
 */
function updateLessonCard() {
  const { index, phase, message } = state.training;
  const lesson = LESSONS[index];
  const watching = phase === "demo" || phase === "demoDone";
  setText(dom.lessonStep, `Lesson ${index + 1} of ${LESSONS.length}`);
  setText(dom.lessonPhase, PHASE_LABELS[phase]);
  dom.lessonCard.dataset.phase = phase;
  setText(dom.lessonTitle, lesson.title);
  setText(dom.lessonText, lesson.text);
  setText(dom.lessonFoot, watching ? "Space: skip the demo" : "Space: start this lesson again");

  const done = phase === "pass" || phase === "demoDone";
  const progress = done ? 1 : Math.max(0, Math.min(1, lesson.progress(state.jeep)));
  dom.lessonProgress.style.width = `${Math.round(progress * 100)}%`;

  for (const [el, key] of [[dom.keyForward, "forward"], [dom.keyBackward, "backward"]]) {
    el.classList.toggle("key-used", lesson.keys.includes(key));
    el.classList.toggle("key-down", state.keys[key]);
  }
  [...dom.lessonPips.children].forEach((pip, i) => {
    pip.className = i < index || (i === index && phase === "pass") ? "pip-done" : i === index ? "pip-now" : "";
  });

  const banner = phase === "pass" ? "Lesson passed" : phase === "fail" ? message : phase === "demoDone" ? "Now you try" : "";
  setText(dom.lessonBanner, banner);
  dom.lessonBanner.classList.toggle("hidden", !banner);
  dom.lessonBanner.dataset.phase = phase;
}
