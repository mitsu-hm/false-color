# FALSE COLOR — Optical Stealth Puzzle Game

> *"One world. Three eyes. Infinite lies."*

**FALSE COLOR** is a 2D perception-stealth puzzle game built with HTML5 Canvas, Vanilla JavaScript, and the Web Audio API. The game implements real color-theory principles — including linear-light sRGB, photometric relative luminance ($Y = 0.2126R + 0.7152G + 0.0722B$), subtractive CMY optical filtering, and multi-observer perception logic — to create challenging puzzles where you trick different security systems into disagreeing about the same reality.

---

## 🎮 Playable Game

To launch and play the game locally:
```bash
# Start any local HTTP server in the repository root:
python -m http.server 8080
# or: npx serve
```
Open **[http://localhost:8080](http://localhost:8080)** in any modern web browser.

---

## 🕹️ Controls & Verbs

| Action | Controls | Description |
| :--- | :--- | :--- |
| **Move** | `W` `A` `S` `D` or `Arrow Keys` | Move infiltrator operative with collision detection |
| **Interact** | `E` or `Spacebar` | Cycle/toggle light emitters, insert/eject filters, shift background wall tiles, extract artifact |
| **Spectral Lens** | `1` `2` `3` `4` or `Tab` | Switch between 4 diagnostic vision modes |
| **Instant Reset** | `R` | Instantly reset the chamber within 0.1s |
| **Audio Toggle** | Click Header `🔊 Audio` | Toggle procedural Web Audio sound synthesizer |
| **Theory Manual** | Click Header `📖 Theory Manual` | Open optical research briefing dialog |

---

## 👁️ The Three Observer Security Systems

| Observer | Sensing Parameter | Detection Rule | Safe Condition |
| :--- | :--- | :--- | :--- |
| **🔴 Chromatic Sentinel** | Hue $H \in [0^\circ, 360^\circ)$ | Targets with hue inside forbidden band (e.g. Amber/Red $0^\circ-42^\circ$) | Safe if hue is shifted outside forbidden interval (regardless of luminance!) |
| **🟡 Lumen Hound** | Photometric Relative Luminance $Y$ | Targets where $Y > Y_{\text{threshold}}$ (e.g. $Y > 0.42$) | Safe if $Y \le Y_{\text{threshold}}$ (regardless of hue!) |
| **🟢 Contrast Engine** | Local Contrast $\Delta C$ | Targets where visual difference from background exceeds $\Delta C > C_{\text{threshold}}$ (e.g. $0.35$) | Safe if $|\ Y_{\text{target}} - Y_{\text{bg}}\ | \le C_{\text{threshold}}$ |

### ⚡ Signature Mechanic: Perceptual Debt
In advanced chambers (such as Chamber 03), facility compensation circuits are active. Dimming foreground primary lights to satisfy the Lumen Hound causes the facility to automatically brighten background wall panels by an offset. This sudden delta can spike the Contrast Engine unless you counter-shift surrounding wall materials or insert complementary subtractive filters!

---

## 🔬 Mathematical Color Model

1. **Photometric Relative Luminance**:
   $$Y = 0.2126 \cdot R + 0.7152 \cdot G + 0.0722 \cdot B$$
   Demonstrates that Green ($Y \approx 0.7152$) contributes far more perceived brightness than Red ($Y \approx 0.2126$) or Blue ($Y \approx 0.0722$).

2. **Additive Superposition**:
   Light from converging beams combines additively on surfaces:
   - Red + Green $\rightarrow$ Yellow ($\approx 60^\circ$)
   - Green + Blue $\rightarrow$ Cyan ($\approx 180^\circ$)
   - Blue + Red $\rightarrow$ Magenta ($\approx 300^\circ$)

3. **Subtractive CMY Filtering**:
   - **Cyan Filter**: Transmits Green and Blue, absorbs Red: $T = (0.05, 1.0, 1.0)$
   - **Magenta Filter**: Transmits Red and Blue, absorbs Green: $T = (1.0, 0.05, 1.0)$
   - **Yellow Filter**: Transmits Red and Green, absorbs Blue: $T = (1.0, 1.0, 0.05)$
   - Stacking Cyan + Yellow absorbs Red and Blue, passing pure Green light!

---

## 🏛️ Authored Puzzle Chambers

1. **Chamber 01: The Object That Must Not Exist (Prototype 0.1)**
   - *Principle:* Decoupling Hue from Luminance.
   - *Puzzle:* Artifact monitored by Sentinel (Amber/Red alert) and Lumen Hound ($Y > 0.42$). Cycle the light emitter to decouple hue from brightness, extract the resonance prism, and escape.
2. **Chamber 02: The Red Room**
   - *Principle:* Additive RGB Superposition.
   - *Puzzle:* Combine independent Red and Green angled laser beams onto the bypass receptor to synthesize Yellow light ($\sim 60^\circ$), satisfying the optical lock without tripping the Crimson-sensitive Sentinel.
3. **Chamber 03: The Filter Lie & Perceptual Debt**
   - *Principle:* Subtractive CMY Filters + Context Contrast + Perceptual Debt.
   - *Puzzle:* All three observers watch the chamber. Pick up and install Cyan/Yellow filters into beam housings, and counter-shift background carbon/slate tiles to prevent facility ambient compensation from tripping the Contrast Engine.

---

## 🧪 Unit Tests

Run the complete Node.js test suite for color mathematics and observer logic:
```bash
node tests/test-color-model.js
node tests/test-observers.js
```
Expected output:
```
✓ Relative Luminance tests passed
✓ RGB to HSV tests passed
✓ Additive superposition tests passed
✓ Subtractive CMY filtering tests passed
ALL COLOR MODEL TESTS PASSED SUCCESFULLY!
✓ Chromatic Sentinel tests passed
✓ Lumen Hound tests passed
✓ Contrast Engine tests passed
✓ Perceptual Debt tests passed
ALL OBSERVER TESTS PASSED SUCCESSFULLY!
```

---

## 📁 Repository Structure

```
speedo/
├── index.html              # Main game interface and cybernetic telemetry HUD
├── README.md               # Game documentation, theory notes, and controls
├── css/
│   └── style.css           # High-contrast sci-fi styling, telemetry layout, animations
├── js/
│   ├── color-model.js      # Linear sRGB, luminance Y formula, HSV, CMY filter transmittances
│   ├── observers.js        # Chromatic Sentinel, Lumen Hound, Contrast Engine, Perceptual Debt
│   ├── audio.js            # Procedural Web Audio API sound synthesizer
│   ├── level-data.js       # Chambers 1-3 layouts, light emitters, filters, and objectives
│   ├── renderer.js         # Canvas 2D engine with additive beam blending & 4 Spectral Overlays
│   └── game.js             # Player motion, collisions, state machine, live HUD telemetry
├── tests/
│   ├── test-color-model.js # Unit test suite for color equations and filtering
│   └── test-observers.js   # Unit test suite for sensor rules and perceptual debt
└── docs/
    └── superpowers/
        ├── specs/          # Design specifications (2026-10-16-false-color-design.md)
        └── plans/          # Implementation plans (2026-10-16-false-color-game.md)
```
