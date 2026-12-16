# Terrain Run — Game Specification

## 1. Overview
**Terrain Run** is a **first-person 3D physics driving browser game** with high-quality graphics and optional **webcam eye-movement / gaze camera look**. From inside the driver's seat of a rugged off-road jeep, the player drives across a continuous, varied 3D landscape spanning four distinct biomes (**Sand**, **Snow**, **Mud**, and **Rock**) to reach the **Goal Flag** at the end of the course without running out of fuel, flipping the jeep over, or falling into a gap.

- **Genre:** First-Person 3D Physics Driving
- **Perspective:** First-Person Driver Cockpit View (looking out over the hood/windshield, with independent head/gaze look)
- **Platform:** Desktop/Web Browser (HTML5 WebGL2 / Canvas with WebRTC `getUserMedia` camera support)
- **Technology Stack:** Plain HTML, CSS, and JavaScript only. No third-party libraries, no frameworks, no TypeScript, and no build step. Runs directly by opening `index.html` or serving static files.

---

## 2. Core Gameplay Loop & Game States

Each run is a **single continuous attempt** with **no lives** and **no checkpoints**.

### States
1. **Camera Permission & Calibration Prompt (Pre-Run Setup):**
   - On launch, the player is asked for permission to access their laptop's webcam so the driver's in-game view follows where they look.
   - Displays a clear, transparent privacy note (all camera frames are processed strictly locally in browser memory; nothing is recorded, saved, or transmitted).
   - Provides two explicit choices:
     - **Enable Eye-Look Camera:** Requests `navigator.mediaDevices.getUserMedia({ video: true })`, runs a quick center/range calibration step, and activates gaze-driven head look.
     - **Play Without Camera:** Declines camera access cleanly and lets the player drive immediately using the default forward view (with optional mouse-look fallback).
2. **Playing (Active Run):**
   - Begins with the jeep resting at the starting line (`0 m`, `100%` fuel) looking down the course.
   - Fixed-timestep (or clamped `dt`) physics simulation updates the jeep, 3D terrain collisions, fuel drain, first-person cockpit suspension motion, eye-tracking camera look, particles, distance, and score.
3. **Win (Goal Reached):**
   - Triggered immediately when the jeep crosses the Goal Flag's course distance (`goalZ`) while alive (fuel > 0, not flipped, not fallen into a gap).
   - Awards the `+500` goal completion bonus and the `remaining fuel % × 10` bonus.
   - Displays a Victory overlay with final score breakdown (distance points, canisters collected, goal bonus, fuel bonus) and an instant **Restart** button (or press `Space`).
4. **Game Over (Loss):**
   - Triggered **immediately** upon any loss condition (no death delay or lives decrement).
   - Displays a Game Over overlay stating the exact cause (`Out of Fuel`, `Jeep Flipped`, or `Fell Into a Gap`), distance reached, final score, and an instant **Restart** button (or press `Space`).

### Restart Behavior
- Pressing **`Space`** or clicking the **`Restart`** button resets the entire run instantaneously:
  - Jeep returns to start position (`0 m`), upright (`0°`), zero velocity.
  - Fuel resets to `100%`.
  - Score resets to `0`; distance resets to `0 m`.
  - All fuel canisters respawn.
  - Active camera/eye-tracking session persists across restarts without re-prompting for permission.

---

## 3. Controls & Eye-Movement Look

| Input | Grounded Behavior | Airborne Behavior | Menu / End-Screen Behavior |
| :--- | :--- | :--- | :--- |
| **`Right Arrow`** or **`D`** | Accelerates and drives forward (applies forward wheel torque / drive force). | Pitches the jeep slightly backward (nose up) for mid-air attitude control. | Ignored |
| **`Left Arrow`** or **`A`** | Brakes when moving forward; reverses when stopped or moving backward. | Tilts the jeep forward (nose down) to help level the wheels for landing. | Ignored |
| **Eye / Gaze Movement (Webcam)** | Rotates the driver's first-person head/camera view smoothly toward where the player looks on screen (horizontal yaw & vertical pitch). | Same — player can look ahead toward the landing zone or inspect terrain edges. | Ignored (or live preview during calibration) |
| **`C` Key / Recalibrate Button** | Re-centers eye-tracking neutral point during play/pause if the player shifts posture. | — | Re-runs quick center calibration |
| **`Space`** | Ignored (no jump) | Ignored | Instant Restart (resets run immediately on Game Over or Victory) |
| **`Restart` Button (Click)** | Optional HUD reset button or end-screen button | — | Instant Restart |

- Prevent default browser scrolling on `ArrowLeft`, `ArrowRight`, and `Space` while the game is focused.
- Support simultaneous key transitions cleanly via key-state tracking (`keydown` / `keyup`).

