// js/level-data.js
/**
 * FALSE COLOR - Level Data & Chambers
 * Defines tile geometry, light emitters, filter slots, observer cameras,
 * background shifters, artifacts, exits, and win/par criteria.
 */

const LevelData = [
  // =========================================================================
  // LEVEL 1: THE OBJECT THAT MUST NOT EXIST (Prototype 0.1)
  // Principle: Decoupling Hue from Luminance
  // Observers: Chromatic Sentinel (Red/Amber alert) & Lumen Hound (Y > 0.40)
  // =========================================================================
  {
    id: 1,
    name: "01. The Object That Must Not Exist",
    subtitle: "Chamber 01 // Optical Heist",
    briefing: "The prototype artifact is monitored by a Chromatic Sentinel (detects Red/Amber 0°-42°) and a Lumen Hound (detects Y > 0.40). Decouple hue from brightness using the optical terminal to make the artifact undetectable before extraction.",
    gridWidth: 16,
    gridHeight: 12,
    playerStart: { x: 2, y: 10 },
    exit: { x: 14, y: 2, w: 1, h: 2 },
    artifact: {
      x: 8,
      y: 5,
      name: "Resonance Prism",
      collected: false,
      baseColor: { r: 1.0, g: 0.65, b: 0.0 } // Initial amber
    },
    shard: { x: 14, y: 10, collected: false }, // Optional discovery shard
    parMoves: 18,
    parTimeSeconds: 45,

    // Map: 1 = Wall, 0 = Floor, 2 = Glass, 3 = Shifter tile
    layout: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1],
      [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1], // Exit at (14, 2)
      [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1],
      [1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,1],
      [1,0,0,0,0,0,0,3,0,0,0,0,0,0,0,1], // (8, 5) artifact on shifter tile (3)
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1],
      [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1],
      [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1],
      [1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1], // Player start (2, 10), Shard (14, 10)
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ],

    // Background tile options for shifter at (8, 5)
    shifters: [
      {
        x: 8,
        y: 5,
        panelState: 0, // 0: Dark Carbon, 1: Ceramic Gray, 2: Bone White
        panels: [
          { name: "Dark Carbon", color: { r: 0.08, g: 0.09, b: 0.11 } },
          { name: "Ceramic Gray", color: { r: 0.35, g: 0.37, b: 0.40 } },
          { name: "Bone White", color: { r: 0.85, g: 0.87, b: 0.90 } }
        ]
      }
    ],

    // Light Emitters
    emitters: [
      {
        id: "emitter_1",
        x: 8,
        y: 1,
        dir: "south",
        targetX: 8,
        targetY: 5,
        r: 1.0,
        g: 0.65,
        b: 0.0, // Initial Amber
        power: 1.0,
        availableColors: [
          { name: "Amber (Default)", r: 1.0, g: 0.65, b: 0.0 },
          { name: "Deep Red", r: 1.0, g: 0.05, b: 0.05 },
          { name: "Emerald Green", r: 0.05, g: 0.50, b: 0.10 },
          { name: "Laser Cyan", r: 0.05, g: 0.45, b: 0.55 },
          { name: "Dim Blue", r: 0.10, g: 0.15, b: 0.65 }
        ],
        currentColorIndex: 0
      }
    ],

    // Filter Slots in the room
    filterSlots: [],
    looseFilters: [],

    // Observers
    observers: [
      {
        type: "sentinel",
        name: "Sentinel-01",
        x: 4,
        y: 1,
        angle: Math.PI / 4,
        fov: Math.PI / 3,
        range: 350,
        forbiddenHueMin: 0,
        forbiddenHueMax: 42
      },
      {
        type: "hound",
        name: "Lumen-01",
        x: 12,
        y: 1,
        angle: 3 * Math.PI / 4,
        fov: Math.PI / 3,
        range: 350,
        luminanceThreshold: 0.42
      }
    ],

    perceptualDebt: false
  },

  // =========================================================================
  // LEVEL 2: THE RED ROOM
  // Principle: Additive RGB Superposition
  // Observers: Chromatic Sentinel (Pure Red alert) & Lumen Hound
  // =========================================================================
  {
    id: 2,
    name: "02. The Red Room",
    subtitle: "Chamber 02 // Additive Synthesis",
    briefing: "The optical vault lock requires illumination at hue ~60° (Yellow). You possess independent Red and Green spotlights. Recombine both beams on the receptor to synthesize Yellow light, bypassing the Red-sensitive Sentinel while keeping luminance under control.",
    gridWidth: 16,
    gridHeight: 12,
    playerStart: { x: 2, y: 6 },
    exit: { x: 14, y: 6, w: 1, h: 2 },
    artifact: {
      x: 8,
      y: 6,
      name: "Solar Core",
      collected: false,
      baseColor: { r: 1.0, g: 0.0, b: 0.0 }
    },
    shard: { x: 8, y: 1, collected: false },
    parMoves: 22,
    parTimeSeconds: 50,

    layout: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,1,0,0,0,1,0,0,0,0,0,1],
      [1,0,0,0,0,1,0,0,0,1,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,1,1,0,0,0,0,0,0,0,0,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,3,0,0,0,0,0,0,0,1], // (8, 6) artifact
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,1,1,0,0,0,0,0,0,0,0,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,1,0,0,0,1,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ],

    shifters: [
      {
        x: 8,
        y: 6,
        panelState: 0,
        panels: [
          { name: "Dark Carbon", color: { r: 0.08, g: 0.09, b: 0.11 } },
          { name: "Titanium Gray", color: { r: 0.40, g: 0.42, b: 0.45 } }
        ]
      }
    ],

    emitters: [
      {
        id: "emitter_red",
        x: 5,
        y: 3,
        dir: "southeast",
        targetX: 8,
        targetY: 6,
        r: 0.8,
        g: 0.0,
        b: 0.0,
        active: true,
        toggleable: true
      },
      {
        id: "emitter_green",
        x: 11,
        y: 3,
        dir: "southwest",
        targetX: 8,
        targetY: 6,
        r: 0.0,
        g: 0.7,
        b: 0.0,
        active: false,
        toggleable: true
      }
    ],

    filterSlots: [],
    looseFilters: [],

    observers: [
      {
        type: "sentinel",
        name: "Sentinel-Crimson",
        x: 8,
        y: 11,
        angle: -Math.PI / 2,
        fov: Math.PI / 4,
        range: 350,
        forbiddenHueMin: 345,
        forbiddenHueMax: 25 // Pure Red alert!
      },
      {
        type: "hound",
        name: "Lumen-Watch",
        x: 14,
        y: 1,
        angle: 3 * Math.PI / 4,
        fov: Math.PI / 3,
        range: 380,
        luminanceThreshold: 0.75
      }
    ],

    perceptualDebt: false
  },

  // =========================================================================
  // LEVEL 3: THE FILTER LIE & PERCEPTUAL DEBT
  // Principle: Subtractive CMY Filtering + Contrast + Perceptual Debt
  // Observers: Chromatic Sentinel, Lumen Hound, and Contrast Engine!
  // =========================================================================
  {
    id: 3,
    name: "03. The Filter Lie",
    subtitle: "Chamber 03 // Multi-Observer Perceptual Debt",
    briefing: "All three observers watch this chamber. A high-powered white beam illuminates the artifact. Inserting a Cyan filter absorbs Red frequencies, but dimming the beam triggers facility Perceptual Debt: background tiles will auto-brighten, alerting the Contrast Engine unless you counter-shift the surrounding wall materials!",
    gridWidth: 16,
    gridHeight: 12,
    playerStart: { x: 2, y: 9 },
    exit: { x: 14, y: 2, w: 1, h: 2 },
    artifact: {
      x: 8,
      y: 6,
      name: "Prismatic Eye",
      collected: false,
      baseColor: { r: 1.0, g: 0.2, b: 0.2 }
    },
    shard: { x: 14, y: 10, collected: false },
    parMoves: 26,
    parTimeSeconds: 65,

    layout: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1],
      [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1],
      [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1],
      [1,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,3,0,0,0,0,1,1,0,1], // (8, 6) artifact on shifter (3)
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1],
      [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ],

    shifters: [
      {
        x: 8,
        y: 6,
        panelState: 0,
        panels: [
          { name: "Dark Carbon", color: { r: 0.08, g: 0.09, b: 0.11 } },
          { name: "Titanium Slate", color: { r: 0.38, g: 0.40, b: 0.42 } },
          { name: "Matte Ceramic", color: { r: 0.65, g: 0.67, b: 0.70 } }
        ]
      }
    ],

    emitters: [
      {
        id: "emitter_main",
        x: 8,
        y: 2,
        dir: "south",
        targetX: 8,
        targetY: 6,
        r: 1.0,
        g: 0.4,
        b: 0.4, // Initial bright reddish beam
        active: true,
        toggleable: false
      }
    ],

    // Optical filter slots placed between emitter and artifact
    filterSlots: [
      {
        id: "slot_1",
        x: 8,
        y: 4,
        installedFilter: null, // 'cyan', 'magenta', 'yellow', or null
        label: "Filter Housing Alpha"
      }
    ],

    // Loose filters player can pick up in the room
    looseFilters: [
      { id: "filter_cyan", type: "cyan", x: 4, y: 3, held: false },
      { id: "filter_yellow", type: "yellow", x: 12, y: 3, held: false }
    ],

    observers: [
      {
        type: "sentinel",
        name: "Sentinel-Prime",
        x: 3,
        y: 2,
        angle: Math.PI / 4,
        fov: Math.PI / 3,
        range: 360,
        forbiddenHueMin: 350,
        forbiddenHueMax: 30 // Red band
      },
      {
        type: "hound",
        name: "Hound-Vigil",
        x: 13,
        y: 2,
        angle: 3 * Math.PI / 4,
        fov: Math.PI / 3,
        range: 360,
        luminanceThreshold: 0.45
      },
      {
        type: "contrast",
        name: "Contrast-Matrix",
        x: 8,
        y: 10,
        angle: -Math.PI / 2,
        fov: Math.PI / 3,
        range: 360,
        contrastThreshold: 0.32
      }
    ],

    perceptualDebt: true,
    perceptualDebtFactor: 0.5
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = LevelData;
} else if (typeof window !== 'undefined') {
  window.LevelData = LevelData;
}
