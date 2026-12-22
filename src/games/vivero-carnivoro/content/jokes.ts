export type JokeCategory =
  | 'ar2000'
  | 'ar2010'
  | 'intl2000'
  | 'intl2010'
  | 'actual'
  | 'tucuman'
  | 'botanica';

export type JokeKind =
  | 'loading'
  | 'card'
  | 'boss'
  | 'victory'
  | 'defeat'
  | 'aura'
  | 'tip'
  | 'microgame';

export interface JokeEntry {
  id: string;
  category: JokeCategory;
  kind: JokeKind;
  text: string;
}

export const JOKES_BY_CATEGORY: Record<JokeCategory, JokeEntry[]> = {
  ar2000: [
    { id: 'ar00_1', category: 'ar2000', kind: 'card', text: 'Los Estimuladores: operativo comando para disfrazarse de mosca y tentar a toda la bandada.' },
    { id: 'ar00_2', category: 'ar2000', kind: 'card', text: 'Casados con Esquejes: "Otra vez compraste bidón de agua destilada, ¡mirá la boleta!"' },
    { id: 'ar00_3', category: 'ar2000', kind: 'boss', text: 'Mosquito Feo: viene con brackets de polen y sueña con desfilar por tu vivero.' },
    { id: 'ar00_4', category: 'ar2000', kind: 'microgame', text: 'Bailando por un Insecto: ¡marcá el paso y que el jurado te ponga un diez!' },
    { id: 'ar00_5', category: 'ar2000', kind: 'microgame', text: 'Corralito de Moscas: encerralas antes de que saquen todo el néctar del banco.' },
    { id: 'ar00_6', category: 'ar2000', kind: 'card', text: 'Floricarnívora: flores amarillas, macetas con magia y un "ñam" lleno de esperanza.' },
    { id: 'ar00_7', category: 'ar2000', kind: 'loading', text: 'Cargando el vivero... como en el 2002 esperando que conecte el módem telefónico.' },
    { id: 'ar00_8', category: 'ar2000', kind: 'loading', text: '¡Atrapame esta mosca si podés, mirá que viene en patines!' },
    { id: 'ar00_9', category: 'ar2000', kind: 'aura', text: '¡FUEGO EN EL VIVERO! Modo novela de las ocho activado.' },
    { id: 'ar00_10', category: 'ar2000', kind: 'victory', text: '¡Un aplauso para el viverista! Cerró el telón y no quedó ni un zumbido.' },
    { id: 'ar00_11', category: 'ar2000', kind: 'defeat', text: 'Se cortó la luz en medio del capítulo final... ¡probá otra vez que la revancha sale!' },
    { id: 'ar00_12', category: 'ar2000', kind: 'loading', text: 'Si una Venus cierra en vacío, te mira con cara de "¿en serio, che?"' },
    { id: 'ar00_13', category: 'ar2000', kind: 'card', text: 'Son Moscas Rebeldes: quieren armar una banda de pop en el sustrato.' },
    { id: 'ar00_14', category: 'ar2000', kind: 'loading', text: '¡Pará un poco, mosquito! ¿Tenés turno o venís a colarte en la maceta?' },
  ],
  ar2010: [
    { id: 'ar10_1', category: 'ar2010', kind: 'victory', text: '¡Salen unas Wachi-trampas de festejo! Paso para atrás y cierre sincronizado.' },
    { id: 'ar10_2', category: 'ar2010', kind: 'card', text: '¡Vivero, Maiameee! Carta dorada con brillo veraniego y energía de sobra.' },
    { id: 'ar10_3', category: 'ar2010', kind: 'victory', text: '¿Qué mirás, mosca? Andá pa\'llá... directo al jarro de la Sarracenia.' },
    { id: 'ar10_4', category: 'ar2010', kind: 'loading', text: 'Cuidado con los mosquitos Bizarrap-ados: zumban con base electrónica y gorrita.' },
    { id: 'ar10_5', category: 'ar2010', kind: 'aura', text: '¡MAIAMEEE BOTÁNICO! Puntos por dos y gafas imaginarias para cada maceta.' },
    { id: 'ar10_6', category: 'ar2010', kind: 'card', text: 'Session #53 del Vivero: las gotitas caen al ritmo del beat.' },
    { id: 'ar10_7', category: 'ar2010', kind: 'loading', text: 'El Comandante del Vivero dice: "¡Basta de agua de canilla, chicos!"' },
    { id: 'ar10_8', category: 'ar2010', kind: 'defeat', text: 'Bueno, che, nos rompieron la defensa... pero en la próxima damos la vuelta.' },
    { id: 'ar10_9', category: 'ar2010', kind: 'loading', text: '¿Otra mosca? ¡Cortá toda la loooz de la trampa que se viene el enjambre!' },
    { id: 'ar10_10', category: 'ar2010', kind: 'card', text: 'Sustrato Campeón del Mundo: tres estrellas de turba rubia y perlita.' },
    { id: 'ar10_11', category: 'ar2010', kind: 'victory', text: '¡Muchaaachos, ahora nos volvimos a ilusionar con estas carnívoras!' },
    { id: 'ar10_12', category: 'ar2010', kind: 'loading', text: 'Tip de onda: si no llegás a atraparla, tirale mucílago que ahí queda frenada.' },
    { id: 'ar10_13', category: 'ar2010', kind: 'aura', text: '¡MODO WACHI-TRAMPAS! Todo el invernadero bailando al compás del ñam.' },
  ],
  intl2000: [
    { id: 'in00_1', category: 'intl2000', kind: 'card', text: 'Never gonna let you fly: trampa infalible que nunca abandona una presa.' },
    { id: 'in00_2', category: 'intl2000', kind: 'loading', text: '¡LEEROY MOSQUINS! Ojo con el insecto kamikaze que se lanza sin mirar.' },
    { id: 'in00_3', category: 'intl2000', kind: 'loading', text: 'Nyan Fly cruza el cielo dejando una estela de arcoíris y zumbido chiptune.' },
    { id: 'in00_4', category: 'intl2000', kind: 'loading', text: 'Dato épico: La Drosera no espera a la mosca; la Drosera ya la atrapó ayer.' },
    { id: 'in00_5', category: 'intl2000', kind: 'aura', text: 'MODO NEO-PENTHES: "No intentes doblar la hoja, el tiempo ya se frenó."' },
    { id: 'in00_6', category: 'intl2000', kind: 'card', text: 'Pelos Sensores Over 9000: precisión legendaria para cerrar justo a tiempo.' },
    { id: 'in00_7', category: 'intl2000', kind: 'victory', text: 'Todos tus insectos ahora pertenecen a nuestra maceta. ¡Victoria retro!' },
    { id: 'in00_8', category: 'intl2000', kind: 'defeat', text: 'La torta era mentira, pero las moscas eran de verdad. ¡Reintentá!' },
    { id: 'in00_9', category: 'intl2000', kind: 'loading', text: 'Una Venus no parpadea: cuenta hasta dos toques y hace ¡CLAP!' },
    { id: 'in00_10', category: 'intl2000', kind: 'card', text: 'Cámara Lenta de Matriz Verde: esquivás agua de canilla como si fueras elegido.' },
    { id: 'in00_11', category: 'intl2000', kind: 'loading', text: 'Dato épico: Cuando la Sarracenia mira hacia arriba, las moscas caen solas por respeto.' },
    { id: 'in00_12', category: 'intl2000', kind: 'defeat', text: 'Error 404: Agua destilada no encontrada. ¡A juntar lluvia en la siguiente!' },
    { id: 'in00_13', category: 'intl2000', kind: 'microgame', text: '¡Atrapalas a todas! En 5 segundos mostrá quién es el maestro del vivero.' },
  ],
  intl2010: [
    { id: 'in10_1', category: 'intl2010', kind: 'loading', text: 'Much trap, very carnívora, wow. Qué linda maceta, che.' },
    { id: 'in10_2', category: 'intl2010', kind: 'loading', text: 'Sarracenia a 45 °C en enero: "This is fine... mientras haya bandeja con agua."' },
    { id: 'in10_3', category: 'intl2010', kind: 'microgame', text: 'Flappy Mosca: tocá para esquivar las hojas y guiarla derecho al jarro.' },
    { id: 'in10_4', category: 'intl2010', kind: 'loading', text: 'Se viene el invierno... las Venus bajan las persianas y entran en latencia.' },
    { id: 'in10_5', category: 'intl2010', kind: 'boss', text: 'Audrina: ¡Alimentame! La diva botánica con apetito teatral de clásico ochentoso.' },
    { id: 'in10_6', category: 'intl2010', kind: 'aura', text: '¡TERREMOTO HARLEM DEL VIVERO! Combo descomunal con puntos x2.' },
    { id: 'in10_7', category: 'intl2010', kind: 'microgame', text: 'Desafío del Balde de Agua Destilada: ¡juntá gotas puras y esquivá la canilla!' },
    { id: 'in10_8', category: 'intl2010', kind: 'card', text: 'Doge del Sustrato: "so sticky, much mucílago, very slow, wow."' },
    { id: 'in10_9', category: 'intl2010', kind: 'card', text: 'Taza "This Is Fine": resistís el Verano Tucumano sin perder la calma.' },
    { id: 'in10_10', category: 'intl2010', kind: 'victory', text: '¡Éxito total! Bebé puño cerrado festejando en la mesada del invernadero.' },
    { id: 'in10_11', category: 'intl2010', kind: 'defeat', text: 'No simplemente se riega con canilla una Venus... ¡probá de nuevo!' },
    { id: 'in10_12', category: 'intl2010', kind: 'loading', text: 'Keep calm y dejá que la Pinguicula limpie las mosquitas de la tierra.' },
    { id: 'in10_13', category: 'intl2010', kind: 'card', text: 'Guardia de la Latencia: protege tus plantas mientras duermen en julio.' },
  ],
  actual: [
    { id: 'act_1', category: 'actual', kind: 'boss', text: 'Moscalero Moscalá: el jefe absurdo del zumbido eterno, cien por ciento brainrot botánico.' },
    { id: 'act_2', category: 'actual', kind: 'aura', text: '+1000 DE AURA BOTÁNICA. Cada captura se siente cine absoluto.' },
    { id: 'act_3', category: 'actual', kind: 'card', text: 'Planta Tranqui: cuando el enjambre acelera, ella mantiene la paz y regenera hojas.' },
    { id: 'act_4', category: 'actual', kind: 'loading', text: 'POV: sos una mosca paseando por Tucumán y ves una hoja roja que huele riquísimo.' },
    { id: 'act_5', category: 'actual', kind: 'victory', text: '¡NASHE! Cerraste las 20 oleadas con un vivero digno de exposición.' },
    { id: 'act_6', category: 'actual', kind: 'loading', text: '¿Cerrar la trampa sin bicho adentro? Ah re que gastaste energía al vicio.' },
    { id: 'act_7', category: 'actual', kind: 'aura', text: 'ES CINE, CHANGO. Modo Aura encendido a máxima potencia.' },
    { id: 'act_8', category: 'actual', kind: 'card', text: 'Efecto +1000 Aura: el combo llena la barra mucho más rápido.' },
    { id: 'act_9', category: 'actual', kind: 'defeat', text: '-500 de aura por dejar pasar esa gota de canilla... ¡pero ahora remontás!' },
    { id: 'act_10', category: 'actual', kind: 'loading', text: 'Bichini Zumbini entró al chat. Prepará la Drosera.' },
    { id: 'act_11', category: 'actual', kind: 'card', text: 'Trampini Carnivorini: velocidad absurda de rebrote para tus Venus.' },
    { id: 'act_12', category: 'actual', kind: 'victory', text: 'Literalmente una planta tranqui defendiendo el jardín. Impecable.' },
    { id: 'act_13', category: 'actual', kind: 'loading', text: 'No hay chance de que escape esa mosquita si clavás el timing justo.' },
  ],
  tucuman: [
    { id: 'tuc_1', category: 'tucuman', kind: 'loading', text: '¿Qué hacé, chango? Bienvenido al vivero más bravo del Jardín de la República.' },
    { id: 'tuc_2', category: 'tucuman', kind: 'loading', text: 'La humedad tucumana: a las carnívoras les encanta, a vos no tanto.' },
    { id: 'tuc_3', category: 'tucuman', kind: 'card', text: 'Sánguche de Milanga Completo: power-up legendario con lechuga, tomate y ají picante.' },
    { id: 'tuc_4', category: 'tucuman', kind: 'loading', text: 'Mirá el Cerro San Javier de fondo: cuando se nubla, ¡juntá esa agua de lluvia!' },
    { id: 'tuc_5', category: 'tucuman', kind: 'boss', text: 'El Tábano de los 45 °C: llegó con la siesta tucumana y no perdona una sombra.' },
    { id: 'tuc_6', category: 'tucuman', kind: 'aura', text: '¡AGUANTE TUCUMÁN, CHANGO! Ni el calor de enero frena este vivero.' },
    { id: 'tuc_7', category: 'tucuman', kind: 'victory', text: '¡Sos un crack del Jardín de la República! Te ganaste una milanga con Mirinda imaginaria.' },
    { id: 'tuc_8', category: 'tucuman', kind: 'defeat', text: 'Ufa, pegó fuerte la siesta de 45 °C. Refrescá el agua y dale otra vuelta, chango.' },
    { id: 'tuc_9', category: 'tucuman', kind: 'card', text: 'Brisa del San Javier: refresca las macetas y frena un poco el calor del verano.' },
    { id: 'tuc_10', category: 'tucuman', kind: 'card', text: 'Tormenta de Verano Tucumana: lluvia bendita sin minerales para llenar la bandeja.' },
    { id: 'tuc_11', category: 'tucuman', kind: 'loading', text: '¡Mirá que en Carnívoras Tucumán las cuidamos mejor que al pan de la sanguchería!' },
    { id: 'tuc_12', category: 'tucuman', kind: 'loading', text: 'El sol directo les encanta a Venus y Sarracenia, siempre con agua pura en la bandeja y media sombra en picos extremos.' },
    { id: 'tuc_13', category: 'tucuman', kind: 'victory', text: '¡Chango, dejaste el invernadero impecable! Ni un mosquito en diez cuadras.' },
  ],
  botanica: [
    { id: 'bot_1', category: 'botanica', kind: 'tip', text: 'Dato real: Regá siempre con agua de lluvia, destilada o de ósmosis inversa (< 50 ppm). Los minerales del agua de canilla se acumulan en el sustrato y dañan sus raíces.' },
    { id: 'bot_2', category: 'botanica', kind: 'tip', text: 'Dato real: La Venus atrapamoscas cierra su trampa cuando un insecto toca los pelos sensores 2 veces en unos 20 a 30 segundos.' },
    { id: 'bot_3', category: 'botanica', kind: 'tip', text: 'Dato real: No cierres las trampas de la Venus con el dedo. Cada trampa aguanta unos 3 a 5 cierres antes de ennegrecerse y cerrar en vacío le gasta energía.' },
    { id: 'bot_4', category: 'botanica', kind: 'tip', text: 'Dato real: ¡Nunca les pongas fertilizante ni abono en el sustrato! Evolucionaron en suelos pobres y las sales minerales dañan sus raíces.' },
    { id: 'bot_5', category: 'botanica', kind: 'tip', text: 'Dato real: En invierno, la Venus y la Sarracenia entran en latencia invernal. Sus hojas se achican o secan, pero en primavera rebrotan con fuerza.' },
    { id: 'bot_6', category: 'botanica', kind: 'tip', text: 'Dato real: La Venus atrapamoscas y la Sarracenia aman el sol directo (4 a 6 horas o más por día) para hacer fotosíntesis y sacar colores rojizos intensos.' },
    { id: 'bot_7', category: 'botanica', kind: 'tip', text: 'Dato real: La Pinguicula es la aliada perfecta contra las mosquitas negras del sustrato (Sciaridae) gracias a sus hojas pegajosas.' },
    { id: 'bot_8', category: 'botanica', kind: 'tip', text: 'Dato real: Las gotitas brillantes de la Drosera son mucílago pegajoso: al atrapar una presa, los tentáculos y la hoja se curvan despacio sobre ella para digerirla.' },
    { id: 'bot_9', category: 'botanica', kind: 'tip', text: 'Dato real: Los jarros de Nepenthes atraen presas con néctar y su borde húmedo (peristoma) forma una película microscópica que hace patinar a los insectos.' },
    { id: 'bot_10', category: 'botanica', kind: 'tip', text: 'Dato real: El sustrato ideal para Venus, Drosera y Sarracenia es turba rubia sin abono mezclada con perlita, o musgo Sphagnum. Nunca tierra negra de jardín.' },
    { id: 'bot_11', category: 'botanica', kind: 'tip', text: 'Dato real: El método de bandeja (mantener 1 o 2 cm de agua destilada o de lluvia debajo de la maceta) imita los suelos húmedos donde viven.' },
    { id: 'bot_12', category: 'botanica', kind: 'tip', text: 'Dato real: Si una hoja vieja de Venus se pone negra, es parte normal de su ciclo: cortala con tijera limpia cuando esté completamente seca.' },
    { id: 'bot_13', category: 'botanica', kind: 'tip', text: 'Dato real: Las Nepenthes son tropicales sin latencia invernal: prefieren luz brillante filtrada y buena humedad ambiental, ¡ideales para el clima húmedo tucumano!' },
    { id: 'bot_14', category: 'botanica', kind: 'tip', text: 'Dato real: Nunca las alimentes con carne ni jamón: la grasa y la sal pudren la trampa. Su energía viene del sol y los insectos que cazan solas les alcanzan.' },
  ],
};

