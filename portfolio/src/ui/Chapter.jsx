import Dawn from './chapters/Dawn';
import World from './chapters/World';
import Forest from './chapters/Forest';
import Path from './chapters/Path';
import Climb from './chapters/Climb';
import Projects from './chapters/Projects';
import Meditation from './chapters/Meditation';
import Contacts from './chapters/Contacts';

const CONTENT = { alba: Dawn, mondo: World, bosco: Forest, sentiero: Path, salita: Climb, progetti: Projects, meditazione: Meditation, contatti: Contacts };

export default function Chapter({ stage, nextId, brief, openMode }) {
  const Content = CONTENT[stage.id];
  return (
    <section id={stage.id} className="chapter" style={{ '--length': stage.length }} aria-labelledby={`${stage.id}-titolo`} tabIndex={-1}>
      <div className="chapter-body"><Content titleId={`${stage.id}-titolo`} nextId={nextId} brief={brief} openMode={openMode} /></div>
    </section>
  );
}
