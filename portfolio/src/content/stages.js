// Le tappe della giornata. length: altezze di schermo; span: parte della scena usata; menu: voce del menu.
export const STAGES = [
  { id: 'alba', scene: 'dawn', length: 5, span: [0, 1], menu: 'about' },
  { id: 'mondo', scene: 'earth', length: 4, span: [0, 1], menu: null },
  { id: 'bosco', scene: 'forest', length: 7, span: [0, 1], menu: null },
  { id: 'sentiero', scene: 'ridge', length: 5, span: [0, 0.55], menu: 'work' },
  { id: 'salita', scene: 'ridge', length: 6, span: [0.55, 1], menu: null },
  { id: 'progetti', scene: 'lake', length: 5, span: [0, 0.4], menu: 'projects' },
  { id: 'meditazione', scene: 'lake', length: 5, span: [0.4, 0.8], menu: null },
  { id: 'contatti', scene: 'lake', length: 4, span: [0.8, 1], menu: 'contact' },
];

const MIN_TRIPS = 3;

export const visibleStages = (facts) => STAGES.filter((s) => s.id !== 'mondo' || facts.trips.length >= MIN_TRIPS);
