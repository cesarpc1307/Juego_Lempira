(() => {
      "use strict";

      const {
        SCENARIOS,
        VILLAGE_UPGRADES,
        ALLIED_CAPTAINS,
        UNIT_SPECS,
        POWER_SPECS,
        ENEMY_SPECS,
        generateSingleWave,
        buildWavesForScenario,
        CODEX_DEFENDERS,
        CODEX_ENEMIES,
        LencaAudioEngine,
        drawCartoonSprite
      } = window.CerquinApp;

      const audio = new LencaAudioEngine();

      /* =====================================================================
         1. GESTIÓN DE PERFILES / CUENTAS (LOCALSTORAGE)
         ===================================================================== */
      const STORAGE_KEY = "guardianes_cerquin_profiles_v3";

      function createDefaultProfile(name, totem) {
        return {
          id: "prof_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
          name: name || "Guerrero Lenca",
          totem: totem || "🐆",
          unlockedScenario: 0,
          stars: {},
          endlessRecord: 0,
          goldCacao: 20,
          caravanCacao: 0,
          upgrades: {
            cacaoReserve: 0,
            stoneWall: 0,
            lencaTraining: 0,
            hawkFeathers: 0
          }
        };
      }

      function loadProfilesStore() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
              return parsed;
            }
          }
        } catch (e) {}
        const first = createDefaultProfile("Guerrero Lenca", "🐆");
        return { activeId: first.id, profiles: [first] };
      }

      let profileStore = loadProfilesStore();

      function saveProfilesStore() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(profileStore));
        } catch (e) {}
      }

      function getActiveProfile() {
        let found = profileStore.profiles.find(p => p.id === profileStore.activeId);
        if (!found) {
          found = profileStore.profiles[0] || createDefaultProfile("Guerrero Lenca", "🐆");
          profileStore.activeId = found.id;
        }
        return found;
      }

      function renderProfileUI() {
        const prof = getActiveProfile();
        profileTotemDisplay.textContent = prof.totem;
        profileNameDisplay.textContent = prof.name;
        profileGoldDisplay.textContent = String(prof.goldCacao || 0);
      }

      function renderProfilesList() {
        profilesList.innerHTML = "";
        profileStore.profiles.forEach((prof) => {
          const isCurrent = prof.id === profileStore.activeId;
          const row = document.createElement("div");
          row.className = `profile-row ${isCurrent ? "active-prof" : ""}`;

          const info = document.createElement("div");
          info.innerHTML = `
            <strong style="font-size:1.05rem;">${prof.totem} ${prof.name}</strong>
            <div style="font-size:0.84rem; color:var(--ink-muted); font-weight:700;">
              Misión desbloqueada: ${Math.min(prof.unlockedScenario + 1, SCENARIOS.length)} • Cacao Dorado: ✨ ${prof.goldCacao || 0}
            </div>
          `;

          const actions = document.createElement("div");
          actions.style.display = "flex";
          actions.style.gap = "6px";

          if (!isCurrent) {
            const btnUse = document.createElement("button");
            btnUse.type = "button";
            btnUse.className = "btn-hud";
            btnUse.textContent = "Usar";
            btnUse.addEventListener("click", () => {
              profileStore.activeId = prof.id;
              saveProfilesStore();
              renderProfileUI();
              renderScenarioCards();
              renderProfilesList();
              audio.playSFX("cursor");
            });
            actions.appendChild(btnUse);
          } else {
            const tag = document.createElement("span");
            tag.className = "badge-unlocked";
            tag.textContent = "Activo";
            actions.appendChild(tag);
          }

          if (profileStore.profiles.length > 1) {
            const btnDel = document.createElement("button");
            btnDel.type = "button";
            btnDel.className = "btn-hud secondary";
            btnDel.style.background = "#c85a32";
            btnDel.textContent = "🗑";
            btnDel.addEventListener("click", () => {
              profileStore.profiles = profileStore.profiles.filter(p => p.id !== prof.id);
              if (profileStore.activeId === prof.id) {
                profileStore.activeId = profileStore.profiles[0].id;
              }
              saveProfilesStore();
              renderProfileUI();
              renderScenarioCards();
              renderProfilesList();
            });
            actions.appendChild(btnDel);
          }

          row.appendChild(info);
          row.appendChild(actions);
          profilesList.appendChild(row);
        });
      }

      function buildOnScreenKeyboard() {
        const chars = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");
        oskGrid.innerHTML = "";
        chars.forEach((ch) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "osk-key";
          btn.textContent = ch;
          btn.addEventListener("click", () => {
            if (newProfileNameInput.value.length < 14) {
              newProfileNameInput.value += ch;
              audio.playSFX("cursor");
            }
          });
          oskGrid.appendChild(btn);
        });

        const btnSpace = document.createElement("button");
        btnSpace.type = "button";
        btnSpace.className = "osk-key";
        btnSpace.textContent = "␣";
        btnSpace.addEventListener("click", () => {
          if (newProfileNameInput.value.length < 14) {
            newProfileNameInput.value += " ";
          }
        });
        oskGrid.appendChild(btnSpace);

        const btnBack = document.createElement("button");
        btnBack.type = "button";
        btnBack.className = "osk-key";
        btnBack.style.background = "#fce7e0";
        btnBack.textContent = "⌫";
        btnBack.addEventListener("click", () => {
          newProfileNameInput.value = newProfileNameInput.value.slice(0, -1);
          audio.playSFX("cursor");
        });
        oskGrid.appendChild(btnBack);
      }

      function openProfilesModal() {
        renderProfilesList();
        buildOnScreenKeyboard();
        openModal(profilesModal);
      }

      /* =====================================================================
         2. ESCENARIOS Y MEJORAS DE ALDEA LENCA
         ===================================================================== */
      function renderScenarioCards() {
        const prof = getActiveProfile();
        scenarioListEl.innerHTML = "";

        SCENARIOS.forEach((sc) => {
          const isUnlocked = sc.id <= (prof.unlockedScenario || 0);
          const isSelected = sc.id === state.selectedScenarioId;
          const starsCount = prof.stars[sc.id] || 0;

          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `level-card ${isUnlocked ? "unlocked" : "locked"} ${isSelected ? "selected-stage" : ""}`;
          btn.setAttribute("data-nav", "start");

          const badgeText = !isUnlocked
            ? "🔒 Bloqueado"
            : starsCount > 0
              ? "⭐".repeat(starsCount)
              : "Disponible";

          btn.innerHTML = `
            <div class="level-info">
              <strong>${sc.title}</strong>
              <span>${sc.subtitle}</span>
            </div>
            <span class="${isUnlocked ? "badge-unlocked" : "badge-locked"}">${badgeText}</span>
          `;

          btn.addEventListener("click", () => {
            if (!isUnlocked) {
              showToast("Completa la misión anterior para desbloquear este escenario");
              audio.playSFX("damage");
              return;
            }
            state.selectedScenarioId = sc.id;
            renderScenarioCards();
            audio.playSFX("cursor");
          });

          scenarioListEl.appendChild(btn);
        });
      }

      function openVillageModal() {
        renderVillageUpgrades();
        openModal(villageModal);
      }

      function renderVillageUpgrades() {
        const prof = getActiveProfile();
        villageGoldCacao.textContent = String(prof.goldCacao || 0);
        villageGrid.innerHTML = "";

        VILLAGE_UPGRADES.forEach((upg) => {
          const currLv = prof.upgrades[upg.id] || 0;
          const isMax = currLv >= upg.maxLevel;
          const cost = upg.costPerLevel * (currLv + 1);

          const card = document.createElement("div");
          card.className = "codex-item";
          card.style.flexDirection = "column";
          card.style.alignItems = "stretch";

          card.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong>${upg.name}</strong>
              <span class="cost-tag">Nivel ${currLv}/${upg.maxLevel}</span>
            </div>
            <p>${upg.desc}</p>
          `;

          const btnBuy = document.createElement("button");
          btnBuy.type = "button";
          btnBuy.className = `btn-hud ${isMax || prof.goldCacao < cost ? "secondary" : ""}`;
          btnBuy.textContent = isMax ? "★ Nivel Máximo" : `Mejorar (✨ ${cost})`;

          btnBuy.addEventListener("click", () => {
            if (isMax) return;
            if (prof.goldCacao < cost) {
              audio.playSFX("damage");
              return;
            }
            prof.goldCacao -= cost;
            prof.upgrades[upg.id] = currLv + 1;
            saveProfilesStore();
            renderProfileUI();
            renderVillageUpgrades();
            audio.playSFX("upgrade");
          });

          card.appendChild(btnBuy);
          villageGrid.appendChild(card);
        });
      }

      /* =====================================================================
         3. ESTADO CENTRAL Y REFERENCIAS DOM
         ===================================================================== */
      const DIFFICULTY_MULT = {
        easy: 0.85,
        normal: 1.08,
        hard: 1.32
      };

      const state = {
        screen: "start",
        selectedScenarioId: 0,
        difficulty: "normal",
        cols: 14,
        rows: 8,
        lives: 12,
        cacao: 145,
        waves: [],
        waveIndex: 0,
        waveActive: false,
        waveCountdown: 0,
        gameSpeed: 1,
        paused: false,
        gameOver: false,

        grid: [],
        props: [],

        navZone: "grid", // "grid" | "hud" | "dock"
        cursor: { c: 4, r: 4 },
        startFocusIdx: 0,
        hudFocusIdx: 0,
        dockFocusIdx: 0,
        modalFocusIdx: 0,
        cellMenuFocusIdx: 0,

        armedUnitType: null,
        armedPowerType: null,
        powerCooldowns: { wasps: 0, fire: 0, ambush: 0 },
        hazardZones: [],
        roadAllies: [],

        selectedTower: null,
        movingTower: null,
        captainCounter: 0,
        recentPlacedRing: null,

        towers: [],
        enemies: [],
        projectiles: [],
        particles: [],
        floatingTexts: [],

        spawnQueue: [],
        spawnTimer: 0,
        shownAlerts: {},

        tvLargeText: false,
        showKeyHints: true,
        lastTimestamp: 0,
        pulseTime: 0
      };

      const startScreen = document.getElementById("start-screen");
      const gameScreen = document.getElementById("game-screen");
      const activeProfileChip = document.getElementById("active-profile-chip");
      const profileTotemDisplay = document.getElementById("profile-totem-display");
      const profileNameDisplay = document.getElementById("profile-name-display");
      const profileGoldDisplay = document.getElementById("profile-gold-display");

      const btnVillageStart = document.getElementById("btn-village-start");
      const btnCodexStart = document.getElementById("btn-codex-start");
      const btnSettingsStart = document.getElementById("btn-settings-start");
      const btnInstallStart = document.getElementById("btn-install-start");
      const scenarioListEl = document.getElementById("scenario-list");
      const btnStartGame = document.getElementById("btn-start-game");

      const hudLives = document.getElementById("hud-lives");
      const hudCacao = document.getElementById("hud-cacao");
      const hudWave = document.getElementById("hud-wave");
      const hudMaxWaves = document.getElementById("hud-max-waves");
      const hudScenarioName = document.getElementById("hud-scenario-name");
      const pillLives = document.getElementById("pill-lives");
      const pillCacao = document.getElementById("pill-cacao");

      const btnPause = document.getElementById("btn-pause");
      const btnSpeed = document.getElementById("btn-speed");
      const btnCodexGame = document.getElementById("btn-codex-game");
      const btnSettingsGame = document.getElementById("btn-settings-game");
      const btnBackMenu = document.getElementById("btn-back-menu");
      const hudButtons = [btnPause, btnSpeed, btnCodexGame, btnSettingsGame, btnBackMenu];

      const canvasWrapper = document.getElementById("canvas-wrapper");
      const canvas = document.getElementById("game-canvas");
      const ctx = canvas.getContext("2d");

      const waveCountdownBanner = document.getElementById("wave-countdown-banner");
      const waveCdTitle = document.getElementById("wave-cd-title");
      const waveCdNum = document.getElementById("wave-cd-num");
      const movingBanner = document.getElementById("moving-banner");
      const movingBannerText = document.getElementById("moving-banner-text");
      const btnCancelMove = document.getElementById("btn-cancel-move");
      const toastBanner = document.getElementById("toast-banner");

      const cellActionMenu = document.getElementById("cell-action-menu");
      const cellMenuTitle = document.getElementById("cell-menu-title");
      const cellMenuOptions = document.getElementById("cell-menu-options");

      const btnUnitWarrior = document.getElementById("btn-unit-warrior");
      const btnUnitPlanter = document.getElementById("btn-unit-planter");
      const btnUnitMist = document.getElementById("btn-unit-mist");
      const btnUnitWheel = document.getElementById("btn-unit-wheel");
      const btnUnitCatapult = document.getElementById("btn-unit-catapult");
      const btnUnitLempira = document.getElementById("btn-unit-lempira");
      const btnUnitTower = document.getElementById("btn-unit-tower");
      const buildButtons = [
        btnUnitWarrior, btnUnitPlanter, btnUnitMist, btnUnitWheel, btnUnitCatapult, btnUnitLempira, btnUnitTower
      ];

      const btnPowerWasps = document.getElementById("btn-power-wasps");
      const btnPowerFire = document.getElementById("btn-power-fire");
      const btnPowerAmbush = document.getElementById("btn-power-ambush");
      const powerButtons = [btnPowerWasps, btnPowerFire, btnPowerAmbush];
      const allDockButtons = [...buildButtons, ...powerButtons];

      // Modales
      const storyModal = document.getElementById("story-modal");
      const storyPortrait = document.getElementById("story-portrait");
      const storySpeaker = document.getElementById("story-speaker");
      const storyText = document.getElementById("story-text");
      const btnStoryOk = document.getElementById("btn-story-ok");

      const codexModal = document.getElementById("codex-modal");
      const tabCodexDefenders = document.getElementById("tab-codex-defenders");
      const tabCodexEnemies = document.getElementById("tab-codex-enemies");
      const codexGrid = document.getElementById("codex-grid");
      const btnCloseCodex = document.getElementById("btn-close-codex");

      const villageModal = document.getElementById("village-modal");
      const villageGoldCacao = document.getElementById("village-gold-cacao");
      const villageGrid = document.getElementById("village-grid");
      const btnCloseVillage = document.getElementById("btn-close-village");

      const profilesModal = document.getElementById("profiles-modal");
      const profilesList = document.getElementById("profiles-list");
      const newProfileNameInput = document.getElementById("new-profile-name");
      const oskGrid = document.getElementById("osk-grid");
      const btnCreateProfile = document.getElementById("btn-create-profile");
      const btnCloseProfiles = document.getElementById("btn-close-profiles");

      const settingsModal = document.getElementById("settings-modal");
      const btnToggleMusic = document.getElementById("btn-toggle-music");
      const inputMusicVol = document.getElementById("input-music-vol");
      const valMusicVol = document.getElementById("val-music-vol");
      const btnToggleSfx = document.getElementById("btn-toggle-sfx");
      const btnToggleTvText = document.getElementById("btn-toggle-tv-text");
      const btnToggleHints = document.getElementById("btn-toggle-hints");
      const btnDownloadZip = document.getElementById("btn-download-zip");
      const btnCloseSettings = document.getElementById("btn-close-settings");

      const installModal = document.getElementById("install-modal");
      const installInstructions = document.getElementById("install-instructions");
      const btnTriggerInstall = document.getElementById("btn-trigger-install");
      const btnCloseInstall = document.getElementById("btn-close-install");

      const endModal = document.getElementById("end-modal");
      const modalBadge = document.getElementById("modal-badge");
      const modalTitle = document.getElementById("modal-title");
      const modalStars = document.getElementById("modal-stars");
      const modalBody = document.getElementById("modal-body");
      const btnModalNext = document.getElementById("btn-modal-next");
      const btnModalRetry = document.getElementById("btn-modal-retry");
      const btnModalHome = document.getElementById("btn-modal-home");

      let cellSize = 64;
      let toastTimeout = null;
      let deferredInstallPrompt = null;
      let selectedNewTotem = "🐆";

      /* =====================================================================
         4. PROTECCIÓN CONTRA SALIDA ACCIDENTAL EN NAVEGADOR DE TV
         ===================================================================== */
      try {
        history.pushState({ cerquinGuard: true }, "", location.href);
        window.addEventListener("popstate", () => {
          history.pushState({ cerquinGuard: true }, "", location.href);
          handleTvBackProtection();
        });
      } catch (e) {}

      function handleTvBackProtection() {
        const activeModal = getActiveModal();
        if (activeModal) {
          closeAllModals();
          return;
        }
        if (!cellActionMenu.classList.contains("hidden")) {
          closeCellMenu();
          return;
        }
        if (state.screen === "game") {
          if (state.armedUnitType || state.armedPowerType || state.movingTower || state.selectedTower) {
            state.armedUnitType = null;
            state.armedPowerType = null;
            cancelMovingTower();
            state.selectedTower = null;
            updateDockUI();
          } else {
            showToast("Usa el botón 'Inicio' arriba si deseas salir de la misión");
          }
        }
      }

      /* =====================================================================
         5. CONSTRUCCIÓN DE PAISAJE NATURAL SIN CUADRÍCULA VISIBLE
         ===================================================================== */
      function buildLandscapeGrid(scenario) {
        const cols = scenario.cols;
        const rows = scenario.rows;
        const grid = Array.from({ length: rows }, () => Array(cols).fill(0));

        // Riachuelo natural de montaña en una columna intermedia
        const streamCol = Math.floor(cols * 0.44);
        for (let r = 0; r < rows; r++) {
          grid[r][streamCol] = 3;
        }

        // Trazar todos los senderos de tierra (y puentes donde cruzan el riachuelo)
        scenario.paths.forEach((path) => {
          for (let i = 0; i < path.length - 1; i++) {
            const a = path[i];
            const b = path[i + 1];
            if (a.tunnelTo) continue;

            const stepC = Math.sign(b.c - a.c);
            const stepR = Math.sign(b.r - a.r);
            let c = a.c;
            let r = a.r;
            while (true) {
              grid[r][c] = grid[r][c] === 3 ? 4 : 1; // 4 = puente de madera sobre río
              if (c === b.c && r === b.r) break;
              c += stepC;
              r += stepR;
            }
          }
          const last = path[path.length - 1];
          grid[last.r][last.c] = 2; // Peñón de Cerquín
        });

        state.grid = grid;

        // Elementos naturales decorativos (pinos, rocas, flores) solo en bordes/esquinas libres
        const props = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (grid[r][c] === 0 && ((r * 11 + c * 17) % 5 === 0)) {
              const kind = (r + c) % 3 === 0 ? "pine" : (r + c) % 3 === 1 ? "rock" : "flower";
              props.push({
                c,
                r,
                kind,
                ox: 0.16 + ((c * 13) % 4) * 0.04,
                oy: 0.16 + ((r * 19) % 4) * 0.04
              });
            }
          }
        }
        state.props = props;
      }

      /* =====================================================================
         6. INICIO Y REINICIO DE ESCENARIO
         ===================================================================== */
      function startScenario(scenarioId) {
        const sc = SCENARIOS[scenarioId] || SCENARIOS[0];
        const prof = getActiveProfile();

        state.selectedScenarioId = sc.id;
        state.cols = sc.cols;
        state.rows = sc.rows;
        buildLandscapeGrid(sc);

        const diffMult = DIFFICULTY_MULT[state.difficulty] || 1.08;
        state.waves = buildWavesForScenario(scenarioId, diffMult);

        const caravanBonus = prof.caravanCacao || 0;
        prof.caravanCacao = 0;
        saveProfilesStore();

        state.lives = sc.startLives + (prof.upgrades.stoneWall || 0) * 2;
        state.cacao = sc.startCacao + (prof.upgrades.cacaoReserve || 0) * 25 + caravanBonus;
        state.waveIndex = 0;
        state.waveActive = false;
        state.waveCountdown = 3.2;
        state.gameSpeed = 1;
        state.paused = false;
        state.gameOver = false;

        state.navZone = "grid";
        state.cursor = { c: Math.floor(state.cols / 2), r: Math.floor(state.rows / 2) };
        if (state.grid[state.cursor.r][state.cursor.c] !== 0) {
          state.cursor = { c: 2, r: 4 };
        }

        state.armedUnitType = null;
        state.armedPowerType = null;
        state.powerCooldowns = { wasps: 0, fire: 0, ambush: 0 };
        state.hazardZones = [];
        state.roadAllies = [];
        state.selectedTower = null;
        state.movingTower = null;
        movingBanner.classList.add("hidden");
        state.captainCounter = 0;
        state.recentPlacedRing = null;

        state.towers = [];
        state.enemies = [];
        state.projectiles = [];
        state.particles = [];
        state.floatingTexts = [];
        state.spawnQueue = [];
        state.spawnTimer = 0;
        state.shownAlerts = {};

        closeAllModals();
        closeCellMenu();
        startScreen.classList.add("hidden");
        gameScreen.classList.remove("hidden");
        state.screen = "game";

        hudScenarioName.textContent = sc.shortName;
        hudMaxWaves.textContent = sc.isEndless ? "∞" : sc.wavesCount;
        updateHUD();
        updateDockUI();
        resizeCanvas();
        audio.startMusic();

        const caravanMsg = caravanBonus > 0
          ? ` Traes +${caravanBonus} 🌰 de reserva de tu victoria anterior.`
          : "";

        triggerStoryAlert(
          "maiden",
          "La Doncella de la Sierra",
          `¡Lempira! Estamos en ${sc.shortName}.${caravanMsg} Coloca Guerreros Lencas (15 🌰) y Sembradores de Cacao (40 🌰) antes de que llegue la primera oleada.`
        );
      }

      function returnToMenu() {
        state.screen = "start";
        state.waveActive = false;
        state.movingTower = null;
        movingBanner.classList.add("hidden");
        closeAllModals();
        closeCellMenu();
        gameScreen.classList.add("hidden");
        startScreen.classList.remove("hidden");
        renderProfileUI();
        renderScenarioCards();
      }

      /* =====================================================================
         7. REDIMENSIONADO PERFECTO SIN SCROLL
         ===================================================================== */
      function resizeCanvas() {
        if (state.screen !== "game") return;
        const rect = canvasWrapper.getBoundingClientRect();
        const availW = Math.max(260, rect.width - 10);
        const availH = Math.max(180, rect.height - 10);

        const maxCellW = Math.floor(availW / state.cols);
        const maxCellH = Math.floor(availH / state.rows);
        cellSize = Math.max(22, Math.min(maxCellW, maxCellH));

        const logicalW = cellSize * state.cols;
        const logicalH = cellSize * state.rows;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.style.width = `${logicalW}px`;
        canvas.style.height = `${logicalH}px`;
        canvas.width = Math.floor(logicalW * dpr);
        canvas.height = Math.floor(logicalH * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      if (window.ResizeObserver) {
        new ResizeObserver(resizeCanvas).observe(canvasWrapper);
      }
      window.addEventListener("resize", resizeCanvas);

      /* =====================================================================
         8. AVISOS GRANDES CON BOTÓN "OK" (LA DONCELLA Y LA SABIA)
         ===================================================================== */
      function triggerStoryAlert(portraitKind, speaker, text) {
        state.paused = true;
        storySpeaker.textContent = speaker;
        storyText.textContent = text;
        const pCtx = storyPortrait.getContext("2d");
        pCtx.clearRect(0, 0, 130, 130);
        drawCartoonSprite(pCtx, portraitKind, 65, 76, 108, { rank: 2 });
        openModal(storyModal);
      }

      btnStoryOk.addEventListener("click", () => {
        closeModal(storyModal);
        state.paused = false;
      });

      /* =====================================================================
         9. HUD, BARRA INFERIOR Y MENÚ FLOTANTE DE CASILLA
         ===================================================================== */
      function showToast(msg) {
        toastBanner.textContent = msg;
        toastBanner.classList.add("visible");
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => toastBanner.classList.remove("visible"), 2600);
      }

      function flashStat(el, cls) {
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
      }

      function updateHUD() {
        const sc = SCENARIOS[state.selectedScenarioId];
        hudLives.textContent = state.lives;
        hudCacao.textContent = state.cacao;
        hudWave.textContent = sc.isEndless ? (state.waveIndex + 1) : Math.min(state.waveIndex + 1, sc.wavesCount);

        btnPause.textContent = state.paused ? "▶ Seguir" : "⏸ Pausa";
        btnSpeed.classList.toggle("speed-active", state.gameSpeed === 2);
        btnSpeed.textContent = state.gameSpeed === 2 ? "⚡ Vel. x2" : "⏩ Vel. x1";

        hudButtons.forEach((btn, idx) => {
          btn.classList.toggle("nav-focus", state.navZone === "hud" && state.hudFocusIdx === idx);
        });
      }

      function getTowerRankSpec(tower) {
        const prof = getActiveProfile();
        const spec = UNIT_SPECS[tower.type];
        const base = spec.ranks[tower.rank - 1];
        const trainBonus = tower.type === "warrior" ? 1 + (prof.upgrades.lencaTraining || 0) * 0.15 : 1;
        const featherBonus = tower.type === "lempira" ? 1 + (prof.upgrades.hawkFeathers || 0) * 0.12 : 1;
        return {
          ...base,
          maxHp: Math.round(base.maxHp * trainBonus),
          damage: Math.round(base.damage * trainBonus * featherBonus),
          range: +(base.range * featherBonus).toFixed(2),
          fireInterval: +(base.fireInterval / featherBonus).toFixed(2)
        };
      }

      function updateDockUI() {
        buildButtons.forEach((btn, idx) => {
          const typeKey = btn.dataset.unit;
          const cost = UNIT_SPECS[typeKey].cost;
          btn.classList.toggle("selected", state.armedUnitType === typeKey);
          btn.classList.toggle("too-expensive", state.cacao < cost);
          btn.classList.toggle("nav-focus", state.navZone === "dock" && state.dockFocusIdx === idx);
        });

        powerButtons.forEach((btn, pIdx) => {
          const pKey = btn.dataset.power;
          const spec = POWER_SPECS[pKey];
          const cd = state.powerCooldowns[pKey] || 0;
          const dockIdx = buildButtons.length + pIdx;

          btn.classList.toggle("selected", state.armedPowerType === pKey);
          btn.classList.toggle("on-cooldown", cd > 0 || state.cacao < spec.cost);
          btn.classList.toggle("nav-focus", state.navZone === "dock" && state.dockFocusIdx === dockIdx);

          const textEl = document.getElementById(`cd-text-${pKey}`);
          const barEl = document.getElementById(`cd-bar-${pKey}`);
          if (textEl) textEl.textContent = cd > 0 ? `${Math.ceil(cd)}s` : (spec.cost > 0 ? `${spec.cost} 🌰` : "Listo");
          if (barEl) {
            const pct = cd > 0 ? Math.max(0, Math.min(100, ((spec.cooldown - cd) / spec.cooldown) * 100)) : 100;
            barEl.style.width = `${pct}%`;
          }
        });
      }

      function getTowerAt(c, r) {
        return state.towers.find(t => t.c === c && t.r === r) || null;
      }

      function startMovingTower(tower) {
        if (!tower) return;
        state.movingTower = tower;
        state.selectedTower = null;
        state.armedUnitType = null;
        state.armedPowerType = null;
        movingBannerText.textContent = `⇄ Elige una zona verde para mover a ${tower.displayName}`;
        movingBanner.classList.remove("hidden");
        updateDockUI();
      }

      function cancelMovingTower() {
        if (!state.movingTower) return;
        state.movingTower = null;
        movingBanner.classList.add("hidden");
        showToast("Movimiento cancelado");
      }

      btnCancelMove.addEventListener("click", cancelMovingTower);

      /* Menú flotante a la par del personaje o casilla (Cuadrícula con íconos + Opciones de aliado) */
      function openCellMenu(c, r) {
        const existing = getTowerAt(c, r);
        const cellType = state.grid[r][c];
        cellMenuOptions.innerHTML = "";
        state.cellMenuFocusIdx = 0;

        if (existing) {
          cellActionMenu.classList.remove("grid-mode");
          cellMenuOptions.style.display = "flex";
          cellMenuOptions.style.flexDirection = "column";

          const rSpec = getTowerRankSpec(existing);
          cellMenuTitle.textContent = `${existing.displayName} (Rango ${existing.rank} • ❤️ ${existing.hp}/${existing.maxHp})`;

          if (rSpec.upgradeCost) {
            const nextTitle = UNIT_SPECS[existing.type].ranks[existing.rank].title;
            addCellMenuOption(`⬆ Mejorar: ${nextTitle}`, `${rSpec.upgradeCost} 🌰`, "", () => {
              state.selectedTower = existing;
              upgradeSelectedTower();
              closeCellMenu();
            });
          } else {
            addCellMenuOption("★ Rango Máximo Alcanzado", "Nv. Máx", "", () => {
              closeCellMenu();
            });
          }

          addCellMenuOption("⇄ Mover de lugar", "Gratis", "move-opt", () => {
            closeCellMenu();
            startMovingTower(existing);
          });

          const refund = Math.max(10, Math.round(existing.totalInvested * 0.65));
          addCellMenuOption("✕ Retirar defensor", `+${refund} 🌰`, "sell-opt", () => {
            state.selectedTower = existing;
            sellSelectedTower();
            closeCellMenu();
          });

          addCellMenuOption("Cerrar", "", "cancel", () => closeCellMenu());
        } else if (cellType === 0) {
          cellActionMenu.classList.add("grid-mode");
          cellMenuOptions.style.display = "";
          cellMenuOptions.style.flexDirection = "";
          cellMenuTitle.textContent = `Elige Aliado (${state.cacao} 🌰)`;

          const deployList = [
            { key: "warrior", label: "Guerrero", cost: 15 },
            { key: "planter", label: "Sembrador", cost: 40 },
            { key: "mist", label: "Sabia Niebla", cost: 65 },
            { key: "wheel", label: "Rueda Flechas", cost: 75 },
            { key: "catapult", label: "Lanzarrocas", cost: 85 },
            { key: "lempira", label: "Lempira", cost: 90 },
            { key: "tower", label: "Atalaya 2×", cost: 100 }
          ];

          deployList.forEach((item) => {
            addUnitGridCard(item.key, item.label, item.cost, () => {
              placeTowerAt(c, r, item.key);
              closeCellMenu();
            });
          });

          addCellMenuOption("✕ Cancelar", "", "cancel", () => closeCellMenu());
        } else {
          return;
        }

        cellActionMenu.classList.remove("hidden");
        positionCellMenu(c, r);
        updateCellMenuFocus();
      }

      function addUnitGridCard(unitKey, shortName, cost, onClick) {
        const btn = document.createElement("button");
        btn.type = "button";
        const canAfford = state.cacao >= cost;
        btn.className = `cell-menu-btn unit-tile ${canAfford ? "" : "too-expensive"}`;
        btn.dataset.previewUnit = unitKey;

        const cv = document.createElement("canvas");
        cv.width = 64;
        cv.height = 64;
        drawCartoonSprite(cv.getContext("2d"), unitKey, 32, 36, 54, { rank: 1 });

        const nameSpan = document.createElement("span");
        nameSpan.className = "tile-name";
        nameSpan.textContent = shortName;

        const costSpan = document.createElement("span");
        costSpan.className = "tile-cost";
        costSpan.textContent = `🌰 ${cost}`;

        btn.appendChild(cv);
        btn.appendChild(nameSpan);
        btn.appendChild(costSpan);

        btn.addEventListener("pointerenter", () => {
          const items = Array.from(cellMenuOptions.querySelectorAll(".cell-menu-btn"));
          const idx = items.indexOf(btn);
          if (idx !== -1) {
            state.cellMenuFocusIdx = idx;
            updateCellMenuFocus();
          }
        });
        btn.addEventListener("click", onClick);
        cellMenuOptions.appendChild(btn);
      }

      function addCellMenuOption(label, rightText, extraClass, onClick) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `cell-menu-btn ${extraClass || ""}`.trim();
        btn.innerHTML = rightText
          ? `<span>${label}</span><strong style="color:#8f4908;">${rightText}</strong>`
          : `<span>${label}</span>`;
        btn.addEventListener("click", onClick);
        cellMenuOptions.appendChild(btn);
      }

      function positionCellMenu(c, r) {
        const cRect = canvas.getBoundingClientRect();
        const wRect = canvasWrapper.getBoundingClientRect();
        const tileCenterX = (cRect.left - wRect.left) + (c + 0.5) * cellSize;
        const tileCenterY = (cRect.top - wRect.top) + (r + 0.5) * cellSize;

        const menuW = cellActionMenu.offsetWidth || 260;
        const menuH = cellActionMenu.offsetHeight || 240;

        const placeRight = tileCenterX < wRect.width * 0.54;
        let left = placeRight
          ? tileCenterX + cellSize * 0.65
          : tileCenterX - cellSize * 0.65 - menuW;

        let top = tileCenterY - menuH * 0.45;

        left = Math.max(8, Math.min(wRect.width - menuW - 8, left));
        top = Math.max(8, Math.min(wRect.height - menuH - 8, top));

        cellActionMenu.style.left = `${left}px`;
        cellActionMenu.style.top = `${top}px`;
      }

      function updateCellMenuFocus() {
        const items = Array.from(cellMenuOptions.querySelectorAll(".cell-menu-btn"));
        items.forEach((btn, idx) => btn.classList.toggle("nav-focus", idx === state.cellMenuFocusIdx));
      }

      function closeCellMenu() {
        cellActionMenu.classList.add("hidden");
        state.selectedTower = null;
      }

      function placeTowerAt(c, r, typeKey) {
        if (state.grid[r][c] !== 0 || getTowerAt(c, r)) {
          showToast("Elige una zona verde libre en la montaña");
          return false;
        }
        const spec = UNIT_SPECS[typeKey];
        if (state.cacao < spec.cost) {
          showToast(`Necesitas ${spec.cost} semillas de cacao`);
          flashStat(pillCacao, "flash-damage");
          audio.playSFX("damage");
          return false;
        }

        state.cacao -= spec.cost;
        const newTower = {
          c,
          r,
          type: typeKey,
          rank: 1,
          displayName: spec.ranks[0].title,
          hp: 100,
          maxHp: 100,
          totalInvested: spec.cost,
          cooldown: typeKey === "planter" ? 3.5 : 0,
          aimAngle: 0,
          distractTimer: 0
        };
        const rSpec = getTowerRankSpec(newTower);
        newTower.hp = rSpec.maxHp;
        newTower.maxHp = rSpec.maxHp;

        state.towers.push(newTower);
        state.recentPlacedRing = { c, r, range: rSpec.range, timer: 2.2 };
        audio.playSFX("build");
        spawnRingParticles(c + 0.5, r + 0.5, "#ffd95a", 12);
        addFloatingText(c + 0.5, r + 0.15, `-${spec.cost} 🌰`, "#ffe082");

        updateHUD();
        updateDockUI();
        return true;
      }

      function upgradeSelectedTower() {
        const t = state.selectedTower;
        if (!t) return;
        const rSpec = getTowerRankSpec(t);
        if (!rSpec.upgradeCost) {
          showToast("Ya alcanzó su rango máximo");
          return;
        }
        if (state.cacao < rSpec.upgradeCost) {
          showToast(`Necesitas ${rSpec.upgradeCost} semillas de cacao`);
          flashStat(pillCacao, "flash-damage");
          audio.playSFX("damage");
          return;
        }

        state.cacao -= rSpec.upgradeCost;
        t.totalInvested += rSpec.upgradeCost;
        t.rank += 1;

        if (t.type === "warrior" && t.rank === 3) {
          const capName = ALLIED_CAPTAINS[state.captainCounter % ALLIED_CAPTAINS.length];
          state.captainCounter++;
          t.displayName = `Capitán ${capName}`;
        } else {
          t.displayName = UNIT_SPECS[t.type].ranks[t.rank - 1].title;
        }

        const newSpec = getTowerRankSpec(t);
        t.maxHp = newSpec.maxHp;
        t.hp = newSpec.maxHp;
        state.recentPlacedRing = { c: t.c, r: t.r, range: newSpec.range, timer: 2.2 };

        audio.playSFX("upgrade");
        spawnRingParticles(t.c + 0.5, t.r + 0.5, "#7be86b", 16);
        addFloatingText(t.c + 0.5, t.r + 0.15, `¡${t.displayName}!`, "#8aff8a");
        updateHUD();
        updateDockUI();
      }

      function sellSelectedTower() {
        const t = state.selectedTower;
        if (!t) return;
        const refund = Math.max(10, Math.round(t.totalInvested * 0.65));
        state.cacao += refund;
        state.towers = state.towers.filter(item => item !== t);
        state.selectedTower = null;
        audio.playSFX("cacao");
        addFloatingText(t.c + 0.5, t.r + 0.2, `+${refund} 🌰`, "#ffd95a");
        updateHUD();
        updateDockUI();
      }

      function activateSpecialPowerAt(c, r, powerKey) {
        const spec = POWER_SPECS[powerKey];
        if (!spec) return false;
        if ((state.powerCooldowns[powerKey] || 0) > 0) {
          showToast("Este poder aún se está recargando");
          return false;
        }
        if (spec.cost > 0 && state.cacao < spec.cost) {
          showToast(`Necesitas ${spec.cost} semillas de cacao`);
          flashStat(pillCacao, "flash-damage");
          return false;
        }

        if (spec.cost > 0) {
          state.cacao -= spec.cost;
          updateHUD();
        }
        state.powerCooldowns[powerKey] = spec.cooldown;
        state.armedPowerType = null;
        audio.playSFX("power");

        const gx = c + 0.5;
        const gy = r + 0.5;

        if (powerKey === "wasps") {
          state.hazardZones.push({
            kind: "wasps",
            x: gx,
            y: gy,
            radius: spec.radius,
            timer: spec.duration,
            maxTimer: spec.duration
          });
          spawnRingParticles(gx, gy, "#ffd95a", 18);
          addFloatingText(gx, gy - 0.3, "¡Enjambre de Avispas!", "#ffd95a");
        } else if (powerKey === "fire") {
          state.hazardZones.push({
            kind: "fire",
            x: gx,
            y: gy,
            radius: spec.radius,
            timer: spec.duration,
            maxTimer: spec.duration
          });
          spawnRingParticles(gx, gy, "#ff6b35", 22);
          addFloatingText(gx, gy - 0.3, "¡Fuego de Ocote!", "#ff9f1c");
        } else if (powerKey === "ambush") {
          [-0.28, 0.28].forEach((ox) => {
            state.roadAllies.push({
              x: gx + ox,
              y: gy + (ox * 0.4),
              hp: 115,
              maxHp: 115,
              damage: 16,
              attackCooldown: 0,
              timer: spec.duration
            });
          });
          spawnRingParticles(gx, gy, "#7be86b", 16);
          addFloatingText(gx, gy - 0.3, "¡Emboscada Lenca!", "#7be86b");
        }

        updateDockUI();
        return true;
      }

      function handleTileInteraction(c, r, openMenuIfEmpty = false) {
        state.cursor = { c, r };
        state.navZone = "grid";

        if (state.armedPowerType) {
          activateSpecialPowerAt(c, r, state.armedPowerType);
          return;
        }

        if (state.movingTower) {
          if (state.movingTower.c === c && state.movingTower.r === r) {
            cancelMovingTower();
            return;
          }
          if (state.grid[r][c] === 0 && !getTowerAt(c, r)) {
            state.movingTower.c = c;
            state.movingTower.r = r;
            const rankSpec = getTowerRankSpec(state.movingTower);
            state.recentPlacedRing = { c, r, range: rankSpec.range, timer: 2.2 };
            audio.playSFX("build");
            spawnRingParticles(c + 0.5, r + 0.5, "#7be86b", 12);
            showToast(`${state.movingTower.displayName} trasladado`);
            state.movingTower = null;
            movingBanner.classList.add("hidden");
            updateDockUI();
          } else {
            showToast("Elige una zona verde libre o pulsa Cancelar movimiento");
          }
          return;
        }

        const existing = getTowerAt(c, r);
        if (existing) {
          state.armedUnitType = null;
          state.selectedTower = existing;
          updateDockUI();
          openCellMenu(c, r);
          return;
        }

        if (state.armedUnitType) {
          const placed = placeTowerAt(c, r, state.armedUnitType);
          if (placed) {
            state.armedUnitType = null;
            updateDockUI();
          }
          return;
        }

        state.selectedTower = null;
        updateDockUI();
        if (openMenuIfEmpty && state.grid[r][c] === 0) {
          openCellMenu(c, r);
        }
      }

      /* =====================================================================
         10. MOTOR DE SIMULACIÓN DE OLEADAS Y COMBATE
         ===================================================================== */
      function spawnRingParticles(gx, gy, color, count) {
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
          const spd = 1.1 + Math.random() * 2.1;
          state.particles.push({
            x: gx,
            y: gy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.45 + Math.random() * 0.25,
            maxLife: 0.7,
            size: 2.8 + Math.random() * 2.5,
            color
          });
        }
      }

      function addFloatingText(gx, gy, text, color) {
        state.floatingTexts.push({
          x: gx,
          y: gy,
          text,
          color,
          life: 1.05
        });
      }

      function launchCurrentWave() {
        const sc = SCENARIOS[state.selectedScenarioId];
        const diffMult = DIFFICULTY_MULT[state.difficulty] || 1.08;
        const groups = state.waves[state.waveIndex] || generateSingleWave(sc.id, state.waveIndex, diffMult);

        const queue = [];
        let pathCounter = 0;
        groups.forEach((g) => {
          for (let i = 0; i < g.count; i++) {
            queue.push({
              type: g.type,
              hp: g.hp,
              maxHp: g.hp,
              speed: g.speed,
              reward: g.reward,
              delay: g.interval,
              pathIdx: pathCounter % sc.paths.length
            });
            pathCounter++;
          }
        });

        state.spawnQueue = queue;
        state.spawnTimer = 0.25;
        state.waveActive = true;
        waveCountdownBanner.classList.add("hidden");
        updateHUD();

        // Avisos históricos de La Doncella y La Sabia en momentos clave
        if (state.waveIndex === 1 && !state.shownAlerts.cavalry) {
          state.shownAlerts.cavalry = true;
          triggerStoryAlert(
            "maiden",
            "La Doncella de la Sierra",
            "¡Atención, Lempira! Se aproximan soldados a caballo por los senderos. Usa tus Avispas (Q) o construye Atalayas (100 🌰) para frenarlos."
          );
        } else if (state.waveIndex === 2 && !state.shownAlerts.arquebusier) {
          state.shownAlerts.arquebusier = true;
          triggerStoryAlert(
            "wisewoman",
            "La Sabia de Celaque",
            "¡Cuidado! Avanzan Arcabuceros que disparan desde lejos contra tus Guerreros débiles. Sube de rango a tus guerreros o protégelos con Sabias de la Niebla."
          );
        }
      }

      function spawnEnemyInstance(item) {
        const sc = SCENARIOS[state.selectedScenarioId];
        const path = sc.paths[item.pathIdx] || sc.paths[0];
        const start = path[0];

        state.enemies.push({
          type: item.type,
          pathIdx: item.pathIdx,
          waypointIdx: 1,
          x: start.c + 0.5,
          y: start.r + 0.5,
          hp: item.hp,
          maxHp: item.maxHp,
          speed: item.speed,
          reward: item.reward,
          walkPhase: Math.random() * Math.PI * 2,
          hitFlash: 0,
          slowMult: 1,
          attackTimer: 1.4
        });
      }

      function updateSimulation(dt) {
        if (state.screen !== "game" || state.paused || state.gameOver) return;

        state.pulseTime += dt;
        const simDt = dt * state.gameSpeed;

        if (state.recentPlacedRing) {
          state.recentPlacedRing.timer -= dt;
          if (state.recentPlacedRing.timer <= 0) state.recentPlacedRing = null;
        }

        // Recarga de poderes especiales
        let dockDirty = false;
        for (const pKey of Object.keys(state.powerCooldowns)) {
          if (state.powerCooldowns[pKey] > 0) {
            state.powerCooldowns[pKey] = Math.max(0, state.powerCooldowns[pKey] - simDt);
            dockDirty = true;
          }
        }
        if (dockDirty) updateDockUI();

        // Cuenta regresiva automática de 3 segundos entre oleadas
        if (!state.waveActive && state.waveCountdown > 0) {
          state.waveCountdown -= simDt;
          const sec = Math.max(1, Math.ceil(state.waveCountdown));
          waveCountdownBanner.classList.remove("hidden");
          waveCdTitle.textContent = `⚔️ Oleada ${state.waveIndex + 1} en camino...`;
          waveCdNum.textContent = String(sec);

          if (state.waveCountdown <= 0) {
            launchCurrentWave();
          }
        }

        // Aparición de enemigos de la cola
        if (state.waveActive && state.spawnQueue.length > 0) {
          state.spawnTimer -= simDt;
          if (state.spawnTimer <= 0) {
            const next = state.spawnQueue.shift();
            spawnEnemyInstance(next);
            state.spawnTimer = next.delay;
          }
        }

        // Actualizar zonas de peligro (Avispas y Fuego de Ocote)
        for (let i = state.hazardZones.length - 1; i >= 0; i--) {
          const hz = state.hazardZones[i];
          hz.timer -= simDt;
          if (hz.timer <= 0) {
            state.hazardZones.splice(i, 1);
            continue;
          }

          for (const e of state.enemies) {
            const d = Math.hypot(e.x - hz.x, e.y - hz.y);
            if (d <= hz.radius) {
              if (hz.kind === "fire") {
                e.hp -= 26 * simDt;
                e.hitFlash = Math.max(e.hitFlash, 0.25);
              } else if (hz.kind === "wasps") {
                e.hp -= 12 * simDt;
                e.slowMult = Math.min(e.slowMult, ENEMY_SPECS[e.type].isCavalry ? 0.35 : 0.55);
              }
            }
          }
        }

        // Actualizar guerreros de Emboscada en el camino
        for (let i = state.roadAllies.length - 1; i >= 0; i--) {
          const ally = state.roadAllies[i];
          ally.timer -= simDt;
          ally.attackCooldown -= simDt;
          if (ally.timer <= 0 || ally.hp <= 0) {
            state.roadAllies.splice(i, 1);
            continue;
          }
          for (const e of state.enemies) {
            if (Math.hypot(e.x - ally.x, e.y - ally.y) <= 0.72) {
              e.slowMult = Math.min(e.slowMult, 0.2);
              if (ally.attackCooldown <= 0) {
                ally.attackCooldown = 0.75;
                e.hp -= ally.damage;
                e.hitFlash = 0.7;
                ally.hp -= 12;
                spawnRingParticles(e.x, e.y, "#ffd95a", 5);
              }
              break;
            }
          }
        }

        // Movimiento y habilidades de los invasores
        const sc = SCENARIOS[state.selectedScenarioId];
        for (let i = state.enemies.length - 1; i >= 0; i--) {
          const e = state.enemies[i];
          if (e.hp <= 0) {
            state.enemies.splice(i, 1);
            state.cacao += e.reward;
            flashStat(pillCacao, "flash-cacao");
            audio.playSFX("cacao");
            spawnRingParticles(e.x, e.y, "#ffd95a", 12);
            addFloatingText(e.x, e.y - 0.25, `+${e.reward} 🌰`, "#ffd95a");
            updateHUD();
            updateDockUI();
            continue;
          }

          e.walkPhase += simDt * 8.5;
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - simDt * 4);

          // Calcular ralentización por Sabia de la Niebla
          let slowFactor = e.slowMult;
          e.slowMult = 1;
          for (const t of state.towers) {
            if (t.type === "mist") {
              const rSpec = getTowerRankSpec(t);
              if (Math.hypot(e.x - (t.c + 0.5), e.y - (t.r + 0.5)) <= rSpec.range) {
                slowFactor = Math.min(slowFactor, rSpec.slowFactor || 0.55);
              }
            }
          }

          // Habilidad del Emisario: distrae defensores cercanos
          if (e.type === "emissary") {
            const dRad = ENEMY_SPECS.emissary.distractRadius;
            for (const t of state.towers) {
              if (Math.hypot(e.x - (t.c + 0.5), e.y - (t.r + 0.5)) <= dRad) {
                t.distractTimer = 0.4;
              }
            }
          }

          // Habilidad del Arcabucero: dispara a defensores cercanos
          if (e.type === "arquebusier") {
            e.attackTimer -= simDt;
            if (e.attackTimer <= 0) {
              const aSpec = ENEMY_SPECS.arquebusier;
              let nearTower = null;
              let minD = aSpec.attackRange;
              for (const t of state.towers) {
                const d = Math.hypot(e.x - (t.c + 0.5), e.y - (t.r + 0.5));
                if (d <= minD) {
                  minD = d;
                  nearTower = t;
                }
              }
              if (nearTower) {
                e.attackTimer = aSpec.attackCooldown;
                nearTower.hp -= aSpec.attackDamage;
                spawnRingParticles(nearTower.c + 0.5, nearTower.r + 0.5, "#ff6b35", 8);
                addFloatingText(nearTower.c + 0.5, nearTower.r + 0.15, `-${aSpec.attackDamage} ❤️`, "#ff8a8a");
                if (nearTower.hp <= 0) {
                  if (state.selectedTower === nearTower) closeCellMenu();
                  if (state.movingTower === nearTower) cancelMovingTower();
                  state.towers = state.towers.filter(item => item !== nearTower);
                  showToast(`¡${nearTower.displayName} fue derrotado por un arcabucero!`);
                }
              }
            }
          }

          const path = sc.paths[e.pathIdx] || sc.paths[0];
          const wp = path[e.waypointIdx];
          if (!wp) continue;

          // ¿Es boca de túnel subterráneo?
          if (wp.tunnelTo) {
            spawnRingParticles(e.x, e.y, "#8d6e4c", 10);
            e.x = wp.tunnelTo.c + 0.5;
            e.y = wp.tunnelTo.r + 0.5;
            e.waypointIdx += 2;
            spawnRingParticles(e.x, e.y, "#ffd95a", 10);
            continue;
          }

          const tx = wp.c + 0.5;
          const ty = wp.r + 0.5;
          const dx = tx - e.x;
          const dy = ty - e.y;
          const dist = Math.hypot(dx, dy);
          const step = e.speed * slowFactor * simDt;

          if (dist <= step) {
            e.x = tx;
            e.y = ty;
            e.waypointIdx++;

            if (e.waypointIdx >= path.length) {
              state.enemies.splice(i, 1);
              const dmg = e.type === "caceres" ? 3 : 1;
              state.lives = Math.max(0, state.lives - dmg);
              flashStat(pillLives, "flash-damage");
              audio.playSFX("damage");
              spawnRingParticles(tx, ty, "#ff595e", 16);
              addFloatingText(tx, ty - 0.3, `-${dmg} 🛡️`, "#ff8a8a");
              updateHUD();

              if (state.lives <= 0) {
                triggerEndGame(false);
                return;
              }
            }
          } else {
            e.x += (dx / dist) * step;
            e.y += (dy / dist) * step;
          }
        }

        // Acción de los defensores y sembradores
        for (const t of state.towers) {
          const rSpec = getTowerRankSpec(t);
          if (t.distractTimer > 0) {
            t.distractTimer = Math.max(0, t.distractTimer - simDt);
          }
          const rateMult = t.distractTimer > 0 ? 0.55 : 1.0;
          t.cooldown -= simDt * rateMult;

          const cx = t.c + 0.5;
          const cy = t.r + 0.5;

          // Sembrador de cacao
          if (t.type === "planter") {
            if (t.cooldown <= 0) {
              t.cooldown = rSpec.harvestInterval;
              const harvest = rSpec.harvestAmount;
              state.cacao += harvest;
              flashStat(pillCacao, "flash-cacao");
              audio.playSFX("cacao");
              spawnRingParticles(cx, cy, "#7be86b", 10);
              addFloatingText(cx, cy - 0.3, `+${harvest} 🌰`, "#8aff8a");
              updateHUD();
              updateDockUI();
            }
            continue;
          }

          if (t.type === "mist") {
            t.aimAngle += simDt * 1.4;
            continue;
          }

          // Buscar enemigos dentro del alcance
          let bestTarget = null;
          let bestScore = -1;
          for (const e of state.enemies) {
            const dist = Math.hypot(e.x - cx, e.y - cy);
            if (dist <= rSpec.range) {
              const score = e.waypointIdx * 100 - dist;
              if (score > bestScore) {
                bestScore = score;
                bestTarget = e;
              }
            }
          }

          if (t.type === "wheel") {
            t.aimAngle += simDt * 1.2;
            if (bestTarget && t.cooldown <= 0) {
              t.cooldown = rSpec.fireInterval;
              audio.playSFX("arrow");
              const count = rSpec.radialCount || 8;
              for (let k = 0; k < count; k++) {
                const ang = t.aimAngle + (Math.PI * 2 * k) / count;
                state.projectiles.push({
                  x: cx,
                  y: cy,
                  vx: Math.cos(ang) * rSpec.projSpeed,
                  vy: Math.sin(ang) * rSpec.projSpeed,
                  maxRange: rSpec.range + 0.35,
                  traveled: 0,
                  damage: rSpec.damage,
                  kind: rSpec.projKind,
                  angle: ang,
                  radial: true
                });
              }
            }
            continue;
          }

          if (bestTarget) {
            t.aimAngle = Math.atan2(bestTarget.y - cy, bestTarget.x - cx);
            if (t.cooldown <= 0) {
              t.cooldown = rSpec.fireInterval;
              audio.playSFX(rSpec.projKind === "stone" || rSpec.projKind === "boulder" ? "stone" : rSpec.projKind === "spear" ? "spear" : "arrow");

              state.projectiles.push({
                x: cx,
                y: cy,
                target: bestTarget,
                speed: rSpec.projSpeed,
                damage: rSpec.damage,
                kind: rSpec.projKind,
                splashRadius: rSpec.splashRadius || 0,
                cavalryMultiplier: rSpec.cavalryMultiplier || 1,
                angle: t.aimAngle,
                radial: false
              });
            }
          }
        }

        // Proyectiles
        for (let i = state.projectiles.length - 1; i >= 0; i--) {
          const p = state.projectiles[i];

          if (p.radial) {
            const step = Math.hypot(p.vx * simDt, p.vy * simDt);
            p.x += p.vx * simDt;
            p.y += p.vy * simDt;
            p.traveled += step;

            let hit = false;
            for (const e of state.enemies) {
              if (Math.hypot(e.x - p.x, e.y - p.y) <= 0.32) {
                e.hp -= p.damage;
                e.hitFlash = 0.8;
                hit = true;
                break;
              }
            }
            if (hit || p.traveled >= p.maxRange) {
              state.projectiles.splice(i, 1);
            }
            continue;
          }

          const target = p.target;
          if (!state.enemies.includes(target)) {
            state.projectiles.splice(i, 1);
            continue;
          }

          const dx = target.x - p.x;
          const dy = target.y - p.y;
          const dist = Math.hypot(dx, dy);
          const step = p.speed * simDt;
          p.angle = Math.atan2(dy, dx);

          if (dist <= step + 0.16) {
            const eSpec = ENEMY_SPECS[target.type];
            let dmg = p.damage;
            if (p.kind === "stone") dmg *= eSpec.stoneArmor;
            if (eSpec.isCavalry && p.cavalryMultiplier > 1) dmg *= p.cavalryMultiplier;

            if (p.splashRadius > 0) {
              spawnRingParticles(target.x, target.y, "#d4a66a", 12);
              for (const other of state.enemies) {
                if (Math.hypot(other.x - target.x, other.y - target.y) <= p.splashRadius) {
                  other.hp -= Math.round(dmg);
                  other.hitFlash = 0.9;
                }
              }
            } else {
              target.hp -= Math.round(dmg);
              target.hitFlash = 0.9;
              spawnRingParticles(target.x, target.y, "#ffd95a", 5);
            }

            state.projectiles.splice(i, 1);
          } else {
            p.x += (dx / dist) * step;
            p.y += (dy / dist) * step;
          }
        }

        // Partículas y textos flotantes
        for (let i = state.particles.length - 1; i >= 0; i--) {
          const pt = state.particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          if (pt.life <= 0) state.particles.splice(i, 1);
        }

        for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
          const ft = state.floatingTexts[i];
          ft.y -= 0.65 * dt;
          ft.life -= dt;
          if (ft.life <= 0) state.floatingTexts.splice(i, 1);
        }

        // Fin de oleada
        if (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) {
          state.waveActive = false;

          if (!sc.isEndless && state.waveIndex + 1 >= sc.wavesCount) {
            triggerEndGame(true);
          } else {
            state.waveIndex++;
            const bonus = 30 + state.waveIndex * 4;
            state.cacao += bonus;
            state.waveCountdown = 3.2;
            updateHUD();
            updateDockUI();
            showToast(`¡Oleada superada! +${bonus} semillas de cacao`);
          }
        }
      }

      function triggerEndGame(victory) {
        state.gameOver = true;
        state.waveActive = false;
        state.movingTower = null;
        movingBanner.classList.add("hidden");
        waveCountdownBanner.classList.add("hidden");
        closeCellMenu();

        const prof = getActiveProfile();
        const sc = SCENARIOS[state.selectedScenarioId];

        if (victory) {
          audio.playSFX("victory");
          const starsCount = state.lives >= 10 ? 3 : state.lives >= 5 ? 2 : 1;
          prof.stars[sc.id] = Math.max(prof.stars[sc.id] || 0, starsCount);

          const leftoverCacao = Math.max(0, state.cacao);
          const harvestGold = Math.floor(leftoverCacao / 10);
          const missionGold = 20 + starsCount * 10 + sc.id * 5;
          const totalGold = missionGold + harvestGold;
          const nextCaravanBonus = Math.min(35, Math.floor(leftoverCacao / 6));

          prof.goldCacao += totalGold;
          prof.caravanCacao = nextCaravanBonus;

          if (sc.id + 1 < SCENARIOS.length && prof.unlockedScenario < sc.id + 1) {
            prof.unlockedScenario = sc.id + 1;
          }
          saveProfilesStore();

          modalBadge.textContent = "🏆";
          modalTitle.textContent = `¡Victoria en ${sc.shortName}!`;
          modalStars.textContent = "⭐".repeat(starsCount);
          modalBody.textContent = `Protegiste el Peñón con ${state.lives} escudos. Misión: +${missionGold} ✨ | Cosecha sobrante (${leftoverCacao} 🌰): +${harvestGold} ✨ (Total: +${totalGold} Cacao Dorado ✨) y +${nextCaravanBonus} 🌰 de caravana para la siguiente batalla.`;
          btnModalNext.classList.toggle("hidden", sc.id + 1 >= SCENARIOS.length);
        } else {
          audio.playSFX("damage");
          const consolationGold = Math.max(5, state.waveIndex * 3 + Math.floor(state.cacao / 20));
          prof.goldCacao += consolationGold;
          prof.caravanCacao = 0;
          saveProfilesStore();

          modalBadge.textContent = "🛡️";
          modalTitle.textContent = "¡Reagrupemos las Fuerzas Lencas!";
          modalStars.textContent = sc.isEndless ? `Oleada alcanzada: ${state.waveIndex + 1}` : "";
          modalBody.textContent = `Obtuviste ✨ ${consolationGold} Cacao Dorado. Sube de rango a tus guerreros hasta Capitanes y coloca Atalayas frente a la caballería.`;
          btnModalNext.classList.add("hidden");
        }

        openModal(endModal);
      }

      /* =====================================================================
         11. RENDERIZADO REALISTA DEL PAISAJE Y ENTIDADES
         ===================================================================== */
      function drawNaturalLandscape() {
        const s = cellSize;
        const w = state.cols * s;
        const h = state.rows * s;

        // 1. Pradera continua de montaña sin líneas de cuadrícula
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, "#639a4b");
        grad.addColorStop(0.5, "#568c40");
        grad.addColorStop(1, "#497b35");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Relieves suaves de lomas en el fondo
        ctx.fillStyle = "rgba(255, 245, 190, 0.06)";
        ctx.beginPath();
        ctx.ellipse(w * 0.25, h * 0.3, w * 0.22, h * 0.18, 0, 0, Math.PI * 2);
        ctx.ellipse(w * 0.72, h * 0.68, w * 0.25, h * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Riachuelo de montaña y puentes de madera
        for (let r = 0; r < state.rows; r++) {
          for (let c = 0; c < state.cols; c++) {
            const cell = state.grid[r][c];
            if (cell === 3 || cell === 4) {
              ctx.fillStyle = "#3a86ff";
              ctx.fillRect(c * s + s * 0.14, r * s, s * 0.72, s);
              ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
              const waveY = r * s + ((state.pulseTime * 24 + r * 17) % s);
              ctx.fillRect(c * s + s * 0.28, waveY, s * 0.44, 2.5);
            }
          }
        }

        // 3. Senderos de tierra continuos con borde orgánico
        const sc = SCENARIOS[state.selectedScenarioId];
        sc.paths.forEach((path) => {
          for (let i = 0; i < path.length - 1; i++) {
            const a = path[i];
            const b = path[i + 1];
            if (a.tunnelTo) continue;

            const x1 = (a.c + 0.5) * s;
            const y1 = (a.r + 0.5) * s;
            const x2 = (b.c + 0.5) * s;
            const y2 = (b.r + 0.5) * s;

            ctx.save();
            ctx.lineCap = "round";
            ctx.lineJoin = "round";

            // Borde oscuro del camino
            ctx.strokeStyle = "#9c6b36";
            ctx.lineWidth = s * 0.78;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            // Tierra ocre central
            ctx.strokeStyle = "#d9ad73";
            ctx.lineWidth = s * 0.62;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            ctx.restore();
          }

          // Flecha de entrada en el primer punto del sendero
          const entry = path[0];
          const ex = (entry.c + 0.35) * s;
          const ey = (entry.r + 0.5) * s;
          ctx.fillStyle = "rgba(150, 42, 22, 0.75)";
          ctx.beginPath();
          ctx.moveTo(ex - s * 0.14, ey - s * 0.13);
          ctx.lineTo(ex + s * 0.16, ey);
          ctx.lineTo(ex - s * 0.14, ey + s * 0.13);
          ctx.closePath();
          ctx.fill();
        });

        // 4. Puentes de madera sobre el riachuelo
        for (let r = 0; r < state.rows; r++) {
          for (let c = 0; c < state.cols; c++) {
            if (state.grid[r][c] === 4) {
              ctx.fillStyle = "#7f4f24";
              ctx.strokeStyle = "#26180d";
              ctx.lineWidth = 2;
              ctx.fillRect(c * s + s * 0.06, r * s + s * 0.16, s * 0.88, s * 0.68);
              ctx.strokeRect(c * s + s * 0.06, r * s + s * 0.16, s * 0.88, s * 0.68);
            }
          }
        }

        // 5. Cuevas / Túneles subterráneos
        (sc.tunnels || []).forEach((tun) => {
          [tun.entry, tun.exit].forEach((pt, idx) => {
            const tx = (pt.c + 0.5) * s;
            const ty = (pt.r + 0.5) * s;
            ctx.save();
            ctx.fillStyle = "#4a443c";
            ctx.strokeStyle = "#26180d";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(tx, ty + s * 0.08, s * 0.34, Math.PI, 0);
            ctx.lineTo(tx + s * 0.34, ty + s * 0.32);
            ctx.lineTo(tx - s * 0.34, ty + s * 0.32);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = idx === 0 ? "#1b1714" : "#3a2614";
            ctx.beginPath();
            ctx.arc(tx, ty + s * 0.12, s * 0.21, Math.PI, 0);
            ctx.lineTo(tx + s * 0.21, ty + s * 0.32);
            ctx.lineTo(tx - s * 0.21, ty + s * 0.32);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          });
        });

        // 6. Pinos, rocas y flores en praderas libres
        for (const pr of state.props) {
          if (getTowerAt(pr.c, pr.r)) continue;
          const px = (pr.c + pr.ox) * s;
          const py = (pr.r + pr.oy) * s;
          if (pr.kind === "pine") {
            ctx.fillStyle = "#2d5a27";
            ctx.beginPath();
            ctx.moveTo(px, py - s * 0.16);
            ctx.lineTo(px - s * 0.11, py + s * 0.08);
            ctx.lineTo(px + s * 0.11, py + s * 0.08);
            ctx.closePath();
            ctx.fill();
          } else if (pr.kind === "rock") {
            ctx.fillStyle = "#8d99ae";
            ctx.beginPath();
            ctx.ellipse(px, py, s * 0.08, s * 0.05, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = "#ffd95a";
            ctx.beginPath();
            ctx.arc(px, py, s * 0.038, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 7. Monumento Peñón de Cerquín en la meta
        const goalPath = sc.paths[0];
        const goal = goalPath[goalPath.length - 1];
        drawPenonMonument(goal.c * s, goal.r * s, s);
      }

      function drawPenonMonument(x, y, s) {
        ctx.save();
        ctx.fillStyle = "#7c7365";
        ctx.strokeStyle = "#26180d";
        ctx.lineWidth = 2.4;

        ctx.beginPath();
        ctx.moveTo(x + s * 0.08, y + s * 0.88);
        ctx.lineTo(x + s * 0.22, y + s * 0.28);
        ctx.lineTo(x + s * 0.48, y + s * 0.18);
        ctx.lineTo(x + s * 0.66, y + s * 0.12);
        ctx.lineTo(x + s * 0.88, y + s * 0.32);
        ctx.lineTo(x + s * 0.94, y + s * 0.88);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#a39887";
        ctx.beginPath();
        ctx.moveTo(x + s * 0.48, y + s * 0.18);
        ctx.lineTo(x + s * 0.66, y + s * 0.12);
        ctx.lineTo(x + s * 0.74, y + s * 0.88);
        ctx.lineTo(x + s * 0.4, y + s * 0.88);
        ctx.closePath();
        ctx.fill();

        const poleX = x + s * 0.64;
        const poleTop = y + s * 0.02;
        ctx.beginPath();
        ctx.moveTo(poleX, y + s * 0.18);
        ctx.lineTo(poleX, poleTop);
        ctx.stroke();

        const wave = Math.sin(state.pulseTime * 5) * (s * 0.03);
        ctx.fillStyle = "#e63946";
        ctx.beginPath();
        ctx.moveTo(poleX, poleTop);
        ctx.lineTo(poleX + s * 0.26, poleTop + s * 0.06 + wave);
        ctx.lineTo(poleX, poleTop + s * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      function drawRangeCircle(cx, cy, rad, fillStyle, strokeStyle) {
        ctx.save();
        ctx.fillStyle = fillStyle;
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      function drawTowersAndRanges() {
        const s = cellSize;

        // 1. Círculo de alcance y aro brillante si hay torre seleccionada o en movimiento
        const highlightedTower = state.selectedTower || state.movingTower;
        if (highlightedTower) {
          const rSpec = getTowerRankSpec(highlightedTower);
          const hcx = (highlightedTower.c + 0.5) * s;
          const hcy = (highlightedTower.r + 0.5) * s;
          const isMoving = Boolean(state.movingTower);

          drawRangeCircle(
            hcx,
            hcy,
            rSpec.range * s,
            isMoving ? "rgba(78, 168, 222, 0.22)" : "rgba(255, 224, 71, 0.24)",
            isMoving ? "#4ea8de" : "#ffe047"
          );

          // Aro brillante en el suelo debajo del defensor seleccionado
          const pulse = (Math.sin(state.pulseTime * 7) + 1) * 0.5;
          ctx.save();
          ctx.strokeStyle = isMoving ? "#4ea8de" : "#ffe047";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(hcx, hcy + s * 0.32, s * (0.36 + pulse * 0.06), s * (0.15 + pulse * 0.03), 0, 0, Math.PI * 2);
          ctx.stroke();

          // Flecha indicadora rebotando encima de su cabeza
          const bounce = Math.sin(state.pulseTime * 8) * (s * 0.06);
          const arrowY = hcy - s * 0.56 + bounce;
          ctx.fillStyle = isMoving ? "#4ea8de" : "#ffe047";
          ctx.strokeStyle = "#26180d";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(hcx, arrowY + s * 0.14);
          ctx.lineTo(hcx - s * 0.12, arrowY);
          ctx.lineTo(hcx + s * 0.12, arrowY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Previsualización de destino cuando se está moviendo un defensor
        if (state.movingTower) {
          const { c, r } = state.cursor;
          if (state.grid[r][c] === 0 && !getTowerAt(c, r)) {
            const rSpec = getTowerRankSpec(state.movingTower);
            drawRangeCircle((c + 0.5) * s, (r + 0.5) * s, rSpec.range * s, "rgba(123, 232, 107, 0.24)", "#7be86b");
            ctx.save();
            ctx.globalAlpha = 0.72;
            drawCartoonSprite(ctx, state.movingTower.type, (c + 0.5) * s, (r + 0.5) * s, s * 0.94, {
              rank: state.movingTower.rank
            });
            ctx.restore();
          }
        }

        // 2. Círculo de alcance recién colocado
        if (state.recentPlacedRing) {
          drawRangeCircle(
            (state.recentPlacedRing.c + 0.5) * s,
            (state.recentPlacedRing.r + 0.5) * s,
            state.recentPlacedRing.range * s,
            "rgba(123, 232, 107, 0.22)",
            "#7be86b"
          );
        }

        // 3. Previsualización de alcance ANTES de colocar (unidad armada, poder armado o menú abierto)
        if (state.armedPowerType) {
          const pSpec = POWER_SPECS[state.armedPowerType];
          const { c, r } = state.cursor;
          const color = state.armedPowerType === "fire" ? "rgba(255, 107, 53, 0.28)"
            : state.armedPowerType === "wasps" ? "rgba(255, 217, 90, 0.28)"
              : "rgba(123, 232, 107, 0.28)";
          drawRangeCircle((c + 0.5) * s, (r + 0.5) * s, pSpec.radius * s, color, "#ffffff");
        }

        let previewType = state.armedUnitType;
        if (!previewType && !cellActionMenu.classList.contains("hidden")) {
          const focusedMenuBtn = cellMenuOptions.querySelector(".cell-menu-btn.nav-focus");
          if (focusedMenuBtn && focusedMenuBtn.dataset.previewUnit) {
            previewType = focusedMenuBtn.dataset.previewUnit;
          }
        }

        if (previewType) {
          const { c, r } = state.cursor;
          if (state.grid[r][c] === 0 && !getTowerAt(c, r)) {
            const prof = getActiveProfile();
            const featherBonus = previewType === "lempira" ? 1 + (prof.upgrades.hawkFeathers || 0) * 0.12 : 1;
            const rangeCells = UNIT_SPECS[previewType].ranks[0].range * featherBonus;
            drawRangeCircle((c + 0.5) * s, (r + 0.5) * s, rangeCells * s, "rgba(123, 232, 107, 0.25)", "#7be86b");
          }
        }

        // 4. Dibujar auras de niebla y defensores colocados
        for (const t of state.towers) {
          const cx = (t.c + 0.5) * s;
          const cy = (t.r + 0.5) * s;

          if (t.type === "mist") {
            const rSpec = getTowerRankSpec(t);
            ctx.save();
            ctx.fillStyle = "rgba(144, 224, 239, 0.18)";
            ctx.strokeStyle = "rgba(144, 224, 239, 0.45)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(cx, cy, rSpec.range * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          drawCartoonSprite(ctx, t.type, cx, cy, s * 0.94, {
            rank: t.rank,
            aimAngle: t.aimAngle
          });

          if (t.hp < t.maxHp) {
            const bw = s * 0.52;
            const bh = Math.max(4, s * 0.07);
            const by = cy - s * 0.46;
            ctx.fillStyle = "rgba(0,0,0,0.7)";
            ctx.fillRect(cx - bw / 2, by, bw, bh);
            ctx.fillStyle = "#5ec4ff";
            ctx.fillRect(cx - bw / 2 + 1, by + 1, (bw - 2) * Math.max(0, t.hp / t.maxHp), bh - 2);
          }

          if (t.rank >= 2) {
            ctx.fillStyle = t.rank === 3 ? "#ffd95a" : "#7be86b";
            ctx.strokeStyle = "#26180d";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx + s * 0.26, cy - s * 0.28, s * 0.11, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#26180d";
            ctx.font = `900 ${Math.max(9, Math.floor(s * 0.14))}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(t.rank), cx + s * 0.26, cy - s * 0.27);
          }
        }
      }

      function drawEnemiesAndProjectiles() {
        const s = cellSize;

        // Zonas activas de Avispas y Fuego de Ocote en el camino
        for (const hz of state.hazardZones) {
          const hx = hz.x * s;
          const hy = hz.y * s;
          const rad = hz.radius * s;
          ctx.save();
          if (hz.kind === "fire") {
            ctx.fillStyle = "rgba(255, 107, 53, 0.28)";
            ctx.beginPath();
            ctx.arc(hx, hy, rad, 0, Math.PI * 2);
            ctx.fill();
            for (let f = 0; f < 7; f++) {
              const ang = (Math.PI * 2 * f) / 7 + state.pulseTime * 3;
              const fx = hx + Math.cos(ang) * rad * 0.55;
              const fy = hy + Math.sin(ang) * rad * 0.55;
              ctx.fillStyle = f % 2 === 0 ? "#ff9f1c" : "#e63946";
              ctx.beginPath();
              ctx.arc(fx, fy, s * 0.11, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            ctx.fillStyle = "rgba(255, 217, 90, 0.22)";
            ctx.beginPath();
            ctx.arc(hx, hy, rad, 0, Math.PI * 2);
            ctx.fill();
            for (let w = 0; w < 9; w++) {
              const ang = (Math.PI * 2 * w) / 9 + state.pulseTime * 9;
              const wx = hx + Math.cos(ang) * rad * (0.3 + (w % 3) * 0.22);
              const wy = hy + Math.sin(ang * 1.3) * rad * 0.55;
              ctx.fillStyle = "#ffd95a";
              ctx.strokeStyle = "#1d140e";
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.ellipse(wx, wy, s * 0.06, s * 0.04, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        // Guerreros de Emboscada bloqueando el camino
        for (const ally of state.roadAllies) {
          drawCartoonSprite(ctx, "warrior", ally.x * s, ally.y * s, s * 0.85, { rank: 2 });
        }

        for (const e of state.enemies) {
          const ex = e.x * s;
          const ey = e.y * s;
          drawCartoonSprite(ctx, e.type, ex, ey, s * 0.94, {
            phase: e.walkPhase,
            hitFlash: e.hitFlash
          });

          const barW = s * 0.56;
          const barH = Math.max(4.5, s * 0.075);
          const barY = ey - s * 0.46;
          const ratio = Math.max(0, e.hp / e.maxHp);

          ctx.fillStyle = "rgba(18, 18, 18, 0.78)";
          ctx.fillRect(ex - barW / 2, barY, barW, barH);
          ctx.fillStyle = ratio > 0.5 ? "#52d652" : ratio > 0.25 ? "#ffca3a" : "#ff595e";
          ctx.fillRect(ex - barW / 2 + 1, barY + 1, (barW - 2) * ratio, barH - 2);
        }

        for (const p of state.projectiles) {
          ctx.save();
          ctx.translate(p.x * s, p.y * s);
          ctx.rotate(p.angle);
          if (p.kind === "stone") {
            ctx.fillStyle = "#8d99ae";
            ctx.beginPath();
            ctx.arc(0, 0, s * 0.06, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === "boulder") {
            ctx.fillStyle = "#6c757d";
            ctx.strokeStyle = "#212529";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, s * 0.13, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (p.kind === "spear") {
            ctx.strokeStyle = "#ffd95a";
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(-s * 0.19, 0);
            ctx.lineTo(s * 0.19, 0);
            ctx.stroke();
          } else {
            ctx.strokeStyle = p.kind === "lempira_arrow" ? "#ffd95a" : "#7f4f24";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-s * 0.14, 0);
            ctx.lineTo(s * 0.14, 0);
            ctx.stroke();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.moveTo(s * 0.19, 0);
            ctx.lineTo(s * 0.1, -s * 0.045);
            ctx.lineTo(s * 0.1, s * 0.045);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        for (const pt of state.particles) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x * s, pt.y * s, pt.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        for (const ft of state.floatingTexts) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, ft.life * 1.3);
          ctx.font = `900 ${Math.max(13, Math.floor(s * 0.24))}px sans-serif`;
          ctx.textAlign = "center";
          ctx.strokeStyle = "#26180d";
          ctx.lineWidth = 3.5;
          ctx.strokeText(ft.text, ft.x * s, ft.y * s);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x * s, ft.y * s);
          ctx.restore();
        }
      }

      function drawHybridSelector() {
        const s = cellSize;
        const { c, r } = state.cursor;
        const x = c * s;
        const y = r * s;
        const pulse = (Math.sin(state.pulseTime * 6) + 1) * 0.5;
        const pad = 3 + pulse * 2;

        ctx.save();
        ctx.strokeStyle = state.navZone === "grid" ? "#ffe047" : "rgba(255, 224, 71, 0.5)";
        ctx.lineWidth = state.navZone === "grid" ? 3.8 : 2.2;
        ctx.strokeRect(x + pad, y + pad, s - pad * 2, s - pad * 2);
        ctx.restore();
      }

      function render() {
        if (state.screen !== "game") return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawNaturalLandscape();
        drawTowersAndRanges();
        drawEnemiesAndProjectiles();
        drawHybridSelector();
      }

      /* =====================================================================
         12. CONTROL 100% NAVEGABLE CON FLECHAS + OK EN TODOS LOS MENÚS
         ===================================================================== */
      function getActiveModal() {
        const modals = [storyModal, codexModal, villageModal, profilesModal, settingsModal, installModal, endModal];
        return modals.find(m => !m.classList.contains("hidden")) || null;
      }

      function openModal(modalEl) {
        modalEl.classList.remove("hidden");
        state.modalFocusIdx = 0;
        updateModalFocus(modalEl);
      }

      function closeModal(modalEl) {
        modalEl.classList.add("hidden");
        if (state.screen === "start") updateStartFocus();
      }

      function closeAllModals() {
        [storyModal, codexModal, villageModal, profilesModal, settingsModal, installModal, endModal].forEach(m => m.classList.add("hidden"));
        state.paused = false;
        if (state.screen === "start") updateStartFocus();
      }

      function updateStartFocus() {
        const items = Array.from(startScreen.querySelectorAll("[data-nav='start']:not(.hidden)"));
        items.forEach((el, idx) => el.classList.toggle("nav-focus", idx === state.startFocusIdx));
      }

      function updateModalFocus(modalEl) {
        const items = Array.from(modalEl.querySelectorAll("button:not(.hidden), input"));
        items.forEach((el, idx) => el.classList.toggle("nav-focus", idx === state.modalFocusIdx));
      }

      function dispatchNavAction(action) {
        audio.ensureContext();
        const activeModal = getActiveModal();

        // 1. Navegación dentro de cualquier Modal abierto
        if (activeModal) {
          const items = Array.from(activeModal.querySelectorAll("button:not(.hidden), input"));
          if (items.length === 0) return;

          if (action === "left" || action === "up") {
            audio.playSFX("cursor");
            state.modalFocusIdx = (state.modalFocusIdx - 1 + items.length) % items.length;
            updateModalFocus(activeModal);
          } else if (action === "right" || action === "down") {
            audio.playSFX("cursor");
            state.modalFocusIdx = (state.modalFocusIdx + 1) % items.length;
            updateModalFocus(activeModal);
          } else if (action === "confirm") {
            const target = items[state.modalFocusIdx];
            if (target) target.click();
          } else if (action === "back") {
            if (activeModal === storyModal) {
              btnStoryOk.click();
            } else if (activeModal !== endModal) {
              closeModal(activeModal);
            }
          }
          return;
        }

        // 2. Navegación en Pantalla de Inicio
        if (state.screen === "start") {
          const items = Array.from(startScreen.querySelectorAll("[data-nav='start']:not(.hidden)"));
          if (items.length === 0) return;

          if (action === "left" || action === "up") {
            audio.playSFX("cursor");
            state.startFocusIdx = (state.startFocusIdx - 1 + items.length) % items.length;
            updateStartFocus();
          } else if (action === "right" || action === "down") {
            audio.playSFX("cursor");
            state.startFocusIdx = (state.startFocusIdx + 1) % items.length;
            updateStartFocus();
          } else if (action === "confirm") {
            const target = items[state.startFocusIdx];
            if (target) target.click();
          }
          return;
        }

        // 3. Navegación en Menú Flotante de Casilla (Cuadrícula 2D o Lista)
        if (!cellActionMenu.classList.contains("hidden")) {
          const items = Array.from(cellMenuOptions.querySelectorAll(".cell-menu-btn"));
          if (items.length === 0) return;
          const isGrid = cellActionMenu.classList.contains("grid-mode");
          const cols = isGrid ? (window.innerWidth >= 960 ? 3 : 2) : 1;

          if (action === "left") {
            audio.playSFX("cursor");
            state.cellMenuFocusIdx = (state.cellMenuFocusIdx - 1 + items.length) % items.length;
            updateCellMenuFocus();
          } else if (action === "right") {
            audio.playSFX("cursor");
            state.cellMenuFocusIdx = (state.cellMenuFocusIdx + 1) % items.length;
            updateCellMenuFocus();
          } else if (action === "up") {
            audio.playSFX("cursor");
            state.cellMenuFocusIdx = Math.max(0, state.cellMenuFocusIdx - cols);
            updateCellMenuFocus();
          } else if (action === "down") {
            audio.playSFX("cursor");
            state.cellMenuFocusIdx = Math.min(items.length - 1, state.cellMenuFocusIdx + cols);
            updateCellMenuFocus();
          } else if (action === "confirm") {
            if (items[state.cellMenuFocusIdx]) items[state.cellMenuFocusIdx].click();
          } else if (action === "back") {
            closeCellMenu();
          }
          return;
        }

        // 4. Navegación fluida en el Tablero de Juego (HUD <-> Tablero <-> Barra Inferior)
        if (action === "left") {
          audio.playSFX("cursor");
          if (state.navZone === "grid") {
            state.cursor.c = (state.cursor.c - 1 + state.cols) % state.cols;
          } else if (state.navZone === "hud") {
            state.hudFocusIdx = (state.hudFocusIdx - 1 + hudButtons.length) % hudButtons.length;
            updateHUD();
          } else if (state.navZone === "dock") {
            const count = allDockButtons.length;
            state.dockFocusIdx = (state.dockFocusIdx - 1 + count) % count;
            updateDockUI();
          }
        } else if (action === "right") {
          audio.playSFX("cursor");
          if (state.navZone === "grid") {
            state.cursor.c = (state.cursor.c + 1) % state.cols;
          } else if (state.navZone === "hud") {
            state.hudFocusIdx = (state.hudFocusIdx + 1) % hudButtons.length;
            updateHUD();
          } else if (state.navZone === "dock") {
            const count = allDockButtons.length;
            state.dockFocusIdx = (state.dockFocusIdx + 1) % count;
            updateDockUI();
          }
        } else if (action === "up") {
          audio.playSFX("cursor");
          if (state.navZone === "dock") {
            state.navZone = "grid";
            updateDockUI();
          } else if (state.navZone === "grid") {
            if (state.cursor.r > 0) state.cursor.r -= 1;
            else {
              state.navZone = "hud";
              state.hudFocusIdx = 0;
              updateHUD();
            }
          }
        } else if (action === "down") {
          audio.playSFX("cursor");
          if (state.navZone === "hud") {
            state.navZone = "grid";
            updateHUD();
          } else if (state.navZone === "grid") {
            if (state.cursor.r < state.rows - 1) state.cursor.r += 1;
            else {
              state.navZone = "dock";
              state.dockFocusIdx = 0;
              updateDockUI();
            }
          }
        } else if (action === "confirm") {
          if (state.navZone === "hud") {
            hudButtons[state.hudFocusIdx].click();
          } else if (state.navZone === "dock") {
            allDockButtons[state.dockFocusIdx].click();
            state.navZone = "grid";
            updateDockUI();
          } else {
            handleTileInteraction(state.cursor.c, state.cursor.r, true);
          }
        } else if (action === "back") {
          state.armedUnitType = null;
          state.armedPowerType = null;
          cancelMovingTower();
          state.selectedTower = null;
          state.navZone = "grid";
          updateHUD();
          updateDockUI();
        }
      }

      window.addEventListener("keydown", (e) => {
        if (document.activeElement === newProfileNameInput && e.key.length === 1) return;

        const keyMap = {
          ArrowUp: "up",
          ArrowDown: "down",
          ArrowLeft: "left",
          ArrowRight: "right",
          Enter: "confirm",
          " ": "confirm",
          Escape: "back",
          Backspace: "back"
        };
        if (keyMap[e.key]) {
          e.preventDefault();
          dispatchNavAction(keyMap[e.key]);
          return;
        }
        if (state.screen === "game" && !getActiveModal()) {
          const k = e.key.toLowerCase();
          if (k === "1") placeTowerAt(state.cursor.c, state.cursor.r, "warrior");
          else if (k === "2") placeTowerAt(state.cursor.c, state.cursor.r, "planter");
          else if (k === "3") placeTowerAt(state.cursor.c, state.cursor.r, "mist");
          else if (k === "4") placeTowerAt(state.cursor.c, state.cursor.r, "wheel");
          else if (k === "5") placeTowerAt(state.cursor.c, state.cursor.r, "catapult");
          else if (k === "6") placeTowerAt(state.cursor.c, state.cursor.r, "lempira");
          else if (k === "7") placeTowerAt(state.cursor.c, state.cursor.r, "tower");
          else if (k === "q") activateSpecialPowerAt(state.cursor.c, state.cursor.r, "wasps");
          else if (k === "e") activateSpecialPowerAt(state.cursor.c, state.cursor.r, "fire");
          else if (k === "r") activateSpecialPowerAt(state.cursor.c, state.cursor.r, "ambush");
        }
      });

      /* Gamepad Bluetooth */
      const gpPrev = {};
      function pollGamepad() {
        if (!navigator.getGamepads) return;
        const pads = navigator.getGamepads();
        const gp = pads && (pads[0] || pads[1]);
        if (!gp) return;

        const b = (i) => gp.buttons[i] && gp.buttons[i].pressed;
        const axX = gp.axes[0] || 0;
        const axY = gp.axes[1] || 0;

        const curr = {
          up: b(12) || axY < -0.55,
          down: b(13) || axY > 0.55,
          left: b(14) || axX < -0.55,
          right: b(15) || axX > 0.55,
          confirm: b(0),
          back: b(1)
        };

        for (const act of Object.keys(curr)) {
          if (curr[act] && !gpPrev[act]) dispatchNavAction(act);
          gpPrev[act] = curr[act];
        }
      }

      /* =====================================================================
         13. CÓDICE, PWA Y EXPORTADOR ZIP DE CARPETA SEPARADA
         ===================================================================== */
      function renderCodexItems(tab) {
        tabCodexDefenders.classList.toggle("active", tab === "defenders");
        tabCodexEnemies.classList.toggle("active", tab === "enemies");
        codexGrid.innerHTML = "";

        const list = tab === "defenders" ? CODEX_DEFENDERS : CODEX_ENEMIES;
        list.forEach((item) => {
          const card = document.createElement("div");
          card.className = "codex-item";
          const cv = document.createElement("canvas");
          cv.width = 76;
          cv.height = 76;
          drawCartoonSprite(cv.getContext("2d"), item.kind, 38, 44, 62, { rank: item.rank });

          const info = document.createElement("div");
          info.innerHTML = `<strong>${item.name}</strong><span class="cost-tag">${item.cost}</span><p>${item.desc}</p>`;
          card.appendChild(cv);
          card.appendChild(info);
          codexGrid.appendChild(card);
        });
      }

      function setupMobilePWA() {
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
        if (!isMobile || isStandalone) return;

        btnInstallStart.classList.remove("hidden");
        const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);

        window.addEventListener("beforeinstallprompt", (e) => {
          e.preventDefault();
          deferredInstallPrompt = e;
          btnInstallStart.classList.remove("hidden");
        });

        btnInstallStart.addEventListener("click", () => {
          if (isIOS && !deferredInstallPrompt) {
            installInstructions.innerHTML = "En Safari, toca el botón <strong>Compartir</strong> y luego <strong>Agregar a pantalla de inicio</strong> para instalarlo como aplicación.";
            btnTriggerInstall.classList.add("hidden");
          } else {
            btnTriggerInstall.classList.remove("hidden");
          }
          openModal(installModal);
        });

        btnTriggerInstall.addEventListener("click", async () => {
          if (deferredInstallPrompt) {
            deferredInstallPrompt.prompt();
            await deferredInstallPrompt.userChoice;
            deferredInstallPrompt = null;
          }
          closeModal(installModal);
        });

        btnCloseInstall.addEventListener("click", () => closeModal(installModal));
      }

      function dataURLToUint8Array(dataURL) {
        const base64 = dataURL.split(",")[1];
        const bin = atob(base64);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return arr;
      }

      function renderIconDataURL(size) {
        const cv = document.createElement("canvas");
        cv.width = size;
        cv.height = size;
        const c = cv.getContext("2d");
        c.fillStyle = "#243c2c";
        c.fillRect(0, 0, size, size);
        c.strokeStyle = "#f5b82e";
        c.lineWidth = Math.max(4, size * 0.04);
        c.strokeRect(size * 0.04, size * 0.04, size * 0.92, size * 0.92);
        drawCartoonSprite(c, "lempira", size * 0.5, size * 0.56, size * 0.72, { rank: 2 });
        return cv.toDataURL("image/png");
      }

      function renderSpritePngBytes(kind, rank = 1) {
        const cv = document.createElement("canvas");
        cv.width = 128;
        cv.height = 128;
        const c = cv.getContext("2d");
        drawCartoonSprite(c, kind, 64, 74, 102, { rank });
        return dataURLToUint8Array(cv.toDataURL("image/png"));
      }

      function buildZipBlob(files) {
        const encoder = new TextEncoder();
        const crcTable = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
          let c = i;
          for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
          crcTable[i] = c;
        }
        const crc32 = (bytes) => {
          let crc = 0xFFFFFFFF;
          for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
          return (crc ^ 0xFFFFFFFF) >>> 0;
        };

        const localChunks = [];
        const centralChunks = [];
        let offset = 0;

        for (const f of files) {
          const nameBytes = encoder.encode(f.name);
          const dataBytes = f.bytes ? f.bytes : encoder.encode(f.content);
          const crc = crc32(dataBytes);

          const localHdr = new Uint8Array(30 + nameBytes.length);
          const lv = new DataView(localHdr.buffer);
          lv.setUint32(0, 0x04034b50, true);
          lv.setUint16(4, 20, true);
          lv.setUint16(8, 0, true);
          lv.setUint32(14, crc, true);
          lv.setUint32(18, dataBytes.length, true);
          lv.setUint32(22, dataBytes.length, true);
          lv.setUint16(26, nameBytes.length, true);
          localHdr.set(nameBytes, 30);

          localChunks.push(localHdr, dataBytes);

          const centralHdr = new Uint8Array(46 + nameBytes.length);
          const cv = new DataView(centralHdr.buffer);
          cv.setUint32(0, 0x02014b50, true);
          cv.setUint16(4, 20, true);
          cv.setUint16(6, 20, true);
          cv.setUint32(16, crc, true);
          cv.setUint32(20, dataBytes.length, true);
          cv.setUint32(24, dataBytes.length, true);
          cv.setUint16(28, nameBytes.length, true);
          cv.setUint32(42, offset, true);
          centralHdr.set(nameBytes, 46);

          centralChunks.push(centralHdr);
          offset += localHdr.length + dataBytes.length;
        }

        const centralSize = centralChunks.reduce((acc, a) => acc + a.length, 0);
        const eocd = new Uint8Array(22);
        const ev = new DataView(eocd.buffer);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(8, files.length, true);
        ev.setUint16(10, files.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, offset, true);

        return new Blob([...localChunks, ...centralChunks, eocd], { type: "application/zip" });
      }

      function exportProjectAsZip() {
        const docHtml = document.documentElement.outerHTML;
        const styleMatch = docHtml.match(/<style>([\s\S]*?)<\/style>/i);
        const cssText = styleMatch ? styleMatch[1].trim() : "";

        const extractMod = (name) => {
          const re = new RegExp(`/\\* === START MODULE: ${name} === \\*/([\\s\\S]*?)/\\* === END MODULE: ${name} === \\*/`);
          const m = docHtml.match(re);
          return m ? m[1].trim() : "";
        };

        const bodyMatch = docHtml.match(/<body>([\s\S]*?)<script>/i);
        let bodyInner = bodyMatch ? bodyMatch[1].trim() : "";
        // Garantizar que los modales no queden abiertos en el HTML exportado
        bodyInner = bodyInner.replace(/id="settings-modal" class="modal-backdrop"/g, 'id="settings-modal" class="modal-backdrop hidden"');

        const cleanHtml = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <meta name="theme-color" content="#243c2c" />
  <link rel="manifest" href="manifest.json" />
  <link rel="icon" type="image/png" href="assets/icons/icon-192.png" />
  <title>Guardianes de Cerquín: La Historia de Lempira</title>
  <link rel="stylesheet" href="css/styles.css" />
</head>
<body>
${bodyInner}
  <script src="js/audio.js"><\/script>
  <script src="js/data.js"><\/script>
  <script src="js/sprites.js"><\/script>
  <script src="js/game.js"><\/script>
</body>
</html>`;

        const manifestJson = JSON.stringify({
          name: "Guardianes de Cerquín: La Historia de Lempira",
          short_name: "Guardianes Lempira",
          start_url: "./index.html",
          display: "fullscreen",
          orientation: "landscape",
          background_color: "#18261a",
          theme_color: "#243c2c",
          icons: [
            { src: "assets/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "assets/icons/icon-512.png", sizes: "512x512", type: "image/png" }
          ]
        }, null, 2);

        const swJs = `const CACHE_NAME = "cerquin-lempira-v3";
const ASSETS = ["./", "./index.html", "./css/styles.css", "./js/audio.js", "./js/data.js", "./js/sprites.js", "./js/game.js", "./manifest.json"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS))));
self.addEventListener("fetch", e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));`;

        const readmeMd = `# Guardianes de Cerquín: La Historia de Lempira

Carpeta completa lista para subir a GitHub Pages, Netlify o cualquier servidor web:
- \`index.html\`
- \`css/styles.css\`
- \`js/audio.js\`, \`js/data.js\`, \`js/sprites.js\`, \`js/game.js\`
- \`assets/icons/\` y \`assets/sprites/\` (imágenes PNG generadas)
- \`manifest.json\` y \`sw.js\` (aplicación móvil instalable)`;

        const spriteKinds = [
          ["guerrero-rango1.png", "warrior", 1],
          ["arquero-rango2.png", "warrior", 2],
          ["capitan-rango3.png", "warrior", 3],
          ["sembrador-cacao.png", "planter", 1],
          ["sabia-niebla.png", "mist", 1],
          ["rueda-flechas.png", "wheel", 1],
          ["lanzarrocas.png", "catapult", 1],
          ["lempira.png", "lempira", 2],
          ["atalaya-vigia.png", "tower", 1],
          ["doncella-sierra.png", "maiden", 2],
          ["sabia-celaque.png", "wisewoman", 2],
          ["tropa-pie.png", "footman", 1],
          ["soldado-caballo.png", "cavalry", 1],
          ["arcabucero.png", "arquebusier", 1],
          ["emisario.png", "emissary", 1],
          ["alonso-caceres.png", "caceres", 1]
        ];

        const zipFiles = [
          { name: "guardianes-cerquin/index.html", content: cleanHtml },
          { name: "guardianes-cerquin/css/styles.css", content: cssText },
          { name: "guardianes-cerquin/js/audio.js", content: extractMod("AUDIO") },
          { name: "guardianes-cerquin/js/data.js", content: extractMod("DATA") },
          { name: "guardianes-cerquin/js/sprites.js", content: extractMod("SPRITES") },
          { name: "guardianes-cerquin/js/game.js", content: extractMod("GAME") },
          { name: "guardianes-cerquin/manifest.json", content: manifestJson },
          { name: "guardianes-cerquin/sw.js", content: swJs },
          { name: "guardianes-cerquin/README.md", content: readmeMd },
          { name: "guardianes-cerquin/assets/icons/icon-192.png", bytes: dataURLToUint8Array(renderIconDataURL(192)) },
          { name: "guardianes-cerquin/assets/icons/icon-512.png", bytes: dataURLToUint8Array(renderIconDataURL(512)) }
        ];

        spriteKinds.forEach(([fileName, kind, rank]) => {
          zipFiles.push({
            name: `guardianes-cerquin/assets/sprites/${fileName}`,
            bytes: renderSpritePngBytes(kind, rank)
          });
        });

        const zipBlob = buildZipBlob(zipFiles);
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "guardianes-cerquin-proyecto.zip";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        audio.playSFX("victory");
      }

      /* =====================================================================
         14. EVENTOS DE INTERFAZ Y BUCLE PRINCIPAL (60 FPS)
         ===================================================================== */
      document.querySelectorAll(".diff-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          audio.playSFX("cursor");
          state.difficulty = btn.dataset.diff;
          document.querySelectorAll(".diff-btn").forEach(b => b.classList.toggle("active", b === btn));
        });
      });

      activeProfileChip.addEventListener("click", openProfilesModal);
      btnCloseProfiles.addEventListener("click", () => closeModal(profilesModal));

      document.querySelectorAll(".totem-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedNewTotem = btn.dataset.totem;
          document.querySelectorAll(".totem-btn").forEach(b => b.classList.toggle("selected", b === btn));
        });
      });

      btnCreateProfile.addEventListener("click", () => {
        const cleanName = (newProfileNameInput.value || "").trim() || `Lenca ${profileStore.profiles.length + 1}`;
        const created = createDefaultProfile(cleanName, selectedNewTotem);
        profileStore.profiles.push(created);
        profileStore.activeId = created.id;
        saveProfilesStore();
        newProfileNameInput.value = "";
        renderProfileUI();
        renderScenarioCards();
        renderProfilesList();
        audio.playSFX("victory");
      });

      btnVillageStart.addEventListener("click", openVillageModal);
      btnCloseVillage.addEventListener("click", () => closeModal(villageModal));

      btnStartGame.addEventListener("click", () => {
        audio.ensureContext();
        startScenario(state.selectedScenarioId);
      });

      btnCodexStart.addEventListener("click", () => {
        renderCodexItems("defenders");
        openModal(codexModal);
      });

      btnCodexGame.addEventListener("click", () => {
        state.paused = true;
        updateHUD();
        renderCodexItems("defenders");
        openModal(codexModal);
      });

      btnCloseCodex.addEventListener("click", () => {
        closeModal(codexModal);
        if (state.screen === "game") {
          state.paused = false;
          updateHUD();
        }
      });

      tabCodexDefenders.addEventListener("click", () => renderCodexItems("defenders"));
      tabCodexEnemies.addEventListener("click", () => renderCodexItems("enemies"));

      function openSettings() {
        if (state.screen === "game") {
          state.paused = true;
          updateHUD();
        }
        openModal(settingsModal);
      }

      btnSettingsStart.addEventListener("click", openSettings);
      btnSettingsGame.addEventListener("click", openSettings);
      btnCloseSettings.addEventListener("click", () => {
        closeModal(settingsModal);
        if (state.screen === "game") {
          state.paused = false;
          updateHUD();
        }
      });

      btnToggleMusic.addEventListener("click", () => {
        audio.musicEnabled = !audio.musicEnabled;
        btnToggleMusic.textContent = audio.musicEnabled ? "Activada" : "Silenciada";
        btnToggleMusic.classList.toggle("secondary", !audio.musicEnabled);
        if (audio.musicEnabled) audio.startMusic();
        else audio.stopMusic();
      });

      inputMusicVol.addEventListener("input", () => {
        const val = Number(inputMusicVol.value);
        valMusicVol.textContent = String(val);
        audio.musicVolume = val / 100;
      });

      btnToggleSfx.addEventListener("click", () => {
        audio.sfxEnabled = !audio.sfxEnabled;
        btnToggleSfx.textContent = audio.sfxEnabled ? "Activados" : "Silenciados";
        btnToggleSfx.classList.toggle("secondary", !audio.sfxEnabled);
        if (audio.sfxEnabled) audio.playSFX("cursor");
      });

      btnToggleTvText.addEventListener("click", () => {
        state.tvLargeText = !state.tvLargeText;
        document.body.classList.toggle("tv-large-text", state.tvLargeText);
        btnToggleTvText.textContent = state.tvLargeText ? "Grande (Sofá / TV)" : "Normal";
        btnToggleTvText.classList.toggle("secondary", !state.tvLargeText);
        resizeCanvas();
      });

      btnToggleHints.addEventListener("click", () => {
        state.showKeyHints = !state.showKeyHints;
        document.body.classList.toggle("hide-hints", !state.showKeyHints);
        btnToggleHints.textContent = state.showKeyHints ? "Visibles" : "Ocultas";
        btnToggleHints.classList.toggle("secondary", !state.showKeyHints);
      });

      btnDownloadZip.addEventListener("click", exportProjectAsZip);

      btnPause.addEventListener("click", () => {
        state.paused = !state.paused;
        updateHUD();
      });

      btnSpeed.addEventListener("click", () => {
        state.gameSpeed = state.gameSpeed === 1 ? 2 : 1;
        updateHUD();
      });

      btnBackMenu.addEventListener("click", returnToMenu);

      buildButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const typeKey = btn.dataset.unit;
          state.armedUnitType = state.armedUnitType === typeKey ? null : typeKey;
          state.armedPowerType = null;
          state.selectedTower = null;
          cancelMovingTower();
          closeCellMenu();
          updateDockUI();
          if (state.armedUnitType) {
            showToast(`Elige dónde colocar a ${UNIT_SPECS[typeKey].baseName}`);
          }
        });
      });

      powerButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const pKey = btn.dataset.power;
          const spec = POWER_SPECS[pKey];
          if ((state.powerCooldowns[pKey] || 0) > 0) {
            showToast("Este poder aún se está recargando");
            return;
          }
          if (spec.cost > 0 && state.cacao < spec.cost) {
            showToast(`Necesitas ${spec.cost} semillas de cacao`);
            return;
          }
          state.armedPowerType = state.armedPowerType === pKey ? null : pKey;
          state.armedUnitType = null;
          state.selectedTower = null;
          cancelMovingTower();
          closeCellMenu();
          updateDockUI();
          if (state.armedPowerType) {
            showToast(`Apunta sobre el camino para lanzar: ${spec.name}`);
          }
        });
      });

      canvas.addEventListener("pointerdown", (e) => {
        if (state.screen !== "game" || getActiveModal()) return;
        audio.ensureContext();

        if (!cellActionMenu.classList.contains("hidden")) {
          closeCellMenu();
          return;
        }

        const rect = canvas.getBoundingClientRect();
        const c = Math.floor((e.clientX - rect.left) / (rect.width / state.cols));
        const r = Math.floor((e.clientY - rect.top) / (rect.height / state.rows));

        if (c >= 0 && c < state.cols && r >= 0 && r < state.rows) {
          const hasActionArmed = Boolean(state.armedUnitType || state.armedPowerType || state.movingTower);
          handleTileInteraction(c, r, !hasActionArmed);
        }
      });

      canvas.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse" && (state.armedUnitType || state.armedPowerType || state.movingTower)) {
          const rect = canvas.getBoundingClientRect();
          const c = Math.floor((e.clientX - rect.left) / (rect.width / state.cols));
          const r = Math.floor((e.clientY - rect.top) / (rect.height / state.rows));
          if (c >= 0 && c < state.cols && r >= 0 && r < state.rows) {
            state.cursor = { c, r };
          }
        }
      });

      btnModalNext.addEventListener("click", () => {
        const nextId = Math.min(SCENARIOS.length - 1, state.selectedScenarioId + 1);
        startScenario(nextId);
      });
      btnModalRetry.addEventListener("click", () => startScenario(state.selectedScenarioId));
      btnModalHome.addEventListener("click", returnToMenu);

      function renderStaticMiniIcons() {
        const iconMap = [
          ["icon-warrior", "warrior"],
          ["icon-planter", "planter"],
          ["icon-mist", "mist"],
          ["icon-wheel", "wheel"],
          ["icon-catapult", "catapult"],
          ["icon-lempira", "lempira"],
          ["icon-tower", "tower"]
        ];
        iconMap.forEach(([elId, kind]) => {
          const el = document.getElementById(elId);
          if (el) drawCartoonSprite(el.getContext("2d"), kind, 36, 40, 62, { rank: 1 });
        });
      }

      function mainLoop(timestamp) {
        if (!state.lastTimestamp) state.lastTimestamp = timestamp;
        const dt = Math.min(0.05, (timestamp - state.lastTimestamp) / 1000);
        state.lastTimestamp = timestamp;

        pollGamepad();
        updateSimulation(dt);
        render();

        requestAnimationFrame(mainLoop);
      }

      renderProfileUI();
      renderScenarioCards();
      renderStaticMiniIcons();
      setupMobilePWA();
      updateStartFocus();
      requestAnimationFrame(mainLoop);
    })();