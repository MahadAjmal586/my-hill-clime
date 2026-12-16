# AGENTS.md — Terrain Run Project Rules

Follow these rules for every task in this repository:

## 1. Tech Stack
- Use **plain HTML, CSS, and JavaScript only**.
- **No third-party libraries, no frameworks, and no build step.**
- The game must run directly in a browser from static files.

## 2. Specification First
- **Read `GAME_SPEC.md` before making any change.**
- **Do not change `GAME_SPEC.md`** unless the user explicitly asks to modify it.

## 3. Change Discipline
- **Make one change at a time and explain it first** before editing files.
- **Do not remove working features** unless explicitly instructed.
- **Keep the game playable after every milestone.** Never leave the project in a broken or unrunnable state between milestones.

## 4. Configuration & Structure
- Keep gameplay, physics, terrain, and scoring **tuning values in a `CONFIG` object at the top of `script.js`** (not scattered as magic numbers across the codebase).

## 5. Verification & Testing
- **Test changed features before reporting a task as done** (verify behavior, controls, scoring, win/loss states, and check for console/runtime errors).

## 6. Security & Privacy
- **No secrets, credentials, API keys, or private files** anywhere in the repository.
