/**
 * Driving test: each lesson is demonstrated by an autopilot, then the player does it or skips it.
 * Loaded before script.js; uses its CONFIG, state, dom, and physics at run time.
 */

/**
 * check() returns "pass", a failure message, or null while the lesson is still in progress.
 * autopilot() returns { drive, steer } and drives the demonstration.
 * text is shown to everyone; body replaces it for players steering with the webcam.
 */
const go = (steer = 0) => ({ drive: "forward", steer });
const back = () => ({ drive: "backward", steer: 0 });
const gapNumber = (i) => CONFIG.TRAINING.GAPS[i];

const LESSONS = [
  {
    title: "Accelerate",
    text: "Hold ↑ (or W) to drive. Get up to 80 km/h.",
    keys: ["forward"],
    startZ: 0,
    check: (jeep) => (jeep.speed >= CONFIG.TRAINING.TARGET_SPEED ? "pass" : null),
    progress: (jeep) => jeep.speed / CONFIG.TRAINING.TARGET_SPEED,
    autopilot: () => go(),
  },
  {
    title: "Brake to a stop",
    text: "Drive to the green box, then hold ↓ (or S) to brake. Stop inside the box.",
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
      return (jeep.speed * jeep.speed) / (2 * AUTOPILOT_BRAKE) >= left ? back() : go();
    },
  },
  {
    title: "Reverse",
    text: "When you are stopped, ↓ (or S) reverses. Back up 6 metres.",
    keys: ["backward"],
    startZ: 122,
    check: (jeep) => {
      if (jeep.z > 145) return "Wrong way. Back up instead.";
      return 122 - jeep.z >= CONFIG.TRAINING.REVERSE_DISTANCE_M ? "pass" : null;
    },
    progress: (jeep) => (122 - jeep.z) / CONFIG.TRAINING.REVERSE_DISTANCE_M,
    autopilot: () => back(),
  },
  {
    title: "Steer",
    text: "Use ← and → (or A and D) to steer. Drive through both blue gates. Let go of ↑ if you need more time.",
    body: "Hold ↑ to drive and lean left or right to steer. Drive through both blue gates. Let go of ↑ if you need more time.",
    keys: ["forward", "left", "right"],
    startZ: 130,
    check: (jeep) => {
      const { GATES, GATE_HALF_WIDTH } = CONFIG.TRAINING;
      const crossed = GATES.filter((g) => jeep.z >= g.z && state.training.lastZ < g.z);
      state.training.lastZ = jeep.z;
      if (crossed.some((g) => Math.abs(jeep.x - g.x) > GATE_HALF_WIDTH)) return "You missed a gate. Steer toward the blue posts.";
      return jeep.z > GATES[GATES.length - 1].z + 2 ? "pass" : null;
    },
    progress: (jeep) => (jeep.z - 130) / 87,
    autopilot: (jeep) => {
      const gate = CONFIG.TRAINING.GATES.find((g) => g.z > jeep.z - 1) || { x: 0 };
      const steer = Math.max(-1, Math.min(1, (gate.x - jeep.x) * 0.6));
      return { drive: jeep.speed < 15 ? "forward" : null, steer };
    },
  },
  {
    title: "Refuel",
    text: "Driving burns fuel, and an empty tank ends the run. Drive through the red can to refill.",
    keys: ["forward"],
    startZ: 222,
    fuel: () => CONFIG.TRAINING.LOW_FUEL_START,
    check: (jeep) => {
      if (state.canistersCollected > 0) return "pass";
      return jeep.z > CONFIG.TRAINING.CANISTERS_M[0] + 8 ? "You missed the can. Drive straight through it." : null;
    },
    progress: (jeep) => (jeep.z - 222) / (CONFIG.TRAINING.CANISTERS_M[0] - 222),
    autopilot: () => go(),
  },
  {
    title: "Jump a gap",
    text: "Red and white stripes mark a gap. Hold ↑ and hit the ramp at 80 km/h or more.",
    keys: ["forward"],
    startZ: 264,
    check: (jeep) => (jeep.grounded && jeep.z > gapNumber(0).endM + 2 ? "pass" : null),
    progress: (jeep) => (jeep.z - 264) / (gapNumber(0).endM - 264),
    autopilot: () => go(),
  },
  {
    title: "Level out in the air",
    text: "Holding ↑ in the air lifts the nose, and too far flips you over. Jump again, then hold ↓ in the air to bring the nose down.",
    keys: ["forward", "backward"],
    startZ: 352,
    check: (jeep) => {
      if (!jeep.grounded || jeep.z <= gapNumber(1).endM + 1) return null;
      return state.training.airTilt >= CONFIG.TRAINING.MIN_AIR_TILT_SEC
        ? "pass"
        : "You landed without tilting. Brake while you are in the air.";
    },
    progress: (jeep) => (jeep.z - 352) / (gapNumber(1).endM - 352),
    autopilot: (jeep) => (jeep.grounded ? go() : back()),
  },
  {
    title: "Cross a loose bridge",
    text: "Orange stripes mark a loose bridge. It drags you down and snaps if you crawl. Keep holding ↑ until you are across.",
    keys: ["forward"],
    startZ: 455,
    check: (jeep) => (jeep.z >= CONFIG.TRAINING.BRIDGES[0].endM + 3 ? "pass" : null),
    progress: (jeep) => (jeep.z - 455) / (CONFIG.TRAINING.BRIDGES[0].endM - 455),
    autopilot: () => go(),
  },
  {
    title: "Get out of the mud",
    text: "Bogs trap slow jeeps. When you are stuck, tap ↑ and ↓ in turn to rock yourself free, then drive to the arch.",
    keys: ["forward", "backward"],
    startZ: 535,
    check: (jeep) => (jeep.z >= CONFIG.TRAINING.LENGTH_M - 1 ? "pass" : null),
    progress: (jeep) => (jeep.stuck ? 0.4 + jeep.stuck.progress * 0.3 : (jeep.z - 535) / (CONFIG.TRAINING.LENGTH_M - 535)),
    autopilot: (jeep) => (jeep.stuck && Math.floor(state.training.timer * 4) % 2 ? back() : go()),
  },
];