### 3.1 Webcam Eye-Movement / Gaze Tracking Behavior
- **Browser API:** Uses standard `navigator.mediaDevices.getUserMedia({ video: true })` feeding an offscreen `<video>` and `<canvas>` processed entirely in plain JavaScript (zero external CV/ML libraries).
- **Tracking Pipeline (Plain JS):**
  - Detects/tracks the player's eye/pupil centroid relative to the eye region (and/or subtle head-pose anchor) across frames.
  - Uses a brief calibration step (e.g., look at center target for ~1.5 s, optionally corner checks) to map the player's natural gaze range to screen coordinates.
  - Applies exponential smoothing and a small center deadzone so normal micro-saccades do not cause jitter while driving.
- **In-Game Camera Mapping:**
  - Looking left/right pans the first-person driver view up to `±45°` yaw (showing side windows, A-pillars, and upcoming curves/edges).
  - Looking up/down tilts the driver view up to `±25°` pitch (looking up steep hills/sky or down over the hood into gaps).
  - Gaze rotation adds cleanly on top of the jeep's physical chassis pitch/roll so terrain bumps and flips still feel visceral.
- **Fallback & Privacy:**
  - If webcam access is denied, unavailable, or fails, the game remains 100% playable (with optional mouse-look or fixed forward view) and displays a clear non-blocking status badge (`Eye Look: Off`).
  - No video or image data ever leaves the browser.

---

## 4. Win & Loss Conditions

### Win Condition
- The jeep reaches or crosses the **Goal Flag** course position while still alive.

### Loss Conditions (Immediate Game Over)
1. **Out of Fuel:** Fuel reaches `0` (`<= 0%`).
2. **Flipped Over:** The jeep's chassis orientation exceeds roughly **150°** of pitch or roll rotation from upright (`|angle| >= 150°`).
3. **Fell Into a Gap / Bridge Collapse:** The jeep drops below the pit/fall threshold in a terrain gap or falls through a collapsed loose suspension bridge (e.g., `jeep.y < terrainKillY`), triggering immediate `GAME OVER` (no lives).

---

## 5. High-Quality Graphics & Objects on Screen

### 5.1 Visual Fidelity & Rendering Pipeline (Plain HTML/CSS/JS)
- Rendered via **native WebGL2** (with clean procedural shaders, or high-detail projected 3D Canvas 2D fallback) using zero external libraries:
  - **Dynamic Lighting & Shadows:** Directional sunlight with real-time terrain slope shading, ambient occlusion in valleys/gaps, specular highlights on snow/ice/wet mud/hood paint, and soft contact shadows beneath objects.
  - **Atmospheric Environment:** Procedural gradient skybox with sun disc/glare, volumetric-style horizon fog that shifts tint per biome, and subtle depth haze.
  - **Procedural Surface Detail:** Multi-layered procedural textures/normal-style shading on terrain so Sand ripples, Snow sparkles, Mud looks glossy/wet, and Rock shows faceted crags.
  - **Dynamic Particles & Weather:** Biome-specific tire spray (sand dust plumes, snow flurries, mud splatters, rock dust/sparks) plus windshield/speed-based motion cues and camera shake on heavy landings.

### 5.2 First-Person Jeep Cockpit & Vehicle Physics
- **First-Person Cockpit View:**
  - Renders the driver's interior perspective: detailed **dashboard** (with working analog/digital speed/RPM/fuel dials or accents), **steering wheel** that turns/vibrates subtly, **windshield frame / A-pillars / roll-cage**, and the **jeep hood** bouncing ahead over the terrain.
  - Physical suspension bob, landing compression, and chassis pitch/roll tilt the entire cockpit and horizon naturally.
  - Side/front wheel contact dynamics are simulated underneath the chassis (front and rear axle suspension points; optional wheel visibility in wide-angle/side mirror or extreme tilt/hood-edge view) so cresting hills and landing jumps feel weighty.
- **Physics & Fuel:**
  - Two-axle/four-wheel terrain contact model against the continuous terrain heightfield/ribbon so the jeep pitches along slopes, launches off ramps, and can over-rotate past `~150°` if poorly balanced in mid-air.
  - Gravity pulls the jeep downward when airborne; angular momentum is controllable via air tilt (`Left`/`A` tilts forward, `Right`/`D` tilts backward).
  - Fuel depletes continuously while driving (higher drain under throttle/mud resistance) so fuel management matters throughout the run.

### 5.3 Continuous Terrain & Biome Color Bands
- **Geometry:**
  - A continuous 3D terrain ribbon/corridor stretching from behind the start (`z < 0`) past the goal flag (`z > goalZ`), broken only by explicit **Gaps/Pits**.
  - Rendered with crisp biome boundary strips and rich side-wall/cross-section strata so terrain elevation changes and chasms read clearly in first-person perspective.
