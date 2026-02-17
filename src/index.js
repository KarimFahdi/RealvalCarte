import React from 'react';
import ReactDOM from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import './App.css';
import App from './App';

// StrictMode retiré intentionnellement — il monte les composants deux fois
// en développement ce qui corrompt l'instance Leaflet (_leaflet_pos error)
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);