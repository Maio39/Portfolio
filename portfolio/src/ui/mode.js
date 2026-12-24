export const isBriefUrl = () => new URLSearchParams(window.location.search).has('breve');
export const urlFor = (brief, hash = '') => `${window.location.pathname}${brief ? '?breve' : ''}${hash && `#${hash}`}`;
export const BRIEF_IDS = ['alba', 'sentiero', 'salita', 'progetti', 'contatti'];
