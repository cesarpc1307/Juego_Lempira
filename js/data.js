/* === START MODULE: DATA === */
    (() => {
      "use strict";

      /* 6 Escenarios históricos del departamento de Lempira + Modo Infinito */
      const SCENARIOS = [
        {
          id: 0,
          shortName: "Valle de Gracias",
          title: "1. Valle de Gracias: El Pacto",
          subtitle: "1 camino • Río y puente de madera",
          cols: 14,
          rows: 8,
          startCacao: 145,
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
          startCacao: 165,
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
          startCacao: 185,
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
          startCacao: 205,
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
          startCacao: 225,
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
          startCacao: 245,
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
          startCacao: 260,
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

      /* Mejoras permanentes de la Aldea Lenca */
      const VILLAGE_UPGRADES = [
        {
          id: "cacaoReserve",
          name: "Granero de Cacao",
          maxLevel: 4,
          costPerLevel: 25,
          desc: "+25 semillas de cacao iniciales en cada misión."
        },
        {
          id: "stoneWall",
          name: "Murallas de Cerquín",
          maxLevel: 4,
          costPerLevel: 30,
          desc: "+2 escudos extra de resistencia en el Peñón."
        },
        {
          id: "lencaTraining",
          name: "Entrenamiento de Guerreros",
          maxLevel: 4,
          costPerLevel: 35,
          desc: "+15% de vida y daño para todos los guerreros lencas."
        },
        {
          id: "hawkFeathers",
          name: "Plumas del Señor de la Sierra",
          maxLevel: 3,
          costPerLevel: 40,
          desc: "+12% de alcance y cadencia para Lempira."
        }
      ];

      const ALLIED_CAPTAINS = ["Colohel", "Agaltel", "Copán Galel", "Cicumba"];

      const UNIT_SPECS = {
        warrior: {
          id: "warrior",
          baseName: "Guerrero Lenca",
          cost: 15,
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
              upgradeCost: 35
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
              upgradeCost: 65
            },
            {
              rank: 3,
              title: "Capitán Aliado",
              maxHp: 185,
              range: 3.6,
              damage: 54,
              fireInterval: 0.55,
              projSpeed: 14.0,
              projKind: "captain_arrow",
              upgradeCost: null
            }
          ]
        },
        planter: {
          id: "planter",
          baseName: "Sembrador de Cacao",
          cost: 40,
          ranks: [
            {
              rank: 1,
              title: "Sembrador de Cacao",
              maxHp: 68,
              range: 1.4,
              damage: 0,
              harvestAmount: 18,
              harvestInterval: 8.2,
              fireInterval: 8.2,
              upgradeCost: 45
            },
            {
              rank: 2,
              title: "Maestro Cacaotero",
              maxHp: 120,
              range: 1.6,
              damage: 0,
              harvestAmount: 30,
              harvestInterval: 6.4,
              fireInterval: 6.4,
              upgradeCost: null
            }
          ]
        },
        mist: {
          id: "mist",
          baseName: "Sabia de la Niebla",
          cost: 65,
          ranks: [
            {
              rank: 1,
              title: "Sabia de la Niebla",
              maxHp: 95,
              range: 2.55,
              damage: 7,
              slowFactor: 0.55,
              fireInterval: 0.85,
              upgradeCost: 60
            },
            {
              rank: 2,
              title: "Gran Sabia de Celaque",
              maxHp: 150,
              range: 3.15,
              damage: 14,
              slowFactor: 0.42,
              fireInterval: 0.72,
              upgradeCost: null
            }
          ]
        },
        wheel: {
          id: "wheel",
          baseName: "Rueda de Flechas",
          cost: 75,
          ranks: [
            {
              rank: 1,
              title: "Rueda de Flechas",
              maxHp: 140,
              range: 2.15,
              damage: 18,
              radialCount: 8,
              fireInterval: 1.15,
              projSpeed: 11.5,
              projKind: "arrow",
              upgradeCost: 65
            },
            {
              rank: 2,
              title: "Rueda de Doble Corona",
              maxHp: 210,
              range: 2.55,
              damage: 30,
              radialCount: 12,
              fireInterval: 0.92,
              projSpeed: 13.0,
              projKind: "captain_arrow",
              upgradeCost: null
            }
          ]
        },
        catapult: {
          id: "catapult",
          baseName: "Lanzarrocas",
          cost: 85,
          ranks: [
            {
              rank: 1,
              title: "Lanzarrocas de Barranco",
              maxHp: 165,
              range: 3.3,
              damage: 34,
              splashRadius: 1.18,
              fireInterval: 1.65,
              projSpeed: 8.8,
              projKind: "boulder",
              upgradeCost: 75
            },
            {
              rank: 2,
              title: "Catapulta de Peñascos",
              maxHp: 250,
              range: 3.85,
              damage: 58,
              splashRadius: 1.48,
              fireInterval: 1.4,
              projSpeed: 9.8,
              projKind: "boulder",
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
              damage: 46,
              fireInterval: 0.95,
              projSpeed: 14.5,
              projKind: "lempira_arrow",
              upgradeCost: 90
            },
            {
              rank: 2,
              title: "Lempira • Señor de la Sierra",
              maxHp: 290,
              range: 4.4,
              damage: 78,
              fireInterval: 0.76,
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
              damage: 35,
              cavalryMultiplier: 2.15,
              fireInterval: 1.05,
              projSpeed: 13.0,
              projKind: "spear",
              upgradeCost: 95
            },
            {
              rank: 2,
              title: "Atalaya Fortificada",
              maxHp: 380,
              range: 4.15,
              damage: 60,
              cavalryMultiplier: 2.4,
              fireInterval: 0.88,
              projSpeed: 14.5,
              projKind: "spear",
              upgradeCost: null
            }
          ]
        }
      };

      const POWER_SPECS = {
        wasps: {
          id: "wasps",
          name: "Enjambre de Avispas",
          cost: 0,
          cooldown: 22,
          radius: 1.45,
          duration: 5.2
        },
        fire: {
          id: "fire",
          name: "Lluvia de Fuego Ocote",
          cost: 35,
          cooldown: 26,
          radius: 1.5,
          duration: 4.6
        },
        ambush: {
          id: "ambush",
          name: "Emboscada en el Camino",
          cost: 0,
          cooldown: 28,
          radius: 1.15,
          duration: 14.0
        }
      };

      const ENEMY_SPECS = {
        footman: {
          id: "footman",
          name: "Tropa Española a Pie",
          baseHp: 82,
          speed: 1.18,
          reward: 14,
          stoneArmor: 0.75,
          isCavalry: false
        },
        cavalry: {
          id: "cavalry",
          name: "Soldado a Caballo",
          baseHp: 135,
          speed: 2.05,
          reward: 20,
          stoneArmor: 0.85,
          isCavalry: true
        },
        arquebusier: {
          id: "arquebusier",
          name: "El Arcabucero",
          baseHp: 118,
          speed: 0.94,
          reward: 22,
          stoneArmor: 1.0,
          isCavalry: false,
          attackRange: 2.45,
          attackDamage: 30,
          attackCooldown: 2.35
        },
        emissary: {
          id: "emissary",
          name: "El Emisario",
          baseHp: 120,
          speed: 1.32,
          reward: 19,
          stoneArmor: 1.0,
          isCavalry: false,
          distractRadius: 2.35
        },
        caceres: {
          id: "caceres",
          name: "Alonso de Cáceres",
          baseHp: 640,
          speed: 0.92,
          reward: 65,
          stoneArmor: 0.7,
          isCavalry: true
        }
      };

      function generateSingleWave(scenarioId, waveIdx, diffMult = 1.0) {
        const w = waveIdx + 1;
        const scale = (1 + scenarioId * 0.22 + waveIdx * 0.16) * diffMult;
        const groups = [];

        groups.push({
          type: "footman",
          count: 5 + w + Math.floor(scenarioId * 0.8),
          interval: Math.max(0.75, 1.25 - waveIdx * 0.06),
          hp: Math.round(ENEMY_SPECS.footman.baseHp * scale),
          speed: ENEMY_SPECS.footman.speed * (1 + waveIdx * 0.02),
          reward: ENEMY_SPECS.footman.reward
        });

        if (w >= 2 || scenarioId >= 1) {
          groups.push({
            type: "cavalry",
            count: 2 + Math.floor(w * 0.75) + Math.floor(scenarioId * 0.5),
            interval: Math.max(1.05, 1.65 - waveIdx * 0.06),
            hp: Math.round(ENEMY_SPECS.cavalry.baseHp * scale),
            speed: ENEMY_SPECS.cavalry.speed,
            reward: ENEMY_SPECS.cavalry.reward
          });
        }

        if (w >= 3 || scenarioId >= 1) {
          groups.push({
            type: "arquebusier",
            count: 1 + Math.floor(w * 0.55) + Math.floor(scenarioId * 0.4),
            interval: 1.75,
            hp: Math.round(ENEMY_SPECS.arquebusier.baseHp * scale),
            speed: ENEMY_SPECS.arquebusier.speed,
            reward: ENEMY_SPECS.arquebusier.reward
          });
        }

        if (w >= 4 || scenarioId >= 2) {
          groups.push({
            type: "emissary",
            count: 1 + Math.floor(w * 0.35),
            interval: 2.1,
            hp: Math.round(ENEMY_SPECS.emissary.baseHp * scale),
            speed: ENEMY_SPECS.emissary.speed,
            reward: ENEMY_SPECS.emissary.reward
          });
        }

        const scenario = SCENARIOS[scenarioId];
        if ((scenario && !scenario.isEndless && w === scenario.wavesCount) || (scenario && scenario.isEndless && w % 5 === 0)) {
          groups.push({
            type: "caceres",
            count: scenario && scenario.isEndless ? Math.max(1, Math.floor(w / 5)) : 1,
            interval: 3.0,
            hp: Math.round(ENEMY_SPECS.caceres.baseHp * (1 + scenarioId * 0.25) * diffMult),
            speed: ENEMY_SPECS.caceres.speed,
            reward: ENEMY_SPECS.caceres.reward
          });
        }

        return groups;
      }

      function buildWavesForScenario(scenarioId, diffMult = 1.0) {
        const scenario = SCENARIOS[scenarioId];
        const count = scenario.isEndless ? 10 : scenario.wavesCount;
        const waves = [];
        for (let i = 0; i < count; i++) {
          waves.push(generateSingleWave(scenarioId, i, diffMult));
        }
        return waves;
      }

      const CODEX_DEFENDERS = [
        {
          kind: "warrior",
          rank: 1,
          name: "Guerrero Lenca (Rango 1)",
          cost: "15 Cacao",
          desc: "Muy económico para desplegar varios rápido. Al sobrevivir y subir de rango se convierte en Arquero y luego en Capitán (Colohel, Agaltel, Copán Galel o Cicumba)."
        },
        {
          kind: "planter",
          rank: 1,
          name: "Sembrador de Cacao",
          cost: "40 Cacao (+45 Nv.2)",
          desc: "Cultiva cacao en las laderas y cosecha +18 semillas cada pocos segundos para financiar todo tu ejército."
        },
        {
          kind: "mist",
          rank: 1,
          name: "Sabia de la Niebla",
          cost: "65 Cacao (+60 Nv.2)",
          desc: "Invoca la bruma fría de Celaque a su alrededor, ralentizando a la mitad a caballos y tropas que entren en su círculo."
        },
        {
          kind: "wheel",
          rank: 1,
          name: "Rueda de Flechas",
          cost: "75 Cacao (+65 Nv.2)",
          desc: "Ingenio giratorio de madera que dispara 8 flechas en todas direcciones a la vez. Devastador en curvas y cruces."
        },
        {
          kind: "catapult",
          rank: 1,
          name: "Lanzarrocas de Barranco",
          cost: "85 Cacao (+75 Nv.2)",
          desc: "Arroja peñascos pesados que aplastan grupos enteros de soldados con daño en área."
        },
        {
          kind: "lempira",
          rank: 1,
          name: "Lempira • Señor de la Sierra",
          cost: "90 Cacao (+90 Nv.2)",
          desc: "Héroe máximo de los pueblos lencas. Su arco largo alcanza grandes distancias con enorme precisión."
        },
        {
          kind: "tower",
          rank: 1,
          name: "Atalaya de Vigía Lenca",
          cost: "100 Cacao (+95 Nv.2)",
          desc: "Torre elevada cuyas lanzas infligen más del DOBLE DE DAÑO contra Soldados a Caballo."
        },
        {
          kind: "maiden",
          rank: 1,
          name: "Poderes: Avispas, Fuego Ocote y Emboscada",
          cost: "Botones Q / E / R",
          desc: "Lanza panales de avispas que espantan caballos, flechas encendidas con ocote o guerreros emboscados sobre el camino."
        }
      ];

      const CODEX_ENEMIES = [
        {
          kind: "footman",
          rank: 1,
          name: "Tropa Española a Pie",
          cost: "Resistencia Media",
          desc: "Infantería con coraza y casco morrión. Sus armaduras resisten parcialmente las piedras básicas; usa Arqueros o Ruedas de Flechas."
        },
        {
          kind: "cavalry",
          rank: 1,
          name: "Soldado a Caballo",
          cost: "Alta Velocidad",
          desc: "Caballería veloz que cruza rápido el valle. Vulnerable ante las Atalayas de Vigía (2× daño), la Sabia de la Niebla y las Avispas."
        },
        {
          kind: "arquebusier",
          rank: 1,
          name: "El Arcabucero",
          cost: "Ataque a Distancia",
          desc: "Dispara su arcabuz contra tus defensores más cercanos, derrotando rápido a los Guerreros de Rango 1 sin apoyo."
        },
        {
          kind: "emissary",
          rank: 1,
          name: "El Emisario",
          cost: "Engaño Táctico",
          desc: "Avanza con falso pergamino de tregua que distrae a los defensores cercanos, reduciendo su velocidad de ataque."
        },
        {
          kind: "caceres",
          rank: 1,
          name: "Alonso de Cáceres (Comandante)",
          cost: "Jefe de Asalto",
          desc: "Comandante a caballo con armadura dorada y gran resistencia. Combina Atalayas, Lanzarrocas y a Lempira para detenerlo."
        }
      ];

      window.CerquinApp = window.CerquinApp || {};
      Object.assign(window.CerquinApp, {
        SCENARIOS,
        VILLAGE_UPGRADES,
        ALLIED_CAPTAINS,
        UNIT_SPECS,
        POWER_SPECS,
        ENEMY_SPECS,
        generateSingleWave,
        buildWavesForScenario,
        CODEX_DEFENDERS,
        CODEX_ENEMIES
      });
    })();
    /* === END MODULE: DATA === */