// tests/test-color-model.js
const assert = require('assert');
const ColorModel = require('../js/color-model.js');

console.log('Testing ColorModel...');

// 1. Relative Luminance Y = 0.2126R + 0.7152G + 0.0722B
const lumRed = ColorModel.getRelativeLuminance({ r: 1, g: 0, b: 0 });
assert(Math.abs(lumRed - 0.2126) < 0.0001, `Red luminance mismatch: ${lumRed}`);

const lumGreen = ColorModel.getRelativeLuminance({ r: 0, g: 1, b: 0 });
assert(Math.abs(lumGreen - 0.7152) < 0.0001, `Green luminance mismatch: ${lumGreen}`);

const lumBlue = ColorModel.getRelativeLuminance({ r: 0, g: 0, b: 1 });
assert(Math.abs(lumBlue - 0.0722) < 0.0001, `Blue luminance mismatch: ${lumBlue}`);

const lumWhite = ColorModel.getRelativeLuminance({ r: 1, g: 1, b: 1 });
assert(Math.abs(lumWhite - 1.0) < 0.0001, `White luminance mismatch: ${lumWhite}`);

const lumBlack = ColorModel.getRelativeLuminance({ r: 0, g: 0, b: 0 });
assert(Math.abs(lumBlack - 0.0) < 0.0001, `Black luminance mismatch: ${lumBlack}`);

console.log('✓ Relative Luminance tests passed');

// 2. RGB to HSV Conversion
const hsvRed = ColorModel.rgbToHsv({ r: 1, g: 0, b: 0 });
assert(Math.abs(hsvRed.h - 0) < 0.1 && hsvRed.s === 1 && hsvRed.v === 1, 'HSV Red fail');

const hsvYellow = ColorModel.rgbToHsv({ r: 1, g: 1, b: 0 });
assert(Math.abs(hsvYellow.h - 60) < 0.1 && hsvYellow.s === 1 && hsvYellow.v === 1, 'HSV Yellow fail');

const hsvGreen = ColorModel.rgbToHsv({ r: 0, g: 1, b: 0 });
assert(Math.abs(hsvGreen.h - 120) < 0.1 && hsvGreen.s === 1 && hsvGreen.v === 1, 'HSV Green fail');

const hsvCyan = ColorModel.rgbToHsv({ r: 0, g: 1, b: 1 });
assert(Math.abs(hsvCyan.h - 180) < 0.1 && hsvCyan.s === 1 && hsvCyan.v === 1, 'HSV Cyan fail');

const hsvBlue = ColorModel.rgbToHsv({ r: 0, g: 0, b: 1 });
assert(Math.abs(hsvBlue.h - 240) < 0.1 && hsvBlue.s === 1 && hsvBlue.v === 1, 'HSV Blue fail');

const hsvMagenta = ColorModel.rgbToHsv({ r: 1, g: 0, b: 1 });
assert(Math.abs(hsvMagenta.h - 300) < 0.1 && hsvMagenta.s === 1 && hsvMagenta.v === 1, 'HSV Magenta fail');

const hsvGray = ColorModel.rgbToHsv({ r: 0.5, g: 0.5, b: 0.5 });
assert(hsvGray.s === 0 && Math.abs(hsvGray.v - 0.5) < 0.01, 'HSV Gray fail');

console.log('✓ RGB to HSV tests passed');

// 3. Additive Superposition
const mixed = ColorModel.addColors(
  { r: 0.8, g: 0.2, b: 0.0 },
  { r: 0.3, g: 0.9, b: 0.4 }
);
assert.strictEqual(mixed.r, 1.0, 'Additive R clamped to 1.0');
assert.strictEqual(mixed.g, 1.0, 'Additive G clamped to 1.0');
assert(Math.abs(mixed.b - 0.4) < 0.0001, 'Additive B correct');

console.log('✓ Additive superposition tests passed');

// 4. Subtractive CMY Optical Filtering
// Cyan filter absorbs Red, passes Green & Blue
const whiteLight = { r: 1.0, g: 1.0, b: 1.0 };
const throughCyan = ColorModel.applyFilter(whiteLight, 'cyan');
assert(throughCyan.r < 0.1, `Cyan filter should block red: got ${throughCyan.r}`);
assert(throughCyan.g > 0.9, `Cyan filter should pass green: got ${throughCyan.g}`);
assert(throughCyan.b > 0.9, `Cyan filter should pass blue: got ${throughCyan.b}`);

// Yellow filter absorbs Blue, passes Red & Green
const throughYellow = ColorModel.applyFilter(whiteLight, 'yellow');
assert(throughYellow.b < 0.1, `Yellow filter should block blue: got ${throughYellow.b}`);
assert(throughYellow.r > 0.9, `Yellow filter should pass red: got ${throughYellow.r}`);
assert(throughYellow.g > 0.9, `Yellow filter should pass green: got ${throughYellow.g}`);

// Magenta filter absorbs Green, passes Red & Blue
const throughMagenta = ColorModel.applyFilter(whiteLight, 'magenta');
assert(throughMagenta.g < 0.1, `Magenta filter should block green: got ${throughMagenta.g}`);
assert(throughMagenta.r > 0.9, `Magenta filter should pass red: got ${throughMagenta.r}`);
assert(throughMagenta.b > 0.9, `Magenta filter should pass blue: got ${throughMagenta.b}`);

// Stacking Cyan + Yellow = passes Green only
const cyanAndYellow = ColorModel.applyFilter(throughCyan, 'yellow');
assert(cyanAndYellow.r < 0.1 && cyanAndYellow.b < 0.1 && cyanAndYellow.g > 0.9, 'Cyan + Yellow yields Green');

console.log('✓ Subtractive CMY filtering tests passed');

// 5. Local Contrast Calculation
const cDiff = ColorModel.getLocalContrast({ r: 1, g: 1, b: 1 }, { r: 0, g: 0, b: 0 });
assert(Math.abs(cDiff - 1.0) < 0.0001, `Contrast between black and white should be 1.0: got ${cDiff}`);

console.log('ALL COLOR MODEL TESTS PASSED SUCCESFULLY!');
