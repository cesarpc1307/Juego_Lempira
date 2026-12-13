/* === MODULE:DATA === */
    (() => {
      "use strict";
      window.CerquinApp = window.CerquinApp || {};

      /* =====================================================================
         6 ESCENARIOS HISTÓRICOS + MODO RESISTENCIA INFINITA
         Incluyen rutas distintas, múltiples entradas y túneles subterráneos
         ===================================================================== */
      const SCENARIOS = [
        {
          id: 0,
          shortName: "Valle de Gracias",
          title: "1. Valle de Gracias: El Pacto",
          subtitle: "1 camino • Río y puente de madera",
          cols: 14,
          rows: 8,
          startCacao: 120,
          startLives: 12,
          wavesCount: 5,
          isEndless: false,
          paths: [
            [
              { c: 0, r: 2 }, { c: 3, r: 2 }, { c: 3, r: 6 },
              { c: 7, r: 6 }, { c: 7, r: 1 }, { c: 11, r: 1 },
              { c: 11, r: 4 }, { c: 13, r: 4 }
            ]
          ],
          tunnels: []
        },
        {
          id: 1,
          shortName: "Laderas de Gualapa",
          title: "2. Laderas de Gualapa",
          subtitle: "2 entradas • Senderos convergentes",
          cols: 16,
          rows: 9,
          startCacao: 135,
          startLives: 12,
          wavesCount: 6,
          isEndless: false,
          paths: [
            [
              { c: 0, r: 1 }, { c: 4, r: 1 }, { c: 4, r: 4 },
              { c: 9, r: 4 }, { c: 9, r: 2 }, { c: 13, r: 2 },
              { c: 13, r: 5 }, { c: 15, r: 5 }
            ],
            [
              { c: 0, r: 7 }, { c: 5, r: 7 }, { c: 5, r: 4 },
              { c: 9, r: 4 }, { c: 9, r: 2 }, { c: 13, r: 2 },
              { c: 13, r: 5 }, { c: 15, r: 5 }
            ]
          ],
          tunnels: []
        },
        {
          id: 2,
          shortName: "Peñón de Cerquín",
          title: "3. Peñón de Cerquín",
          subtitle: "2 entradas + 1 Túnel de montaña",
          cols: 16,
          rows: 9,
          startCacao: 150,
          startLives: 12,
          wavesCount: 6,
          isEndless: false,
          paths: [
            [
              { c: 0, r: 2 }, { c: 4, r: 2 }, { c: 4, r: 6 },
              { c: 8, r: 6 }, { c: 8, r: 3 }, { c: 12, r: 3 },
              { c: 12, r: 6 }, { c: 15, r: 6 }
            ],
            [
              { c: 0, r: 7 }, { c: 3, r: 7 },
              { c: 3, r: 7, tunnelTo: { c: 10, r: 1 } },
              { c: 10, r: 1 }, { c: 14, r: 1 }, { c: 14, r: 6 },
              { c: 15, r: 6 }
            ]
          ],
          tunnels: [
            { entry: { c: 3, r: 7 }, exit: { c: 10, r: 1 } }
          ]
        },
        {
          id: 3,
          shortName: "Cumbre del Congolón",
          title: "4. Cumbre del Congolón",
          subtitle: "2 rutas independientes en sierra",
          cols: 18,
          rows: 10,
          startCacao: 165,
          startLives: 14,
          wavesCount: 7,
          isEndless: false,
          paths: [
            [
              { c: 0, r: 1 }, { c: 5, r: 1 }, { c: 5, r: 4 },
              { c: 11, r: 4 }, { c: 11, r: 2 }, { c: 15, r: 2 },
              { c: 15, r: 5 }, { c: 17, r: 5 }
            ],
            [
              { c: 0, r: 8 }, { c: 6, r: 8 }, { c: 6, r: 6 },
              { c: 12, r: 6 }, { c: 12, r: 8 }, { c: 16, r: 8 },
              { c: 16, r: 5 }, { c: 17, r: 5 }
            ]
          ],
          tunnels: []
        },
        {
          id: 4,
          shortName: "Sierra de Coyocutena",
          title: "5. Sierra de Coyocutena",
          subtitle: "3 flancos + Túnel subterráneo",
          cols: 18,
          rows: 10,
          startCacao: 180,
          startLives: 14,
          wavesCount: 7,
          isEndless: false,
          paths: [
            [
              { c: 0, r: 1 }, { c: 4, r: 1 }, { c: 4, r: 5 },
              { c: 9, r: 5 }, { c: 9, r: 2 }, { c: 14, r: 2 },
              { c: 14, r: 5 }, { c: 17, r: 5 }
            ],
            [
              { c: 0, r: 5 }, { c: 4, r: 5 }, { c: 9, r: 5 },
              { c: 9, r: 8 }, { c: 15, r: 8 }, { c: 15, r: 5 },
              { c: 17, r: 5 }
            ],
            [
              { c: 0, r: 8 }, { c: 3, r: 8 },
              { c: 3, r: 8, tunnelTo: { c: 11, r: 4 } },
              { c: 11, r: 4 }, { c: 14, r: 4 }, { c: 14, r: 5 },
              { c: 17, r: 5 }
            ]
          ],
          tunnels: [
            { entry: { c: 3, r: 8 }, exit: { c: 11, r: 4 } }
          ]
        },
        {
          id: 5,
          shortName: "Piedra Parada",
          title: "6. Piedra Parada: Resistencia Final",
          subtitle: "3 entradas + 2 Túneles • Jefe Final",
          cols: 20,
          rows: 11,
          startCacao: 200,
          startLives: 15,
          wavesCount: 8,
          isEndless: false,
          paths: [
            [
              { c: 0, r: 1 }, { c: 5, r: 1 }, { c: 5, r: 4 },
              { c: 10, r: 4 }, { c: 10, r: 2 }, { c: 15, r: 2 },
              { c: 15, r: 5 }, { c: 19, r: 5 }
            ],
            [
              { c: 0, r: 5 }, { c: 3, r: 5 },
              { c: 3, r: 5, tunnelTo: { c: 8, r: 8 } },
              { c: 8, r: 8 }, { c: 13, r: 8 }, { c: 13, r: 5 },
              { c: 19, r: 5 }
            ],
            [
              { c: 0, r: 9 }, { c: 4, r: 9 },
              { c: 4, r: 9, tunnelTo: { c: 12, r: 1 } },
              { c: 12, r: 1 }, { c: 17, r: 1 }, { c: 17, r: 5 },
              { c: 19, r: 5 }
            ]
          ],
          tunnels: [
            { entry: { c: 3, r: 5 }, exit: { c: 8, r: 8 } },
            { entry: { c: 4, r: 9 }, exit: { c: 12, r: 1 } }
          ]
        },
        {
          id: 6,
          shortName: "Celaque Infinito",
          title: "7. Guardianes de Celaque (Infinito)",
          subtitle: "Oleadas sin fin • Récord de supervivencia",
          cols: 20,
          rows: 11,
          startCacao: 220,
          startLives: 15,
          wavesCount: 999,
          isEndless: true,
          paths: [
            [
              { c: 0, r: 2 }, { c: 4, r: 2 }, { c: 4, r: 7 },
              { c: 10, r: 7 }, { c: 10, r: 3 }, { c: 16, r: 3 },
              { c: 16, r: 6 }, { c: 19, r: 6 }
            ],
            [
              { c: 0, r: 8 }, { c: 3, r: 8 },
              { c: 3, r: 8, tunnelTo: { c: 11, r: 1 } },
              { c: 11, r: 1 }, { c: 17, r: 1 }, { c: 17, r: 6 },
              { c: 19, r: 6 }
            ]
          ],
          tunnels: [
            { entry: { c: 3, r: 8 }, exit: { c: 11, r: 1 } }
          ]
        }
      ];

      /* =====================================================================
         MEJORAS PERMANENTES DE LA ALDEA LENCA (COMPRADAS CON CACAO DORADO)
         ===================================================================== */
      const VILLAGE_UPGRADES = [
        {
          id: "cacaoHarvest",
          name: "Cosecha de Cacao",
          desc: "Inicia cada batalla con +30 semillas de cacao extra por nivel.",
          maxLevel: 3,
          costs: [40, 80, 130]
        },
        {
          id: "oakShields",
          name: "Escudos de Roble Lenca",
          desc: "Aumenta +20% la resistencia de tus guerreros ante arcabuces.",
          maxLevel: 3,
          costs: [45, 90, 140]
        },
        {
          id: "hawkFeathers",
          name: "Plumas de Quetzal y Águila",
          desc: "Aumenta +12% el alcance y daño de Lempira y los Capitanes.",
          maxLevel: 3,
          costs: [50, 100, 150]
        },
        {
          id: "penonWall",
          name: "Muralla del Peñón",
          desc: "Añade +2 escudos adicionales a la fortaleza al iniciar.",
          maxLevel: 3,
          costs: [45, 85, 135]
        }
      ];

      const ALLIED_CAPTAINS = ["Colohel", "Agaltel", "Copán Galel", "Cicumba"];

      const UNIT_SPECS = {
        warrior: {
          id: "warrior",
          baseName: "Guerrero Lenca",
          cost: 30,
          ranks: [
            {
              rank: 1,
              title: "Hondero de la Sierra",
              maxHp: 42,
              range: 2.35,
              damage: 13,
              fireInterval: 0.76,
              projSpeed: 10.5,
              projKind: "stone",
              upgradeCost: 50
            },
            {
              rank: 2,
              title: "Arquero de Cerquín",
              maxHp: 92,
              range: 3.0,
              damage: 27,
              fireInterval: 0.66,
              projSpeed: 12.5,
              projKind: "arrow",
              upgradeCost: 85
            },
            {
              rank: 3,
              title: "Capitán Aliado",
              maxHp: 185,
              range: 3.6,
              damage: 52,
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
          cost: 90,
          ranks: [
            {
              rank: 1,
              title: "Lempira",
              maxHp: 175,
              range: 3.7,
              damage: 45,
              fireInterval: 0.96,
              projSpeed: 14.5,
              projKind: "lempira_arrow",
              upgradeCost: 95
            },
            {
              rank: 2,
              title: "Lempira • Señor de la Sierra",
              maxHp: 290,
              range: 4.4,
              damage: 76,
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
          cost: 100,
          ranks: [
            {
              rank: 1,
              title: "Atalaya de Vigía",
              maxHp: 240,
              range: 3.45,
              damage: 34,
              cavalryMultiplier: 2.1,
              fireInterval: 1.05,
              projSpeed: 13.0,
              projKind: "spear",
              upgradeCost: 100
            },
            {
              rank: 2,
              title: "Atalaya Fortificada",
              maxHp: 380,
              range: 4.15,
              damage: 58,
              cavalryMultiplier: 2.35,
              fireInterval: 0.88,
              projSpeed: 14.5,
              projKind: "spear",
              upgradeCost: null
            }
          ]
        }
      };

      /* Enemigos más resistentes y tácticos para un reto justo */
      const ENEMY_SPECS = {
        footman: {
          id: "footman",
          name: "Tropa Española a Pie",
          baseHp: 82,
          speed: 1.18,
          reward: 10,
          stoneArmor: 0.75, // Resiste un poco las piedras básicas de Rango 1
          isCavalry: false
        },
        cavalry: {
          id: "cavalry",
          name: "Soldado a Caballo",
          baseHp: 135,
          speed: 2.05,
          reward: 15,
          stoneArmor: 0.85,
          isCavalry: true
        },
        arquebusier: {
          id: "arquebusier",
          name: "El Arcabucero",
          baseHp: 118,
          speed: 0.94,
          reward: 16,
          stoneArmor: 1.0,
          isCavalry: false,
          attackRange: 2.45,
          attackDamage: 32,
          attackCooldown: 2.3
        },
        emissary: {
          id: "emissary",
          name: "El Emisario",
          baseHp: 120,
          speed: 1.32,
          reward: 14,
          stoneArmor: 1.0,
          isCavalry: false,
          distractRadius: 2.35
        },
        caceres: {
          id: "caceres",
          name: "Alonso de Cáceres",
          baseHp: 640,
          speed: 0.92,
          reward: 45,
          stoneArmor: 0.7,
          isCavalry: true
        }
      };

      function generateSingleWave(scenarioIdx, waveNum, diffMultiplier, hasTunnels, pathsCount) {
        const scale = (1 + scenarioIdx * 0.22 + waveNum * 0.14) * diffMultiplier;
        let story = null;

        if (waveNum === 1 && pathsCount > 1) {
          story = {
            speaker: "La Doncella de la Sierra",
            avatar: "maiden",
            text: `¡Lempira, alerta! Las tropas enemigas avanzan por ${pathsCount} caminos distintos hacia nuestra fortaleza. ¡Vigila todos los flancos!`
          };
        } else if (waveNum === 2) {
          story = {
            speaker: "La Doncella de la Sierra",
            avatar: "maiden",
            text: "¡Lempira, algunas tropas a caballo vienen galopando! Construye Atalayas de Vigía en los cruces para detener su avance."
          };
        } else if (waveNum === 3) {
          story = {
            speaker: "La Sabia de la Montaña",
            avatar: "wise",
            text: hasTunnels
              ? "¡Cuidado, Lempira! Un Emisario y varios Arcabuceros usan los túneles ocultos de la montaña. ¡Sube de rango a tus guerreros!"
              : "¡Atención, Lempira! Viene un Emisario con falsa bandera de paz junto a Arcabuceros que atacan a tus guerreros débiles. ¡Mejóralos!"
          };
        } else if (waveNum === 5) {
          story = {
            speaker: "La Doncella de la Sierra",
            avatar: "maiden",
            text: "¡El comandante Alonso de Cáceres dirige la ofensiva! Reúne a Colohel, Agaltel, Copán Galel y Cicumba para resistir."
          };
        }

        const groups = [];
        if (waveNum === 1) {
          groups.push({ type: "footman", count: 7 + scenarioIdx, interval: 1.15, scale });
        } else if (waveNum === 2) {
          groups.push({ type: "footman", count: 6, interval: 1.0, scale });
          groups.push({ type: "cavalry", count: 4 + scenarioIdx, interval: 1.35, scale });
        } else if (waveNum === 3) {
          groups.push({ type: "emissary", count: 2, interval: 1.6, scale });
          groups.push({ type: "arquebusier", count: 4 + Math.floor(scenarioIdx / 2), interval: 1.45, scale });
          groups.push({ type: "footman", count: 5, interval: 0.95, scale });
        } else if (waveNum === 4) {
          groups.push({ type: "cavalry", count: 5 + scenarioIdx, interval: 1.15, scale });
          groups.push({ type: "arquebusier", count: 4, interval: 1.35, scale });
        } else if (waveNum === 5) {
          groups.push({ type: "footman", count: 7, interval: 0.9, scale });
          groups.push({ type: "cavalry", count: 4, interval: 1.2, scale });
          groups.push({ type: "caceres", count: 1, interval: 2.0, scale });
        } else {
          groups.push({ type: "emissary", count: 3, interval: 1.3, scale });
          groups.push({ type: "arquebusier", count: 5, interval: 1.2, scale });
          groups.push({ type: "cavalry", count: 6, interval: 1.05, scale });
          if (waveNum >= 7) {
            groups.push({ type: "caceres", count: 1 + Math.floor(waveNum / 7), interval: 2.4, scale });
          }
        }

        return { waveNum, story, groups };
      }

      function buildWavesForScenario(scenario, diffMultiplier) {
        if (scenario.isEndless) {
          return [generateSingleWave(scenario.id, 1, diffMultiplier, scenario.tunnels.length > 0, scenario.paths.length)];
        }
        const list = [];
        for (let w = 1; w <= scenario.wavesCount; w++) {
          list.push(generateSingleWave(scenario.id, w, diffMultiplier, scenario.tunnels.length > 0, scenario.paths.length));
        }
        return list;
      }

      const CODEX_DEFENDERS = [
        {
          kind: "warrior",
          rank: 1,
          name: "Guerrero Lenca (Rango 1)",
          cost: "30 Cacao",
          desc: "Hondero ágil y económico. Es frágil ante disparos de arcabuz y sus piedras hacen menos daño a armaduras pesadas hasta subir de rango."
        },
        {
          kind: "warrior",
          rank: 2,
          name: "Arquero de Cerquín (Rango 2)",
          cost: "+50 Cacao (Mejora)",
          desc: "Evolución del Guerrero Lenca con arco de madera, mayor alcance y doble resistencia."
        },
        {
          kind: "warrior",
          rank: 3,
          name: "Capitanes: Colohel, Agaltel, Copán Galel y Cicumba",
          cost: "+85 Cacao (Rango 3)",
          desc: "Líderes históricos aliados que entran al campo con armadura ceremonial, escudo lenca y flechas de gran poder."
        },
        {
          kind: "lempira",
          rank: 1,
          name: "Lempira • Señor de la Sierra",
          cost: "90 Cacao (+95 Nv.2)",
          desc: "Héroe máximo de los pueblos lencas. Su arco largo alcanza grandes distancias con enorme precisión."
        },
        {
          kind: "tower",
          rank: 1,
          name: "Atalaya de Vigía Lenca",
          cost: "100 Cacao (+100 Nv.2)",
          desc: "Torre elevada de troncos y piedra. Sus lanzas infligen más del DOBLE DE DAÑO contra Soldados a Caballo."
        },
        {
          kind: "maiden",
          rank: 1,
          name: "La Doncella y La Sabia",
          cost: "Apoyo de la Sierra",
          desc: "Mensajeras y sabias que advierten a Lempira de emboscadas en los túneles y curan a los guerreros heridos."
        }
      ];

      const CODEX_ENEMIES = [
        {
          kind: "footman",
          rank: 1,
          name: "Tropa Española a Pie",
          cost: "Armadura Ligera",
          desc: "Soldados con casco morrión y pica. Resisten parcialmente las piedras básicas de Rango 1."
        },
        {
          kind: "cavalry",
          rank: 1,
          name: "Soldado a Caballo",
          cost: "Caballería Veloz",
          desc: "Galopa rápido por los senderos. Las Atalayas de Vigía son su mayor debilidad."
        },
        {
          kind: "arquebusier",
          rank: 1,
          name: "El Arcabucero",
          cost: "Fuego de Arcabuz",
          desc: "Dispara humo y plomo contra los guerreros lencas cercanos, pudiendo derrotar a los de Rango 1."
        },
        {
          kind: "emissary",
          rank: 1,
          name: "El Emisario",
          cost: "Engaño de Tregua",
          desc: "Porta un estandarte que distrae y reduce la velocidad de ataque de los defensores cercanos."
        },
        {
          kind: "caceres",
          rank: 1,
          name: "Alonso de Cáceres",
          cost: "Comandante Jefe",
          desc: "Líder a caballo con coraza dorada y gran resistencia que encabeza los asaltos principales."
        }
      ];

      Object.assign(window.CerquinApp, {
        SCENARIOS,
        VILLAGE_UPGRADES,
        ALLIED_CAPTAINS,
        UNIT_SPECS,
        ENEMY_SPECS,
        generateSingleWave,
        buildWavesForScenario,
        CODEX_DEFENDERS,
        CODEX_ENEMIES
      });
    })();