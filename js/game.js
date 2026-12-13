/* === MODULE:GAME === */
    (() => {
      "use strict";
      const {
        LencaAudioEngine,
        SCENARIOS,
        ALLIED_CAPTAINS,
        UNIT_SPECS,
        ENEMY_SPECS,
        buildWavesForScenario,
        CODEX_DEFENDERS,
        CODEX_ENEMIES,
        drawAppEmblem,
        drawCartoonSprite
      } = window.CerquinApp;

      const audio = new LencaAudioEngine();

      /* =====================================================================
         5. ESTADO GLOBAL DE LA APLICACIÓN Y DEL JUEGO
         ===================================================================== */
      const settings = {
        musicEnabled: true,
        musicVolume: 50,
        sfxEnabled: true,
        showHints: true
      };

      const state = {
        screen: "start",
        selectedScenarioIdx: 0,
        cols: 14,
        rows: 8,
        waypoints: [],
        grid: [],
        decorations: [],

        lives: 12,
        cacao: 130,
        waves: [],
        waveIndex: 0,
        waveActive: false,
        gameSpeed: 1,
        gameOver: false,

        cursor: { c: 4, r: 3 },
        navZone: "grid",
        hudFocusIdx: 0,
        dockFocusIdx: 0,
        startFocusIdx: 0,
        settingsFocusIndex: 0,
        codexTab: "defenders",

        armedUnitType: null,
        selectedTower: null,
        movingTower: null,
        captainCounter: 0,

        towers: [],
        enemies: [],
        projectiles: [],
        particles: [],
        floatingTexts: [],
        spawnQueue: [],
        spawnTimer: 0,

        lastTimestamp: 0,
        pulseTime: 0
      };

      /* =====================================================================
         6. REFERENCIAS DOM
         ===================================================================== */
      const appRoot = document.getElementById("app");
      const startScreen = document.getElementById("start-screen");
      const gameScreen = document.getElementById("game-screen");
      const btnStartGame = document.getElementById("btn-start-game");
      const scenarioGrid = document.getElementById("scenario-grid");
      const scenarioCards = Array.from(scenarioGrid.querySelectorAll(".scenario-card"));

      const btnOpenCatalogStart = document.getElementById("btn-open-catalog-start");
      const btnOpenSettingsStart = document.getElementById("btn-open-settings-start");
      const btnOpenInstallStart = document.getElementById("btn-open-install-start");
      const btnDownloadZipStart = document.getElementById("btn-download-zip-start");

      const hudScenarioName = document.getElementById("hud-scenario-name");
      const hudLives = document.getElementById("hud-lives");
      const hudCacao = document.getElementById("hud-cacao");
      const hudWave = document.getElementById("hud-wave");
      const hudMaxWaves = document.getElementById("hud-max-waves");
      const pillLives = document.getElementById("pill-lives");
      const pillCacao = document.getElementById("pill-cacao");

      const btnWaveAction = document.getElementById("btn-wave-action");
      const waveBtnIcon = document.getElementById("wave-btn-icon");
      const waveBtnText = document.getElementById("wave-btn-text");
      const btnOpenCatalogGame = document.getElementById("btn-open-catalog-game");
      const btnOpenSettingsGame = document.getElementById("btn-open-settings-game");
      const btnBackMenu = document.getElementById("btn-back-menu");
      const hudButtons = [btnWaveAction, btnOpenCatalogGame, btnOpenSettingsGame, btnBackMenu];

      const canvasWrapper = document.getElementById("canvas-wrapper");
      const canvas = document.getElementById("game-canvas");
      const ctx = canvas.getContext("2d");
      const toastBanner = document.getElementById("toast-banner");

      const storyAlert = document.getElementById("story-alert");
      const storyAvatar = document.getElementById("story-avatar");
      const storySpeaker = document.getElementById("story-speaker");
      const storyMessage = document.getElementById("story-message");
      const btnCloseStory = document.getElementById("btn-close-story");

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

      const catalogModal = document.getElementById("catalog-modal");
      const tabDefenders = document.getElementById("tab-defenders");
      const tabEnemies = document.getElementById("tab-enemies");
      const codexGrid = document.getElementById("codex-grid");
      const btnCloseCatalog = document.getElementById("btn-close-catalog");

      const settingsModal = document.getElementById("settings-modal");
      const settingRows = Array.from(settingsModal.querySelectorAll(".setting-row"));
      const toggleMusicBtn = document.getElementById("toggle-music");
      const volDownBtn = document.getElementById("vol-down");
      const volUpBtn = document.getElementById("vol-up");
      const volDisplay = document.getElementById("vol-display");
      const toggleSfxBtn = document.getElementById("toggle-sfx");
      const toggleHintsBtn = document.getElementById("toggle-hints");
      const btnDownloadZipSettings = document.getElementById("btn-download-zip-settings");
      const btnOpenInstallSettings = document.getElementById("btn-open-install-settings");
      const btnCloseSettings = document.getElementById("btn-close-settings");

      const installModal = document.getElementById("install-modal");
      const installIconCanvas = document.getElementById("install-icon-canvas");
      const installManualSteps = document.getElementById("install-manual-steps");
      const btnTriggerPwaInstall = document.getElementById("btn-trigger-pwa-install");
      const btnDismissInstall = document.getElementById("btn-dismiss-install");
      const btnNeverInstall = document.getElementById("btn-never-install");
      const btnCloseInstallX = document.getElementById("btn-close-install-x");

      const endModal = document.getElementById("end-modal");
      const modalBadge = document.getElementById("modal-badge");
      const modalTitle = document.getElementById("modal-title");
      const modalBody = document.getElementById("modal-body");
      const btnModalNext = document.getElementById("btn-modal-next");
      const btnModalRetry = document.getElementById("btn-modal-retry");
      const btnModalHome = document.getElementById("btn-modal-home");

      window.CerquinApp.isFastSpeed = () => state.screen === "game" && state.gameSpeed === 2;

      let cellSize = 54;
      let toastTimeout = null;
      let storyTimeout = null;
      let deferredInstallPrompt = null;
      let cellMenuFocusIdx = 0;

      /* =====================================================================
         7. INSTALACIÓN COMO APLICACIÓN EN CELULAR (PWA MANIFEST + MODAL)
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
          return (
            window.matchMedia("(display-mode: standalone)").matches ||
            window.navigator.standalone === true
          );
        } catch (_) {
          return false;
        }
      }

      function isMobileDevice() {
        return (
          /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
          (navigator.maxTouchPoints > 1 && window.innerWidth < 1024)
        );
      }

      function openInstallModal() {
        audio.ensureContext();
        audio.playSFX("cursor");
        if (installIconCanvas) {
          drawAppEmblem(installIconCanvas.getContext("2d"), installIconCanvas.width);
        }
        if (deferredInstallPrompt) {
          btnTriggerPwaInstall.classList.remove("hidden");
        } else {
          btnTriggerPwaInstall.classList.add("hidden");
        }
        installManualSteps.classList.remove("hidden");
        installModal.classList.remove("hidden");
      }

      function closeInstallModal() {
        audio.playSFX("cursor");
        installModal.classList.add("hidden");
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
            description: "Videojuego educativo histórico sobre Lempira y la resistencia lenca en Honduras.",
            start_url: "./",
            display: "standalone",
            orientation: "any",
            background_color: "#1b2a1d",
            theme_color: "#273a29",
            icons: [
              { src: icon192, sizes: "192x192", type: "image/png", purpose: "any maskable" },
              { src: icon512, sizes: "512x512", type: "image/png", purpose: "any maskable" }
            ]
          };

          const manifestBlob = new Blob([JSON.stringify(manifestObj)], { type: "application/manifest+json" });
          const manifestLink = document.getElementById("pwa-manifest-link");
          if (manifestLink) manifestLink.href = URL.createObjectURL(manifestBlob);

          if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
            navigator.serviceWorker.register("sw.js").catch(() => {});
          }
        } catch (_) {}

        window.addEventListener("beforeinstallprompt", (e) => {
          e.preventDefault();
          deferredInstallPrompt = e;
          btnTriggerPwaInstall.classList.remove("hidden");
          let hideInstall = false;
          try { hideInstall = localStorage.getItem("cerquin_hide_install") === "1"; } catch (_) {}
          if (!isRunningStandalone() && !hideInstall) {
            openInstallModal();
          }
        });

        window.addEventListener("appinstalled", () => {
          deferredInstallPrompt = null;
          closeInstallModal();
          showToast("¡Aplicación instalada en tu dispositivo!");
        });

        let hideInstall = false;
        try { hideInstall = localStorage.getItem("cerquin_hide_install") === "1"; } catch (_) {}
        if (isMobileDevice() && !isRunningStandalone() && !hideInstall) {
          setTimeout(() => {
            if (state.screen === "start" && installModal.classList.contains("hidden")) {
              openInstallModal();
            }
          }, 900);
        }
      }

      /* =====================================================================
         8. EXPORTADOR DE CARPETA COMPLETA .ZIP (HTML, CSS, JS E IMÁGENES PNG)
         ===================================================================== */
      function buildCrc32Table() {
        const table = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
          let c = i;
          for (let k = 0; k < 8; k++) {
            c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
          }
          table[i] = c >>> 0;
        }
        return table;
      }

      const CRC32_TABLE = buildCrc32Table();

      function computeCrc32(bytes) {
        let crc = 0xFFFFFFFF;
        for (let i = 0; i < bytes.length; i++) {
          crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
        }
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

          const localHeader = new Uint8Array(30 + nameBytes.length);
          const lv = new DataView(localHeader.buffer);
          lv.setUint32(0, 0x04034b50, true);
          lv.setUint16(4, 20, true);
          lv.setUint16(6, 0x0800, true);
          lv.setUint16(8, 0, true);
          lv.setUint16(10, 0, true);
          lv.setUint16(12, 0x0021, true);
          lv.setUint32(14, crc, true);
          lv.setUint32(18, dataBytes.length, true);
          lv.setUint32(22, dataBytes.length, true);
          lv.setUint16(26, nameBytes.length, true);
          lv.setUint16(28, 0, true);
          localHeader.set(nameBytes, 30);

          localChunks.push(localHeader, dataBytes);

          const centralHeader = new Uint8Array(46 + nameBytes.length);
          const cv = new DataView(centralHeader.buffer);
          cv.setUint32(0, 0x02014b50, true);
          cv.setUint16(4, 20, true);
          cv.setUint16(6, 20, true);
          cv.setUint16(8, 0x0800, true);
          cv.setUint16(10, 0, true);
          cv.setUint16(12, 0, true);
          cv.setUint16(14, 0x0021, true);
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

          centralChunks.push(centralHeader);
          offset += localHeader.length + dataBytes.length;
        }

        const centralSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
        const eocd = new Uint8Array(22);
        const ev = new DataView(eocd.buffer);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(4, 0, true);
        ev.setUint16(6, 0, true);
        ev.setUint16(8, files.length, true);
        ev.setUint16(10, files.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, offset, true);
        ev.setUint16(20, 0, true);

        return new Blob([...localChunks, ...centralChunks, eocd], { type: "application/zip" });
      }

      function dataURLToUint8Array(dataURL) {
        const base64 = dataURL.split(",")[1];
        const bin = atob(base64);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return arr;
      }

      function renderSpritePngBytes(kind, rank = 1, size = 160) {
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const cctx = c.getContext("2d");
        drawCartoonSprite(cctx, kind, size * 0.5, size * 0.56, size * 0.86, { rank });
        return dataURLToUint8Array(c.toDataURL("image/png"));
      }

      function exportSeparatedProjectZip() {
        audio.ensureContext();
        audio.playSFX("build");
        showToast("Preparando carpeta ZIP con HTML, CSS, JS e imágenes PNG...");

        const cssText = (document.getElementById("main-styles")?.textContent || "").trim();
        const fullScript = document.getElementById("main-script")?.textContent || "";

        const mAudio = fullScript.indexOf("/* === MODULE:AUDIO === */");
        const mData = fullScript.indexOf("/* === MODULE:DATA === */");
        const mSprites = fullScript.indexOf("/* === MODULE:SPRITES === */");
        const mGame = fullScript.indexOf("/* === MODULE:GAME === */");

        const audioJs = fullScript.slice(mAudio, mData).trim();
        const dataJs = fullScript.slice(mData, mSprites).trim();
        const spritesJs = fullScript.slice(mSprites, mGame).trim();
        const gameJs = fullScript.slice(mGame).trim();

        const docClone = document.documentElement.cloneNode(true);
        const styleEl = docClone.querySelector("#main-styles");
        if (styleEl) {
          const linkCss = document.createElement("link");
          linkCss.rel = "stylesheet";
          linkCss.href = "css/styles.css";
          styleEl.replaceWith(linkCss);
        }
        const manifestEl = docClone.querySelector("#pwa-manifest-link");
        if (manifestEl) manifestEl.setAttribute("href", "manifest.json");
        const appleEl = docClone.querySelector("#apple-touch-icon-link");
        if (appleEl) appleEl.setAttribute("href", "assets/icon-192.png");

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

        const separatedHtml = "<!DOCTYPE html>\n" + docClone.outerHTML;

        const manifestJson = JSON.stringify(
          {
            name: "Guardianes de Cerquín: La Historia de Lempira",
            short_name: "Guardianes Cerquín",
            description: "Videojuego educativo sobre Lempira y la resistencia lenca en Honduras.",
            start_url: "./index.html",
            display: "standalone",
            orientation: "any",
            background_color: "#1b2a1d",
            theme_color: "#273a29",
            icons: [
              { src: "assets/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
              { src: "assets/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" }
            ]
          },
          null,
          2
        );

        const swJs = `const CACHE_NAME = "guardianes-cerquin-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/audio.js",
  "./js/data.js",
  "./js/sprites.js",
  "./js/game.js",
  "./manifest.json",
  "./assets/icon-192.png",
  "./assets/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
`;

        const readmeMd = `# Guardianes de Cerquín: La Historia de Lempira

## Estructura de la Carpeta
- \`index.html\`: Página principal del juego.
- \`css/styles.css\`: Estilos responsivos para celular, PC y Smart TV.
- \`js/audio.js\`: Motor de música pentatónica y efectos de sonido (Web Audio API).
- \`js/data.js\`: Escenarios históricos (Cerquín, Congolón, Coyocutena y Piedra Parada), rangos y tropas.
- \`js/sprites.js\`: Dibujante vectorial de personajes.
- \`js/game.js\`: Motor táctico, control por flechas/Bluetooth y soporte PWA.
- \`manifest.json\` y \`sw.js\`: Configuración para instalar como aplicación móvil (PWA).
- \`assets/\`: Íconos de la aplicación e imágenes PNG de cada personaje y tropa.
`;

        const zipEntries = [
          { path: "guardianes-de-cerquin/index.html", data: separatedHtml },
          { path: "guardianes-de-cerquin/css/styles.css", data: cssText },
          { path: "guardianes-de-cerquin/js/audio.js", data: audioJs },
          { path: "guardianes-de-cerquin/js/data.js", data: dataJs },
          { path: "guardianes-de-cerquin/js/sprites.js", data: spritesJs },
          { path: "guardianes-de-cerquin/js/game.js", data: gameJs },
          { path: "guardianes-de-cerquin/manifest.json", data: manifestJson },
          { path: "guardianes-de-cerquin/sw.js", data: swJs },
          { path: "guardianes-de-cerquin/README.md", data: readmeMd },
          { path: "guardianes-de-cerquin/assets/icon-192.png", data: dataURLToUint8Array(renderIconDataURL(192)) },
          { path: "guardianes-de-cerquin/assets/icon-512.png", data: dataURLToUint8Array(renderIconDataURL(512)) },
          { path: "guardianes-de-cerquin/assets/sprites/guerrero-lenca.png", data: renderSpritePngBytes("warrior", 1) },
          { path: "guardianes-de-cerquin/assets/sprites/arquero-cerquin.png", data: renderSpritePngBytes("warrior", 2) },
          { path: "guardianes-de-cerquin/assets/sprites/capitan-aliado.png", data: renderSpritePngBytes("warrior", 3) },
          { path: "guardianes-de-cerquin/assets/sprites/lempira.png", data: renderSpritePngBytes("lempira", 1) },
          { path: "guardianes-de-cerquin/assets/sprites/atalaya-vigia.png", data: renderSpritePngBytes("tower", 1) },
          { path: "guardianes-de-cerquin/assets/sprites/doncella-sierra.png", data: renderSpritePngBytes("maiden", 1) },
          { path: "guardianes-de-cerquin/assets/sprites/sabia-montana.png", data: renderSpritePngBytes("wise", 1) },
          { path: "guardianes-de-cerquin/assets/sprites/tropa-pie.png", data: renderSpritePngBytes("footman", 1) },
          { path: "guardianes-de-cerquin/assets/sprites/soldado-caballo.png", data: renderSpritePngBytes("cavalry", 1) },
          { path: "guardianes-de-cerquin/assets/sprites/arcabucero.png", data: renderSpritePngBytes("arquebusier", 1) },
          { path: "guardianes-de-cerquin/assets/sprites/emisario.png", data: renderSpritePngBytes("emissary", 1) },
          { path: "guardianes-de-cerquin/assets/sprites/alonso-de-caceres.png", data: renderSpritePngBytes("caceres", 1) }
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
        showToast("¡Carpeta ZIP descargada con todos los archivos e imágenes!");
      }

      function renderStaticMiniIcons() {
        const cW = document.getElementById("icon-warrior");
        if (cW) drawCartoonSprite(cW.getContext("2d"), "warrior", 32, 36, 56, { rank: 1 });
        const cL = document.getElementById("icon-lempira");
        if (cL) drawCartoonSprite(cL.getContext("2d"), "lempira", 32, 36, 56, { rank: 1 });
        const cT = document.getElementById("icon-tower");
        if (cT) drawCartoonSprite(cT.getContext("2d"), "tower", 32, 36, 56, { rank: 1 });
      }

      /* =====================================================================
         9. PERSISTENCIA Y CONFIGURACIÓN
         ===================================================================== */
      function loadSavedData() {
        try {
          const raw = localStorage.getItem("cerquin_settings_v2");
          if (raw) Object.assign(settings, JSON.parse(raw));
        } catch (_) {}
        applySettingsToEngineAndUI();
      }

      function saveSettings() {
        try {
          localStorage.setItem("cerquin_settings_v2", JSON.stringify(settings));
        } catch (_) {}
      }

      function applySettingsToEngineAndUI() {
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
      }

      function openSettingsModal() {
        audio.ensureContext();
        audio.playSFX("cursor");
        state.settingsFocusIndex = 0;
        updateSettingsModalFocus();
        settingsModal.classList.remove("hidden");
      }

      function closeSettingsModal() {
        audio.playSFX("cursor");
        settingsModal.classList.add("hidden");
        if (state.screen === "start") updateStartScreenFocus();
      }

      function adjustSettingByIndex(idx, dir) {
        audio.ensureContext();
        if (idx === 0) {
          settings.musicEnabled = !settings.musicEnabled;
          if (settings.musicEnabled) audio.startMusic();
        } else if (idx === 1) {
          const delta = dir !== 0 ? dir * 10 : 10;
          settings.musicVolume = Math.max(0, Math.min(100, settings.musicVolume + delta));
          if (settings.musicVolume > 0 && !settings.musicEnabled) {
            settings.musicEnabled = true;
            audio.startMusic();
          }
        } else if (idx === 2) {
          settings.sfxEnabled = !settings.sfxEnabled;
        } else if (idx === 3) {
          settings.showHints = !settings.showHints;
        } else if (idx === 4) {
          exportSeparatedProjectZip();
          return;
        } else if (idx === 5) {
          closeSettingsModal();
          return;
        }
        applySettingsToEngineAndUI();
        saveSettings();
        audio.playSFX("cursor");
      }

      function updateSettingsModalFocus() {
        settingRows.forEach((row, i) => row.classList.toggle("nav-focus", state.settingsFocusIndex === i));
        btnCloseSettings.style.boxShadow = state.settingsFocusIndex === 5 ? "0 0 0 4px var(--focus-ring)" : "";
      }

      /* =====================================================================
         10. CATÁLOGO DE PERSONAJES (CÓDICE DE LEMPIRA)
         ===================================================================== */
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
          info.innerHTML = `
            <strong>${item.name}</strong>
            <span class="codex-cost">${item.cost}</span>
            <p>${item.desc}</p>
          `;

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
      }

      function closeCatalogModal() {
        audio.playSFX("cursor");
        catalogModal.classList.add("hidden");
      }

      /* =====================================================================
         11. CONSTRUCCIÓN DE MAPA Y REINICIO DE ESCENARIO
         ===================================================================== */
      function selectScenario(idx) {
        state.selectedScenarioIdx = idx;
        scenarioCards.forEach((card, i) => card.classList.toggle("selected", i === idx));
      }

      function buildGridMap(scenario) {
        state.cols = scenario.cols;
        state.rows = scenario.rows;
        state.waypoints = scenario.waypoints;

        const grid = Array.from({ length: state.rows }, () => Array(state.cols).fill(0));
        for (let i = 0; i < state.waypoints.length - 1; i++) {
          const a = state.waypoints[i];
          const b = state.waypoints[i + 1];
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
        const last = state.waypoints[state.waypoints.length - 1];
        grid[last.r][last.c] = 2;
        state.grid = grid;

        state.decorations = [];
        for (let r = 0; r < state.rows; r++) {
          for (let c = 0; c < state.cols; c++) {
            if (grid[r][c] === 0 && ((r * 7 + c * 13) % 4 === 0)) {
              state.decorations.push({
                c,
                r,
                kind: (r + c) % 2 === 0 ? "flower" : "tuft",
                ox: ((c * 19) % 5) * 0.08 + 0.14,
                oy: ((r * 23) % 5) * 0.08 + 0.14
              });
            }
          }
        }
      }

      function resetGame() {
        const scenario = SCENARIOS[state.selectedScenarioIdx];
        buildGridMap(scenario);

        state.lives = scenario.startLives;
        state.cacao = scenario.startCacao;
        state.waves = buildWavesForScenario(state.selectedScenarioIdx);
        state.waveIndex = 0;
        state.waveActive = false;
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

        state.towers = [];
        state.enemies = [];
        state.projectiles = [];
        state.particles = [];
        state.floatingTexts = [];
        state.spawnQueue = [];
        state.spawnTimer = 0;

        closeCellMenu();
        storyAlert.classList.add("hidden");
        endModal.classList.add("hidden");

        hudScenarioName.textContent = scenario.shortName;
        hudMaxWaves.textContent = state.waves.length;

        updateHUD();
        updateDockUI();
        resizeCanvas();
        showToast(`${scenario.title} • Coloca tus defensores en la hierba verde`);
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
        state.startFocusIdx = 4;
        updateStartScreenFocus();
      }

      /* =====================================================================
         12. REDIMENSIONADO RESPONSIVO SIN SCROLL
         ===================================================================== */
      function resizeCanvas() {
        if (state.screen !== "game") return;
        const rect = canvasWrapper.getBoundingClientRect();
        const availW = Math.max(240, rect.width - 14);
        const availH = Math.max(150, rect.height - 14);

        const maxCellW = Math.floor(availW / state.cols);
        const maxCellH = Math.floor(availH / state.rows);
        cellSize = Math.max(20, Math.min(maxCellW, maxCellH));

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
         13. INTERFAZ HUD, MENÚ FLOTANTE Y BARRA INFERIOR
         ===================================================================== */
      function showToast(msg) {
        toastBanner.textContent = msg;
        toastBanner.classList.add("visible");
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => toastBanner.classList.remove("visible"), 2600);
      }

      function showStoryMessage(storyObj) {
        if (!storyObj) return;
        storySpeaker.textContent = storyObj.speaker;
        storyMessage.textContent = storyObj.text;
        drawCartoonSprite(storyAvatar.getContext("2d"), storyObj.avatar, 40, 46, 68, { rank: 1 });
        storyAlert.classList.remove("hidden");
        clearTimeout(storyTimeout);
        storyTimeout = setTimeout(() => storyAlert.classList.add("hidden"), 6500);
      }

      function flashStat(el, cls) {
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
      }

      function updateHUD() {
        hudLives.textContent = state.lives;
        hudCacao.textContent = state.cacao;
        hudWave.textContent = Math.min(state.waveIndex + 1, state.waves.length);

        if (!state.waveActive) {
          btnWaveAction.classList.remove("speed-active");
          waveBtnIcon.textContent = "▶";
          waveBtnText.textContent = `Oleada ${state.waveIndex + 1}`;
        } else if (state.gameSpeed === 1) {
          btnWaveAction.classList.remove("speed-active");
          waveBtnIcon.textContent = "⏩";
          waveBtnText.textContent = "Vel. x1";
        } else {
          btnWaveAction.classList.add("speed-active");
          waveBtnIcon.textContent = "⚡";
          waveBtnText.textContent = "Vel. x2";
        }

        hudButtons.forEach((btn, idx) => {
          btn.classList.toggle("nav-focus", state.navZone === "hud" && state.hudFocusIdx === idx);
        });
      }

      function getTowerRankSpec(tower) {
        return UNIT_SPECS[tower.type].ranks[tower.rank - 1];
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
            btnUpgradeTower.textContent = `⬆ ${nextSpec.title} (${nextSpec.upgradeCost || curSpec.upgradeCost} 🌰)`;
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

      /* =====================================================================
         14. MENÚ FLOTANTE SOBRE CASILLA (PARA RUEDA DE DIRECCIONES + OK)
         ===================================================================== */
      function openCellMenu(c, r) {
        const existing = getTowerAt(c, r);
        const cellType = state.grid[r][c];
        cellMenuOptions.innerHTML = "";
        cellMenuFocusIdx = 0;

        if (existing) {
          cellMenuTitle.textContent = `${existing.displayName} (Rango ${existing.rank})`;
          const curSpec = getTowerRankSpec(existing);
          const nextSpec = getTowerNextRankSpec(existing);

          if (nextSpec) {
            addCellMenuOption(
              `⬆ Mejorar: ${nextSpec.title}`,
              `${curSpec.upgradeCost} 🌰`,
              false,
              () => {
                state.selectedTower = existing;
                upgradeSelectedTower();
                closeCellMenu();
              }
            );
          }

          addCellMenuOption("⇄ Mover a otra casilla", "", false, () => {
            state.movingTower = existing;
            state.selectedTower = null;
            closeCellMenu();
            updateDockUI();
            showToast("Elige una casilla verde libre y pulsa OK para mover");
          });

          const refund = Math.floor(existing.totalInvested * 0.6);
          addCellMenuOption(`✕ Quitar defensor`, `+${refund} 🌰`, false, () => {
            state.selectedTower = existing;
            removeSelectedTower();
            closeCellMenu();
          });

          addCellMenuOption("Cancelar", "", true, () => closeCellMenu());
        } else if (cellType === 0) {
          cellMenuTitle.textContent = `Desplegar Defensor (${state.cacao} 🌰)`;

          addCellMenuOption("Guerrero Lenca", "25 🌰", false, () => {
            placeTowerAt(c, r, "warrior");
            closeCellMenu();
          });
          addCellMenuOption("Lempira", "85 🌰", false, () => {
            placeTowerAt(c, r, "lempira");
            closeCellMenu();
          });
          addCellMenuOption("Atalaya de Vigía (2× Caballos)", "95 🌰", false, () => {
            placeTowerAt(c, r, "tower");
            closeCellMenu();
          });
          addCellMenuOption("Cancelar", "", true, () => closeCellMenu());
        } else {
          return;
        }

        const wrapRect = canvasWrapper.getBoundingClientRect();
        const canRect = canvas.getBoundingClientRect();
        const offsetX = canRect.left - wrapRect.left;
        const offsetY = canRect.top - wrapRect.top;

        let left = offsetX + (c + 0.5) * cellSize - 98;
        let top = offsetY + r * cellSize - 10;
        left = Math.max(8, Math.min(wrapRect.width - 215, left));
        top = Math.max(8, Math.min(wrapRect.height - 190, top));

        cellActionMenu.style.left = `${left}px`;
        cellActionMenu.style.top = `${top}px`;
        cellActionMenu.classList.remove("hidden");
        updateCellMenuFocus();
      }

      function addCellMenuOption(label, rightTag, isCancel, onSelect) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cell-menu-btn" + (isCancel ? " cancel" : "");
        btn.innerHTML = rightTag ? `<span>${label}</span><strong>${rightTag}</strong>` : `<span>${label}</span>`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          onSelect();
        });
        cellMenuOptions.appendChild(btn);
      }

      function updateCellMenuFocus() {
        const btns = Array.from(cellMenuOptions.querySelectorAll(".cell-menu-btn"));
        btns.forEach((b, i) => b.classList.toggle("nav-focus", i === cellMenuFocusIdx));
      }

      function closeCellMenu() {
        cellActionMenu.classList.add("hidden");
      }

      /* =====================================================================
         15. ACCIONES SOBRE DEFENSORES (COLOCAR, MEJORAR, MOVER, QUITAR)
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
          showToast("Esa casilla ya está ocupada");
          return false;
        }
        const spec = UNIT_SPECS[typeKey];
        if (state.cacao < spec.cost) {
          showToast(`Necesitas ${spec.cost} semillas de cacao`);
          flashStat(pillCacao, "flash-damage");
          return false;
        }

        state.cacao -= spec.cost;
        const r1 = spec.ranks[0];
        const tower = {
          c,
          r,
          type: typeKey,
          rank: 1,
          displayName: r1.title,
          hp: r1.maxHp,
          maxHp: r1.maxHp,
          totalInvested: spec.cost,
          cooldown: 0,
          aimAngle: 0,
          distractTimer: 0
        };
        state.towers.push(tower);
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
          showToast("Este defensor ya alcanzó su máximo rango");
          return;
        }
        const cost = curSpec.upgradeCost;
        if (state.cacao < cost) {
          showToast(`Necesitas ${cost} semillas de cacao para subir de rango`);
          flashStat(pillCacao, "flash-damage");
          return;
        }

        state.cacao -= cost;
        t.rank += 1;
        t.totalInvested += cost;
        t.maxHp = nextSpec.maxHp;
        t.hp = nextSpec.maxHp;

        if (t.type === "warrior" && t.rank === 3) {
          const captainName = ALLIED_CAPTAINS[state.captainCounter % ALLIED_CAPTAINS.length];
          state.captainCounter++;
          t.displayName = `Capitán ${captainName}`;
        } else {
          t.displayName = nextSpec.title;
        }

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
            audio.playSFX("build");
            spawnRingParticles(c + 0.5, r + 0.5, "#7be86b", 12);
            showToast(`${state.movingTower.displayName} trasladado`);
            state.movingTower = null;
            updateDockUI();
          } else {
            showToast("Elige una casilla verde vacía para moverlo");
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
         16. CONTROL DE OLEADAS Y EVENTOS DE PERSONAJES COMPLEMENTARIOS
         ===================================================================== */
      function startNextWave() {
        audio.ensureContext();
        if (settings.musicEnabled) audio.startMusic();
        if (state.gameOver) return;

        if (state.waveActive) {
          state.gameSpeed = state.gameSpeed === 1 ? 2 : 1;
          audio.playSFX("cursor");
          updateHUD();
          return;
        }

        if (state.waveIndex >= state.waves.length) return;

        const waveObj = state.waves[state.waveIndex];
        if (waveObj.story) {
          showStoryMessage(waveObj.story);
          if (waveObj.story.avatar === "wise") {
            let healed = 0;
            for (const t of state.towers) {
              if (t.hp < t.maxHp) {
                t.hp = Math.min(t.maxHp, t.hp + 35);
                healed++;
              }
            }
            if (healed > 0) showToast("La Sabia de la Montaña curó a tus guerreros");
          }
        }

        const queue = [];
        for (const g of waveObj.groups) {
          const spec = ENEMY_SPECS[g.type];
          for (let i = 0; i < g.count; i++) {
            queue.push({
              type: g.type,
              hp: Math.round(spec.baseHp * g.scale),
              maxHp: Math.round(spec.baseHp * g.scale),
              speed: spec.speed,
              reward: spec.reward,
              delay: g.interval
            });
          }
        }

        state.spawnQueue = queue;
        state.spawnTimer = 0.25;
        state.waveActive = true;
        audio.playSFX("build");
        updateHUD();
      }

      /* =====================================================================
         17. SIMULACIÓN DE BATALLA (DEFENSORES, ENEMIGOS, ARCABUCEROS, EMISARIOS)
         ===================================================================== */
      function spawnEnemy(spec) {
        const start = state.waypoints[0];
        state.enemies.push({
          type: spec.type,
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
        const simDt = dt * state.gameSpeed;

        if (state.waveActive && state.spawnQueue.length > 0) {
          state.spawnTimer -= simDt;
          if (state.spawnTimer <= 0) {
            const next = state.spawnQueue.shift();
            spawnEnemy(next);
            state.spawnTimer = next.delay;
          }
        }

        for (let i = state.enemies.length - 1; i >= 0; i--) {
          const e = state.enemies[i];
          const eSpec = ENEMY_SPECS[e.type];
          e.walkPhase += simDt * (eSpec.isCavalry ? 12 : 8);
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - simDt * 4);

          if (e.type === "emissary") {
            for (const t of state.towers) {
              if (Math.hypot(t.c + 0.5 - e.x, t.r + 0.5 - e.y) <= eSpec.distractRadius) {
                t.distractTimer = 0.6;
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
                  showToast(`¡${nearestTower.displayName} fue derrotado por un arcabucero!`);
                }
              }
            }
          }

          const wp = state.waypoints[e.waypointIndex];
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
            e.waypointIndex++;
            if (e.waypointIndex >= state.waypoints.length) {
              state.enemies.splice(i, 1);
              const loss = e.type === "caceres" ? 3 : 1;
              state.lives = Math.max(0, state.lives - loss);
              audio.playSFX("damage");
              flashStat(pillLives, "flash-damage");
              spawnRingParticles(tx, ty, "#ff6b6b", 14);
              addFloatingText(tx, ty - 0.3, `-${loss} 🛡️`, "#ff8a8a");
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
              const isCav = ENEMY_SPECS[target.type].isCavalry;
              const mult = (isCav && rSpec.cavalryMultiplier) ? rSpec.cavalryMultiplier : 1;
              const dmg = Math.round(rSpec.damage * mult);

              audio.playSFX(rSpec.projKind === "spear" ? "spear" : rSpec.projKind === "stone" ? "stone" : "arrow");
              state.projectiles.push({
                x: cx,
                y: cy,
                target,
                speed: rSpec.projSpeed,
                damage: dmg,
                kind: rSpec.projKind,
                isBonus: mult > 1,
                angle: t.aimAngle
              });
            }
          }
        }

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

        if (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) {
          state.waveActive = false;
          state.gameSpeed = 1;
          if (state.waveIndex + 1 >= state.waves.length) {
            triggerEndGame(true);
          } else {
            state.waveIndex++;
            const bonus = 30;
            state.cacao += bonus;
            audio.playSFX("cacao");
            updateHUD();
            updateDockUI();
            showToast(`¡Oleada superada! +${bonus} semillas de cacao`);
          }
        }
      }

      function triggerEndGame(victory) {
        state.gameOver = true;
        state.waveActive = false;
        closeCellMenu();
        endModal.classList.remove("hidden");
        const sc = SCENARIOS[state.selectedScenarioIdx];

        if (victory) {
          audio.playSFX("victory");
          modalBadge.textContent = "🏆";
          modalTitle.textContent = `¡Victoria en ${sc.shortName}!`;
          modalBody.textContent = `Has defendido con honor ${sc.title}. La unión de los pueblos lencas y el liderazgo de Lempira protegen nuestras montañas.`;
          btnModalNext.classList.toggle("hidden", state.selectedScenarioIdx >= SCENARIOS.length - 1);
        } else {
          audio.playSFX("damage");
          modalBadge.textContent = "🛡️";
          modalTitle.textContent = "¡Reagrupemos las fuerzas!";
          modalBody.textContent = "Las tropas llegaron al Peñón. Sube de rango a tus Guerreros Lencas para resistir los arcabuces y usa Atalayas contra la caballería.";
          btnModalNext.classList.add("hidden");
        }
      }

      /* =====================================================================
         18. RENDERIZADO DEL TABLERO EN CANVAS
         ===================================================================== */
      function drawBoard() {
        const s = cellSize;

        for (let r = 0; r < state.rows; r++) {
          for (let c = 0; c < state.cols; c++) {
            const x = c * s;
            const y = r * s;
            const cellType = state.grid[r][c];

            if (cellType === 0) {
              ctx.fillStyle = (r + c) % 2 === 0 ? "#5e9447" : "#568a40";
              ctx.fillRect(x, y, s, s);
              ctx.strokeStyle = "rgba(255, 248, 220, 0.14)";
              ctx.lineWidth = 1;
              ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
            } else {
              ctx.fillStyle = "#d4a66a";
              ctx.fillRect(x, y, s, s);
              ctx.fillStyle = "#dfb57d";
              ctx.fillRect(x + s * 0.12, y + s * 0.12, s * 0.76, s * 0.76);
            }
          }
        }

        for (const d of state.decorations) {
          if (getTowerAt(d.c, d.r)) continue;
          const dx = (d.c + d.ox) * s;
          const dy = (d.r + d.oy) * s;
          if (d.kind === "flower") {
            ctx.fillStyle = "#ffd95a";
            ctx.beginPath();
            ctx.arc(dx, dy, s * 0.045, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.strokeStyle = "#3c6b2b";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(dx, dy + s * 0.05);
            ctx.lineTo(dx - s * 0.03, dy - s * 0.03);
            ctx.moveTo(dx, dy + s * 0.05);
            ctx.lineTo(dx + s * 0.03, dy - s * 0.03);
            ctx.stroke();
          }
        }

        const goal = state.waypoints[state.waypoints.length - 1];
        const gx = goal.c * s;
        const gy = goal.r * s;
        ctx.save();
        ctx.fillStyle = "#7c7365";
        ctx.strokeStyle = "#2c1e12";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx + s * 0.1, gy + s * 0.88);
        ctx.lineTo(gx + s * 0.25, gy + s * 0.28);
        ctx.lineTo(gx + s * 0.58, gy + s * 0.15);
        ctx.lineTo(gx + s * 0.88, gy + s * 0.36);
        ctx.lineTo(gx + s * 0.92, gy + s * 0.88);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#e63946";
        ctx.beginPath();
        ctx.moveTo(gx + s * 0.58, gy + s * 0.05);
        ctx.lineTo(gx + s * 0.82, gy + s * 0.12);
        ctx.lineTo(gx + s * 0.58, gy + s * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      function drawRangesAndTowers() {
        const s = cellSize;

        if (state.selectedTower) {
          const t = state.selectedTower;
          const rSpec = getTowerRankSpec(t);
          ctx.save();
          ctx.fillStyle = "rgba(255, 232, 117, 0.2)";
          ctx.strokeStyle = "#ffe047";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc((t.c + 0.5) * s, (t.r + 0.5) * s, rSpec.range * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        for (const t of state.towers) {
          const cx = (t.c + 0.5) * s;
          const cy = (t.r + 0.5) * s;
          drawCartoonSprite(ctx, t.type, cx, cy, s * 0.92, {
            rank: t.rank,
            aimAngle: t.aimAngle
          });

          if (t.hp < t.maxHp) {
            const bw = s * 0.62;
            const bh = 4;
            const ratio = Math.max(0, t.hp / t.maxHp);
            ctx.fillStyle = "rgba(0,0,0,0.75)";
            ctx.fillRect(cx - bw / 2, cy - s * 0.44, bw, bh);
            ctx.fillStyle = "#52d652";
            ctx.fillRect(cx - bw / 2, cy - s * 0.44, bw * ratio, bh);
          }

          if (t.distractTimer > 0) {
            ctx.fillStyle = "#ffe047";
            ctx.font = `900 ${Math.max(10, Math.floor(s * 0.22))}px sans-serif`;
            ctx.textAlign = "center";
            ctx.fillText("?", cx, cy - s * 0.46);
          }
        }
      }

      function drawEnemiesAndProjectiles() {
        const s = cellSize;

        for (const e of state.enemies) {
          const ex = e.x * s;
          const ey = e.y * s;
          drawCartoonSprite(ctx, e.type, ex, ey, s * 0.92, {
            phase: e.walkPhase,
            hitFlash: e.hitFlash
          });

          const bw = s * 0.6;
          const bh = Math.max(4, s * 0.08);
          const ratio = Math.max(0, e.hp / e.maxHp);
          ctx.fillStyle = "rgba(18, 18, 18, 0.78)";
          ctx.fillRect(ex - bw / 2, ey - s * 0.46, bw, bh);
          ctx.fillStyle = ratio > 0.5 ? "#52d652" : ratio > 0.25 ? "#ffca3a" : "#ff595e";
          ctx.fillRect(ex - bw / 2 + 1, ey - s * 0.46 + 1, (bw - 2) * ratio, bh - 2);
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
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-s * 0.18, 0);
            ctx.lineTo(s * 0.18, 0);
            ctx.stroke();
          } else {
            ctx.strokeStyle = p.kind === "lempira_arrow" ? "#ffd95a" : "#ffffff";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-s * 0.14, 0);
            ctx.lineTo(s * 0.14, 0);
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
          ctx.font = `900 ${Math.max(12, Math.floor(s * 0.22))}px sans-serif`;
          ctx.textAlign = "center";
          ctx.strokeStyle = "#2c1e12";
          ctx.lineWidth = 3;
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
        const pad = 2.5 + pulse * 1.5;

        ctx.save();
        ctx.strokeStyle = state.navZone === "grid" ? "#ffe047" : "rgba(255, 224, 71, 0.45)";
        ctx.lineWidth = state.navZone === "grid" ? 3.5 : 2;
        ctx.strokeRect(x + pad, y + pad, s - pad * 2, s - pad * 2);
        ctx.restore();
      }

      function render() {
        if (state.screen !== "game") return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawBoard();
        drawRangesAndTowers();
        drawEnemiesAndProjectiles();
        drawHybridCursor();
      }

      /* =====================================================================
         19. CONTROL UNIVERSAL (TOQUE, RATÓN, FLECHAS + OK Y GAMEPAD BLUETOOTH)
         ===================================================================== */
      function updateStartScreenFocus() {
        scenarioCards.forEach((c, i) => c.classList.toggle("nav-focus", state.startFocusIdx === i));
        btnStartGame.classList.toggle("nav-focus", state.startFocusIdx === 4);
        btnOpenCatalogStart.classList.toggle("nav-focus", state.startFocusIdx === 5);
        btnOpenSettingsStart.classList.toggle("nav-focus", state.startFocusIdx === 6);
        btnOpenInstallStart.classList.toggle("nav-focus", state.startFocusIdx === 7);
        btnDownloadZipStart.classList.toggle("nav-focus", state.startFocusIdx === 8);
      }

      function dispatchNavAction(action) {
        audio.ensureContext();

        if (!installModal.classList.contains("hidden")) {
          if (action === "confirm" && !btnTriggerPwaInstall.classList.contains("hidden")) {
            btnTriggerPwaInstall.click();
          } else if (action === "confirm" || action === "back") {
            closeInstallModal();
          }
          return;
        }

        if (!storyAlert.classList.contains("hidden") && (action === "confirm" || action === "back")) {
          storyAlert.classList.add("hidden");
          return;
        }

        if (!catalogModal.classList.contains("hidden")) {
          if (action === "left" || action === "right") {
            state.codexTab = state.codexTab === "defenders" ? "enemies" : "defenders";
            audio.playSFX("cursor");
            renderCodexEntries();
          } else if (action === "confirm" || action === "back") {
            closeCatalogModal();
          }
          return;
        }

        if (!settingsModal.classList.contains("hidden")) {
          if (action === "up") {
            state.settingsFocusIndex = (state.settingsFocusIndex - 1 + 6) % 6;
            audio.playSFX("cursor");
            updateSettingsModalFocus();
          } else if (action === "down") {
            state.settingsFocusIndex = (state.settingsFocusIndex + 1) % 6;
            audio.playSFX("cursor");
            updateSettingsModalFocus();
          } else if (action === "left") {
            adjustSettingByIndex(state.settingsFocusIndex, -1);
          } else if (action === "right" || action === "confirm") {
            adjustSettingByIndex(state.settingsFocusIndex, 1);
          } else if (action === "back") {
            closeSettingsModal();
          }
          return;
        }

        if (!endModal.classList.contains("hidden")) {
          if (action === "confirm") {
            if (!btnModalNext.classList.contains("hidden")) btnModalNext.click();
            else resetGame();
          } else if (action === "back") {
            returnToMenu();
          }
          return;
        }

        if (state.screen === "start") {
          if (action === "left") {
            state.startFocusIdx = (state.startFocusIdx - 1 + 9) % 9;
            if (state.startFocusIdx < 4) selectScenario(state.startFocusIdx);
            audio.playSFX("cursor");
            updateStartScreenFocus();
          } else if (action === "right") {
            state.startFocusIdx = (state.startFocusIdx + 1) % 9;
            if (state.startFocusIdx < 4) selectScenario(state.startFocusIdx);
            audio.playSFX("cursor");
            updateStartScreenFocus();
          } else if (action === "down") {
            state.startFocusIdx = state.startFocusIdx < 4 ? 4 : 0;
            audio.playSFX("cursor");
            updateStartScreenFocus();
          } else if (action === "up") {
            state.startFocusIdx = state.startFocusIdx === 4 ? 0 : 4;
            audio.playSFX("cursor");
            updateStartScreenFocus();
          } else if (action === "confirm") {
            if (state.startFocusIdx < 4) {
              selectScenario(state.startFocusIdx);
              state.startFocusIdx = 4;
              updateStartScreenFocus();
            } else if (state.startFocusIdx === 4) {
              startGame();
            } else if (state.startFocusIdx === 5) {
              openCatalogModal();
            } else if (state.startFocusIdx === 6) {
              openSettingsModal();
            } else if (state.startFocusIdx === 7) {
              openInstallModal();
            } else if (state.startFocusIdx === 8) {
              exportSeparatedProjectZip();
            }
          }
          return;
        }

        if (!cellActionMenu.classList.contains("hidden")) {
          const btns = Array.from(cellMenuOptions.querySelectorAll(".cell-menu-btn"));
          if (action === "up") {
            cellMenuFocusIdx = (cellMenuFocusIdx - 1 + btns.length) % btns.length;
            audio.playSFX("cursor");
            updateCellMenuFocus();
          } else if (action === "down") {
            cellMenuFocusIdx = (cellMenuFocusIdx + 1) % btns.length;
            audio.playSFX("cursor");
            updateCellMenuFocus();
          } else if (action === "confirm") {
            if (btns[cellMenuFocusIdx]) btns[cellMenuFocusIdx].click();
          } else if (action === "back") {
            closeCellMenu();
          }
          return;
        }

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
        if (state.screen === "game") {
          if (e.key === "1") { placeTowerAt(state.cursor.c, state.cursor.r, "warrior"); }
          else if (e.key === "2") { placeTowerAt(state.cursor.c, state.cursor.r, "lempira"); }
          else if (e.key === "3") { placeTowerAt(state.cursor.c, state.cursor.r, "tower"); }
          else if (e.key === "w" || e.key === "W") { startNextWave(); }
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
         20. EVENTOS DE RATÓN Y TOQUE TÁCTIL
         ===================================================================== */
      scenarioCards.forEach((card, idx) => {
        card.addEventListener("click", () => {
          audio.ensureContext();
          audio.playSFX("cursor");
          selectScenario(idx);
        });
      });

      btnStartGame.addEventListener("click", startGame);
      btnOpenCatalogStart.addEventListener("click", openCatalogModal);
      btnOpenSettingsStart.addEventListener("click", openSettingsModal);
      btnOpenInstallStart.addEventListener("click", openInstallModal);
      btnDownloadZipStart.addEventListener("click", exportSeparatedProjectZip);

      btnOpenCatalogGame.addEventListener("click", openCatalogModal);
      btnOpenSettingsGame.addEventListener("click", openSettingsModal);
      btnBackMenu.addEventListener("click", returnToMenu);
      btnWaveAction.addEventListener("click", startNextWave);
      btnCloseStory.addEventListener("click", () => storyAlert.classList.add("hidden"));

      btnOpenInstallSettings.addEventListener("click", () => {
        closeSettingsModal();
        openInstallModal();
      });
      btnDownloadZipSettings.addEventListener("click", exportSeparatedProjectZip);

      btnTriggerPwaInstall.addEventListener("click", async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice.catch(() => null);
        deferredInstallPrompt = null;
        closeInstallModal();
        if (choice && choice.outcome === "accepted") {
          showToast("Instalando Guardianes de Cerquín...");
        }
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
            showToast(`Toca una casilla verde para colocar ${UNIT_SPECS[typeKey].baseName}`);
          }
        });
      });

      btnUpgradeTower.addEventListener("click", upgradeSelectedTower);
      btnMoveTower.addEventListener("click", () => {
        if (!state.selectedTower) return;
        state.movingTower = state.selectedTower;
        state.selectedTower = null;
        updateDockUI();
        showToast("Toca una casilla verde libre para mover el defensor");
      });
      btnRemoveTower.addEventListener("click", removeSelectedTower);
      btnCloseUpgrade.addEventListener("click", () => {
        state.selectedTower = null;
        updateDockUI();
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
      btnCloseSettings.addEventListener("click", closeSettingsModal);

      toggleMusicBtn.addEventListener("click", () => adjustSettingByIndex(0, 1));
      volDownBtn.addEventListener("click", () => adjustSettingByIndex(1, -1));
      volUpBtn.addEventListener("click", () => adjustSettingByIndex(1, 1));
      toggleSfxBtn.addEventListener("click", () => adjustSettingByIndex(2, 1));
      toggleHintsBtn.addEventListener("click", () => adjustSettingByIndex(3, 1));

      btnModalNext.addEventListener("click", () => {
        if (state.selectedScenarioIdx + 1 < SCENARIOS.length) {
          selectScenario(state.selectedScenarioIdx + 1);
          resetGame();
        }
      });
      btnModalRetry.addEventListener("click", resetGame);
      btnModalHome.addEventListener("click", returnToMenu);

      /* =====================================================================
         21. BUCLE PRINCIPAL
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

      // Inicialización segura
      setupPWA();
      loadSavedData();
      renderStaticMiniIcons();
      updateStartScreenFocus();
      requestAnimationFrame(gameLoop);
    })();