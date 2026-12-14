import { render } from 'preact';
import 'katex/dist/katex.min.css';
import './styles.css';
import App from './App';

// Nothing here is meant to be picked up, so a drag never turns into the browser's drag image.
document.addEventListener('dragstart', (event) => event.preventDefault());

render(<App />, document.getElementById('root')!);
