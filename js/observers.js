// js/observers.js
/**
 * FALSE COLOR - Observer Security Systems
 * Implements Chromatic Sentinel, Lumen Hound, Contrast Engine, and Perceptual Debt.
 */

let ColorModelRef;
if (typeof module !== 'undefined' && module.exports) {
  ColorModelRef = require('./color-model.js');
} else if (typeof window !== 'undefined') {
  ColorModelRef = window.ColorModel;
}

class ObserverBase {
  constructor(options = {}) {
    this.name = options.name || 'Observer';
    this.type = options.type || 'base';
    this.x = options.x || 0;
    this.y = options.y || 0;
    this.angle = options.angle || 0; // facing angle in radians
    this.fov = options.fov || Math.PI / 3; // 60 degrees cone
    this.range = options.range || 300;
    this.threat = 0; // 0 to 100%
    this.threatRate = options.threatRate || 40; // % per second
    this.decayRate = options.decayRate || 25; // % per second
    this.enabled = options.enabled !== undefined ? options.enabled : true;
  }

  updateThreat(detected, dt) {
    if (detected) {
      this.threat = Math.min(100, this.threat + this.threatRate * dt);
    } else {
      this.threat = Math.max(0, this.threat - this.decayRate * dt);
    }
    return this.threat;
  }

  reset() {
    this.threat = 0;
  }
}

/**
 * 4.1 Chromatic Sentinel — hue classification
 * Classifies a target according to a configured hue range.
 * Detects targets in a specified hue interval [forbiddenHueMin, forbiddenHueMax].
 * Ignores brightness changes if the hue remains in its forbidden range!
 */
class ChromaticSentinel extends ObserverBase {
  constructor(options = {}) {
    super({ ...options, type: 'sentinel' });
    this.forbiddenHueMin = options.forbiddenHueMin !== undefined ? options.forbiddenHueMin : 0;
    this.forbiddenHueMax = options.forbiddenHueMax !== undefined ? options.forbiddenHueMax : 45;
    this.minSaturation = options.minSaturation !== undefined ? options.minSaturation : 0.15;
  }

  evaluate(targetColor) {
    if (!this.enabled) {
      return { detected: false, sensor: 'Chromatic Sentinel', reason: 'Disabled' };
    }

    const hsv = ColorModelRef.rgbToHsv(targetColor);
    let inHueBand = false;

    if (this.forbiddenHueMin <= this.forbiddenHueMax) {
      inHueBand = hsv.h >= this.forbiddenHueMin && hsv.h <= this.forbiddenHueMax;
    } else {
      // Wraps around 360 (e.g. 340 deg to 20 deg for crimson)
      inHueBand = hsv.h >= this.forbiddenHueMin || hsv.h <= this.forbiddenHueMax;
    }

    // Must have sufficient saturation to qualify as having a distinct hue
    const hasColor = hsv.s >= this.minSaturation && hsv.v > 0.05;
    const detected = inHueBand && hasColor;

    return {
      sensor: 'Chromatic Sentinel',
      detected,
      hue: hsv.h,
      saturation: hsv.s,
      value: hsv.v,
      forbiddenHueMin: this.forbiddenHueMin,
      forbiddenHueMax: this.forbiddenHueMax,
      message: detected 
        ? `FORBIDDEN HUE DETECTED: ${hsv.h.toFixed(1)}° in [${this.forbiddenHueMin}°, ${this.forbiddenHueMax}°]`
        : `Hue safe: ${hsv.h.toFixed(1)}° (outside alert band)`
    };
  }
}

/**
 * 4.2 Lumen Hound — luminance/value threshold
 * Detects targets above a configured brightness or luminance threshold.
 * Does not classify targets by hue alone.
 */
class LumenHound extends ObserverBase {
  constructor(options = {}) {
    super({ ...options, type: 'hound' });
    this.luminanceThreshold = options.luminanceThreshold !== undefined ? options.luminanceThreshold : 0.40;
  }

