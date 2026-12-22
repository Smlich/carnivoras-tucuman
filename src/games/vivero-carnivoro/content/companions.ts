export type CompanionId = 'ranita_tucu' | 'lagartija_chango' | 'aranita_tejedora';

export interface CompanionDefinition {
  id: CompanionId;
  name: string;
  tagline: string;
  bonusLabel: string;
  description: string;
  accentColor: string;
  passive: {
    waterGainMult: number;
    auraChargeMult: number;
    enemySlowMult: number;
    venusDurabilityBonus: number;
    autoCatchIntervalSec: number; // >0 means companion occasionally snags a stray bug
  };
}

export const COMPANIONS: CompanionDefinition[] = [
  {
    id: 'ranita_tucu',
    name: 'Ranita Tucu',
    tagline: 'Amiga de la lluvia y la humedad',
    bonusLabel: '+30% agua destilada y salta a cazar cada 9 s',
    description: 'Ama las tormentas de verano tucumanas. Hace rendir más cada gota buena y pega un lengüetazo de ayuda.',
    accentColor: '#43B565',
    passive: {
      waterGainMult: 0.3,
      auraChargeMult: 0.05,
      enemySlowMult: 0,
      venusDurabilityBonus: 0,
      autoCatchIntervalSec: 9,
    },
  },
  {
    id: 'lagartija_chango',
    name: 'Lagartija Chango',
    tagline: 'Velocidad al sol de la siesta',
    bonusLabel: '+25% carga de Modo Aura y +1 cierre por Venus',
    description: 'Se tira a tomar sol sobre la maceta. Acelera el Modo Neo-penthes y cuida la energía de tus Venus.',
    accentColor: '#E88A38',
    passive: {
      waterGainMult: 0,
      auraChargeMult: 0.25,
      enemySlowMult: 0,
      venusDurabilityBonus: 1,
      autoCatchIntervalSec: 12,
    },
  },
  {
    id: 'aranita_tejedora',
    name: 'Arañita Tejedora',
    tagline: 'Red invisible en el invernadero',
    bonusLabel: 'Insectos 16% más lentos y mejor control',
    description: 'Teje hilos finitos entre los jarros. Frena a los enjambres rápidos para que claves el timing justo.',
    accentColor: '#8B5CF6',
    passive: {
      waterGainMult: 0.1,
      auraChargeMult: 0.1,
      enemySlowMult: 0.16,
      venusDurabilityBonus: 0,
      autoCatchIntervalSec: 11,
    },
  },
];

export function getCompanionById(id: string): CompanionDefinition {
  return COMPANIONS.find((c) => c.id === id) ?? COMPANIONS[0];
}
