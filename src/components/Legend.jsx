import React from 'react';

export default function Legend() {
  return (
    <div className="absolute top-6 right-20 z-[1000] glass-panel p-2 rounded-lg flex items-center gap-4 text-[10px] font-bold uppercase tracking-wider text-slate-500 border border-slate-200/60 shadow-md">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-blue-500"></span>
        <span>Airport</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-orange-500"></span>
        <span>Rail</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
        <span>Bus</span>
      </div>
    </div>
  );
}