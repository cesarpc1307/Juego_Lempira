/* === MODULE:SPRITES === */
    (() => {
      "use strict";
      window.CerquinApp = window.CerquinApp || {};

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

      /* =====================================================================
         DIBUJANTE VECTORIAL DETALLADO Y REALISTA DE PERSONAJES Y TROPAS
         ===================================================================== */
      function drawCartoonSprite(cctx, kind, cx, cy, size, options = {}) {
        const rank = options.rank || 1;
        const phase = options.phase || 0;
        const aimAngle = options.aimAngle || 0;
        const hitFlash = options.hitFlash || 0;

        cctx.save();
        cctx.translate(cx, cy);

        // Sombra realista proyectada en el terreno
        cctx.fillStyle = "rgba(18, 26, 15, 0.32)";
        cctx.beginPath();
        cctx.ellipse(0, size * 0.36, size * 0.3, size * 0.11, 0, 0, Math.PI * 2);
        cctx.fill();

        /* ---------- ATALAYA DE VIGÍA LENCA ---------- */
        if (kind === "tower") {
          const isLv2 = rank >= 2;
          // Base de piedra tallada
          cctx.fillStyle = "#7a7267";
          cctx.strokeStyle = "#26180d";
          cctx.lineWidth = 2;
          cctx.beginPath();
          cctx.moveTo(-size * 0.28, size * 0.36);
          cctx.lineTo(-size * 0.23, size * 0.16);
          cctx.lineTo(size * 0.23, size * 0.16);
          cctx.lineTo(size * 0.28, size * 0.36);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          // Estructura de troncos amarrados
          cctx.fillStyle = isLv2 ? "#7d542d" : "#966436";
          cctx.beginPath();
          cctx.moveTo(-size * 0.21, size * 0.16);
          cctx.lineTo(-size * 0.15, -size * 0.14);
          cctx.lineTo(size * 0.15, -size * 0.14);
          cctx.lineTo(size * 0.21, size * 0.16);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          // Vigas cruzadas de refuerzo
          cctx.strokeStyle = "#3e240e";
          cctx.lineWidth = 2.2;
          cctx.beginPath();
          cctx.moveTo(-size * 0.19, size * 0.14);
          cctx.lineTo(size * 0.15, -size * 0.12);
          cctx.moveTo(size * 0.19, size * 0.14);
          cctx.lineTo(-size * 0.15, -size * 0.12);
          cctx.stroke();

          // Plataforma superior
          cctx.fillStyle = isLv2 ? "#f5b82e" : "#c48445";
          cctx.fillRect(-size * 0.25, -size * 0.2, size * 0.5, size * 0.08);
          cctx.strokeRect(-size * 0.25, -size * 0.2, size * 0.5, size * 0.08);

          // Vigía lenca arriba
          cctx.fillStyle = "#c8865b";
          cctx.beginPath();
          cctx.arc(0, -size * 0.3, size * 0.1, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#c4512b";
          cctx.fillRect(-size * 0.1, -size * 0.34, size * 0.2, size * 0.04);

          // Lanza apuntando al objetivo
          cctx.save();
          cctx.translate(0, -size * 0.22);
          cctx.rotate(aimAngle);
          cctx.strokeStyle = "#4d2b0d";
          cctx.lineWidth = 2.6;
          cctx.beginPath();
          cctx.moveTo(-size * 0.18, 0);
          cctx.lineTo(size * 0.36, 0);
          cctx.stroke();
          cctx.fillStyle = "#dce3e8";
          cctx.beginPath();
          cctx.moveTo(size * 0.45, 0);
          cctx.lineTo(size * 0.31, -size * 0.05);
          cctx.lineTo(size * 0.31, size * 0.05);
          cctx.closePath();
          cctx.fill();
          cctx.restore();

          cctx.restore();
          return;
        }

        /* ---------- GUERREROS LENCAS, CAPITANES Y LEMPIRA ---------- */
        if (kind === "warrior" || kind === "lempira") {
          const isLempira = kind === "lempira";
          const skinGrad = cctx.createLinearGradient(-size * 0.1, -size * 0.25, size * 0.1, size * 0.1);
          skinGrad.addColorStop(0, "#d69467");
          skinGrad.addColorStop(1, "#ad6d44");

          cctx.strokeStyle = "#26180d";
          cctx.lineWidth = 1.9;

          // Piernas y sandalias de cuero
          cctx.fillStyle = "#9e623c";
          cctx.fillRect(-size * 0.1, size * 0.17, size * 0.075, size * 0.17);
          cctx.fillRect(size * 0.025, size * 0.17, size * 0.075, size * 0.17);
          cctx.fillStyle = "#4d2e16";
          cctx.fillRect(-size * 0.11, size * 0.31, size * 0.09, size * 0.04);
          cctx.fillRect(size * 0.02, size * 0.31, size * 0.09, size * 0.04);

          // Túnica con tejido tradicional
          const tunicColor = isLempira
            ? "#b83b24"
            : rank === 1
              ? "#4f8241"
              : rank === 2
                ? "#286e63"
                : "#7d2631";

          cctx.fillStyle = tunicColor;
          cctx.beginPath();
          cctx.roundRect(-size * 0.16, -size * 0.05, size * 0.32, size * 0.25, 5);
          cctx.fill();
          cctx.stroke();

          // Franja geométrica tejida en la cintura
          cctx.fillStyle = "#ffd95a";
          cctx.fillRect(-size * 0.15, size * 0.12, size * 0.3, size * 0.045);

          // Pectoral ceremonial dorado para Lempira y Capitanes (Rango 3)
          if (isLempira || rank >= 3) {
            cctx.fillStyle = "#f5b82e";
            cctx.beginPath();
            cctx.arc(0, size * 0.02, size * 0.07, 0, Math.PI * 2);
            cctx.fill();
            cctx.stroke();
          }

          // Cabello oscuro detrás de los hombros
          cctx.fillStyle = "#1d140e";
          cctx.beginPath();
          cctx.arc(0, -size * 0.15, size * 0.155, 0, Math.PI * 2);
          cctx.fill();

          // Rostro con sombreado natural
          cctx.fillStyle = skinGrad;
          cctx.beginPath();
          cctx.arc(0, -size * 0.16, size * 0.135, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          // Cejas y ojos expresivos
          cctx.fillStyle = "#1d140e";
          cctx.fillRect(-size * 0.075, -size * 0.19, size * 0.05, size * 0.018);
          cctx.fillRect(size * 0.025, -size * 0.19, size * 0.05, size * 0.018);
          cctx.beginPath();
          cctx.arc(-size * 0.048, -size * 0.155, size * 0.017, 0, Math.PI * 2);
          cctx.arc(size * 0.048, -size * 0.155, size * 0.017, 0, Math.PI * 2);
          cctx.fill();

          // Banda tejida lenca en la frente
          cctx.fillStyle = (isLempira || rank >= 3) ? "#f5b82e" : "#c4512b";
          cctx.fillRect(-size * 0.135, -size * 0.23, size * 0.27, size * 0.048);

          // Penacho de plumas de quetzal y guacamaya
          const feathers = isLempira ? (rank >= 2 ? 5 : 3) : (rank === 3 ? 3 : rank === 2 ? 1 : 0);
          for (let f = 0; f < feathers; f++) {
            const ox = (f - (feathers - 1) / 2) * (size * 0.068);
            cctx.strokeStyle = f % 2 === 0 ? "#d62828" : "#2b9348";
            cctx.lineWidth = 3.2;
            cctx.lineCap = "round";
            cctx.beginPath();
            cctx.moveTo(ox * 0.5, -size * 0.25);
            cctx.quadraticCurveTo(ox * 1.1, -size * 0.36, ox * 1.35, -size * 0.44);
            cctx.stroke();
          }

          // Escudo lenca de madera y cuero en Capitanes (Rango 3)
          if (rank >= 3 && !isLempira) {
            cctx.fillStyle = "#c9934b";
            cctx.strokeStyle = "#26180d";
            cctx.lineWidth = 2;
            cctx.beginPath();
            cctx.arc(-size * 0.18, size * 0.07, size * 0.115, 0, Math.PI * 2);
            cctx.fill();
            cctx.stroke();
            cctx.fillStyle = "#c4512b";
            cctx.beginPath();
            cctx.arc(-size * 0.18, size * 0.07, size * 0.045, 0, Math.PI * 2);
            cctx.fill();
          }

          // Arma orientada al enemigo (Honda o Arco largo tensado)
          cctx.save();
          cctx.translate(size * 0.08, size * 0.03);
          cctx.rotate(aimAngle);
          if (!isLempira && rank === 1) {
            cctx.strokeStyle = "#5c3409";
            cctx.lineWidth = 2.2;
            cctx.beginPath();
            cctx.moveTo(0, 0);
            cctx.lineTo(size * 0.24, -size * 0.07);
            cctx.stroke();
            cctx.fillStyle = "#8d99ae";
            cctx.beginPath();
            cctx.arc(size * 0.25, -size * 0.07, size * 0.042, 0, Math.PI * 2);
            cctx.fill();
          } else {
            cctx.strokeStyle = isLempira ? "#ffd95a" : "#6b3811";
            cctx.lineWidth = 2.8;
            cctx.beginPath();
            cctx.arc(size * 0.07, 0, size * 0.19, -Math.PI * 0.45, Math.PI * 0.45);
            cctx.stroke();
            // Cuerda del arco
            cctx.strokeStyle = "#fff8e8";
            cctx.lineWidth = 1.1;
            cctx.beginPath();
            cctx.moveTo(size * 0.1, -size * 0.18);
            cctx.lineTo(size * 0.02, 0);
            cctx.lineTo(size * 0.1, size * 0.18);
            cctx.stroke();
          }
          cctx.restore();

          cctx.restore();
          return;
        }

        /* ---------- LA DONCELLA Y LA SABIA DE LA MONTAÑA ---------- */
        if (kind === "maiden" || kind === "wise") {
          const isWise = kind === "wise";
          cctx.strokeStyle = "#26180d";
          cctx.lineWidth = 2;

          // Vestimenta tradicional
          cctx.fillStyle = isWise ? "#4a3b75" : "#c4512b";
          cctx.beginPath();
          cctx.moveTo(-size * 0.18, size * 0.32);
          cctx.lineTo(-size * 0.11, -size * 0.04);
          cctx.lineTo(size * 0.11, -size * 0.04);
          cctx.lineTo(size * 0.18, size * 0.32);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#ffd95a";
          cctx.fillRect(-size * 0.15, size * 0.22, size * 0.3, size * 0.04);

          // Trenzas largas
          cctx.strokeStyle = isWise ? "#d8dce0" : "#1c130d";
          cctx.lineWidth = 4.2;
          cctx.beginPath();
          cctx.moveTo(-size * 0.13, -size * 0.14);
          cctx.lineTo(-size * 0.17, size * 0.14);
          cctx.moveTo(size * 0.13, -size * 0.14);
          cctx.lineTo(size * 0.17, size * 0.14);
          cctx.stroke();

          // Rostro
          cctx.fillStyle = "#d4956a";
          cctx.beginPath();
          cctx.arc(0, -size * 0.16, size * 0.135, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#1c130d";
          cctx.beginPath();
          cctx.arc(-size * 0.045, -size * 0.16, size * 0.017, 0, Math.PI * 2);
          cctx.arc(size * 0.045, -size * 0.16, size * 0.017, 0, Math.PI * 2);
          cctx.fill();

          // Cinta ceremonial
          cctx.fillStyle = isWise ? "#7be86b" : "#ffd95a";
          cctx.fillRect(-size * 0.135, -size * 0.23, size * 0.27, size * 0.045);

          cctx.restore();
          return;
        }

        /* ---------- CABALLERÍA Y ALONSO DE CÁCERES (GALOPANDO) ---------- */
        const legSwing = Math.sin(phase) * (size * 0.11);

        if (kind === "cavalry" || kind === "caceres") {
          const isBoss = kind === "caceres";
          if (isBoss) cctx.scale(1.15, 1.15);

          // Patas del caballo en galope
          cctx.strokeStyle = isBoss ? "#adb5bd" : "#3b2313";
          cctx.lineWidth = 3.4;
          cctx.lineCap = "round";
          cctx.beginPath();
          cctx.moveTo(-size * 0.16, size * 0.15);
          cctx.lineTo(-size * 0.22 + legSwing, size * 0.36);
          cctx.moveTo(-size * 0.08, size * 0.15);
          cctx.lineTo(-size * 0.05 - legSwing, size * 0.36);
          cctx.moveTo(size * 0.12, size * 0.15);
          cctx.lineTo(size * 0.19 - legSwing, size * 0.36);
          cctx.moveTo(size * 0.18, size * 0.15);
          cctx.lineTo(size * 0.25 + legSwing, size * 0.36);
          cctx.stroke();

          // Cola del caballo
          cctx.strokeStyle = isBoss ? "#dee2e6" : "#21140b";
          cctx.lineWidth = 3.5;
          cctx.beginPath();
          cctx.moveTo(-size * 0.25, size * 0.08);
          cctx.quadraticCurveTo(-size * 0.36, size * 0.14 + legSwing * 0.3, -size * 0.34, size * 0.26);
          cctx.stroke();

          // Cuerpo del caballo con degradado
          const horseGrad = cctx.createLinearGradient(0, 0, 0, size * 0.22);
          horseGrad.addColorStop(0, hitFlash > 0 ? "#ffffff" : (isBoss ? "#f8f9fa" : "#8c5327"));
          horseGrad.addColorStop(1, hitFlash > 0 ? "#ffffff" : (isBoss ? "#ced4da" : "#5e3516"));
          cctx.fillStyle = horseGrad;
          cctx.strokeStyle = "#1d1610";
          cctx.lineWidth = 2;
          cctx.beginPath();
          cctx.ellipse(0, size * 0.1, size * 0.27, size * 0.13, 0, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          // Cuello y cabeza del caballo
          cctx.beginPath();
          cctx.moveTo(size * 0.16, size * 0.05);
          cctx.lineTo(size * 0.28, -size * 0.14);
          cctx.lineTo(size * 0.37, -size * 0.06);
          cctx.lineTo(size * 0.23, size * 0.13);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          // Coraza del jinete
          cctx.fillStyle = hitFlash > 0 ? "#ffffff" : (isBoss ? "#e09f1f" : "#495057");
          cctx.beginPath();
          cctx.roundRect(-size * 0.1, -size * 0.15, size * 0.21, size * 0.21, 5);
          cctx.fill();
          cctx.stroke();

          // Rostro y casco morrión español
          cctx.fillStyle = "#f1c29b";
          cctx.beginPath();
          cctx.arc(0, -size * 0.24, size * 0.1, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = isBoss ? "#ffd95a" : "#adb5bd";
          cctx.beginPath();
          cctx.moveTo(-size * 0.15, -size * 0.26);
          cctx.quadraticCurveTo(0, -size * 0.4, size * 0.15, -size * 0.26);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          if (isBoss) {
            cctx.strokeStyle = "#d62828";
            cctx.lineWidth = 3.5;
            cctx.beginPath();
            cctx.moveTo(-size * 0.03, -size * 0.37);
            cctx.quadraticCurveTo(-size * 0.14, -size * 0.44, -size * 0.18, -size * 0.35);
            cctx.stroke();
          }

          cctx.restore();
          return;
        }

        /* ---------- INFANTERÍA ESPAÑOLA (A PIE, ARCABUCERO, EMISARIO) ---------- */
        cctx.strokeStyle = "#1d242b";
        cctx.lineWidth = 3;
        cctx.lineCap = "round";
        cctx.beginPath();
        cctx.moveTo(-size * 0.06, size * 0.16);
        cctx.lineTo(-size * 0.09 + legSwing, size * 0.35);
        cctx.moveTo(size * 0.06, size * 0.16);
        cctx.lineTo(size * 0.09 - legSwing, size * 0.35);
        cctx.stroke();

        const armorGrad = cctx.createLinearGradient(-size * 0.15, 0, size * 0.15, 0);
        if (hitFlash > 0) {
          armorGrad.addColorStop(0, "#ffffff");
          armorGrad.addColorStop(1, "#ffffff");
        } else if (kind === "emissary") {
          armorGrad.addColorStop(0, "#7b2cbf");
          armorGrad.addColorStop(1, "#480ca8");
        } else if (kind === "arquebusier") {
          armorGrad.addColorStop(0, "#ae2012");
          armorGrad.addColorStop(1, "#6b140b");
        } else {
          armorGrad.addColorStop(0, "#6c757d");
          armorGrad.addColorStop(1, "#343a40");
        }

        // Peto / Coraza
        cctx.fillStyle = armorGrad;
        cctx.strokeStyle = "#1d242b";
        cctx.lineWidth = 2;
        cctx.beginPath();
        cctx.roundRect(-size * 0.15, -size * 0.05, size * 0.3, size * 0.24, 5);
        cctx.fill();
        cctx.stroke();

        // Rostro con barba estilizada
        cctx.fillStyle = "#f1c29b";
        cctx.beginPath();
        cctx.arc(0, -size * 0.17, size * 0.13, 0, Math.PI * 2);
        cctx.fill();
        cctx.stroke();

        // Casco morrión español con cresta
        cctx.fillStyle = kind === "emissary" ? "#f5b82e" : "#ced4da";
        cctx.beginPath();
        cctx.moveTo(-size * 0.19, -size * 0.21);
        cctx.quadraticCurveTo(0, -size * 0.38, size * 0.19, -size * 0.21);
        cctx.closePath();
        cctx.fill();
        cctx.stroke();

        // Equipo distintivo de cada tropa
        if (kind === "footman") {
          // Escudo metálico redondo con remache
          cctx.fillStyle = "#dee2e6";
          cctx.beginPath();
          cctx.ellipse(size * 0.14, size * 0.06, size * 0.095, size * 0.145, 0, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();
          cctx.fillStyle = "#495057";
          cctx.beginPath();
          cctx.arc(size * 0.14, size * 0.06, size * 0.03, 0, Math.PI * 2);
          cctx.fill();
        } else if (kind === "arquebusier") {
          // Arcabuz largo de madera y cañón de hierro
          cctx.strokeStyle = "#3d2511";
          cctx.lineWidth = 3.5;
          cctx.beginPath();
          cctx.moveTo(-size * 0.08, size * 0.07);
          cctx.lineTo(size * 0.14, size * 0.04);
          cctx.stroke();
          cctx.strokeStyle = "#212529";
          cctx.lineWidth = 2.8;
          cctx.beginPath();
          cctx.moveTo(size * 0.14, size * 0.04);
          cctx.lineTo(size * 0.35, size * 0.01);
          cctx.stroke();
        } else if (kind === "emissary") {
          // Estandarte de falsa tregua
          cctx.strokeStyle = "#5c3409";
          cctx.lineWidth = 2.4;
          cctx.beginPath();
          cctx.moveTo(size * 0.16, size * 0.25);
          cctx.lineTo(size * 0.16, -size * 0.35);
          cctx.stroke();
          cctx.fillStyle = "#fff8e8";
          cctx.fillRect(size * 0.16, -size * 0.35, size * 0.19, size * 0.14);
          cctx.strokeRect(size * 0.16, -size * 0.35, size * 0.19, size * 0.14);
        }

        cctx.restore();
      }

      window.CerquinApp.drawAppEmblem = drawAppEmblem;
      window.CerquinApp.drawCartoonSprite = drawCartoonSprite;
    })();