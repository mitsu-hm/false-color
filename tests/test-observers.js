// tests/test-observers.js
const assert = require('assert');
const { ChromaticSentinel, LumenHound, ContrastEngine, PerceptualDebtEngine } = require('../js/observers.js');

console.log('Testing Observer Security Systems & Perceptual Debt...');

// 1. Chromatic Sentinel tests (Hue classification)
const sentinel = new ChromaticSentinel({
  name: 'Alpha Sentinel',
  forbiddenHueMin: 0,
  forbiddenHueMax: 45 // Amber/Red alert
});

// Pure Red (H=0, S=1, V=1) -> alert!
const alertRed = sentinel.evaluate({ r: 1, g: 0, b: 0 });
assert.strictEqual(alertRed.detected, true, 'Red should trigger Sentinel');
assert.strictEqual(alertRed.sensor, 'Chromatic Sentinel');

// Dim Red (H=0, S=1, V=0.3) -> STILL ALERT (Sentinel ignores brightness!)
const dimRed = sentinel.evaluate({ r: 0.3, g: 0, b: 0 });
assert.strictEqual(dimRed.detected, true, 'Dim Red must still trigger Sentinel');

// Cyan (H=180, S=1, V=1) -> SAFE
const safeCyan = sentinel.evaluate({ r: 0, g: 1, b: 1 });
assert.strictEqual(safeCyan.detected, false, 'Cyan should be safe for Sentinel');

console.log('✓ Chromatic Sentinel tests passed');

// 2. Lumen Hound tests (Luminance threshold)
const hound = new LumenHound({
  name: 'Beta Hound',
  luminanceThreshold: 0.40
});

// Full White (Y = 1.0) -> ALERT
const alertWhite = hound.evaluate({ r: 1, g: 1, b: 1 });
assert.strictEqual(alertWhite.detected, true, 'White exceeds luminance threshold');

// Pure Red (Y = 0.2126) -> SAFE for Hound! (Demonstrating Hue vs Luminance decoupling)
const redForHound = hound.evaluate({ r: 1, g: 0, b: 0 });
assert.strictEqual(redForHound.detected, false, 'Red Y=0.2126 is below Hound threshold 0.40');

// Pure Green (Y = 0.7152) -> ALERT for Hound!
const greenForHound = hound.evaluate({ r: 0, g: 1, b: 0 });
assert.strictEqual(greenForHound.detected, true, 'Green Y=0.7152 exceeds Hound threshold');

console.log('✓ Lumen Hound tests passed');

// 3. Contrast Engine tests (Local Contrast difference)
const contrastEngine = new ContrastEngine({
  name: 'Delta Contrast',
  contrastThreshold: 0.35
});

// Target White (Y=1.0) on Black background (Y=0.0) -> Delta C = 1.0 -> ALERT
const highContrast = contrastEngine.evaluate({ r: 1, g: 1, b: 1 }, { r: 0, g: 0, b: 0 });
assert.strictEqual(highContrast.detected, true, 'White on Black exceeds contrast threshold');

// Target Gray (Y=0.5) on Gray background (Y=0.45) -> Delta C = 0.05 -> SAFE
const lowContrast = contrastEngine.evaluate({ r: 0.5, g: 0.5, b: 0.5 }, { r: 0.45, g: 0.45, b: 0.45 });
assert.strictEqual(lowContrast.detected, false, 'Matching target and background is safe');

console.log('✓ Contrast Engine tests passed');

// 4. Perceptual Debt Engine
const debtEngine = new PerceptualDebtEngine({
  baseAmbient: { r: 0.1, g: 0.1, b: 0.1 },
  compensationFactor: 0.5
});

// When emitters are reduced from full power (1.0) to 0.2, the facility compensator kicks in
const ambientComp = debtEngine.calculateCompensatedBackground(
  { r: 0.2, g: 0.2, b: 0.2 }, // primary light dropped
  { r: 0.1, g: 0.1, b: 0.1 }  // base wall material
);
assert(ambientComp.r > 0.1, 'Background must brighten when foreground is dimmed (Perceptual Debt)');

console.log('✓ Perceptual Debt tests passed');

console.log('ALL OBSERVER TESTS PASSED SUCCESSFULLY!');
