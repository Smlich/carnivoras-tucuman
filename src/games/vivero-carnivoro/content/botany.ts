/**
 * Base botánica científicamente verificada para "Vivero Carnívoro" (Carnívoras Tucumán).
 *
 * Todas las afirmaciones de este archivo respetan la biología comprobada de plantas carnívoras:
 * - Dionaea muscipula: 2 toques en pelos sensores en ~20-30 s (Hedrich et al., 2016),
 *   3 a 5 cierres por trampa antes de ennegrecerse, digestión en 5 a 12 días, latencia invernal.
 * - Drosera: tentáculos con mucílago pegajoso que se curvan lentamente sobre la presa.
 * - Sarracenia: jarros verticales norteamericanos (trampa de caída), mucho sol y latencia invernal.
 * - Nepenthes: jarros colgantes tropicales con peristoma húmedo resbaladizo (Bauer et al., 2008),
 *   opérculo contra lluvia excesiva, sin latencia invernal, ama la humedad.
 * - Pinguicula: hojas pegajosas útiles contra mosquitas negras del sustrato (Sciaridae).
 * - Cultivo general: agua de lluvia, destilada o de ósmosis inversa (< 50 ppm), sin abono ni tierra
 *   de jardín, nunca carne/jamón, fotosíntesis como fuente principal de energía, clima subtropical de Tucumán.
 */

export type BotanyTopic =
  | 'venus'
  | 'drosera'
  | 'sarracenia'
  | 'nepenthes'
  | 'pinguicula'
  | 'riego_sustrato'
  | 'clima_tucuman';

export interface VerifiedBotanyFact {
  id: string;
  topic: BotanyTopic;
  text: string;
}

