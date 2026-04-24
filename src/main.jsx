import React from 'react';
import ReactDOM from 'react-dom/client';

import App from './App.jsx';
import './index.css';

// Pre-paint : applique la palette de couleur AVANT le 1er render React pour
// éviter un flash violet quand l'utilisateur a choisi une autre palette.
try {
  const saved = window.localStorage.getItem('life_os_color_palette');
  if (saved && ['purple', 'indigo', 'emerald', 'rose', 'amber', 'sky', 'teal'].includes(saved)) {
    document.documentElement.dataset.theme = saved;
  }
} catch (e) {}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);