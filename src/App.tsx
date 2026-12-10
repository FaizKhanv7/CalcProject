import Nav from './sections/Nav';
import EvidenceLab from './sections/EvidenceLab';
import Reconstruct from './sections/Reconstruct';
import Animations from './sections/Animations';

export default function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main className="wrap" id="main">
        <header className="hero" id="top">
          <h1>Derivative<br />Detective</h1>
          <p>One polynomial, from derivatives to antiderivatives.</p>
        </header>
        <EvidenceLab />
        <Reconstruct />
        <Animations />
      </main>
      <footer className="wrap footer">
        <span>AP Calculus AB/BC</span>
        <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
      </footer>
    </>
  );
}
