/* === MODULE:SPRITES === */
    (() => {
      "use strict";
      window.CerquinApp = window.CerquinApp || {};

      /* =====================================================================
         4. DIBUJANTE VECTORIAL DE CARICATURAS E ÍCONO DE APLICACIÓN
         ===================================================================== */
      function drawAppEmblem(cctx, size) {
        cctx.save();
        const grad = cctx.createLinearGradient(0, 0, size, size);
        grad.addColorStop(0, "#4b7a44");
        grad.addColorStop(1, "#1f371d");
        cctx.fillStyle = grad;
        cctx.fillRect(0, 0, size, size);

        cctx.strokeStyle = "#f5b82e";
        cctx.lineWidth = Math.max(4, size * 0.045);
        cctx.strokeRect(cctx.lineWidth * 0.5, cctx.lineWidth * 0.5, size - cctx.lineWidth, size - cctx.lineWidth);

        cctx.fillStyle = "rgba(255, 217, 90, 0.28)";
        cctx.beginPath();
        cctx.arc(size * 0.5, size * 0.44, size * 0.3, 0, Math.PI * 2);
        cctx.fill();

        cctx.fillStyle = "#d9a45b";
        cctx.strokeStyle = "#2c1e12";
        cctx.lineWidth = Math.max(3, size * 0.03);
        cctx.lineJoin = "round";
        cctx.beginPath();
        cctx.moveTo(size * 0.12, size * 0.82);
        cctx.lineTo(size * 0.31, size * 0.34);
        cctx.lineTo(size * 0.48, size * 0.52);
        cctx.lineTo(size * 0.66, size * 0.24);
        cctx.lineTo(size * 0.88, size * 0.82);
        cctx.closePath();
        cctx.fill();
        cctx.stroke();

        cctx.strokeStyle = "#ffd95a";
        cctx.lineWidth = Math.max(3, size * 0.035);
        cctx.lineCap = "round";
        cctx.beginPath();
        cctx.moveTo(size * 0.22, size * 0.22);
        cctx.lineTo(size * 0.78, size * 0.78);
        cctx.moveTo(size * 0.78, size * 0.22);
        cctx.lineTo(size * 0.22, size * 0.78);
        cctx.stroke();
        cctx.restore();
      }

      function drawCartoonSprite(cctx, kind, cx, cy, size, options = {}) {
        const rank = options.rank || 1;
        const phase = options.phase || 0;
        const aimAngle = options.aimAngle || 0;
        const hitFlash = options.hitFlash || 0;
        const isSlowed = options.isSlowed || false;

        cctx.save();
        cctx.translate(cx, cy);

        cctx.fillStyle = "rgba(0, 0, 0, 0.24)";
        cctx.beginPath();
        cctx.ellipse(0, size * 0.34, size * 0.28, size * 0.1, 0, 0, Math.PI * 2);
        cctx.fill();

        if (kind === "tower") {
          const isLv2 = rank >= 2;
          cctx.fillStyle = isLv2 ? "#8d6e4c" : "#9c6b3b";
          cctx.strokeStyle = "#2c1e12";
          cctx.lineWidth = 2;

          cctx.beginPath();
          cctx.moveTo(-size * 0.24, size * 0.34);
          cctx.lineTo(-size * 0.16, -size * 0.08);
          cctx.lineTo(size * 0.16, -size * 0.08);
          cctx.lineTo(size * 0.24, size * 0.34);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          cctx.strokeStyle = "#4a2e14";
          cctx.beginPath();
          cctx.moveTo(-size * 0.18, size * 0.28);
          cctx.lineTo(size * 0.16, -size * 0.04);
          cctx.moveTo(size * 0.18, size * 0.28);
          cctx.lineTo(-size * 0.16, -size * 0.04);
          cctx.stroke();

          cctx.fillStyle = isLv2 ? "#f5b82e" : "#c88a4b";
          cctx.fillRect(-size * 0.24, -size * 0.15, size * 0.48, size * 0.09);
          cctx.strokeRect(-size * 0.24, -size * 0.15, size * 0.48, size * 0.09);

          cctx.fillStyle = "#d4956a";
          cctx.beginPath();
          cctx.arc(0, -size * 0.26, size * 0.11, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#c85a32";
          cctx.fillRect(-size * 0.11, -size * 0.31, size * 0.22, size * 0.045);

          cctx.save();
          cctx.translate(0, -size * 0.18);
          cctx.rotate(aimAngle);
          cctx.strokeStyle = "#5c3409";
          cctx.lineWidth = 2.5;
          cctx.beginPath();
          cctx.moveTo(-size * 0.15, 0);
          cctx.lineTo(size * 0.34, 0);
          cctx.stroke();
          cctx.fillStyle = "#e0e6eb";
          cctx.beginPath();
          cctx.moveTo(size * 0.42, 0);
          cctx.lineTo(size * 0.3, -size * 0.05);
          cctx.lineTo(size * 0.3, size * 0.05);
          cctx.closePath();
          cctx.fill();
          cctx.restore();

          cctx.restore();
          return;
        }

        if (kind === "warrior" || kind === "lempira") {
          const isLempira = kind === "lempira";
          const tunicColor = isLempira
            ? "#c85a32"
            : rank === 1
              ? "#5a8f49"
              : rank === 2
                ? "#2d7d6f"
                : "#8c2f39";

          cctx.strokeStyle = "#2c1e12";
          cctx.lineWidth = 2;

          cctx.fillStyle = "#7a4b2a";
          cctx.fillRect(-size * 0.11, size * 0.18, size * 0.08, size * 0.15);
          cctx.fillRect(size * 0.03, size * 0.18, size * 0.08, size * 0.15);

          cctx.fillStyle = tunicColor;
          cctx.beginPath();
          cctx.roundRect(-size * 0.17, -size * 0.04, size * 0.34, size * 0.25, 6);
          cctx.fill();
          cctx.stroke();

          if (isLempira || rank >= 3) {
            cctx.fillStyle = "#ffd95a";
            cctx.beginPath();
            cctx.arc(0, size * 0.03, size * 0.065, 0, Math.PI * 2);
            cctx.fill();
            cctx.stroke();
          }

          cctx.fillStyle = "#d4956a";
          cctx.beginPath();
          cctx.arc(0, -size * 0.17, size * 0.145, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#2c1e12";
          cctx.beginPath();
          cctx.arc(-size * 0.05, -size * 0.17, size * 0.02, 0, Math.PI * 2);
          cctx.arc(size * 0.05, -size * 0.17, size * 0.02, 0, Math.PI * 2);
          cctx.fill();

          cctx.fillStyle = (isLempira || rank >= 3) ? "#ffd95a" : "#c85a32";
          cctx.fillRect(-size * 0.145, -size * 0.24, size * 0.29, size * 0.05);

          const feathers = isLempira ? (rank >= 2 ? 5 : 3) : (rank === 3 ? 3 : rank === 2 ? 1 : 0);
          for (let f = 0; f < feathers; f++) {
            const ox = (f - (feathers - 1) / 2) * (size * 0.07);
            cctx.strokeStyle = f % 2 === 0 ? "#e63946" : "#ffd95a";
            cctx.lineWidth = 3;
            cctx.beginPath();
            cctx.moveTo(ox * 0.6, -size * 0.26);
            cctx.lineTo(ox * 1.3, -size * 0.42);
            cctx.stroke();
          }

          if (rank >= 3 && !isLempira) {
            cctx.fillStyle = "#d9a45b";
            cctx.strokeStyle = "#2c1e12";
            cctx.lineWidth = 2;
            cctx.beginPath();
            cctx.arc(-size * 0.18, size * 0.08, size * 0.11, 0, Math.PI * 2);
            cctx.fill();
            cctx.stroke();
          }

          cctx.save();
          cctx.translate(size * 0.08, size * 0.03);
          cctx.rotate(aimAngle);
          if (!isLempira && rank === 1) {
            cctx.strokeStyle = "#5c3409";
            cctx.lineWidth = 2;
            cctx.beginPath();
            cctx.moveTo(0, 0);
            cctx.lineTo(size * 0.24, -size * 0.08);
            cctx.stroke();
            cctx.fillStyle = "#8d99ae";
            cctx.beginPath();
            cctx.arc(size * 0.25, -size * 0.08, size * 0.04, 0, Math.PI * 2);
            cctx.fill();
          } else {
            cctx.strokeStyle = isLempira ? "#ffd95a" : "#7a4419";
            cctx.lineWidth = 2.6;
            cctx.beginPath();
            cctx.arc(size * 0.08, 0, size * 0.18, -Math.PI * 0.45, Math.PI * 0.45);
            cctx.stroke();
          }
          cctx.restore();

          cctx.restore();
          return;
        }

        if (kind === "maiden" || kind === "wise") {
          const isWise = kind === "wise";
          cctx.strokeStyle = "#2c1e12";
          cctx.lineWidth = 2;

          cctx.fillStyle = isWise ? "#5e4b8b" : "#d96b43";
          cctx.beginPath();
          cctx.moveTo(-size * 0.18, size * 0.3);
          cctx.lineTo(-size * 0.11, -size * 0.04);
          cctx.lineTo(size * 0.11, -size * 0.04);
          cctx.lineTo(size * 0.18, size * 0.3);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#d99b72";
          cctx.beginPath();
          cctx.arc(0, -size * 0.16, size * 0.14, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.strokeStyle = isWise ? "#e5e5e5" : "#1f1610";
          cctx.lineWidth = 4;
          cctx.beginPath();
          cctx.moveTo(-size * 0.14, -size * 0.14);
          cctx.lineTo(-size * 0.17, size * 0.12);
          cctx.moveTo(size * 0.14, -size * 0.14);
          cctx.lineTo(size * 0.17, size * 0.12);
          cctx.stroke();

          cctx.fillStyle = isWise ? "#7be86b" : "#ffd95a";
          cctx.fillRect(-size * 0.14, -size * 0.23, size * 0.28, size * 0.045);

          cctx.restore();
          return;
        }

        /* ================= ENEMIGOS ANIMADOS CAMINANDO / GALOPANDO ================= */
        const legSwing = Math.sin(phase) * (size * 0.09);

        if (kind === "cavalry" || kind === "caceres") {
          const isBoss = kind === "caceres";
          const s = isBoss ? 1.14 : 1.0;
          cctx.scale(s, s);

          cctx.strokeStyle = "#2b190e";
          cctx.lineWidth = 3.2;
          cctx.beginPath();
          cctx.moveTo(-size * 0.16, size * 0.16);
          cctx.lineTo(-size * 0.2 + legSwing, size * 0.35);
          cctx.moveTo(size * 0.14, size * 0.16);
          cctx.lineTo(size * 0.18 - legSwing, size * 0.35);
          cctx.stroke();

          cctx.fillStyle = hitFlash > 0 ? "#ffffff" : (isBoss ? "#f8f9fa" : "#7f4f24");
          cctx.strokeStyle = "#1d1610";
          cctx.lineWidth = 2;
          cctx.beginPath();
          cctx.ellipse(0, size * 0.1, size * 0.26, size * 0.13, 0, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.beginPath();
          cctx.moveTo(size * 0.16, size * 0.06);
          cctx.lineTo(size * 0.28, -size * 0.12);
          cctx.lineTo(size * 0.35, -size * 0.05);
          cctx.lineTo(size * 0.22, size * 0.13);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = hitFlash > 0 ? "#ffffff" : (isBoss ? "#e09f1f" : "#495057");
          cctx.beginPath();
          cctx.roundRect(-size * 0.1, -size * 0.14, size * 0.2, size * 0.2, 5);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#f1c29b";
          cctx.beginPath();
          cctx.arc(0, -size * 0.23, size * 0.1, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = isBoss ? "#ffd95a" : "#adb5bd";
          cctx.beginPath();
          cctx.arc(0, -size * 0.26, size * 0.11, Math.PI, 0);
          cctx.fill();
          cctx.stroke();

          if (isBoss) {
            cctx.strokeStyle = "#e63946";
            cctx.lineWidth = 3;
            cctx.beginPath();
            cctx.moveTo(-size * 0.04, -size * 0.36);
            cctx.lineTo(-size * 0.14, -size * 0.45);
            cctx.stroke();
          }

          cctx.restore();
          return;
        }

        // Infantería a pie: footman, arquebusier, emissary
        cctx.strokeStyle = "#1d242b";
        cctx.lineWidth = 3;
        cctx.beginPath();
        cctx.moveTo(-size * 0.06, size * 0.16);
        cctx.lineTo(-size * 0.08 + legSwing, size * 0.34);
        cctx.moveTo(size * 0.06, size * 0.16);
        cctx.lineTo(size * 0.08 - legSwing, size * 0.34);
        cctx.stroke();

        const bodyColor = hitFlash > 0
          ? "#ffffff"
          : kind === "emissary"
            ? "#7209b7"
            : kind === "arquebusier"
              ? "#9b2226"
              : "#457b9d";

        cctx.fillStyle = bodyColor;
        cctx.strokeStyle = "#1d242b";
        cctx.lineWidth = 2;
        cctx.beginPath();
        cctx.roundRect(-size * 0.15, -size * 0.05, size * 0.3, size * 0.24, 5);
        cctx.fill();
        cctx.stroke();

        cctx.fillStyle = "#f1c29b";
        cctx.beginPath();
        cctx.arc(0, -size * 0.17, size * 0.13, 0, Math.PI * 2);
        cctx.fill();
        cctx.stroke();

        cctx.fillStyle = kind === "emissary" ? "#f5b82e" : "#adb5bd";
        cctx.beginPath();
        cctx.moveTo(-size * 0.18, -size * 0.21);
        cctx.quadraticCurveTo(0, -size * 0.36, size * 0.18, -size * 0.21);
        cctx.closePath();
        cctx.fill();
        cctx.stroke();

        if (kind === "footman") {
          cctx.fillStyle = "#ced4da";
          cctx.beginPath();
          cctx.ellipse(size * 0.14, size * 0.06, size * 0.09, size * 0.14, 0, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();
        } else if (kind === "arquebusier") {
          cctx.strokeStyle = "#3d2511";
          cctx.lineWidth = 3.2;
          cctx.beginPath();
          cctx.moveTo(-size * 0.08, size * 0.06);
          cctx.lineTo(size * 0.32, size * 0.01);
          cctx.stroke();
        } else if (kind === "emissary") {
          cctx.strokeStyle = "#5c3409";
          cctx.lineWidth = 2.2;
          cctx.beginPath();
          cctx.moveTo(size * 0.16, size * 0.24);
          cctx.lineTo(size * 0.16, -size * 0.34);
          cctx.stroke();
          cctx.fillStyle = "#fff8e8";
          cctx.fillRect(size * 0.16, -size * 0.34, size * 0.18, size * 0.13);
        }

        if (isSlowed) {
          cctx.strokeStyle = "#7be86b";
          cctx.lineWidth = 2;
          cctx.beginPath();
          cctx.arc(0, size * 0.32, size * 0.28, 0, Math.PI * 2);
          cctx.stroke();
        }

        cctx.restore();
      }

      window.CerquinApp.drawAppEmblem = drawAppEmblem;
      window.CerquinApp.drawCartoonSprite = drawCartoonSprite;
    })();