// LAB CONTENT — Early Statehood, Days 2–3 (built in). Includes Spanish (es) and simplified (simple) versions.
window.LABS = window.LABS || {};
window.LABS["road-to-rio-grande"] = {
  "id": "road-to-rio-grande",
  "course": "7",
  "unit": "Unit 7 · Early Statehood",
  "title": "The Road to the Rio Grande",
  "subtitle": "Early Statehood · The U.S.-Mexican War & the Compromise of 1850",
  "rooms": [
    {
      "kicker": "Room I",
      "title": "The Border Dispute",
      "reading": [
        "In 1845, the United States annexed Texas, and Texas became the 28th state. Many Americans believed in Manifest Destiny, the idea that the United States was meant to stretch from the Atlantic Ocean to the Pacific Ocean.",
        "But Texas and Mexico still disagreed about where Texas ended. The United States claimed the border was the Rio Grande. Mexico insisted the border was the Nueces River, which sits farther north. The land between the two rivers became disputed territory, meaning both sides claimed it.",
        "Mexico had another worry. Mexican leaders feared the United States would not stop at Texas and would try to take Mexico's lands in the west, including California."
      ],
      "map": "border",
      "questions": [
        {
          "id": "r1q1",
          "type": "highlight",
          "hint": "Look in the second paragraph. Find the sentence that names the Nueces River.",
          "prompt": "Annotate it: tap the sentence that tells which river Mexico said was the border.",
          "find": [
            "Mexico insisted the border was the Nueces River"
          ],
          "tag": "Mexico's claim",
          "simple": "Tap the sentence that tells which river Mexico said was the border.",
          "es": {
            "prompt": "Anótalo: toca la oración que dice qué río era la frontera según México.",
            "tag": "Reclamo de México",
            "hint": "Busca en el segundo párrafo la oración que nombra el río Nueces.",
            "simple": "Toca la oración que dice qué río era la frontera según México."
          }
        },
        {
          "id": "r1q2",
          "type": "map",
          "hint": "Find the two rivers on the map. The land both sides wanted sits between them.",
          "prompt": "Use the map. Tap the area that BOTH the United States and Mexico claimed.",
          "answer": "disputed",
          "simple": "Tap the land between the two rivers that both countries wanted.",
          "es": {
            "prompt": "Usa el mapa. Toca el área que reclamaban TANTO Estados Unidos COMO México.",
            "hint": "Busca los dos ríos en el mapa. La tierra que ambos querían está entre ellos.",
            "simple": "Toca la tierra entre los dos ríos que ambos países querían."
          }
        },
        {
          "id": "r1q3",
          "type": "mc",
          "hint": "Reread the first paragraph. Look for the idea about stretching from ocean to ocean.",
          "prompt": "Which idea made many Americans want land all the way to the Pacific Ocean?",
          "options": [
            "Manifest Destiny",
            "Popular sovereignty",
            "Free enterprise",
            "The Fugitive Slave Act"
          ],
          "answer": 0,
          "simple": "What idea said the U.S. should stretch from ocean to ocean?",
          "es": {
            "prompt": "¿Qué idea hizo que muchos estadounidenses quisieran tierras hasta el océano Pacífico?",
            "options": [
              "El Destino Manifiesto",
              "La soberanía popular",
              "La libre empresa",
              "La Ley de Esclavos Fugitivos"
            ],
            "hint": "Vuelve a leer el primer párrafo. Busca la idea de extenderse de océano a océano.",
            "simple": "¿Qué idea decía que EE. UU. debía extenderse de océano a océano?"
          }
        }
      ],
      "es": {
        "title": "La disputa por la frontera",
        "reading": [
          [
            "En 1845, Estados Unidos anexó Texas, y Texas se convirtió en el estado número 28.",
            "Muchos estadounidenses creían en el Destino Manifiesto, la idea de que Estados Unidos debía extenderse desde el océano Atlántico hasta el océano Pacífico."
          ],
          [
            "Pero Texas y México todavía no estaban de acuerdo sobre dónde terminaba Texas.",
            "Estados Unidos decía que la frontera era el río Grande (en México lo llaman río Bravo).",
            "México insistía en que la frontera era el río Nueces, que está más al norte.",
            "La tierra entre los dos ríos se volvió territorio en disputa, es decir, ambos lados la reclamaban."
          ],
          [
            "México tenía otra preocupación.",
            "Los líderes mexicanos temían que Estados Unidos no se detendría en Texas y trataría de quitarle a México sus tierras del oeste, incluida California."
          ]
        ]
      }
    },
    {
      "kicker": "Room II",
      "title": "The Spark",
      "reading": [
        "In 1846, President James K. Polk sent U.S. troops under General Zachary Taylor into the disputed land, all the way to the Rio Grande. Mexico sent its own troops to the area.",
        "In April 1846, Mexican forces attacked a group of American soldiers north of the Rio Grande, near present-day Brownsville. Several American soldiers were killed. Polk quickly asked Congress to declare war.",
        {
          "quote": "Mexico has passed the boundary of the United States, has invaded our territory and shed American blood upon the American soil.",
          "cite": "President James K. Polk, War Message to Congress, May 11, 1846"
        },
        "Congress declared war on Mexico in May 1846. Mexico saw things differently. To Mexico, American troops were the invaders, because they had marched into land that Mexico said was its own."
      ],
      "questions": [
        {
          "id": "r2q1",
          "type": "highlight",
          "hint": "Find the sentence that tells what happened in April 1846.",
          "prompt": "Annotate it: tap the sentence that describes the event that started the war.",
          "find": [
            "Mexican forces attacked a group of American soldiers"
          ],
          "tag": "The spark",
          "simple": "Tap the sentence about the attack that started the war.",
          "es": {
            "prompt": "Anótalo: toca la oración que describe el suceso que empezó la guerra.",
            "tag": "La chispa",
            "hint": "Busca la oración que dice qué pasó en abril de 1846.",
            "simple": "Toca la oración sobre el ataque que empezó la guerra."
          }
        },
        {
          "id": "r2q2",
          "type": "text",
          "hint": "His name is in the very first sentence of the reading.",
          "prompt": "Who was president of the United States when the war started? (last name is fine)",
          "accept": [
            "polk",
            "james polk",
            "james k polk",
            "president polk",
            "james k. polk",
            "james knox polk"
          ],
          "placeholder": "Type your answer",
          "simple": "Who was the U.S. president? (last name)",
          "es": {
            "prompt": "¿Quién era el presidente de Estados Unidos cuando empezó la guerra? (basta con el apellido)",
            "placeholder": "Escribe tu respuesta",
            "hint": "Su nombre está en la primera oración de la lectura.",
            "accept": [
              "presidente polk"
            ],
            "simple": "¿Quién era el presidente de EE. UU.? (apellido)"
          }
        },
        {
          "id": "r2q3",
          "type": "mc",
          "hint": "Think back to Room I. Which river did Mexico say was the border?",
          "prompt": "Polk called the land where the fighting happened “American soil.” Why would Mexico disagree?",
          "options": [
            "Mexico said the border was the Nueces River, so that land belonged to Mexico.",
            "The fighting actually happened in California.",
            "Mexico did not have an army near Texas.",
            "Polk was talking about a different war."
          ],
          "answer": 0,
          "simple": "Why did Mexico say the land was NOT American soil?",
          "es": {
            "prompt": "Polk llamó a la tierra donde fue la pelea “suelo estadounidense”. ¿Por qué México no estaría de acuerdo?",
            "options": [
              "México decía que la frontera era el río Nueces, así que esa tierra era de México.",
              "En realidad la pelea fue en California.",
              "México no tenía ejército cerca de Texas.",
              "Polk hablaba de otra guerra."
            ],
            "hint": "Recuerda la Sala I. ¿Qué río era la frontera según México?",
            "simple": "¿Por qué México decía que esa tierra NO era estadounidense?"
          }
        }
      ],
      "es": {
        "title": "La chispa",
        "reading": [
          [
            "En 1846, el presidente James K. Polk envió tropas de EE. UU. al mando del general Zachary Taylor a la tierra en disputa, hasta el río Grande.",
            "México envió sus propias tropas a la zona."
          ],
          [
            "En abril de 1846, fuerzas mexicanas atacaron a un grupo de soldados estadounidenses al norte del río Grande, cerca de lo que hoy es Brownsville.",
            "Varios soldados estadounidenses murieron.",
            "Polk rápidamente le pidió al Congreso que declarara la guerra."
          ],
          {
            "quote": "México ha cruzado la frontera de Estados Unidos, ha invadido nuestro territorio y ha derramado sangre estadounidense en suelo estadounidense.",
            "cite": "Presidente James K. Polk, Mensaje de guerra al Congreso, 11 de mayo de 1846 (traducción)"
          },
          [
            "El Congreso declaró la guerra a México en mayo de 1846.",
            "México veía las cosas de otra manera.",
            "Para México, los invasores eran las tropas estadounidenses, porque habían entrado a una tierra que México decía que era suya."
          ]
        ]
      }
    },
    {
      "kicker": "Room III",
      "title": "The War",
      "reading": [
        "The war began in 1846. Texans played a big part in the fighting. Jack Coffee Hays led Texas Rangers who scouted for the U.S. Army. In September 1846, Hays and his Rangers fought in the Battle of Monterrey. The Rangers were known as tough, fast riders.",
        "The U.S. Army had better weapons, more supplies, and stronger leadership than Mexico's forces. In September 1847, American troops captured Mexico City, the capital of Mexico.",
        "Mexico was defeated in less than two years. In February 1848, the two countries signed the Treaty of Guadalupe Hidalgo to end the war."
      ],
      "questions": [
        {
          "id": "r3q1",
          "type": "highlight",
          "hint": "Look in the second paragraph for three things the U.S. Army had that Mexico's forces didn't.",
          "prompt": "Annotate it: tap the sentence that explains why the United States won.",
          "find": [
            "better weapons, more supplies, and stronger leadership"
          ],
          "tag": "Why the U.S. won",
          "simple": "Tap the sentence that tells why the U.S. won.",
          "es": {
            "prompt": "Anótalo: toca la oración que explica por qué ganó Estados Unidos.",
            "tag": "Por qué ganó EE. UU.",
            "hint": "Busca en el segundo párrafo tres cosas que tenía el Ejército de EE. UU.",
            "simple": "Toca la oración que dice por qué ganó EE. UU."
          }
        },
        {
          "id": "r3q2",
          "type": "order",
          "hint": "Find the month and year for each event in the reading, then go oldest to newest.",
          "prompt": "Use the dates in the reading. Put these events in order from FIRST (top) to LAST (bottom).",
          "items": [
            "The war begins",
            "Hays's Rangers fight at the Battle of Monterrey",
            "U.S. troops capture Mexico City",
            "The treaty ending the war is signed"
          ],
          "simple": "Put the events in order. Use the dates in the reading.",
          "es": {
            "prompt": "Usa las fechas de la lectura. Ordena estos sucesos del PRIMERO (arriba) al ÚLTIMO (abajo).",
            "items": [
              "Empieza la guerra",
              "Los Rangers de Hays pelean en la Batalla de Monterrey",
              "Las tropas de EE. UU. toman la Ciudad de México",
              "Se firma el tratado que termina la guerra"
            ],
            "hint": "Busca el mes y el año de cada suceso, y ordénalos del más antiguo al más reciente.",
            "simple": "Ordena los sucesos. Usa las fechas de la lectura."
          }
        },
        {
          "id": "r3q3",
          "type": "multi",
          "hint": "Reread the first paragraph. Three of these choices are facts from it.",
          "prompt": "What role did the Texas Rangers play? Select ALL that are true.",
          "options": [
            "They scouted for the U.S. Army",
            "They fought in the Battle of Monterrey",
            "They were led by Jack Coffee Hays",
            "They fought for Mexico",
            "They signed the peace treaty"
          ],
          "answer": [
            0,
            1,
            2
          ],
          "simple": "What did the Texas Rangers do? Pick all that are true.",
          "es": {
            "prompt": "¿Qué papel tuvieron los Rangers de Texas? Elige TODAS las que sean ciertas.",
            "options": [
              "Fueron exploradores para el Ejército de EE. UU.",
              "Pelearon en la Batalla de Monterrey",
              "Los dirigía Jack Coffee Hays",
              "Pelearon del lado de México",
              "Firmaron el tratado de paz"
            ],
            "hint": "Vuelve a leer el primer párrafo. Tres de estas opciones vienen de ahí.",
            "simple": "¿Qué hicieron los Rangers de Texas? Elige todas las ciertas."
          }
        }
      ],
      "es": {
        "title": "La guerra",
        "reading": [
          [
            "La guerra comenzó en 1846.",
            "Los texanos tuvieron un papel importante en la lucha.",
            "Jack Coffee Hays dirigía a los Rangers de Texas, que eran exploradores para el Ejército de EE. UU.",
            "En septiembre de 1846, Hays y sus Rangers pelearon en la Batalla de Monterrey.",
            "Los Rangers eran conocidos como jinetes rudos y rápidos."
          ],
          [
            "El Ejército de EE. UU. tenía mejores armas, más provisiones y mejores líderes que las fuerzas de México.",
            "En septiembre de 1847, las tropas estadounidenses tomaron la Ciudad de México, la capital de México."
          ],
          [
            "México fue derrotado en menos de dos años.",
            "En febrero de 1848, los dos países firmaron el Tratado de Guadalupe Hidalgo para terminar la guerra."
          ]
        ]
      }
    },
    {
      "kicker": "Room IV",
      "title": "The Treaty",
      "reading": [
        "In 1848, the United States and Mexico signed the Treaty of Guadalupe Hidalgo, which officially ended the war. Mexico gave up all claims to Texas. The Rio Grande became the official border between the United States and Mexico.",
        "The United States agreed to pay Mexico $15 million. In return, the United States gained a huge area of land called the Mexican Cession. A cession is land that one country gives up to another country.",
        "The Mexican Cession included present-day California, Nevada, and Utah, most of Arizona and New Mexico, and parts of Colorado and Wyoming. The United States now stretched from ocean to ocean."
      ],
      "questions": [
        {
          "id": "r4q1",
          "type": "highlight",
          "hint": "Look for the sentence that starts with “A cession is.”",
          "prompt": "Annotate it: tap the sentence that defines the word “cession.”",
          "find": [
            "A cession is land that one country gives up"
          ],
          "tag": "Vocab: cession",
          "simple": "Tap the sentence that tells what “cession” means.",
          "es": {
            "prompt": "Anótalo: toca la oración que define la palabra “cesión”.",
            "tag": "Vocabulario: cesión",
            "hint": "Busca la oración que empieza con “Una cesión es”.",
            "simple": "Toca la oración que dice qué significa “cesión”."
          }
        },
        {
          "id": "r4q2",
          "type": "match",
          "hint": "One is a treaty, one is land, one is money, and one is a river. Use the reading.",
          "prompt": "Match each term to what it means. Tap a term, then tap its match.",
          "pairs": [
            [
              "Treaty of Guadalupe Hidalgo",
              "Officially ended the war"
            ],
            [
              "Mexican Cession",
              "Land the U.S. gained from Mexico"
            ],
            [
              "$15 million",
              "What the U.S. paid Mexico"
            ],
            [
              "Rio Grande",
              "The new official border"
            ]
          ],
          "simple": "Match each word to its meaning.",
          "es": {
            "prompt": "Une cada término con su significado. Toca un término y luego su pareja.",
            "pairs": [
              [
                "Tratado de Guadalupe Hidalgo",
                "Terminó oficialmente la guerra"
              ],
              [
                "Cesión Mexicana",
                "Tierra que EE. UU. ganó de México"
              ],
              [
                "15 millones de dólares",
                "Lo que EE. UU. le pagó a México"
              ],
              [
                "Río Grande",
                "La nueva frontera oficial"
              ]
            ],
            "hint": "Uno es un tratado, uno es tierra, uno es dinero y uno es un río. Usa la lectura.",
            "simple": "Une cada palabra con su significado."
          }
        },
        {
          "id": "r4q3",
          "type": "mc",
          "hint": "Check the list of states in the last paragraph. Which choice is not on it?",
          "prompt": "Which present-day state was NOT part of the Mexican Cession?",
          "options": [
            "Oklahoma",
            "California",
            "Nevada",
            "Utah"
          ],
          "answer": 0,
          "simple": "Which state was NOT part of the land the U.S. got from Mexico?",
          "es": {
            "prompt": "¿Qué estado de hoy NO fue parte de la Cesión Mexicana?",
            "options": [
              "Oklahoma",
              "California",
              "Nevada",
              "Utah"
            ],
            "hint": "Revisa la lista de estados del último párrafo. ¿Cuál opción no aparece?",
            "simple": "¿Qué estado NO fue parte de la tierra que EE. UU. recibió de México?"
          }
        }
      ],
      "es": {
        "title": "El tratado",
        "reading": [
          [
            "En 1848, Estados Unidos y México firmaron el Tratado de Guadalupe Hidalgo, que terminó oficialmente la guerra.",
            "México renunció a todo reclamo sobre Texas.",
            "El río Grande se convirtió en la frontera oficial entre Estados Unidos y México."
          ],
          [
            "Estados Unidos aceptó pagarle a México 15 millones de dólares.",
            "A cambio, Estados Unidos ganó una enorme cantidad de tierra llamada la Cesión Mexicana.",
            "Una cesión es tierra que un país le entrega a otro país."
          ],
          [
            "La Cesión Mexicana incluía lo que hoy son California, Nevada y Utah, la mayor parte de Arizona y Nuevo México, y partes de Colorado y Wyoming.",
            "Ahora Estados Unidos se extendía de océano a océano."
          ]
        ]
      }
    },
    {
      "kicker": "Room V",
      "title": "The Compromise of 1850",
      "reading": [
        "The new land from Mexico started a huge argument in Congress: would slavery be allowed there? Many people in northern states wanted the new land to be free. Many people in southern states wanted slavery to spread.",
        "To calm the crisis, Congress passed the Compromise of 1850. California joined the United States as a free state. Other western territories would vote to decide whether to allow slavery. Letting the people of a territory decide is called popular sovereignty.",
        "The compromise also created the Fugitive Slave Act of 1850, which made it a crime to help enslaved people who had escaped.",
        "Texas had claimed land stretching all the way to the upper Rio Grande, including Santa Fe. Texas agreed to give up parts of its western and northern land, which became part of New Mexico Territory. In return, Texas received $10 million, which helped pay off debts left over from the Republic of Texas."
      ],
      "questions": [
        {
          "id": "r5q1",
          "type": "highlight",
          "hint": "Look for the dollar amount Texas received in the last paragraph.",
          "prompt": "Annotate it: tap the sentence that shows how Texas benefited from the Compromise of 1850.",
          "find": [
            "Texas received $10 million"
          ],
          "tag": "Texas benefits",
          "simple": "Tap the sentence that shows what Texas got.",
          "es": {
            "prompt": "Anótalo: toca la oración que muestra cómo se benefició Texas del Compromiso de 1850.",
            "tag": "Beneficio para Texas",
            "hint": "Busca la cantidad de dinero que recibió Texas en el último párrafo.",
            "simple": "Toca la oración que muestra qué recibió Texas."
          }
        },
        {
          "id": "r5q2",
          "type": "text",
          "hint": "It's in the second paragraph, right after “Letting the people of a territory decide is called.”",
          "prompt": "What is the term for letting the people of a territory vote on whether to allow slavery?",
          "accept": [
            "popular sovereignty",
            "populer sovereignty",
            "popular soveriegnty",
            "popular sovereignity",
            "popular soverignty"
          ],
          "placeholder": "Type the term",
          "simple": "What do we call letting the people vote on slavery?",
          "es": {
            "prompt": "¿Cómo se llama dejar que la gente de un territorio vote si permite la esclavitud?",
            "placeholder": "Escribe el término",
            "hint": "Está en el segundo párrafo, después de “Dejar que la gente de un territorio decida se llama”.",
            "accept": [
              "soberania popular",
              "soberanía popular",
              "la soberania popular"
            ],
            "simple": "¿Cómo se llama dejar que la gente vote sobre la esclavitud?"
          }
        },
        {
          "id": "r5q3",
          "type": "multi",
          "hint": "Four of these are in the reading. Two are not.",
          "prompt": "Which of these were part of the Compromise of 1850? Select ALL that apply.",
          "options": [
            "California became a free state",
            "Western territories could vote on slavery",
            "The Fugitive Slave Act",
            "Texas received $10 million for western land",
            "Slavery ended everywhere in the U.S.",
            "Texas gained the land of New Mexico"
          ],
          "answer": [
            0,
            1,
            2,
            3
          ],
          "simple": "What was in the Compromise of 1850? Pick all that are true.",
          "es": {
            "prompt": "¿Cuáles fueron parte del Compromiso de 1850? Elige TODAS las que apliquen.",
            "options": [
              "California se volvió estado libre",
              "Los territorios del oeste podían votar sobre la esclavitud",
              "La Ley de Esclavos Fugitivos",
              "Texas recibió 10 millones de dólares por tierras del oeste",
              "La esclavitud terminó en todo EE. UU.",
              "Texas ganó las tierras de Nuevo México"
            ],
            "hint": "Cuatro de estas están en la lectura. Dos no.",
            "simple": "¿Qué incluía el Compromiso de 1850? Elige todas las ciertas."
          }
        }
      ],
      "es": {
        "title": "El Compromiso de 1850",
        "reading": [
          [
            "La nueva tierra de México causó una gran discusión en el Congreso: ¿se permitiría la esclavitud allí?",
            "Mucha gente de los estados del norte quería que la nueva tierra fuera libre.",
            "Mucha gente de los estados del sur quería que la esclavitud se extendiera."
          ],
          [
            "Para calmar la crisis, el Congreso aprobó el Compromiso de 1850.",
            "California entró a Estados Unidos como estado libre.",
            "Otros territorios del oeste votarían para decidir si permitían la esclavitud.",
            "Dejar que la gente de un territorio decida se llama soberanía popular."
          ],
          [
            "El compromiso también creó la Ley de Esclavos Fugitivos de 1850, que hizo un delito ayudar a las personas esclavizadas que se habían escapado."
          ],
          [
            "Texas había reclamado tierras que llegaban hasta la parte alta del río Grande, incluida Santa Fe.",
            "Texas aceptó entregar partes de sus tierras del oeste y del norte, que pasaron a ser parte del Territorio de Nuevo México.",
            "A cambio, Texas recibió 10 millones de dólares, que ayudaron a pagar las deudas que quedaban de la República de Texas."
          ]
        ]
      }
    }
  ],
  "exit": [
    {
      "id": "x1",
      "level": "Approaches",
      "type": "mc",
      "prompt": "After the U.S.-Mexican War, what became the official border between the United States and Mexico?",
      "options": [
        "The Rio Grande",
        "The Nueces River",
        "The Red River",
        "The Sabine River"
      ],
      "answer": 0,
      "simple": "After the war, what river became the border?",
      "es": {
        "prompt": "Después de la guerra entre EE. UU. y México, ¿qué se convirtió en la frontera oficial entre los dos países?",
        "options": [
          "El río Grande",
          "El río Nueces",
          "El río Rojo",
          "El río Sabine"
        ],
        "simple": "Después de la guerra, ¿qué río se volvió la frontera?"
      }
    },
    {
      "id": "x2",
      "level": "Meets",
      "type": "mc",
      "prompt": "Why did fighting break out between the United States and Mexico in 1846?",
      "options": [
        "Both countries claimed the land between the Nueces River and the Rio Grande, and U.S. troops moved into it.",
        "Mexico wanted to take back the Louisiana Purchase.",
        "Texas wanted to leave the United States and rejoin Mexico.",
        "California asked Mexico to help it become a free state."
      ],
      "answer": 0,
      "simple": "Why did the fighting start in 1846?",
      "es": {
        "prompt": "¿Por qué empezó la pelea entre Estados Unidos y México en 1846?",
        "options": [
          "Los dos países reclamaban la tierra entre el río Nueces y el río Grande, y las tropas de EE. UU. entraron en ella.",
          "México quería recuperar la Compra de Luisiana.",
          "Texas quería salir de Estados Unidos y volver a México.",
          "California le pidió a México ayuda para ser estado libre."
        ],
        "simple": "¿Por qué empezó la pelea en 1846?"
      }
    },
    {
      "id": "x3",
      "level": "Masters",
      "type": "response",
      "prompt": "President Polk said Mexico “shed American blood upon the American soil.” How would a Mexican leader have described the same event differently, and why? Use evidence from the lab.",
      "simple": "Polk said Mexico attacked on American land. What would a Mexican leader say instead? Start with: “A Mexican leader would say… because…”",
      "es": {
        "prompt": "El presidente Polk dijo que México “derramó sangre estadounidense en suelo estadounidense”. ¿Cómo habría descrito un líder mexicano el mismo suceso, y por qué? Usa evidencia del laboratorio.",
        "simple": "Polk dijo que México atacó en tierra estadounidense. ¿Qué diría un líder mexicano? Empieza con: “Un líder mexicano diría… porque…”"
      }
    }
  ],
  "es": {
    "title": "El camino al río Grande",
    "subtitle": "Estado temprano · La guerra entre EE. UU. y México y el Compromiso de 1850"
  }
};
