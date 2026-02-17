import React, { useState, useEffect } from 'react';
import { Navigation } from 'lucide-react';

export default function InputPanel({ onAnalyze, propertyCoords }) {
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');

  useEffect(() => {
    if (propertyCoords) {
      setLat(propertyCoords.lat.toFixed(5));
      setLng(propertyCoords.lng.toFixed(5));
    }
  }, [propertyCoords]);

  const handleAnalyze = () => {
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);
    if (!isNaN(parsedLat) && !isNaN(parsedLng)) onAnalyze(parsedLat, parsedLng);
  };

  return (
    <div className="glass-panel p-5 rounded-xl border border-slate-200/60 shadow-xl">
      <div className="flex items-center gap-2 mb-4">
        <Navigation className="w-4 h-4 text-[#0E83C6]" />
        <h3 className="text-xs font-800 text-slate-600 uppercase tracking-widest">Coordonnées du bien</h3>
      </div>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase">Lat</span>
            <input
              type="number" step="any" placeholder="33.5" value={lat}
              onChange={e => setLat(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E83C6]/20 focus:border-[#0E83C6] transition-all font-medium"
            />
          </div>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase">Lng</span>
            <input
              type="number" step="any" placeholder="-7.6" value={lng}
              onChange={e => setLng(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E83C6]/20 focus:border-[#0E83C6] transition-all font-medium"
            />
          </div>
        </div>
        <button
          onClick={handleAnalyze}
          className="w-full bg-[#0E83C6] hover:bg-[#0a6ca3] text-white py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#0E83C6]/20 active:scale-[0.98]"
        >
          Analyse de proximité spatiale
        </button>
      </div>
    </div>
  );
}