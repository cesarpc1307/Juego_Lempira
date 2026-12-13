/* === START MODULE: GAME === */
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
        const def = createDefaultProfile("Guerrero Lenca", "🐆");
        return { activeId: def.id, profiles: [def] };
      }

      let profileStore = loadProfilesStore();

      function saveProfilesStore() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(profileStore));
        } catch (e) {}
      }

      function getActiveProfile() {
        let p = profileStore.profiles.find(item => item.id === profileStore.activeId);
        if (!p) {
          p = profileStore.profiles[0];
          profileStore.activeId = p.id;
        }
        return p;
      }

      /* =====================================================================
         2. ESTADO GLOBAL DEL JUEGO
         ===================================================================== */
      const DIFFICULTY_MULT = {
        easy: 0.85,
        normal: 1.08,
        hard: 1.35
      };

      const state = {
        screen: "start",
        selectedScenarioId: 0,
        difficulty: "normal",
        paused: false,
        tvLargeText: false,
        showKeyHints: true,

        // Tablero lógico
        cols: 14,
        rows: 8,
        grid: [],
        paths: [],
        tunnels: [],
        sceneryProps: [],

        // Recursos
        lives: 12,
        cacao: 145,
        waveIndex: 0,
        waves: [],
        waveActive: false,
        waveCountdown: 0,
        gameSpeed: 1,
        gameOver: false,

        // Control universal
        navZone: "grid",
        cursor: { c: 4, r: 4 },
        hudFocusIdx: 0,
        dockFocusIdx: 0,
        cellMenuFocusIdx: 0,
        startFocusIdx: 0,
        modalFocusIdx: 0,

        // Acciones
        armedUnitType: null,
        selectedTower: null,
        movingTower: null,
        captainCounter: 0,
        recentPlacedRing: null,

        // Poderes Especiales
        armedPowerType: null,
        powerCooldowns: { wasps: 0, fire: 0, ambush: 0 },
        hazardZones: [],
        roadAllies: [],

        towers: [],
        enemies: [],
        projectiles: [],
        particles: [],
        floatingTexts: [],
        spawnQueue: [],
        spawnTimer: 0,
        shownAlerts: {},

        lastTimestamp: 0,
        pulseTime: 0
      };

      /* =====================================================================
         3. REFERENCIAS DOM
         ===================================================================== */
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
      const toastBanner = document.getElementById("toast-banner");

      const cellActionMenu = document.getElementById("cell-action-menu");
      const cellMenuTitle = document.getElementById("cell-menu-title");
      const cellMenuOptions = document.getElementById("cell-menu-options");

      const dockBuildGroup = document.getElementById("dock-build-group");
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

      const upgradePanel = document.getElementById("upgrade-panel");
      const selectedTowerTitle = document.getElementById("selected-tower-title");
      const selectedTowerStats = document.getElementById("selected-tower-stats");
      const btnUpgradeTower = document.getElementById("btn-upgrade-tower");
      const btnMoveTower = document.getElementById("btn-move-tower");
      const btnSellTower = document.getElementById("btn-sell-tower");
      const btnCloseUpgrade = document.getElementById("btn-close-upgrade");
      const manageButtons = [btnUpgradeTower, btnMoveTower, btnSellTower, btnCloseUpgrade];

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
      const totemPicker = document.getElementById("totem-picker");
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
            state.movingTower = null;
            state.selectedTower = null;
            updateDockUI();
          } else {
            showToast("Usa el botón 'Inicio' arriba si deseas salir de la misión");
          }
        }
      }

      /* =====================================================================
         5. SOPORTE PWA MÓVIL (SOLO EN CELULARES, NUNCA MOLESTA EN TV)
         ===================================================================== */
      const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");

      function setupMobilePWA() {
        if (!isMobileDevice) return;
        btnInstallStart.classList.remove("hidden");

        window.addEventListener("beforeinstallprompt", (e) => {
          e.preventDefault();
          deferredInstallPrompt = e;
        });
      }

      function openInstallModal() {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        if (isIOS) {
          installInstructions.innerHTML =
            "En Safari, pulsa el botón <strong>Compartir (□↑)</strong> abajo y elige <strong>«Agregar a pantalla de inicio»</strong>.";
          btnTriggerInstall.classList.add("hidden");
        } else if (deferredInstallPrompt) {
          installInstructions.innerHTML =
            "Pulsa <strong>«Instalar Ahora»</strong> para guardar el juego como aplicación en tu celular.";
          btnTriggerInstall.classList.remove("hidden");
        } else {
          installInstructions.innerHTML =
            "Abre el menú de tu navegador móvil (<strong>⋮</strong>) y toca <strong>«Instalar aplicación»</strong> o <strong>«Agregar a pantalla principal»</strong>.";
          btnTriggerInstall.classList.add("hidden");
        }
        openModal(installModal);
      }

      btnInstallStart.addEventListener("click", openInstallModal);
      btnCloseInstall.addEventListener("click", () => closeModal(installModal));
      btnTriggerInstall.addEventListener("click", async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        closeModal(installModal);
      });

      /* =====================================================================
         6. EXPORTADOR DE CARPETA COMPLETA SEPARADA (.ZIP) EN AJUSTES
         ===================================================================== */
      function crc32Bytes(buf) {
        let crc = -1;
        for (let i = 0; i < buf.length; i++) {
          crc ^= buf[i];
          for (let j = 0; j < 8; j++) {
            crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
          }
        }
        return (crc ^ -1) >>> 0;
      }

      function buildZipBlob(entries) {
        const enc = new TextEncoder();
        const fileRecords = [];
        const centralRecords = [];
        let offset = 0;

        for (const entry of entries) {
          const nameBytes = enc.encode(entry.path);
          const dataBytes = typeof entry.data === "string" ? enc.encode(entry.data) : entry.data;
          const crc = crc32Bytes(dataBytes);

          const localHeader = new Uint8Array(30 + nameBytes.length);
          const lv = new DataView(localHeader.buffer);
          lv.setUint32(0, 0x04034b50, true);
          lv.setUint16(4, 20, true);
          lv.setUint16(6, 0, true);
          lv.setUint16(8, 0, true);
          lv.setUint16(10, 0, true);
          lv.setUint16(12, 0, true);
          lv.setUint32(14, crc, true);
          lv.setUint32(18, dataBytes.length, true);
          lv.setUint32(22, dataBytes.length, true);
          lv.setUint16(26, nameBytes.length, true);
          lv.setUint16(28, 0, true);
          localHeader.set(nameBytes, 30);

          fileRecords.push(localHeader, dataBytes);

          const centralHeader = new Uint8Array(46 + nameBytes.length);
          const cv = new DataView(centralHeader.buffer);
          cv.setUint32(0, 0x02014b50, true);
          cv.setUint16(4, 20, true);
          cv.setUint16(6, 20, true);
          cv.setUint16(8, 0, true);
          cv.setUint16(10, 0, true);
          cv.setUint16(12, 0, true);
          cv.setUint16(14, 0, true);
          cv.setUint32(16, crc, true);
          cv.setUint32(20, dataBytes.length, true);
          cv.setUint32(24, dataBytes.length, true);
          cv.setUint16(28, nameBytes.length, true);
          cv.setUint16(30, 0, true);
          cv.setUint16(32, 0, true);
          cv.setUint16(34, 0, true);
          cv.setUint16(36, 0, true);
          cv.setUint32(38, 0, true);
          cv.setUint32(42, offset, true);
          centralHeader.set(nameBytes, 46);

          centralRecords.push(centralHeader);
          offset += localHeader.length + dataBytes.length;
        }

        // Registro de fin de directorio central (EOCD) y cierre de buildZipBlob
        let centralSize = 0;
        for (const cr of centralRecords) centralSize += cr.length;

        const eocd = new Uint8Array(22);
        const ev = new DataView(eocd.buffer);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(4, 0, true);
        ev.setUint16(6, 0, true);
        ev.setUint16(8, entries.length, true);
        ev.setUint16(10, entries.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, offset, true);
        ev.setUint16(20, 0, true);

        return new Blob([...fileRecords, ...centralRecords, eocd], { type: "application/zip" });
      }

      // Conversión y renderizado de íconos y sprites PNG para la carpeta ZIP
      function dataURLToUint8Array(dataURL) {
        const base64 = dataURL.split(",")[1] || "";
        const binStr = atob(base64);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) {
          bytes[i] = binStr.charCodeAt(i);
        }
        return bytes;
      }

      function renderIconDataURL(size) {
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const g = c.getContext("2d");
        const grad = g.createLinearGradient(0, 0, size, size);
        grad.addColorStop(0, "#4b7a44");
        grad.addColorStop(1, "#1e351c");
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);

        g.strokeStyle = "#f5b82e";
        g.lineWidth = Math.max(4, size * 0.04);
        g.strokeRect(size * 0.06, size * 0.06, size * 0.88, size * 0.88);

        g.fillStyle = "#d9a45b";
        g.strokeStyle = "#2c1e12";
        g.lineWidth = Math.max(2, size * 0.025);
        g.beginPath();
        g.moveTo(size * 0.14, size * 0.8);
        g.lineTo(size * 0.32, size * 0.35);
        g.lineTo(size * 0.48, size * 0.5);
        g.lineTo(size * 0.65, size * 0.25);
        g.lineTo(size * 0.86, size * 0.8);
        g.closePath();
        g.fill();
        g.stroke();

        g.strokeStyle = "#ffd95a";
        g.lineWidth = Math.max(3, size * 0.035);
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(size * 0.24, size * 0.24);
        g.lineTo(size * 0.76, size * 0.76);
        g.moveTo(size * 0.76, size * 0.24);
        g.lineTo(size * 0.24, size * 0.76);
        g.stroke();

        return c.toDataURL("image/png");
      }

      function renderSpritePngBytes(kind, rank = 1) {
        const c = document.createElement("canvas");
        c.width = 128;
        c.height = 128;
        const g = c.getContext("2d");
        drawCartoonSprite(g, kind, 64, 74, 102, { rank });
        return dataURLToUint8Array(c.toDataURL("image/png"));
      }

      function extractModuleCode(fullScript, name) {
        const startTag = `/* === START MODULE: ${name} === */`;
        const endTag = `/* === END MODULE: ${name} === */`;
        const startIdx = fullScript.indexOf(startTag);
        const endIdx = fullScript.indexOf(endTag);
        if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) return "";
        return fullScript.slice(startIdx, endIdx + endTag.length).trim();
      }

      function exportProjectAsZip() {
        const styleEl = document.querySelector("style");
        const cssText = styleEl ? styleEl.textContent.trim() : "";
        const scriptEls = Array.from(document.querySelectorAll("script"));
        const fullScript = scriptEls.map(s => s.textContent).join("\n");

        const audioJs = extractModuleCode(fullScript, "AUDIO");
        const dataJs = extractModuleCode(fullScript, "DATA");
        const spritesJs = extractModuleCode(fullScript, "SPRITES");
        const gameJs = extractModuleCode(fullScript, "GAME");

        const docClone = document.documentElement.cloneNode(true);

        // Restablecer el estado visual inicial limpio en el HTML exportado
        const cloneBody = docClone.querySelector("body");
        if (cloneBody) cloneBody.className = "";

        const cloneStart = docClone.querySelector("#start-screen");
        if (cloneStart) cloneStart.classList.remove("hidden");

        const cloneGame = docClone.querySelector("#game-screen");
        if (cloneGame) cloneGame.classList.add("hidden");

        [
          "#story-modal",
          "#codex-modal",
          "#village-modal",
          "#profiles-modal",
          "#settings-modal",
          "#install-modal",
          "#end-modal",
          "#cell-action-menu",
          "#wave-countdown-banner"
        ].forEach((sel) => {
          const el = docClone.querySelector(sel);
          if (el) el.classList.add("hidden");
        });

        docClone.querySelectorAll(".nav-focus").forEach((el) => el.classList.remove("nav-focus"));

        ["#scenario-list", "#osk-grid", "#codex-grid", "#village-grid", "#profiles-list"].forEach((sel) => {
          const el = docClone.querySelector(sel);
          if (el) el.innerHTML = "";
        });

        const cloneStyle = docClone.querySelector("style");
        if (cloneStyle) {
          const link = document.createElement("link");
          link.rel = "stylesheet";
          link.href = "css/styles.css";
          cloneStyle.replaceWith(link);
        }

        const cloneScripts = Array.from(docClone.querySelectorAll("script"));
        let replacedScripts = false;
        cloneScripts.forEach((s) => {
          if (!replacedScripts && s.textContent.includes("/* === START MODULE:")) {
            replacedScripts = true;
            const replacement = ["js/audio.js", "js/data.js", "js/sprites.js", "js/game.js"].map((src) => {
              const sc = document.createElement("script");
              sc.src = src;
              return sc;
            });
            s.replaceWith(...replacement);
          } else {
            s.remove();
          }
        });

        const zipEntries = [
          { path: "index.html", data: "<!DOCTYPE html>\n" + docClone.outerHTML },
          { path: "css/styles.css", data: cssText },
          { path: "js/audio.js", data: audioJs },
          { path: "js/data.js", data: dataJs },
          { path: "js/sprites.js", data: spritesJs },
          { path: "js/game.js", data: gameJs },
          { path: ".nojekyll", data: "" },
          { path: "assets/icon-192.png", data: dataURLToUint8Array(renderIconDataURL(192)) },
          { path: "assets/icon-512.png", data: dataURLToUint8Array(renderIconDataURL(512)) },
          { path: "assets/sprites/guerrero-lenca.png", data: renderSpritePngBytes("warrior", 1) },
          { path: "assets/sprites/arquero-cerquin.png", data: renderSpritePngBytes("warrior", 2) },
          { path: "assets/sprites/capitan-aliado.png", data: renderSpritePngBytes("warrior", 3) },
          { path: "assets/sprites/sembrador-cacao.png", data: renderSpritePngBytes("planter", 1) },
          { path: "assets/sprites/sabia-niebla.png", data: renderSpritePngBytes("mist", 1) },
          { path: "assets/sprites/rueda-flechas.png", data: renderSpritePngBytes("wheel", 1) },
          { path: "assets/sprites/lanzarrocas.png", data: renderSpritePngBytes("catapult", 1) },
          { path: "assets/sprites/lempira.png", data: renderSpritePngBytes("lempira", 1) },
          { path: "assets/sprites/atalaya-vigia.png", data: renderSpritePngBytes("tower", 1) },
          { path: "assets/sprites/tropa-pie.png", data: renderSpritePngBytes("footman", 1) },
          { path: "assets/sprites/soldado-caballo.png", data: renderSpritePngBytes("cavalry", 1) },
          { path: "assets/sprites/arcabucero.png", data: renderSpritePngBytes("arquebusier", 1) },
          { path: "assets/sprites/emisario.png", data: renderSpritePngBytes("emissary", 1) },
          { path: "assets/sprites/alonso-de-caceres.png", data: renderSpritePngBytes("caceres", 1) }
        ];

        const blob = buildZipBlob(zipEntries);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "guardianes-de-cerquin-proyecto.zip";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        showToast("📦 Carpeta ZIP descargada con archivos separados");
      }

      /* =====================================================================
         7. PANTALLA DE INICIO, PERFILES Y ALDEA LENCA
         ===================================================================== */
      function renderProfileUI() {
        const prof = getActiveProfile();
        profileTotemDisplay.textContent = prof.totem;
        profileNameDisplay.textContent = prof.name;
        profileGoldDisplay.textContent = prof.goldCacao;
        villageGoldCacao.textContent = prof.goldCacao;
      }

      function renderScenarioCards() {
        const prof = getActiveProfile();
        scenarioListEl.innerHTML = "";

        SCENARIOS.forEach((sc) => {
          const unlocked = sc.id <= prof.unlockedScenario;
          const starsEarned = prof.stars[sc.id] || 0;
          const card = document.createElement("button");
          card.type = "button";
          card.dataset.nav = "start";
          card.className = `level-card ${unlocked ? "unlocked" : "locked"} ${state.selectedScenarioId === sc.id ? "selected-stage" : ""}`;

          const rightBadge = unlocked
            ? `<span class="badge-unlocked">${sc.isEndless ? `Récord: Ol. ${prof.endlessRecord}` : "⭐".repeat(starsEarned) || "Listo"}</span>`
            : `<span class="badge-locked">Bloqueado</span>`;

          card.innerHTML = `
            <div class="level-info">
              <strong>${sc.title}</strong>
              <span>${sc.subtitle}</span>
            </div>
            ${rightBadge}
          `;

          card.addEventListener("click", () => {
            if (!unlocked) {
              audio.playSFX("damage");
              return;
            }
            audio.playSFX("cursor");
            state.selectedScenarioId = sc.id;
            renderScenarioCards();
          });

          scenarioListEl.appendChild(card);
        });
      }

      function openProfilesModal() {
        renderProfilesList();
        buildOnScreenKeyboard();
        openModal(profilesModal);
      }

      function renderProfilesList() {
        const active = getActiveProfile();
        profilesList.innerHTML = "";

        profileStore.profiles.forEach((prof) => {
          const row = document.createElement("div");
          row.className = `profile-row ${prof.id === active.id ? "active-prof" : ""}`;

          const info = document.createElement("div");
          info.innerHTML = `
            <strong style="font-size:1.05rem;">${prof.totem} ${prof.name}</strong>
            <div style="font-size:0.84rem; color:var(--ink-muted); font-weight:700;">
              Misión ${Math.min(prof.unlockedScenario + 1, 7)}/7 • Cacao Dorado: ✨ ${prof.goldCacao}
            </div>
          `;

          const actions = document.createElement("div");
          actions.style.display = "flex";
          actions.style.gap = "6px";

          const btnUse = document.createElement("button");
          btnUse.type = "button";
          btnUse.className = "btn-hud";
          btnUse.dataset.nav = "modal-profiles";
          btnUse.textContent = prof.id === active.id ? "✓ Activo" : "Elegir";
          btnUse.addEventListener("click", () => {
            profileStore.activeId = prof.id;
            saveProfilesStore();
            renderProfileUI();
            renderScenarioCards();
            renderProfilesList();
            audio.playSFX("build");
          });
          actions.appendChild(btnUse);

          if (profileStore.profiles.length > 1) {
            const btnDel = document.createElement("button");
            btnDel.type = "button";
            btnDel.className = "btn-hud secondary";
            btnDel.dataset.nav = "modal-profiles";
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
        if (oskGrid.children.length > 0) return;
        const keys = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ←".split("");
        keys.forEach((ch) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "osk-key";
          btn.dataset.nav = "modal-profiles";
          btn.textContent = ch;
          btn.addEventListener("click", () => {
            audio.playSFX("cursor");
            if (ch === "←") {
              newProfileNameInput.value = newProfileNameInput.value.slice(0, -1);
            } else if (newProfileNameInput.value.length < 14) {
              newProfileNameInput.value += ch;
            }
          });
          oskGrid.appendChild(btn);
        });
      }

      function openVillageModal() {
        const prof = getActiveProfile();
        villageGoldCacao.textContent = prof.goldCacao;
        villageGrid.innerHTML = "";

        VILLAGE_UPGRADES.forEach((upg) => {
          const lvl = prof.upgrades[upg.id] || 0;
          const isMax = lvl >= upg.maxLevel;
          const cost = upg.costPerLevel * (lvl + 1);

          const card = document.createElement("div");
          card.className = "codex-item";
          card.style.flexDirection = "column";
          card.style.alignItems = "stretch";

          card.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong>${upg.name}</strong>
              <span class="cost-tag">Nivel ${lvl}/${upg.maxLevel}</span>
            </div>
            <p>${upg.desc}</p>
          `;

          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn-hud";
          btn.dataset.nav = "modal-village";
          btn.textContent = isMax ? "★ Nivel Máximo" : `Mejorar (✨ ${cost})`;
          btn.addEventListener("click", () => {
            if (isMax) return;
            if (prof.goldCacao < cost) {
              audio.playSFX("damage");
              return;
            }
            prof.goldCacao -= cost;
            prof.upgrades[upg.id] = lvl + 1;
            saveProfilesStore();
            renderProfileUI();
            openVillageModal();
            audio.playSFX("upgrade");
          });

          card.appendChild(btn);
          villageGrid.appendChild(card);
        });

        openModal(villageModal);
      }

      /* =====================================================================
         8. GENERACIÓN DE ESCENARIO REALISTA Y RUTAS CON TÚNELES
         ===================================================================== */
      function buildScenarioMap(scenarioId) {
        const sc = SCENARIOS[scenarioId];
        state.cols = sc.cols;
        state.rows = sc.rows;
        state.paths = sc.paths;
        state.tunnels = sc.tunnels || [];

        const grid = Array.from({ length: state.rows }, () => Array(state.cols).fill(0));

        // Trazar todos los caminos (saltando los tramos subterráneos de túnel)
        for (const path of state.paths) {
          for (let i = 0; i < path.length - 1; i++) {
            const a = path[i];
            const b = path[i + 1];
            if (a.tunnelTo) continue;
            const stepC = Math.sign(b.c - a.c);
            const stepR = Math.sign(b.r - a.r);
            let c = a.c;
            let r = a.r;
            while (true) {
              grid[r][c] = 1;
              if (c === b.c && r === b.r) break;
              c += stepC;
              r += stepR;
            }
          }
          const last = path[path.length - 1];
          grid[last.r][last.c] = 2;
        }

        state.grid = grid;

        // Generar elementos naturales (pinos, rocas, flores y riachuelo)
        state.sceneryProps = [];
        for (let r = 0; r < state.rows; r++) {
          for (let c = 0; c < state.cols; c++) {
            if (grid[r][c] !== 0) continue;
            const hash = (r * 31 + c * 17 + scenarioId * 13) % 11;
            if (hash === 0 || hash === 1) {
              state.sceneryProps.push({
                c,
                r,
                kind: hash === 0 ? "pine" : "rock",
                ox: ((c * 13) % 4) * 0.12 + 0.18,
                oy: ((r * 19) % 4) * 0.12 + 0.18
              });
            } else if (hash === 4 || hash === 7) {
              state.sceneryProps.push({
                c,
                r,
                kind: "wildflower",
                ox: ((c * 23) % 5) * 0.1 + 0.2,
                oy: ((r * 29) % 5) * 0.1 + 0.2
              });
            }
          }
        }
      }

      function startScenario(scenarioId) {
        const prof = getActiveProfile();
        const sc = SCENARIOS[scenarioId];
        state.selectedScenarioId = scenarioId;
        buildScenarioMap(scenarioId);

        const diffMult = DIFFICULTY_MULT[state.difficulty] || 1.08;
        state.waves = buildWavesForScenario(scenarioId, diffMult);

        state.lives = sc.startLives + (prof.upgrades.stoneWall || 0) * 2;
        state.cacao = sc.startCacao + (prof.upgrades.cacaoReserve || 0) * 25;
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

        triggerStoryAlert(
          "maiden",
          "La Doncella de la Sierra",
          `¡Lempira! Estamos en ${sc.shortName}. Coloca Guerreros Lencas (15 🌰) y Sembradores de Cacao (40 🌰) antes de que llegue la primera oleada.`
        );
      }

      function returnToMenu() {
        state.screen = "start";
        state.waveActive = false;
        closeAllModals();
        closeCellMenu();
        gameScreen.classList.add("hidden");
        startScreen.classList.remove("hidden");
        renderProfileUI();
        renderScenarioCards();
      }

      /* =====================================================================
         9. REDIMENSIONADO PERFECTO SIN SCROLL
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
         10. AVISOS GRANDES CON BOTÓN "OK" (LA DONCELLA Y LA SABIA)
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
         11. HUD, BARRA INFERIOR Y MENÚ DE CASILLA (RUEDA DIRECCIONES + OK)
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
          btn.classList.toggle("nav-focus", state.navZone === "dock" && !state.selectedTower && state.dockFocusIdx === idx);
        });

        powerButtons.forEach((btn, pIdx) => {
          const pKey = btn.dataset.power;
          const spec = POWER_SPECS[pKey];
          const cd = state.powerCooldowns[pKey] || 0;
          const dockIdx = buildButtons.length + pIdx;

          btn.classList.toggle("selected", state.armedPowerType === pKey);
          btn.classList.toggle("on-cooldown", cd > 0 || state.cacao < spec.cost);
          btn.classList.toggle("nav-focus", state.navZone === "dock" && !state.selectedTower && state.dockFocusIdx === dockIdx);

          const textEl = document.getElementById(`cd-text-${pKey}`);
          const barEl = document.getElementById(`cd-bar-${pKey}`);
          if (textEl) textEl.textContent = cd > 0 ? `${Math.ceil(cd)}s` : (spec.cost > 0 ? `${spec.cost} 🌰` : "Listo");
          if (barEl) {
            const pct = cd > 0 ? Math.max(0, Math.min(100, ((spec.cooldown - cd) / spec.cooldown) * 100)) : 100;
            barEl.style.width = `${pct}%`;
          }
        });

        if (state.selectedTower) {
          const t = state.selectedTower;
          const rSpec = getTowerRankSpec(t);
          dockBuildGroup.classList.add("hidden");
          upgradePanel.classList.remove("hidden");

          selectedTowerTitle.textContent = `${t.displayName} (Rango ${t.rank})`;
          if (rSpec.upgradeCost) {
            const nextSpec = UNIT_SPECS[t.type].ranks[t.rank];
            selectedTowerStats.textContent = `Siguiente: ${nextSpec.title} • Vida ${t.hp}/${t.maxHp}`;
            btnUpgradeTower.textContent = `⬆ Mejorar (${rSpec.upgradeCost} 🌰)`;
            btnUpgradeTower.classList.toggle("disabled", state.cacao < rSpec.upgradeCost);
          } else {
            selectedTowerStats.textContent = `Rango Máximo • Vida ${t.hp}/${t.maxHp}`;
            btnUpgradeTower.textContent = "★ Rango Máximo";
            btnUpgradeTower.classList.add("disabled");
          }

          const refund = Math.max(10, Math.round(t.totalInvested * 0.65));
          btnSellTower.textContent = `✕ Quitar (+${refund} 🌰)`;

          manageButtons.forEach((btn, idx) => {
            btn.classList.toggle("nav-focus", state.navZone === "dock" && state.dockFocusIdx === idx);
          });
        } else {
          dockBuildGroup.classList.remove("hidden");
          upgradePanel.classList.add("hidden");
        }
      }

      function getTowerAt(c, r) {
        return state.towers.find(t => t.c === c && t.r === r) || null;
      }

      /* Menú flotante sobre la casilla (ideal para Bluetooth Rueda Direcciones + OK) */
      function openCellMenu(c, r) {
        const existing = getTowerAt(c, r);
        const cellType = state.grid[r][c];
        cellMenuOptions.innerHTML = "";
        state.cellMenuFocusIdx = 0;

        if (existing) {
          const rSpec = getTowerRankSpec(existing);
          cellMenuTitle.textContent = `${existing.displayName} (Rango ${existing.rank})`;

          if (rSpec.upgradeCost) {
            addCellMenuOption(`⬆ Mejorar Rango ${existing.rank + 1}`, `${rSpec.upgradeCost} 🌰`, false, () => {
              state.selectedTower = existing;
              upgradeSelectedTower();
              closeCellMenu();
            });
          }
          addCellMenuOption("⇄ Mover de lugar", "Gratis", false, () => {
            state.movingTower = existing;
            state.selectedTower = null;
            closeCellMenu();
            showToast("Elige otra zona verde y pulsa OK");
          });
          const refund = Math.max(10, Math.round(existing.totalInvested * 0.65));
          addCellMenuOption("✕ Retirar defensor", `+${refund} 🌰`, false, () => {
            state.selectedTower = existing;
            sellSelectedTower();
            closeCellMenu();
          });
          addCellMenuOption("Cerrar", "", true, () => closeCellMenu());
        } else if (cellType === 0) {
          cellMenuTitle.textContent = `Desplegar Aliado (${state.cacao} 🌰)`;

          addCellMenuOption("Guerrero Lenca", "15 🌰", false, () => {
            placeTowerAt(c, r, "warrior");
            closeCellMenu();
          }, "warrior");

          addCellMenuOption("Sembrador Cacao", "40 🌰", false, () => {
            placeTowerAt(c, r, "planter");
            closeCellMenu();
          }, "planter");

          addCellMenuOption("Sabia de la Niebla", "65 🌰", false, () => {
            placeTowerAt(c, r, "mist");
            closeCellMenu();
          }, "mist");

          addCellMenuOption("Rueda de Flechas", "75 🌰", false, () => {
            placeTowerAt(c, r, "wheel");
            closeCellMenu();
          }, "wheel");

          addCellMenuOption("Lanzarrocas", "85 🌰", false, () => {
            placeTowerAt(c, r, "catapult");
            closeCellMenu();
          }, "catapult");

          addCellMenuOption("Lempira", "90 🌰", false, () => {
            placeTowerAt(c, r, "lempira");
            closeCellMenu();
          }, "lempira");

          addCellMenuOption("Atalaya (2× Caballos)", "100 🌰", false, () => {
            placeTowerAt(c, r, "tower");
            closeCellMenu();
          }, "tower");

          addCellMenuOption("✕ Cancelar", "", true, () => closeCellMenu());
        } else {
          return;
        }

        cellActionMenu.classList.remove("hidden");
        positionCellMenu(c, r);
        updateCellMenuFocus();
      }

      function addCellMenuOption(label, rightText, isCancel, onClick, previewUnit = null) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `cell-menu-btn ${isCancel ? "cancel" : ""}`;
        if (previewUnit) btn.dataset.previewUnit = previewUnit;
        btn.innerHTML = rightText
          ? `<span>${label}</span><strong style="color:#8f4908;">${rightText}</strong>`
          : `<span>${label}</span>`;
        btn.addEventListener("click", onClick);
        cellMenuOptions.appendChild(btn);
      }

      function positionCellMenu(c, r) {
        const cRect = canvas.getBoundingClientRect();
        const wRect = canvasWrapper.getBoundingClientRect();
        const tileX = (cRect.left - wRect.left) + (c + 0.5) * cellSize;
        const tileY = (cRect.top - wRect.top) + (r + 0.5) * cellSize;

        const menuW = cellActionMenu.offsetWidth || 240;
        const menuH = cellActionMenu.offsetHeight || 220;

        let left = tileX - menuW / 2;
        let top = tileY - menuH - 12;
        if (top < 8) top = tileY + 18;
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
          if (state.grid[r][c] === 0 && !getTowerAt(c, r)) {
            state.movingTower.c = c;
            state.movingTower.r = r;
            const rankSpec = getTowerRankSpec(state.movingTower);
            state.recentPlacedRing = { c, r, range: rankSpec.range, timer: 2.0 };
            audio.playSFX("build");
            spawnRingParticles(c + 0.5, r + 0.5, "#7be86b", 12);
            showToast(`${state.movingTower.displayName} trasladado`);
            state.movingTower = null;
            updateDockUI();
          } else {
            showToast("Elige una zona verde libre para moverlo");
          }
          return;
        }

        const existing = getTowerAt(c, r);
        if (existing) {
          state.armedUnitType = null;
          state.selectedTower = existing;
          updateDockUI();
          if (openMenuIfEmpty) openCellMenu(c, r);
          return;
        }

        if (state.armedUnitType) {
          if (placeTowerAt(c, r, state.armedUnitType)) {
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
         12. MOTOR DE OLEADAS AUTOMÁTICAS, TÚNELES Y COMBATE
         ===================================================================== */
      function beginWave(waveIdx) {
        const sc = SCENARIOS[state.selectedScenarioId];
        const diffMult = DIFFICULTY_MULT[state.difficulty] || 1.08;

        if (sc.isEndless && waveIdx >= state.waves.length) {
          state.waves.push(generateSingleWave(state.selectedScenarioId, waveIdx, diffMult));
        }

        const groups = state.waves[waveIdx];
        const queue = [];
        let pathCounter = 0;

        for (const grp of groups) {
          for (let i = 0; i < grp.count; i++) {
            const pathIdx = pathCounter % state.paths.length;
            pathCounter++;
            queue.push({
              type: grp.type,
              hp: grp.hp,
              maxHp: grp.hp,
              speed: grp.speed,
              reward: grp.reward,
              delay: grp.interval,
              pathIdx
            });
          }
        }

        state.spawnQueue = queue;
        state.spawnTimer = 0.25;
        state.waveActive = true;
        updateHUD();

        const wNum = waveIdx + 1;
        if (wNum === 2 && !state.shownAlerts.w2) {
          state.shownAlerts.w2 = true;
          triggerStoryAlert(
            "maiden",
            "La Doncella de la Sierra",
            "¡Lempira, vienen soldados a caballo por los senderos! Construye Atalayas de Vigía (2× daño), Sabias de Niebla o lanza Avispas (Q)."
          );
        } else if (wNum === 3 && !state.shownAlerts.w3) {
          state.shownAlerts.w3 = true;
          triggerStoryAlert(
            "wisewoman",
            "La Sabia de Celaque",
            "¡Ten cuidado, Lempira! Vienen arcabuceros y emisarios. Sube de rango a tus guerreros hasta Capitanes (Colohel, Agaltel, Copán Galel o Cicumba)."
          );
        }
      }

      function spawnEnemy(spec) {
        const path = state.paths[spec.pathIdx] || state.paths[0];
        const start = path[0];
        state.enemies.push({
          type: spec.type,
          pathIdx: spec.pathIdx,
          waypointIndex: 1,
          x: start.c + 0.5,
          y: start.r + 0.5,
          hp: spec.hp,
          maxHp: spec.maxHp,
          speed: spec.speed,
          reward: spec.reward,
          walkPhase: Math.random() * Math.PI * 2,
          hitFlash: 0,
          attackCooldown: 1.2,
          slowTimer: 0,
          slowMult: 1,
          spookTimer: 0,
          blockedTimer: 0
        });
      }

      function spawnRingParticles(gx, gy, color, count) {
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
          const spd = 1.1 + Math.random() * 2.0;
          state.particles.push({
            x: gx,
            y: gy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.45 + Math.random() * 0.2,
            maxLife: 0.65,
            size: 3 + Math.random() * 2.5,
            color
          });
        }
      }

      function addFloatingText(gx, gy, text, color) {
        state.floatingTexts.push({ x: gx, y: gy, text, color, life: 0.95 });
      }

      function updateSimulation(dt) {
        if (state.screen !== "game" || state.gameOver) return;
        state.pulseTime += dt;

        if (state.paused) return;

        // Cuenta regresiva automática de 3 segundos entre oleadas
        if (!state.waveActive) {
          state.waveCountdown -= dt;
          if (state.waveCountdown > 0) {
            waveCountdownBanner.classList.remove("hidden");
            waveCdTitle.textContent = `⚔️ Oleada ${state.waveIndex + 1} en camino...`;
            waveCdNum.textContent = Math.max(1, Math.ceil(state.waveCountdown));
          } else {
            waveCountdownBanner.classList.add("hidden");
            beginWave(state.waveIndex);
          }
          return;
        } else {
          waveCountdownBanner.classList.add("hidden");
        }

        const simDt = dt * state.gameSpeed;

        // Actualizar recargas de Poderes Especiales
        let cdChanged = false;
        for (const pKey of Object.keys(state.powerCooldowns)) {
          if (state.powerCooldowns[pKey] > 0) {
            state.powerCooldowns[pKey] = Math.max(0, state.powerCooldowns[pKey] - simDt);
            cdChanged = true;
          }
        }
        if (cdChanged) updateDockUI();

        // Actualizar zonas de Avispas y Fuego Ocote
        for (let i = state.hazardZones.length - 1; i >= 0; i--) {
          const hz = state.hazardZones[i];
          hz.timer -= simDt;
          if (hz.timer <= 0) {
            state.hazardZones.splice(i, 1);
            continue;
          }
          for (const e of state.enemies) {
            if (Math.hypot(e.x - hz.x, e.y - hz.y) <= hz.radius) {
              if (hz.kind === "wasps") {
                e.hp -= 14 * simDt;
                e.slowTimer = 0.35;
                e.slowMult = 0.55;
                if (ENEMY_SPECS[e.type].isCavalry) {
                  e.spookTimer = 0.35;
                }
              } else if (hz.kind === "fire") {
                e.hp -= 28 * simDt;
              }
            }
          }
        }

        // Actualizar Guerreros de Emboscada en el camino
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
              e.blockedTimer = 0.25;
              if (ally.attackCooldown <= 0) {
                ally.attackCooldown = 0.75;
                e.hp -= ally.damage;
                e.hitFlash = 0.6;
                ally.hp -= 9;
                audio.playSFX("spear");
                spawnRingParticles(e.x, e.y, "#ffd95a", 4);
              }
              break;
            }
          }
        }

        if (state.recentPlacedRing) {
          state.recentPlacedRing.timer -= dt;
          if (state.recentPlacedRing.timer <= 0) state.recentPlacedRing = null;
        }

        // Aparición de enemigos
        if (state.spawnQueue.length > 0) {
          state.spawnTimer -= simDt;
          if (state.spawnTimer <= 0) {
            const next = state.spawnQueue.shift();
            spawnEnemy(next);
            state.spawnTimer = next.delay;
          }
        }

        // Movimiento de enemigos por sus respectivos caminos y túneles
        for (let i = state.enemies.length - 1; i >= 0; i--) {
          const e = state.enemies[i];
          const eSpec = ENEMY_SPECS[e.type];
          const path = state.paths[e.pathIdx] || state.paths[0];

          if (e.hp <= 0) {
            state.enemies.splice(i, 1);
            state.cacao += e.reward;
            audio.playSFX("cacao");
            flashStat(pillCacao, "flash-cacao");
            spawnRingParticles(e.x, e.y, "#ffd95a", 12);
            addFloatingText(e.x, e.y - 0.25, `+${e.reward} 🌰`, "#ffd95a");
            updateHUD();
            updateDockUI();
            continue;
          }

          if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - simDt);
          if (e.spookTimer > 0) e.spookTimer = Math.max(0, e.spookTimer - simDt);
          if (e.blockedTimer > 0) e.blockedTimer = Math.max(0, e.blockedTimer - simDt);

          e.walkPhase += simDt * (eSpec.isCavalry ? 12 : 8);
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - simDt * 4);

          if (e.type === "arquebusier") {
            e.attackCooldown -= simDt;
            if (e.attackCooldown <= 0) {
              let nearTower = null;
              let minD = eSpec.attackRange;
              for (const t of state.towers) {
                const d = Math.hypot(t.c + 0.5 - e.x, t.r + 0.5 - e.y);
                if (d <= minD) {
                  minD = d;
                  nearTower = t;
                }
              }
              if (nearTower) {
                e.attackCooldown = eSpec.attackCooldown;
                nearTower.hp -= eSpec.attackDamage;
                spawnRingParticles(e.x, e.y, "#adb5bd", 6);
                spawnRingParticles(nearTower.c + 0.5, nearTower.r + 0.5, "#ff6b6b", 7);
                if (nearTower.hp <= 0) {
                  addFloatingText(nearTower.c + 0.5, nearTower.r + 0.2, "¡Defensor caído!", "#ff8a8a");
                  if (state.selectedTower === nearTower) state.selectedTower = null;
                  state.towers = state.towers.filter(item => item !== nearTower);
                  updateDockUI();
                }
              }
            }
          }

          if (e.type === "emissary") {
            for (const t of state.towers) {
              if (Math.hypot(t.c + 0.5 - e.x, t.r + 0.5 - e.y) <= eSpec.distractRadius) {
                t.distractTimer = 0.5;
              }
            }
          }

          const wp = path[e.waypointIndex];
          if (!wp) continue;
          const tx = wp.c + 0.5;
          const ty = wp.r + 0.5;
          const dx = tx - e.x;
          const dy = ty - e.y;
          const dist = Math.hypot(dx, dy);

          if (e.blockedTimer > 0) continue;

          const speedMult = e.slowTimer > 0 ? (e.slowMult || 0.55) : 1.0;
          const dirSign = e.spookTimer > 0 ? -0.45 : 1.0;
          const step = e.speed * speedMult * simDt;

          if (dirSign > 0 && dist <= step) {
            e.x = tx;
            e.y = ty;

            if (wp.tunnelTo) {
              spawnRingParticles(e.x, e.y, "#495057", 10);
              e.x = wp.tunnelTo.c + 0.5;
              e.y = wp.tunnelTo.r + 0.5;
              spawnRingParticles(e.x, e.y, "#ffd95a", 10);
              e.waypointIndex += 2;
            } else {
              e.waypointIndex++;
            }

            if (e.waypointIndex >= path.length) {
              state.enemies.splice(i, 1);
              const loss = e.type === "caceres" ? 3 : 1;
              state.lives = Math.max(0, state.lives - loss);
              audio.playSFX("damage");
              flashStat(pillLives, "flash-damage");
              spawnRingParticles(e.x, e.y, "#ff6b6b", 14);
              addFloatingText(e.x, e.y - 0.3, `-${loss} 🛡️`, "#ff8a8a");
              updateHUD();

              if (state.lives <= 0) {
                triggerEndGame(false);
                return;
              }
            }
          } else if (dist > 0.001) {
            e.x += (dx / dist) * step * dirSign;
            e.y += (dy / dist) * step * dirSign;
          }
        }

        // Acción de defensores (Cosecha de Cacao, Niebla, Rueda Radial, Lanzarrocas y Arqueros)
        for (const t of state.towers) {
          if (t.distractTimer > 0) t.distractTimer = Math.max(0, t.distractTimer - simDt);
          const rateFactor = t.distractTimer > 0 ? 0.55 : 1.0;
          t.cooldown -= simDt * rateFactor;

          const rSpec = getTowerRankSpec(t);
          const cx = t.c + 0.5;
          const cy = t.r + 0.5;

          // 1. Sembrador de Cacao
          if (t.type === "planter") {
            if (t.cooldown <= 0) {
              t.cooldown = rSpec.harvestInterval;
              state.cacao += rSpec.harvestAmount;
              audio.playSFX("cacao");
              flashStat(pillCacao, "flash-cacao");
              spawnRingParticles(cx, cy, "#ffd95a", 10);
              addFloatingText(cx, cy - 0.35, `+${rSpec.harvestAmount} 🌰`, "#ffd95a");
              updateHUD();
              updateDockUI();
            }
            continue;
          }

          // 2. Sabia de la Niebla de Celaque
          if (t.type === "mist") {
            let affected = false;
            for (const e of state.enemies) {
              if (Math.hypot(e.x - cx, e.y - cy) <= rSpec.range) {
                e.slowTimer = 0.4;
                e.slowMult = Math.min(e.slowMult || 1, rSpec.slowFactor);
                affected = true;
                if (t.cooldown <= 0) {
                  e.hp -= rSpec.damage;
                }
              }
            }
            if (t.cooldown <= 0) {
              t.cooldown = rSpec.fireInterval;
              if (affected) spawnRingParticles(cx, cy, "#90e0ef", 6);
            }
            continue;
          }

          // 3. Rueda de Flechas (disparo radial en 8 o 12 direcciones)
          if (t.type === "wheel") {
            t.aimAngle += simDt * 1.4;
            const hasEnemyInRange = state.enemies.some(e => Math.hypot(e.x - cx, e.y - cy) <= rSpec.range);
            if (hasEnemyInRange && t.cooldown <= 0) {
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
                  maxDist: rSpec.range * 1.15,
                  traveled: 0,
                  damage: rSpec.damage,
                  kind: rSpec.projKind,
                  angle: ang
                });
              }
            }
            continue;
          }

          // 4. Guerreros, Lanzarrocas, Lempira y Atalaya
          let target = null;
          let bestProg = -1;
          for (const e of state.enemies) {
            const d = Math.hypot(e.x - cx, e.y - cy);
            if (d <= rSpec.range) {
              const prog = e.waypointIndex * 100 - d;
              if (prog > bestProg) {
                bestProg = prog;
                target = e;
              }
            }
          }

          if (target) {
            t.aimAngle = Math.atan2(target.y - cy, target.x - cx);
            if (t.cooldown <= 0) {
              t.cooldown = rSpec.fireInterval;
              const eSpec = ENEMY_SPECS[target.type];
              const isCav = eSpec.isCavalry;
              const cavMult = (isCav && rSpec.cavalryMultiplier) ? rSpec.cavalryMultiplier : 1;
              const armorMult = rSpec.projKind === "stone" ? (eSpec.stoneArmor || 1) : 1;
              const dmg = Math.max(4, Math.round(rSpec.damage * cavMult * armorMult));

              audio.playSFX(rSpec.projKind === "spear" ? "spear" : (rSpec.projKind === "stone" || rSpec.projKind === "boulder") ? "stone" : "arrow");
              state.projectiles.push({
                x: cx,
                y: cy,
                target,
                speed: rSpec.projSpeed,
                damage: dmg,
                kind: rSpec.projKind,
                splashRadius: rSpec.splashRadius || 0,
                isBonus: cavMult > 1,
                angle: t.aimAngle
              });
            }
          }
        }

        // Proyectiles (dirigidos, área y radiales de Rueda de Flechas)
        for (let i = state.projectiles.length - 1; i >= 0; i--) {
          const p = state.projectiles[i];

          if (p.vx !== undefined) {
            const stepX = p.vx * simDt;
            const stepY = p.vy * simDt;
            p.x += stepX;
            p.y += stepY;
            p.traveled += Math.hypot(stepX, stepY);

            let hitEnemy = null;
            for (const e of state.enemies) {
              if (Math.hypot(e.x - p.x, e.y - p.y) <= 0.35) {
                hitEnemy = e;
                break;
              }
            }

            if (hitEnemy) {
              hitEnemy.hp -= p.damage;
              hitEnemy.hitFlash = 0.8;
              spawnRingParticles(hitEnemy.x, hitEnemy.y, "#ffd95a", 4);
              state.projectiles.splice(i, 1);
            } else if (p.traveled >= p.maxDist) {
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
            if (p.splashRadius > 0) {
              spawnRingParticles(target.x, target.y, "#d4a36a", 14);
              for (const e of state.enemies) {
                if (Math.hypot(e.x - target.x, e.y - target.y) <= p.splashRadius) {
                  e.hp -= p.damage;
                  e.hitFlash = 1;
                }
              }
            } else {
              target.hp -= p.damage;
              target.hitFlash = 1;
              if (p.isBonus) addFloatingText(target.x, target.y - 0.35, `¡2× ${p.damage}!`, "#7be86b");
              spawnRingParticles(target.x, target.y, p.isBonus ? "#7be86b" : "#ffd95a", 6);
            }
            state.projectiles.splice(i, 1);
          } else {
            p.x += (dx / dist) * step;
            p.y += (dy / dist) * step;
          }
        }

        // Partículas y textos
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

        // Fin de oleada -> inicia automáticamente cuenta regresiva de 3 segundos para la siguiente
        if (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) {
          state.waveActive = false;
          const sc = SCENARIOS[state.selectedScenarioId];
          const prof = getActiveProfile();

          if (sc.isEndless && state.waveIndex + 1 > prof.endlessRecord) {
            prof.endlessRecord = state.waveIndex + 1;
            saveProfilesStore();
          }

          if (!sc.isEndless && state.waveIndex + 1 >= sc.wavesCount) {
            triggerEndGame(true);
          } else {
            state.waveIndex++;
            const bonus = 30;
            state.cacao += bonus;
            state.waveCountdown = 3.2;
            updateHUD();
            updateDockUI();
            showToast(`¡Oleada superada! +${bonus} 🌰 • Siguiente en 3s`);
          }
        }
      }

      function triggerEndGame(victory) {
        state.gameOver = true;
        state.waveActive = false;
        waveCountdownBanner.classList.add("hidden");
        closeCellMenu();

        const prof = getActiveProfile();
        const sc = SCENARIOS[state.selectedScenarioId];

        if (victory) {
          audio.playSFX("victory");
          const starsCount = state.lives >= 10 ? 3 : state.lives >= 5 ? 2 : 1;
          prof.stars[sc.id] = Math.max(prof.stars[sc.id] || 0, starsCount);
          const goldEarned = 20 + starsCount * 10 + sc.id * 5;
          prof.goldCacao += goldEarned;

          if (sc.id + 1 < SCENARIOS.length && prof.unlockedScenario < sc.id + 1) {
            prof.unlockedScenario = sc.id + 1;
          }
          saveProfilesStore();

          modalBadge.textContent = "🏆";
          modalTitle.textContent = `¡Victoria en ${sc.shortName}!`;
          modalStars.textContent = "⭐".repeat(starsCount);
          modalBody.textContent = `Protegiste el Peñón con ${state.lives} escudos intactos. Ganaste ✨ ${goldEarned} Cacao Dorado para mejorar la Aldea Lenca.`;
          btnModalNext.classList.toggle("hidden", sc.id + 1 >= SCENARIOS.length);
        } else {
          audio.playSFX("damage");
          const consolationGold = Math.max(5, state.waveIndex * 3);
          prof.goldCacao += consolationGold;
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
         13. RENDERIZADO REALISTA SIN CUADRÍCULA VISIBLE
         ===================================================================== */
      function drawNaturalLandscape() {
        const s = cellSize;
        const totalW = state.cols * s;
        const totalH = state.rows * s;

        // 1. Pradera montañosa continua y suave (sin líneas de cuadrícula)
        const grassGrad = ctx.createLinearGradient(0, 0, totalW, totalH);
        grassGrad.addColorStop(0, "#649c49");
        grassGrad.addColorStop(0.5, "#578c3f");
        grassGrad.addColorStop(1, "#4a7a35");
        ctx.fillStyle = grassGrad;
        ctx.fillRect(0, 0, totalW, totalH);

        // Colinas suaves de relieve en el fondo
        ctx.fillStyle = "rgba(138, 189, 98, 0.22)";
        ctx.beginPath();
        ctx.ellipse(totalW * 0.25, totalH * 0.3, totalW * 0.28, totalH * 0.22, 0.2, 0, Math.PI * 2);
        ctx.ellipse(totalW * 0.72, totalH * 0.65, totalW * 0.3, totalH * 0.24, -0.15, 0, Math.PI * 2);
        ctx.fill();

        // 2. Riachuelo natural decorativo en escenarios abiertos
        if (state.selectedScenarioId % 2 === 0) {
          const riverX = (state.cols - 3.5) * s;
          ctx.save();
          ctx.strokeStyle = "#48cae4";
          ctx.lineWidth = s * 0.36;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(riverX, -s * 0.2);
          ctx.quadraticCurveTo(riverX + s * 0.6, totalH * 0.5, riverX - s * 0.3, totalH + s * 0.2);
          ctx.stroke();

          ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
          ctx.lineWidth = s * 0.08;
          ctx.beginPath();
          ctx.moveTo(riverX, 0);
          ctx.quadraticCurveTo(riverX + s * 0.6, totalH * 0.5, riverX - s * 0.3, totalH);
          ctx.stroke();
          ctx.restore();
        }

        // 3. Senderos continuos de tierra con bordes redondeados orgánicos
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        for (const path of state.paths) {
          // Borde exterior de tierra oscura
          ctx.strokeStyle = "#9c6f3e";
          ctx.lineWidth = s * 0.78;
          ctx.beginPath();
          for (let i = 0; i < path.length; i++) {
            const pt = path[i];
            const px = (pt.c + 0.5) * s;
            const py = (pt.r + 0.5) * s;
            if (i === 0 || path[i - 1].tunnelTo) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Centro cálido del camino
          ctx.strokeStyle = "#d9ad73";
          ctx.lineWidth = s * 0.62;
          ctx.stroke();
        }
        ctx.restore();

        // 4. Bocas de Túneles Subterráneos
        for (const tun of state.tunnels) {
          drawTunnelMouth(tun.entry.c * s, tun.entry.r * s, s, "ENTRADA");
          drawTunnelMouth(tun.exit.c * s, tun.exit.r * s, s, "SALIDA");
        }

        // 5. Pinos, rocas y flores silvestres en laderas libres
        for (const prop of state.sceneryProps) {
          if (getTowerAt(prop.c, prop.r)) continue;
          const px = (prop.c + prop.ox) * s;
          const py = (prop.r + prop.oy) * s;
          if (prop.kind === "pine") {
            ctx.fillStyle = "#5c3a21";
            ctx.fillRect(px - s * 0.03, py, s * 0.06, s * 0.14);
            ctx.fillStyle = "#2d5a27";
            ctx.beginPath();
            ctx.moveTo(px, py - s * 0.24);
            ctx.lineTo(px - s * 0.16, py + s * 0.04);
            ctx.lineTo(px + s * 0.16, py + s * 0.04);
            ctx.closePath();
            ctx.fill();
          } else if (prop.kind === "rock") {
            ctx.fillStyle = "#8d99ae";
            ctx.beginPath();
            ctx.ellipse(px, py, s * 0.12, s * 0.08, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = "#ffd95a";
            ctx.beginPath();
            ctx.arc(px, py, s * 0.04, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 6. Monumento Peñón de Cerquín en el destino final
        const mainPath = state.paths[0];
        const goal = mainPath[mainPath.length - 1];
        drawPenonMonument(goal.c * s, goal.r * s, s);
      }

      function drawTunnelMouth(x, y, s, label) {
        ctx.save();
        ctx.fillStyle = "#495057";
        ctx.strokeStyle = "#212529";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x + s * 0.5, y + s * 0.55, s * 0.38, Math.PI, 0);
        ctx.lineTo(x + s * 0.88, y + s * 0.82);
        ctx.lineTo(x + s * 0.12, y + s * 0.82);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#141619";
        ctx.beginPath();
        ctx.arc(x + s * 0.5, y + s * 0.62, s * 0.24, Math.PI, 0);
        ctx.lineTo(x + s * 0.74, y + s * 0.82);
        ctx.lineTo(x + s * 0.26, y + s * 0.82);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#ff9f1c";
        ctx.beginPath();
        ctx.arc(x + s * 0.82, y + s * 0.45, s * 0.06, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawPenonMonument(x, y, s) {
        ctx.save();
        ctx.fillStyle = "#6e6559";
        ctx.strokeStyle = "#26180d";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x + s * 0.06, y + s * 0.92);
        ctx.lineTo(x + s * 0.2, y + s * 0.28);
        ctx.lineTo(x + s * 0.45, y + s * 0.18);
        ctx.lineTo(x + s * 0.65, y + s * 0.1);
        ctx.lineTo(x + s * 0.9, y + s * 0.34);
        ctx.lineTo(x + s * 0.96, y + s * 0.92);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const wave = Math.sin(state.pulseTime * 5) * (s * 0.03);
        ctx.strokeStyle = "#26180d";
        ctx.beginPath();
        ctx.moveTo(x + s * 0.65, y + s * 0.12);
        ctx.lineTo(x + s * 0.65, y - s * 0.04);
        ctx.stroke();

        ctx.fillStyle = "#e63946";
        ctx.beginPath();
        ctx.moveTo(x + s * 0.65, y - s * 0.04);
        ctx.lineTo(x + s * 0.92, y + s * 0.03 + wave);
        ctx.lineTo(x + s * 0.65, y + s * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      function drawRangeCircle(cx, cy, radiusPx, fill, stroke) {
        ctx.save();
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      function drawTowersAndRanges() {
        const s = cellSize;

        // 1. Círculo de alcance si hay torre seleccionada
        if (state.selectedTower) {
          const rSpec = getTowerRankSpec(state.selectedTower);
          drawRangeCircle(
            (state.selectedTower.c + 0.5) * s,
            (state.selectedTower.r + 0.5) * s,
            rSpec.range * s,
            "rgba(255, 224, 71, 0.22)",
            "#ffe047"
          );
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
         14. CONTROL 100% NAVEGABLE CON FLECHAS + OK EN TODOS LOS MENÚS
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

        // 3. Navegación en Menú Flotante de Casilla
        if (!cellActionMenu.classList.contains("hidden")) {
          const items = Array.from(cellMenuOptions.querySelectorAll(".cell-menu-btn"));
          if (action === "up" || action === "left") {
            audio.playSFX("cursor");
            state.cellMenuFocusIdx = (state.cellMenuFocusIdx - 1 + items.length) % items.length;
            updateCellMenuFocus();
          } else if (action === "down" || action === "right") {
            audio.playSFX("cursor");
            state.cellMenuFocusIdx = (state.cellMenuFocusIdx + 1) % items.length;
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
            const count = state.selectedTower ? manageButtons.length : allDockButtons.length;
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
            const count = state.selectedTower ? manageButtons.length : allDockButtons.length;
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
            if (state.selectedTower) {
              manageButtons[state.dockFocusIdx].click();
            } else {
              allDockButtons[state.dockFocusIdx].click();
              state.navZone = "grid";
              updateDockUI();
            }
          } else {
            handleTileInteraction(state.cursor.c, state.cursor.r, true);
          }
        } else if (action === "back") {
          state.armedUnitType = null;
          state.armedPowerType = null;
          state.movingTower = null;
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
         15. CÓDICE, AJUSTES Y EVENTOS DE INTERFAZ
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
          state.movingTower = null;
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
          state.movingTower = null;
          closeCellMenu();
          updateDockUI();
          if (state.armedPowerType) {
            showToast(`Apunta sobre el camino para lanzar: ${spec.name}`);
          }
        });
      });

      btnUpgradeTower.addEventListener("click", upgradeSelectedTower);
      btnMoveTower.addEventListener("click", () => {
        if (!state.selectedTower) return;
        state.movingTower = state.selectedTower;
        state.selectedTower = null;
        updateDockUI();
        showToast("Elige otra zona verde libre para trasladarlo");
      });
      btnSellTower.addEventListener("click", sellSelectedTower);
      btnCloseUpgrade.addEventListener("click", () => {
        state.selectedTower = null;
        updateDockUI();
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
        if (e.pointerType === "mouse" && (state.armedUnitType || state.armedPowerType)) {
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

      /* =====================================================================
         16. ICONOS INICIALES Y BUCLE PRINCIPAL (60 FPS)
         ===================================================================== */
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
    /* === END MODULE: GAME === */