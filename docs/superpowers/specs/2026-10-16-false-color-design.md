# FALSE COLOR — Game Design Specification

**Date**: 2026-10-16  
**Status**: Approved Design  
**Platform**: Web (HTML5 Canvas + Vanilla JavaScript + Web Audio API)  
**Reference Document**: FALSE COLOR Complete Game Design Bible and Build Roadmap (v1.0)

---

## 1. Executive Summary & Vision

**FALSE COLOR** is a 2D perception-stealth puzzle game set in an optical research facility guarded by three fictional observer security systems. Each security system inspects the scene through a different visual rule:
1. **Chromatic Sentinel**: Hue classification.
2. **Lumen Hound**: Luminance / brightness threshold.
3. **Contrast Engine**: Local target-to-background contrast.

The core gameplay centers on manipulating illumination, optical filters, and environmental context so that the player and target object satisfy conflicting observer constraints. Rather than a simple color-matching puzzle, the signature mechanic **Perceptual Debt** creates deterministic secondary consequences: altering the scene to fool one sensor causes compensations that risk exposing targets to another sensor.

---

## 2. Mathematical Color & Perception Model

All color operations use a unified, testable color system (`ColorModel`):

### 2.1 Color Representation
- **Linear sRGB**: Channels $R, G, B \in [0.0, 1.0]$.
- **HSV Color Space**:
  - Hue $H \in [0^\circ, 360^\circ)$
  - Saturation $S \in [0.0, 1.0]$
  - Value $V = \max(R, G, B) \in [0.0, 1.0]$
- **Photometric Relative Luminance** (linear sRGB formula from design bible):
  $$Y = 0.2126 \cdot R + 0.7152 \cdot G + 0.0722 \cdot B$$

### 2.2 Additive RGB Light Superposition
Light from multiple emitters combines additively on surfaces:
$$C_{\text{surface}} = \text{clamp}\left(C_{\text{base}} \cdot \text{ambient} + \sum_{i} C_{\text{emitter}, i} \cdot T_{\text{filter}, i}\right)$$
- Red + Green $\rightarrow$ Yellow
- Green + Blue $\rightarrow$ Cyan
- Blue + Red $\rightarrow$ Magenta
- Red + Green + Blue $\rightarrow$ White

### 2.3 Subtractive CMY Optical Filtering
Filters selectively absorb specific wavelengths / channels (transmittance $T \in [0.0, 1.0]^3$):
- **Cyan Filter**: Transmits Green and Blue, absorbs Red: $T_{\text{cyan}} = (0.05, 1.0, 1.0)$
- **Magenta Filter**: Transmits Red and Blue, absorbs Green: $T_{\text{magenta}} = (1.0, 0.05, 1.0)$
- **Yellow Filter**: Transmits Red and Green, absorbs Blue: $T_{\text{yellow}} = (1.0, 1.0, 0.05)$
- Stacking filters compounds absorption multiplicatively: $T_{\text{combined}} = T_1 \odot T_2$.

### 2.4 Local Contrast Metric
Contrast is measured between target perceived luminance $Y_{\text{target}}$ and surrounding background luminance $Y_{\text{bg}}$:
$$\Delta C = |Y_{\text{target}} - Y_{\text{bg}}|$$
Or normalized Weber contrast $C_W = \frac{|Y_{\text{target}} - Y_{\text{bg}}|}{\max(Y_{\text{bg}}, 0.05)}$.

---

## 3. Observer Security Systems

| Observer | Sensing Parameter | Detection Rule | Safe / Alert Condition |
| :--- | :--- | :--- | :--- |
| **Chromatic Sentinel** | Hue $H \in [0^\circ, 360^\circ)$ | Targets with hue inside forbidden band $[H_{\min}, H_{\max}]$ (e.g. Amber/Red: $0^\circ \le H \le 45^\circ$) | Safe if hue outside forbidden band or saturation $S < 0.1$ |
| **Lumen Hound** | Relative Luminance $Y$ | Targets with luminance exceeding threshold $Y > Y_{\text{alert}}$ (e.g. $Y > 0.45$) | Safe if $Y \le Y_{\text{alert}}$ |
| **Contrast Engine** | Local Contrast $\Delta C$ | Targets where visual difference from background exceeds $\Delta C > C_{\text{alert}}$ (e.g. $\Delta C > 0.35$) | Safe if $\Delta C \le C_{\text{alert}}$ |

### Perceptual Debt Mechanic
When lighting or power levels are shifted (e.g. turning off a bright amber emitter to evade the Lumen Hound), the facility's auxiliary compensator kicks in:
- Dimming the target dims foreground lights but causes background panels to brighten, dramatically spiking the Contrast Engine's $\Delta C$.
- The player must anticipate this reaction and alter background panel tiles or insert optical filters to keep all 3 sensors suppressed simultaneously.

---

## 4. Player Mechanics & Game Loop

### 4.1 Player Verbs
1. **Move**: Smooth top-down 8-way / cardinal movement with collision against walls and security barriers.
2. **Recompose Light (Terminal)**: Interact with RGB light emitters (toggle Red, Green, Blue channels, change beam direction or intensity).
3. **Filter Light (Filter Slot)**: Pick up and place Cyan, Magenta, or Yellow filter cartridges into beam paths.
4. **Rewrite Context (Background Shifter)**: Rotate or switch wall/floor backing tiles between dark carbon, neutral gray, and light ceramic to control background luminance $Y_{\text{bg}}$.
5. **Inspect & Spectral Lens**:
   - `[TAB]` or buttons `[1]`, `[2]`, `[3]` toggle Spectral Lens overlays:
     - `1: Normal` (natural rendered linear sRGB)
     - `2: Chromatic Sentinel` (hue false-color visualization with alert zones highlighted in neon red)
     - `3: Lumen Hound` (thermal grayscale/heatmap luminance intensity gradient)
     - `4: Contrast Engine` (high-pass edge difference visualization)
   - Real-time diagnostic telemetry HUD panel showing Target RGB bar, Hue angle, Luminance value $Y$, Contrast $\Delta C$, and sensor threat levels.
