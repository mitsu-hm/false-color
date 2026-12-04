# FALSE COLOR Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fully playable, aesthetically rich 2D perception-stealth web game ("FALSE COLOR") with accurate color theory (linear sRGB, $Y=0.2126R + 0.7152G + 0.0722B$, CMY subtractive filtering), three distinct observer systems, Perceptual Debt, 3 authored puzzle levels, procedural Web Audio, and a live cybernetic diagnostic HUD.

**Architecture:** A modular client-side web application consisting of a pure mathematical `ColorModel`, independent `Observer` security evaluators, a procedural Web Audio sound synthesizer, an authored `LevelData` suite, an HTML5 Canvas `Renderer` with 4 spectral vision modes, and a `GameController` driving the interactive stealth-puzzle state loop.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph UI ["User Interface & Telemetry HUD"]
        HUD[Diagnostic HUD: Spectrum, Luminance, Contrast]
        Lens[Spectral Lens Controller: Modes 1-4]
    end

    subgraph Core ["Engine Core"]
        Loop[Game State Loop]
        Physics[Player Movement & Collision]
        Debt[Perceptual Debt Compensator]
    end

    subgraph ColorLogic ["Color & Observer System"]
        CM[ColorModel: sRGB, Luminance Y, HSV, CMY Filters]
        Sentinel[Chromatic Sentinel: Hue Classifier]
        Hound[Lumen Hound: Luminance Threshold]
        Engine[Contrast Engine: Local Contrast Delta-C]
    end

    subgraph Media ["Presentation"]
        Canvas[Canvas 2D Renderer & Beam Tracing]
        Audio[Web Audio Synthesizer SFX]
    end

    Loop --> Physics
    Loop --> CM
    CM --> Sentinel
    CM --> Hound
    CM --> Engine
    Loop --> Debt
    Debt --> Engine
    Loop --> HUD
    Lens --> Canvas
    Loop --> Canvas
    Loop --> Audio
