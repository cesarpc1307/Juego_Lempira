/* === START MODULE: SPRITES === */
    (() => {
      "use strict";

      function drawCharacterSprite(cctx, kind, x, y, size, opts = {}) {
        const phase = opts.phase || 0;
        const rank = opts.rank || 1;
        const hitFlash = opts.hitFlash || 0;
        const aimAngle = opts.aimAngle || 0;

        cctx.save();
        cctx.translate(x, y);

        // Sombra realista en tierra
        cctx.fillStyle = "rgba(0, 0, 0, 0.28)";
        cctx.beginPath();
        cctx.ellipse(0, size * 0.35, size * 0.28, size * 0.095, 0, 0, Math.PI * 2);
        cctx.fill();

        /* ---------- ATALAYA DE VIGÍA LENCA ---------- */
        if (kind === "tower") {
          const w = size * 0.56;
          const h = size * 0.72;
          cctx.fillStyle = "#5c3a21";
          cctx.strokeStyle = "#26180d";
          cctx.lineWidth = 2;
          cctx.beginPath();
          cctx.moveTo(-w * 0.42, size * 0.34);
          cctx.lineTo(-w * 0.28, -h * 0.34);
          cctx.lineTo(w * 0.28, -h * 0.34);
          cctx.lineTo(w * 0.42, size * 0.34);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          // Travesaños de madera
          cctx.beginPath();
          cctx.moveTo(-w * 0.34, size * 0.06);
          cctx.lineTo(w * 0.34, size * 0.06);
          cctx.moveTo(-w * 0.3, -size * 0.14);
          cctx.lineTo(w * 0.3, -size * 0.14);
          cctx.stroke();

          // Plataforma superior
          cctx.fillStyle = rank >= 2 ? "#f5b82e" : "#8c5828";
          cctx.fillRect(-w * 0.44, -h * 0.44, w * 0.88, size * 0.13);
          cctx.strokeRect(-w * 0.44, -h * 0.44, w * 0.88, size * 0.13);

          // Vigía lenca arriba
          cctx.fillStyle = "#d4956a";
          cctx.beginPath();
          cctx.arc(0, -h * 0.57, size * 0.11, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#c85a32";
          cctx.fillRect(-size * 0.11, -h * 0.63, size * 0.22, size * 0.04);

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

        /* ---------- SEMBRADOR DE CACAO ---------- */
        if (kind === "planter") {
          cctx.strokeStyle = "#26180d";
          cctx.lineWidth = 1.9;

          // Pequeño árbol de cacao con mazorcas doradas al lado
          cctx.fillStyle = "#5c3a21";
          cctx.fillRect(size * 0.14, size * 0.04, size * 0.06, size * 0.28);
          cctx.fillStyle = rank >= 2 ? "#2b9348" : "#4f8c48";
          cctx.beginPath();
          cctx.arc(size * 0.17, -size * 0.04, size * 0.16, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          // Mazorcas de cacao colgando
          cctx.fillStyle = "#f5b82e";
          cctx.beginPath();
          cctx.ellipse(size * 0.12, size * 0.03, size * 0.035, size * 0.055, 0.2, 0, Math.PI * 2);
          cctx.ellipse(size * 0.22, size * 0.01, size * 0.035, size * 0.055, -0.2, 0, Math.PI * 2);
          cctx.fill();

          // Sembrador lenca
          cctx.fillStyle = "#3f7d3a";
          cctx.beginPath();
          cctx.roundRect(-size * 0.24, -size * 0.02, size * 0.28, size * 0.32, 5);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#d4956a";
          cctx.beginPath();
          cctx.arc(-size * 0.1, -size * 0.14, size * 0.12, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          // Sombrero de palma tejida
          cctx.fillStyle = "#e8c574";
          cctx.beginPath();
          cctx.ellipse(-size * 0.1, -size * 0.22, size * 0.2, size * 0.05, 0, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.restore();
          return;
        }

        /* ---------- SABIA DE LA NIEBLA DE CELAQUE ---------- */
        if (kind === "mist") {
          cctx.strokeStyle = "#26180d";
          cctx.lineWidth = 1.9;

          cctx.fillStyle = rank >= 2 ? "#3c096c" : "#5a189a";
          cctx.beginPath();
          cctx.moveTo(-size * 0.19, size * 0.33);
          cctx.lineTo(-size * 0.11, -size * 0.04);
          cctx.lineTo(size * 0.11, -size * 0.04);
          cctx.lineTo(size * 0.19, size * 0.33);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          // Báculo con cristal de niebla brillante
          cctx.strokeStyle = "#6b3811";
          cctx.lineWidth = 3;
          cctx.beginPath();
          cctx.moveTo(size * 0.2, size * 0.33);
          cctx.lineTo(size * 0.2, -size * 0.26);
          cctx.stroke();

          cctx.fillStyle = "#90e0ef";
          cctx.beginPath();
          cctx.arc(size * 0.2, -size * 0.28, size * 0.075, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#d4956a";
          cctx.beginPath();
          cctx.arc(-size * 0.02, -size * 0.16, size * 0.13, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#90e0ef";
          cctx.fillRect(-size * 0.15, -size * 0.23, size * 0.26, size * 0.045);

          cctx.restore();
          return;
        }

        /* ---------- RUEDA DE FLECHAS (BALLESTA ROTATORIA) ---------- */
        if (kind === "wheel") {
          cctx.save();
          cctx.rotate(aimAngle);
          cctx.strokeStyle = "#26180d";
          cctx.lineWidth = 2;

          cctx.fillStyle = rank >= 2 ? "#d97724" : "#8c5327";
          cctx.beginPath();
          cctx.arc(0, 0, size * 0.28, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#4d2e16";
          cctx.beginPath();
          cctx.arc(0, 0, size * 0.13, 0, Math.PI * 2);
          cctx.fill();

          const count = rank >= 2 ? 12 : 8;
          for (let i = 0; i < count; i++) {
            const a = (Math.PI * 2 * i) / count;
            cctx.strokeStyle = "#ffd95a";
            cctx.lineWidth = 2.2;
            cctx.beginPath();
            cctx.moveTo(Math.cos(a) * size * 0.14, Math.sin(a) * size * 0.14);
            cctx.lineTo(Math.cos(a) * size * 0.38, Math.sin(a) * size * 0.38);
            cctx.stroke();
          }
          cctx.restore();
          cctx.restore();
          return;
        }

        /* ---------- LANZARROCAS DE BARRANCO ---------- */
        if (kind === "catapult") {
          cctx.strokeStyle = "#26180d";
          cctx.lineWidth = 2;

          cctx.fillStyle = "#7a4419";
          cctx.fillRect(-size * 0.28, size * 0.08, size * 0.56, size * 0.14);
          cctx.strokeRect(-size * 0.28, size * 0.08, size * 0.56, size * 0.14);

          cctx.fillStyle = "#3d2511";
          cctx.beginPath();
          cctx.arc(-size * 0.18, size * 0.24, size * 0.09, 0, Math.PI * 2);
          cctx.arc(size * 0.18, size * 0.24, size * 0.09, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.save();
          cctx.rotate(aimAngle * 0.35 - 0.45);
          cctx.fillStyle = rank >= 2 ? "#f5b82e" : "#9c6436";
          cctx.fillRect(-size * 0.05, -size * 0.32, size * 0.1, size * 0.42);
          cctx.strokeRect(-size * 0.05, -size * 0.32, size * 0.1, size * 0.42);

          cctx.fillStyle = "#8d99ae";
          cctx.beginPath();
          cctx.arc(0, -size * 0.33, size * 0.13, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();
          cctx.restore();

          cctx.restore();
          return;
        }

        /* ---------- GUERREROS LENCAS, CAPITANES Y LEMPIRA ---------- */
        if (kind === "warrior" || kind === "lempira") {
          const isLempira = kind === "lempira";
          const effectiveRank = isLempira ? rank + 2 : rank;

          cctx.strokeStyle = "#26180d";
          cctx.lineWidth = 1.9;

          // Piernas firmes con sandalias de cuero
          cctx.strokeStyle = "#b57449";
          cctx.lineWidth = 3.8;
          cctx.beginPath();
          cctx.moveTo(-size * 0.08, size * 0.14);
          cctx.lineTo(-size * 0.09, size * 0.33);
          cctx.moveTo(size * 0.08, size * 0.14);
          cctx.lineTo(size * 0.09, size * 0.33);
          cctx.stroke();

          // Túnica tejida lenca con franja geométrica
          cctx.fillStyle = isLempira
            ? "#b52b27"
            : effectiveRank >= 3
              ? "#c85a32"
              : effectiveRank === 2
                ? "#3c7a3e"
                : "#5d8c4a";
          cctx.strokeStyle = "#26180d";
          cctx.lineWidth = 1.9;
          cctx.beginPath();
          cctx.roundRect(-size * 0.17, -size * 0.05, size * 0.34, size * 0.24, 5);
          cctx.fill();
          cctx.stroke();

          // Tejido decorativo en el pecho
          cctx.fillStyle = effectiveRank >= 3 ? "#ffd95a" : "#f4e3c1";
          cctx.fillRect(-size * 0.15, size * 0.04, size * 0.3, size * 0.045);

          // Escudo ceremonial en Capitanes Rango 3
          if (effectiveRank === 3 && !isLempira) {
            cctx.fillStyle = "#d99b26";
            cctx.beginPath();
            cctx.arc(-size * 0.2, size * 0.06, size * 0.12, 0, Math.PI * 2);
            cctx.fill();
            cctx.stroke();
          }

          // Cabeza con rasgos detallados
          cctx.fillStyle = "#d4956a";
          cctx.beginPath();
          cctx.arc(0, -size * 0.18, size * 0.14, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          // Ojos y expresión decidida
          cctx.fillStyle = "#1d140e";
          cctx.beginPath();
          cctx.arc(-size * 0.045, -size * 0.18, size * 0.02, 0, Math.PI * 2);
          cctx.arc(size * 0.045, -size * 0.18, size * 0.02, 0, Math.PI * 2);
          cctx.fill();

          // Cinta lenca / Diadema real
          cctx.fillStyle = isLempira ? "#ffd95a" : effectiveRank >= 3 ? "#f5b82e" : "#c85a32";
          cctx.fillRect(-size * 0.14, -size * 0.25, size * 0.28, size * 0.05);

          // Penacho de plumas con degradado
          const feathers = isLempira ? (rank >= 2 ? 5 : 4) : effectiveRank >= 3 ? 3 : effectiveRank === 2 ? 1 : 0;
          for (let f = 0; f < feathers; f++) {
            const ox = (f - (feathers - 1) / 2) * (size * 0.07);
            cctx.strokeStyle = isLempira ? "#e63946" : "#ffd95a";
            cctx.lineWidth = 2.8;
            cctx.beginPath();
            cctx.moveTo(ox * 0.5, -size * 0.27);
            cctx.lineTo(ox * 1.35, -size * 0.45);
            cctx.stroke();
          }

          // Arma: Honda (Rango 1) o Arco de Madera Tensado (Rango 2+)
          cctx.save();
          cctx.rotate(aimAngle);
          if (effectiveRank === 1 && !isLempira) {
            cctx.strokeStyle = "#6b3811";
            cctx.lineWidth = 2.2;
            cctx.beginPath();
            cctx.moveTo(size * 0.1, 0);
            cctx.lineTo(size * 0.34, 0);
            cctx.stroke();
            cctx.fillStyle = "#b0b8bf";
            cctx.beginPath();
            cctx.arc(size * 0.35, 0, size * 0.05, 0, Math.PI * 2);
            cctx.fill();
          } else {
            cctx.strokeStyle = isLempira ? "#ffd95a" : "#6b3811";
            cctx.lineWidth = 2.8;
            cctx.beginPath();
            cctx.arc(size * 0.15, 0, size * 0.22, -Math.PI * 0.42, Math.PI * 0.42);
            cctx.stroke();
            cctx.strokeStyle = "#fff8e8";
            cctx.lineWidth = 1.2;
            cctx.beginPath();
            cctx.moveTo(size * 0.21, -size * 0.2);
            cctx.lineTo(size * 0.13, 0);
            cctx.lineTo(size * 0.21, size * 0.2);
            cctx.stroke();
          }
          cctx.restore();

          cctx.restore();
          return;
        }

        /* ---------- PERSONAJES COMPLEMENTARIOS: LA DONCELLA Y LA SABIA ---------- */
        if (kind === "maiden" || kind === "wisewoman") {
          const isWise = kind === "wisewoman";
          cctx.strokeStyle = "#26180d";
          cctx.lineWidth = 2;

          cctx.fillStyle = isWise ? "#5a189a" : "#e63946";
          cctx.beginPath();
          cctx.moveTo(-size * 0.22, size * 0.34);
          cctx.lineTo(-size * 0.12, -size * 0.04);
          cctx.lineTo(size * 0.12, -size * 0.04);
          cctx.lineTo(size * 0.22, size * 0.34);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#ffd95a";
          cctx.fillRect(-size * 0.17, size * 0.22, size * 0.34, size * 0.05);

          cctx.fillStyle = "#1d140e";
          cctx.beginPath();
          cctx.arc(0, -size * 0.16, size * 0.17, 0, Math.PI * 2);
          cctx.fill();

          cctx.fillStyle = "#d99b72";
          cctx.beginPath();
          cctx.arc(0, -size * 0.16, size * 0.14, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = isWise ? "#48cae4" : "#ffd95a";
          cctx.beginPath();
          cctx.arc(size * 0.11, -size * 0.25, size * 0.055, 0, Math.PI * 2);
          cctx.fill();

          cctx.restore();
          return;
        }

        /* ---------- SOLDADO A CABALLO Y ALONSO DE CÁCERES ---------- */
        if (kind === "cavalry" || kind === "caceres") {
          const isBoss = kind === "caceres";
          const gallop = Math.sin(phase) * (size * 0.05);
          const legSwing = Math.sin(phase) * 0.45;

          cctx.strokeStyle = "#1d242b";
          cctx.lineWidth = 2;

          // Patas del caballo galopando
          cctx.strokeStyle = isBoss ? "#2b2d42" : "#5c3a21";
          cctx.lineWidth = 4;
          [-0.2, 0.18].forEach((lx, idx) => {
            cctx.beginPath();
            cctx.moveTo(lx * size, size * 0.1 + gallop);
            cctx.lineTo((lx + (idx === 0 ? legSwing : -legSwing) * 0.18) * size, size * 0.35);
            cctx.stroke();
          });

          // Cuerpo del caballo con brillo muscular
          cctx.fillStyle = isBoss ? "#3a3d4f" : "#7f4f24";
          cctx.strokeStyle = "#1d242b";
          cctx.lineWidth = 2;
          cctx.beginPath();
          cctx.ellipse(0, size * 0.08 + gallop, size * 0.32, size * 0.15, 0, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          // Cuello y cabeza del caballo
          cctx.beginPath();
          cctx.moveTo(size * 0.2, size * 0.02 + gallop);
          cctx.lineTo(size * 0.38, -size * 0.14 + gallop);
          cctx.lineTo(size * 0.44, -size * 0.04 + gallop);
          cctx.lineTo(size * 0.28, size * 0.1 + gallop);
          cctx.closePath();
          cctx.fill();
          cctx.stroke();

          // Jinete con coraza metálica
          cctx.fillStyle = isBoss ? "#d99b26" : "#495057";
          cctx.beginPath();
          cctx.roundRect(-size * 0.12, -size * 0.2 + gallop, size * 0.24, size * 0.22, 4);
          cctx.fill();
          cctx.stroke();

          cctx.fillStyle = "#e6b89c";
          cctx.beginPath();
          cctx.arc(0, -size * 0.3 + gallop, size * 0.11, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();

          // Casco morrión metálico
          cctx.fillStyle = isBoss ? "#ffd95a" : "#adb5bd";
          cctx.beginPath();
          cctx.arc(0, -size * 0.33 + gallop, size * 0.12, Math.PI, 0);
          cctx.fill();
          cctx.stroke();

          if (hitFlash > 0) {
            cctx.fillStyle = `rgba(255, 255, 255, ${hitFlash * 0.65})`;
            cctx.beginPath();
            cctx.arc(0, 0, size * 0.42, 0, Math.PI * 2);
            cctx.fill();
          }

          cctx.restore();
          return;
        }

        /* ---------- INFANTERÍA ESPAÑOLA (A PIE, ARCABUCERO, EMISARIO) ---------- */
        const legStep = Math.sin(phase) * (size * 0.08);
        const bob = Math.abs(Math.sin(phase)) * (size * 0.03);

        cctx.strokeStyle = "#1d242b";
        cctx.lineWidth = 3.6;
        cctx.beginPath();
        cctx.moveTo(-size * 0.07, size * 0.14 - bob);
        cctx.lineTo(-size * 0.07 + legStep, size * 0.34);
        cctx.moveTo(size * 0.07, size * 0.14 - bob);
        cctx.lineTo(size * 0.07 - legStep, size * 0.34);
        cctx.stroke();

        // Jubón / Coraza con degradado metálico
        cctx.fillStyle = kind === "emissary" ? "#6f1d1b" : kind === "arquebusier" ? "#2b2d42" : "#495057";
        cctx.strokeStyle = "#1d242b";
        cctx.lineWidth = 2;
        cctx.beginPath();
        cctx.roundRect(-size * 0.16, -size * 0.06 - bob, size * 0.32, size * 0.24, 5);
        cctx.fill();
        cctx.stroke();

        // Cabeza
        cctx.fillStyle = "#e6b89c";
        cctx.beginPath();
        cctx.arc(0, -size * 0.19 - bob, size * 0.13, 0, Math.PI * 2);
        cctx.fill();
        cctx.stroke();

        // Casco Morrión con ala curva
        cctx.fillStyle = kind === "emissary" ? "#f5b82e" : "#ced4da";
        cctx.beginPath();
        cctx.arc(0, -size * 0.22 - bob, size * 0.14, Math.PI, 0);
        cctx.fill();
        cctx.stroke();
        cctx.beginPath();
        cctx.moveTo(-size * 0.19, -size * 0.22 - bob);
        cctx.lineTo(size * 0.19, -size * 0.22 - bob);
        cctx.stroke();

        if (kind === "footman") {
          cctx.fillStyle = "#adb5bd";
          cctx.beginPath();
          cctx.ellipse(size * 0.17, size * 0.04 - bob, size * 0.09, size * 0.15, 0, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();
        } else if (kind === "arquebusier") {
          cctx.fillStyle = "#3d2511";
          cctx.fillRect(-size * 0.05, size * 0.01 - bob, size * 0.36, size * 0.055);
          cctx.fillStyle = "#ff9f1c";
          cctx.beginPath();
          cctx.arc(size * 0.33, size * 0.035 - bob, size * 0.035, 0, Math.PI * 2);
          cctx.fill();
        } else if (kind === "emissary") {
          cctx.fillStyle = "#fff8e8";
          cctx.fillRect(size * 0.14, -size * 0.05 - bob, size * 0.16, size * 0.14);
          cctx.strokeRect(size * 0.14, -size * 0.05 - bob, size * 0.16, size * 0.14);
        }

        if (hitFlash > 0) {
          cctx.fillStyle = `rgba(255, 255, 255, ${hitFlash * 0.65})`;
          cctx.beginPath();
          cctx.arc(0, -size * 0.04, size * 0.34, 0, Math.PI * 2);
          cctx.fill();
        }

        cctx.restore();
      }

      window.CerquinApp = window.CerquinApp || {};
      window.CerquinApp.drawCartoonSprite = drawCharacterSprite;
    })();
    /* === END MODULE: SPRITES === */