// js/color-model.js
/**
 * FALSE COLOR - Color Model Engine
 * Implements linear-light sRGB, photometric luminance, HSV conversion,
 * additive RGB emitter superposition, and subtractive CMY optical filtering.
 */

const ColorModel = {
  // Photometric coefficients for linear sRGB relative luminance
  LUM_R: 0.2126,
  LUM_G: 0.7152,
  LUM_B: 0.0722,

  // Subtractive filter spectral transmittance approximations
  FILTERS: {
    cyan:    { r: 0.05, g: 1.00, b: 1.00, name: 'Cyan' },
    magenta: { r: 1.00, g: 0.05, b: 1.00, name: 'Magenta' },
    yellow:  { r: 1.00, g: 1.00, b: 0.05, name: 'Yellow' }
  },

  /**
   * Clamps color channels to [0.0, 1.0]
   */
  clampColor(c) {
    return {
      r: Math.max(0, Math.min(1, c.r)),
      g: Math.max(0, Math.min(1, c.g)),
      b: Math.max(0, Math.min(1, c.b))
    };
  },

  /**
   * Calculates photometrically accurate Relative Luminance (Y)
   * Y = 0.2126*R + 0.7152*G + 0.0722*B
   */
  getRelativeLuminance(c) {
    const cl = this.clampColor(c);
    return this.LUM_R * cl.r + this.LUM_G * cl.g + this.LUM_B * cl.b;
  },

  /**
   * Converts RGB [0,1] to HSV: H in [0, 360), S in [0, 1], V in [0, 1]
   */
  rgbToHsv(c) {
    const cl = this.clampColor(c);
    const r = cl.r, g = cl.g, b = cl.b;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    let h = 0;
    const s = max === 0 ? 0 : delta / max;
    const v = max;

    if (delta !== 0) {
      if (max === r) {
        h = ((g - b) / delta) % 6;
      } else if (max === g) {
        h = (b - r) / delta + 2;
      } else {
        h = (r - g) / delta + 4;
      }
      h = h * 60;
      if (h < 0) h += 360;
    }

    return { h: Math.round(h * 10) / 10, s: Math.round(s * 1000) / 1000, v: Math.round(v * 1000) / 1000 };
  },

  /**
   * Additive superposition of two or more light sources
   */
  addColors(...colors) {
    let r = 0, g = 0, b = 0;
    for (const c of colors) {
      if (!c) continue;
      r += c.r || 0;
      g += c.g || 0;
      b += c.b || 0;
    }
    return this.clampColor({ r, g, b });
  },

  /**
   * Applies a subtractive optical filter to incoming light
   */
  applyFilter(light, filterKey) {
    if (!filterKey) return { ...light };
    const filter = typeof filterKey === 'string' ? this.FILTERS[filterKey.toLowerCase()] : filterKey;
    if (!filter) return { ...light };

    return this.clampColor({
      r: light.r * filter.r,
      g: light.g * filter.g,
      b: light.b * filter.b
    });
  },

  /**
   * Calculates local contrast between target luminance and background luminance
   */
  getLocalContrast(targetColor, backgroundColor) {
    const yTarget = this.getRelativeLuminance(targetColor);
    const yBg = this.getRelativeLuminance(backgroundColor);
    return Math.abs(yTarget - yBg);
  },

  /**
   * Formats RGB to CSS rgb() or rgba() string
   */
  toRgbString(c, alpha = 1.0) {
    const cl = this.clampColor(c);
    const r = Math.round(cl.r * 255);
    const g = Math.round(cl.g * 255);
    const b = Math.round(cl.b * 255);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  },

  /**
   * Formats RGB to Hex string #rrggbb
   */
  toHexString(c) {
    const cl = this.clampColor(c);
    const hex = (val) => Math.round(val * 255).toString(16).padStart(2, '0');
    return `#${hex(cl.r)}${hex(cl.g)}${hex(cl.b)}`;
  }
};

// Export for Node.js test environment or Browser window
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ColorModel;
} else if (typeof window !== 'undefined') {
  window.ColorModel = ColorModel;
}
