export interface TutorialStepDef {
  step: number;
  text: string;
}

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    step: 0,
    text: '1/4 VENUS: Esperá a que la mosca toque 2 veces los pelos sensores (¡AHORA!) y tocá la trampa.',
  },
  {
    step: 1,
    text: '2/4 AGUA: Tocá la gota de LLUVIA/DESTILADA (+agua). ¡Nunca toques el agua de CANILLA!',
  },
  {
    step: 2,
    text: '3/4 DROSERA [2]: Seleccioná Drosera abajo y arrastrá en el aire para pintar mucílago pegajoso.',
  },
  {
    step: 3,
    text: '4/4 SARRACENIA [3]: Seleccioná Sarracenia, agarrá la mosca, tirá hacia atrás y lanzala a un jarro lateral.',
  },
];

export function getTutorialStepText(step: number): string {
  return TUTORIAL_STEPS[step]?.text ?? TUTORIAL_STEPS[0].text;
}
