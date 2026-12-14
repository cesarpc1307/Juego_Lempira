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
      const STORAGE_KEY = "guardianes_cerquin_profiles_v4";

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

      /* =====================================================================
         2. ESTADO CENTRAL Y REFERENCIAS DOM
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
      const btnForceUpdate = document.getElementById("btn-force-update");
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

      const allModals = [
        storyModal, codexModal, villageModal, profilesModal, settingsModal, installModal, endModal
      ];

      let cellSize = 64;
      let toastTimeout = null;
      let selectedTotem = "🐆";
      let deferredInstallPrompt = null;
      let startNavButtons = [];

      /* =====================================================================
         3. RENDERIZADO DE UI DE INICIO, PERFILES, ALDEA Y CÓDICE
         ===================================================================== */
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
              Misión desbloqueada: ${Math.min((prof.unlockedScenario || 0) + 1, SCENARIOS.length)} • Cacao Dorado: ✨ ${prof.goldCacao || 0}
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

      function renderScenarioCards() {
        const prof = getActiveProfile();
        if (state.selectedScenarioId > (prof.unlockedScenario || 0)) {
          state.selectedScenarioId = prof.unlockedScenario || 0;
        }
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
              audio.playSFX("damage");
              return;
            }
            state.selectedScenarioId = sc.id;
            renderScenarioCards();
            refreshStartNavigation();
            audio.playSFX("cursor");
          });

          scenarioListEl.appendChild(btn);
        });

        refreshStartNavigation();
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
            if ((prof.goldCacao || 0) < cost) {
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

      function renderCodex(tab) {
        tabCodexDefenders.classList.toggle("active", tab === "defenders");
        tabCodexEnemies.classList.toggle("active", tab === "enemies");
        const list = tab === "defenders" ? CODEX_DEFENDERS : CODEX_ENEMIES;
        codexGrid.innerHTML = "";

        list.forEach((item) => {
          const card = document.createElement("div");
          card.className = "codex-item";

          const c = document.createElement("canvas");
          c.width = 96;
          c.height = 96;
          const cctx = c.getContext("2d");
          drawCartoonSprite(cctx, item.kind, 48, 52, 74, { rank: item.rank });

          const info = document.createElement("div");
          info.innerHTML = `
            <strong>${item.name}</strong>
            <span class="cost-tag">${item.cost}</span>
            <p>${item.desc}</p>
          `;

          card.appendChild(c);
          card.appendChild(info);
          codexGrid.appendChild(card);
        });
      }

      function renderDockIcons() {
        const iconMap = [
          ["icon-warrior", "warrior"],
          ["icon-planter", "planter"],
          ["icon-mist", "mist"],
          ["icon-wheel", "wheel"],
          ["icon-catapult", "catapult"],
          ["icon-lempira", "lempira"],
          ["icon-tower", "tower"]
        ];
        iconMap.forEach(([elemId, kind]) => {
          const el = document.getElementById(elemId);
          if (!el) return;
          const ictx = el.getContext("2d");
          ictx.clearRect(0, 0, el.width, el.height);
          drawCartoonSprite(ictx, kind, el.width * 0.5, el.height * 0.56, el.width * 0.78, { rank: 1 });
        });
      }

      /* =====================================================================
         4. MODALES, AVISOS HISTÓRICOS Y NAVEGACIÓN UNIVERSAL (FLECHAS + OK)
         ===================================================================== */
      function getOpenModal() {
        return allModals.find(m => !m.classList.contains("hidden")) || null;
      }

      function closeAllModals() {
        allModals.forEach(m => m.classList.add("hidden"));
        updateNavVisuals();
      }

      function openModal(modalEl) {
        closeAllModals();
        modalEl.classList.remove("hidden");
        state.modalFocusIdx = 0;
        updateNavVisuals();
      }

      function closeModal(modalEl) {
        modalEl.classList.add("hidden");
        if (modalEl === storyModal || modalEl === codexModal || modalEl === settingsModal) {
          if (state.screen === "game" && !state.gameOver && btnPause.textContent.includes("Pausa")) {
            state.paused = false;
          }
        }
        updateNavVisuals();
      }

      function showStoryAlert(speaker, kind, message) {
        state.paused = true;
        storySpeaker.textContent = speaker;
        storyText.textContent = message;
        const pctx = storyPortrait.getContext("2d");
        pctx.clearRect(0, 0, storyPortrait.width, storyPortrait.height);
        drawCartoonSprite(pctx, kind, 65, 74, 102, { rank: 1 });
        openModal(storyModal);
      }

      function refreshStartNavigation() {
        startNavButtons = Array.from(startScreen.querySelectorAll('[data-nav="start"]'))
          .filter(el => !el.classList.contains("hidden"));
        if (state.startFocusIdx >= startNavButtons.length) {
          state.startFocusIdx = Math.max(0, startNavButtons.length - 1);
        }
        updateNavVisuals();
      }

      function updateNavVisuals() {
        document.querySelectorAll(".nav-focus").forEach(el => el.classList.remove("nav-focus"));

        const modal = getOpenModal();
        if (modal) {
          const btns = Array.from(modal.querySelectorAll("button")).filter(b => !b.classList.contains("hidden"));
          if (btns.length > 0) {
            state.modalFocusIdx = ((state.modalFocusIdx % btns.length) + btns.length) % btns.length;
            btns[state.modalFocusIdx].classList.add("nav-focus");
          }
          return;
        }

        if (state.screen === "start") {
          if (startNavButtons.length > 0) {
            state.startFocusIdx = ((state.startFocusIdx % startNavButtons.length) + startNavButtons.length) % startNavButtons.length;
            startNavButtons[state.startFocusIdx].classList.add("nav-focus");
          }
          return;
        }

        if (!cellActionMenu.classList.contains("hidden")) {
          const btns = Array.from(cellMenuOptions.querySelectorAll("button"));
          if (btns.length > 0) {
            state.cellMenuFocusIdx = ((state.cellMenuFocusIdx % btns.length) + btns.length) % btns.length;
            btns[state.cellMenuFocusIdx].classList.add("nav-focus");
          }
          return;
        }

        if (state.navZone === "hud") {
          hudButtons[state.hudFocusIdx]?.classList.add("nav-focus");
        } else if (state.navZone === "dock") {
          allDockButtons[state.dockFocusIdx]?.classList.add("nav-focus");
        }
      }

      /* =====================================================================
         5. CONSTRUCCIÓN DE MAPA NATURAL, RUTAS Y TÚNELES
         ===================================================================== */
      function buildScenarioMap(scenario) {
        state.cols = scenario.cols;
        state.rows = scenario.rows;
        const grid = Array.from({ length: state.rows }, () => Array(state.cols).fill(0));

        scenario.paths.forEach((wpList) => {
          for (let i = 0; i < wpList.length - 1; i++) {
            const a = wpList[i];
            const b = wpList[i + 1];
            if (a.tunnelTo) {
              grid[a.r][a.c] = 3; // Entrada de túnel
              grid[a.tunnelTo.r][a.tunnelTo.c] = 4; // Salida de túnel
              continue;
            }
            const sc = Math.sign(b.c - a.c);
            const sr = Math.sign(b.r - a.r);
            let c = a.c;
            let r = a.r;
            while (true) {
              if (grid[r][c] === 0) grid[r][c] = 1;
              if (c === b.c && r === b.r) break;
              c += sc;
              r += sr;
            }
          }
          const last = wpList[wpList.length - 1];
          grid[last.r][last.c] = 2; // Fortaleza Peñón
        });

        state.grid = grid;

        // Decoración natural orgánica (pinos, rocas, flores) sin bloquear construcción
        state.props = [];
        for (let r = 0; r < state.rows; r++) {
          for (let c = 0; c < state.cols; c++) {
            if (grid[r][c] === 0 && ((r * 11 + c * 7) % 5 === 0)) {
              state.props.push({
                c,
                r,
                kind: (r + c) % 3 === 0 ? "pine" : (r + c) % 3 === 1 ? "rock" : "flowers",
                ox: 0.18 + ((c * 17) % 4) * 0.05,
                oy: 0.18 + ((r * 29) % 4) * 0.05
              });
            }
          }
        }
      }

      function showToast(msg) {
        toastBanner.textContent = msg;
        toastBanner.classList.add("visible");
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
          toastBanner.classList.remove("visible");
        }, 2600);
      }

      function flashStat(el, cls) {
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
      }

      function resizeCanvas() {
        if (state.screen !== "game") return;
        const rect = canvasWrapper.getBoundingClientRect();
        const availW = Math.max(260, rect.width - 10);
        const availH = Math.max(180, rect.height - 10);

        cellSize = Math.max(22, Math.min(Math.floor(availW / state.cols), Math.floor(availH / state.rows)));
        const logicalW = cellSize * state.cols;
        const logicalH = cellSize * state.rows;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.style.width = `${logicalW}px`;
        canvas.style.height = `${logicalH}px`;
        canvas.width = Math.floor(logicalW * dpr);
        canvas.height = Math.floor(logicalH * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (!cellActionMenu.classList.contains("hidden")) {
          positionCellMenu(state.cursor.c, state.cursor.r);
        }
      }

      window.addEventListener("resize", resizeCanvas);

      /* =====================================================================
         6. INICIO Y REINICIO DE MISIÓN
         ===================================================================== */
      function startMission(scenarioId) {
        const sc = SCENARIOS[scenarioId] || SCENARIOS[0];
        const prof = getActiveProfile();
        const upg = prof.upgrades || {};

        state.selectedScenarioId = sc.id;
        state.screen = "game";
        buildScenarioMap(sc);

        const bonusCacao = (upg.cacaoReserve || 0) * 25 + (prof.caravanCacao || 0);
        const bonusLives = (upg.stoneWall || 0) * 2;
        prof.caravanCacao = 0;
        saveProfilesStore();

        state.lives = sc.startLives + bonusLives;
        state.cacao = sc.startCacao + bonusCacao;
        state.waves = buildWavesForScenario(sc.id, DIFFICULTY_MULT[state.difficulty]);
        state.waveIndex = 0;
        state.waveActive = false;
        state.waveCountdown = 3.2;
        state.gameSpeed = 1;
        state.paused = false;
        state.gameOver = false;

        state.navZone = "grid";
        state.cursor = { c: Math.floor(state.cols / 2), r: Math.floor(state.rows / 2) };
        state.armedUnitType = null;
        state.armedPowerType = null;
        state.powerCooldowns = { wasps: 0, fire: 0, ambush: 0 };
        state.hazardZones = [];
        state.roadAllies = [];

        state.selectedTower = null;
        state.movingTower = null;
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
        movingBanner.classList.add("hidden");

        startScreen.classList.add("hidden");
        gameScreen.classList.remove("hidden");

        hudScenarioName.textContent = sc.shortName;
        hudMaxWaves.textContent = sc.isEndless ? "∞" : String(sc.wavesCount);
        btnPause.textContent = "⏸ Pausa";
        btnSpeed.textContent = "⏩ Vel. x1";
        btnSpeed.classList.remove("speed-active");

        updateHUD();
        updateDockUI();
        resizeCanvas();
        audio.startMusic();

        if (bonusCacao > 0) {
          showToast(`+${bonusCacao} 🌰 de reserva recibidos para la batalla`);
        } else {
          showToast("Toca cualquier zona verde para desplegar defensores");
        }
      }

      function returnToStartScreen() {
        state.screen = "start";
        state.waveActive = false;
        state.paused = false;
        closeAllModals();
        closeCellMenu();
        movingBanner.classList.add("hidden");
        gameScreen.classList.add("hidden");
        startScreen.classList.remove("hidden");
        renderProfileUI();
        renderScenarioCards();
      }

      function updateHUD() {
        hudLives.textContent = String(state.lives);
        hudCacao.textContent = String(state.cacao);
        hudWave.textContent = String(state.waveIndex + 1);
      }

      function updateDockUI() {
        buildButtons.forEach((btn) => {
          const key = btn.dataset.unit;
          const spec = UNIT_SPECS[key];
          btn.classList.toggle("selected", state.armedUnitType === key);
          btn.classList.toggle("too-expensive", state.cacao < spec.cost);
        });

        powerButtons.forEach((btn) => {
          const pKey = btn.dataset.power;
          const spec = POWER_SPECS[pKey];
          const cd = state.powerCooldowns[pKey] || 0;
          const cdText = document.getElementById(`cd-text-${pKey}`);
          const cdBar = document.getElementById(`cd-bar-${pKey}`);

          btn.classList.toggle("selected", state.armedPowerType === pKey);
          btn.classList.toggle("on-cooldown", cd > 0 || state.cacao < spec.cost);

          if (cd > 0) {
            cdText.textContent = `${Math.ceil(cd)}s`;
            const pct = Math.max(0, Math.min(100, ((spec.cooldown - cd) / spec.cooldown) * 100));
            cdBar.style.width = `${pct}%`;
          } else {
            cdText.textContent = spec.cost > 0 ? `${spec.cost} 🌰` : "Listo";
            cdBar.style.width = "100%";
          }
        });
      }

      /* =====================================================================
         7. MENÚ CONTEXTUAL A LA PAR DEL PERSONAJE / CUADRÍCULA DE DESPLIEGUE
         ===================================================================== */
      function getTowerAt(c, r) {
        return state.towers.find(t => t.c === c && t.r === r) || null;
      }

      function positionCellMenu(c, r) {
        const cRect = canvas.getBoundingClientRect();
        const wRect = canvasWrapper.getBoundingClientRect();
        const offsetX = cRect.left - wRect.left;
        const offsetY = cRect.top - wRect.top;

        const cellCenterX = offsetX + (c + 0.5) * cellSize;
        const cellCenterY = offsetY + (r + 0.5) * cellSize;

        const menuW = cellActionMenu.offsetWidth || 280;
        const menuH = cellActionMenu.offsetHeight || 220;

        let left = cellCenterX + cellSize * 0.65;
        if (left + menuW > wRect.width - 8) {
          left = cellCenterX - cellSize * 0.65 - menuW;
        }
        left = Math.max(8, Math.min(wRect.width - menuW - 8, left));

        let top = cellCenterY - menuH * 0.45;
        top = Math.max(8, Math.min(wRect.height - menuH - 8, top));

        cellActionMenu.style.left = `${left}px`;
        cellActionMenu.style.top = `${top}px`;
      }

      function closeCellMenu() {
        cellActionMenu.classList.add("hidden");
        cellActionMenu.classList.remove("grid-mode");
        cellMenuOptions.innerHTML = "";
        updateNavVisuals();
      }

      function openDefenderSideMenu(tower) {
        state.selectedTower = tower;
        state.armedUnitType = null;
        state.armedPowerType = null;
        updateDockUI();

        const spec = UNIT_SPECS[tower.type];
        const currRankSpec = spec.ranks[tower.rank - 1];
        const nextRankSpec = spec.ranks[tower.rank] || null;

        cellActionMenu.classList.remove("grid-mode");
        cellMenuOptions.style.display = "flex";
        cellMenuOptions.style.flexDirection = "column";
        cellMenuTitle.textContent = `${tower.displayName} (Rango ${tower.rank})`;
        cellMenuOptions.innerHTML = "";

        if (nextRankSpec) {
          const btnUpg = document.createElement("button");
          btnUpg.type = "button";
          btnUpg.className = "cell-menu-btn";
          btnUpg.innerHTML = `<span>⬆ ${nextRankSpec.title}</span><strong>${currRankSpec.upgradeCost} 🌰</strong>`;
          btnUpg.addEventListener("click", () => {
            upgradeTower(tower);
            closeCellMenu();
          });
          cellMenuOptions.appendChild(btnUpg);
        }

        const btnMove = document.createElement("button");
        btnMove.type = "button";
        btnMove.className = "cell-menu-btn move-opt";
        btnMove.innerHTML = `<span>⇄ Mover de lugar</span><span>Libre</span>`;
        btnMove.addEventListener("click", () => {
          startMovingTower(tower);
          closeCellMenu();
        });
        cellMenuOptions.appendChild(btnMove);

        const refund = Math.max(5, Math.round(tower.totalInvested * 0.6));
        const btnSell = document.createElement("button");
        btnSell.type = "button";
        btnSell.className = "cell-menu-btn sell-opt";
        btnSell.innerHTML = `<span>✕ Retirar defensor</span><strong>+${refund} 🌰</strong>`;
        btnSell.addEventListener("click", () => {
          state.cacao += refund;
          state.towers = state.towers.filter(t => t !== tower);
          state.selectedTower = null;
          addFloatingText(tower.c + 0.5, tower.r + 0.2, `+${refund} 🌰`, "#ffd95a");
          audio.playSFX("cacao");
          updateHUD();
          updateDockUI();
          closeCellMenu();
        });
        cellMenuOptions.appendChild(btnSell);

        const btnClose = document.createElement("button");
        btnClose.type = "button";
        btnClose.className = "cell-menu-btn cancel";
        btnClose.textContent = "Cerrar";
        btnClose.addEventListener("click", () => {
          state.selectedTower = null;
          closeCellMenu();
        });
        cellMenuOptions.appendChild(btnClose);

        cellActionMenu.classList.remove("hidden");
        state.cellMenuFocusIdx = 0;
        positionCellMenu(tower.c, tower.r);
        updateNavVisuals();
      }

      function openDeployIconGrid(c, r) {
        state.selectedTower = null;
        cellActionMenu.classList.add("grid-mode");
        cellMenuOptions.style.display = "grid";
        cellMenuTitle.textContent = "Elige un Aliado Lenca";
        cellMenuOptions.innerHTML = "";

        const unitKeys = ["warrior", "planter", "mist", "wheel", "catapult", "lempira", "tower"];
        unitKeys.forEach((key) => {
          const spec = UNIT_SPECS[key];
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `cell-menu-btn unit-tile ${state.cacao < spec.cost ? "too-expensive" : ""}`;
          btn.dataset.previewUnit = key;

          const iconCanvas = document.createElement("canvas");
          iconCanvas.width = 64;
          iconCanvas.height = 64;
          const ictx = iconCanvas.getContext("2d");
          drawCartoonSprite(ictx, key, 32, 36, 50, { rank: 1 });

          const nameSpan = document.createElement("span");
          nameSpan.className = "tile-name";
          nameSpan.textContent = spec.baseName.replace(" de Cacao", "").replace(" de la Niebla", "").replace(" de Flechas", "").replace(" de Vigía", "");

          const costSpan = document.createElement("span");
          costSpan.className = "tile-cost";
          costSpan.textContent = `🌰 ${spec.cost}`;

          btn.appendChild(iconCanvas);
          btn.appendChild(nameSpan);
          btn.appendChild(costSpan);

          btn.addEventListener("pointerenter", () => {
            state.armedUnitType = key;
          });

          btn.addEventListener("click", () => {
            const placed = placeTowerAt(c, r, key);
            state.armedUnitType = null;
            updateDockUI();
            if (placed) closeCellMenu();
          });

          cellMenuOptions.appendChild(btn);
        });

        const btnCancel = document.createElement("button");
        btnCancel.type = "button";
        btnCancel.className = "cell-menu-btn cancel";
        btnCancel.textContent = "✕ Cancelar";
        btnCancel.addEventListener("click", () => {
          state.armedUnitType = null;
          updateDockUI();
          closeCellMenu();
        });
        cellMenuOptions.appendChild(btnCancel);

        cellActionMenu.classList.remove("hidden");
        state.cellMenuFocusIdx = 0;
        positionCellMenu(c, r);
        updateNavVisuals();
      }

      /* =====================================================================
         8. ACCIONES DE CONSTRUCCIÓN, MEJORA, TRASLADO Y PODERES
         ===================================================================== */
      function startMovingTower(tower) {
        state.movingTower = tower;
        state.selectedTower = tower;
        movingBannerText.textContent = `⇄ Moviendo a ${tower.displayName}: elige una zona verde`;
        movingBanner.classList.remove("hidden");
        audio.playSFX("cursor");
      }

      function cancelMovingTower() {
        if (!state.movingTower) return;
        state.movingTower = null;
        movingBanner.classList.add("hidden");
        showToast("Movimiento cancelado");
        audio.playSFX("cursor");
      }

      function placeTowerAt(c, r, typeKey) {
        if (state.grid[r][c] !== 0) {
          showToast("Solo puedes colocar aliados en las zonas verdes");
          audio.playSFX("damage");
          return false;
        }
        if (getTowerAt(c, r)) {
          showToast("Ya hay un aliado en este punto");
          audio.playSFX("damage");
          return false;
        }

        const spec = UNIT_SPECS[typeKey];
        if (state.cacao < spec.cost) {
          showToast(`Necesitas ${spec.cost} semillas de cacao`);
          flashStat(pillCacao, "flash-damage");
          audio.playSFX("damage");
          return false;
        }

        const prof = getActiveProfile();
        const trainBonus = 1 + (prof.upgrades.lencaTraining || 0) * 0.15;
        const hawkBonus = typeKey === "lempira" ? 1 + (prof.upgrades.hawkFeathers || 0) * 0.12 : 1;

        const r1 = spec.ranks[0];
        state.cacao -= spec.cost;

        const tower = {
          c,
          r,
          type: typeKey,
          rank: 1,
          displayName: r1.title,
          hp: Math.round(r1.maxHp * trainBonus),
          maxHp: Math.round(r1.maxHp * trainBonus),
          range: +(r1.range * hawkBonus).toFixed(2),
          damage: Math.round(r1.damage * trainBonus),
          fireInterval: +(r1.fireInterval / hawkBonus).toFixed(2),
          cooldown: 0.25,
          aimAngle: 0,
          totalInvested: spec.cost,
          distractedTimer: 0
        };

        state.towers.push(tower);
        state.recentPlacedRing = { c, r, range: tower.range, timer: 2.2 };
        spawnRingParticles(c + 0.5, r + 0.5, "#ffd95a", 14);
        addFloatingText(c + 0.5, r + 0.15, `-${spec.cost} 🌰`, "#ffe082");
        audio.playSFX("build");
        updateHUD();
        updateDockUI();
        return true;
      }

      function upgradeTower(tower) {
        const spec = UNIT_SPECS[tower.type];
        const currRankSpec = spec.ranks[tower.rank - 1];
        const nextRankSpec = spec.ranks[tower.rank];
        if (!nextRankSpec) return;

        const cost = currRankSpec.upgradeCost;
        if (state.cacao < cost) {
          showToast(`Necesitas ${cost} semillas de cacao para mejorar`);
          flashStat(pillCacao, "flash-damage");
          audio.playSFX("damage");
          return;
        }

        const prof = getActiveProfile();
        const trainBonus = 1 + (prof.upgrades.lencaTraining || 0) * 0.15;
        const hawkBonus = tower.type === "lempira" ? 1 + (prof.upgrades.hawkFeathers || 0) * 0.12 : 1;

        state.cacao -= cost;
        tower.rank += 1;
        tower.totalInvested += cost;
        tower.maxHp = Math.round(nextRankSpec.maxHp * trainBonus);
        tower.hp = tower.maxHp;
        tower.range = +(nextRankSpec.range * hawkBonus).toFixed(2);
        tower.damage = Math.round(nextRankSpec.damage * trainBonus);
        tower.fireInterval = +(nextRankSpec.fireInterval / hawkBonus).toFixed(2);

        if (tower.type === "warrior" && tower.rank === 3) {
          const capName = ALLIED_CAPTAINS[state.captainCounter % ALLIED_CAPTAINS.length];
          state.captainCounter++;
          tower.displayName = `Capitán ${capName}`;
        } else {
          tower.displayName = nextRankSpec.title;
        }

        state.recentPlacedRing = { c: tower.c, r: tower.r, range: tower.range, timer: 2.2 };
        spawnRingParticles(tower.c + 0.5, tower.r + 0.5, "#7be86b", 18);
        addFloatingText(tower.c + 0.5, tower.r + 0.1, `¡${tower.displayName}!`, "#8aff8a");
        audio.playSFX("upgrade");
        updateHUD();
        updateDockUI();
      }

      function castPowerAt(c, r, powerKey) {
        const spec = POWER_SPECS[powerKey];
        if (!spec) return false;

        if ((state.powerCooldowns[powerKey] || 0) > 0) {
          showToast("Este poder aún se está recargando");
          audio.playSFX("damage");
          return false;
        }
        if (state.cacao < spec.cost) {
          showToast(`Necesitas ${spec.cost} semillas de cacao`);
          flashStat(pillCacao, "flash-damage");
          audio.playSFX("damage");
          return false;
        }

        state.cacao -= spec.cost;
        state.powerCooldowns[powerKey] = spec.cooldown;
        const gx = c + 0.5;
        const gy = r + 0.5;

        if (powerKey === "wasps") {
          state.hazardZones.push({
            kind: "wasps",
            x: gx,
            y: gy,
            radius: spec.radius,
            timer: spec.duration,
            tick: 0
          });
          spawnRingParticles(gx, gy, "#ffd95a", 18);
          addFloatingText(gx, gy - 0.3, "🐝 ¡Enjambre!", "#ffe047");
        } else if (powerKey === "fire") {
          state.hazardZones.push({
            kind: "fire",
            x: gx,
            y: gy,
            radius: spec.radius,
            timer: spec.duration,
            tick: 0
          });
          spawnRingParticles(gx, gy, "#ff6b35", 22);
          addFloatingText(gx, gy - 0.3, "🔥 ¡Fuego Ocote!", "#ff9f1c");
        } else if (powerKey === "ambush") {
          [-0.25, 0.25].forEach((ox) => {
            state.roadAllies.push({
              x: gx + ox,
              y: gy + (ox * 0.4),
              hp: 135,
              maxHp: 135,
              damage: 22,
              cooldown: 0,
              life: spec.duration
            });
          });
          spawnRingParticles(gx, gy, "#7be86b", 16);
          addFloatingText(gx, gy - 0.3, "🛡️ ¡Emboscada!", "#8aff8a");
        }

        audio.playSFX("power");
        updateHUD();
        updateDockUI();
        return true;
      }

      function activateGridCell(c, r) {
        state.cursor = { c, r };
        state.navZone = "grid";

        // 1. Si hay un poder especial armado, lanzarlo directo en esa zona
        if (state.armedPowerType) {
          const ok = castPowerAt(c, r, state.armedPowerType);
          if (ok) {
            state.armedPowerType = null;
            updateDockUI();
          }
          return;
        }

        // 2. Si estamos moviendo un defensor
        if (state.movingTower) {
          if (state.movingTower.c === c && state.movingTower.r === r) {
            cancelMovingTower();
            return;
          }
          if (state.grid[r][c] === 0 && !getTowerAt(c, r)) {
            state.movingTower.c = c;
            state.movingTower.r = r;
            state.recentPlacedRing = { c, r, range: state.movingTower.range, timer: 2.0 };
            spawnRingParticles(c + 0.5, r + 0.5, "#4ea8de", 14);
            audio.playSFX("build");
            state.movingTower = null;
            movingBanner.classList.add("hidden");
          } else {
            showToast("Elige una zona verde libre o pulsa Cancelar movimiento");
            audio.playSFX("damage");
          }
          return;
        }

        // 3. Si tocó un defensor ya colocado, abrir su menú lateral
        const existing = getTowerAt(c, r);
        if (existing) {
          openDefenderSideMenu(existing);
          return;
        }

        // 4. Si ya eligió un aliado en la barra inferior, colocarlo directo
        if (state.armedUnitType) {
          const placed = placeTowerAt(c, r, state.armedUnitType);
          if (placed) {
            state.armedUnitType = null;
            updateDockUI();
          }
          return;
        }

        // 5. Si tocó una zona verde vacía, abrir cuadrícula visual de aliados
        if (state.grid[r][c] === 0) {
          openDeployIconGrid(c, r);
        } else {
          state.selectedTower = null;
          closeCellMenu();
          showToast("Sendero de invasores: coloca tus aliados en las zonas verdes");
        }
      }

      /* =====================================================================
         9. CONTROLES HÍBRIDOS (MOUSE, TÁCTIL Y FLECHAS + OK PARA TV)
         ===================================================================== */
      function clientToCell(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const c = Math.floor((clientX - rect.left) / (rect.width / state.cols));
        const r = Math.floor((clientY - rect.top) / (rect.height / state.rows));
        if (c < 0 || c >= state.cols || r < 0 || r >= state.rows) return null;
        return { c, r };
      }

      canvas.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse" && cellActionMenu.classList.contains("hidden")) {
          const cell = clientToCell(e.clientX, e.clientY);
          if (cell) {
            state.cursor = cell;
            state.navZone = "grid";
          }
        }
      });

      canvas.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        audio.ensureContext();
        if (!cellActionMenu.classList.contains("hidden")) {
          closeCellMenu();
          return;
        }
        const cell = clientToCell(e.clientX, e.clientY);
        if (cell) activateGridCell(cell.c, cell.r);
      });

      // Protección contra salir del navegador en Smart TV con Back/ESC
      try {
        history.pushState({ cerquinGuard: true }, "");
        window.addEventListener("popstate", () => {
          history.pushState({ cerquinGuard: true }, "");
          handleBackAction();
        });
      } catch (e) {}

      function handleBackAction() {
        const modal = getOpenModal();
        if (modal) {
          if (modal !== endModal) closeModal(modal);
          return;
        }
        if (!cellActionMenu.classList.contains("hidden")) {
          closeCellMenu();
          return;
        }
        if (state.movingTower) {
          cancelMovingTower();
          return;
        }
        if (state.armedUnitType || state.armedPowerType || state.selectedTower) {
          state.armedUnitType = null;
          state.armedPowerType = null;
          state.selectedTower = null;
          updateDockUI();
          showToast("Selección cancelada");
        }
      }

      window.addEventListener("keydown", (e) => {
        if (document.activeElement === newProfileNameInput) {
          if (e.key === "Enter") {
            e.preventDefault();
            btnCreateProfile.click();
          }
          return;
        }

        if (e.key === "Escape" || e.key === "Backspace") {
          e.preventDefault();
          handleBackAction();
          return;
        }

        const modal = getOpenModal();
        if (modal) {
          const btns = Array.from(modal.querySelectorAll("button")).filter(b => !b.classList.contains("hidden"));
          if (btns.length === 0) return;
          if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            e.preventDefault();
            state.modalFocusIdx = (state.modalFocusIdx + 1) % btns.length;
            updateNavVisuals();
            audio.playSFX("cursor");
          } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            e.preventDefault();
            state.modalFocusIdx = (state.modalFocusIdx - 1 + btns.length) % btns.length;
            updateNavVisuals();
            audio.playSFX("cursor");
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            btns[state.modalFocusIdx]?.click();
          }
          return;
        }

        // Navegación en Pantalla de Inicio
        if (state.screen === "start") {
          if (startNavButtons.length === 0) refreshStartNavigation();
          if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            e.preventDefault();
            state.startFocusIdx = (state.startFocusIdx + 1) % startNavButtons.length;
            updateNavVisuals();
            audio.playSFX("cursor");
          } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            e.preventDefault();
            state.startFocusIdx = (state.startFocusIdx - 1 + startNavButtons.length) % startNavButtons.length;
            updateNavVisuals();
            audio.playSFX("cursor");
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            startNavButtons[state.startFocusIdx]?.click();
          }
          return;
        }

        // Navegación dentro del menú flotante lateral
        if (!cellActionMenu.classList.contains("hidden")) {
          const btns = Array.from(cellMenuOptions.querySelectorAll("button"));
          if (btns.length === 0) return;
          if (e.key === "ArrowDown" || e.key === "ArrowRight") {
            e.preventDefault();
            state.cellMenuFocusIdx = (state.cellMenuFocusIdx + 1) % btns.length;
            const preview = btns[state.cellMenuFocusIdx]?.dataset.previewUnit;
            if (preview) state.armedUnitType = preview;
            updateNavVisuals();
            audio.playSFX("cursor");
          } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
            e.preventDefault();
            state.cellMenuFocusIdx = (state.cellMenuFocusIdx - 1 + btns.length) % btns.length;
            const preview = btns[state.cellMenuFocusIdx]?.dataset.previewUnit;
            if (preview) state.armedUnitType = preview;
            updateNavVisuals();
            audio.playSFX("cursor");
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            btns[state.cellMenuFocusIdx]?.click();
          }
          return;
        }

        // Atajos numéricos (1-7) y poderes (Q, E, R)
        const numMap = ["warrior", "planter", "mist", "wheel", "catapult", "lempira", "tower"];
        if (e.key >= "1" && e.key <= "7") {
          e.preventDefault();
          const uKey = numMap[Number(e.key) - 1];
          state.armedPowerType = null;
          state.armedUnitType = state.armedUnitType === uKey ? null : uKey;
          updateDockUI();
          return;
        }
        if (e.key === "q" || e.key === "Q") {
          e.preventDefault();
          btnPowerWasps.click();
          return;
        }
        if (e.key === "e" || e.key === "E") {
          e.preventDefault();
          btnPowerFire.click();
          return;
        }
        if (e.key === "r" || e.key === "R") {
          e.preventDefault();
          btnPowerAmbush.click();
          return;
        }

        // Navegación continua entre HUD superior <-> Tablero <-> Barra inferior
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          if (state.navZone === "grid") {
            state.cursor.c = (state.cursor.c - 1 + state.cols) % state.cols;
          } else if (state.navZone === "hud") {
            state.hudFocusIdx = (state.hudFocusIdx - 1 + hudButtons.length) % hudButtons.length;
          } else {
            state.dockFocusIdx = (state.dockFocusIdx - 1 + allDockButtons.length) % allDockButtons.length;
          }
          updateNavVisuals();
          audio.playSFX("cursor");
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          if (state.navZone === "grid") {
            state.cursor.c = (state.cursor.c + 1) % state.cols;
          } else if (state.navZone === "hud") {
            state.hudFocusIdx = (state.hudFocusIdx + 1) % hudButtons.length;
          } else {
            state.dockFocusIdx = (state.dockFocusIdx + 1) % allDockButtons.length;
          }
          updateNavVisuals();
          audio.playSFX("cursor");
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          if (state.navZone === "dock") {
            state.navZone = "grid";
          } else if (state.navZone === "grid") {
            if (state.cursor.r > 0) {
              state.cursor.r -= 1;
            } else {
              state.navZone = "hud";
              state.hudFocusIdx = 0;
            }
          }
          updateNavVisuals();
          audio.playSFX("cursor");
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          if (state.navZone === "hud") {
            state.navZone = "grid";
          } else if (state.navZone === "grid") {
            if (state.cursor.r < state.rows - 1) {
              state.cursor.r += 1;
            } else {
              state.navZone = "dock";
              state.dockFocusIdx = 0;
            }
          }
          updateNavVisuals();
          audio.playSFX("cursor");
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (state.navZone === "grid") {
            activateGridCell(state.cursor.c, state.cursor.r);
          } else if (state.navZone === "hud") {
            hudButtons[state.hudFocusIdx]?.click();
          } else if (state.navZone === "dock") {
            allDockButtons[state.dockFocusIdx]?.click();
            state.navZone = "grid";
            updateNavVisuals();
          }
        }
      });

      /* =====================================================================
         10. MOTOR DE SIMULACIÓN EN TIEMPO REAL
         ===================================================================== */
      function checkNarrativeAlerts(waveIdx) {
        const key = `${state.selectedScenarioId}_${waveIdx}`;
        if (state.shownAlerts[key]) return;
        state.shownAlerts[key] = true;

        if (waveIdx === 1) {
          showStoryAlert(
            "La Doncella de la Sierra",
            "maiden",
            "¡Lempira, ten cuidado! Se acercan soldados a caballo por los senderos. Coloca Atalayas de Vigía o usa el Enjambre de Avispas para detenerlos."
          );
        } else if (waveIdx === 2) {
          showStoryAlert(
            "La Sabia de Celaque",
            "wisewoman",
            "¡Atención, Lempira! Vienen arcabuceros con armas de fuego que pueden herir a tus honderos jóvenes. Sube de rango a tus guerreros y cúbrelos con la niebla."
          );
        } else if (waveIdx === 3) {
          showStoryAlert(
            "La Doncella de la Sierra",
            "maiden",
            "¡Un emisario enemigo avanza con falsos pergaminos para distraer a nuestros defensores! No dejes que se acerque sin apoyo."
          );
        } else if (waveIdx === state.waves.length - 1) {
          showStoryAlert(
            "La Sabia de Celaque",
            "wisewoman",
            "¡Alonso de Cáceres lidera el asalto final hacia el Peñón! Todos los pueblos lencas están contigo, Lempira."
          );
        }
      }

      function beginWave(waveIdx) {
        const sc = SCENARIOS[state.selectedScenarioId];
        if (!state.waves[waveIdx]) {
          state.waves[waveIdx] = generateSingleWave(sc.id, waveIdx, DIFFICULTY_MULT[state.difficulty]);
        }

        const groups = state.waves[waveIdx];
        const queue = [];
        let pathCounter = 0;

        groups.forEach((g) => {
          for (let i = 0; i < g.count; i++) {
            const pIdx = pathCounter % sc.paths.length;
            pathCounter++;
            queue.push({
              type: g.type,
              hp: g.hp,
              maxHp: g.hp,
              speed: g.speed,
              reward: g.reward,
              delay: g.interval,
              pathIndex: pIdx
            });
          }
        });

        state.spawnQueue = queue;
        state.spawnTimer = 0.25;
        state.waveActive = true;
        updateHUD();
        checkNarrativeAlerts(waveIdx);
      }

      function spawnEnemy(spec) {
        const sc = SCENARIOS[state.selectedScenarioId];
        const path = sc.paths[spec.pathIndex] || sc.paths[0];
        const start = path[0];
        state.enemies.push({
          type: spec.type,
          pathIndex: spec.pathIndex,
          waypointIndex: 1,
          x: start.c + 0.5,
          y: start.r + 0.5,
          hp: spec.hp,
          maxHp: spec.maxHp,
          speed: spec.speed,
          reward: spec.reward,
          phase: Math.random() * Math.PI * 2,
          hitFlash: 0,
          slowTimer: 0,
          slowFactor: 1,
          fearTimer: 0,
          attackCooldown: 1.5
        });
      }

      function spawnRingParticles(gx, gy, color, count) {
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
          const spd = 1.1 + Math.random() * 2.1;
          state.particles.push({
            x: gx,
            y: gy,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            life: 0.45 + Math.random() * 0.25,
            maxLife: 0.7,
            size: 2.8 + Math.random() * 2.8,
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
          life: 1.0
        });
      }

      function updateSimulation(dt) {
        if (state.screen !== "game" || state.gameOver || state.paused) return;
        state.pulseTime += dt;
        const simDt = dt * state.gameSpeed;

        if (state.recentPlacedRing) {
          state.recentPlacedRing.timer -= dt;
          if (state.recentPlacedRing.timer <= 0) state.recentPlacedRing = null;
        }

        // Recarga de poderes especiales
        Object.keys(state.powerCooldowns).forEach((k) => {
          if (state.powerCooldowns[k] > 0) {
            state.powerCooldowns[k] = Math.max(0, state.powerCooldowns[k] - simDt);
          }
        });
        updateDockUI();

        // Cuenta regresiva automática de 3 segundos entre oleadas
        if (!state.waveActive) {
          state.waveCountdown -= simDt;
          if (state.waveCountdown > 0) {
            waveCountdownBanner.classList.remove("hidden");
            waveCdTitle.textContent = `⚔️ Oleada ${state.waveIndex + 1} en camino...`;
            waveCdNum.textContent = String(Math.ceil(state.waveCountdown));
            return;
          } else {
            waveCountdownBanner.classList.add("hidden");
            beginWave(state.waveIndex);
          }
        } else {
          waveCountdownBanner.classList.add("hidden");
        }

        // Aparición de enemigos
        if (state.spawnQueue.length > 0) {
          state.spawnTimer -= simDt;
          if (state.spawnTimer <= 0) {
            const nxt = state.spawnQueue.shift();
            spawnEnemy(nxt);
            state.spawnTimer = nxt.delay;
          }
        }

        // Zonas activas de Avispas y Fuego Ocote
        for (let i = state.hazardZones.length - 1; i >= 0; i--) {
          const z = state.hazardZones[i];
          z.timer -= simDt;
          z.tick -= simDt;
          if (z.tick <= 0) {
            z.tick = 0.45;
            for (const e of state.enemies) {
              if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius) {
                if (z.kind === "wasps") {
                  e.hp -= 10;
                  e.hitFlash = 0.5;
                  e.slowTimer = 1.0;
                  e.slowFactor = 0.52;
                  if (ENEMY_SPECS[e.type]?.isCavalry) {
                    e.fearTimer = 0.9;
                  }
                } else if (z.kind === "fire") {
                  e.hp -= 24;
                  e.hitFlash = 0.7;
                }
              }
            }
          }
          if (z.timer <= 0) state.hazardZones.splice(i, 1);
        }

        // Guerreros de Emboscada sobre el camino
        for (let i = state.roadAllies.length - 1; i >= 0; i--) {
          const ally = state.roadAllies[i];
          ally.life -= simDt;
          ally.cooldown -= simDt;
          for (const e of state.enemies) {
            if (Math.hypot(e.x - ally.x, e.y - ally.y) <= 0.75) {
              e.slowTimer = 0.35;
              e.slowFactor = 0.15;
              if (ally.cooldown <= 0) {
                ally.cooldown = 0.75;
                e.hp -= ally.damage;
                e.hitFlash = 0.7;
                ally.hp -= 12;
              }
              break;
            }
          }
          if (ally.life <= 0 || ally.hp <= 0) {
            state.roadAllies.splice(i, 1);
          }
        }

        // Movimiento y habilidades de invasores
        const sc = SCENARIOS[state.selectedScenarioId];
        for (let i = state.enemies.length - 1; i >= 0; i--) {
          const e = state.enemies[i];
          if (e.hp <= 0) {
            state.enemies.splice(i, 1);
            state.cacao += e.reward;
            flashStat(pillCacao, "flash-cacao");
            spawnRingParticles(e.x, e.y, "#ffd95a", 12);
            addFloatingText(e.x, e.y - 0.25, `+${e.reward} 🌰`, "#ffd95a");
            audio.playSFX("cacao");
            updateHUD();
            continue;
          }

          e.phase += simDt * 8.5;
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - simDt * 4);
          if (e.slowTimer > 0) {
            e.slowTimer -= simDt;
            if (e.slowTimer <= 0) e.slowFactor = 1;
          }
          if (e.fearTimer > 0) e.fearTimer -= simDt;

          const espec = ENEMY_SPECS[e.type];

          // El Emisario distrae a defensores cercanos
          if (e.type === "emissary") {
            for (const t of state.towers) {
              if (Math.hypot(t.c + 0.5 - e.x, t.r + 0.5 - e.y) <= espec.distractRadius) {
                t.distractedTimer = 0.6;
              }
            }
          }

          // El Arcabucero dispara a defensores cercanos
          if (e.type === "arquebusier") {
            e.attackCooldown -= simDt;
            if (e.attackCooldown <= 0) {
              let targetTower = null;
              let bestD = espec.attackRange;
              for (const t of state.towers) {
                const d = Math.hypot(t.c + 0.5 - e.x, t.r + 0.5 - e.y);
                if (d <= bestD) {
                  bestD = d;
                  targetTower = t;
                }
              }
              if (targetTower) {
                e.attackCooldown = espec.attackCooldown;
                targetTower.hp -= espec.attackDamage;
                spawnRingParticles(targetTower.c + 0.5, targetTower.r + 0.5, "#ff7b54", 8);
                if (targetTower.hp <= 0) {
                  if (state.selectedTower === targetTower) {
                    state.selectedTower = null;
                    closeCellMenu();
                  }
                  if (state.movingTower === targetTower) cancelMovingTower();
                  state.towers = state.towers.filter(t => t !== targetTower);
                  addFloatingText(targetTower.c + 0.5, targetTower.r + 0.1, "¡Defensor caído!", "#ff8a8a");
                }
              }
            }
          }

          const path = sc.paths[e.pathIndex] || sc.paths[0];
          const wp = path[e.waypointIndex];
          if (!wp) continue;

          // Teletransporte por túnel subterráneo
          const prevWp = path[e.waypointIndex - 1];
          if (prevWp && prevWp.tunnelTo && wp.c === prevWp.tunnelTo.c && wp.r === prevWp.tunnelTo.r) {
            spawnRingParticles(e.x, e.y, "#b57edc", 10);
            e.x = wp.c + 0.5;
            e.y = wp.r + 0.5;
            e.waypointIndex++;
            spawnRingParticles(e.x, e.y, "#48cae4", 12);
            continue;
          }

          const tx = wp.c + 0.5;
          const ty = wp.r + 0.5;
          const dx = tx - e.x;
          const dy = ty - e.y;
          const dist = Math.hypot(dx, dy);
          const dirMult = e.fearTimer > 0 ? -0.65 : 1;
          const step = e.speed * e.slowFactor * simDt;

          if (dist <= step && dirMult > 0) {
            e.x = tx;
            e.y = ty;
            e.waypointIndex++;
            if (e.waypointIndex >= path.length) {
              state.enemies.splice(i, 1);
              state.lives = Math.max(0, state.lives - (e.type === "caceres" ? 3 : 1));
              flashStat(pillLives, "flash-damage");
              spawnRingParticles(tx, ty, "#ff595e", 16);
              audio.playSFX("damage");
              updateHUD();
              if (state.lives <= 0) {
                finishMission(false);
                return;
              }
            }
          } else if (dist > 0.001) {
            e.x += (dx / dist) * step * dirMult;
            e.y += (dy / dist) * step * dirMult;
          }
        }

        // Acción de los defensores lencas
        for (const t of state.towers) {
          if (t.distractedTimer > 0) t.distractedTimer = Math.max(0, t.distractedTimer - simDt);
          const rateMult = t.distractedTimer > 0 ? 0.55 : 1;
          t.cooldown -= simDt * rateMult;

          const cx = t.c + 0.5;
          const cy = t.r + 0.5;
          const spec = UNIT_SPECS[t.type];
          const rSpec = spec.ranks[t.rank - 1];

          // Sembrador de Cacao
          if (t.type === "planter") {
            if (t.cooldown <= 0) {
              t.cooldown = rSpec.harvestInterval;
              const gain = rSpec.harvestAmount;
              state.cacao += gain;
              flashStat(pillCacao, "flash-cacao");
              spawnRingParticles(cx, cy, "#ffd95a", 10);
              addFloatingText(cx, cy - 0.3, `+${gain} 🌰`, "#ffd95a");
              audio.playSFX("cacao");
              updateHUD();
            }
            continue;
          }

          // Sabia de la Niebla (aura ralentizadora continua)
          if (t.type === "mist") {
            t.aimAngle += simDt * 1.4;
            for (const e of state.enemies) {
              if (Math.hypot(e.x - cx, e.y - cy) <= t.range) {
                e.slowTimer = 0.4;
                e.slowFactor = Math.min(e.slowFactor, rSpec.slowFactor);
                if (t.cooldown <= 0) {
                  e.hp -= t.damage;
                }
              }
            }
            if (t.cooldown <= 0) t.cooldown = t.fireInterval;
            continue;
          }

          // Rueda de Flechas (disparo radial en 8 o 12 direcciones)
          if (t.type === "wheel") {
            let hasNearby = false;
            for (const e of state.enemies) {
              if (Math.hypot(e.x - cx, e.y - cy) <= t.range) {
                hasNearby = true;
                break;
              }
            }
            if (hasNearby) {
              t.aimAngle += simDt * 3.5;
              if (t.cooldown <= 0) {
                t.cooldown = t.fireInterval;
                const count = rSpec.radialCount;
                for (let k = 0; k < count; k++) {
                  const ang = t.aimAngle + (Math.PI * 2 * k) / count;
                  state.projectiles.push({
                    x: cx,
                    y: cy,
                    vx: Math.cos(ang) * rSpec.projSpeed,
                    vy: Math.sin(ang) * rSpec.projSpeed,
                    maxDist: t.range + 0.3,
                    traveled: 0,
                    damage: t.damage,
                    kind: rSpec.projKind,
                    angle: ang,
                    radial: true
                  });
                }
                audio.playSFX("arrow");
              }
            }
            continue;
          }

          // Defensores con objetivo único o en área (Guerrero, Lanzarrocas, Lempira, Atalaya)
          let target = null;
          let bestScore = -1;
          for (const e of state.enemies) {
            const d = Math.hypot(e.x - cx, e.y - cy);
            if (d <= t.range) {
              const score = e.waypointIndex * 100 - d;
              if (score > bestScore) {
                bestScore = score;
                target = e;
              }
            }
          }

          if (target) {
            t.aimAngle = Math.atan2(target.y - cy, target.x - cx);
            if (t.cooldown <= 0) {
              t.cooldown = t.fireInterval;
              state.projectiles.push({
                x: cx,
                y: cy,
                target,
                speed: rSpec.projSpeed,
                damage: t.damage,
                kind: rSpec.projKind,
                splashRadius: rSpec.splashRadius || 0,
                cavalryMult: rSpec.cavalryMultiplier || 1,
                angle: t.aimAngle,
                radial: false
              });
              audio.playSFX(rSpec.projKind === "stone" || rSpec.projKind === "boulder" ? "stone" : rSpec.projKind === "spear" ? "spear" : "arrow");
            }
          }
        }

        // Proyectiles
        for (let i = state.projectiles.length - 1; i >= 0; i--) {
          const p = state.projectiles[i];

          if (p.radial) {
            const step = Math.hypot(p.vx, p.vy) * simDt;
            p.x += p.vx * simDt;
            p.y += p.vy * simDt;
            p.traveled += step;

            let hit = false;
            for (const e of state.enemies) {
              if (Math.hypot(e.x - p.x, e.y - p.y) <= 0.36) {
                e.hp -= p.damage;
                e.hitFlash = 0.7;
                hit = true;
                break;
              }
            }
            if (hit || p.traveled >= p.maxDist) {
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
            const espec = ENEMY_SPECS[target.type];
            let dmg = p.damage;
            if (p.kind === "stone" && espec) dmg = Math.round(dmg * espec.stoneArmor);
            if (espec && espec.isCavalry && p.cavalryMult > 1) dmg = Math.round(dmg * p.cavalryMult);

            if (p.splashRadius > 0) {
              spawnRingParticles(target.x, target.y, "#d9a45b", 12);
              for (const e of state.enemies) {
                if (Math.hypot(e.x - target.x, e.y - target.y) <= p.splashRadius) {
                  e.hp -= dmg;
                  e.hitFlash = 0.8;
                }
              }
            } else {
              target.hp -= dmg;
              target.hitFlash = 0.8;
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
          ft.y -= 0.6 * dt;
          ft.life -= dt;
          if (ft.life <= 0) state.floatingTexts.splice(i, 1);
        }

        // Fin de oleada
        if (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) {
          state.waveActive = false;
          const bonus = 25 + state.waveIndex * 4;
          state.cacao += bonus;
          flashStat(pillCacao, "flash-cacao");
          audio.playSFX("cacao");

          if (!sc.isEndless && state.waveIndex + 1 >= sc.wavesCount) {
            finishMission(true);
          } else {
            state.waveIndex++;
            state.waveCountdown = 3.2;
            updateHUD();
            showToast(`¡Oleada superada! +${bonus} 🌰 de cosecha`);
          }
        }
      }

      function finishMission(victory) {
        state.gameOver = true;
        state.waveActive = false;
        closeCellMenu();
        movingBanner.classList.add("hidden");

        const sc = SCENARIOS[state.selectedScenarioId];
        const prof = getActiveProfile();

        if (victory) {
          audio.playSFX("victory");
          const starsEarned = state.lives >= sc.startLives - 1 ? 3 : state.lives >= Math.ceil(sc.startLives * 0.5) ? 2 : 1;
          prof.stars[sc.id] = Math.max(prof.stars[sc.id] || 0, starsEarned);
          if (sc.id + 1 < SCENARIOS.length) {
            prof.unlockedScenario = Math.max(prof.unlockedScenario || 0, sc.id + 1);
          }

          // Conversión de semillas sobrantes en Cacao Dorado (✨) + Reserva de Caravana
          const leftover = state.cacao;
          const convertedGold = Math.max(10, Math.floor(leftover / 10) + starsEarned * 8);
          const caravanBonus = Math.min(35, Math.max(15, Math.floor(leftover / 12)));

          prof.goldCacao = (prof.goldCacao || 0) + convertedGold;
          prof.caravanCacao = caravanBonus;
          saveProfilesStore();
          renderProfileUI();

          modalBadge.textContent = "🏆";
          modalTitle.textContent = `¡Victoria en ${sc.shortName}!`;
          modalStars.textContent = "⭐".repeat(starsEarned);
          modalBody.innerHTML = `
            Has defendido con éxito las montañas de Lempira.<br/>
            Cosecha sobrante (<strong>${leftover} 🌰</strong>) convertida en <strong>+${convertedGold} Cacao Dorado ✨</strong> para tu Aldea Lenca y <strong>+${caravanBonus} 🌰</strong> de caravana para la siguiente misión.
          `;
          btnModalNext.classList.toggle("hidden", sc.id + 1 >= SCENARIOS.length);
        } else {
          audio.playSFX("damage");
          modalBadge.textContent = "🛡️";
          modalTitle.textContent = "¡Reagrupemos las fuerzas en Cerquín!";
          modalStars.textContent = sc.isEndless ? `Oleadas resistidas: ${state.waveIndex + 1}` : "Sigue intentándolo";
          modalBody.textContent = "Coloca Guerreros Lencas (15 🌰) y Sembradores (40 🌰) desde el inicio, y combina Atalayas y Sabias de la Niebla contra la caballería.";
          btnModalNext.classList.add("hidden");
        }

        openModal(endModal);
      }

      /* =====================================================================
         11. RENDERIZADO REALISTA DEL PAISAJE MONTANOSO EN CANVAS
         ===================================================================== */
      function drawNaturalLandscape() {
        const s = cellSize;
        const w = state.cols * s;
        const h = state.rows * s;

        // Pradera montañosa continua y cálida
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "#639c49");
        grad.addColorStop(0.5, "#568c3e");
        grad.addColorStop(1, "#497a33");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Colinas suaves de fondo
        ctx.fillStyle = "rgba(138, 194, 96, 0.22)";
        ctx.beginPath();
        ctx.ellipse(w * 0.25, h * 0.25, w * 0.3, h * 0.22, 0.2, 0, Math.PI * 2);
        ctx.ellipse(w * 0.78, h * 0.72, w * 0.34, h * 0.24, -0.15, 0, Math.PI * 2);
        ctx.fill();

        // Riachuelo con puente de madera en el Valle de Gracias
        if (state.selectedScenarioId === 0) {
          ctx.save();
          ctx.strokeStyle = "#48cae4";
          ctx.lineWidth = s * 0.42;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(w * 0.64, -10);
          ctx.quadraticCurveTo(w * 0.58, h * 0.5, w * 0.68, h + 10);
          ctx.stroke();

          ctx.strokeStyle = "#90e0ef";
          ctx.lineWidth = s * 0.14;
          ctx.stroke();
          ctx.restore();
        }

        // Senderos continuos de tierra con bordes orgánicos
        const sc = SCENARIOS[state.selectedScenarioId];
        sc.paths.forEach((wpList) => {
          ctx.save();
          ctx.lineCap = "round";
          ctx.lineJoin = "round";

          // Borde de tierra oscura / hierba pisada
          ctx.strokeStyle = "#8a6236";
          ctx.lineWidth = s * 0.78;
          drawPathSegments(wpList, s);
          ctx.stroke();

          // Camino ocre cálido
          ctx.strokeStyle = "#d6a86e";
          ctx.lineWidth = s * 0.64;
          drawPathSegments(wpList, s);
          ctx.stroke();

          // Franja central iluminada
          ctx.strokeStyle = "#e3ba84";
          ctx.lineWidth = s * 0.34;
          drawPathSegments(wpList, s);
          ctx.stroke();

          ctx.restore();
        });

        // Puente de madera sobre el río en escenario 0
        if (state.selectedScenarioId === 0) {
          const bx = 8.9 * s;
          const by = 1 * s;
          ctx.fillStyle = "#7a4419";
          ctx.strokeStyle = "#26180d";
          ctx.lineWidth = 2;
          ctx.fillRect(bx - s * 0.45, by + s * 0.14, s * 0.9, s * 0.72);
          ctx.strokeRect(bx - s * 0.45, by + s * 0.14, s * 0.9, s * 0.72);
        }

        // Túneles subterráneos (bocas de cueva con antorchas)
        sc.tunnels.forEach((tun) => {
          drawCavePortal(tun.entry.c * s, tun.entry.r * s, s, "#ff9f1c");
          drawCavePortal(tun.exit.c * s, tun.exit.r * s, s, "#48cae4");
        });

        // Pinos, rocas y flores naturales
        for (const p of state.props) {
          if (getTowerAt(p.c, p.r)) continue;
          const px = (p.c + p.ox) * s;
          const py = (p.r + p.oy) * s;

          if (p.kind === "pine") {
            ctx.fillStyle = "#2d5a27";
            ctx.beginPath();
            ctx.moveTo(px, py - s * 0.16);
            ctx.lineTo(px - s * 0.11, py + s * 0.08);
            ctx.lineTo(px + s * 0.11, py + s * 0.08);
            ctx.closePath();
            ctx.fill();
          } else if (p.kind === "rock") {
            ctx.fillStyle = "#8d99ae";
            ctx.beginPath();
            ctx.ellipse(px, py, s * 0.09, s * 0.06, 0.2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = "#ffd95a";
            ctx.beginPath();
            ctx.arc(px, py, s * 0.04, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Fortaleza Peñón en el destino final
        const firstPath = sc.paths[0];
        const goal = firstPath[firstPath.length - 1];
        drawPenonFortress(goal.c * s, goal.r * s, s);
      }

      function drawPathSegments(wpList, s) {
        ctx.beginPath();
        for (let i = 0; i < wpList.length; i++) {
          const wp = wpList[i];
          const x = (wp.c + 0.5) * s;
          const y = (wp.r + 0.5) * s;
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            const prev = wpList[i - 1];
            if (prev.tunnelTo) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
          }
        }
      }

      function drawCavePortal(x, y, s, torchColor) {
        ctx.save();
        ctx.fillStyle = "#4a4e54";
        ctx.strokeStyle = "#1d242b";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x + s * 0.5, y + s * 0.62, s * 0.36, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#14110f";
        ctx.beginPath();
        ctx.arc(x + s * 0.5, y + s * 0.62, s * 0.23, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = torchColor;
        ctx.beginPath();
        ctx.arc(x + s * 0.22, y + s * 0.44, s * 0.06, 0, Math.PI * 2);
        ctx.arc(x + s * 0.78, y + s * 0.44, s * 0.06, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawPenonFortress(x, y, s) {
        ctx.save();
        ctx.fillStyle = "#7c7365";
        ctx.strokeStyle = "#26180d";
        ctx.lineWidth = 2.4;

        ctx.beginPath();
        ctx.moveTo(x + s * 0.08, y + s * 0.9);
        ctx.lineTo(x + s * 0.22, y + s * 0.28);
        ctx.lineTo(x + s * 0.48, y + s * 0.16);
        ctx.lineTo(x + s * 0.76, y + s * 0.26);
        ctx.lineTo(x + s * 0.92, y + s * 0.9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const px = x + s * 0.52;
        const py = y + s * 0.04;
        ctx.beginPath();
        ctx.moveTo(px, y + s * 0.2);
        ctx.lineTo(px, py);
        ctx.stroke();

        const wave = Math.sin(state.pulseTime * 5) * (s * 0.03);
        ctx.fillStyle = "#e63946";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + s * 0.28, py + s * 0.07 + wave);
        ctx.lineTo(px, py + s * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      function drawRangesAndHighlights() {
        const s = cellSize;

        // Aura de niebla activa de Sabias
        for (const t of state.towers) {
          if (t.type === "mist") {
            const cx = (t.c + 0.5) * s;
            const cy = (t.r + 0.5) * s;
            ctx.save();
            ctx.fillStyle = "rgba(144, 224, 239, 0.18)";
            ctx.strokeStyle = "rgba(144, 224, 239, 0.5)";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(cx, cy, t.range * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }

        // Zona de ataque reciente al colocar o mejorar
        if (state.recentPlacedRing) {
          const r = state.recentPlacedRing;
          ctx.save();
          ctx.fillStyle = "rgba(255, 224, 71, 0.16)";
          ctx.strokeStyle = "rgba(255, 224, 71, 0.75)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc((r.c + 0.5) * s, (r.r + 0.5) * s, r.range * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Aro brillante sobre el defensor seleccionado
        if (state.selectedTower) {
          const t = state.selectedTower;
          const cx = (t.c + 0.5) * s;
          const cy = (t.r + 0.5) * s;
          const pulse = (Math.sin(state.pulseTime * 7) + 1) * 0.5;

          ctx.save();
          ctx.fillStyle = "rgba(255, 232, 117, 0.22)";
          ctx.strokeStyle = "#ffe047";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.arc(cx, cy, t.range * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, s * (0.42 + pulse * 0.06), 0, Math.PI * 2);
          ctx.stroke();

          // Flecha indicadora encima del personaje seleccionado
          const ay = cy - s * (0.58 + pulse * 0.08);
          ctx.fillStyle = "#ffe047";
          ctx.beginPath();
          ctx.moveTo(cx, ay + s * 0.12);
          ctx.lineTo(cx - s * 0.1, ay);
          ctx.lineTo(cx + s * 0.1, ay);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Previsualización de rango al colocar o mover
        const previewType = state.armedUnitType || (state.movingTower ? state.movingTower.type : null);
        if (previewType) {
          const { c, r } = state.cursor;
          const rangeVal = state.movingTower
            ? state.movingTower.range
            : UNIT_SPECS[previewType].ranks[0].range;
          const valid = state.grid[r][c] === 0 && !getTowerAt(c, r);

          ctx.save();
          ctx.fillStyle = valid ? "rgba(123, 232, 107, 0.24)" : "rgba(255, 89, 94, 0.22)";
          ctx.strokeStyle = valid ? "#9eff8f" : "#ff8a8a";
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc((c + 0.5) * s, (r + 0.5) * s, rangeVal * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Previsualización de poder especial
        if (state.armedPowerType) {
          const { c, r } = state.cursor;
          const pSpec = POWER_SPECS[state.armedPowerType];
          ctx.save();
          ctx.fillStyle = "rgba(255, 159, 28, 0.26)";
          ctx.strokeStyle = "#ffd95a";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc((c + 0.5) * s, (r + 0.5) * s, pSpec.radius * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      function drawEntities() {
        const s = cellSize;

        // Zonas activas de Avispas / Fuego Ocote
        for (const z of state.hazardZones) {
          const zx = z.x * s;
          const zy = z.y * s;
          ctx.save();
          ctx.fillStyle = z.kind === "fire" ? "rgba(255, 107, 53, 0.34)" : "rgba(255, 217, 90, 0.28)";
          ctx.beginPath();
          ctx.arc(zx, zy, z.radius * s, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = `${Math.floor(s * 0.42)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(z.kind === "fire" ? "🔥" : "🐝", zx, zy);
          ctx.restore();
        }

        // Aliados emboscados en el camino
        for (const ally of state.roadAllies) {
          drawCartoonSprite(ctx, "warrior", ally.x * s, ally.y * s, s * 0.78, { rank: 2 });
        }

        // Defensores colocados
        for (const t of state.towers) {
          const cx = (t.c + 0.5) * s;
          const cy = (t.r + 0.5) * s;
          drawCartoonSprite(ctx, t.type, cx, cy, s * 0.88, {
            rank: t.rank,
            aimAngle: t.aimAngle
          });

          if (t.rank >= 2) {
            ctx.fillStyle = "#ffd95a";
            ctx.strokeStyle = "#26180d";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx + s * 0.28, cy - s * 0.28, s * 0.11, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#26180d";
            ctx.font = `900 ${Math.max(9, Math.floor(s * 0.15))}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(t.rank), cx + s * 0.28, cy - s * 0.27);
          }

          if (t.hp < t.maxHp) {
            const bw = s * 0.54;
            const bh = Math.max(4, s * 0.08);
            const ratio = Math.max(0, t.hp / t.maxHp);
            ctx.fillStyle = "rgba(20, 20, 20, 0.8)";
            ctx.fillRect(cx - bw / 2, cy + s * 0.34, bw, bh);
            ctx.fillStyle = "#52d652";
            ctx.fillRect(cx - bw / 2 + 1, cy + s * 0.34 + 1, (bw - 2) * ratio, bh - 2);
          }
        }

        // Invasores
        for (const e of state.enemies) {
          const ex = e.x * s;
          const ey = e.y * s;
          const scale = e.type === "caceres" ? 1.12 : 0.88;
          drawCartoonSprite(ctx, e.type, ex, ey, s * scale, {
            phase: e.phase,
            hitFlash: e.hitFlash
          });

          const bw = s * 0.58;
          const bh = Math.max(5, s * 0.085);
          const by = ey - s * 0.44;
          const ratio = Math.max(0, e.hp / e.maxHp);

          ctx.fillStyle = "rgba(20, 20, 20, 0.8)";
          ctx.fillRect(ex - bw / 2, by, bw, bh);
          ctx.fillStyle = ratio > 0.5 ? "#52d652" : ratio > 0.25 ? "#ffca3a" : "#ff595e";
          ctx.fillRect(ex - bw / 2 + 1, by + 1, (bw - 2) * ratio, bh - 2);
        }

        // Proyectiles
        for (const p of state.projectiles) {
          const px = p.x * s;
          const py = p.y * s;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.angle);

          if (p.kind === "stone" || p.kind === "boulder") {
            const rad = p.kind === "boulder" ? s * 0.12 : s * 0.065;
            ctx.fillStyle = "#6c757d";
            ctx.strokeStyle = "#212529";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, rad, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            const len = s * 0.3;
            ctx.strokeStyle = p.kind === "lempira_arrow" || p.kind === "captain_arrow" ? "#ffd95a" : "#7f4f24";
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-len * 0.5, 0);
            ctx.lineTo(len * 0.5, 0);
            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.moveTo(len * 0.62, 0);
            ctx.lineTo(len * 0.32, -s * 0.05);
            ctx.lineTo(len * 0.32, s * 0.05);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // Partículas
        for (const pt of state.particles) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x * s, pt.y * s, pt.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Textos flotantes
        for (const ft of state.floatingTexts) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, ft.life * 1.4);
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

      function drawTargetCursor() {
        const s = cellSize;
        const { c, r } = state.cursor;
        const x = c * s;
        const y = r * s;
        const pulse = (Math.sin(state.pulseTime * 6) + 1) * 0.5;
        const pad = 3 + pulse * 2;
        const corner = s * 0.22;

        ctx.save();
        ctx.strokeStyle = state.navZone === "grid" ? "#ffe047" : "rgba(255, 224, 71, 0.55)";
        ctx.lineWidth = state.navZone === "grid" ? 3.5 : 2;
        ctx.beginPath();
        ctx.moveTo(x + pad, y + pad + corner);
        ctx.lineTo(x + pad, y + pad);
        ctx.lineTo(x + pad + corner, y + pad);

        ctx.moveTo(x + s - pad - corner, y + pad);
        ctx.lineTo(x + s - pad, y + pad);
        ctx.lineTo(x + s - pad, y + pad + corner);

        ctx.moveTo(x + pad, y + s - pad - corner);
        ctx.lineTo(x + pad, y + s - pad);
        ctx.lineTo(x + pad + corner, y + s - pad);

        ctx.moveTo(x + s - pad - corner, y + s - pad);
        ctx.lineTo(x + s - pad, y + s - pad);
        ctx.lineTo(x + s - pad, y + s - pad - corner);
        ctx.stroke();
        ctx.restore();
      }

      function renderFrame() {
        if (state.screen !== "game") return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawNaturalLandscape();
        drawRangesAndHighlights();
        drawEntities();
        drawTargetCursor();
      }

      /* =====================================================================
         12. PWA, LIMPIEZA DE CACHÉ Y EXPORTACIÓN DE CARPETA ZIP
         ===================================================================== */
      function setupMobilePWA() {
        try {
          if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
            let refreshing = false;
            navigator.serviceWorker.addEventListener("controllerchange", () => {
              if (refreshing) return;
              refreshing = true;
              window.location.reload();
            });

            navigator.serviceWorker.register("./sw.js?v=41", { updateViaCache: "none" })
              .then((reg) => { reg.update().catch(() => {}); })
              .catch(() => {});
          }
        } catch (e) {}

        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
        if (!isMobile || isStandalone) return;

        btnInstallStart.classList.remove("hidden");
        window.addEventListener("beforeinstallprompt", (e) => {
          e.preventDefault();
          deferredInstallPrompt = e;
        });

        btnInstallStart.addEventListener("click", () => {
          const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
          if (isIOS) {
            installInstructions.innerHTML = "En Safari, pulsa el botón <strong>Compartir (□↑)</strong> y selecciona <strong>\"Agregar a pantalla de inicio\"</strong>.";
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
      }

      async function forceCleanUpdate() {
        try {
          if ("serviceWorker" in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((r) => r.unregister()));
          }
          if ("caches" in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
        } catch (e) {}

        const baseUrl = window.location.href.split("?")[0].split("#")[0];
        window.location.replace(`${baseUrl}?v=${Date.now()}`);
      }

      function dataURLToUint8Array(dataURL) {
        const base64 = dataURL.split(",")[1];
        const bin = atob(base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes;
      }

      function renderIconBytes(size) {
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const ictx = c.getContext("2d");
        ictx.fillStyle = "#243c2c";
        ictx.fillRect(0, 0, size, size);
        ictx.strokeStyle = "#f5b82e";
        ictx.lineWidth = Math.max(4, size * 0.04);
        ictx.strokeRect(size * 0.05, size * 0.05, size * 0.9, size * 0.9);
        drawCartoonSprite(ictx, "lempira", size * 0.5, size * 0.56, size * 0.72, { rank: 2 });
        return dataURLToUint8Array(c.toDataURL("image/png"));
      }

      function renderSpritePngBytes(kind) {
        const c = document.createElement("canvas");
        c.width = 128;
        c.height = 128;
        const sctx = c.getContext("2d");
        drawCartoonSprite(sctx, kind, 64, 72, 96, { rank: 1 });
        return dataURLToUint8Array(c.toDataURL("image/png"));
      }

      function buildZipBlob(files) {
        const encoder = new TextEncoder();
        const crcTable = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
          let c = i;
          for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
          crcTable[i] = c;
        }
        function crc32(bytes) {
          let crc = 0xffffffff;
          for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
          return (crc ^ 0xffffffff) >>> 0;
        }

        const localChunks = [];
        const centralChunks = [];
        let offset = 0;

        files.forEach((f) => {
          const nameBytes = encoder.encode(f.path);
          const dataBytes = f.data instanceof Uint8Array ? f.data : encoder.encode(f.data);
          const crc = crc32(dataBytes);

          const local = new Uint8Array(30 + nameBytes.length);
          const lv = new DataView(local.buffer);
          lv.setUint32(0, 0x04034b50, true);
          lv.setUint16(4, 20, true);
          lv.setUint16(6, 0x0800, true);
          lv.setUint16(8, 0, true);
          lv.setUint32(14, crc, true);
          lv.setUint32(18, dataBytes.length, true);
          lv.setUint32(22, dataBytes.length, true);
          lv.setUint16(26, nameBytes.length, true);
          local.set(nameBytes, 30);

          localChunks.push(local, dataBytes);

          const central = new Uint8Array(46 + nameBytes.length);
          const cv = new DataView(central.buffer);
          cv.setUint32(0, 0x02014b50, true);
          cv.setUint16(4, 20, true);
          cv.setUint16(6, 20, true);
          cv.setUint16(8, 0x0800, true);
          cv.setUint16(10, 0, true);
          cv.setUint32(16, crc, true);
          cv.setUint32(20, dataBytes.length, true);
          cv.setUint32(24, dataBytes.length, true);
          cv.setUint16(28, nameBytes.length, true);
          cv.setUint32(42, offset, true);
          central.set(nameBytes, 46);

          centralChunks.push(central);
          offset += local.length + dataBytes.length;
        });

        const centralSize = centralChunks.reduce((acc, ch) => acc + ch.length, 0);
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
        const cssText = document.querySelector("style").textContent.trim();
        const scripts = Array.from(document.querySelectorAll("script"));
        const rawAllJs = scripts.map(s => s.textContent).join("\n");

        function extractModule(name) {
          const re = new RegExp(`/\\* === START MODULE: ${name} === \\*/([\\s\\S]*?)/\\* === END MODULE: ${name} === \\*/`);
          const m = rawAllJs.match(re);
          return m ? m[1].trim() : "";
        }

        const appClone = document.getElementById("app").cloneNode(true);
        appClone.querySelector("#start-screen")?.classList.remove("hidden");
        appClone.querySelector("#game-screen")?.classList.add("hidden");
        appClone.querySelectorAll(".modal-backdrop").forEach(m => m.classList.add("hidden"));
        const bodyInner = `  <div id="app">\n${appClone.innerHTML}\n  </div>`;

        const cleanHtml = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate" />
  <meta http-equiv="Pragma" content="no-cache" />
  <meta http-equiv="Expires" content="0" />
  <meta name="theme-color" content="#243c2c" />
  <link rel="manifest" href="manifest.json?v=41" />
  <link rel="icon" type="image/png" href="assets/icons/icon-192.png" />
  <title>Guardianes de Cerquín: La Historia de Lempira</title>
  <link rel="stylesheet" href="css/styles.css?v=41" />
</head>
<body>
${bodyInner}
  <script src="js/audio.js?v=41"><\/script>
  <script src="js/data.js?v=41"><\/script>
  <script src="js/sprites.js?v=41"><\/script>
  <script src="js/game.js?v=41"><\/script>
</body>
</html>`;

        const manifestJson = JSON.stringify({
          name: "Guardianes de Cerquín: La Historia de Lempira",
          short_name: "Guardianes Lempira",
          start_url: "./index.html",
          display: "standalone",
          background_color: "#18261a",
          theme_color: "#243c2c",
          icons: [
            { src: "assets/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "assets/icons/icon-512.png", sizes: "512x512", type: "image/png" }
          ]
        }, null, 2);

        const swJs = `const CACHE_NAME = "cerquin-lempira-v41";
const ASSETS = ["./", "./index.html", "./css/styles.css?v=41", "./js/audio.js?v=41", "./js/data.js?v=41", "./js/sprites.js?v=41", "./js/game.js?v=41", "./manifest.json?v=41"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request, { cache: "no-store" })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});`;

        const readmeMd = `# Guardianes de Cerquín: La Historia de Lempira

Proyecto organizado en carpetas listo para publicar en GitHub Pages:
- \`index.html\`
- \`css/styles.css\`
- \`js/audio.js\`, \`js/data.js\`, \`js/sprites.js\`, \`js/game.js\`
- \`assets/icons/\` y \`assets/sprites/\`
- \`manifest.json\` y \`sw.js\` (con limpieza automática de caché)`;

        const spriteKinds = [
          "warrior", "planter", "mist", "wheel", "catapult", "lempira", "tower",
          "maiden", "wisewoman", "footman", "cavalry", "arquebusier", "emissary", "caceres"
        ];

        const zipFiles = [
          { path: "guardianes-de-cerquin/index.html", data: cleanHtml },
          { path: "guardianes-de-cerquin/css/styles.css", data: cssText },
          { path: "guardianes-de-cerquin/js/audio.js", data: extractModule("AUDIO") },
          { path: "guardianes-de-cerquin/js/data.js", data: extractModule("DATA") },
          { path: "guardianes-de-cerquin/js/sprites.js", data: extractModule("SPRITES") },
          { path: "guardianes-de-cerquin/js/game.js", data: extractModule("GAME") },
          { path: "guardianes-de-cerquin/manifest.json", data: manifestJson },
          { path: "guardianes-de-cerquin/sw.js", data: swJs },
          { path: "guardianes-de-cerquin/README.md", data: readmeMd },
          { path: "guardianes-de-cerquin/assets/icons/icon-192.png", data: renderIconBytes(192) },
          { path: "guardianes-de-cerquin/assets/icons/icon-512.png", data: renderIconBytes(512) },
          ...spriteKinds.map(k => ({
            path: `guardianes-de-cerquin/assets/sprites/${k}.png`,
            data: renderSpritePngBytes(k)
          }))
        ];

        const blob = buildZipBlob(zipFiles);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "guardianes-de-cerquin-proyecto.zip";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        audio.playSFX("victory");
      }

      /* =====================================================================
         13. EVENTOS DE INTERFAZ Y ARRANQUE SEGURO
         ===================================================================== */
      function bindUIEvents() {
        activeProfileChip.addEventListener("click", () => {
          renderProfilesList();
          buildOnScreenKeyboard();
          openModal(profilesModal);
        });

        btnCloseProfiles.addEventListener("click", () => closeModal(profilesModal));

        document.querySelectorAll("#totem-picker .totem-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            document.querySelectorAll("#totem-picker .totem-btn").forEach(b => b.classList.remove("selected"));
            btn.classList.add("selected");
            selectedTotem = btn.dataset.totem || "🐆";
          });
        });

        btnCreateProfile.addEventListener("click", () => {
          const cleanName = (newProfileNameInput.value || "").trim() || `Lenca ${profileStore.profiles.length + 1}`;
          const created = createDefaultProfile(cleanName, selectedTotem);
          profileStore.profiles.push(created);
          profileStore.activeId = created.id;
          newProfileNameInput.value = "";
          saveProfilesStore();
          renderProfileUI();
          renderScenarioCards();
          renderProfilesList();
          audio.playSFX("upgrade");
        });

        btnVillageStart.addEventListener("click", () => {
          renderVillageUpgrades();
          openModal(villageModal);
        });

        btnCloseVillage.addEventListener("click", () => closeModal(villageModal));

        document.querySelectorAll("#difficulty-group .diff-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            document.querySelectorAll("#difficulty-group .diff-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            state.difficulty = btn.dataset.diff || "normal";
            audio.playSFX("cursor");
          });
        });

        btnStartGame.addEventListener("click", () => {
          audio.ensureContext();
          startMission(state.selectedScenarioId);
        });

        btnCodexStart.addEventListener("click", () => {
          renderCodex("defenders");
          openModal(codexModal);
        });

        btnCodexGame.addEventListener("click", () => {
          state.paused = true;
          renderCodex("defenders");
          openModal(codexModal);
        });

        tabCodexDefenders.addEventListener("click", () => renderCodex("defenders"));
        tabCodexEnemies.addEventListener("click", () => renderCodex("enemies"));
        btnCloseCodex.addEventListener("click", () => closeModal(codexModal));

        btnSettingsStart.addEventListener("click", () => openModal(settingsModal));
        btnSettingsGame.addEventListener("click", () => {
          state.paused = true;
          openModal(settingsModal);
        });
        btnCloseSettings.addEventListener("click", () => closeModal(settingsModal));
        btnCloseInstall.addEventListener("click", () => closeModal(installModal));

        btnStoryOk.addEventListener("click", () => closeModal(storyModal));
        btnCancelMove.addEventListener("click", cancelMovingTower);

        btnToggleMusic.addEventListener("click", () => {
          audio.musicEnabled = !audio.musicEnabled;
          btnToggleMusic.textContent = audio.musicEnabled ? "Activada" : "Desactivada";
          btnToggleMusic.classList.toggle("secondary", !audio.musicEnabled);
          if (audio.musicEnabled && state.screen === "game") audio.startMusic();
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
        });

        btnToggleTvText.addEventListener("click", () => {
          state.tvLargeText = !state.tvLargeText;
          document.body.classList.toggle("tv-large-text", state.tvLargeText);
          btnToggleTvText.textContent = state.tvLargeText ? "Grande (TV)" : "Normal";
          btnToggleTvText.classList.toggle("secondary", !state.tvLargeText);
          resizeCanvas();
        });

        btnToggleHints.addEventListener("click", () => {
          state.showKeyHints = !state.showKeyHints;
          document.body.classList.toggle("hide-hints", !state.showKeyHints);
          btnToggleHints.textContent = state.showKeyHints ? "Visibles" : "Ocultas";
          btnToggleHints.classList.toggle("secondary", !state.showKeyHints);
        });

        btnForceUpdate.addEventListener("click", forceCleanUpdate);
        btnDownloadZip.addEventListener("click", exportProjectAsZip);

        btnPause.addEventListener("click", () => {
          state.paused = !state.paused;
          btnPause.textContent = state.paused ? "▶ Reanudar" : "⏸ Pausa";
          btnPause.classList.toggle("speed-active", state.paused);
        });

        btnSpeed.addEventListener("click", () => {
          state.gameSpeed = state.gameSpeed === 1 ? 2 : 1;
          btnSpeed.textContent = state.gameSpeed === 2 ? "⏩ Vel. x2" : "⏩ Vel. x1";
          btnSpeed.classList.toggle("speed-active", state.gameSpeed === 2);
        });

        btnBackMenu.addEventListener("click", returnToStartScreen);

        buildButtons.forEach((btn) => {
          btn.addEventListener("click", () => {
            const key = btn.dataset.unit;
            state.armedPowerType = null;
            state.selectedTower = null;
            closeCellMenu();
            if (state.movingTower) cancelMovingTower();

            state.armedUnitType = state.armedUnitType === key ? null : key;
            updateDockUI();
            if (state.armedUnitType) {
              showToast(`Toca una zona verde para desplegar: ${UNIT_SPECS[key].baseName}`);
            }
            audio.playSFX("cursor");
          });
        });

        powerButtons.forEach((btn) => {
          btn.addEventListener("click", () => {
            const pKey = btn.dataset.power;
            const spec = POWER_SPECS[pKey];
            state.armedUnitType = null;
            state.selectedTower = null;
            closeCellMenu();
            if (state.movingTower) cancelMovingTower();

            if ((state.powerCooldowns[pKey] || 0) > 0) {
              showToast("Este poder aún se está recargando");
              audio.playSFX("damage");
              return;
            }
            if (state.cacao < spec.cost) {
              showToast(`Necesitas ${spec.cost} semillas de cacao`);
              audio.playSFX("damage");
              return;
            }

            state.armedPowerType = state.armedPowerType === pKey ? null : pKey;
            updateDockUI();
            if (state.armedPowerType) {
              showToast(`Toca un punto del sendero para lanzar: ${spec.name}`);
            }
            audio.playSFX("cursor");
          });
        });

        btnModalNext.addEventListener("click", () => {
          const nextId = Math.min(SCENARIOS.length - 1, state.selectedScenarioId + 1);
          startMission(nextId);
        });

        btnModalRetry.addEventListener("click", () => startMission(state.selectedScenarioId));
        btnModalHome.addEventListener("click", returnToStartScreen);
      }

      function mainLoop(timestamp) {
        if (!state.lastTimestamp) state.lastTimestamp = timestamp;
        const dt = Math.min(0.05, (timestamp - state.lastTimestamp) / 1000);
        state.lastTimestamp = timestamp;

        updateSimulation(dt);
        renderFrame();
        requestAnimationFrame(mainLoop);
      }

      function init() {
        closeAllModals();
        bindUIEvents();
        try { renderProfileUI(); } catch (e) {}
        try { renderScenarioCards(); } catch (e) {}
        try { renderDockIcons(); } catch (e) {}
        try { setupMobilePWA(); } catch (e) {}
        refreshStartNavigation();
        requestAnimationFrame(mainLoop);
      }

      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
      } else {
        init();
      }
    })();