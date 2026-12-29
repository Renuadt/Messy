import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './ui/styles.css';
import { Prototype } from './prototype/Prototype.tsx';
import { loadHistoricalSample } from './data/menu-repository.ts';

const root = createRoot(document.getElementById('root')!);

try {
  const sample = loadHistoricalSample();
  root.render(<StrictMode><Prototype menu={sample} /></StrictMode>);
} catch (error) {
  console.error('Menu snapshot validation failed', error);
  root.render(<main className="page"><h1>Messy</h1><p role="alert">The menu could not be loaded.</p></main>);
}
