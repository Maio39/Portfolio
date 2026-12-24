import { useEffect, useState } from 'react';
import { facts } from '../content/facts';
import { visibleStages } from '../content/stages';
import Chapter from './Chapter';
import Brief from './Brief';
import { BRIEF_IDS, isBriefUrl, urlFor } from './mode';

const stages = visibleStages(facts);

export default function App() {
  const [brief, setBrief] = useState(isBriefUrl);

  useEffect(() => {
    const sync = () => setBrief(isBriefUrl());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const openMode = (e, toBrief) => {
    e.preventDefault();
    window.history.pushState(null, '', urlFor(toBrief));
    setBrief(toBrief);
    window.scrollTo(0, 0);
  };

  const shown = brief ? stages.filter((s) => BRIEF_IDS.includes(s.id)) : stages;
  const Frame = brief ? Brief : 'main';
  return (
    <Frame {...(brief ? {} : { id: 'contenuto', className: 'journey' })}>
      {shown.map((stage) => <Chapter key={stage.id} stage={stage} brief={brief} openMode={openMode} />)}
    </Frame>
  );
}
