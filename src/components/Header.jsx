import React from 'react';
import { MapPin, Info } from 'lucide-react';

export default function Header({ onToggleInfo }) {
  return (
    <header className="absolute top-6 left-6 z-[1001] pointer-events-none">
      <div className="glass-panel p-4 rounded-xl shadow-lg border border-slate-200/60 pointer-events-auto flex items-center gap-4">
        <div className="p-2.5 bg-[#0E83C6] rounded-lg shadow-md shadow-[#0E83C6]/20">
          <MapPin className="text-white w-6 h-6" />
        </div>

        <div>
          <h1 className="text-lg font-800 tracking-tight text-[#1E293B] leading-none mb-1 uppercase tracking-widest">
            REALVAL
          </h1>

          <a
            href="https://www.linkedin.com/in/karim-fahdi-36a38b380"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-slate-500 font-600 uppercase tracking-widest leading-none hover:text-[#0E83C6] transition-colors cursor-pointer"
          >
            Développé par FAHDI KARIM
          </a>
        </div>

        <button
          onClick={onToggleInfo}
          className="ml-4 p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-[#0E83C6]"
        >
          <Info className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