  evaluate(targetColor) {
    if (!this.enabled) {
      return { detected: false, sensor: 'Lumen Hound', reason: 'Disabled' };
    }

    const y = ColorModelRef.getRelativeLuminance(targetColor);
    const detected = y > this.luminanceThreshold;

    return {
      sensor: 'Lumen Hound',
      detected,
      luminance: Math.round(y * 1000) / 1000,
      threshold: this.luminanceThreshold,
      message: detected
        ? `EXCESSIVE LUMEN DETECTED: Y=${y.toFixed(3)} > max ${this.luminanceThreshold.toFixed(2)}`
        : `Luminance within safe limits: Y=${y.toFixed(3)}`
    };
  }
}

/**
 * 4.3 Contrast Engine — local contrast
 * Detects targets whose visual difference from the local background exceeds a configured threshold.
 */
class ContrastEngine extends ObserverBase {
  constructor(options = {}) {
    super({ ...options, type: 'contrast' });
    this.contrastThreshold = options.contrastThreshold !== undefined ? options.contrastThreshold : 0.35;
  }

  evaluate(targetColor, backgroundColor) {
    if (!this.enabled) {
      return { detected: false, sensor: 'Contrast Engine', reason: 'Disabled' };
    }

    const yTarget = ColorModelRef.getRelativeLuminance(targetColor);
    const yBg = ColorModelRef.getRelativeLuminance(backgroundColor || { r: 0.1, g: 0.1, b: 0.1 });
    const deltaC = Math.abs(yTarget - yBg);
    const detected = deltaC > this.contrastThreshold;

    return {
      sensor: 'Contrast Engine',
      detected,
      deltaC: Math.round(deltaC * 1000) / 1000,
      yTarget: Math.round(yTarget * 1000) / 1000,
      yBg: Math.round(yBg * 1000) / 1000,
      threshold: this.contrastThreshold,
      message: detected
        ? `HIGH CONTRAST ANOMALY: ΔC=${deltaC.toFixed(3)} > max ${this.contrastThreshold.toFixed(2)}`
        : `Local contrast blended: ΔC=${deltaC.toFixed(3)}`
    };
  }
}

/**
 * 6. Signature mechanic — Perceptual Debt
 * A manipulation that solves one detection problem can create a new, predictable problem
 * in the shared environment.
 */
class PerceptualDebtEngine {
  constructor(options = {}) {
    this.baseAmbient = options.baseAmbient || { r: 0.1, g: 0.1, b: 0.1 };
    this.nominalLightPower = options.nominalLightPower || 1.0;
    this.compensationFactor = options.compensationFactor !== undefined ? options.compensationFactor : 0.45;
  }

  /**
   * Calculates dynamic background lighting response based on active foreground emitter power.
   * If player turns down foreground light, facility compensator automatically brightens background tiles.
   */
  calculateCompensatedBackground(foregroundLight, baseTileColor) {
    const yFg = ColorModelRef.getRelativeLuminance(foregroundLight);
    // Deficit between nominal expected power (1.0) and current power
    const deficit = Math.max(0, this.nominalLightPower - yFg);
    // Facility auto-compensates background
    const compensation = deficit * this.compensationFactor;

    return ColorModelRef.clampColor({
      r: (baseTileColor.r || 0.1) + compensation * 0.7,
      g: (baseTileColor.g || 0.1) + compensation * 0.7,
      b: (baseTileColor.b || 0.1) + compensation * 0.7
    });
  }
}

// Export for Node.js test environment or Browser window
const ObserversModule = {
  ObserverBase,
  ChromaticSentinel,
  LumenHound,
  ContrastEngine,
  PerceptualDebtEngine
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ObserversModule;
} else if (typeof window !== 'undefined') {
  window.Observers = ObserversModule;
  window.ChromaticSentinel = ChromaticSentinel;
  window.LumenHound = LumenHound;
  window.ContrastEngine = ContrastEngine;
  window.PerceptualDebtEngine = PerceptualDebtEngine;
}
