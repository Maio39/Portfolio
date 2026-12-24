// Le scene pronte per il sito. Le tappe senza scena mostrano il cielo di quell'ora.
const base = `${import.meta.env.BASE_URL}scenes/`;
const still = (name) => ({ wide: `${base}${name}/still-wide.webp`, tall: `${base}${name}/still-tall.webp` });

export const SCENES = {
  dawn: { still: still('dawn'), open: () => import('./scenes/dawn') },
};