const FAIL_HINTS = {
  "Fell Into a Gap": "You fell into the gap. Build more speed before the ramp.",
  "Bridge Collapsed": "The bridge snapped. Don't slow down on it.",
  "Jeep Flipped": "The jeep flipped. Tilt less in the air.",
  "Jeep Wrecked": "The jeep is wrecked. Take it gentler.",
  "Out of Fuel": "You ran out of fuel. Head straight for the red can.",
};

let testResultThisSession = null;

/** "yes" once the test is passed, "skipped" when the player chose not to take it, otherwise null. */
function getTestResult() {
  if (testResultThisSession) return testResultThisSession;
  try {
    const saved = localStorage.getItem(CONFIG.TRAINING.STORAGE_KEY);
    return saved === "yes" || saved === "skipped" ? saved : null;
  } catch (err) {
    return null; // storage blocked: the result only lasts for this visit
  }
}

/** True when the player goes straight to the real run. */
function isTestSettled() {
  return getTestResult() !== null;
}

function rememberTest(result) {
  if (getTestResult() === "yes") return; // skipping a retake never takes the pass away
  testResultThisSession = result;
  try {
    localStorage.setItem(CONFIG.TRAINING.STORAGE_KEY, result);
  } catch (err) {
    // storage blocked: testResultThisSession still unlocks the run
  }
}

/**
 * Tell new drivers about the test and let them skip it, or offer it again to everyone else.
 */
function updateStartScreen() {
  const result = getTestResult();
  dom.startTestNote.textContent = result === "yes"
    ? "Driving test passed. You go straight to the real run."
    : result === "skipped"
    ? "Driving test skipped. You go straight to the real run."
    : `First comes a short driving test: ${LESSONS.length} quick lessons.`;
  dom.startSkipTestBtn.classList.toggle("hidden", result !== null);
  dom.retakeTestBtn.classList.toggle("hidden", result === null);
  setText(dom.retakeTestBtn, result === "yes" ? "Retake the driving test" : "Take the driving test");
}