- **Biome Zones (Distinct Color Bands & Handling):**
  1. **Sand** — Warm golden-tan surface (`#E2B86B` / `#C49345`). Rolling dunes with sun-baked ripples; moderate traction, slight rolling drag, dust plumes.
  2. **Snow** — Crisp icy-white/pale-blue surface (`#F0F8FF` / `#B8D8EE`). Smooth drifts and specular sheen; lower friction/traction and longer braking distance.
  3. **Mud** — Dark glossy earthy-brown surface (`#6B4423` / `#4A2E16`). Heavy ruts and dips; high rolling resistance, mud splatter particles, and higher fuel burn.
  4. **Rock** — Faceted slate-gray surface (`#7A8288` / `#4F555A`). Steep crags and jagged ridges; high grip/traction with sharp climbs and drops that test pitch control.

### 5.4 Gaps / Pits
- Explicit breaks in the continuous terrain where no driving surface exists between `gapStart` and `gapEnd`.
- Visually unmistakable in first-person view: steep cliff edges, warning hazard posts/stripes before the lip, and deep shadowed chasm below.
- Driving off a lip without enough speed drops the jeep into the chasm, pitching the first-person camera downward into the pit until it crosses the kill threshold for immediate Game Over.

### 5.5 Fuel Canister Pickups
- High-visibility 3D red metallic fuel canisters with a subtle emissive/rim glow and gentle bobbing animation placed along the driving path (on crests, valleys, or risky lines).
- **On Collection:**
  - Plays crisp visual pickup flash / floating `+50` & `+FUEL` HUD feedback.
  - Restores a fixed amount of fuel (e.g., `+30%`, clamped to `100%` max).
  - Awards **`+50` points**.
  - Canister disappears for the remainder of the current run.

### 5.6 Goal Flag
- Tall 3D checkered/bright banner flagpole spanning the finish arch at the end of the course, visible on the horizon as the player climbs the final biome.
- Crossing the goal line while alive triggers the **Win** state.

### 5.7 Loose Suspension Bridges (Low-Tension Obstacles)
- Weathered plank-and-cable suspension bridges spanning select chasms/gaps across the course, visually marked by slack side cables, sway/sag animation, and warning posts at the bridge entrance.
- **Sag, Sway & Speed Loss:** Driving onto a loose bridge causes the deck to sag downward and sway/roll beneath the jeep's wheels while applying strong **loose-tension rolling drag** that noticeably reduces the jeep's forward speed.
- **Collapse / Drop Condition:** Because cable tension is loose, maintaining forward momentum is critical. If the jeep stalls, reverses/brakes to a stop, or slows below the minimum safe crossing speed while on the bridge span, the cables snap/give way and the bridge deck collapses, dropping the jeep into the chasm for an immediate **`GAME OVER`** (`Bridge Collapsed` — single continuous run, no lives).

---

## 6. Scoring System

Score updates live during the run and locks on Win or Game Over:

| Event | Points Awarded | Notes |
| :--- | :--- | :--- |
| **Distance Traveled** | **`+1` point per meter** | Tracked using the maximum forward distance (`maxMeters`) reached in the run so reversing backward neither subtracts points nor allows farming the same meters twice. |
| **Fuel Canister Collected** | **`+50` points** | Awarded immediately upon collecting each canister. |
| **Goal Reached** | **`+500` points** | Awarded once upon reaching the Goal Flag alive. |
| **Remaining Fuel Bonus** | **`Remaining Fuel % × 10`** | Calculated on victory as `Math.round(fuelPercent) * 10` (e.g., `42%` fuel left = `+420` bonus points). |

**Total Victory Score Formula:**
`Score = maxMeters + (canistersCollected * 50) + 500 + (Math.round(remainingFuelPercent) * 10)`

---

## 7. HUD & Visual Layout

A sleek, diegetic + HUD overlay designed for first-person immersion:
1. **Fuel Gauge:**
   - High-contrast progress bar + numeric percentage (`0%–100%`), shifting to pulsing red below `25%`.
2. **Distance Traveled:**
   - Live meters counter & route progress indicator (e.g., `340 m / 1000 m`).
3. **Score:**
   - Live numeric score counter (e.g., `Score: 490`).
4. **Eye-Look Status & Controls Pill:**
   - Small indicator showing `Eye Look: Active` (with quick `Recalibrate (C)` / `Toggle` button) or `Eye Look: Off`, plus compact driving hint (`←/→ or A/D: Drive & Tilt | Space: Restart`).
5. **Camera Permission / Calibration Modal:**
   - Shown cleanly before the first run starts, explaining webcam eye-look with **Allow Camera & Calibrate** and **Play Without Camera** buttons.
6. **End-State Overlay (Game Over / Victory):**
   - Centered frosted-glass modal showing status (`GAME OVER` + cause, or `COURSE COMPLETE!`), full score breakdown, and a prominent **`Restart`** button (`Space`).