export const ALL_JOKES: JokeEntry[] = (Object.values(JOKES_BY_CATEGORY) as JokeEntry[][]).flat();

export function getRandomJoke(filter?: { category?: JokeCategory; kind?: JokeKind }): JokeEntry {
  let pool = ALL_JOKES;
  if (filter?.category) {
    pool = pool.filter((j) => j.category === filter.category);
  }
  if (filter?.kind) {
    pool = pool.filter((j) => j.kind === filter.kind);
  }
  if (pool.length === 0) {
    pool = ALL_JOKES;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

export type DefeatCause =
  | 'tap_water'
  | 'summer_heat'
  | 'winter_cold'
  | 'dehydration'
  | 'boss'
  | 'bugs';

export function getContextualDefeatJoke(cause: DefeatCause): JokeEntry {
  const findById = (id: string) => ALL_JOKES.find((j) => j.id === id);
  if (cause === 'tap_water') {
    return (
      findById(Math.random() < 0.5 ? 'in10_11' : 'act_9') ??
      getRandomJoke({ kind: 'defeat' })
    );
  }
  if (cause === 'dehydration') {
    return findById('in00_12') ?? getRandomJoke({ kind: 'defeat' });
  }
  if (cause === 'summer_heat') {
    return findById('tuc_8') ?? getRandomJoke({ kind: 'defeat' });
  }
  if (cause === 'winter_cold') {
    return {
      id: 'ctx_winter',
      category: 'tucuman',
      kind: 'defeat',
      text: 'Pegó fuerte el invierno tucumano con las Venus en latencia... ¡protegé las macetas dormidas en la revancha!',
    };
  }
  if (cause === 'boss') {
    return findById('ar10_8') ?? getRandomJoke({ kind: 'defeat' });
  }
  return getRandomJoke({ kind: 'defeat' });
}

export function getRandomBotanicalTip(): string {
  const tips = JOKES_BY_CATEGORY.botanica;
  return tips[Math.floor(Math.random() * tips.length)].text;
}
