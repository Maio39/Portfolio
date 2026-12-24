import it from '../locales/it/translation.json';
import en from '../locales/en/translation.json';
import { STAGES, visibleStages } from './stages';
import { activeLinks, facts } from './facts';

const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${p}${k}.`) : `${p}${k}`)).sort();
const values = (o) => Object.values(o).flatMap((v) => (typeof v === 'object' ? values(v) : v));

test('italiano e inglese hanno le stesse chiavi, tutte compilate', () => {
  expect(keys(it)).toEqual(keys(en));
  expect([...values(it), ...values(en)].every((v) => v.trim())).toBe(true);
});
test('le tappe seguono l’ordine della giornata', () => expect(STAGES.map((s) => s.id)).toEqual(['alba', 'mondo', 'bosco', 'sentiero', 'salita', 'progetti', 'meditazione', 'contatti']));
test('la tappa mondo compare solo con almeno tre viaggi', () => {
  expect(visibleStages({ ...facts, trips: [] }).map((s) => s.id)).not.toContain('mondo');
  expect(visibleStages({ ...facts, trips: [1, 2] }).map((s) => s.id)).not.toContain('mondo');
  expect(visibleStages({ ...facts, trips: [1, 2, 3] }).map((s) => s.id)).toContain('mondo');
});
test('ogni tappa, lavoro, corso, progetto e certificazione ha i suoi testi', () => {
  STAGES.forEach((s) => expect(it.stages[s.id].title, s.id).toBeTruthy());
  [...facts.jobs, ...facts.courses].forEach((x) => expect(it.path[x.id].text, x.id).toBeTruthy());
  facts.projects.forEach((x) => expect(it.projects[x.id].text, x.id).toBeTruthy());
});
test('i corsi non sono lavori', () => {
  expect(facts.jobs.map((j) => j.id)).toEqual(['cloudhero']);
  expect(facts.courses.map((c) => c.id)).toEqual(['microsoft', 'talentgarden']);
});
test('Lollo ha il link, Casa del Pane no', () => {
  expect(facts.projects.map((p) => [p.id, p.url])).toEqual([['lollo', 'https://lolloaperipizza.it'], ['casadelpane', null]]);
});
test('ogni tecnologia dice dove è stata usata', () => {
  expect(facts.tech).toHaveLength(10);
  facts.tech.forEach((x) => { expect(x.used.length, x.name).toBeGreaterThan(0); x.used.forEach((u) => expect(it.usedIn[u], u).toBeTruthy()); });
});
test('nessun residuo del tutorial o frase non confermata', () => expect(JSON.stringify([it, en, facts])).not.toMatch(/MaiERP|Adrian|DeepL|\bERP\b|marco@maier\.com|worldwide|tutto il mondo/i));
test('i contatti mancanti non generano pulsanti', () => {
  expect(activeLinks({ email: null, linkedin: null, github: 'x' })).toEqual([['github', 'x']]);
  expect(activeLinks({ email: 'a@b.it', linkedin: '', github: 'x' })).toEqual([['email', 'mailto:a@b.it'], ['github', 'x']]);
});
