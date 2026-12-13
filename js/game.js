/* === MODULE:GAME === */
    (() => {
      "use strict";
      const {
        LencaAudioEngine,
        SCENARIOS,
        VILLAGE_UPGRADES,
        ALLIED_CAPTAINS,
        UNIT_SPECS,
        ENEMY_SPECS,
        generateSingleWave,
        buildWavesForScenario,
        CODEX_DEFENDERS,
        CODEX_ENEMIES,
        drawAppEmblem,
        drawCartoonSprite
      } = window.CerquinApp;

      const audio = new LencaAudioEngine();

      /* =====================================================================
         SISTEMA DE PERFILES / CUENTAS GUARDADOS EN LOCALSTORAGE
         ===================================================================== */
      const STORAGE_PROFILES_KEY = "cerquin_profiles_v3";
      const STORAGE_SETTINGS_KEY = "cerquin_settings_v3";

      const settings = {
        tvLargeText: false,
        musicEnabled: true,
        musicVolume: 50,
        sfxEnabled: true,
        showHints: true
      };

      let profileStore = {
        activeId: "default_1",
        profiles: [
          {
            id: "default_1",
            name: "Guerrero Lenca",
            totem: "🐆",
            goldenCacao: 40,
            unlockedScenario: 0,
            stars: [0, 0, 0, 0, 0, 0, 0],
            bestEndlessWave: 0,
            upgrades: {
              cacaoHarvest: 0,
              oakShields: 0,
              hawkFeathers: 0,
              penonWall: 0
            }
          }
        ]
      };

      function getActiveProfile() {
        return profileStore.profiles.find(p => p.id === profileStore.activeId) || profileStore.profiles[0];
      }

      function saveProfiles() {
        try {
          localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profileStore));
        } catch (_) {}
      }

      function loadAllStorage() {
        try {
          const rawS = localStorage.getItem(STORAGE_SETTINGS_KEY);
          if (rawS) Object.assign(settings, JSON.parse(rawS));
        } catch (_) {}
        try {
          const rawP = localStorage.getItem(STORAGE_PROFILES_KEY);
          if (rawP) {
            const parsed = JSON.parse(rawP);
            if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
              profileStore = parsed;
            }
          }
        } catch (_) {}
        applySettingsToUI();
      }

      function saveSettings() {
        try {
          localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
        } catch (_) {}
      }

      /* =====================================================================
         ESTADO DEL JUEGO Y DE LA INTERFAZ
         ===================================================================== */
      const state = {
        screen: "start",
        selectedScenarioIdx: 0,
        difficulty: "normal", // "easy" | "normal" | "hard"
        cols: 14,
        rows: 8,
        paths: [],
        tunnels: [],
        grid: [], // 0 = hierba libre, 1 = camino, 2 = Peñón, 3 = entrada túnel, 4 = salida túnel
        decorations: [],

        lives: 12,
        maxLives: 12,
        cacao: 120,
        waves: [],
        waveIndex: 0,
        waveActive: false,
        waveCountdown: 0, // Cuenta regresiva automática de 3 segundos
        paused: false,
        gameSpeed: 1,
        gameOver: false,

        cursor: { c: 4, r: 3 },
        navZone: "grid", // "grid" | "hud" | "dock"
        hudFocusIdx: 0,
        dockFocusIdx: 0,
        modalFocusIdx: 0,
        codexTab: "defenders",

        armedUnitType: null,
        selectedTower: null,
        movingTower: null,
        captainCounter: 0,
        recentPlacedRing: null, // { c, r, range, timer }

        towers: [],
        enemies: [],
        projectiles: [],
        particles: [],
        floatingTexts: [],
        spawnQueue: [],
        spawnTimer: 0,

        lastTimestamp: 0,
        pulseTime: 0,

        // Creación de perfil con teclado en pantalla
        newProfileName: "Lempira Jr",
        newProfileTotem: "🐆"
      };

      /* =====================================================================
         REFERENCIAS DOM
         ===================================================================== */
      const appRoot = document.getElementById("app");
      const startScreen = document.getElementById("start-screen");
      const gameScreen = document.getElementById("game-screen");
      const btnStartGame = document.getElementById("btn-start-game");
      const btnStartLabel = document.getElementById("btn-start-label");
      const scenarioGrid = document.getElementById("scenario-grid");
      const campaignProgressLabel = document.getElementById("campaign-progress-label");

      const activeProfileTotem = document.getElementById("active-profile-totem");
      const activeProfileName = document.getElementById("active-profile-name");
      const activeProfileGold = document.getElementById("active-profile-gold");
      const btnOpenProfiles = document.getElementById("btn-open-profiles");
      const btnOpenVillage = document.getElementById("btn-open-village");
      const btnOpenCatalogStart = document.getElementById("btn-open-catalog-start");
      const btnOpenSettingsStart = document.getElementById("btn-open-settings-start");
      const diffButtons = Array.from(document.querySelectorAll(".diff-btn"));

      const hudScenarioName = document.getElementById("hud-scenario-name");
      const hudLives = document.getElementById("hud-lives");
      const hudCacao = document.getElementById("hud-cacao");
      const hudWave = document.getElementById("hud-wave");
      const hudMaxWaves = document.getElementById("hud-max-waves");
      const pillLives = document.getElementById("pill-lives");
      const pillCacao = document.getElementById("pill-cacao");

      const btnPauseToggle = document.getElementById("btn-pause-toggle");
      const btnSpeedToggle = document.getElementById("btn-speed-toggle");
      const btnOpenCatalogGame = document.getElementById("btn-open-catalog-game");
      const btnOpenSettingsGame = document.getElementById("btn-open-settings-game");
      const btnBackMenu = document.getElementById("btn-back-menu");
      const hudButtons = [btnPauseToggle, btnSpeedToggle, btnOpenCatalogGame, btnOpenSettingsGame, btnBackMenu];

      const canvasWrapper = document.getElementById("canvas-wrapper");
      const canvas = document.getElementById("game-canvas");
      const ctx = canvas.getContext("2d");
      const toastBanner = document.getElementById("toast-banner");

      const waveCountdownBanner = document.getElementById("wave-countdown-banner");
      const countdownTitle = document.getElementById("countdown-title");
      const countdownNumber = document.getElementById("countdown-number");

      const cellActionMenu = document.getElementById("cell-action-menu");
      const cellMenuTitle = document.getElementById("cell-menu-title");
      const cellMenuOptions = document.getElementById("cell-menu-options");

      const dockBuildGroup = document.getElementById("dock-build-group");
      const btnUnitWarrior = document.getElementById("btn-unit-warrior");
      const btnUnitLempira = document.getElementById("btn-unit-lempira");
      const btnUnitTower = document.getElementById("btn-unit-tower");
      const buildButtons = [btnUnitWarrior, btnUnitLempira, btnUnitTower];

      const upgradePanel = document.getElementById("upgrade-panel");
      const selectedTowerTitle = document.getElementById("selected-tower-title");
      const selectedTowerStats = document.getElementById("selected-tower-stats");
      const btnUpgradeTower = document.getElementById("btn-upgrade-tower");
      const btnMoveTower = document.getElementById("btn-move-tower");
      const btnRemoveTower = document.getElementById("btn-remove-tower");
      const btnCloseUpgrade = document.getElementById("btn-close-upgrade");
      const manageButtons = [btnUpgradeTower, btnMoveTower, btnRemoveTower, btnCloseUpgrade];

      // Modales
      const storyModal = document.getElementById("story-modal");
      const storyAvatarLg = document.getElementById("story-avatar-lg");
      const storySpeakerLg = document.getElementById("story-speaker-lg");
      const storyMessageLg = document.getElementById("story-message-lg");
      const btnStoryOk = document.getElementById("btn-story-ok");

      const profilesModal = document.getElementById("profiles-modal");
      const profileList = document.getElementById("profile-list");
      const newProfileNamePreview = document.getElementById("new-profile-name-preview");
      const totemButtons = Array.from(document.querySelectorAll(".totem-btn"));
      const oskKeys = document.getElementById("osk-keys");
      const btnCloseProfiles = document.getElementById("btn-close-profiles");

      const villageModal = document.getElementById("village-modal");
      const villageGoldDisplay = document.getElementById("village-gold-display");
      const villageGrid = document.getElementById("village-grid");
      const btnCloseVillage = document.getElementById("btn-close-village");

      const catalogModal = document.getElementById("catalog-modal");
      const tabDefenders = document.getElementById("tab-defenders");
      const tabEnemies = document.getElementById("tab-enemies");
      const codexGrid = document.getElementById("codex-grid");
      const btnCloseCatalog = document.getElementById("btn-close-catalog");

      const settingsModal = document.getElementById("settings-modal");
      const toggleTvTextBtn = document.getElementById("toggle-tv-text");
      const toggleMusicBtn = document.getElementById("toggle-music");
      const volDownBtn = document.getElementById("vol-down");
      const volUpBtn = document.getElementById("vol-up");
      const volDisplay = document.getElementById("vol-display");
      const toggleSfxBtn = document.getElementById("toggle-sfx");
      const toggleHintsBtn = document.getElementById("toggle-hints");
      const btnDownloadZipSettings = document.getElementById("btn-download-zip-settings");
      const btnOpenInstallSettings = document.getElementById("btn-open-install-settings");
      const btnCloseSettings = document.getElementById("btn-close-settings");
      const btnCloseSettingsX = document.getElementById("btn-close-settings-x");

      const installModal = document.getElementById("install-modal");
      const installIconCanvas = document.getElementById("install-icon-canvas");
      const btnTriggerPwaInstall = document.getElementById("btn-trigger-pwa-install");
      const btnDismissInstall = document.getElementById("btn-dismiss-install");
      const btnNeverInstall = document.getElementById("btn-never-install");
      const btnCloseInstallX = document.getElementById("btn-close-install-x");

      const endModal = document.getElementById("end-modal");
      const modalBadge = document.getElementById("modal-badge");
      const modalTitle = document.getElementById("modal-title");
      const modalStars = document.getElementById("modal-stars");
      const modalBody = document.getElementById("modal-body");
      const btnModalNext = document.getElementById("btn-modal-next");
      const btnModalRetry = document.getElementById("btn-modal-retry");
      const btnModalHome = document.getElementById("btn-modal-home");

      window.CerquinApp.isFastSpeed = () => state.screen === "game" && state.gameSpeed === 2 && !state.paused;

      let cellSize = 54;
      let toastTimeout = null;
      let deferredInstallPrompt = null;

      /* =====================================================================
         PROTECCIÓN CONTRA SALIDA ACCIDENTAL EN NAVEGADOR DE TV (ESC / ATRÁS)
         ===================================================================== */
      function setupTVBackProtection() {
        try {
          window.history.pushState({ cerquinGuard: true }, "");
          window.addEventListener("popstate", () => {
            window.history.pushState({ cerquinGuard: true }, "");
            dispatchNavAction("back");
          });
        } catch (_) {}
      }

      /* =====================================================================
         INSTALACIÓN PWA (SOLO AUTOMÁTICA EN CELULARES, NUNCA EN TV)
         ===================================================================== */
      function renderIconDataURL(size) {
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        drawAppEmblem(c.getContext("2d"), size);
        return c.toDataURL("image/png");
      }

      function isRunningStandalone() {
        try {
          return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
        } catch (_) {
          return false;
        }
      }

      function isSmartTVBrowser() {
        return /Tizen|Web0S|SMART-TV|SmartTV|GoogleTV|Android TV|BRAVIA|AFT/i.test(navigator.userAgent);
      }

      function isMobileTouchPhone() {
        if (isSmartTVBrowser()) return false;
        return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && navigator.maxTouchPoints > 0;
      }

      function openInstallModal() {
        audio.ensureContext();
        audio.playSFX("cursor");
        if (installIconCanvas) {
          drawAppEmblem(installIconCanvas.getContext("2d"), installIconCanvas.width);
        }
        btnTriggerPwaInstall.classList.toggle("hidden", !deferredInstallPrompt);
        installModal.classList.remove("hidden");
        state.modalFocusIdx = 0;
        refreshModalFocus();
      }

      function closeInstallModal() {
        audio.playSFX("cursor");
        installModal.classList.add("hidden");
        refreshModalFocus();
      }

      function setupPWA() {
        try {
          const icon192 = renderIconDataURL(192);
          const icon512 = renderIconDataURL(512);
          const appleLink = document.getElementById("apple-touch-icon-link");
          if (appleLink) appleLink.href = icon192;

          const manifestObj = {
            name: "Guardianes de Cerquín: La Historia de Lempira",
            short_name: "Guardianes Cerquín",
            start_url: "./",
            display: "standalone",
            background_color: "#18261a",
            theme_color: "#233625",
            icons: [
              { src: icon192, sizes: "192x192", type: "image/png", purpose: "any maskable" },
              { src: icon512, sizes: "512x512", type: "image/png", purpose: "any maskable" }
            ]
          };
          const blob = new Blob([JSON.stringify(manifestObj)], { type: "application/manifest+json" });
          const link = document.getElementById("pwa-manifest-link");
          if (link) link.href = URL.createObjectURL(blob);
        } catch (_) {}

        window.addEventListener("beforeinstallprompt", (e) => {
          e.preventDefault();
          deferredInstallPrompt = e;
          btnTriggerPwaInstall.classList.remove("hidden");
          let hideInstall = false;
          try { hideInstall = localStorage.getItem("cerquin_hide_install") === "1"; } catch (_) {}
          if (isMobileTouchPhone() && !isRunningStandalone() && !hideInstall) {
            openInstallModal();
          }
        });

        let hideInstall = false;
        try { hideInstall = localStorage.getItem("cerquin_hide_install") === "1"; } catch (_) {}
        if (isMobileTouchPhone() && !isRunningStandalone() && !hideInstall) {
          setTimeout(() => {
            if (state.screen === "start" && !getActiveModal()) openInstallModal();
          }, 900);
        }
      }

      /* =====================================================================
         EXPORTADOR DE CARPETA SEPARADA (.ZIP) DENTRO DE AJUSTES
         ===================================================================== */
      function buildCrc32Table() {
        const table = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
          let c = i;
          for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
          table[i] = c >>> 0;
        }
        return table;
      }
      const CRC32_TABLE = buildCrc32Table();

      function computeCrc32(bytes) {
        let crc = 0xFFFFFFFF;
        for (let i = 0; i < bytes.length; i++) crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
        return (crc ^ 0xFFFFFFFF) >>> 0;
      }

      function createZipArchive(files) {
        const encoder = new TextEncoder();
        const localChunks = [];
        const centralChunks = [];
        let offset = 0;

        for (const f of files) {
          const nameBytes = encoder.encode(f.path);
          const dataBytes = f.data instanceof Uint8Array ? f.data : encoder.encode(String(f.data));
          const crc = computeCrc32(dataBytes);

          const lh = new Uint8Array(30 + nameBytes.length);
          const lv = new DataView(lh.buffer);
          lv.setUint32(0, 0x04034b50, true);
          lv.setUint16(4, 20, true);
          lv.setUint16(6, 0x0800, true);
          lv.setUint32(14, crc, true);
          lv.setUint32(18, dataBytes.length, true);
          lv.setUint32(22, dataBytes.length, true);
          lv.setUint16(26, nameBytes.length, true);
          lh.set(nameBytes, 30);
          localChunks.push(lh, dataBytes);

          const ch = new Uint8Array(46 + nameBytes.length);
          const cv = new DataView(ch.buffer);
          cv.setUint32(0, 0x02014b50, true);
          cv.setUint16(4, 20, true);
          cv.setUint16(6, 20, true);
          cv.setUint16(8, 0x0800, true);
          cv.setUint32(16, crc, true);
          cv.setUint32(20, dataBytes.length, true);
          cv.setUint32(24, dataBytes.length, true);
          cv.setUint16(28, nameBytes.length, true);
          cv.setUint32(42, offset, true);
          ch.set(nameBytes, 46);
          centralChunks.push(ch);

          offset += lh.length + dataBytes.length;
        }

        const centralSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
        const eocd = new Uint8Array(22);
        const ev = new DataView(eocd.buffer);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(8, files.length, true);
        ev.setUint16(10, files.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, offset, true);

        return new Blob([...localChunks, ...centralChunks, eocd], { type: "application/zip" });
      }

      function dataURLToUint8Array(dataURL) {
        const bin = atob(dataURL.split(",")[1]);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return arr;
      }

      function renderSpritePngBytes(kind, rank = 1, size = 160) {
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        drawCartoonSprite(c.getContext("2d"), kind, size * 0.5, size * 0.56, size * 0.86, { rank });
        return dataURLToUint8Array(c.toDataURL("image/png"));
      }

      function exportSeparatedProjectZip() {
        audio.ensureContext();
        audio.playSFX("build");
        showToast("Generando carpeta ZIP separada...");

        const cssText = (document.getElementById("main-styles")?.textContent || "").trim();
        const fullScript = document.getElementById("main-script")?.textContent || "";
        const mAudio = fullScript.indexOf("/* === MODULE:AUDIO === */");
        const mData = fullScript.indexOf("/* === MODULE:DATA === */");
        const mSprites = fullScript.indexOf("/* === MODULE:SPRITES === */");
        const mGame = fullScript.indexOf("/* === MODULE:GAME === */");

        const docClone = document.documentElement.cloneNode(true);
        const styleEl = docClone.querySelector("#main-styles");
        if (styleEl) {
          const linkCss = document.createElement("link");
          linkCss.rel = "stylesheet";
          linkCss.href = "css/styles.css";
          styleEl.replaceWith(linkCss);
        }
        const scriptEl = docClone.querySelector("#main-script");
        if (scriptEl) {
          const frag = document.createDocumentFragment();
          ["js/audio.js", "js/data.js", "js/sprites.js", "js/game.js"].forEach((src) => {
            const s = document.createElement("script");
            s.src = src;
            frag.appendChild(s);
            frag.appendChild(document.createTextNode("\n  "));
          });
          scriptEl.replaceWith(frag);
        }

        const zipEntries = [
          { path: "index.html", data: "<!DOCTYPE html>\n" + docClone.outerHTML },
          { path: "css/styles.css", data: cssText },
          { path: "js/audio.js", data: fullScript.slice(mAudio, mData).trim() },
          { path: "js/data.js", data: fullScript.slice(mData, mSprites).trim() },
          { path: "js/sprites.js", data: fullScript.slice(mSprites, mGame).trim() },
          { path: "js/game.js", data: fullScript.slice(mGame).trim() },
          { path: ".nojekyll", data: "" },
          { path: "assets/icon-192.png", data: dataURLToUint8Array(renderIconDataURL(192)) },
          { path: "assets/icon-512.png", data: dataURLToUint8Array(renderIconDataURL(512)) },
          { path: "assets/sprites/guerrero-lenca.png", data: renderSpritePngBytes("warrior", 1) },
          { path: "assets/sprites/arquero-cerquin.png", data: renderSpritePngBytes("warrior", 2) },
          { path: "assets/sprites/capitan-aliado.png", data: renderSpritePngBytes("warrior", 3) },
          { path: "assets/sprites/lempira.png", data: renderSpritePngBytes("lempira", 1) },
          { path: "assets/sprites/atalaya-vigia.png", data: renderSpritePngBytes("tower", 1) },
          { path: "assets/sprites/tropa-pie.png", data: renderSpritePngBytes("footman", 1) },
          { path: "assets/sprites/soldado-caballo.png", data: renderSpritePngBytes("cavalry", 1) },
          { path: "assets/sprites/arcabucero.png", data: renderSpritePngBytes("arquebusier", 1) },
          { path: "assets/sprites/emisario.png", data: renderSpritePngBytes("emissary", 1) },
          { path: "assets/sprites/alonso-de-caceres.png", data: renderSpritePngBytes("caceres", 1) }
        ];

        const zipBlob = createZipArchive(zipEntries);
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "guardianes-de-cerquin-proyecto.zip";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        showToast("¡Carpeta ZIP descargada con éxito!");
      }

      /* =====================================================================
         UI DE INICIO, PERFILES, ESCENARIOS Y ALDEA LENCA
         ===================================================================== */
      function renderStartScreenUI() {
        const prof = getActiveProfile();
        activeProfileTotem.textContent = prof.totem;
        activeProfileName.textContent = prof.name;
        activeProfileGold.textContent = prof.goldenCacao;

        diffButtons.forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.diff === state.difficulty);
        });

        // Asegurar que el escenario seleccionado esté desbloqueado
        if (state.selectedScenarioIdx > prof.unlockedScenario) {
          state.selectedScenarioIdx = prof.unlockedScenario;
        }

        const unlockedCount = Math.min(SCENARIOS.length, prof.unlockedScenario + 1);
        campaignProgressLabel.textContent = `Escenarios desbloqueados: ${unlockedCount}/${SCENARIOS.length}`;

        scenarioGrid.innerHTML = "";
        SCENARIOS.forEach((sc, idx) => {
          const isUnlocked = idx <= prof.unlockedScenario;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.dataset.nav = "start";
          btn.dataset.scenario = String(idx);
          btn.className = "scenario-card" +
            (idx === state.selectedScenarioIdx ? " selected" : "") +
            (!isUnlocked ? " locked" : "");

          const starsCount = prof.stars[idx] || 0;
          const starsHtml = sc.isEndless
            ? (prof.bestEndlessWave > 0 ? `Récord: Oleada ${prof.bestEndlessWave}` : "Sin fin")
            : "⭐".repeat(starsCount) + "☆".repeat(3 - starsCount);

          const tagHtml = !isUnlocked
            ? `<span class="scenario-tag locked-tag">🔒 Bloqueado</span>`
            : sc.isEndless
              ? `<span class="scenario-tag endless">∞ Infinito</span>`
              : `<span class="scenario-tag">${sc.wavesCount} Oleadas</span>`;

          btn.innerHTML = `
            <div>
              <strong>${sc.title}</strong>
              <span>${sc.subtitle}</span>
            </div>
            <div class="scenario-footer-row">
              ${tagHtml}
              <span class="stars-display">${starsHtml}</span>
            </div>
          `;

          btn.addEventListener("click", () => {
            audio.ensureContext();
            if (!isUnlocked) {
              audio.playSFX("damage");
              showToast("Completa el escenario anterior para desbloquear este");
              return;
            }
            audio.playSFX("cursor");
            state.selectedScenarioIdx = idx;
            renderStartScreenUI();
          });

          scenarioGrid.appendChild(btn);
        });

        const selectedSc = SCENARIOS[state.selectedScenarioIdx];
        btnStartLabel.textContent = `Jugar: ${selectedSc.shortName}`;
        refreshModalFocus();
      }

      /* ---------- Gestión de Perfiles y Teclado en Pantalla ---------- */
      function buildOnScreenKeyboard() {
        const chars = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");
        oskKeys.innerHTML = "";

        chars.forEach((ch) => {
          const k = document.createElement("button");
          k.type = "button";
          k.className = "osk-key";
          k.dataset.nav = "profiles";
          k.textContent = ch;
          k.addEventListener("click", () => {
            audio.playSFX("cursor");
            if (state.newProfileName.length < 14) {
              state.newProfileName += state.newProfileName.length === 0 ? ch : ch.toLowerCase();
              newProfileNamePreview.textContent = state.newProfileName || "_";
            }
          });
          oskKeys.appendChild(k);
        });

        const spaceKey = document.createElement("button");
        spaceKey.type = "button";
        spaceKey.className = "osk-key wide";
        spaceKey.dataset.nav = "profiles";
        spaceKey.textContent = "Espacio";
        spaceKey.addEventListener("click", () => {
          audio.playSFX("cursor");
          if (state.newProfileName.length > 0 && state.newProfileName.length < 13) {
            state.newProfileName += " ";
            newProfileNamePreview.textContent = state.newProfileName;
          }
        });
        oskKeys.appendChild(spaceKey);

        const delKey = document.createElement("button");
        delKey.type = "button";
        delKey.className = "osk-key wide";
        delKey.dataset.nav = "profiles";
        delKey.textContent = "⌫ Borrar";
        delKey.addEventListener("click", () => {
          audio.playSFX("cursor");
          state.newProfileName = state.newProfileName.slice(0, -1);
          newProfileNamePreview.textContent = state.newProfileName || "_";
        });
        oskKeys.appendChild(delKey);

        const createKey = document.createElement("button");
        createKey.type = "button";
        createKey.className = "osk-key confirm-key";
        createKey.dataset.nav = "profiles";
        createKey.textContent = "✓ Crear Perfil";
        createKey.addEventListener("click", () => {
          const cleanName = state.newProfileName.trim() || "Guerrero";
          const newId = "prof_" + Date.now();
          profileStore.profiles.push({
            id: newId,
            name: cleanName,
            totem: state.newProfileTotem,
            goldenCacao: 40,
            unlockedScenario: 0,
            stars: [0, 0, 0, 0, 0, 0, 0],
            bestEndlessWave: 0,
            upgrades: { cacaoHarvest: 0, oakShields: 0, hawkFeathers: 0, penonWall: 0 }
          });
          profileStore.activeId = newId;
          saveProfiles();
          audio.playSFX("victory");
          state.newProfileName = "";
          newProfileNamePreview.textContent = "_";
          renderProfilesList();
          renderStartScreenUI();
        });
        oskKeys.appendChild(createKey);
      }

      function renderProfilesList() {
        profileList.innerHTML = "";
        profileStore.profiles.forEach((p) => {
          const isCurrent = p.id === profileStore.activeId;
          const card = document.createElement("div");
          card.className = "profile-card-item" + (isCurrent ? " active-prof" : "");
          card.innerHTML = `
            <div>
              <strong style="font-size:0.95rem;">${p.totem} ${p.name}</strong>
              <div style="font-size:0.78rem; color:var(--ink-muted); font-weight:700;">
                ✨ ${p.goldenCacao} Cacao Dorado • Misión ${Math.min(7, p.unlockedScenario + 1)}
              </div>
            </div>
          `;

          const btnUse = document.createElement("button");
          btnUse.type = "button";
          btnUse.className = "btn-toggle" + (isCurrent ? "" : " off");
          btnUse.dataset.nav = "profiles";
          btnUse.style.minWidth = "84px";
          btnUse.textContent = isCurrent ? "✓ Activo" : "Elegir";
          btnUse.addEventListener("click", () => {
            audio.playSFX("build");
            profileStore.activeId = p.id;
            saveProfiles();
            renderProfilesList();
            renderStartScreenUI();
          });
          card.appendChild(btnUse);
          profileList.appendChild(card);
        });
      }

      function openProfilesModal() {
        audio.ensureContext();
        audio.playSFX("cursor");
        renderProfilesList();
        profilesModal.classList.remove("hidden");
        state.modalFocusIdx = 0;
        refreshModalFocus();
      }

      function closeProfilesModal() {
        audio.playSFX("cursor");
        profilesModal.classList.add("hidden");
        refreshModalFocus();
      }

      /* ---------- Aldea Lenca (Mejoras Permanentes del Perfil) ---------- */
      function renderVillageModal() {
        const prof = getActiveProfile();
        villageGoldDisplay.textContent = prof.goldenCacao;
        villageGrid.innerHTML = "";

        VILLAGE_UPGRADES.forEach((upg) => {
          const curLvl = prof.upgrades[upg.id] || 0;
          const isMax = curLvl >= upg.maxLevel;
          const nextCost = isMax ? null : upg.costs[curLvl];

          const card = document.createElement("div");
          card.className = "village-card";
          card.innerHTML = `
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong style="font-size:0.96rem;">${upg.name}</strong>
                <span class="scenario-tag">Nivel ${curLvl}/${upg.maxLevel}</span>
              </div>
              <p style="font-size:0.82rem; color:var(--ink-muted); font-weight:600; margin-top:4px;">${upg.desc}</p>
            </div>
          `;

          const btnBuy = document.createElement("button");
          btnBuy.type = "button";
          btnBuy.className = "btn-toggle" + (isMax || prof.goldenCacao < nextCost ? " off" : "");
          btnBuy.dataset.nav = "village";
          btnBuy.style.width = "100%";
          btnBuy.textContent = isMax ? "★ Nivel Máximo" : `Mejorar (${nextCost} ✨)`;
          btnBuy.addEventListener("click", () => {
            if (isMax) return;
            if (prof.goldenCacao < nextCost) {
              audio.playSFX("damage");
              showToast("Necesitas más Cacao Dorado (gana misiones para obtenerlo)");
              return;
            }
            prof.goldenCacao -= nextCost;
            prof.upgrades[upg.id] = curLvl + 1;
            saveProfiles();
            audio.playSFX("upgrade");
            renderVillageModal();
            renderStartScreenUI();
          });

          card.appendChild(btnBuy);
          villageGrid.appendChild(card);
        });
      }

      function openVillageModal() {
        audio.ensureContext();
        audio.playSFX("cursor");
        renderVillageModal();
        villageModal.classList.remove("hidden");
        state.modalFocusIdx = 0;
        refreshModalFocus();
      }

      function closeVillageModal() {
        audio.playSFX("cursor");
        villageModal.classList.add("hidden");
        refreshModalFocus();
      }

      /* =====================================================================
         CONFIGURACIÓN Y CATÁLOGO
         ===================================================================== */
      function applySettingsToUI() {
        document.body.classList.toggle("tv-large", settings.tvLargeText);
        toggleTvTextBtn.textContent = settings.tvLargeText ? "Grande (TV)" : "Normal";
        toggleTvTextBtn.classList.toggle("off", !settings.tvLargeText);

        audio.musicEnabled = settings.musicEnabled;
        audio.musicVolume = settings.musicVolume / 100;
        audio.sfxEnabled = settings.sfxEnabled;
        if (!settings.musicEnabled) audio.stopMusic();

        toggleMusicBtn.textContent = settings.musicEnabled ? "Activada" : "Apagada";
        toggleMusicBtn.classList.toggle("off", !settings.musicEnabled);
        volDisplay.textContent = `${settings.musicVolume}%`;

        toggleSfxBtn.textContent = settings.sfxEnabled ? "Activados" : "Apagados";
        toggleSfxBtn.classList.toggle("off", !settings.sfxEnabled);

        toggleHintsBtn.textContent = settings.showHints ? "Visibles" : "Ocultos";
        toggleHintsBtn.classList.toggle("off", !settings.showHints);
        appRoot.classList.toggle("hide-hints", !settings.showHints);

        if (state.screen === "game") resizeCanvas();
      }

      function openSettingsModal() {
        audio.ensureContext();
        audio.playSFX("cursor");
        settingsModal.classList.remove("hidden");
        state.modalFocusIdx = 0;
        refreshModalFocus();
      }

      function closeSettingsModal() {
        audio.playSFX("cursor");
        settingsModal.classList.add("hidden");
        refreshModalFocus();
      }

      function renderCodexEntries() {
        codexGrid.innerHTML = "";
        const list = state.codexTab === "defenders" ? CODEX_DEFENDERS : CODEX_ENEMIES;
        tabDefenders.classList.toggle("active", state.codexTab === "defenders");
        tabEnemies.classList.toggle("active", state.codexTab === "enemies");

        for (const item of list) {
          const card = document.createElement("div");
          card.className = "codex-item";
          const c = document.createElement("canvas");
          c.className = "codex-canvas";
          c.width = 96;
          c.height = 96;
          drawCartoonSprite(c.getContext("2d"), item.kind, 48, 54, 82, { rank: item.rank });

          const info = document.createElement("div");
          info.className = "codex-info";
          info.innerHTML = `<strong>${item.name}</strong><span class="codex-cost">${item.cost}</span><p>${item.desc}</p>`;
          card.appendChild(c);
          card.appendChild(info);
          codexGrid.appendChild(card);
        }
      }

      function openCatalogModal() {
        audio.ensureContext();
        audio.playSFX("cursor");
        renderCodexEntries();
        catalogModal.classList.remove("hidden");
        state.modalFocusIdx = 0;
        refreshModalFocus();
      }

      function closeCatalogModal() {
        audio.playSFX("cursor");
        catalogModal.classList.add("hidden");
        refreshModalFocus();
      }

      function showStoryModal(storyObj) {
        if (!storyObj) return;
        storySpeakerLg.textContent = storyObj.speaker;
        storyMessageLg.textContent = storyObj.text;
        drawCartoonSprite(storyAvatarLg.getContext("2d"), storyObj.avatar, 55, 64, 92, { rank: 1 });
        storyModal.classList.remove("hidden");
        state.modalFocusIdx = 0;
        refreshModalFocus();
      }

      function closeStoryModal() {
        audio.playSFX("cursor");
        storyModal.classList.add("hidden");
        refreshModalFocus();
      }

      /* =====================================================================
         CONSTRUCCIÓN DEL PAISAJE REALISTA (RUTAS, MÚLTIPLES ENTRADAS Y TÚNELES)
         ===================================================================== */
      function buildScenarioTerrain(scenario) {
        state.cols = scenario.cols;
        state.rows = scenario.rows;
        state.paths = scenario.paths;
        state.tunnels = scenario.tunnels || [];

        const grid = Array.from({ length: state.rows }, () => Array(state.cols).fill(0));

        // Marcar todas las celdas de todos los senderos
        for (const path of state.paths) {
          for (let i = 0; i < path.length - 1; i++) {
            const a = path[i];
            const b = path[i + 1];
            if (a.tunnelTo) continue; // El tramo subterráneo no ocupa superficie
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
          // Casilla final de cada camino: Peñón de Cerquín
          const last = path[path.length - 1];
          grid[last.r][last.c] = 2;
        }

        // Marcar entradas (3) y salidas (4) de los túneles subterráneos
        for (const tun of state.tunnels) {
          grid[tun.entry.r][tun.entry.c] = 3;
          grid[tun.exit.r][tun.exit.c] = 4;
        }

        state.grid = grid;

        // Vegetación realista (pinos ocotes, rocas de montaña y flores silvestres)
        state.decorations = [];
        for (let r = 0; r < state.rows; r++) {
          for (let c = 0; c < state.cols; c++) {
            if (grid[r][c] === 0) {
              const hash = (r * 31 + c * 17 + scenario.id * 13) % 11;
              if (hash === 0 || hash === 4) {
                state.decorations.push({
                  c,
                  r,
                  kind: hash === 0 ? "pine" : "rock",
                  ox: 0.25 + ((c * 7) % 5) * 0.1,
                  oy: 0.25 + ((r * 11) % 5) * 0.1
                });
              } else if (hash === 2 || hash === 7) {
                state.decorations.push({
                  c,
                  r,
                  kind: "flowers",
                  ox: 0.2 + ((c * 13) % 6) * 0.1,
                  oy: 0.2 + ((r * 19) % 6) * 0.1
                });
              }
            }
          }
        }
      }

      function resetGame() {
        const scenario = SCENARIOS[state.selectedScenarioIdx];
        const prof = getActiveProfile();
        buildScenarioTerrain(scenario);

        const bonusCacao = (prof.upgrades.cacaoHarvest || 0) * 30;
        const bonusLives = (prof.upgrades.penonWall || 0) * 2;
        const diffMult = state.difficulty === "easy" ? 0.85 : state.difficulty === "hard" ? 1.42 : 1.15;

        state.maxLives = scenario.startLives + bonusLives;
        state.lives = state.maxLives;
        state.cacao = scenario.startCacao + bonusCacao;
        state.waves = buildWavesForScenario(scenario, diffMult);
        state.waveIndex = 0;
        state.waveActive = false;
        state.waveCountdown = 3.2; // Cuenta regresiva automática inicial de 3 segundos
        state.paused = false;
        state.gameSpeed = 1;
        state.gameOver = false;

        state.cursor = { c: Math.floor(state.cols / 3), r: Math.floor(state.rows / 2) };
        state.navZone = "grid";
        state.hudFocusIdx = 0;
        state.dockFocusIdx = 0;

        state.armedUnitType = null;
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

        closeCellMenu();
        storyModal.classList.add("hidden");
        endModal.classList.add("hidden");

        hudScenarioName.textContent = scenario.shortName;
        hudMaxWaves.textContent = scenario.isEndless ? "∞" : state.waves.length;

        updateHUD();
        updateDockUI();
        resizeCanvas();
      }

      function startGame() {
        audio.ensureContext();
        if (settings.musicEnabled) audio.startMusic();
        audio.playSFX("build");

        state.screen = "game";
        startScreen.classList.add("hidden");
        gameScreen.classList.remove("hidden");
        resetGame();
      }

      function returnToMenu() {
        audio.playSFX("cursor");
        state.screen = "start";
        state.waveActive = false;
        closeCellMenu();
        endModal.classList.add("hidden");
        gameScreen.classList.add("hidden");
        startScreen.classList.remove("hidden");
        renderStartScreenUI();
      }

      function resizeCanvas() {
        if (state.screen !== "game") return;
        const rect = canvasWrapper.getBoundingClientRect();
        const availW = Math.max(240, rect.width - 12);
        const availH = Math.max(150, rect.height - 12);

        cellSize = Math.max(20, Math.min(Math.floor(availW / state.cols), Math.floor(availH / state.rows)));
        const logicalW = cellSize * state.cols;
        const logicalH = cellSize * state.rows;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.style.width = `${logicalW}px`;
        canvas.style.height = `${logicalH}px`;
        canvas.width = Math.floor(logicalW * dpr);
        canvas.height = Math.floor(logicalH * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      if (typeof ResizeObserver !== "undefined") {
        new ResizeObserver(() => resizeCanvas()).observe(canvasWrapper);
      }
      window.addEventListener("resize", resizeCanvas);

      /* =====================================================================
         HUD, BARRA INFERIOR Y MENÚ CONTEXTUAL SOBRE CASILLA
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
        hudLives.textContent = state.lives;
        hudCacao.textContent = state.cacao;
        hudWave.textContent = state.waveIndex + 1;

        btnPauseToggle.textContent = state.paused ? "▶ Reanudar" : "⏸ Pausa";
        btnPauseToggle.classList.toggle("speed-active", state.paused);

        btnSpeedToggle.textContent = state.gameSpeed === 1 ? "⏩ Vel. x1" : "⚡ Vel. x2";
        btnSpeedToggle.classList.toggle("speed-active", state.gameSpeed === 2);

        hudButtons.forEach((btn, idx) => {
          btn.classList.toggle("nav-focus", state.navZone === "hud" && state.hudFocusIdx === idx);
        });
      }

      function getTowerRankSpec(tower) {
        const baseSpec = UNIT_SPECS[tower.type].ranks[tower.rank - 1];
        const prof = getActiveProfile();
        const featherBonus = (tower.type === "lempira" || (tower.type === "warrior" && tower.rank === 3))
          ? 1 + (prof.upgrades.hawkFeathers || 0) * 0.12
          : 1;
        return {
          ...baseSpec,
          range: +(baseSpec.range * featherBonus).toFixed(2),
          damage: Math.round(baseSpec.damage * featherBonus)
        };
      }

      function getTowerNextRankSpec(tower) {
        return UNIT_SPECS[tower.type].ranks[tower.rank] || null;
      }

      function updateDockUI() {
        buildButtons.forEach((btn, idx) => {
          const typeKey = btn.dataset.unit;
          const cost = UNIT_SPECS[typeKey].cost;
          btn.classList.toggle("selected", state.armedUnitType === typeKey);
          btn.classList.toggle("too-expensive", state.cacao < cost);
          btn.classList.toggle("nav-focus", state.navZone === "dock" && !state.selectedTower && state.dockFocusIdx === idx);
        });

        if (state.selectedTower) {
          dockBuildGroup.classList.add("hidden");
          upgradePanel.classList.remove("hidden");

          const t = state.selectedTower;
          const curSpec = getTowerRankSpec(t);
          const nextSpec = getTowerNextRankSpec(t);

          selectedTowerTitle.textContent = `${t.displayName} (Rango ${t.rank})`;
          selectedTowerStats.textContent = `Vida: ${Math.ceil(t.hp)}/${t.maxHp} • Daño: ${curSpec.damage}`;

          if (nextSpec) {
            btnUpgradeTower.textContent = `⬆ ${nextSpec.title} (${curSpec.upgradeCost} 🌰)`;
            btnUpgradeTower.classList.toggle("disabled", state.cacao < curSpec.upgradeCost);
          } else {
            btnUpgradeTower.textContent = "★ Rango Máximo";
            btnUpgradeTower.classList.add("disabled");
          }

          manageButtons.forEach((btn, idx) => {
            btn.classList.toggle("nav-focus", state.navZone === "dock" && state.dockFocusIdx === idx);
          });
        } else {
          upgradePanel.classList.add("hidden");
          dockBuildGroup.classList.remove("hidden");
        }
      }

      function openCellMenu(c, r) {
        const existing = getTowerAt(c, r);
        const cellType = state.grid[r][c];
        cellMenuOptions.innerHTML = "";
        state.modalFocusIdx = 0;

        if (existing) {
          cellMenuTitle.textContent = `${existing.displayName} (Rango ${existing.rank})`;
          const curSpec = getTowerRankSpec(existing);
          const nextSpec = getTowerNextRankSpec(existing);

          if (nextSpec) {
            addCellMenuOption(`⬆ Mejorar: ${nextSpec.title}`, `${curSpec.upgradeCost} 🌰`, false, () => {
              state.selectedTower = existing;
              upgradeSelectedTower();
              closeCellMenu();
            });
          }

          addCellMenuOption("⇄ Mover a otro lugar", "", false, () => {
            state.movingTower = existing;
            state.selectedTower = null;
            closeCellMenu();
            updateDockUI();
            showToast("Elige una zona verde libre y pulsa OK para mover");
          });

          const refund = Math.floor(existing.totalInvested * 0.6);
          addCellMenuOption("✕ Quitar defensor", `+${refund} 🌰`, false, () => {
            state.selectedTower = existing;
            removeSelectedTower();
            closeCellMenu();
          });

          addCellMenuOption("✕ Cancelar", "", true, () => closeCellMenu());
        } else if (cellType === 0) {
          cellMenuTitle.textContent = `Desplegar Defensor (${state.cacao} 🌰)`;

          addCellMenuOption("Guerrero Lenca", "30 🌰", false, () => {
            placeTowerAt(c, r, "warrior");
            closeCellMenu();
          }, "warrior");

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

        const wrapRect = canvasWrapper.getBoundingClientRect();
        const canRect = canvas.getBoundingClientRect();
        const offsetX = canRect.left - wrapRect.left;
        const offsetY = canRect.top - wrapRect.top;

        let left = offsetX + (c + 0.5) * cellSize - 112;
        let top = offsetY + r * cellSize - 10;
        left = Math.max(8, Math.min(wrapRect.width - 240, left));
        top = Math.max(8, Math.min(wrapRect.height - 210, top));

        cellActionMenu.style.left = `${left}px`;
        cellActionMenu.style.top = `${top}px`;
        cellActionMenu.classList.remove("hidden");
        refreshModalFocus();
      }

      function addCellMenuOption(label, rightTag, isCancel, onSelect, previewUnitType = null) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.nav = "cell-menu";
        if (previewUnitType) btn.dataset.previewUnit = previewUnitType;
        btn.className = "cell-menu-btn" + (isCancel ? " cancel" : "");
        btn.innerHTML = rightTag ? `<span>${label}</span><strong>${rightTag}</strong>` : `<span>${label}</span>`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          onSelect();
        });
        cellMenuOptions.appendChild(btn);
      }

      function closeCellMenu() {
        cellActionMenu.classList.add("hidden");
        refreshModalFocus();
      }

      /* =====================================================================
         ACCIONES SOBRE DEFENSORES
         ===================================================================== */
      function getTowerAt(c, r) {
        return state.towers.find(t => t.c === c && t.r === r) || null;
      }

      function placeTowerAt(c, r, typeKey) {
        if (state.grid[r][c] !== 0) {
          showToast("Solo puedes colocar defensores en la hierba verde");
          return false;
        }
        if (getTowerAt(c, r)) {
          showToast("Este punto ya tiene un defensor");
          return false;
        }
        const spec = UNIT_SPECS[typeKey];
        if (state.cacao < spec.cost) {
          showToast(`Necesitas ${spec.cost} semillas de cacao`);
          flashStat(pillCacao, "flash-damage");
          return false;
        }

        const prof = getActiveProfile();
        const hpBonus = 1 + (prof.upgrades.oakShields || 0) * 0.2;
        const r1 = spec.ranks[0];
        const maxHp = Math.round(r1.maxHp * hpBonus);

        state.cacao -= spec.cost;
        const tower = {
          c,
          r,
          type: typeKey,
          rank: 1,
          displayName: r1.title,
          hp: maxHp,
          maxHp,
          totalInvested: spec.cost,
          cooldown: 0,
          aimAngle: 0,
          distractTimer: 0
        };
        state.towers.push(tower);

        // Mostrar inmediatamente su zona de ataque al colocarlo
        const rankSpec = getTowerRankSpec(tower);
        state.recentPlacedRing = { c, r, range: rankSpec.range, timer: 2.3 };

        audio.playSFX("build");
        spawnRingParticles(c + 0.5, r + 0.5, "#ffd95a", 12);
        addFloatingText(c + 0.5, r + 0.2, `-${spec.cost} 🌰`, "#ffe082");

        updateHUD();
        updateDockUI();
        return true;
      }

      function upgradeSelectedTower() {
        const t = state.selectedTower;
        if (!t) return;
        const curSpec = getTowerRankSpec(t);
        const nextSpec = getTowerNextRankSpec(t);
        if (!nextSpec) {
          showToast("Este defensor ya alcanzó su rango máximo");
          return;
        }
        const cost = curSpec.upgradeCost;
        if (state.cacao < cost) {
          showToast(`Necesitas ${cost} semillas de cacao para subir de rango`);
          flashStat(pillCacao, "flash-damage");
          return;
        }

        const prof = getActiveProfile();
        const hpBonus = 1 + (prof.upgrades.oakShields || 0) * 0.2;

        state.cacao -= cost;
        t.rank += 1;
        t.totalInvested += cost;
        t.maxHp = Math.round(nextSpec.maxHp * hpBonus);
        t.hp = t.maxHp;

        if (t.type === "warrior" && t.rank === 3) {
          const captainName = ALLIED_CAPTAINS[state.captainCounter % ALLIED_CAPTAINS.length];
          state.captainCounter++;
          t.displayName = `Capitán ${captainName}`;
        } else {
          t.displayName = nextSpec.title;
        }

        const newSpec = getTowerRankSpec(t);
        state.recentPlacedRing = { c: t.c, r: t.r, range: newSpec.range, timer: 2.0 };

        audio.playSFX("upgrade");
        spawnRingParticles(t.c + 0.5, t.r + 0.5, "#6bff6b", 18);
        addFloatingText(t.c + 0.5, t.r + 0.15, `¡${t.displayName}!`, "#8aff8a");
        showToast(`Ascendido a ${t.displayName}`);

        updateHUD();
        updateDockUI();
      }

      function removeSelectedTower() {
        const t = state.selectedTower;
        if (!t) return;
        const idx = state.towers.indexOf(t);
        if (idx !== -1) state.towers.splice(idx, 1);

        const refund = Math.floor(t.totalInvested * 0.6);
        state.cacao += refund;
        state.selectedTower = null;
        audio.playSFX("cacao");
        addFloatingText(t.c + 0.5, t.r + 0.2, `+${refund} 🌰`, "#ffd95a");
        showToast(`Defensor retirado (+${refund} cacao)`);

        updateHUD();
        updateDockUI();
      }

      function handleTileInteraction(c, r, openMenuIfEmpty = false) {
        state.cursor = { c, r };
        state.navZone = "grid";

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
         OLEADAS AUTOMÁTICAS CON CUENTA REGRESIVA DE 3 SEGUNDOS EN EL CENTRO
         ===================================================================== */
      function launchCurrentWave() {
        const scenario = SCENARIOS[state.selectedScenarioIdx];
        const diffMult = state.difficulty === "easy" ? 0.85 : state.difficulty === "hard" ? 1.42 : 1.15;

        if (scenario.isEndless && state.waveIndex >= state.waves.length) {
          state.waves.push(
            generateSingleWave(scenario.id, state.waveIndex + 1, diffMult, scenario.tunnels.length > 0, scenario.paths.length)
          );
        }

        const waveObj = state.waves[state.waveIndex];
        if (!waveObj) return;

        // Si hay aviso narrativo de La Doncella o La Sabia, mostrar modal grande que pausa el juego hasta dar OK
        if (waveObj.story) {
          showStoryModal(waveObj.story);
          if (waveObj.story.avatar === "wise") {
            for (const t of state.towers) {
              if (t.hp < t.maxHp) t.hp = Math.min(t.maxHp, t.hp + 45);
            }
          }
        }

        const queue = [];
        const pathsCount = state.paths.length;
        let roundRobin = 0;

        for (const g of waveObj.groups) {
          const spec = ENEMY_SPECS[g.type];
          for (let i = 0; i < g.count; i++) {
            const pathIdx = roundRobin % pathsCount;
            roundRobin++;
            queue.push({
              type: g.type,
              pathIdx,
              hp: Math.round(spec.baseHp * g.scale),
              maxHp: Math.round(spec.baseHp * g.scale),
              speed: spec.speed,
              reward: spec.reward,
              delay: g.interval
            });
          }
        }

        state.spawnQueue = queue;
        state.spawnTimer = 0.2;
        state.waveActive = true;
        waveCountdownBanner.classList.add("hidden");
        audio.playSFX("build");
        updateHUD();
      }

      /* =====================================================================
         SIMULACIÓN DE BATALLA (MÚLTIPLES RUTAS, TÚNELES Y COMBATE)
         ===================================================================== */
      function spawnEnemy(spec) {
        const path = state.paths[spec.pathIdx] || state.paths[0];
        const start = path[0];
        state.enemies.push({
          type: spec.type,
          pathIdx: spec.pathIdx,
          x: start.c + 0.5,
          y: start.r + 0.5,
          waypointIndex: 1,
          hp: spec.hp,
          maxHp: spec.maxHp,
          speed: spec.speed,
          reward: spec.reward,
          walkPhase: Math.random() * Math.PI * 2,
          hitFlash: 0,
          attackTimer: 1.2
        });
      }

      function spawnRingParticles(gx, gy, color, count) {
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
          const spd = 1.2 + Math.random() * 2.0;
          state.particles.push({
            x: gx,
            y: gy,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            life: 0.45,
            maxLife: 0.45,
            size: 2.8 + Math.random() * 2.4,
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

        // Pausar simulación si hay un modal abierto o el botón Pausa está activo
        if (state.paused || getActiveModal()) return;

        const simDt = dt * state.gameSpeed;

        if (state.recentPlacedRing) {
          state.recentPlacedRing.timer -= dt;
          if (state.recentPlacedRing.timer <= 0) state.recentPlacedRing = null;
        }

        // Cuenta regresiva automática de 3 segundos en el centro antes de cada oleada
        if (!state.waveActive && state.waveCountdown > 0) {
          state.waveCountdown -= simDt;
          const secLeft = Math.max(1, Math.ceil(state.waveCountdown));
          countdownTitle.textContent = `⚔️ Oleada ${state.waveIndex + 1} en camino...`;
          countdownNumber.textContent = String(secLeft);
          waveCountdownBanner.classList.remove("hidden");

          if (state.waveCountdown <= 0) {
            state.waveCountdown = 0;
            launchCurrentWave();
          }
        }

        // Aparición de tropas en oleada
        if (state.waveActive && state.spawnQueue.length > 0) {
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

          e.walkPhase += simDt * (eSpec.isCavalry ? 12 : 8);
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - simDt * 4);

          if (e.type === "emissary") {
            for (const t of state.towers) {
              if (Math.hypot(t.c + 0.5 - e.x, t.r + 0.5 - e.y) <= eSpec.distractRadius) {
                t.distractTimer = 0.65;
              }
            }
          }

          if (e.type === "arquebusier" && state.towers.length > 0) {
            e.attackTimer -= simDt;
            if (e.attackTimer <= 0) {
              let nearestTower = null;
              let minDist = eSpec.attackRange;
              for (const t of state.towers) {
                const d = Math.hypot(t.c + 0.5 - e.x, t.r + 0.5 - e.y);
                if (d <= minDist) {
                  minDist = d;
                  nearestTower = t;
                }
              }
              if (nearestTower) {
                e.attackTimer = eSpec.attackCooldown;
                audio.playSFX("arquebus");
                nearestTower.hp -= eSpec.attackDamage;
                spawnRingParticles(e.x, e.y, "#adb5bd", 8);
                addFloatingText(nearestTower.c + 0.5, nearestTower.r + 0.1, `-${eSpec.attackDamage}`, "#ff758f");

                if (nearestTower.hp <= 0) {
                  const tIdx = state.towers.indexOf(nearestTower);
                  if (tIdx !== -1) state.towers.splice(tIdx, 1);
                  if (state.selectedTower === nearestTower) {
                    state.selectedTower = null;
                    updateDockUI();
                  }
                  showToast(`¡${nearestTower.displayName} cayó ante el fuego de arcabuz!`);
                }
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
          const step = e.speed * simDt;

          if (dist <= step) {
            e.x = tx;
            e.y = ty;

            // Si este punto es entrada de túnel subterráneo, teletransportar a la boca de salida
            if (wp.tunnelTo) {
              audio.playSFX("tunnel");
              spawnRingParticles(tx, ty, "#3d2b1f", 10);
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
          } else {
            e.x += (dx / dist) * step;
            e.y += (dy / dist) * step;
          }
        }

        // Disparo de defensores
        for (const t of state.towers) {
          if (t.distractTimer > 0) t.distractTimer = Math.max(0, t.distractTimer - simDt);
          const rateFactor = t.distractTimer > 0 ? 0.55 : 1.0;
          t.cooldown -= simDt * rateFactor;

          const rSpec = getTowerRankSpec(t);
          const cx = t.c + 0.5;
          const cy = t.r + 0.5;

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

              audio.playSFX(rSpec.projKind === "spear" ? "spear" : rSpec.projKind === "stone" ? "stone" : "arrow");
              state.projectiles.push({
                x: cx,
                y: cy,
                target,
                speed: rSpec.projSpeed,
                damage: dmg,
                kind: rSpec.projKind,
                isBonus: cavMult > 1,
                angle: t.aimAngle
              });
            }
          }
        }

        // Proyectiles
        for (let i = state.projectiles.length - 1; i >= 0; i--) {
          const p = state.projectiles[i];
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
            target.hp -= p.damage;
            target.hitFlash = 1;
            if (p.isBonus) addFloatingText(target.x, target.y - 0.35, `¡2× ${p.damage}!`, "#7be86b");
            spawnRingParticles(target.x, target.y, p.isBonus ? "#7be86b" : "#ffd95a", 6);
            state.projectiles.splice(i, 1);

            if (target.hp <= 0) {
              const idx = state.enemies.indexOf(target);
              if (idx !== -1) {
                state.enemies.splice(idx, 1);
                state.cacao += target.reward;
                audio.playSFX("cacao");
                flashStat(pillCacao, "flash-cacao");
                spawnRingParticles(target.x, target.y, "#ffd95a", 12);
                addFloatingText(target.x, target.y - 0.25, `+${target.reward} 🌰`, "#ffd95a");
                updateHUD();
                updateDockUI();
              }
            }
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

        // Fin de oleada -> Iniciar cuenta regresiva automática de 3 segundos
        if (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) {
          state.waveActive = false;
          const scenario = SCENARIOS[state.selectedScenarioIdx];
          const prof = getActiveProfile();

          if (scenario.isEndless) {
            const completedWave = state.waveIndex + 1;
            if (completedWave > (prof.bestEndlessWave || 0)) {
              prof.bestEndlessWave = completedWave;
            }
            prof.goldenCacao += 12;
            saveProfiles();

            state.waveIndex++;
            state.cacao += 35;
            state.waveCountdown = 3.2;
            audio.playSFX("cacao");
            updateHUD();
            updateDockUI();
          } else if (state.waveIndex + 1 >= state.waves.length) {
            triggerEndGame(true);
          } else {
            state.waveIndex++;
            const bonus = 30;
            state.cacao += bonus;
            state.waveCountdown = 3.2;
            audio.playSFX("cacao");
            updateHUD();
            updateDockUI();
          }
        }
      }

      function triggerEndGame(victory) {
        state.gameOver = true;
        state.waveActive = false;
        waveCountdownBanner.classList.add("hidden");
        closeCellMenu();

        const sc = SCENARIOS[state.selectedScenarioIdx];
        const prof = getActiveProfile();
        endModal.classList.remove("hidden");
        state.modalFocusIdx = 0;

        if (victory) {
          audio.playSFX("victory");
          const lifeRatio = state.lives / state.maxLives;
          const earnedStars = lifeRatio >= 0.85 ? 3 : lifeRatio >= 0.5 ? 2 : 1;
          const goldReward = 35 + earnedStars * 15 + state.selectedScenarioIdx * 10;

          if (earnedStars > (prof.stars[sc.id] || 0)) {
            prof.stars[sc.id] = earnedStars;
          }
          if (sc.id >= prof.unlockedScenario && sc.id + 1 < SCENARIOS.length) {
            prof.unlockedScenario = sc.id + 1;
          }
          prof.goldenCacao += goldReward;
          saveProfiles();

          modalBadge.textContent = "🏆";
          modalTitle.textContent = `¡Victoria en ${sc.shortName}!`;
          modalStars.textContent = "⭐".repeat(earnedStars) + "☆".repeat(3 - earnedStars);
          modalBody.textContent = `Has ganado +${goldReward} Cacao Dorado ✨ para mejorar tu Aldea Lenca. La resistencia de Lempira continúa firme.`;
          btnModalNext.classList.toggle("hidden", state.selectedScenarioIdx >= SCENARIOS.length - 1);
        } else {
          audio.playSFX("damage");
          const consolationGold = Math.max(5, state.waveIndex * 4);
          prof.goldenCacao += consolationGold;
          saveProfiles();

          modalBadge.textContent = "🛡️";
          modalTitle.textContent = "¡Reagrupemos las fuerzas!";
          modalStars.textContent = sc.isEndless ? `Oleada alcanzada: ${state.waveIndex + 1}` : "☆☆☆";
          modalBody.textContent = `Obtuviste +${consolationGold} Cacao Dorado ✨ por tu resistencia. Sube de rango a tus Guerreros Lencas y coloca Atalayas frente a los túneles y caminos.`;
          btnModalNext.classList.add("hidden");
        }
        refreshModalFocus();
      }

      /* =====================================================================
         RENDERIZADO REALISTA DEL PAISAJE (SIN CUADRÍCULA VISIBLE)
         ===================================================================== */
      function drawRealisticLandscape() {
        const s = cellSize;
        const w = s * state.cols;
        const h = s * state.rows;

        // 1. Pradera montañosa continua con degradado cálido y textura suave
        const meadowGrad = ctx.createLinearGradient(0, 0, w, h);
        meadowGrad.addColorStop(0, "#639a4b");
        meadowGrad.addColorStop(0.5, "#54883e");
        meadowGrad.addColorStop(1, "#447331");
        ctx.fillStyle = meadowGrad;
        ctx.fillRect(0, 0, w, h);

        // Colinas suaves de fondo
        ctx.fillStyle = "rgba(255, 232, 163, 0.08)";
        ctx.beginPath();
        ctx.ellipse(w * 0.25, h * 0.2, w * 0.28, h * 0.16, 0, 0, Math.PI * 2);
        ctx.ellipse(w * 0.75, h * 0.78, w * 0.32, h * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Riachuelo natural de montaña en una esquina libre
        ctx.save();
        ctx.strokeStyle = "#4895ef";
        ctx.lineWidth = s * 0.28;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(w * 0.12, 0);
        ctx.quadraticCurveTo(w * 0.18, h * 0.45, w * 0.08, h);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
        ctx.lineWidth = s * 0.07;
        ctx.beginPath();
        ctx.moveTo(w * 0.12, 0);
        ctx.quadraticCurveTo(w * 0.18, h * 0.45, w * 0.08, h);
        ctx.stroke();
        ctx.restore();

        // 3. Caminos de tierra orgánicos (trazados continuos con borde de tierra oscura y centro ocre)
        for (const path of state.paths) {
          // Dividir en segmentos continuos (interrumpidos solo si hay túnel subterráneo)
          let segment = [];
          const segments = [];
          for (let i = 0; i < path.length; i++) {
            const pt = path[i];
            segment.push(pt);
            if (pt.tunnelTo) {
              segments.push(segment);
              segment = [];
            }
          }
          if (segment.length > 0) segments.push(segment);

          for (const seg of segments) {
            if (seg.length < 2) continue;

            // Sombra / borde exterior del camino
            ctx.save();
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.strokeStyle = "#8c6239";
            ctx.lineWidth = s * 0.72;
            ctx.beginPath();
            seg.forEach((p, idx) => {
              const px = (p.c + 0.5) * s;
              const py = (p.r + 0.5) * s;
              if (idx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.stroke();

            // Tierra ocre principal
            ctx.strokeStyle = "#d4a36a";
            ctx.lineWidth = s * 0.58;
            ctx.stroke();

            // Huella central iluminada del sendero
            ctx.strokeStyle = "#e3b982";
            ctx.lineWidth = s * 0.28;
            ctx.stroke();
            ctx.restore();
          }

          // Flecha de entrada en el inicio de cada sendero
          const entry = path[0];
          const ex = (entry.c + 0.45) * s;
          const ey = (entry.r + 0.5) * s;
          ctx.fillStyle = "#b83b24";
          ctx.beginPath();
          ctx.moveTo(ex - s * 0.18, ey - s * 0.15);
          ctx.lineTo(ex + s * 0.18, ey);
          ctx.lineTo(ex - s * 0.18, ey + s * 0.15);
          ctx.closePath();
          ctx.fill();
        }

        // 4. Túneles subterráneos (cueva de entrada, línea punteada bajo tierra y cueva de salida)
        for (const tun of state.tunnels) {
          const x1 = (tun.entry.c + 0.5) * s;
          const y1 = (tun.entry.r + 0.5) * s;
          const x2 = (tun.exit.c + 0.5) * s;
          const y2 = (tun.exit.r + 0.5) * s;

          // Ruta subterránea sutil
          ctx.save();
          ctx.strokeStyle = "rgba(44, 30, 18, 0.35)";
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.restore();

          drawTunnelCave(x1, y1, s, true);
          drawTunnelCave(x2, y2, s, false);
        }

        // 5. Vegetación natural (pinos ocotes, rocas y flores)
        for (const d of state.decorations) {
          if (getTowerAt(d.c, d.r)) continue;
          const dx = (d.c + d.ox) * s;
          const dy = (d.r + d.oy) * s;

          if (d.kind === "pine") {
            ctx.fillStyle = "rgba(0,0,0,0.2)";
            ctx.beginPath();
            ctx.ellipse(dx, dy + s * 0.18, s * 0.16, s * 0.06, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#5c3a21";
            ctx.fillRect(dx - s * 0.03, dy + s * 0.05, s * 0.06, s * 0.13);

            ctx.fillStyle = "#2b5927";
            ctx.beginPath();
            ctx.moveTo(dx, dy - s * 0.22);
            ctx.lineTo(dx - s * 0.16, dy + s * 0.08);
            ctx.lineTo(dx + s * 0.16, dy + s * 0.08);
            ctx.closePath();
            ctx.fill();
          } else if (d.kind === "rock") {
            ctx.fillStyle = "#8d867a";
            ctx.strokeStyle = "#4a453d";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(dx, dy, s * 0.13, s * 0.09, 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = "#ffd95a";
            ctx.beginPath();
            ctx.arc(dx, dy, s * 0.04, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#fff8e8";
            ctx.beginPath();
            ctx.arc(dx + s * 0.06, dy + s * 0.03, s * 0.03, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 6. Fortaleza del Peñón de Cerquín en la meta
        const mainPath = state.paths[0];
        const goal = mainPath[mainPath.length - 1];
        const gx = goal.c * s;
        const gy = goal.r * s;
        ctx.save();
        ctx.fillStyle = "#7c7365";
        ctx.strokeStyle = "#2c1e12";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(gx + s * 0.06, gy + s * 0.92);
        ctx.lineTo(gx + s * 0.22, gy + s * 0.24);
        ctx.lineTo(gx + s * 0.56, gy + s * 0.1);
        ctx.lineTo(gx + s * 0.88, gy + s * 0.32);
        ctx.lineTo(gx + s * 0.94, gy + s * 0.92);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#d62828";
        ctx.beginPath();
        ctx.moveTo(gx + s * 0.56, gy + s * 0.02);
        ctx.lineTo(gx + s * 0.84, gy + s * 0.1);
        ctx.lineTo(gx + s * 0.56, gy + s * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      function drawTunnelCave(cx, cy, s, isEntry) {
        ctx.save();
        // Arco de piedra de la cueva
        ctx.fillStyle = "#6e6559";
        ctx.strokeStyle = "#26180d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy + s * 0.12, s * 0.34, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Interior oscuro del túnel
        ctx.fillStyle = "#1a120b";
        ctx.beginPath();
        ctx.arc(cx, cy + s * 0.12, s * 0.22, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        // Indicador de dirección
        ctx.fillStyle = isEntry ? "#ff7b54" : "#7be86b";
        ctx.font = `900 ${Math.max(9, Math.floor(s * 0.18))}px sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(isEntry ? "⬇" : "⬆", cx, cy + s * 0.28);
        ctx.restore();
      }

      /* =====================================================================
         ZONA DE ATAQUE SIEMPRE VISIBLE AL COLOCAR / SELECCIONAR / PREVISUALIZAR
         ===================================================================== */
      function drawRangesAndTowers() {
        const s = cellSize;

        // 1. Alcance de torre seleccionada
        if (state.selectedTower) {
          const t = state.selectedTower;
          const rSpec = getTowerRankSpec(t);
          drawRangeCircle((t.c + 0.5) * s, (t.r + 0.5) * s, rSpec.range * s, "rgba(255, 232, 117, 0.22)", "#ffe047");
        }

        // 2. Alcance recién colocada (permanece visible 2.3 segundos tras construir)
        if (state.recentPlacedRing) {
          const rp = state.recentPlacedRing;
          const alpha = Math.min(1, rp.timer / 0.8);
          ctx.save();
          ctx.globalAlpha = alpha;
          drawRangeCircle((rp.c + 0.5) * s, (rp.r + 0.5) * s, rp.range * s, "rgba(123, 232, 107, 0.22)", "#9eff8f");
          ctx.restore();
        }

        // 3. Previsualización de alcance ANTES de colocar (cuando hay unidad armada o menú abierto)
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

        // 4. Dibujar defensores colocados
        for (const t of state.towers) {
          const cx = (t.c + 0.5) * s;
          const cy = (t.r + 0.5) * s;
          drawCartoonSprite(ctx, t.type, cx, cy, s * 0.94, {
            rank: t.rank,
            aimAngle: t.aimAngle
          });

          if (t.hp < t.maxHp) {
            const bw = s * 0.62;
            const bh = 4.5;
            const ratio = Math.max(0, t.hp / t.maxHp);
            ctx.fillStyle = "rgba(0,0,0,0.75)";
            ctx.fillRect(cx - bw / 2, cy - s * 0.45, bw, bh);
            ctx.fillStyle = "#52d652";
            ctx.fillRect(cx - bw / 2, cy - s * 0.45, bw * ratio, bh);
          }

          if (t.distractTimer > 0) {
            ctx.fillStyle = "#ffe047";
            ctx.font = `900 ${Math.max(11, Math.floor(s * 0.24))}px sans-serif`;
            ctx.textAlign = "center";
            ctx.fillText("?", cx, cy - s * 0.48);
          }
        }
      }

      function drawRangeCircle(cx, cy, radius, fillStyle, strokeStyle) {
        ctx.save();
        ctx.fillStyle = fillStyle;
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      function drawEnemiesAndProjectiles() {
        const s = cellSize;

        for (const e of state.enemies) {
          const ex = e.x * s;
          const ey = e.y * s;
          drawCartoonSprite(ctx, e.type, ex, ey, s * 0.94, {
            phase: e.walkPhase,
            hitFlash: e.hitFlash
          });

          const bw = s * 0.62;
          const bh = Math.max(4.5, s * 0.085);
          const ratio = Math.max(0, e.hp / e.maxHp);
          ctx.fillStyle = "rgba(18, 18, 18, 0.8)";
          ctx.fillRect(ex - bw / 2, ey - s * 0.48, bw, bh);
          ctx.fillStyle = ratio > 0.5 ? "#52d652" : ratio > 0.25 ? "#ffca3a" : "#ff595e";
          ctx.fillRect(ex - bw / 2 + 1, ey - s * 0.48 + 1, (bw - 2) * ratio, bh - 2);
        }

        for (const p of state.projectiles) {
          const px = p.x * s;
          const py = p.y * s;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.angle);

          if (p.kind === "stone") {
            ctx.fillStyle = "#8d99ae";
            ctx.beginPath();
            ctx.arc(0, 0, s * 0.06, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === "spear") {
            ctx.strokeStyle = "#ffd95a";
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(-s * 0.19, 0);
            ctx.lineTo(s * 0.19, 0);
            ctx.stroke();
          } else {
            ctx.strokeStyle = p.kind === "lempira_arrow" ? "#ffd95a" : "#ffffff";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-s * 0.15, 0);
            ctx.lineTo(s * 0.15, 0);
            ctx.stroke();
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
          ctx.globalAlpha = Math.min(1, ft.life * 1.4);
          ctx.font = `900 ${Math.max(13, Math.floor(s * 0.23))}px sans-serif`;
          ctx.textAlign = "center";
          ctx.strokeStyle = "#2c1e12";
          ctx.lineWidth = 3.2;
          ctx.strokeText(ft.text, ft.x * s, ft.y * s);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x * s, ft.y * s);
          ctx.restore();
        }
      }

      function drawHybridCursor() {
        const s = cellSize;
        const { c, r } = state.cursor;
        const x = c * s;
        const y = r * s;
        const pulse = (Math.sin(state.pulseTime * 6) + 1) * 0.5;
        const pad = 3 + pulse * 1.5;

        const isValidBuild = state.grid[r][c] === 0 && !getTowerAt(c, r);

        ctx.save();
        ctx.strokeStyle = state.navZone === "grid"
          ? (isValidBuild ? "#ffe047" : "#ff9f43")
          : "rgba(255, 224, 71, 0.45)";
        ctx.lineWidth = state.navZone === "grid" ? 3.5 : 2;
        ctx.beginPath();
        ctx.roundRect(x + pad, y + pad, s - pad * 2, s - pad * 2, 10);
        ctx.stroke();
        ctx.restore();
      }

      function render() {
        if (state.screen !== "game") return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawRealisticLandscape();
        drawRangesAndTowers();
        drawEnemiesAndProjectiles();
        drawHybridCursor();
      }

      /* =====================================================================
         NAVEGACIÓN 100% ACCESIBLE CON FLECHAS + OK EN TODOS LOS MENÚS
         ===================================================================== */
      function getActiveModal() {
        if (!storyModal.classList.contains("hidden")) return "story";
        if (!profilesModal.classList.contains("hidden")) return "profiles";
        if (!villageModal.classList.contains("hidden")) return "village";
        if (!catalogModal.classList.contains("hidden")) return "catalog";
        if (!settingsModal.classList.contains("hidden")) return "settings";
        if (!installModal.classList.contains("hidden")) return "install";
        if (!endModal.classList.contains("hidden")) return "end";
        if (!cellActionMenu.classList.contains("hidden")) return "cell-menu";
        return null;
      }

      function getFocusableItemsForContext(contextName) {
        if (contextName === "story") return [btnStoryOk];
        if (contextName === "profiles") return Array.from(profilesModal.querySelectorAll('[data-nav="profiles"]'));
        if (contextName === "village") return Array.from(villageModal.querySelectorAll('[data-nav="village"]'));
        if (contextName === "catalog") return Array.from(catalogModal.querySelectorAll('[data-nav="catalog"]'));
        if (contextName === "settings") return Array.from(settingsModal.querySelectorAll('[data-nav="settings"]'));
        if (contextName === "install") {
          return Array.from(installModal.querySelectorAll('[data-nav="install"]')).filter(el => !el.classList.contains("hidden"));
        }
        if (contextName === "end") {
          return Array.from(endModal.querySelectorAll('[data-nav="end"]')).filter(el => !el.classList.contains("hidden"));
        }
        if (contextName === "cell-menu") return Array.from(cellMenuOptions.querySelectorAll(".cell-menu-btn"));
        if (contextName === "start") return Array.from(startScreen.querySelectorAll('[data-nav="start"]'));
        return [];
      }

      function refreshModalFocus() {
        document.querySelectorAll(".nav-focus").forEach(el => el.classList.remove("nav-focus"));

        const modalName = getActiveModal();
        if (modalName) {
          const items = getFocusableItemsForContext(modalName);
          if (items.length > 0) {
            state.modalFocusIdx = ((state.modalFocusIdx % items.length) + items.length) % items.length;
            items[state.modalFocusIdx].classList.add("nav-focus");
          }
          return;
        }

        if (state.screen === "start") {
          const items = getFocusableItemsForContext("start");
          if (items.length > 0) {
            state.modalFocusIdx = ((state.modalFocusIdx % items.length) + items.length) % items.length;
            items[state.modalFocusIdx].classList.add("nav-focus");
          }
        } else if (state.screen === "game") {
          updateHUD();
          updateDockUI();
        }
      }

      function dispatchNavAction(action) {
        audio.ensureContext();
        const modalName = getActiveModal();

        // 1. Si hay un modal abierto (incluyendo Aviso de Doncella/Sabia, Perfiles, Aldea, Catálogo, Ajustes, Menú Casilla)
        if (modalName) {
          const items = getFocusableItemsForContext(modalName);
          if (action === "back") {
            if (modalName === "story") closeStoryModal();
            else if (modalName === "profiles") closeProfilesModal();
            else if (modalName === "village") closeVillageModal();
            else if (modalName === "catalog") closeCatalogModal();
            else if (modalName === "settings") closeSettingsModal();
            else if (modalName === "install") closeInstallModal();
            else if (modalName === "cell-menu") closeCellMenu();
            else if (modalName === "end") returnToMenu();
            return;
          }

          if (items.length === 0) return;
          if (action === "left" || action === "up") {
            state.modalFocusIdx = (state.modalFocusIdx - 1 + items.length) % items.length;
            audio.playSFX("cursor");
            refreshModalFocus();
          } else if (action === "right" || action === "down") {
            state.modalFocusIdx = (state.modalFocusIdx + 1) % items.length;
            audio.playSFX("cursor");
            refreshModalFocus();
          } else if (action === "confirm") {
            items[state.modalFocusIdx].click();
          }
          return;
        }

        // 2. Pantalla de Inicio (todos los botones navegables con flechas + OK)
        if (state.screen === "start") {
          const items = getFocusableItemsForContext("start");
          if (items.length === 0) return;
          if (action === "left" || action === "up") {
            state.modalFocusIdx = (state.modalFocusIdx - 1 + items.length) % items.length;
            audio.playSFX("cursor");
            refreshModalFocus();
          } else if (action === "right" || action === "down") {
            state.modalFocusIdx = (state.modalFocusIdx + 1) % items.length;
            audio.playSFX("cursor");
            refreshModalFocus();
          } else if (action === "confirm") {
            items[state.modalFocusIdx].click();
          }
          return;
        }

        // 3. Pantalla de Juego (HUD superior <-> Paisaje lógico <-> Barra inferior)
        if (action === "left") {
          audio.playSFX("cursor");
          if (state.navZone === "grid") {
            state.cursor.c = (state.cursor.c - 1 + state.cols) % state.cols;
          } else if (state.navZone === "hud") {
            state.hudFocusIdx = (state.hudFocusIdx - 1 + hudButtons.length) % hudButtons.length;
            updateHUD();
          } else if (state.navZone === "dock") {
            const count = state.selectedTower ? manageButtons.length : buildButtons.length;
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
            const count = state.selectedTower ? manageButtons.length : buildButtons.length;
            state.dockFocusIdx = (state.dockFocusIdx + 1) % count;
            updateDockUI();
          }
        } else if (action === "up") {
          audio.playSFX("cursor");
          if (state.navZone === "dock") {
            state.navZone = "grid";
            updateDockUI();
          } else if (state.navZone === "grid") {
            if (state.cursor.r > 0) {
              state.cursor.r -= 1;
            } else {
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
            if (state.cursor.r < state.rows - 1) {
              state.cursor.r += 1;
            } else {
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
              buildButtons[state.dockFocusIdx].click();
              state.navZone = "grid";
              updateDockUI();
            }
          } else {
            handleTileInteraction(state.cursor.c, state.cursor.r, true);
          }
        } else if (action === "back") {
          state.armedUnitType = null;
          state.movingTower = null;
          state.selectedTower = null;
          state.navZone = "grid";
          updateHUD();
          updateDockUI();
        }
      }

      window.addEventListener("keydown", (e) => {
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
          if (e.key === "1") placeTowerAt(state.cursor.c, state.cursor.r, "warrior");
          else if (e.key === "2") placeTowerAt(state.cursor.c, state.cursor.r, "lempira");
          else if (e.key === "3") placeTowerAt(state.cursor.c, state.cursor.r, "tower");
        }
      });

      const padState = { lastMoveTime: 0, prevButtons: [] };
      function pollGamepads(now) {
        if (!navigator.getGamepads) return;
        let pads;
        try { pads = navigator.getGamepads(); } catch (_) { return; }
        const gp = pads && (pads[0] || pads[1] || pads[2] || pads[3]);
        if (!gp) return;

        const pressed = (idx) => gp.buttons[idx] && gp.buttons[idx].pressed;
        const justPressed = (idx) => pressed(idx) && !padState.prevButtons[idx];

        if (justPressed(0) || justPressed(9)) dispatchNavAction("confirm");
        if (justPressed(1)) dispatchNavAction("back");

        const axX = gp.axes[0] || 0;
        const axY = gp.axes[1] || 0;
        if (now - padState.lastMoveTime > 175) {
          if (pressed(12) || axY < -0.55) { dispatchNavAction("up"); padState.lastMoveTime = now; }
          else if (pressed(13) || axY > 0.55) { dispatchNavAction("down"); padState.lastMoveTime = now; }
          else if (pressed(14) || axX < -0.55) { dispatchNavAction("left"); padState.lastMoveTime = now; }
          else if (pressed(15) || axX > 0.55) { dispatchNavAction("right"); padState.lastMoveTime = now; }
        }
        padState.prevButtons = gp.buttons.map(b => b.pressed);
      }

      /* =====================================================================
         CONEXIÓN DE EVENTOS DE BOTONES Y CANVAS
         ===================================================================== */
      btnStartGame.addEventListener("click", startGame);
      btnOpenProfiles.addEventListener("click", openProfilesModal);
      btnCloseProfiles.addEventListener("click", closeProfilesModal);
      btnOpenVillage.addEventListener("click", openVillageModal);
      btnCloseVillage.addEventListener("click", closeVillageModal);

      totemButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          audio.playSFX("cursor");
          state.newProfileTotem = btn.dataset.totem;
          totemButtons.forEach(b => b.classList.toggle("selected", b === btn));
        });
      });

      diffButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          audio.ensureContext();
          audio.playSFX("cursor");
          state.difficulty = btn.dataset.diff;
          renderStartScreenUI();
        });
      });

      btnOpenCatalogStart.addEventListener("click", openCatalogModal);
      btnOpenSettingsStart.addEventListener("click", openSettingsModal);
      btnOpenCatalogGame.addEventListener("click", openCatalogModal);
      btnOpenSettingsGame.addEventListener("click", openSettingsModal);
      btnBackMenu.addEventListener("click", returnToMenu);

      btnPauseToggle.addEventListener("click", () => {
        audio.playSFX("cursor");
        state.paused = !state.paused;
        updateHUD();
      });

      btnSpeedToggle.addEventListener("click", () => {
        audio.playSFX("cursor");
        state.gameSpeed = state.gameSpeed === 1 ? 2 : 1;
        updateHUD();
      });

      btnStoryOk.addEventListener("click", closeStoryModal);

      toggleTvTextBtn.addEventListener("click", () => {
        settings.tvLargeText = !settings.tvLargeText;
        applySettingsToUI();
        saveSettings();
        audio.playSFX("cursor");
      });

      toggleMusicBtn.addEventListener("click", () => {
        settings.musicEnabled = !settings.musicEnabled;
        if (settings.musicEnabled) audio.startMusic();
        applySettingsToUI();
        saveSettings();
        audio.playSFX("cursor");
      });

      volDownBtn.addEventListener("click", () => {
        settings.musicVolume = Math.max(0, settings.musicVolume - 10);
        applySettingsToUI();
        saveSettings();
        audio.playSFX("cursor");
      });

      volUpBtn.addEventListener("click", () => {
        settings.musicVolume = Math.min(100, settings.musicVolume + 10);
        if (settings.musicVolume > 0 && !settings.musicEnabled) {
          settings.musicEnabled = true;
          audio.startMusic();
        }
        applySettingsToUI();
        saveSettings();
        audio.playSFX("cursor");
      });

      toggleSfxBtn.addEventListener("click", () => {
        settings.sfxEnabled = !settings.sfxEnabled;
        applySettingsToUI();
        saveSettings();
        audio.playSFX("cursor");
      });

      toggleHintsBtn.addEventListener("click", () => {
        settings.showHints = !settings.showHints;
        applySettingsToUI();
        saveSettings();
        audio.playSFX("cursor");
      });

      btnDownloadZipSettings.addEventListener("click", exportSeparatedProjectZip);
      btnOpenInstallSettings.addEventListener("click", () => {
        closeSettingsModal();
        openInstallModal();
      });
      btnCloseSettings.addEventListener("click", closeSettingsModal);
      btnCloseSettingsX.addEventListener("click", closeSettingsModal);

      btnTriggerPwaInstall.addEventListener("click", async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice.catch(() => null);
        deferredInstallPrompt = null;
        closeInstallModal();
      });
      btnDismissInstall.addEventListener("click", closeInstallModal);
      btnCloseInstallX.addEventListener("click", closeInstallModal);
      btnNeverInstall.addEventListener("click", () => {
        try { localStorage.setItem("cerquin_hide_install", "1"); } catch (_) {}
        closeInstallModal();
      });

      buildButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const typeKey = btn.dataset.unit;
          state.armedUnitType = state.armedUnitType === typeKey ? null : typeKey;
          state.selectedTower = null;
          state.movingTower = null;
          closeCellMenu();
          updateDockUI();
          if (state.armedUnitType) {
            showToast(`Elige dónde colocar a ${UNIT_SPECS[typeKey].baseName}`);
          }
        });
      });

      btnUpgradeTower.addEventListener("click", upgradeSelectedTower);
      btnMoveTower.addEventListener("click", () => {
        if (!state.selectedTower) return;
        state.movingTower = state.selectedTower;
        state.selectedTower = null;
        updateDockUI();
        showToast("Toca una zona verde libre para trasladar al defensor");
      });
      btnRemoveTower.addEventListener("click", removeSelectedTower);
      btnCloseUpgrade.addEventListener("click", () => {
        state.selectedTower = null;
        updateDockUI();
      });

      canvas.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse" && state.armedUnitType) {
          const rect = canvas.getBoundingClientRect();
          const c = Math.floor((e.clientX - rect.left) / (rect.width / state.cols));
          const r = Math.floor((e.clientY - rect.top) / (rect.height / state.rows));
          if (c >= 0 && c < state.cols && r >= 0 && r < state.rows) {
            state.cursor = { c, r };
          }
        }
      });

      canvas.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (!cellActionMenu.classList.contains("hidden")) {
          closeCellMenu();
          return;
        }
        const rect = canvas.getBoundingClientRect();
        const c = Math.floor((e.clientX - rect.left) / (rect.width / state.cols));
        const r = Math.floor((e.clientY - rect.top) / (rect.height / state.rows));
        if (c >= 0 && c < state.cols && r >= 0 && r < state.rows) {
          handleTileInteraction(c, r, false);
        }
      });

      tabDefenders.addEventListener("click", () => {
        state.codexTab = "defenders";
        renderCodexEntries();
      });
      tabEnemies.addEventListener("click", () => {
        state.codexTab = "enemies";
        renderCodexEntries();
      });
      btnCloseCatalog.addEventListener("click", closeCatalogModal);

      btnModalNext.addEventListener("click", () => {
        if (state.selectedScenarioIdx + 1 < SCENARIOS.length) {
          state.selectedScenarioIdx += 1;
          resetGame();
        }
      });
      btnModalRetry.addEventListener("click", resetGame);
      btnModalHome.addEventListener("click", returnToMenu);

      function renderStaticMiniIcons() {
        const cW = document.getElementById("icon-warrior");
        if (cW) drawCartoonSprite(cW.getContext("2d"), "warrior", 36, 40, 62, { rank: 1 });
        const cL = document.getElementById("icon-lempira");
        if (cL) drawCartoonSprite(cL.getContext("2d"), "lempira", 36, 40, 62, { rank: 1 });
        const cT = document.getElementById("icon-tower");
        if (cT) drawCartoonSprite(cT.getContext("2d"), "tower", 36, 40, 62, { rank: 1 });
      }

      /* =====================================================================
         BUCLE PRINCIPAL DE ANIMACIÓN
         ===================================================================== */
      function gameLoop(timestamp) {
        if (!state.lastTimestamp) state.lastTimestamp = timestamp;
        const dt = Math.min(0.05, (timestamp - state.lastTimestamp) / 1000);
        state.lastTimestamp = timestamp;

        pollGamepads(timestamp);
        updateSimulation(dt);
        render();

        requestAnimationFrame(gameLoop);
      }

      // Inicialización
      setupTVBackProtection();
      loadAllStorage();
      buildOnScreenKeyboard();
      renderStaticMiniIcons();
      renderStartScreenUI();
      setupPWA();
      requestAnimationFrame(gameLoop);
    })();