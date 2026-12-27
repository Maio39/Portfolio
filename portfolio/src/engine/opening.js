// L'apertura del viaggio: mentre le scene si preparano si vedono il nome e il filo, e la pagina non scorre.
// Finisce quando tutto è pronto, oppure subito se chi legge va altrove, lo chiede, o qualcosa non parte.
const OFF = { on: false, done: 0, late: false }, LATE = 10000, LIMIT = 30000;
let now = OFF, timers = [], still = [];
const listeners = new Set();
const put = (next) => { now = next; listeners.forEach((f) => f()); };
const onScroll = () => { if (window.scrollY > 8) opening.end(); };   // un collegamento, la ricerca nella pagina, un lettore di schermo

export const opening = {
  get: () => now,
  subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
  begin() {
    if (now.on) return;
    document.documentElement.classList.add('opening');
    still = [...document.querySelectorAll('main > section:not(:first-child), .rail')]; still.forEach((el) => el.setAttribute('inert', ''));
    window.addEventListener('scroll', onScroll, { passive: true });
    timers = [setTimeout(() => put({ ...now, late: true }), LATE), setTimeout(() => opening.end(), LIMIT)];
    put({ on: true, done: 0, late: false });
  },
  // quanto è pronto, da 0 a 1; non torna mai indietro
  progress(done) { if (!now.on || done <= now.done) return; if (done >= 1) opening.end(); else put({ ...now, done }); },
  end() {
    if (!now.on) return;
    document.documentElement.classList.remove('opening'); still.forEach((el) => el.removeAttribute('inert')); still = [];
    window.removeEventListener('scroll', onScroll); timers.forEach(clearTimeout); put({ on: false, done: 1, late: false });
  },
};
