/**
 * Guías contextuales breves y no intrusivas para cada sección y mecánica del juego.
 * Pensadas para público escolar/adolescente en español rioplatense:
 * - Se muestran una sola vez al descubrir cada sección o mecánica (se guardan en localStorage).
 * - Nunca bloquean el juego ni interrumpen controles.
 * - Siempre se pueden reabrir con el botón "?" o reactivar desde Pausa.
 */

export type GuideTopicId =
  | 'section_title'
  | 'section_setup'
  | 'section_quiz'
  | 'section_cards'
  | 'section_evolution'
  | 'section_herbario'
  | 'section_achievements'
  | 'section_leaderboard'
  | 'mech_venus'
  | 'mech_drosera'
  | 'mech_sarracenia'
  | 'mech_nepenthes'
  | 'mech_pinguicula'
  | 'mech_nectar'
  | 'mech_aura'
  | 'mech_miniboss'
  | 'mech_dormancy'
  | 'mech_scenario_indoor'
  | 'mech_scenario_exterior';

export interface GuideTip {
  id: GuideTopicId;
  category: 'section' | 'mechanic';
  title: string;
  body: string;
  controlHint?: string;
}

export const GUIDE_TIPS: Record<GuideTopicId, GuideTip> = {
  section_title: {
    id: 'section_title',
    category: 'section',
    title: '¡Bienvenido al Vivero!',
    body: 'Tocá ¡Jugar Ahora! para armar tu partida. Podés revisar tus plantas reales en el Herbario o activar Lectura fácil y Daltonismo abajo.',
    controlHint: 'Joystick: Stick/Cruceta mueve · A elige · B vuelve',
  },
  section_setup: {
    id: 'section_setup',
    category: 'section',
    title: 'Prepará tu estrategia',
    body: 'Elegí escenario (cada uno cambia sol, agua y viento), dificultad y compañero. En Fácil vas a ver pistas extra de sinergias.',
    controlHint: 'Tip: podés abrir Reliquias y Mutadores solo si querés más desafío',
  },
  section_quiz: {
    id: 'section_quiz',
    category: 'section',
    title: 'Reto Botánico opcional',
    body: 'Responder bien suma puntos, agua destilada y Aura. Si elegís Pasar, igual ves la respuesta correcta para aprender. En Fácil, errar suma +2 insectos extra a la próxima oleada.',
  },
  section_cards: {
    id: 'section_cards',
    category: 'section',
    title: 'Cartas de Mejora y Sinergias',
    body: 'Elegí 1 carta para potenciar tus plantas. Fijate en la etiqueta de Sinergia: combinar dos plantas amigas multiplica tus puntos y recarga Aura más rápido.',
  },
  section_evolution: {
    id: 'section_evolution',
    category: 'section',
    title: 'Evolución de Cultivar real',
    body: 'Tras vencer a un Jefe de Estación podés evolucionar una especie a un cultivar real con ventajas permanentes y aspecto anatómico propio.',
  },
  section_herbario: {
    id: 'section_herbario',
    category: 'section',
    title: 'Tu Herbario Botánico',
    body: 'Acá se guardan fichas científicas reales de cada planta y los mitos más comunes. Cambiá de pestaña con un toque o con LB / RB.',
  },
  section_achievements: {
    id: 'section_achievements',
    category: 'section',
    title: 'Logros del Vivero',
    body: 'Cumplí metas botánicas (como no cerrar trampas Venus en vacío o vencer jefes) para completar tu colección de medallas.',
  },
  section_leaderboard: {
    id: 'section_leaderboard',
    category: 'section',
    title: 'Ranking de Viveristas',
    body: 'Compará tus mejores puntajes. En la web de Carnívoras Tucumán con sesión de Google entrás al ranking online; en vista previa se guarda en tu dispositivo.',
  },
  mech_venus: {
    id: 'mech_venus',
    category: 'mechanic',
    title: 'Venus atrapamoscas [1]',
    body: 'Esperá a que el insecto toque 2 veces los pelos sensores (brillo dorado 2/2) y recién ahí tocá la trampa. Cerrar en vacío gasta durabilidad.',
    controlHint: 'Click / Toque en la trampa · Joystick: A o RT sobre la Venus',
  },
  mech_drosera: {
    id: 'mech_drosera',
    category: 'mechanic',
    title: 'Drosera — Mucílago [2]',
    body: 'Arrastrá o tocá en el aire para dejar gotitas de mucílago pegajoso. Frenan a los insectos y preparan combos con Venus y Sarracenia.',
    controlHint: 'Click/Arrastre · Joystick: mantené A o RT mientras movés el stick',
  },
  mech_sarracenia: {
    id: 'mech_sarracenia',
    category: 'mechanic',
    title: 'Sarracenia — Honda de Jarros [3]',
    body: 'Agarrá un insecto, estirá hacia atrás como una gomera y soltá hacia los jarros laterales para embocarlo (+25% bonus por tiro manual).',
    controlHint: 'Arrastrá y soltá · Joystick: mantené RT, apuntá con stick y soltá',
  },
  mech_nepenthes: {
    id: 'mech_nepenthes',
    category: 'mechanic',
    title: 'Nepenthes — Jarro Colgante [4]',
    body: 'Deslizá el jarro arriba para atrapar gotas de lluvia, agua destilada e insectos altos. ¡Esquivá el agua de canilla con minerales!',
    controlHint: 'A/D, Flechas o arrastrar · Joystick: Stick derecho o izquierdo',
  },
  mech_pinguicula: {
    id: 'mech_pinguicula',
    category: 'mechanic',
    title: 'Pinguicula — Reflejos [5]',
    body: 'Cuando salga la alerta roja (!) en las rosetas del sustrato, tocá rápido para atrapar las mosquitas negras (Sciaridae).',
    controlHint: 'Toque directo en la alerta · Joystick: A/X sobre la roseta',
  },
  mech_nectar: {
    id: 'mech_nectar',
    category: 'mechanic',
    title: 'Néctar Señuelo [Shift / B]',
    body: 'Soltá una gota de néctar aromático sobre una Venus o zona de Drosera para atraer a los insectos cercanos y lograr capturas múltiples.',
  },
  mech_aura: {
    id: 'mech_aura',
    category: 'mechanic',
    title: '¡Pulso de Fotosíntesis listo! [R / Y]',
    body: 'Tu barra de Aura llegó al 100%. Activala cuando haya varios bichos para duplicar puntos (x2) y atraer insectos con Nepenthes.',
  },
  mech_miniboss: {
    id: 'mech_miniboss',
    category: 'mechanic',
    title: '¡Llegó un Mini-Jefe temático!',
    body: 'Tiene varios puntos de salud: frenalo con Drosera, lanzalo a los jarros de Sarracenia o cerrale la Venus cuando baje a picar.',
  },
  mech_dormancy: {
    id: 'mech_dormancy',
    category: 'mechanic',
    title: 'Latencia Invernal',
    body: 'En invierno las Venus duermen para cuidar su energía. Defendé el vivero con Drosera, Sarracenia, Nepenthes y Pinguicula para ganar +25% bonus.',
  },
  mech_scenario_indoor: {
    id: 'mech_scenario_indoor',
    category: 'mechanic',
    title: 'Escenario Indoor LED',
    body: 'Las luces LED mantienen la fotosíntesis alta todo el tiempo, pero no llueve: juntá agua destilada y vigilá las mosquitas en Pinguicula.',
  },
  mech_scenario_exterior: {
    id: 'mech_scenario_exterior',
    category: 'mechanic',
    title: 'Escenario Patio Exterior',
    body: 'Hay sol fuerte y más lluvia natural, pero el agua se evapora rápido y la brisa desvía levemente la honda de Sarracenia (+15% pts).',
  },
};

const SEEN_GUIDES_KEY = 'vivero_carnivoro_seen_guides_v1';

export function loadSeenGuides(): GuideTopicId[] {
  try {
    const raw = localStorage.getItem(SEEN_GUIDES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is GuideTopicId => typeof id === 'string' && id in GUIDE_TIPS);
  } catch {
    return [];
  }
}

export function markGuideSeen(id: GuideTopicId): GuideTopicId[] {
  const prev = loadSeenGuides();
  if (prev.includes(id)) return prev;
  const next = [...prev, id];
  try {
    localStorage.setItem(SEEN_GUIDES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function resetSeenGuides(): void {
  try {
    localStorage.removeItem(SEEN_GUIDES_KEY);
  } catch {
    // ignore storage errors
  }
}
