import React, { useState, useCallback } from 'react';
import { Code, X, Eye, EyeOff, Plane, Train, Bus, ChevronDown, ChevronUp } from 'lucide-react';
import { HUB_TYPES, COLORS, transportHubs, calculateDistance, generateGeoJSON } from '../data/hubData';

function HubIcon({ type }) {
  if (type === HUB_TYPES.AIRPORT) return <Plane className="w-4 h-4" />;
  if (type === HUB_TYPES.TRAIN)   return <Train className="w-4 h-4" />;
  return <Bus className="w-4 h-4" />;
}

function typeLabel(type) {
  if (type === HUB_TYPES.AIRPORT) return 'Aéroport';
  if (type === HUB_TYPES.TRAIN)   return 'Gare ferroviaire';
  return 'Gare routière';
}

export default function ResultsPanel(props) {
  const results       = Array.isArray(props.results)       ? props.results       : [];
  const propertyCoords = props.propertyCoords              || null;
  const onClose       = typeof props.onClose === 'function' ? props.onClose       : () => {};
  const onSwapHub     = typeof props.onSwapHub === 'function' ? props.onSwapHub   : async () => {};

  const [visibility,  setVisibility]  = useState({});
  const [expandedIdx, setExpandedIdx] = useState(null);
  const [loadingId,   setLoadingId]   = useState(null);
  const [copied,      setCopied]      = useState(false);

  const isVis = (idx) => visibility[idx] !== false;

  const getAlts = useCallback((type) => {
    if (!propertyCoords) return [];
    return transportHubs
      .filter(h => h.type === type)
      .map(h => ({
        ...h,
        distance: calculateDistance(
          propertyCoords.lat, propertyCoords.lng,
          h.coords[0], h.coords[1]
        )
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 8);
  }, [propertyCoords]);

  const toggleVis = (idx) => {
    const hub = results[idx];
    if (!hub || !hub.lineRef || !hub.mapRef) return;
    if (isVis(idx)) hub.mapRef.removeLayer(hub.lineRef);
    else            hub.lineRef.addTo(hub.mapRef);
    setVisibility(prev => ({ ...prev, [idx]: !isVis(idx) }));
  };

  const handleSwap = async (idx, alt) => {
    setLoadingId(alt.id);
    await onSwapHub(idx, alt);
    setExpandedIdx(null);
    setLoadingId(null);
    setVisibility(prev => ({ ...prev, [idx]: true }));
  };

  const handleCopy = () => {
    if (!propertyCoords || results.length === 0) return;
    navigator.clipboard.writeText(generateGeoJSON(propertyCoords, results)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  if (results.length === 0) return null;

  return (
    <div className="glass-panel p-5 rounded-xl border border-slate-200/60 shadow-xl animate-fade-in max-h-[60vh] overflow-y-auto custom-scrollbar">
      <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-3">
        <h3 className="text-xs font-800 uppercase tracking-widest text-slate-400">transport à proximité</h3>
        <div className="flex items-center gap-2">
          <button onClick={handleCopy} className={`p-1.5 hover:bg-slate-50 rounded-md transition-all ${copied ? 'text-emerald-500' : 'text-slate-400 hover:text-[#0E83C6]'}`}>
            <Code className="w-4 h-4" />
          </button>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {results.map((hub, idx) => {
          if (!hub || !hub.id) return null;
          const exp   = expandedIdx === idx;
          const dist  = typeof hub.distance === 'number' ? hub.distance : 0;
          const drive = hub.duration ? `${hub.duration} min` : `~${Math.round(dist * 1.5)} min`;
          const alts  = getAlts(hub.type);

          return (
            <div key={hub.id + '-' + idx} className="rounded-xl border border-slate-100 overflow-hidden">
              <div className="bg-white p-3 flex gap-3 items-center">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex-shrink-0" style={{ color: COLORS[hub.type] || '#888' }}>
                  <HubIcon type={hub.type} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-800 text-slate-800 truncate uppercase tracking-tight">{hub.name || '—'}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[9px] text-slate-400 font-700 uppercase">{dist.toFixed(1)} km</span>
                    <span className="h-1 w-1 bg-slate-200 rounded-full" />
                    <span className="text-[9px] font-800 text-[#0E83C6] uppercase tracking-wider">{drive} DRIVE</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button onClick={() => toggleVis(idx)} className={`p-1.5 hover:bg-slate-50 rounded-lg transition-all ${isVis(idx) ? 'text-[#0E83C6]' : 'text-slate-300'}`}>
                    {isVis(idx) ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button onClick={() => setExpandedIdx(exp ? null : idx)} className={`p-1.5 rounded-lg transition-all ${exp ? 'bg-[#0E83C6] text-white' : 'text-slate-400 hover:text-[#0E83C6] hover:bg-slate-50'}`}>
                    {exp ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {exp && (
                <div className="bg-slate-50 border-t border-slate-100 p-2 space-y-1">
                  <p className="text-[9px] text-slate-400 font-800 uppercase tracking-widest px-1 pb-1">Autres {typeLabel(hub.type)}s proches</p>
                  {alts.map(alt => {
                    const isCur  = alt.id === hub.id;
                    const isLoad = loadingId === alt.id;
                    return (
                      <button key={alt.id} disabled={isCur || isLoad} onClick={() => !isCur && !isLoad && handleSwap(idx, alt)}
                        className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between transition-all ${isCur ? 'bg-[#0E83C6]/10 border border-[#0E83C6]/30 cursor-default' : 'bg-white hover:bg-[#0E83C6]/5 border border-transparent hover:border-[#0E83C6]/20 cursor-pointer'}`}>
                        <span className={`text-[10px] font-700 truncate pr-2 ${isCur ? 'text-[#0E83C6]' : 'text-slate-700'}`}>{alt.name}</span>
                        <span className={`text-[9px] font-800 flex-shrink-0 whitespace-nowrap ${isCur ? 'text-[#0E83C6]' : 'text-slate-400'}`}>
                          {isLoad ? '⏳' : `${alt.distance.toFixed(1)} km`}{isCur ? ' ✓' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}