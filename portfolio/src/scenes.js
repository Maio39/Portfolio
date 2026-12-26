// Le scene pronte per il sito. Le tappe senza scena mostrano il cielo di quell'ora.
const base = `${import.meta.env.BASE_URL}scenes/`;
const still = (name) => ({ wide: `${base}${name}/still-wide.webp`, tall: `${base}${name}/still-tall.webp` });

export const SCENES = {
  dawn: { still: still('dawn'), open: () => import('./scenes/dawn') },
  forest: { still: still('forest'), open: () => import('./scenes/forest') },
  ridge: { still: { sentiero: still('ridge/sentiero'), salita: still('ridge/salita') }, open: () => import('./scenes/ridge') },
  // tre tappe nello stesso luogo: ognuna ha l'immagine ferma della sua ora
  lake: { still: { progetti: still('lake/progetti'), meditazione: still('lake/meditazione'), contatti: still('lake/contatti') }, open: () => import('./scenes/lake') },
};
