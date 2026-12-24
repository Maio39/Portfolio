// Il sito vero, con luoghi segnaposto dietro ai testi. Solo in locale.
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/hanken-grotesk/wght.css';
import '../src/index.css';
import '../src/i18n';
import App from '../src/ui/App';
import { LAB_SCENES } from './scenes';

createRoot(document.getElementById('root')).render(<App scenes={LAB_SCENES} />);