export interface BotanyChallenge {
  id: string;
  topic: BotanyTopic;
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

export interface BotanyMythEntry {
  id: string;
  myth: string;
  verdict: 'FALSO' | 'DEPENDE';
  science: string;
}

export interface BotanicalRank {
  title: string;
  subtitle: string;
}

export const BOTANY_BONUS_REWARD = {
  score: 150,
  water: 15,
  aura: 25,
} as const;

export const VERIFIED_BOTANY_FACTS: VerifiedBotanyFact[] = [
  {
    id: 'bf_water',
    topic: 'riego_sustrato',
    text: 'Dato real: Regá siempre con agua de lluvia, destilada o de ósmosis inversa (< 50 ppm). Los minerales del agua de canilla se acumulan en el sustrato y dañan sus raíces.',
  },
  {
    id: 'bf_venus_hairs',
    topic: 'venus',
    text: 'Dato real: La Venus atrapamoscas cierra su trampa cuando un insecto toca los pelos sensores 2 veces en unos 20 a 30 segundos, evitando falsas alarmas por gotas de lluvia.',
  },
  {
    id: 'bf_venus_cycles',
    topic: 'venus',
    text: 'Dato real: No cierres las trampas de la Venus con el dedo: cada trampa solo aguanta unos 3 a 5 cierres antes de ennegrecerse, y cerrar en vacío le hace gastar energía.',
  },
  {
    id: 'bf_venus_digestion',
    topic: 'venus',
    text: 'Dato real: Tras atrapar un insecto vivo, la Venus digiere la presa durante 5 a 12 días y luego vuelve a abrir la trampa dejando solo el exoesqueleto seco.',
  },
  {
    id: 'bf_no_fertilizer',
    topic: 'riego_sustrato',
    text: 'Dato real: Nunca pongas abono ni fertilizante en el sustrato. Estas plantas evolucionaron en suelos pobres y las sales minerales queman sus raíces.',
  },
  {
    id: 'bf_dormancy',
    topic: 'clima_tucuman',
    text: 'Dato real: En invierno, la Venus atrapamoscas y la Sarracenia entran en latencia invernal. Achican o secan hojas para descansar y brotan con fuerza en primavera.',
  },
  {
    id: 'bf_sunlight',
    topic: 'venus',
    text: 'Dato real: Venus y Sarracenia necesitan mucho sol directo (al menos 4 a 6 horas por día) para hacer fotosíntesis y desarrollar sus tonos rojizos.',
  },
  {
    id: 'bf_pinguicula',
    topic: 'pinguicula',
    text: 'Dato real: La Pinguicula tiene hojas pegajosas y es una aliada excelente contra las mosquitas negras del sustrato (Sciaridae).',
  },
  {
    id: 'bf_drosera',
    topic: 'drosera',
    text: 'Dato real: La Drosera produce gotitas de mucílago pegajoso en sus tentáculos, que se curvan lentamente sobre la presa para inmovilizarla y digerirla.',
  },
  {
    id: 'bf_nepenthes_peristome',
    topic: 'nepenthes',
    text: 'Dato real: Los jarros colgantes de Nepenthes atraen presas con néctar y su borde húmedo (peristoma) forma una película microscópica que hace patinar a los insectos.',
  },
  {
    id: 'bf_nepenthes_tropical',
    topic: 'nepenthes',
    text: 'Dato real: Las Nepenthes son tropicales, NO tienen latencia invernal y disfrutan de buena humedad ambiental y luz brillante filtrada.',
  },
  {
    id: 'bf_sarracenia',
    topic: 'sarracenia',
    text: 'Dato real: La Sarracenia es originaria de Norteamérica: sus jarros verticales atrapan insectos por caída y tienen pelos apuntando hacia abajo que impiden que escapen.',
  },
  {
    id: 'bf_substrate',
    topic: 'riego_sustrato',
    text: 'Dato real: El sustrato clásico para Venus, Drosera y Sarracenia es turba rubia sin abono mezclada con perlita, o musgo Sphagnum. Nunca tierra negra de jardín.',
  },
  {
    id: 'bf_tray_method',
    topic: 'riego_sustrato',
    text: 'Dato real: El método de bandeja (dejar 1 a 2 cm de agua pura debajo de la maceta) imita los suelos húmedos de los pantanos donde viven Venus, Drosera y Sarracenia.',
  },
  {
    id: 'bf_no_meat',
    topic: 'riego_sustrato',
    text: 'Dato real: Nunca las alimentes con carne, jamón ni restos de comida: la grasa y la sal pudren la trampa. La fotosíntesis les da energía y los insectos solo aportan minerales.',
  },
  {
    id: 'bf_pollinators',
    topic: 'venus',
    text: 'Dato real: Muchas carnívoras sacan sus flores en tallos muy altos lejos de las trampas para no atrapar ni digerir a sus propios insectos polinizadores.',
  },
  {
    id: 'bf_tucuman_climate',
    topic: 'clima_tucuman',
    text: 'Dato real: Tucumán tiene clima subtropical (veranos muy calurosos y húmedos, inviernos templados y secos): en olas de calor conviene revisar la bandeja a diario y usar media sombra suave.',
  },
  {
    id: 'bf_black_leaf',
    topic: 'venus',
    text: 'Dato real: Que una hoja vieja de Venus se ennegrezca es parte normal de su ciclo: cortala con tijera limpia cuando esté completamente seca.',
  },
];

export const BOTANY_CHALLENGES: BotanyChallenge[] = [
  {
    id: 'q_water_summer',
    topic: 'riego_sustrato',
    question: 'En enero en Tucumán se te termina el agua destilada. ¿Con qué conviene regar tus carnívoras?',
    options: [
      'Con agua de lluvia limpia o de ósmosis inversa',
      'Con agua de canilla dejada reposar una noche',
      'Con agua mineral envasada rica en calcio',
    ],
    correctIndex: 0,
    explanation: 'Dejar reposar agua de canilla NO quita las sales minerales; solo el agua de lluvia, destilada o de ósmosis (< 50 ppm) es segura.',
  },
  {
    id: 'q_venus_trigger',
    topic: 'venus',
    question: '¿Cómo evita la Venus atrapamoscas cerrarse cada vez que cae una gotita de lluvia?',
    options: [
      'Necesita 2 toques en los pelos sensores en 20 a 30 s',
      'Solo se cierra de noche cuando no llueve',
      'Detecta el color verde o negro del insecto',
    ],
    correctIndex: 0,
    explanation: 'La trampa cuenta 2 estímulos mecánicos en sus pelos sensores dentro de 20 a 30 segundos para confirmar una presa viva.',
  },
  {
    id: 'q_venus_finger',
    topic: 'venus',
    question: 'Una visita quiere tocar con el dedo todas las trampas de tu Venus para verlas cerrarse. ¿Qué pasa?',
    options: [
      'Se entrenan y cierran más rápido la próxima vez',
      'Gastan energía en vacío y cada trampa solo aguanta 3 a 5 cierres',
      'No les afecta en nada porque reabren en 5 minutos',
    ],
    correctIndex: 1,
    explanation: 'Cada trampa de Dionaea resiste pocos cierres (3 a 5) antes de ennegrecerse; cerrarla sin presa desperdicia su energía.',
  },
  {
    id: 'q_meat_myth',
    topic: 'riego_sustrato',
    question: 'Querés ayudar a tu Venus atrapamoscas a crecer más sana. ¿Qué hacés?',
    options: [
      'Le ponés un pedacito chico de carne picada o jamón',
      'Le echás fertilizante líquido para plantas de interior',
      'Le das mucho sol, agua pura y dejás que cace insectos chicos',
    ],
    correctIndex: 2,
    explanation: 'Nunca se les da carne ni abono: la grasa y las sales pudren la trampa y dañan las raíces. El sol es su fuente real de energía.',
  },
  {
    id: 'q_energy_source',
    topic: 'riego_sustrato',
    question: '¿De dónde obtienen las plantas carnívoras la mayor parte de su ENERGÍA para vivir?',
    options: [
      'De la fotosíntesis con la luz del sol',
      'Exclusivamente de digerir moscas todos los días',
      'De absorber tierra negra de jardín rica en humus',
    ],
    correctIndex: 0,
    explanation: 'Como toda planta verde, fabrican su energía por fotosíntesis; los insectos solo complementan nutrientes como nitrógeno.',
  },
  {
    id: 'q_venus_digestion',
    topic: 'venus',
    question: 'Tu Venus atrapó una mosca viva y quedó bien sellada. ¿Cuánto suele tardar en digerirla?',
    options: [
      'Apenas 20 minutos',
      'Entre 5 y 12 días antes de volver a abrirse',
      'Exactamente 6 meses completos',
    ],
    correctIndex: 1,
    explanation: 'La digestión en Dionaea dura entre 5 y 12 días según el tamaño de la presa y la temperatura; luego reabre dejando la cáscara vacía.',
  },
  {
    id: 'q_dormancy_winter',
    topic: 'clima_tucuman',
    question: 'En julio tus Venus y Sarracenias achican las hojas y algunas se secan. ¿Qué está pasando?',
    options: [
      'Están entrando en su latencia invernal natural',
      'Necesitan tierra negra con compost urgente',
      'Hay que meterlas en agua caliente para despertarlas',
    ],
    correctIndex: 0,
    explanation: 'Venus y Sarracenia necesitan reposo invernal (latencia) para conservar fuerzas y rebrotar sanas en primavera.',
  },
  {
    id: 'q_no_dormancy',
    topic: 'nepenthes',
    question: '¿Cuál de estas plantas carnívoras es tropical, ama la humedad y NO tiene latencia invernal?',
    options: [
      'Venus atrapamoscas (Dionaea muscipula)',
      'Sarracenia (planta trompeta de Norteamérica)',
      'Nepenthes (planta de jarros colgantes)',
    ],
    correctIndex: 2,
    explanation: 'Las Nepenthes son tropicales: crecen todo el año sin latencia invernal, con luz brillante filtrada y buena humedad.',
  },
  {
    id: 'q_pinguicula_gnats',
    topic: 'pinguicula',
    question: 'Aparecen mosquitas negras chiquitas (Sciaridae) volando sobre la maceta. ¿Qué planta ayuda más?',
    options: [
      'Pinguicula, con sus hojas pegajosas en roseta',
      'Un cactus sin espinas',
      'Rociar agua de canilla con sal',
    ],
    correctIndex: 0,
    explanation: 'Las Pinguiculas actúan como un atrapamoscas natural ideal contra las mosquitas negras del sustrato (Sciaridae).',
  },
  {
    id: 'q_drosera_trap',
    topic: 'drosera',
    question: '¿Cómo atrapa y digiere una presa la Drosera (Rocío de Sol)?',
    options: [
      'Cierra dos valvas de golpe en menos de un segundo',
      'Sus tentáculos con mucílago pegajoso se curvan lentamente sobre la presa',
      'Lanza chorros de agua a distancia',
    ],
    correctIndex: 1,
    explanation: 'La Drosera pega presas con gotas de mucílago y luego curva sus tentáculos y hoja para envolverlas y digerirlas.',
  },
  {
    id: 'q_sarracenia_origin',
    topic: 'sarracenia',
    question: '¿Cómo funciona la trampa de la Sarracenia (originaria de Norteamérica)?',
    options: [
      'Jarros verticales de caída con néctar y pelos hacia abajo',
      'Hojas subterráneas que chupan raíces',
      'Trampas rápidas con pelos sensores eléctricos',
    ],
    correctIndex: 0,
    explanation: 'La Sarracenia atrae insectos al borde de sus jarros verticales; al caer, las paredes resbaladizas y pelos hacia abajo les impiden salir.',
  },
  {
    id: 'q_nepenthes_lid',
    topic: 'nepenthes',
    question: '¿Para qué sirve la tapita (opérculo) que tienen arriba los jarros de Nepenthes?',
    options: [
      'Se cierra de golpe como una mandíbula para aplastar moscas',
      'Protege el jarro de la lluvia excesiva para no diluir su líquido digestivo',
      'Sirve para volar con el viento cuando madura',
    ],
    correctIndex: 1,
    explanation: 'El opérculo de Nepenthes NO se cierra sobre la presa: actúa como paraguas para que la lluvia no rebalse ni diluya las enzimas.',
  },
  {
    id: 'q_tall_flower',
    topic: 'venus',
    question: '¿Por qué la Venus y muchas Droseras sacan su flor en un tallo muy largo lejos de las trampas?',
    options: [
      'Para no atrapar ni digerir a sus propios insectos polinizadores',
      'Porque las flores odian el agua destilada',
      'Para atrapar pájaros grandes',
    ],
    correctIndex: 0,
    explanation: 'Separar espacialmente flores y trampas permite que abejas y otros polinizadores visiten la flor sin terminar atrapados.',
  },
  {
    id: 'q_substrate_mix',
    topic: 'riego_sustrato',
    question: '¿Qué sustrato conviene usar al trasplantar una Venus o Sarracenia?',
    options: [
      'Tierra negra fértil con humus de lombriz',
      'Turba rubia sin fertilizantes mezclada con perlita',
      'Arena de playa con sal marina',
    ],
    correctIndex: 1,
    explanation: 'Turba rubia sin abono + perlita ofrece acidez, aireación y casi cero nutrientes minerales, imitando su hábitat natural.',
  },
  {
    id: 'q_terrarium_myth',
    topic: 'clima_tucuman',
    question: '¿Conviene encerrar una Venus atrapamoscas dentro de un frasco o campana de vidrio al sol?',
    options: [
      'Sí, cuanto más cerrado y caliente, mejor',
      'No: el vidrio cerrado recalienta y estanca el aire; prefieren sol y buena ventilación',
      'Solo si la regás con leche',
    ],
    correctIndex: 1,
    explanation: 'Las Venus necesitan aire fresco y sol directo; un frasco cerrado al sol crea efecto horno y favorece hongos.',
  },
  {
    id: 'q_nepenthes_slip',
    topic: 'nepenthes',
    question: '¿Qué hace tan resbaladizo el borde (peristoma) del jarro de una Nepenthes?',
    options: [
      'Una microestructura que retiene una fina película de agua (aquaplaning)',
      'Aceite mineral que absorbe de la tierra negra',
      'Hielo que fabrica por las noches',
    ],
    correctIndex: 0,
    explanation: 'Con buena humedad, el peristoma estriado de Nepenthes forma una película de agua microscópica que impide que las patas se adhieran.',
  },
];

export const BOTANY_MYTHS: BotanyMythEntry[] = [
  {
    id: 'myth_meat',
    myth: '“Hay que alimentarlas con carne picada, jamón o queso”',
    verdict: 'FALSO',
    science:
      'Nunca les des carne ni comida humana: la grasa, la sal y el exceso de proteína pudren la trampa. Solo digieren insectos chicos y su energía viene del sol.',
  },
  {
    id: 'myth_tap_water',
    myth: '“Si dejo reposar el agua de canilla 24 h ya sirve para carnívoras”',
    verdict: 'FALSO',
    science:
      'Reposar solo evapora parte del cloro, pero las sales minerales (calcio, magnesio, sodio) siguen ahí y se acumulan en el sustrato dañando las raíces. Usá lluvia, destilada o ósmosis (< 50 ppm).',
  },
  {
    id: 'myth_terrarium',
    myth: '“La Venus atrapamoscas vive mejor dentro de un frasco o campana cerrada”',
    verdict: 'FALSO',
    science:
      'Dionaea muscipula y Sarracenia necesitan sol directo, ventilación y latencia invernal. Un recipiente cerrado al sol las sobrecalienta y favorece hongos.',
  },
  {
    id: 'myth_fertilizer',
    myth: '“Un poquito de abono o tierra negra las hace crecer más rápido”',
    verdict: 'FALSO',
    science:
      'Evolucionaron en turberas pobres en nutrientes. El abono y la tierra fértil de jardín sobrecargan sus raíces sensibles y pueden matarlas.',
  },
  {
    id: 'myth_winter_dead',
    myth: '“En invierno se puso fea y negra: seguro se murió y hay que tirarla”',
    verdict: 'FALSO',
    science:
      'En invierno, Venus y Sarracenia entran en latencia invernal: reducen su tamaño y secan hojas viejas. Si el rizoma sigue firme y blanco, brotará en primavera.',
  },
  {
    id: 'myth_nepenthes_lid',
    myth: '“La tapita de Nepenthes se cierra de golpe cuando entra un insecto”',
    verdict: 'FALSO',
    science:
      'El opérculo de Nepenthes (y de Sarracenia) es fijo: sirve como techo para que la lluvia excesiva no inunde ni diluya el líquido digestivo.',
  },
  {
    id: 'myth_daily_bugs',
    myth: '“Si no cazan insectos todos los días se mueren de hambre”',
    verdict: 'FALSO',
    science:
      'Su fuente principal de energía es la fotosíntesis (luz solar). Los insectos son un suplemento mineral; incluso cazando muy poco al mes viven sanas si tienen buen sol y agua pura.',
  },
  {
    id: 'myth_finger_play',
    myth: '“Cerrar la trampa de Venus con el dedo no le hace nada”',
    verdict: 'FALSO',
    science:
      'Cada trampa solo tolera unos 3 a 5 cierres en su vida útil. Dispararla en vacío gasta energía valiosa sin obtener nutrientes a cambio.',
  },
];

export function pickBotanyChallenge(
  usedIds: string[],
  rng: () => number = Math.random
): BotanyChallenge {
  let pool = BOTANY_CHALLENGES.filter((q) => !usedIds.includes(q.id));
  if (pool.length === 0) {
    pool = BOTANY_CHALLENGES;
  }
  return pool[Math.floor(rng() * pool.length)];
}

export function getBotanicalRank(correct: number, total: number): BotanicalRank {
  if (total <= 0) {
    return {
      title: 'Visitante del Vivero',
      subtitle: 'Probá responder los Retos Botánicos entre oleadas para subir tu rango.',
    };
  }
  const ratio = correct / total;
  if (correct >= 6 && ratio >= 0.8) {
    return {
      title: 'Maestro Botánico de Tucumán',
      subtitle: `${correct}/${total} retos correctos · ¡Nivel vivero profesional!`,
    };
  }
  if (correct >= 3 && ratio >= 0.6) {
    return {
      title: 'Cultivador Experimentado',
      subtitle: `${correct}/${total} retos correctos · ¡Tus plantas están en buenas manos!`,
    };
  }
  return {
    title: 'Aprendiz de Vivero',
    subtitle: `${correct}/${total} retos correctos · Cada partida suma ciencia real.`,
  };
}