---

## 8. Planned File Structure

No game code is included in this specification phase. When implemented, the project will consist solely of static web files:

```text
/
├── GAME_SPEC.md    # This specification
├── AGENTS.md       # Project rules and conventions
├── index.html      # Canvas container, camera prompt, HUD/overlay markup
├── style.css       # Full-viewport layout, glassmorphic HUD, modals, overlays
└── script.js       # Top-level CONFIG, WebGL2/3D renderer, physics, webcam eye-tracker, loop
```

*(Optional modular split into plain ES modules or multiple `<script>` files is allowed, provided there are zero external libraries, zero build steps, and all tuning values live in `CONFIG` at the top of `script.js`.)*

---

## 9. Acceptance Criteria (Playtest Checklist)

### Technology & Setup
- [ ] Opening `index.html` in a browser (via static server or `https://`/`localhost` for camera access) launches the game with zero console errors, no external library imports, and no build step.
- [ ] All visuals and UI fit cleanly in the browser viewport without page scrollbars; arrow keys and `Space` do not scroll the page.

### First-Person View & High-Quality Graphics
- [ ] The game renders in a **first-person driver cockpit view** (visible windshield frame, dashboard, steering wheel, and bouncing hood looking out over the terrain).
- [ ] Graphics exhibit high visual quality using pure browser tech: dynamic sun lighting/shading, atmospheric sky & horizon fog, textured/shaded terrain surfaces, and biome-specific particle effects (dust, snow, mud).
- [ ] Camera pitch, roll, and suspension bounce react smoothly to slopes, jumps, landings, and flips.

### Camera Access & Eye-Movement Look
- [ ] On launch, the player is prompted with a clear dialog asking for **laptop camera access** so eye movement controls where the driver looks, alongside an option to play without the camera.
- [ ] Granting camera permission activates local webcam tracking (with a brief calibration step) and smoothly rotates the in-game driver view left/right and up/down to match where the player looks.
- [ ] Denying camera permission or having no webcam does not break the game; the game remains fully playable with `Eye Look: Off`.
- [ ] Pressing `C` (or clicking Recalibrate) re-centers the gaze neutral point cleanly.

### Controls & Jeep Movement
- [ ] Pressing **`Right Arrow`** or **`D`** accelerates and drives the jeep forward across the terrain.
- [ ] Pressing **`Left Arrow`** or **`A`** brakes when moving forward and reverses when stopped or moving backward.
- [ ] While airborne, pressing **`Left Arrow`** or **`A`** visibly tilts the jeep forward (nose down), observable through the first-person horizon and hood pitch.

### Terrain, Biomes & World Objects
- [ ] The terrain renders as a **continuous 3D surface** featuring distinct color bands and textures for all four biomes: **Sand**, **Snow**, **Mud**, and **Rock**.
- [ ] Driving across different biomes feels noticeably different (e.g., mud slows/resists more, snow is slicker, rock is steeper/craggier).
- [ ] **Fuel canisters** appear along the course; driving through/over one removes it, increases the fuel gauge, and adds **`+50`** to the score.
- [ ] **Gaps/pits** exist as clear breaks/chasms in the terrain that the player must clear with speed or avoid falling into.
- [ ] **Loose suspension bridges** span select chasms; driving across them visibly sags/sways the cockpit and reduces vehicle speed.
- [ ] Stalling or losing too much speed on a loose bridge causes it to collapse/drop the jeep into the chasm, immediately triggering **`GAME OVER`**.
- [ ] A **Goal Flag** stands visibly ahead at the end of the course.

### HUD & Scoring
- [ ] The HUD continuously displays the **fuel gauge**, **distance traveled (in meters)**, and **score**.
- [ ] Driving forward increases distance and adds **`+1` point per meter traveled**; reversing does not double-count meters already traveled.
- [ ] Collecting a fuel canister adds **`+50` points** immediately.
- [ ] Reaching the goal flag awards **`+500` points** plus a fuel bonus equal to **`remaining fuel % × 10`**.

### Win, Loss & Restart
- [ ] Reaching the **Goal Flag** while alive immediately ends the run in **Victory** and displays the final score breakdown.
- [ ] Letting **fuel hit `0`** immediately triggers **Game Over**.
- [ ] Flipping the jeep past roughly **`150°`** of rotation immediately triggers **Game Over**.
- [ ] Falling into a **gap/pit** immediately triggers **Game Over**.
- [ ] There are **no lives** — every loss ends the run immediately.
- [ ] Pressing **`Space`** or clicking the **`Restart`** button on Game Over (or Victory) instantly resets the jeep, fuel (`100%`), distance (`0 m`), score (`0`), and pickups for a fresh run without re-prompting camera permissions.
