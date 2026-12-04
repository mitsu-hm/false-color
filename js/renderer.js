// js/renderer.js
/**
 * FALSE COLOR - Canvas 2D Renderer
 * Renders laboratory geometry, light beams with additive superposition,
 * observer scanning cones, interactive terminals/filters, player, and
 * the 4 Spectral Lens vision modes (Normal, Sentinel Hue, Hound Heatmap, Contrast).
 */

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true });
    this.tileSize = 48;
    this.viewMode = 'normal'; // 'normal', 'sentinel', 'hound', 'contrast'
    this.time = 0;

    // Logical game dimensions (grid * tileSize) — the coordinate space all rendering uses
    this.logicalWidth = 768;   // 16 * 48
    this.logicalHeight = 576;  // 12 * 48
    this.renderScale = 1;

    // Initial resize to match container
    this.resizeToContainer();
  }

  /**
   * Resize the canvas buffer to match its CSS display size × devicePixelRatio.
   * All game rendering continues in the logical coordinate space (768×576);
   * ctx.scale() maps that to the physical pixel buffer for crisp output.
   */
  resizeToContainer() {
    const container = this.canvas.parentElement;
    if (!container) return;

    const dpr = window.devicePixelRatio || 1;
    const displayWidth = container.clientWidth;
    const displayHeight = container.clientHeight;

    // Fit logical aspect ratio within the container
    const logicalAspect = this.logicalWidth / this.logicalHeight;
    const containerAspect = displayWidth / displayHeight;

    let fitWidth, fitHeight;
    if (containerAspect > logicalAspect) {
      // Container is wider — fit to height
      fitHeight = displayHeight;
      fitWidth = displayHeight * logicalAspect;
    } else {
      // Container is taller — fit to width
      fitWidth = displayWidth;
      fitHeight = displayWidth / logicalAspect;
    }

    // Set canvas CSS size to the fitted dimensions
    this.canvas.style.width = fitWidth + 'px';
    this.canvas.style.height = fitHeight + 'px';

    // Set canvas buffer to CSS size × devicePixelRatio for crisp rendering
    this.canvas.width = Math.round(fitWidth * dpr);
    this.canvas.height = Math.round(fitHeight * dpr);

    // Store scale: physical pixels per logical pixel
    this.renderScale = (fitWidth * dpr) / this.logicalWidth;
  }


  setViewMode(mode) {
    this.viewMode = mode;
  }

  render(gameState, dt) {
    this.time += dt || 0.016;
    const ctx = this.ctx;
    const level = gameState.level;
    const width = this.canvas.width;
    const height = this.canvas.height;

    // 1. Clear Frame (physical buffer size)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0f1115';
    ctx.fillRect(0, 0, width, height);

    // 2. Apply scale transform: logical coords (768×576) → physical buffer
    ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);

    // 3. Render Floor Grid & Shifters
    this.renderFloor(gameState);

    // 4. Render Wall Architecture
    this.renderWalls(level);

    // 5. Render Exit & Shard
    this.renderExitAndShard(gameState);

    // 6. Render Emitters and Beams (Additive blending)
    this.renderBeams(gameState);

    // 7. Render Filter Slots & Loose Filter Cartridges
    this.renderFilters(gameState);

    // 8. Render Artifact
    this.renderArtifact(gameState);

    // 9. Render Observer Turrets & Scanning Cones
    this.renderObservers(gameState);

    // 10. Render Player Operative
    this.renderPlayer(gameState);

    // 11. Post-processing Spectral Lens Overlays (operates on physical pixel buffer)
    if (this.viewMode !== 'normal') {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.applySpectralOverlay(this.viewMode);
      ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    }

    // 12. Render On-Canvas Prompts / Floating Indicators
    this.renderInGamePrompts(gameState);

    // Reset transform
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  renderFloor(gameState) {
    const ctx = this.ctx;
    const level = gameState.level;
    const ts = this.tileSize;

    for (let y = 0; y < level.gridHeight; y++) {
      for (let x = 0; x < level.gridWidth; x++) {
        const tile = level.layout[y][x];
        const px = x * ts;
        const py = y * ts;

        if (tile !== 1) { // Not wall
          // Base tile
          ctx.fillStyle = '#141820';
          ctx.fillRect(px, py, ts, ts);

          // Subtle panel seam
          ctx.strokeStyle = '#1e2430';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);

          // Corner rivet dots
          ctx.fillStyle = '#2a3242';
          ctx.fillRect(px + 3, py + 3, 2, 2);
          ctx.fillRect(px + ts - 5, py + 3, 2, 2);
          ctx.fillRect(px + 3, py + ts - 5, 2, 2);
          ctx.fillRect(px + ts - 5, py + ts - 5, 2, 2);
        }

        // Shifter Tile (Tile 3)
        if (tile === 3) {
          const shifter = level.shifters.find(s => s.x === x && s.y === y);
          const currentPanel = shifter ? shifter.panels[shifter.panelState] : { color: { r: 0.1, g: 0.1, b: 0.1 } };
          const bgCol = gameState.compensatedBg || currentPanel.color;

          ctx.fillStyle = ColorModel.toRgbString(bgCol);
          ctx.fillRect(px + 4, py + 4, ts - 8, ts - 8);

          // Mechanical frame
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 4, py + 4, ts - 8, ts - 8);

          // Hexagonal center icon
          ctx.fillStyle = 'rgba(0, 240, 255, 0.2)';
          ctx.beginPath();
          ctx.arc(px + ts / 2, py + ts / 2, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  renderWalls(level) {
    const ctx = this.ctx;
    const ts = this.tileSize;

    for (let y = 0; y < level.gridHeight; y++) {
      for (let x = 0; x < level.gridWidth; x++) {
        if (level.layout[y][x] === 1) {
          const px = x * ts;
          const py = y * ts;

          // Wall face
          ctx.fillStyle = '#1a1d24';
          ctx.fillRect(px, py, ts, ts);

          // Top highlight bevel
          ctx.fillStyle = '#2d3340';
          ctx.fillRect(px, py, ts, 4);

          // Bottom shadow
          ctx.fillStyle = '#0a0b0d';
          ctx.fillRect(px, py + ts - 4, ts, 4);

          // Inner bevel border
          ctx.strokeStyle = '#222833';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 2, py + 2, ts - 4, ts - 4);
        }
      }
    }
  }

  renderExitAndShard(gameState) {
    const ctx = this.ctx;
    const level = gameState.level;
    const ts = this.tileSize;

    // Exit Door
    const ex = level.exit.x * ts;
    const ey = level.exit.y * ts;
    const ew = level.exit.w * ts;
    const eh = level.exit.h * ts;

    const isUnlocked = gameState.artifactCollected;
    ctx.fillStyle = isUnlocked ? 'rgba(0, 255, 120, 0.25)' : 'rgba(255, 50, 50, 0.2)';
    ctx.fillRect(ex, ey, ew, eh);

    ctx.strokeStyle = isUnlocked ? '#00ff88' : '#ff4444';
    ctx.lineWidth = 3;
    ctx.strokeRect(ex + 2, ey + 2, ew - 4, eh - 4);

    // Hazard warning text
    ctx.fillStyle = isUnlocked ? '#22c55e' : '#eab308';
    ctx.font = '600 8.65px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isUnlocked ? 'EXTRACTION OPEN' : 'VAULT LOCKED', ex + ew / 2, ey + eh / 2);

    // Optional Discovery Prism Shard
    if (level.shard && !gameState.shardCollected) {
      const sx = level.shard.x * ts + ts / 2;
      const sy = level.shard.y * ts + ts / 2;
      const pulse = Math.sin(this.time * 5) * 3;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(this.time * 2);
      ctx.fillStyle = '#ff00ea';
      ctx.shadowColor = '#ff00ea';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, -10 - pulse);
      ctx.lineTo(8 + pulse, 6);
      ctx.lineTo(-8 - pulse, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  renderBeams(gameState) {
    const ctx = this.ctx;
    const level = gameState.level;
    const ts = this.tileSize;

    ctx.save();
    // Additive light superposition!
    ctx.globalCompositeOperation = 'lighter';

    level.emitters.forEach(emitter => {
      if (emitter.active === false) return;

      const sx = emitter.x * ts + ts / 2;
      const sy = emitter.y * ts + ts / 2;
      const tx = emitter.targetX * ts + ts / 2;
      const ty = emitter.targetY * ts + ts / 2;

      // Filter modulation along path (if passing through filter slot)
      let beamColor = { r: emitter.r, g: emitter.g, b: emitter.b };
      if (gameState.activeFilters && gameState.activeFilters.length > 0) {
        gameState.activeFilters.forEach(f => {
          beamColor = ColorModel.applyFilter(beamColor, f);
        });
      }

      // Outer glow beam
      ctx.strokeStyle = ColorModel.toRgbString(beamColor, 0.35);
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      // Core intense laser beam
      ctx.strokeStyle = ColorModel.toRgbString(beamColor, 0.85);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      // White hot laser center
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    });

    ctx.restore();

    // Render Emitter Housings
    level.emitters.forEach(emitter => {
      const ex = emitter.x * ts;
      const ey = emitter.y * ts;

      ctx.fillStyle = '#2b303c';
      ctx.fillRect(ex + 8, ey + 8, ts - 16, ts - 16);

      const emColor = { r: emitter.r, g: emitter.g, b: emitter.b };
      ctx.fillStyle = emitter.active !== false ? ColorModel.toRgbString(emColor) : '#444';
      ctx.beginPath();
      ctx.arc(ex + ts / 2, ey + ts / 2, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#606a7c';
      ctx.lineWidth = 2;
      ctx.strokeRect(ex + 8, ey + 8, ts - 16, ts - 16);
    });
  }

  renderFilters(gameState) {
    const ctx = this.ctx;
    const level = gameState.level;
    const ts = this.tileSize;

    // Filter Slots
    if (level.filterSlots) {
      level.filterSlots.forEach(slot => {
        const sx = slot.x * ts;
        const sy = slot.y * ts;

        ctx.fillStyle = '#1c212a';
        ctx.fillRect(sx + 6, sy + 6, ts - 12, ts - 12);
        ctx.strokeStyle = slot.installedFilter ? '#00f0ff' : '#495264';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 6, sy + 6, ts - 12, ts - 12);

        if (slot.installedFilter) {
          const filterCol = ColorModel.FILTERS[slot.installedFilter];
          ctx.fillStyle = ColorModel.toRgbString(filterCol, 0.7);
          ctx.fillRect(sx + 10, sy + 10, ts - 20, ts - 20);

          ctx.fillStyle = '#fff';
          ctx.font = '600 8.65px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(slot.installedFilter.toUpperCase()[0], sx + ts / 2, sy + ts / 2 + 3);
        } else {
          ctx.fillStyle = '#64748b';
          ctx.font = '500 8.65px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('SLOT', sx + ts / 2, sy + ts / 2 + 3);
        }
      });
    }

    // Loose Filters on ground
    if (level.looseFilters) {
      level.looseFilters.forEach(lf => {
        if (lf.held) return;
        const lx = lf.x * ts + ts / 2;
        const ly = lf.y * ts + ts / 2;
        const col = ColorModel.FILTERS[lf.type];

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(Math.sin(this.time * 3) * 0.15);

        ctx.fillStyle = ColorModel.toRgbString(col, 0.9);
        ctx.fillRect(-10, -10, 20, 20);

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(-10, -10, 20, 20);

        ctx.fillStyle = '#0f1217';
        ctx.font = '700 8.65px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(lf.type[0].toUpperCase(), 0, 3);

        ctx.restore();
      });
    }
  }

  renderArtifact(gameState) {
    if (gameState.artifactCollected) return;
    const ctx = this.ctx;
    const level = gameState.level;
    const ts = this.tileSize;
    const art = level.artifact;

    const ax = art.x * ts + ts / 2;
    const ay = art.y * ts + ts / 2;
    const targetCol = gameState.targetColor || art.baseColor;
    const floatOffset = Math.sin(this.time * 4) * 4;

    ctx.save();
    ctx.translate(ax, ay + floatOffset);

    // Glowing prism pedestal shadow
    ctx.beginPath();
    ctx.ellipse(0, 14 - floatOffset, 14, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fill();

    // Prism diamond crystal
    ctx.fillStyle = ColorModel.toRgbString(targetCol, 0.9);
    ctx.shadowColor = ColorModel.toRgbString(targetCol);
    ctx.shadowBlur = 15;

    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fill();

    // White crystal facet reflection
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.moveTo(-13, 0);
    ctx.lineTo(13, 0);
    ctx.stroke();

    ctx.restore();
  }

  renderObservers(gameState) {
    const ctx = this.ctx;
    const ts = this.tileSize;

    gameState.activeObservers.forEach(obs => {
      const ox = obs.x * ts + ts / 2;
      const oy = obs.y * ts + ts / 2;
      const range = obs.range || 350;
      const fov = obs.fov || Math.PI / 3;
      const angle = obs.angle + Math.sin(this.time * 1.5) * 0.1; // Gentle camera sweep

      // 1. Sensor Vision Cone
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.arc(ox, oy, range, angle - fov / 2, angle + fov / 2);
      ctx.closePath();

      if (obs.type === 'sentinel') {
        // Amber / Crimson scan cone
        const isAlert = obs.threat > 30;
        ctx.fillStyle = isAlert ? 'rgba(255, 50, 0, 0.22)' : 'rgba(255, 170, 0, 0.12)';
        ctx.fill();
        ctx.strokeStyle = isAlert ? '#ff3300' : '#ffaa00';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (obs.type === 'hound') {
        // Volumetric Blue/White photometric cone
        const isAlert = obs.threat > 30;
        ctx.fillStyle = isAlert ? 'rgba(255, 0, 80, 0.22)' : 'rgba(120, 200, 255, 0.12)';
        ctx.fill();
        ctx.strokeStyle = isAlert ? '#ff0055' : '#78c8ff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (obs.type === 'contrast') {
        // Checkered / Matrix contrast cone
        ctx.fillStyle = 'rgba(0, 255, 180, 0.12)';
        ctx.fill();
        ctx.strokeStyle = '#00ffb4';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.restore();

      // 2. Observer Turret Body
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(angle);

      // Base mount
      ctx.fillStyle = '#1e222a';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3d4454';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Lens barrel
      ctx.fillStyle = '#2f3644';
      ctx.fillRect(4, -4, 12, 8);

      // Optical sensor pupil
      let pupilColor = '#00ff88';
      if (obs.type === 'sentinel') pupilColor = '#ffaa00';
      if (obs.type === 'hound') pupilColor = '#78c8ff';
      if (obs.type === 'contrast') pupilColor = '#00ffb4';
      if (obs.threat > 30) pupilColor = '#ff0044';

      ctx.fillStyle = pupilColor;
      ctx.shadowColor = pupilColor;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(14, 0, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  }

  renderPlayer(gameState) {
    const ctx = this.ctx;
    const p = gameState.player;
    const px = p.x;
    const py = p.y;
    const heading = p.heading || 0;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(heading);

    // Shadow
    ctx.beginPath();
    ctx.arc(0, 2, 13, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();

    // Infiltrator body / stealth suit
    ctx.fillStyle = '#1c222e';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b465c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Helmet / Shoulders
    ctx.fillStyle = '#2a3345';
    ctx.fillRect(-6, -8, 12, 5);

    // Glowing Cyan Visor
    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 6;
    ctx.fillRect(4, -3, 5, 6);

    // If holding a filter cartridge, show it carried on back
    if (gameState.heldFilter) {
      const col = ColorModel.FILTERS[gameState.heldFilter];
      ctx.fillStyle = ColorModel.toRgbString(col);
      ctx.fillRect(-11, -4, 5, 8);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.strokeRect(-11, -4, 5, 8);
    }

    ctx.restore();
  }

  applySpectralOverlay(mode) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255;
      const g = d[i + 1] / 255;
      const b = d[i + 2] / 255;

      if (mode === 'sentinel') {
        // Chromatic Sentinel Hue Map:
        // Highlights hues in HSV spectrum, turns alert hues (red/amber) into bright neon red warning!
        const hsv = ColorModel.rgbToHsv({ r, g, b });
        if (hsv.s > 0.15 && (hsv.h <= 45 || hsv.h >= 340)) {
          d[i] = 255;     // Red alert!
          d[i + 1] = 20;
          d[i + 2] = 40;
        } else {
          // Desaturate non-alert colors
          const lum = Math.round((r * 0.299 + g * 0.587 + b * 0.114) * 160);
          d[i] = lum * 0.6;
          d[i + 1] = lum * 0.8;
          d[i + 2] = lum;
        }
      } else if (mode === 'hound') {
        // Lumen Hound Heatmap:
        // Relative Luminance Y mapped to thermographic color ramp
        const y = ColorModel.getRelativeLuminance({ r, g, b });
        if (y > 0.40) {
          // Dangerous luminance -> White/Yellow/Hot Red
          d[i] = Math.min(255, Math.round(y * 300));
          d[i + 1] = Math.min(255, Math.round((1 - (y - 0.4) * 2) * 255));
          d[i + 2] = 20;
        } else {
          // Safe luminance -> Cool Blue/Cyan shades
          const v = Math.round(y * 255 * 1.5);
          d[i] = Math.round(v * 0.2);
          d[i + 1] = Math.round(v * 0.5);
          d[i + 2] = v;
        }
      } else if (mode === 'contrast') {
        // Contrast Engine Edge Map:
        // Emphasizes high-contrast luminance differentials
        const lum = ColorModel.getRelativeLuminance({ r, g, b });
        const edge = Math.abs(lum - 0.3) > 0.15 ? 255 : 40;
        d[i] = 0;
        d[i + 1] = edge;
        d[i + 2] = Math.round(edge * 0.7);
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // Clean scientific Lens mode banner (Strict golden ratio typography: 8.65px / 14px)
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '500 8.65px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`MODE: ${mode.toUpperCase()} SCANNER`, 14, 20);
  }

  renderInGamePrompts(gameState) {
    const ctx = this.ctx;
    if (gameState.interactionPrompt) {
      ctx.save();
      ctx.fillStyle = '#161a22';
      ctx.strokeStyle = '#363f52';
      ctx.lineWidth = 1;
      
      const x = gameState.player.x;
      const y = gameState.player.y - 32;
      const text = gameState.interactionPrompt;
      // Strict golden ratio base font size: 14px
      ctx.font = '500 14px "JetBrains Mono", monospace';
      const textWidth = ctx.measureText(text).width;

      ctx.fillRect(x - textWidth / 2 - 10, y - 14, textWidth + 20, 24);
      ctx.strokeRect(x - textWidth / 2 - 10, y - 14, textWidth + 20, 24);

      ctx.fillStyle = '#f1f5f9';
      ctx.textAlign = 'center';
      ctx.fillText(text, x, y + 2);
      ctx.restore();
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Renderer;
} else if (typeof window !== 'undefined') {
  window.Renderer = Renderer;
}