```

**Tech Stack:** HTML5, Vanilla JavaScript (ES Modules / standard JS), Canvas 2D API, Web Audio API, Vanilla CSS (cybernetic dark theme). Node.js for CLI unit test execution.

---

### Task 1: Mathematical Color Model & Test Suite

**Files:**
- Create: `c:/Users/Admin/Projects/speedo/js/color-model.js`
- Create: `c:/Users/Admin/Projects/speedo/tests/test-color-model.js`

- [ ] **Step 1: Write the failing color model tests**
Write unit tests covering:
1. Linear sRGB to Relative Luminance: $Y = 0.2126R + 0.7152G + 0.0722B$ (pure Red $\approx 0.2126$, pure Green $\approx 0.7152$, pure Blue $\approx 0.0722$, White $= 1.0$).
2. RGB to HSV: Pure Red $= 0^\circ$, Yellow $= 60^\circ$, Green $= 120^\circ$, Cyan $= 180^\circ$, Blue $= 240^\circ$, Magenta $= 300^\circ$. Saturation & Value boundaries.
3. Additive Superposition: Combining colors with clamp to $[0, 1]$.
4. Subtractive CMY Filtering: Cyan absorbs Red ($T=(0.05, 1.0, 1.0)$), Magenta absorbs Green ($T=(1.0, 0.05, 1.0)$), Yellow absorbs Blue ($T=(1.0, 1.0, 0.05)$).
5. Local Contrast calculation: $|Y_1 - Y_2|$.

- [ ] **Step 2: Run test to verify it fails**
Run: `node tests/test-color-model.js`
Expected: FAIL (cannot find module / functions).

- [ ] **Step 3: Implement `js/color-model.js`**
Implement the mathematical functions cleanly, exporting for both Node.js and browser environments.

- [ ] **Step 4: Run test to verify it passes**
Run: `node tests/test-color-model.js`
Expected: ALL PASS.

- [ ] **Step 5: Commit**
`git add js/color-model.js tests/test-color-model.js && git commit -m "feat: add mathematical color model with linear luminance and CMY filtering"`

---

### Task 2: Three Independent Observers & Perceptual Debt

**Files:**
- Create: `c:/Users/Admin/Projects/speedo/js/observers.js`
- Create: `c:/Users/Admin/Projects/speedo/tests/test-observers.js`

- [ ] **Step 1: Write failing tests for observers**
1. `ChromaticSentinel.evaluate(targetColor)`: triggers alert if hue is within range $[H_{\min}, H_{\max}]$ (e.g. Amber/Red $0^\circ-45^\circ$), regardless of brightness.
2. `LumenHound.evaluate(targetColor)`: triggers alert if $Y > Y_{\text{alert}}$ (e.g. $0.40$), regardless of hue.
3. `ContrastEngine.evaluate(targetColor, backgroundColor)`: triggers alert if local contrast $|Y_{\text{target}} - Y_{\text{bg}}| > C_{\text{alert}}$.
4. `PerceptualDebt.compensate(sceneLighting)`: shifts background luminance when foreground emitters are altered.

- [ ] **Step 2: Run test to verify it fails**
Run: `node tests/test-observers.js`
Expected: FAIL.

- [ ] **Step 3: Implement `js/observers.js`**
Implement `ChromaticSentinel`, `LumenHound`, `ContrastEngine`, and `PerceptualDebtEngine`.

- [ ] **Step 4: Run test to verify it passes**
Run: `node tests/test-observers.js`
Expected: ALL PASS.

- [ ] **Step 5: Commit**
`git add js/observers.js tests/test-observers.js && git commit -m "feat: implement 3 observer detection systems and perceptual debt"`

---

### Task 3: Procedural Web Audio Sound Engine

**Files:**
- Create: `c:/Users/Admin/Projects/speedo/js/audio.js`

- [ ] **Step 1: Implement Web Audio Synthesizer**
Implement browser-native procedural sound generation:
- Ambient low-frequency laboratory hum.
- Optical beam toggle / switch click (high-frequency resonant blip).
- Filter cartridge insertion / slide (swish frequency sweep).
- Observer suspicion tick (increasing warning pulse).
- Lockdown alarm siren (two-tone saw oscillator).
- Artifact acquisition resonance (sparkling harmonic chord).
- Room escape victory fanfare.
- Graceful audio context unlock on first user interaction.

- [ ] **Step 2: Commit**
`git add js/audio.js && git commit -m "feat: implement procedural Web Audio sound synthesizer"`

---

### Task 4: Level Data Specification & Puzzles (Levels 1-3)

**Files:**
- Create: `c:/Users/Admin/Projects/speedo/js/level-data.js`

- [ ] **Step 1: Define authored levels**
1. **Level 1 ("The Object That Must Not Exist" / Prototype 0.1)**:
   - Grid layout ($16 \times 12$).
   - Observers: Chromatic Sentinel (red/amber alert) & Lumen Hound (high luminance alert).
   - Light emitter with selectable red/green/blue channels.
   - Background tile shifter.
   - Teaches decoupling hue from brightness.
2. **Level 2 ("The Red Room")**:
   - Multiple angled beam emitters.
   - Combining Red + Green to synthesize safe Yellow light to satisfy receptor.
   - Lumen Hound active, requiring balanced beam intensity.
3. **Level 3 ("The Filter Lie & Perceptual Debt")**:
   - All 3 observers active.
   - Filter racks (Cyan, Magenta, Yellow cartridges).
   - Perceptual Debt active: dimming primary light forces background compensations, requiring synchronized filter and wall material adjustments.

- [ ] **Step 2: Commit**
`git add js/level-data.js && git commit -m "feat: define level layouts, puzzle entities, and observer setups for levels 1-3"`

---

### Task 5: Canvas 2D Renderer & Spectral Overlays

**Files:**
- Create: `c:/Users/Admin/Projects/speedo/js/renderer.js`

- [ ] **Step 1: Implement Canvas Rendering Pipeline**
1. Room grid, floor tiles, and architectural walls.
2. Light emitters with directional glowing beams, raycasting to blockers.
3. Observer cameras with animated scanning cones:
   - Amber cone for Chromatic Sentinel.
   - Volumetric beam for Lumen Hound.
   - Checkered grid for Contrast Engine.
4. Player sprite with directional indicator and flashlight/sensor indicator.
5. Interactive devices (terminals, filter slots, prism artifact, extraction door).
6. Four view modes:
   - `Normal`: Linear additive light blending.
   - `Chromatic Sentinel Overlay`: False-color hue band visualization.
   - `Lumen Hound Overlay`: Luminance heatmap (grayscale to glowing heat).
   - `Contrast Engine Overlay`: Edge difference visualization.

- [ ] **Step 2: Commit**
`git add js/renderer.js && git commit -m "feat: implement canvas renderer with light tracing and spectral overlays"`

---

### Task 6: UI, Controls & Cybernetic Diagnostic HUD

**Files:**
- Create: `c:/Users/Admin/Projects/speedo/index.html`
- Create: `c:/Users/Admin/Projects/speedo/css/style.css`

- [ ] **Step 1: Create HUD and styling**
- Modern dark sci-fi UI: graphite/charcoal panels with crisp borders, typography (`Inter`, `Space Grotesk`, `JetBrains Mono`).
- Telemetry sidebar:
  - Live Spectrum Analyzer canvas (showing active light distribution).
  - Relative Luminance meter bar with threshold indicator.
  - Contrast ratio gauge with safe/danger zones.
  - Observer threat gauges (Sentinel, Hound, Engine alert percentages).
- Objective panel, interaction prompt (`[E] Interact`), level title, medal badges.
- Spectral mode switcher buttons (`[1] Normal`, `[2] Sentinel`, `[3] Hound`, `[4] Contrast`).
- Instant restart button `[R]`, Level select dropdown, Sound toggle.
- Modal screens for Level Clear (with medal awards & color principle breakdown) and Security Lockdown (failure with retry).

- [ ] **Step 2: Commit**
`git add index.html css/style.css && git commit -m "feat: create responsive cybernetic UI and diagnostic HUD"`

---

### Task 7: Game Controller & State Loop

**Files:**
- Create: `c:/Users/Admin/Projects/speedo/js/game.js`

- [ ] **Step 1: Implement full interactive game controller**
- Keyboard & gamepad/mouse input handling (`WASD` / Arrows, `E` / Space for interaction, `1-4` or `TAB` for Spectral Lens, `R` for instant restart).
- Smooth player motion with bounding-box wall collision.
- Dynamic color calculation at the artifact location based on active emitters and inserted filters.
- Real-time observer evaluation: update suspicion meters, play warning sounds if in danger.
- Perceptual Debt state propagation.
- Interaction logic: toggle light channels, pick up/drop filters, rotate background materials.
- Artifact collection logic: only permitted if target is in "Safe" state.
- Exit door trigger: triggers level victory if artifact is held.
- Medal scoring calculation (time, interactions count, discovery shard).
- Level progression and persistence (localStorage for best times/medals).

- [ ] **Step 2: Commit**
`git add js/game.js && git commit -m "feat: implement game loop, player controller, and progression logic"`

---

### Task 8: Verification, Test Suite & Browser Playtesting

**Files:**
- Test execution & browser validation.

- [ ] **Step 1: Run complete Node unit test suite**
Run: `node tests/test-color-model.js && node tests/test-observers.js`
Verify: All unit tests pass cleanly.

- [ ] **Step 2: Start local static server**
Run: `python -m http.server 8080` (or `npx serve`)

- [ ] **Step 3: Playtest via browser subagent**
- Navigate to `http://localhost:8080`.
- Verify graphics, HUD telemetry, movement, light terminal interaction, filter slot insertion.
- Complete Level 1, retrieve artifact, reach exit.
- Test failure state and instant restart.
- Test Level 2 and Level 3 mechanics.
- Capture screenshots for the user.

- [ ] **Step 4: Final commit and documentation**
Create `README.md` with instructions, color theory breakdown, controls, and architecture.
