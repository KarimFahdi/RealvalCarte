import React, { useState, useCallback } from 'react';
import L from 'leaflet';
import MapView from './components/MapView';
import Header from './components/Header';
import InfoSidebar from './components/InfoSidebar';
import InputPanel from './components/InputPanel';
import ResultsPanel from './components/ResultsPanel';
import Legend from './components/Legend';
import { COLORS, calculateDistance } from './data/hubData';

export default function App() {
  const [sidebarOpen, setSidebarOpen]         = useState(false);
  const [propertyCoords, setPropertyCoords]   = useState(null);
  const [results, setResults]                 = useState([]);   // toujours un tableau
  const [isRouting, setIsRouting]             = useState(false);
  const [showResults, setShowResults]         = useState(false);
  const [triggerAnalysis, setTriggerAnalysis] = useState(null);

  const activeHubIds = showResults && results.length > 0
    ? new Set(results.map(r => r.id))
    : null;

  const handleAnalyze = useCallback((lat, lng) => {
    setTriggerAnalysis({ lat, lng, ts: Date.now() });
  }, []);

  const handleClose = useCallback(() => {
    setResults(prev => {
      prev.forEach(r => {
        if (r.lineRef && r.mapRef) {
          try { r.mapRef.removeLayer(r.lineRef); } catch (_) {}
        }
      });
      return [];
    });
    setShowResults(false);
    setPropertyCoords(null);
  }, []);

  const handleResultsReady = useCallback((res) => {
    if (!Array.isArray(res) || res.length === 0) return;
    setResults(res);
    setShowResults(true);
  }, []);

  const handleSwapHub = useCallback(async (idx, newHub) => {
    const current = results[idx];
    if (!current?.mapRef) return;

    const map    = current.mapRef;
    const coords = propertyCoords;
    const color  = COLORS[newHub.type];
    const dist   = calculateDistance(coords.lat, coords.lng, newHub.coords[0], newHub.coords[1]);

    setIsRouting(true);

    // Retirer l'ancien tracé
    if (current.lineRef) {
      try { map.removeLayer(current.lineRef); } catch (_) {}
    }

    let line, duration, roadDistance;
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${coords.lng},${coords.lat};${newHub.coords[1]},${newHub.coords[0]}?overview=full&geometries=geojson`;
      const resp = await fetch(url);
      const data = await resp.json();
      if (data.code !== 'Ok' || !data.routes.length) throw new Error('No route');
      const route = data.routes[0];
      line         = L.geoJSON(route.geometry, { style: { color, weight: 5, opacity: 0.9, className: 'routing-line' } }).addTo(map);
      duration     = Math.round(route.duration / 60);
      roadDistance = route.distance / 1000;
    } catch {
      line         = L.polyline([[coords.lat, coords.lng], newHub.coords], { color, weight: 3, dashArray: '8, 8', opacity: 0.6 }).addTo(map);
      duration     = null;
      roadDistance = dist;
    }

    setIsRouting(false);

    setResults(prev => {
      const updated = [...prev];
      updated[idx]  = { ...newHub, distance: dist, duration, roadDistance, lineRef: line, mapRef: map };
      return updated;
    });
  }, [results, propertyCoords]);

  return (
    <div className="relative w-full h-screen overflow-hidden font-['Raleway']">
      <MapView
        triggerAnalysis={triggerAnalysis}
        onPropertyPlaced={setPropertyCoords}
        onResultsReady={handleResultsReady}
        onRoutingStatus={setIsRouting}
        onMapClick={(lat, lng) => setTriggerAnalysis({ lat, lng, ts: Date.now() })}
        activeHubIds={activeHubIds}
        isAnalysisActive={showResults}
      />

      <Header onToggleInfo={() => setSidebarOpen(true)} />
      <Legend />
      <InfoSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="absolute bottom-6 right-6 z-[1000] flex flex-col gap-4 w-96 max-sm:w-[calc(100vw-3rem)]">
        {showResults && results.length > 0 && (
          <ResultsPanel
            results={results}
            propertyCoords={propertyCoords}
            onClose={handleClose}
            onSwapHub={handleSwapHub}
          />
        )}
        <InputPanel onAnalyze={handleAnalyze} propertyCoords={propertyCoords} />
      </div>

      {isRouting && (
        <div className="absolute bottom-6 left-6 z-[1000]">
          <div className="bg-white border border-slate-200 px-4 py-2 rounded-full text-[11px] text-[#0E83C6] font-bold flex items-center gap-3 shadow-lg animate-pulse">
            <div className="w-2 h-2 bg-[#0E83C6] rounded-full"></div>
            Calcul de l'itinéraire...
          </div>
        </div>
      )}
    </div>
  );
}