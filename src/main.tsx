import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-bengali/600.css';
import '@fontsource/noto-sans-bengali/700.css';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);
