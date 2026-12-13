/* === MODULE:DATA === */
    (() => {
      "use strict";
      window.CerquinApp = window.CerquinApp || {};

      /* =====================================================================
         2. ESCENARIOS HISTÓRICOS CON CUADRÍCULA CRECIENTE
         ===================================================================== */
      const SCENARIOS = [
        {
          id: 0,
          shortName: "Cerquín",
          title: "1. Peñón de Cerquín",
          cols: 14,
          rows: 8,
          startCacao: 130,
          startLives: 12,
          wavesCount: 5,
          waypoints: [
            { c: 0, r: 1 }, { c: 3, r: 1 }, { c: 3, r: 6 },
            { c: 7, r: 6 }, { c: 7, r: 2 }, { c: 11, r: 2 },
            { c: 11, r: 5 }, { c: 13, r: 5 }
          ]
        },
        {
          id: 1,
          shortName: "Congolón",
          title: "2. Cumbre del Congolón",
          cols: 16,
          rows: 9,
          startCacao: 155,
          startLives: 12,
          wavesCount: 6,
          waypoints: [
            { c: 0, r: 2 }, { c: 3, r: 2 }, { c: 3, r: 7 },
            { c: 7, r: 7 }, { c: 7, r: 1 }, { c: 11, r: 1 },
            { c: 11, r: 6 }, { c: 14, r: 6 }, { c: 14, r: 4 },
            { c: 15, r: 4 }
          ]
        },
        {
          id: 2,
          shortName: "Coyocutena",
          title: "3. Sierra de Coyocutena",
          cols: 18,
          rows: 10,
          startCacao: 180,
          startLives: 14,
          wavesCount: 6,
          waypoints: [
            { c: 0, r: 1 }, { c: 4, r: 1 }, { c: 4, r: 8 },
            { c: 8, r: 8 }, { c: 8, r: 2 }, { c: 12, r: 2 },
            { c: 12, r: 7 }, { c: 16, r: 7 }, { c: 16, r: 4 },
            { c: 17, r: 4 }
          ]
        },
        {
          id: 3,
          shortName: "Piedra Parada",
          title: "4. Piedra Parada",
          cols: 20,
          rows: 11,
          startCacao: 210,
          startLives: 15,
          wavesCount: 7,
          waypoints: [
            { c: 0, r: 2 }, { c: 4, r: 2 }, { c: 4, r: 9 },
            { c: 8, r: 9 }, { c: 8, r: 1 }, { c: 12, r: 1 },
            { c: 12, r: 8 }, { c: 16, r: 8 }, { c: 16, r: 3 },
            { c: 18, r: 3 }, { c: 18, r: 6 }, { c: 19, r: 6 }
          ]
        }
      ];

      /* =====================================================================
         3. CAPITANES ALIADOS, DEFENSORES Y ENEMIGOS HISTÓRICOS
         ===================================================================== */
      const ALLIED_CAPTAINS = ["Colohel", "Agaltel", "Copán Galel", "Cicumba"];

      const UNIT_SPECS = {
        warrior: {
          id: "warrior",
          baseName: "Guerrero Lenca",
          cost: 25,
          ranks: [
            {
              rank: 1,
              title: "Hondero de la Sierra",
              maxHp: 45,
              range: 2.3,
              damage: 14,
              fireInterval: 0.72,
              projSpeed: 10.5,
              projKind: "stone",
              upgradeCost: 45
            },
            {
              rank: 2,
              title: "Arquero de Cerquín",
              maxHp: 95,
              range: 2.95,
              damage: 28,
              fireInterval: 0.65,
              projSpeed: 12.5,
              projKind: "arrow",
              upgradeCost: 75
            },
            {
              rank: 3,
              title: "Capitán Aliado",
              maxHp: 185,
              range: 3.55,
              damage: 54,
              fireInterval: 0.56,
              projSpeed: 14.0,
              projKind: "captain_arrow",
              upgradeCost: null
            }
          ]
        },
        lempira: {
          id: "lempira",
          baseName: "Lempira",
          cost: 85,
          ranks: [
            {
              rank: 1,
              title: "Lempira",
              maxHp: 170,
              range: 3.65,
              damage: 46,
              fireInterval: 0.95,
              projSpeed: 14.5,
              projKind: "lempira_arrow",
              upgradeCost: 90
            },
            {
              rank: 2,
              title: "Lempira • Señor de la Sierra",
              maxHp: 280,
              range: 4.35,
              damage: 78,
              fireInterval: 0.78,
              projSpeed: 16.0,
              projKind: "lempira_arrow",
              upgradeCost: null
            }
          ]
        },
        tower: {
          id: "tower",
          baseName: "Atalaya de Vigía",
          cost: 95,
          ranks: [
            {
              rank: 1,
              title: "Atalaya de Vigía",
              maxHp: 240,
              range: 3.4,
              damage: 34,
              cavalryMultiplier: 2.0,
              fireInterval: 1.05,
              projSpeed: 13.0,
              projKind: "spear",
              upgradeCost: 95
            },
            {
              rank: 2,
              title: "Atalaya Fortificada",
              maxHp: 380,
              range: 4.1,
              damage: 58,
              cavalryMultiplier: 2.25,
              fireInterval: 0.88,
              projSpeed: 14.5,
              projKind: "spear",
              upgradeCost: null
            }
          ]
        }
      };

      const ENEMY_SPECS = {
        footman: {
          id: "footman",
          name: "Tropa Española a Pie",
          baseHp: 58,
          speed: 1.15,
          reward: 11,
          isCavalry: false
        },
        cavalry: {
          id: "cavalry",
          name: "Soldado a Caballo",
          baseHp: 96,
          speed: 1.95,
          reward: 17,
          isCavalry: true
        },
        arquebusier: {
          id: "arquebusier",
          name: "El Arcabucero",
          baseHp: 85,
          speed: 0.92,
          reward: 18,
          isCavalry: false,
          attackRange: 2.35,
          attackDamage: 28,
          attackCooldown: 2.5
        },
        emissary: {
          id: "emissary",
          name: "El Emisario",
          baseHp: 90,
          speed: 1.25,
          reward: 16,
          isCavalry: false,
          distractRadius: 2.2
        },
        caceres: {
          id: "caceres",
          name: "Alonso de Cáceres",
          baseHp: 460,
          speed: 0.88,
          reward: 50,
          isCavalry: true
        }
      };

      function buildWavesForScenario(scenarioIdx) {
        const scale = 1 + scenarioIdx * 0.24;
        const waves = [
          {
            story: null,
            groups: [
              { type: "footman", count: 6 + scenarioIdx, interval: 1.25, scale }
            ]
          },
          {
            story: {
              speaker: "La Doncella de la Sierra",
              avatar: "maiden",
              text: "¡Lempira, algunas tropas a caballo se acercan por el sendero! Coloca Atalayas de Vigía para frenar su galope."
            },
            groups: [
              { type: "footman", count: 5, interval: 1.1, scale },
              { type: "cavalry", count: 3 + scenarioIdx, interval: 1.45, scale }
            ]
          },
          {
            story: {
              speaker: "La Sabia de la Montaña",
              avatar: "wise",
              text: "¡Atención, Lempira! Viene un Emisario fingiendo paz acompañado de un Arcabucero que puede herir a los guerreros débiles. ¡Sube sus rangos!"
            },
            groups: [
              { type: "emissary", count: 2, interval: 1.8, scale },
              { type: "arquebusier", count: 3 + scenarioIdx, interval: 1.65, scale },
              { type: "footman", count: 4, interval: 1.05, scale }
            ]
          },
          {
            story: null,
            groups: [
              { type: "cavalry", count: 4 + scenarioIdx, interval: 1.25, scale },
              { type: "arquebusier", count: 3, interval: 1.5, scale }
            ]
          },
          {
            story: scenarioIdx === 0
              ? {
                  speaker: "La Doncella de la Sierra",
                  avatar: "maiden",
                  text: "¡El comandante Alonso de Cáceres lidera el ataque! Reúne a los capitanes Colohel, Agaltel, Copán Galel y Cicumba."
                }
              : null,
            groups: [
              { type: "footman", count: 6, interval: 0.95, scale },
              { type: "cavalry", count: 3, interval: 1.3, scale },
              { type: "caceres", count: 1, interval: 2.0, scale }
            ]
          }
        ];

        if (scenarioIdx >= 1) {
          waves.push({
            story: {
              speaker: "La Sabia de la Montaña",
              avatar: "wise",
              text: "La niebla protege a tus guerreros. ¡Resiste el avance combinado de arcabuceros y caballería!"
            },
            groups: [
              { type: "emissary", count: 2, interval: 1.5, scale: scale * 1.08 },
              { type: "arquebusier", count: 4, interval: 1.3, scale: scale * 1.08 },
              { type: "cavalry", count: 5, interval: 1.15, scale: scale * 1.08 }
            ]
          });
        }

        if (scenarioIdx >= 3) {
          waves.push({
            story: {
              speaker: "La Doncella de la Sierra",
              avatar: "maiden",
              text: "¡Piedra Parada resiste! Alonso de Cáceres lanza su última ofensiva. ¡Defiende el honor de Lempira!"
            },
            groups: [
              { type: "cavalry", count: 6, interval: 1.05, scale: scale * 1.15 },
              { type: "arquebusier", count: 5, interval: 1.2, scale: scale * 1.15 },
              { type: "caceres", count: 2, interval: 2.5, scale: scale * 1.15 }
            ]
          });
        }

        return waves;
      }

      const CODEX_DEFENDERS = [
        {
          kind: "warrior",
          rank: 1,
          name: "Guerrero Lenca (Rango 1)",
          cost: "25 Cacao",
          desc: "Hondero ágil y económico. Es frágil ante disparos de arcabuz, pero al mejorar sube de rango."
        },
        {
          kind: "warrior",
          rank: 2,
          name: "Arquero de Cerquín (Rango 2)",
          cost: "+45 Cacao (Mejora)",
          desc: "Evolución del Guerrero Lenca con arco de madera, mayor alcance y doble resistencia."
        },
        {
          kind: "warrior",
          rank: 3,
          name: "Capitanes: Colohel, Agaltel, Copán Galel y Cicumba",
          cost: "+75 Cacao (Rango 3)",
          desc: "Líderes históricos aliados que entran al campo con armadura ceremonial, escudo y flechas de gran poder."
        },
        {
          kind: "lempira",
          rank: 1,
          name: "Lempira • Señor de la Sierra",
          cost: "85 Cacao (+90 Nv.2)",
          desc: "Héroe máximo de los pueblos lencas. Su arco largo alcanza grandes distancias con enorme precisión."
        },
        {
          kind: "tower",
          rank: 1,
          name: "Atalaya de Vigía Lenca",
          cost: "95 Cacao (+95 Nv.2)",
          desc: "Torre elevada de troncos y piedra. Sus lanzas hacen DOBLE DAÑO (2×) contra Soldados a Caballo."
        },
        {
          kind: "maiden",
          rank: 1,
          name: "La Doncella y La Sabia",
          cost: "Apoyo de la Sierra",
          desc: "Mensajeras y sabias que advierten a Lempira de emboscadas y fortalecen a los guerreros en batalla."
        }
      ];

      const CODEX_ENEMIES = [
        {
          kind: "footman",
          rank: 1,
          name: "Tropa Española a Pie",
          cost: "Infantería",
          desc: "Soldados con casco morrión, peto metálico y pica. Avanzan en grupo por el camino."
        },
        {
          kind: "cavalry",
          rank: 1,
          name: "Soldado a Caballo",
          cost: "Caballería Rápida",
          desc: "Galopa velozmente por los senderos. Las Atalayas de Vigía le infligen doble daño."
        },
        {
          kind: "arquebusier",
          rank: 1,
          name: "El Arcabucero",
          cost: "Ataque a Distancia",
          desc: "Dispara su arcabuz contra los guerreros lencas cercanos, pudiendo derrotar a los de Rango 1."
        },
        {
          kind: "emissary",
          rank: 1,
          name: "El Emisario",
          cost: "Falsa Tregua",
          desc: "Porta un estandarte de engaño que distrae y frena brevemente a los defensores cercanos."
        },
        {
          kind: "caceres",
          rank: 1,
          name: "Alonso de Cáceres",
          cost: "Comandante Jefe",
          desc: "Líder a caballo con armadura dorada y gran resistencia que encabeza el asalto final."
        }
      ];

      Object.assign(window.CerquinApp, {
        SCENARIOS,
        ALLIED_CAPTAINS,
        UNIT_SPECS,
        ENEMY_SPECS,
        buildWavesForScenario,
        CODEX_DEFENDERS,
        CODEX_ENEMIES
      });
    })();