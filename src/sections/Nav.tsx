export default function Nav() {
  return (
    <header className="nav">
      <div className="wrap nav__inner">
        <a className="nav__brand" href="#top" aria-label="Derivative Detective"><span aria-hidden="true">ƒ′</span></a>
        <nav aria-label="Sections">
          <a href="#lab">Explore</a>
          <a href="#reconstruct">Integrate</a>
          <a href="#animations">Animations</a>
        </nav>
      </div>
    </header>
  );
}
