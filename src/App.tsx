import { useState } from 'react';
import Nav from './sections/Nav';
import Hero from './sections/Hero';
import Mystery from './sections/Mystery';
import EvidenceLab from './sections/EvidenceLab';
import CaseFiles from './sections/CaseFiles';
import Reconstruct from './sections/Reconstruct';
import Fingerprints from './sections/Fingerprints';
import LimitLab from './sections/LimitLab';
import Report from './sections/Report';

export default function App() {
  const [openCase, setOpenCase] = useState(1);

  const goToCase = (id: number) => {
    setOpenCase(id);
    document.getElementById('cases')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Mystery onOpenCase={goToCase} />
        <EvidenceLab />
        <CaseFiles active={openCase} onSelect={setOpenCase} />
        <Reconstruct />
        <Fingerprints />
        <LimitLab />
        <Report />
      </main>
    </>
  );
}
