// js/game.js
/**
 * FALSE COLOR - Main Game Controller & Logic Engine
 * Manages player movement, collision, emitter/filter/shifter interactions,
 * observer threat accumulation, perceptual debt, live telemetry, and level states.
 */

class GameController {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.renderer = new Renderer(this.canvas);
    this.spectrumCanvas = document.getElementById('spectrumCanvas');
    this.spectrumCtx = this.spectrumCanvas ? this.spectrumCanvas.getContext('2d') : null;

    this.currentLevelIndex = 0;
    this.gameState = null;
    this.keys = {};
    this.lastTime = 0;
    this.isMuted = false;

    this.initInputs();
    this.initUI();
    this.initTutorial();
    this.loadLevel(0);
    this.drawSpectrumBackground();

    // Resize canvas on window resize to stay crisp
    window.addEventListener('resize', () => this.renderer.resizeToContainer());

    // Start Main Loop
    requestAnimationFrame((t) => this.loop(t));
  }

  loadLevel(levelIndex) {
    this.currentLevelIndex = Math.max(0, Math.min(LevelData.length - 1, levelIndex));
    const rawLevel = LevelData[this.currentLevelIndex];

    // Deep clone level configuration
    const level = JSON.parse(JSON.stringify(rawLevel));

    // Instantiate observers
    const activeObservers = level.observers.map(o => {
      if (o.type === 'sentinel') {
        return new ChromaticSentinel(o);
      } else if (o.type === 'hound') {
        return new LumenHound(o);
      } else if (o.type === 'contrast') {
        return new ContrastEngine(o);
      }
      return new ObserverBase(o);
    });

    // Instantiate Perceptual Debt Engine
    const debtEngine = new PerceptualDebtEngine({
      compensationFactor: level.perceptualDebtFactor || 0.45,
      nominalLightPower: 1.0
    });

    const ts = this.renderer.tileSize;
    this.gameState = {
      level,
      player: {
        x: level.playerStart.x * ts + ts / 2,
        y: level.playerStart.y * ts + ts / 2,
        radius: 14,
        speed: 160, // pixels per second
        heading: 0
      },
      heldFilter: null,
      activeFilters: [],
      artifactCollected: false,
      shardCollected: false,
      moves: 0,
      elapsedTime: 0,
      state: 'playing', // 'playing', 'victory', 'lockdown'
      activeObservers,
      debtEngine,
      targetColor: { r: 1, g: 0.65, b: 0 },
      compensatedBg: { r: 0.1, g: 0.1, b: 0.1 },
      interactionPrompt: null,
      lastMovePos: { x: level.playerStart.x * ts, y: level.playerStart.y * ts }
    };

    // Close any open modals
    this.closeModals();
    this.updateLevelInfo();
    this.updateTelemetry();
  }

  initInputs() {
    window.addEventListener('keydown', (e) => {
      // Audio unlock on user interaction
      if (window.Sound) window.Sound.init();

      this.keys[e.key.toLowerCase()] = true;
      this.keys[e.code] = true;

      // Hotkeys
      if (e.key === 'r' || e.key === 'R') {
        this.loadLevel(this.currentLevelIndex);
      } else if (e.key === '1') {
        this.setLensMode('normal');
      } else if (e.key === '2') {
        this.setLensMode('sentinel');
      } else if (e.key === '3') {
        this.setLensMode('hound');
      } else if (e.key === '4') {
        this.setLensMode('contrast');
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this.cycleLensMode();
      } else if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
        this.handleInteraction();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
      this.keys[e.code] = false;
    });

    // Prevent arrow key scrolling
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    });
  }

  initUI() {
    // Level Select Dropdown
    const levelSelect = document.getElementById('levelSelect');
    if (levelSelect) {
      levelSelect.addEventListener('change', (e) => {
        this.loadLevel(parseInt(e.target.value, 10));
      });
    }

    // Audio Mute Toggle
    const btnSound = document.getElementById('btnSound');
    if (btnSound) {
      btnSound.addEventListener('click', () => {
        if (window.Sound) {
          window.Sound.init();
          const muted = window.Sound.toggleMute();
          btnSound.textContent = muted ? '🔇 Audio: OFF' : '🔊 Audio: ON';
        }
      });
    }

    // Restart Button
    const btnRestart = document.getElementById('btnRestart');
    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        this.loadLevel(this.currentLevelIndex);
      });
    }

    // Lens Mode Buttons
    const modes = ['normal', 'sentinel', 'hound', 'contrast'];
    modes.forEach(mode => {
      const btn = document.getElementById('mode' + mode.charAt(0).toUpperCase() + mode.slice(1));
      if (btn) {
        btn.addEventListener('click', () => this.setLensMode(mode));
      }
    });

    // Theory Manual
    const btnManual = document.getElementById('btnManual');
    const modalManual = document.getElementById('modalManual');
    const btnCloseManual = document.getElementById('btnCloseManual');
    const btnOkManual = document.getElementById('btnOkManual');
    if (btnManual && modalManual) {
      btnManual.addEventListener('click', () => modalManual.classList.add('open'));
      if (btnCloseManual) btnCloseManual.addEventListener('click', () => modalManual.classList.remove('open'));
      if (btnOkManual) btnOkManual.addEventListener('click', () => modalManual.classList.remove('open'));
    }

    // Victory Modal Buttons
    const btnVictoryReplay = document.getElementById('btnVictoryReplay');
    const btnVictoryNext = document.getElementById('btnVictoryNext');
    if (btnVictoryReplay) {
      btnVictoryReplay.addEventListener('click', () => this.loadLevel(this.currentLevelIndex));
    }
    if (btnVictoryNext) {
      btnVictoryNext.addEventListener('click', () => {
        const next = (this.currentLevelIndex + 1) % LevelData.length;
        if (levelSelect) levelSelect.value = next.toString();
        this.loadLevel(next);
      });
    }

    // Lockdown Modal Button
    const btnLockdownRetry = document.getElementById('btnLockdownRetry');
    if (btnLockdownRetry) {
      btnLockdownRetry.addEventListener('click', () => this.loadLevel(this.currentLevelIndex));
    }
  }

  initTutorial() {
    this.tutorialStep = 0;
    this.tutorialVisible = true;
    this.tutorialSteps = [
      {
        tag: "Tutorial // Step 1 of 5: Operative Movement",
        text: "Use <strong>WASD</strong> or <strong>Arrow Keys</strong> to maneuver your operative through the chamber corridors toward the center room."
      },
      {
        tag: "Tutorial // Step 2 of 5: The Spectral Lens",
        text: "Press <strong>[1], [2], [3], [4]</strong> or <strong>Tab</strong> to cycle diagnostic vision modes: Normal, Sentinel Hue, Hound Luminance, and Contrast."
      },
      {
        tag: "Tutorial // Step 3 of 5: Understanding Observers",
        text: "Inspect the sidebar. The <strong>Chromatic Sentinel</strong> flags red/amber hues, while the <strong>Lumen Hound</strong> flags excessive luminance (Y > 0.42). Decoupling hue from brightness is key."
      },
      {
        tag: "Tutorial // Step 4 of 5: Optical Manipulation",
        text: "Approach the light emitter terminal at the top-center. Press <strong>[E]</strong> to cycle through wavelengths until the target is rendered in a safe color (e.g., Laser Cyan)."
      },
      {
        tag: "Tutorial // Step 5 of 5: Artifact Extraction & Escape",
        text: "When all observer badges indicate <strong>SAFE</strong>, walk over to the center prism, press <strong>[E]</strong> to extract it, and escape through the open extraction vault!"
      }
    ];

    const btnToggle = document.getElementById('btnTutorialToggle');
    const btnPrev = document.getElementById('btnTutorialPrev');
    const btnNext = document.getElementById('btnTutorialNext');
    const btnDismiss = document.getElementById('btnTutorialDismiss');

    if (btnToggle) {
      btnToggle.addEventListener('click', () => {
        this.tutorialVisible = !this.tutorialVisible;
        const banner = document.getElementById('tutorialBanner');
        if (banner) banner.style.display = this.tutorialVisible ? 'flex' : 'none';
        btnToggle.classList.toggle('active', this.tutorialVisible);
        if (this.tutorialVisible) this.updateTutorialView();
      });
    }

    if (btnPrev) {
      btnPrev.addEventListener('click', () => {
        if (this.tutorialStep > 0) {
          this.tutorialStep--;
          this.updateTutorialView();
        }
      });
    }

    if (btnNext) {
      btnNext.addEventListener('click', () => {
        if (this.tutorialStep < this.tutorialSteps.length - 1) {
          this.tutorialStep++;
          this.updateTutorialView();
        } else {
          this.tutorialVisible = false;
          const banner = document.getElementById('tutorialBanner');
          if (banner) banner.style.display = 'none';
          if (btnToggle) btnToggle.classList.remove('active');
        }
      });
    }

    if (btnDismiss) {
      btnDismiss.addEventListener('click', () => {
        this.tutorialVisible = false;
        const banner = document.getElementById('tutorialBanner');
        if (banner) banner.style.display = 'none';
        if (btnToggle) btnToggle.classList.remove('active');
      });
    }

    this.updateTutorialView();
  }

  updateTutorialView() {
    const step = this.tutorialSteps[this.tutorialStep];
    const tagElem = document.getElementById('tutorialStepTag');
    const textElem = document.getElementById('tutorialStepText');
    const btnPrev = document.getElementById('btnTutorialPrev');
    const btnNext = document.getElementById('btnTutorialNext');

    if (tagElem && step) tagElem.textContent = step.tag;
    if (textElem && step) textElem.innerHTML = step.text;
    if (btnPrev) btnPrev.style.visibility = this.tutorialStep === 0 ? 'hidden' : 'visible';
    if (btnNext) btnNext.textContent = this.tutorialStep === this.tutorialSteps.length - 1 ? 'Finish ✓' : 'Next Step →';

    // Contextual lens preview for step 2
    if (this.tutorialStep === 1) {
      this.setLensMode('sentinel');
    } else if (this.tutorialStep === 0) {
      this.setLensMode('normal');
    }
  }

  setLensMode(mode) {
    this.renderer.setViewMode(mode);
    const modes = ['normal', 'sentinel', 'hound', 'contrast'];
    modes.forEach(m => {
      const btn = document.getElementById('mode' + m.charAt(0).toUpperCase() + m.slice(1));
      if (btn) {
        if (m === mode) btn.classList.add('active');
        else btn.classList.remove('active');
      }
    });
  }

  cycleLensMode() {
    const modes = ['normal', 'sentinel', 'hound', 'contrast'];
    const current = modes.indexOf(this.renderer.viewMode);
    const next = (current + 1) % modes.length;
    this.setLensMode(modes[next]);
  }

  closeModals() {
    const modalVictory = document.getElementById('modalVictory');
    const modalLockdown = document.getElementById('modalLockdown');
    if (modalVictory) modalVictory.classList.remove('open');
    if (modalLockdown) modalLockdown.classList.remove('open');
  }

  updateLevelInfo() {
    const level = this.gameState.level;
    const missionTitle = document.getElementById('missionTitle');
    const missionObjective = document.getElementById('missionObjective');
    const perceptualDebtBox = document.getElementById('perceptualDebtBox');

    if (missionTitle) missionTitle.textContent = level.name;
    if (missionObjective) missionObjective.textContent = level.briefing;
    if (perceptualDebtBox) {
      perceptualDebtBox.style.display = level.perceptualDebt ? 'flex' : 'none';
    }

    // Adjust threshold markers on meters
    const hound = this.gameState.activeObservers.find(o => o.type === 'hound');
    const contrast = this.gameState.activeObservers.find(o => o.type === 'contrast');

    const lumenMarker = document.getElementById('lumenThresholdMarker');
    if (lumenMarker && hound) {
      lumenMarker.style.left = (hound.luminanceThreshold * 100) + '%';
      lumenMarker.title = `Threshold: ${hound.luminanceThreshold}`;
    }

    const contrastMarker = document.getElementById('contrastThresholdMarker');
    if (contrastMarker && contrast) {
      contrastMarker.style.left = (contrast.contrastThreshold * 100) + '%';
      contrastMarker.title = `Threshold: ${contrast.contrastThreshold}`;
    }
  }

  loop(currentTime) {
    if (!this.lastTime) this.lastTime = currentTime;
    const dt = Math.min(0.1, (currentTime - this.lastTime) / 1000);
    this.lastTime = currentTime;

    if (this.gameState && this.gameState.state === 'playing') {
      this.gameState.elapsedTime += dt;
      this.updatePlayer(dt);
      this.updateColorCalculations();
      this.updateObservers(dt);
      this.updateTelemetry();
    }

    this.renderer.render(this.gameState, dt);
    requestAnimationFrame((t) => this.loop(t));
  }

  updatePlayer(dt) {
    const p = this.gameState.player;
    let dx = 0;
    let dy = 0;

    if (this.keys['w'] || this.keys['arrowup']) dy -= 1;
    if (this.keys['s'] || this.keys['arrowdown']) dy += 1;
    if (this.keys['a'] || this.keys['arrowleft']) dx -= 1;
    if (this.keys['d'] || this.keys['arrowright']) dx += 1;

    if (dx !== 0 && dy !== 0) {
      dx *= 0.7071;
      dy *= 0.7071;
    }

    if (dx !== 0 || dy !== 0) {
      p.heading = Math.atan2(dy, dx);
      const newX = p.x + dx * p.speed * dt;
      const newY = p.y + dy * p.speed * dt;

      // Circle collision against wall grid
      if (!this.checkWallCollision(newX, p.y, p.radius)) {
        p.x = newX;
      }
      if (!this.checkWallCollision(p.x, newY, p.radius)) {
        p.y = newY;
      }

      // Track moves (distance steps)
      const dist = Math.hypot(p.x - this.gameState.lastMovePos.x, p.y - this.gameState.lastMovePos.y);
      if (dist >= this.renderer.tileSize) {
        this.gameState.moves++;
        this.gameState.lastMovePos = { x: p.x, y: p.y };
        if (window.Sound) window.Sound.playFootstep();
      }
    }

    // Check interaction vicinity & exit
    this.checkInteractionPrompts();
    this.checkExit();
    this.checkShard();
  }

  checkWallCollision(px, py, radius) {
    const level = this.gameState.level;
    const ts = this.renderer.tileSize;

    // Check tiles intersecting the player circle
    const minTx = Math.max(0, Math.floor((px - radius) / ts));
    const maxTx = Math.min(level.gridWidth - 1, Math.floor((px + radius) / ts));
    const minTy = Math.max(0, Math.floor((py - radius) / ts));
    const maxTy = Math.min(level.gridHeight - 1, Math.floor((py + radius) / ts));

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (level.layout[ty][tx] === 1) { // Wall
          // Closest point on tile to circle center
          const nearestX = Math.max(tx * ts, Math.min(px, (tx + 1) * ts));
          const nearestY = Math.max(ty * ts, Math.min(py, (ty + 1) * ts));
          const distSq = (px - nearestX) ** 2 + (py - nearestY) ** 2;
          if (distSq < radius * radius) {
            return true;
          }
        }
      }
    }
    return false;
  }

  checkInteractionPrompts() {
    const p = this.gameState.player;
    const level = this.gameState.level;
    const ts = this.renderer.tileSize;
    const interactDist = ts * 1.2;

    this.gameState.interactionPrompt = null;
    this.gameState.nearObject = null;

    // 1. Shifter Pedestal
    if (level.shifters) {
      for (const shifter of level.shifters) {
        const sx = shifter.x * ts + ts / 2;
        const sy = shifter.y * ts + ts / 2;
        if (Math.hypot(p.x - sx, p.y - sy) < interactDist) {
          const nextPanel = shifter.panels[(shifter.panelState + 1) % shifter.panels.length];
          this.gameState.interactionPrompt = `[E] Shift Panel → ${nextPanel.name}`;
          this.gameState.nearObject = { type: 'shifter', data: shifter };
          return;
        }
      }
    }

    // 2. Light Emitters
    if (level.emitters) {
      for (const emitter of level.emitters) {
        const ex = emitter.x * ts + ts / 2;
        const ey = emitter.y * ts + ts / 2;
        if (Math.hypot(p.x - ex, p.y - ey) < interactDist) {
          if (emitter.availableColors) {
            const nextIdx = (emitter.currentColorIndex + 1) % emitter.availableColors.length;
            this.gameState.interactionPrompt = `[E] Cycle Light → ${emitter.availableColors[nextIdx].name}`;
          } else if (emitter.toggleable) {
            this.gameState.interactionPrompt = `[E] Toggle Laser ${emitter.active ? 'OFF' : 'ON'}`;
          }
          this.gameState.nearObject = { type: 'emitter', data: emitter };
          return;
        }
      }
    }

    // 3. Filter Slots
    if (level.filterSlots) {
      for (const slot of level.filterSlots) {
        const sx = slot.x * ts + ts / 2;
        const sy = slot.y * ts + ts / 2;
        if (Math.hypot(p.x - sx, p.y - sy) < interactDist) {
          if (slot.installedFilter) {
            this.gameState.interactionPrompt = `[E] Remove ${slot.installedFilter.toUpperCase()} Filter`;
          } else if (this.gameState.heldFilter) {
            this.gameState.interactionPrompt = `[E] Install ${this.gameState.heldFilter.toUpperCase()} Filter`;
          } else {
            this.gameState.interactionPrompt = `Filter Slot [Empty - Hold Filter to Install]`;
          }
          this.gameState.nearObject = { type: 'filterSlot', data: slot };
          return;
        }
      }
    }

    // 4. Loose Filters
    if (level.looseFilters) {
      for (const lf of level.looseFilters) {
        if (lf.held) continue;
        const lx = lf.x * ts + ts / 2;
        const ly = lf.y * ts + ts / 2;
        if (Math.hypot(p.x - lx, p.y - ly) < interactDist) {
          this.gameState.interactionPrompt = `[E] Pick Up ${lf.type.toUpperCase()} Filter`;
          this.gameState.nearObject = { type: 'looseFilter', data: lf };
          return;
        }
      }
    }

    // 5. Artifact Extraction
    if (!this.gameState.artifactCollected && level.artifact) {
      const ax = level.artifact.x * ts + ts / 2;
      const ay = level.artifact.y * ts + ts / 2;
      if (Math.hypot(p.x - ax, p.y - ay) < interactDist) {
        const canExtract = this.isArtifactSafe();
        if (canExtract) {
          this.gameState.interactionPrompt = `[E] Extract ${level.artifact.name}`;
        } else {
          this.gameState.interactionPrompt = `ALERT: Monitored by Active Observers!`;
        }
        this.gameState.nearObject = { type: 'artifact', data: level.artifact, safe: canExtract };
        return;
      }
    }
  }

  handleInteraction() {
    if (!this.gameState || this.gameState.state !== 'playing') return;
    const near = this.gameState.nearObject;
    if (!near) return;

    this.gameState.moves++;

    if (near.type === 'shifter') {
      const shifter = near.data;
      shifter.panelState = (shifter.panelState + 1) % shifter.panels.length;
      if (window.Sound) window.Sound.playBackgroundShift();
    } else if (near.type === 'emitter') {
      const emitter = near.data;
      if (emitter.availableColors) {
        emitter.currentColorIndex = (emitter.currentColorIndex + 1) % emitter.availableColors.length;
        const col = emitter.availableColors[emitter.currentColorIndex];
        emitter.r = col.r;
        emitter.g = col.g;
        emitter.b = col.b;
      } else if (emitter.toggleable) {
        emitter.active = !emitter.active;
      }
      if (window.Sound) window.Sound.playBeamToggle();
    } else if (near.type === 'filterSlot') {
      const slot = near.data;
      if (slot.installedFilter) {
        // Eject installed filter to player's hands
        this.gameState.heldFilter = slot.installedFilter;
        slot.installedFilter = null;
        if (window.Sound) window.Sound.playFilterSlide();
      } else if (this.gameState.heldFilter) {
        // Install held filter
        slot.installedFilter = this.gameState.heldFilter;
        this.gameState.heldFilter = null;
        if (window.Sound) window.Sound.playFilterSlide();
      }
    } else if (near.type === 'looseFilter') {
      const lf = near.data;
      if (!this.gameState.heldFilter) {
        this.gameState.heldFilter = lf.type;
        lf.held = true;
        if (window.Sound) window.Sound.playFilterSlide();
      }
    } else if (near.type === 'artifact') {
      if (near.safe) {
        this.gameState.artifactCollected = true;
        if (window.Sound) window.Sound.playArtifactGrab();
      } else {
        if (window.Sound) window.Sound.playAlarm();
        const alertObs = this.gameState.activeObservers.find(o => o.lastResult && o.lastResult.detected);
        const reason = alertObs ? alertObs.lastResult.message : 'Artifact optical signature tripped facility lockdown!';
        this.triggerLockdown(`TAMPER ALARM: ${reason}`);
      }
    }

    this.checkInteractionPrompts();
  }

  isArtifactSafe() {
    if (!this.gameState) return false;
    // Safe only if none of the observers currently report detection
    for (const obs of this.gameState.activeObservers) {
      if (obs.lastResult && obs.lastResult.detected) {
        return false;
      }
    }
    return true;
  }

  checkShard() {
    const level = this.gameState.level;
    const p = this.gameState.player;
    const ts = this.renderer.tileSize;
    if (level.shard && !this.gameState.shardCollected) {
      const sx = level.shard.x * ts + ts / 2;
      const sy = level.shard.y * ts + ts / 2;
      if (Math.hypot(p.x - sx, p.y - sy) < p.radius + 12) {
        this.gameState.shardCollected = true;
        if (window.Sound) window.Sound.playArtifactGrab();
      }
    }
  }

  checkExit() {
    const level = this.gameState.level;
    const p = this.gameState.player;
    const ts = this.renderer.tileSize;

    if (this.gameState.artifactCollected) {
      const ex = level.exit.x * ts;
      const ey = level.exit.y * ts;
      const ew = level.exit.w * ts;
      const eh = level.exit.h * ts;

      if (p.x >= ex && p.x <= ex + ew && p.y >= ey && p.y <= ey + eh) {
        this.triggerVictory();
      }
    }
  }

  updateColorCalculations() {
    const level = this.gameState.level;
    if (!level.artifact) return;

    // Gather active filters in slots along beam
    const activeFilters = [];
    if (level.filterSlots) {
      level.filterSlots.forEach(s => {
        if (s.installedFilter) activeFilters.push(s.installedFilter);
      });
    }
    this.gameState.activeFilters = activeFilters;

    // Additive Superposition from all active beams reaching the artifact
    let mixedColor = { r: 0, g: 0, b: 0 };
    level.emitters.forEach(em => {
      if (em.active === false) return;
      let beam = { r: em.r, g: em.g, b: em.b };
      activeFilters.forEach(f => {
        beam = ColorModel.applyFilter(beam, f);
      });
      mixedColor = ColorModel.addColors(mixedColor, beam);
    });

    this.gameState.targetColor = mixedColor;

    // Background tile color on pedestal
    const shifter = level.shifters ? level.shifters.find(s => s.x === level.artifact.x && s.y === level.artifact.y) : null;
    const baseBg = shifter ? shifter.panels[shifter.panelState].color : { r: 0.1, g: 0.1, b: 0.1 };

    // Perceptual Debt auto-compensation
    if (level.perceptualDebt && this.gameState.debtEngine) {
      this.gameState.compensatedBg = this.gameState.debtEngine.calculateCompensatedBackground(
        mixedColor,
        baseBg
      );
    } else {
      this.gameState.compensatedBg = baseBg;
    }
  }

  isPlayerInCone(player, obs) {
    const ts = this.renderer.tileSize;
    const ox = obs.x * ts + ts / 2;
    const oy = obs.y * ts + ts / 2;
    const dx = player.x - ox;
    const dy = player.y - oy;
    const dist = Math.hypot(dx, dy);
    if (dist > (obs.range || 350)) return false;

    // Angle check
    const angleToPlayer = Math.atan2(dy, dx);
    let diff = Math.abs(angleToPlayer - obs.angle);
    while (diff > Math.PI) diff = Math.abs(diff - 2 * Math.PI);
    return diff <= (obs.fov || Math.PI / 3) / 2;
  }

  updateObservers(dt) {
    const observers = this.gameState.activeObservers;
    const target = this.gameState.targetColor;
    const bg = this.gameState.compensatedBg;
    const player = this.gameState.player;

    let highestThreat = 0;
    let lockdownTriggered = false;
    let lockdownReason = '';

    observers.forEach(obs => {
      let result;
      if (obs.type === 'contrast') {
        result = obs.evaluate(target, bg);
      } else {
        result = obs.evaluate(target);
      }
      obs.lastResult = result;

      // Check if player is physically spotted inside the observer's scanning beam
      const playerSpotted = this.isPlayerInCone(player, obs);
      
      // Update threat level: builds when player is spotted in the cone
      obs.updateThreat(playerSpotted, dt);
      if (obs.threat > highestThreat) highestThreat = obs.threat;

      if (obs.threat >= 100) {
        lockdownTriggered = true;
        lockdownReason = `${obs.name} directly spotted operative in optical scan cone!`;
      }
    });

    // Sound alert ticks when operative is under suspicion
    if (highestThreat > 15 && window.Sound) {
      window.Sound.playWarningTick(highestThreat);
    }

    if (lockdownTriggered && this.gameState.state === 'playing') {
      this.triggerLockdown(lockdownReason);
    }
  }

  updateTelemetry() {
    const target = this.gameState.targetColor;
    const bg = this.gameState.compensatedBg;
    const hsv = ColorModel.rgbToHsv(target);
    const lum = ColorModel.getRelativeLuminance(target);
    const contrast = ColorModel.getLocalContrast(target, bg);

    // Color Swatch and Hex
    const swatch = document.getElementById('targetSwatch');
    const targetHex = document.getElementById('targetHex');
    if (swatch) swatch.style.backgroundColor = ColorModel.toRgbString(target);
    if (targetHex) targetHex.textContent = ColorModel.toHexString(target).toUpperCase();

    // R, G, B bars
    const barR = document.getElementById('barR');
    const barG = document.getElementById('barG');
    const barB = document.getElementById('barB');
    const valR = document.getElementById('valR');
    const valG = document.getElementById('valG');
    const valB = document.getElementById('valB');

    if (barR) barR.style.width = (target.r * 100) + '%';
    if (barG) barG.style.width = (target.g * 100) + '%';
    if (barB) barB.style.width = (target.b * 100) + '%';
    if (valR) valR.textContent = target.r.toFixed(2);
    if (valG) valG.textContent = target.g.toFixed(2);
    if (valB) valB.textContent = target.b.toFixed(2);

    // Hue Degrees & Spectrum Indicator
    const hueDegrees = document.getElementById('hueDegrees');
    if (hueDegrees) {
      const hueNames = ['Red', 'Amber', 'Yellow', 'Chartreuse', 'Green', 'Spring', 'Cyan', 'Azure', 'Blue', 'Violet', 'Magenta', 'Rose'];
      const idx = Math.floor(((hsv.h + 15) % 360) / 30);
      hueDegrees.textContent = `${hsv.h.toFixed(1)}° [${hueNames[idx].toUpperCase()}]`;
    }
    this.drawSpectrumCursor(hsv.h);

    // Relative Luminance
    const lumenValue = document.getElementById('lumenValue');
    const lumenBar = document.getElementById('lumenBar');
    const hound = this.gameState.activeObservers.find(o => o.type === 'hound');
    if (lumenValue) lumenValue.textContent = `Y = ${lum.toFixed(3)}`;
    if (lumenBar) {
      lumenBar.style.width = Math.min(100, lum * 100) + '%';
      const isOver = hound && lum > hound.luminanceThreshold;
      if (isOver) lumenBar.classList.add('alert');
      else lumenBar.classList.remove('alert');
    }

    // Local Contrast
    const contrastValue = document.getElementById('contrastValue');
    const contrastBar = document.getElementById('contrastBar');
    const contrastObs = this.gameState.activeObservers.find(o => o.type === 'contrast');
    if (contrastValue) contrastValue.textContent = `ΔC = ${contrast.toFixed(3)}`;
    if (contrastBar) {
      contrastBar.style.width = Math.min(100, contrast * 100) + '%';
      const isOver = contrastObs && contrast > contrastObs.contrastThreshold;
      if (isOver) contrastBar.classList.add('alert');
      else contrastBar.classList.remove('alert');
    }

    // Observer Status Badges
    this.updateObserverBadge('Sentinel', this.gameState.activeObservers.find(o => o.type === 'sentinel'));
    this.updateObserverBadge('Hound', this.gameState.activeObservers.find(o => o.type === 'hound'));
    this.updateObserverBadge('Contrast', this.gameState.activeObservers.find(o => o.type === 'contrast'));

    // Move, Time, Shard
    const moveCounter = document.getElementById('moveCounter');
    const timeCounter = document.getElementById('timeCounter');
    const shardStatus = document.getElementById('shardStatus');
    if (moveCounter) moveCounter.textContent = this.gameState.moves;
    if (timeCounter) timeCounter.textContent = this.gameState.elapsedTime.toFixed(1) + 's';
    if (shardStatus) {
      shardStatus.textContent = this.gameState.shardCollected ? 'Acquired ★' : 'Not Found';
      shardStatus.style.color = this.gameState.shardCollected ? '#00ff88' : '#ff00ea';
    }

    // Perceptual Debt explanation
    const debtStatus = document.getElementById('debtStatus');
    const debtExplanation = document.getElementById('debtExplanation');
    if (debtStatus && this.gameState.level.perceptualDebt) {
      const yBg = ColorModel.getRelativeLuminance(bg);
      debtStatus.textContent = `ACTIVE (Y_bg = ${yBg.toFixed(2)})`;
      debtStatus.style.color = yBg > 0.3 ? '#ffaa00' : '#00f0ff';
      if (debtExplanation) {
        debtExplanation.textContent = `Facility ambient circuit compensated background to Y=${yBg.toFixed(2)}. Adjust wall panels to prevent contrast alert!`;
      }
    }
  }

  updateObserverBadge(prefix, obs) {
    const badge = document.getElementById('badge' + prefix);
    const meter = document.getElementById('threat' + prefix);
    const row = document.getElementById('row' + prefix);

    if (!obs) {
      if (row) row.style.display = 'none';
      return;
    }
    if (row) row.style.display = 'flex';

    if (meter) meter.style.width = obs.threat.toFixed(0) + '%';

    if (badge) {
      if (obs.threat >= 60) {
        badge.className = 'status-badge alert';
        badge.textContent = `ALERT ${obs.threat.toFixed(0)}%`;
      } else if (obs.threat > 10) {
        badge.className = 'status-badge warning';
        badge.textContent = `WARNED ${obs.threat.toFixed(0)}%`;
      } else if (obs.lastResult && obs.lastResult.detected) {
        badge.className = 'status-badge warning';
        badge.textContent = 'DETECTING';
      } else {
        badge.className = 'status-badge safe';
        badge.textContent = 'SAFE';
      }
    }
  }

  drawSpectrumBackground() {
    if (!this.spectrumCtx) return;
    const ctx = this.spectrumCtx;
    const w = this.spectrumCanvas.width;
    const h = this.spectrumCanvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, 0);
    for (let deg = 0; deg <= 360; deg += 30) {
      grad.addColorStop(deg / 360, `hsl(${deg}, 100%, 50%)`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  drawSpectrumCursor(hue) {
    if (!this.spectrumCtx) return;
    const ctx = this.spectrumCtx;
    const w = this.spectrumCanvas.width;
    const h = this.spectrumCanvas.height;

    this.drawSpectrumBackground();

    // Draw cursor marker
    const x = (hue / 360) * w;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(x - 5, 0);
    ctx.lineTo(x + 5, 0);
    ctx.lineTo(x, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x - 5, h);
    ctx.lineTo(x + 5, h);
    ctx.lineTo(x, h - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  triggerVictory() {
    this.gameState.state = 'victory';
    if (window.Sound) window.Sound.playVictory();

    const modal = document.getElementById('modalVictory');
    const msg = document.getElementById('victoryMessage');
    const principle = document.getElementById('victoryPrincipleText');

    if (msg) {
      msg.textContent = `Chamber cleared in ${this.gameState.elapsedTime.toFixed(1)}s with ${this.gameState.moves} actions.`;
    }

    if (principle) {
      const principles = [
        "Decoupling Hue from Luminance — Shifting hue while controlling brightness satisfies both Sentinel and Hound.",
        "Additive RGB Mixing — Superposition of red and green beams synthesizes pure yellow light.",
        "Subtractive CMY Filtering & Perceptual Debt — Cyan filter absorbs red light; background shifting counters ambient compensation."
      ];
      principle.textContent = principles[this.currentLevelIndex] || "Multi-observer perception manipulation.";
    }

    // Award medals
    const mComp = document.getElementById('medalCompletion');
    const mEff = document.getElementById('medalEfficiency');
    const mDisc = document.getElementById('medalDiscovery');

    if (mComp) mComp.classList.add('awarded');
    if (mEff) {
      if (this.gameState.moves <= this.gameState.level.parMoves) {
        mEff.classList.add('awarded');
      } else {
        mEff.classList.remove('awarded');
      }
    }
    if (mDisc) {
      if (this.gameState.shardCollected) {
        mDisc.classList.add('awarded');
      } else {
        mDisc.classList.remove('awarded');
      }
    }

    if (modal) modal.classList.add('open');
  }

  triggerLockdown(reason) {
    this.gameState.state = 'lockdown';
    if (window.Sound) window.Sound.playAlarm();

    const modal = document.getElementById('modalLockdown');
    const reasonElem = document.getElementById('lockdownReason');
    if (reasonElem) {
      reasonElem.textContent = reason;
    }
    if (modal) modal.classList.add('open');
  }
}

// Instantiate game once DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
  window.Game = new GameController();
});