function startTest() {
  state.training = { index: 0, phase: "demo", timer: 0, airTilt: 0, fails: 0, skipped: 0, message: "" };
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
  Object.assign(state.training, { index, phase, timer: 0, airTilt: 0, message: "", lastZ: lesson.startZ });
  resetDrive(lesson.startZ, lesson.fuel ? lesson.fuel() : CONFIG.INITIAL_FUEL_PERCENT);
  if (phase === "demo") {
    state.keys.forward = false;
    state.keys.backward = false;
    state.steerInput = 0;
  }
}

/** True while the autopilot, not the player, is driving. */
function isDemoDriving() {
  return !!state.training && state.mode === "playing" && state.training.phase === "demo";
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
    nextLesson();
    return;
  }

  if (training.phase === "demo") {
    const action = training.timer < DEMO_LEAD_SEC ? null : lesson.autopilot(state.jeep);
    state.keys.forward = !!action && action.drive === "forward";
    state.keys.backward = !!action && action.drive === "backward";
    state.steerInput = action ? action.steer : 0;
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

function nextLesson() {
  const next = state.training.index + 1;
  if (next < LESSONS.length) beginLesson(next, "demo");
  else completeTest();
}

/** Move on without passing the current lesson. */
function skipLesson() {
  if (!state.training || state.mode !== "playing") return;
  if (state.training.phase !== "pass") state.training.skipped += 1;
  nextLesson();
}

/** Leave the test for good and start the real run. */
function skipTest() {
  rememberTest("skipped");
  updateStartScreen();
  startRun();
}

function completeTest() {
  const { fails, skipped } = state.training;
  rememberTest(skipped ? "skipped" : "yes");
  updateStartScreen();
  state.training = null;
  state.mode = "testpassed";
  dom.lessonCard.classList.add("hidden");
  dom.lessonBanner.classList.add("hidden");
  dom.endReason.textContent = "Driving test";
  dom.endTitle.textContent = skipped ? "TEST FINISHED" : "YOU PASSED!";
  showEndScreen(
    [["Lessons passed", `${LESSONS.length - skipped} of ${LESSONS.length}`], ["Retries", String(fails)]],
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
  const usingBody = state.gaze.enabled && state.gaze.purpose === "body";
  setText(dom.lessonText, (usingBody && lesson.body) || lesson.text);
  setText(dom.lessonFoot, watching ? "Space: skip the demo" : "Space: start this lesson again");

  const done = phase === "pass" || phase === "demoDone";
  const progress = done ? 1 : Math.max(0, Math.min(1, lesson.progress(state.jeep)));
  dom.lessonProgress.style.width = `${Math.round(progress * 100)}%`;

  for (const [el, key] of [[dom.keyForward, "forward"], [dom.keyBackward, "backward"]]) {
    el.classList.toggle("key-used", lesson.keys.includes(key));
    el.classList.toggle("key-down", state.keys[key]);
  }
  for (const [el, key, side] of [[dom.keyLeft, "left", -1], [dom.keyRight, "right", 1]]) {
    el.classList.toggle("key-used", lesson.keys.includes(key));
    el.classList.toggle("key-down", state.steerInput * side > 0.15);
  }
  [...dom.lessonPips.children].forEach((pip, i) => {
    pip.className = i < index || (i === index && phase === "pass") ? "pip-done" : i === index ? "pip-now" : "";
  });

  const banner = phase === "pass" ? "Lesson passed" : phase === "fail" ? message : phase === "demoDone" ? "Now you try" : "";
  setText(dom.lessonBanner, banner);
  dom.lessonBanner.classList.toggle("hidden", !banner);
  dom.lessonBanner.dataset.phase = phase;
}