6. **Steal Artifact & Escape**: Once sensors are fooled, grab the optical prism artifact and reach the extraction door.

### 4.2 Win, Fail & Retry Loop
- **Detection**: If any observer detects the target/player while in its active field of view, the alert meter charges. At 100%, security lockdown triggers.
- **Recoverable Failure & Instant Restart**: `[R]` instantly resets the room state in 0.1s without page reloads.
- **Victory Condition**: Artifact acquired + Player reaches Exit zone without triggering lockdown.
- **Medals / Scoring**: Completion Medal, Interaction Efficiency Medal (moves/actions budget), and Discovery (optional Prism Shard pickup).

---

## 5. Authored Levels (Scope: 3 Polished Levels)

### Level 1: "The Object That Must Not Exist" (Prototype 0.1)
- **Concept**: Teach difference between Hue ($H$) and Luminance ($Y$).
- **Active Observers**: Chromatic Sentinel (detects Red/Amber $0^\circ-40^\circ$) + Lumen Hound (detects $Y > 0.40$).
- **Puzzle**: The artifact sits under an amber beam. Dimming the beam completely makes it impossible to retrieve because the door sensor requires optical charge, but shifting the light to pure green or cyan keeps luminance low ($Y_{\text{cyan}} \approx 0.78$ vs green/blue combinations) while steering hue away from the forbidden red zone.

### Level 2: "The Red Room" (Additive RGB Superposition)
- **Concept**: Additive light combination.
- **Active Observers**: Chromatic Sentinel (detects Pure Red $340^\circ-20^\circ$) + Lumen Hound.
- **Puzzle**: Redirect red and green spotlights to converge onto the artifact receptor, synthesizing yellow light ($55^\circ-65^\circ$ hue) which bypasses the red-sensitive Sentinel and provides the exact photon count required to open the security vault.

### Level 3: "The Filter Lie & Perceptual Debt" (CMY Filters + Contrast Engine)
- **Concept**: Subtractive filtering + Context contrast + Perceptual Debt compensation.
- **Active Observers**: Chromatic Sentinel, Lumen Hound, and Contrast Engine.
- **Puzzle**: Inserting a Cyan filter absorbs red frequencies. However, reducing target luminance trips the facility's ambient compensation, making dark floor tiles glow and spiking the Contrast Engine. The player must manipulate both the filter slot and the background wall panel material (switching background from dark carbon to matching gray) to keep contrast $\Delta C \le 0.25$.

---

## 6. Visual Direction & UI Aesthetics

- **Color Palette**:
  - Background & Walls: Graphite (`#121418`), Charcoal (`#1a1d24`), Steel Trim (`#2d323f`)
  - Accent Beams: Laser Cyan (`#00f0ff`), Vivid Magenta (`#ff0077`), Amber Yellow (`#ffb700`), Acid Green (`#00ff66`)
  - Typography: Geometric sans-serif (`Space Grotesk` / `Outfit` / `Inter`), crisp monospace for telemetry readouts (`JetBrains Mono` / `Fira Code`).
- **Sound Design**:
  - Web Audio procedural synthesizer generating futuristic hums, click feedback for optical filters, resonant hum for light beams, alarm sirens on detection, and victory chime.

---

## 7. Architecture & Code Structure

The game is organized as a clean, modular vanilla web application in `c:\Users\Admin\Projects\speedo`:
```
speedo/
├── index.html              # Main game container, canvas viewport, telemetry HUD
├── css/
│   └── style.css           # High-end sci-fi cybernetic HUD, dark theme, responsive layout
├── js/
│   ├── color-model.js      # Pure linear sRGB, HSV conversion, luminance, CMY filtering, contrast
│   ├── observers.js        # Sentinel, Lumen Hound, Contrast Engine detection rules
│   ├── audio.js            # Web Audio synthesizer SFX & ambient sound generator
│   ├── level-data.js       # Level 1, 2, 3 geometry, emitters, filters, panels, objectives
│   ├── renderer.js         # Canvas rendering: floor, beams, cones, overlays (Sentinel/Hound/Contrast)
│   └── game.js             # Game loop, player input, interaction, telemetry, state transitions
└── tests/
    └── test-color-model.js # Unit test suite validating color math & observer detection rules
```

---

## 8. Verification & Playtest Acceptance Criteria

1. **Unit Tests**: Complete test runner validating:
   - sRGB to HSV conversion for edge cases ($R=G=B$, pure primaries, zero luminance).
   - Relative luminance matches $Y = 0.2126R + 0.7152G + 0.0722B$.
   - Cyan, Magenta, Yellow subtractive filter math matches expected channel attenuation.
   - Chromatic Sentinel detects hue correctly regardless of brightness.
   - Lumen Hound detects brightness correctly regardless of hue.
   - Contrast Engine detects local background differences correctly.
2. **Browser Playtesting**:
   - Verification using browser subagent: controls, beam interaction, filter placing, overlay switching, artifact pickup, win condition on all 3 levels.
